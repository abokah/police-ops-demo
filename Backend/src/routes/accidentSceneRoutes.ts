// NEW FILE: Backend/src/routes/accidentSceneRoutes.ts
// Mount at /api/v1/accident-scenes; retain every existing router/mount.
// Requires migration 014. FIRST compile, then test only against
// police_app_rebuild_012_test. Do not migrate working police_app yet.
// GET /lookups: all configured labels, including inactive historical codes.
// GET /:incidentId: CURRENT parent version/status plus current scene or null.
// GET /:incidentId/history?limit=30&offset=0: authorized paginated scene history.
// POST /:incidentId/save: {submissionId,expectedVersion,changeReason,scene}.
// SAVE is a FULL reviewed scene snapshot, not a partial patch. Every scene field
// is required; use null for unrecorded text/counts, never silently zero counts.
// scene: {roadName,weatherCode,roadConditionCode,lightingCode,vehicleCount,
// injuredCount,fatalityCount,circumstances,sceneNotes,location}.
// location is EXACTLY one of these strict objects:
//   {source:'NOT_RECORDED'}
//   {source:'MANUAL',text,latitude:null,longitude:null}
//     OR manual text with BOTH reviewed coordinates (no GPS accuracy/time claims).
//   {source:'DEVICE_GPS',text:null|text,latitude,longitude,
//     accuracyMeters:null|number,deviceReportedAt:null|explicitOffsetDatetime}.
// Device fields are observations, not verified location/time attestation.
// Reasons: 5-2000 trimmed chars; counts: null or integer 0-10000.
// No photos, AI, reclassification, incident-occurrence changes or deletion API.
// Authenticated actor/current DB role only; reporter/active-assignee/admin access.
// Writes serialize references, lock parent first, recheck access AFTER that lock,
// and authorize BEFORE replay. Revocation must keep existing parent-first order.
// Replay returns the ORIGINAL receipt/status, never current mutable state.
// X-Submission-Replayed identifies replay. GET current parent before another edit.
// expectedVersion is the CURRENT PARENT row_version, not the scene's old version.
// 014 triggers alone bump the parent and generate scene history. Do NOT duplicate.
// Save and replay storage commit together. Retain unchanged body/reference after
// an uncertain response. No automatic version refresh/replacement-reference retry.
// Current role is locked during writes; changed/new condition codes are share-
// locked through commit so concurrent SQL deactivation cannot race acceptance.
// Unchanged inactive selections remain valid. Lookup labels are not historical.
// Read pages/count/access use ONE repeatable-read snapshot, not separate snapshots.
// A transaction/audit table is not a tamper-proof evidence or retention system.
// Local compile, isolated HTTP/replay/access/concurrency tests remain required.

import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { requireAuth } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { assertDeploymentScope, deploymentMode, DeploymentScopeFailure } from '../services/deploymentScope';

function reviewedAccidentConditionSql(table: string): string {
  switch (table) {
    case 'public.accident_weather_lookup': return 'SELECT active FROM private_beta.lock_accident_weather($1::text)';
    case 'public.accident_road_condition_lookup': return 'SELECT active FROM private_beta.lock_accident_road_condition($1::text)';
    case 'public.accident_lighting_lookup': return 'SELECT active FROM private_beta.lock_accident_lighting($1::text)';
    default: throw new SceneError(503, 'Reviewed accident lookup unavailable.');
  }
}

const router = Router();
router.use(requireAuth);
type Row = Record<string, any>;
const uuid = z.string().uuid().transform(v => v.toLowerCase());
const version = z.number().int().min(1).max(2147483647);
const reason = z.string().trim().min(5).max(2000);
const code = z.string().trim().min(1).max(100);
const count = z.number().finite().int().min(0).max(10000).nullable();
const latitude = z.number().finite().min(-90).max(90);
const longitude = z.number().finite().min(-180).max(180);
const locationText = z.string().trim().min(3).max(500);
const nullableText = (max: number) => z.string().trim().min(1).max(max).nullable();

function realDeviceDate(v: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(v);
  if (!m) return false;
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d);
  const zone = m[7];
  return y >= 1 && mo >= 1 && mo <= 12 && d >= 1
    && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1
    && date.getUTCDate() === d && h <= 23 && mi <= 59 && s <= 59
    && (zone === 'Z' || (Number(zone.slice(1, 3)) <= 23 && Number(zone.slice(4, 6)) <= 59))
    && Number.isFinite(Date.parse(v));
}
const deviceDate = z.string().datetime({ offset: true }).refine(realDeviceDate, {
  message: 'Device date must be a real explicit-offset datetime including seconds and at most millisecond precision.'
}).transform(v => new Date(v).toISOString()).nullable();
const locationSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('NOT_RECORDED') }).strict(),
  z.object({ source: z.literal('MANUAL'), text: locationText,
    latitude: latitude.nullable(), longitude: longitude.nullable() }).strict(),
  z.object({ source: z.literal('DEVICE_GPS'), text: locationText.nullable(),
    latitude, longitude, accuracyMeters: z.number().finite().min(0).max(100000).nullable(),
    deviceReportedAt: deviceDate }).strict()
]).refine(v => v.source !== 'MANUAL' || ((v.latitude === null) === (v.longitude === null)), {
  message: 'Manual coordinates must be a complete pair or both null.'
});
const saveSchema = z.object({ submissionId: uuid, expectedVersion: version, changeReason: reason,
  scene: z.object({ roadName: nullableText(200), weatherCode: code, roadConditionCode: code,
    lightingCode: code, vehicleCount: count, injuredCount: count, fatalityCount: count,
    circumstances: nullableText(10000), sceneNotes: nullableText(10000),
    location: locationSchema }).strict()
}).strict();
const pageSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(1000000).default(0) }).strict();
class SceneError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function reference(value: unknown): string {
  const p = uuid.safeParse(value);
  if (!p.success) throw new SceneError(400, 'Invalid incident reference.');
  return p.data;
}
function actor(req: AuthenticatedRequest): string {
  const p = uuid.safeParse(req.user?.userId);
  if (!p.success) throw new SceneError(401, 'Not authenticated.');
  return p.data;
}
function plain<T>(value: T): T { return JSON.parse(JSON.stringify(value)); }
function failure(res: Response, error: unknown, writing: boolean): void {
  if (error instanceof DeploymentScopeFailure) {
    res.status(503).json({ message: writing
      ? 'Reviewed deployment is unavailable. Save not confirmed; retain the same submission reference and unchanged body.'
      : 'Reviewed deployment is unavailable.' });
    return;
  }
  if (error instanceof SceneError) { res.status(error.status).json({ message: error.message }); return; }
  const e = error as { code?: string; message?: string } | null;
  const c = e?.code;
  if (c === '42P01' || c === '42883' || c === '42703') {
    res.status(503).json({ message: 'Accident-scene schema is unavailable in this database. Verify the intended database and reviewed migration 014; do not apply migrations blindly.' }); return;
  }
  if (c === '42501' && e?.message === 'Incident not found for this editing officer.') {
    res.status(404).json({ message: 'Incident not found.' }); return;
  }
  if (c === '40001' || c === '40P01' || c === '55P03' || c === '23505') {
    res.status(409).json({ message: 'Incident changed or a concurrent operation conflicted. Review current records. Do not silently refresh a saved version or replace an uncertain submission reference.' }); return;
  }
  if (c === '23514' || c === '23503' || c === '23502' || c === '22007' || c === '22008') {
    res.status(400).json({ message: 'Scene fields or record state failed validation. Review counts, active condition codes, location source and current incident state.' }); return;
  }
  if (c === '57014') {
    res.status(503).json({ message: 'Request timed out. A save is not confirmed; retain its unchanged body and submission reference for manual recovery.' }); return;
  }
  // Never log full SQL errors, queries, scene notes, tokens or request bodies.
  console.error('ACCIDENT SCENE API ERROR', c || 'UNKNOWN');
  res.status(500).json({ message: writing
    ? 'Save not confirmed. Retain the same submission reference and unchanged body. Review current records before manual recovery.'
    : 'Could not load accident-scene information.' });
}
async function rollback(c?: PoolClient): Promise<boolean> {
  if (!c) return false;
  try { await c.query('ROLLBACK'); return false; }
  catch { console.error('ACCIDENT SCENE ROLLBACK FAILED'); return true; }
}
async function begin(c: PoolClient, writing: boolean): Promise<void> {
  await c.query(writing ? 'BEGIN' : 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  await c.query("SET LOCAL lock_timeout = '3s'");
  await c.query("SET LOCAL statement_timeout = '10s'");
  await c.query("SET LOCAL idle_in_transaction_session_timeout = '20s'");
  await assertDeploymentScope(c);
}
async function currentRole(c: PoolClient, actorId: string, lock: boolean): Promise<string> {
  const q = await c.query('SELECT role FROM public.officers WHERE id=$1' + (lock ? ' FOR SHARE' : ''), [actorId]);
  if (!q.rows.length || !q.rows[0].role) throw new SceneError(401, 'Officer session is no longer valid.');
  return q.rows[0].role;
}
const parentProjection = 'id,incident_number,incident_type,title,status,row_version,reported_by_officer_id';
async function parent(c: PoolClient, incidentId: string, actorId: string, writing: boolean): Promise<Row> {
  // Authorization must be a SEPARATE fresh query after the parent write lock.
  const q = await c.query(`SELECT ${parentProjection} FROM public.incidents WHERE id=$1` +
    (writing ? ' FOR UPDATE' : ''), [incidentId]);
  if (!q.rows.length) throw new SceneError(404, 'Incident not found.');
  const p = q.rows[0];
  const role = await currentRole(c, actorId, writing);
  if (role !== 'ADMIN' && p.reported_by_officer_id !== actorId) {
    const assignment = await c.query(`SELECT 1 FROM public.incident_assignments
      WHERE incident_id=$1 AND officer_id=$2 AND revoked_at IS NULL`, [incidentId, actorId]);
    if (!assignment.rows.length) throw new SceneError(404, 'Incident not found.');
  }
  return p;
}
async function read(req: AuthenticatedRequest, res: Response,
  work: (c: PoolClient, actorId: string) => Promise<unknown>): Promise<void> {
  let c: PoolClient | undefined;
  let broken = false;
  try {
    const actorId = actor(req);
    c = await db.connect();
    await begin(c, false);
    const result = await work(c, actorId);
    await c.query('COMMIT');
    res.json(result);
  } catch (e) { broken = await rollback(c); failure(res, e, false); }
  finally { c?.release(broken); }
}

router.get('/lookups', (req: AuthenticatedRequest, res: Response) => read(req, res, async (c, actorId) => {
  await currentRole(c, actorId, false);
  // Constant table identifiers ONLY. Include inactive labels for display, not new selection.
  const weather = await c.query('SELECT code,label,sort_order,active FROM public.accident_weather_lookup ORDER BY sort_order,code');
  const road = await c.query('SELECT code,label,sort_order,active FROM public.accident_road_condition_lookup ORDER BY sort_order,code');
  const lighting = await c.query('SELECT code,label,sort_order,active FROM public.accident_lighting_lookup ORDER BY sort_order,code');
  return { weather: weather.rows, roadConditions: road.rows, lighting: lighting.rows };
}));
router.get('/:incidentId/history', (req: AuthenticatedRequest, res: Response) => read(req, res, async (c, actorId) => {
  const incidentId = reference(req.params.incidentId);
  const parsed = pageSchema.safeParse(req.query);
  if (!parsed.success) throw new SceneError(400, 'Use limit 1-100 and offset 0-1000000 only.');
  const p = await parent(c, incidentId, actorId, false);
  const { limit, offset } = parsed.data;
  const n = await c.query('SELECT COUNT(*)::text AS total FROM public.incident_accident_history WHERE incident_id=$1', [incidentId]);
  const total = Number(n.rows[0].total);
  if (!Number.isSafeInteger(total) || total < 0) throw new SceneError(503, 'History total unavailable.');
  const items = await c.query(`SELECT id,incident_id,edited_by_officer_id,event_type,change_reason,
    previous_version,new_version,before_data,after_data,created_at
    FROM public.incident_accident_history WHERE incident_id=$1
    ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3`, [incidentId, limit, offset]);
  return { incident: p, items: items.rows, total, limit, offset, hasMore: offset + items.rows.length < total };
}));
router.get('/:incidentId', (req: AuthenticatedRequest, res: Response) => read(req, res, async (c, actorId) => {
  const incidentId = reference(req.params.incidentId);
  const p = await parent(c, incidentId, actorId, false);
  const scene = await c.query('SELECT * FROM public.incident_accident_scenes WHERE incident_id=$1', [incidentId]);
  return { incident: p, scene: scene.rows[0] ?? null,
    canEdit: p.incident_type === 'ACCIDENT' && !['APPROVED','CLOSED'].includes(p.status)
      && p.row_version < 2147483647 };
}));

// Lock looked-up selected rows in deterministic table/code order. Prevent concurrent
// deactivation of newly accepted codes. Existing inactive codes may remain unchanged.
async function validateConditions(c: PoolClient, scene: z.infer<typeof saveSchema>['scene'], old?: Row): Promise<void> {
  const selections = [
    { table: 'public.accident_weather_lookup', field: 'weather_code', value: scene.weatherCode },
    { table: 'public.accident_road_condition_lookup', field: 'road_condition_code', value: scene.roadConditionCode },
    { table: 'public.accident_lighting_lookup', field: 'lighting_code', value: scene.lightingCode }
  ];
  for (const selection of selections) {
    const q = await c.query(deploymentMode() === 'PRIVATE_SYNTHETIC_BETA'
      ? reviewedAccidentConditionSql(selection.table)
      : `SELECT active FROM ${selection.table} WHERE code=$1 FOR SHARE`, [selection.value]);
    if (!q.rows.length || ((!old || old[selection.field] !== selection.value) && !q.rows[0].active)) {
      throw new SceneError(400, 'A selected accident condition is unknown or inactive. Retain unchanged historical codes or choose an active option.');
    }
  }
}
const sceneColumns = ['road_name','weather_code','road_condition_code','lighting_code',
  'vehicle_count','injured_count','fatality_count','circumstances','scene_notes',
  'location_source','scene_location_text','scene_latitude','scene_longitude',
  'scene_accuracy_meters','device_reported_at'];
function sceneValues(s: z.infer<typeof saveSchema>['scene']): unknown[] {
  const l = s.location;
  return [s.roadName,s.weatherCode,s.roadConditionCode,s.lightingCode,s.vehicleCount,
    s.injuredCount,s.fatalityCount,s.circumstances,s.sceneNotes,l.source,
    l.source === 'NOT_RECORDED' ? null : l.text,
    l.source === 'NOT_RECORDED' ? null : l.latitude,
    l.source === 'NOT_RECORDED' ? null : l.longitude,
    l.source === 'DEVICE_GPS' ? l.accuracyMeters : null,
    l.source === 'DEVICE_GPS' ? l.deviceReportedAt : null];
}
router.post('/:incidentId/save', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  let c: PoolClient | undefined;
  let broken = false;
  try {
    const actorId = actor(req);
    const incidentId = reference(req.params.incidentId);
    const parsed = saveSchema.safeParse(req.body);
    if (!parsed.success) throw new SceneError(400,
      'Supply submissionId, current expectedVersion, changeReason (5-2000 characters), and a complete reviewed scene. Unknown text/counts must be null. Do not supply officer IDs, status or server timestamps.');
    const b = parsed.data;
    const normalized = JSON.stringify({ operation: 'SAVE_ACCIDENT_SCENE', incidentId,
      expectedVersion: b.expectedVersion, changeReason: b.changeReason, scene: b.scene });
    c = await db.connect();
    await begin(c, true);
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended('accident-scene-save:' || $1::text,0))", [b.submissionId]);
    const p = await parent(c, incidentId, actorId, true);
    // Current access checked BEFORE looking up or disclosing the saved receipt.
    const prior = await c.query(`SELECT officer_id,incident_id,operation,response_payload,response_status,
      (normalized_payload=$2::jsonb) AS same_payload FROM public.incident_accident_submissions
      WHERE submission_id=$1`, [b.submissionId, normalized]);
    if (prior.rows.length) {
      const saved = prior.rows[0];
      if (saved.officer_id !== actorId || saved.incident_id !== incidentId
        || saved.operation !== 'SAVE_ACCIDENT_SCENE' || !saved.same_payload) {
        throw new SceneError(409, 'Submission reference conflicts with another immutable request. No scene change was made. Do not replace a reference to recover an uncertain save.');
      }
      // No mutable version/status check here: replay is a receipt, NOT another edit.
      await c.query('COMMIT');
      res.setHeader('X-Submission-Replayed', 'true');
      res.status(saved.response_status).json(saved.response_payload);
      return;
    }
    if (p.incident_type !== 'ACCIDENT') throw new SceneError(400,
      'Structured accident scenes require an ACCIDENT incident. GENERAL incidents are not reclassified.');
    if (['APPROVED','CLOSED'].includes(p.status)) throw new SceneError(409,
      'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before editing its accident scene.');
    if (p.row_version !== b.expectedVersion) throw new SceneError(409,
      'Incident changed. Refresh and review before retrying.');
    if (p.row_version >= 2147483647) throw new SceneError(409, 'Incident version limit reached; administrator maintenance required.');
    const existing = await c.query('SELECT * FROM public.incident_accident_scenes WHERE incident_id=$1 FOR UPDATE', [incidentId]);
    const old = existing.rows[0] as Row | undefined;
    await validateConditions(c, b.scene, old);
    const values = sceneValues(b.scene);
    let savedScene: Row;
    if (old) {
      const assignments = sceneColumns.map((name, i) => `${name}=$${i + 2}`).join(',');
      const saved = await c.query(`UPDATE public.incident_accident_scenes SET ${assignments},
        previous_incident_version=$17,updated_by_officer_id=$18,last_change_reason=$19
        WHERE incident_id=$1 RETURNING *`, [incidentId,...values,b.expectedVersion,actorId,b.changeReason]);
      savedScene = saved.rows[0];
    } else {
      const fields = ['incident_id',...sceneColumns,'previous_incident_version',
        'created_by_officer_id','updated_by_officer_id','last_change_reason'];
      const args = [incidentId,...values,b.expectedVersion,actorId,actorId,b.changeReason];
      const saved = await c.query(`INSERT INTO public.incident_accident_scenes (${fields.join(',')})
        VALUES (${args.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING *`, args);
      savedScene = saved.rows[0];
    }
    // SQL guard/audit triggers already advanced the parent and inserted ONE history.
    const advanced = await c.query('SELECT row_version FROM public.incidents WHERE id=$1', [incidentId]);
    if (advanced.rows[0]?.row_version !== b.expectedVersion + 1
      || savedScene.incident_version !== advanced.rows[0]?.row_version) {
      throw new SceneError(500, 'Save safeguard failed; transaction was not confirmed. Retain the original submission reference.');
    }
    const response = plain({ incidentId, savedIncidentVersion: advanced.rows[0].row_version, scene: savedScene });
    const status = old ? 200 : 201;
    await c.query(`INSERT INTO public.incident_accident_submissions
      (submission_id,officer_id,incident_id,operation,normalized_payload,response_payload,response_status)
      VALUES ($1,$2,$3,'SAVE_ACCIDENT_SCENE',$4::jsonb,$5::jsonb,$6)`,
      [b.submissionId,actorId,incidentId,normalized,JSON.stringify(response),status]);
    await c.query('COMMIT');
    res.setHeader('X-Submission-Replayed', 'false');
    res.status(status).json(response);
  } catch (e) { broken = await rollback(c); failure(res, e, true); }
  finally { c?.release(broken); }
});

export default router;
