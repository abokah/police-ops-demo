// NEW FILE: Backend/src/routes/extraShiftRoutes.ts
// Requires migrations 012 AND 013 in the database serving this API.
// Mount at /api/v1/extra-shifts. Existing routes must remain unchanged.
// Availability is an OFFER, not attendance/check-in or an on-duty claim.
// GET /mine: own paged offers; GET /:requestId and /:requestId/history:
// owner or current ADMIN. GET /: admin queue, including optional officerId.
// POST /: {submissionId,operatingRegionId,regionVersion,availableFrom,
// availableUntil,requestReason}. Explicit matching regional offsets required.
// POST /:requestId/withdraw: {submissionId,expectedVersion,withdrawalReason}.
// POST /:requestId/decline: {submissionId,expectedVersion,decisionReason}.
// POST /:requestId/allocate: {submissionId,expectedVersion,shiftId,
// expectedShiftVersion,decisionReason,existingAssignmentId?}.
// Omit existingAssignmentId to CREATE a roster assignment atomically.
// Supply the reviewed existingAssignmentId to LINK it without a roster write.
// Never automatically reuse an unexpected assignment. No overlap override.
// Decide another officer's offer only. No editing/deleting final decisions.
// Writes commit domain changes/history/replay together. Same immutable
// reference+actor+operation+normalized body replays original result, not current
// mutable state. Do not generate a replacement reference after a lost response.
// ALLOCATED is a planning snapshot; GET also reports current roster state.
// Online first-version APIs: no queued/offline attendance or real payments.
// Compilation/runtime/concurrent tests must be done separately before use.
import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { assertDeploymentScope } from '../services/deploymentScope';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';

const router = Router();
router.use(requireAuth);
type Row = Record<string, any>;
type Operation = 'REQUEST' | 'WITHDRAW' | 'DECLINE' | 'ALLOCATE';
const uuid = z.string().uuid().transform(v => v.toLowerCase());
const version = z.number().int().min(1).max(2147483647);
const reason = z.string().trim().min(5).max(2000);
function realDate(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(v);
  if (!m) return false;
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  const zone = m[7];
  return y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1
    && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
    && h <= 23 && mi <= 59 && s <= 59
    && (zone === 'Z' || (Number(zone.slice(1, 3)) <= 23 && Number(zone.slice(4, 6)) <= 59))
    && Number.isFinite(Date.parse(v));
}
const rawInstant = z.string().datetime({ offset: true }).refine(realDate, {
  message: 'Use a real explicit-offset datetime, years 2000-2100, including seconds.'
});
const queryInstant = rawInstant.transform(v => new Date(v).toISOString()).optional();
const offerSchema = z.object({ submissionId: uuid, operatingRegionId: uuid,
  regionVersion: version, availableFrom: rawInstant, availableUntil: rawInstant,
  requestReason: reason }).strict().refine(v => Date.parse(v.availableUntil) > Date.parse(v.availableFrom), {
    message: 'Availability end must be after start.'
  });
const withdrawalSchema = z.object({ submissionId: uuid, expectedVersion: version,
  withdrawalReason: reason }).strict();
const decisionSchema = z.object({ submissionId: uuid, expectedVersion: version,
  decisionReason: reason }).strict();
const allocationSchema = decisionSchema.extend({ shiftId: uuid,
  expectedShiftVersion: version, existingAssignmentId: uuid.optional() }).strict();
const pageSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(1000000).default(0) });
const listBase = pageSchema.extend({
  status: z.enum(['PENDING','ALLOCATED','DECLINED','WITHDRAWN']).optional(),
  countryCode: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  from: queryInstant, until: queryInstant
});
const ordered = (v: {from?: string; until?: string}) => !v.from || !v.until || Date.parse(v.from) < Date.parse(v.until);
const mineSchema = listBase.strict().refine(ordered, { message: 'Until must be after from.' });
const queueSchema = listBase.extend({ officerId: uuid.optional(),
  q: z.string().trim().max(200).default('') }).strict().refine(ordered, { message: 'Until must be after from.' });
const historySchema = pageSchema.strict();
const REQUEST_FIELDS = ['id','officer_id','operating_region_id','region_version','country_code','country_name',
  'region_name','timezone_name','available_from','available_until','request_reason','status','row_version',
  'requested_at','updated_at','allocated_shift_id','allocated_assignment_id','decided_by_officer_id',
  'decided_at','decision_reason','withdrawn_by_officer_id','withdrawn_at','withdrawal_reason'];
const PROJECTION = REQUEST_FIELDS.map(k => `r.${k}`).join(', ');
const JOIN = `FROM public.staff_extra_shift_requests r JOIN public.officers o ON o.id = r.officer_id
  LEFT JOIN public.staff_shifts s ON s.id = r.allocated_shift_id
  LEFT JOIN public.staff_shift_assignments a ON a.id = r.allocated_assignment_id`;
const DISPLAY = `${PROJECTION}, o.police_id, o.first_name, o.last_name,
  (r.available_until <= statement_timestamp()) AS offer_ended,
  s.title AS allocated_shift_title, s.status AS allocated_shift_status,
  s.row_version AS allocated_shift_version, a.revoked_at AS allocated_assignment_revoked_at`;
class ExtraError extends Error { constructor(public status: number, message: string) { super(message); } }
function actor(req: AuthenticatedRequest) {
  const parsed = uuid.safeParse(req.user?.userId);
  if (!parsed.success) throw new ExtraError(401, 'Not authenticated');
  return parsed.data;
}
function codeOf(e: unknown) { return (e as {code?: string} | null)?.code; }
function plain<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }
function canonical(v: any): string {
  if (v === null || typeof v !== 'object') {
    const text = JSON.stringify(v);
    if (text === undefined) throw new Error('Invalid submission payload');
    return text;
  }
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
}
function validation(res: Response) {
  res.status(400).json({ message: 'Check references, reviewed versions, explicit-offset dates, pagination and reasons. Caller-supplied officer identity, status, timestamps and approval identity are not accepted.' });
}
function failure(res: Response, e: unknown, writing: boolean) {
  if (e instanceof ExtraError) { res.status(e.status).json({ message: e.message }); return; }
  const code = codeOf(e);
  if (code === '42P01' || code === '42883') {
    res.status(503).json({ message: 'Availability schema is unavailable in this database. Verify the intended database and reviewed migrations before testing; do not apply migrations blindly.' }); return;
  }
  if (code === '23P01') {
    res.status(409).json({ message: 'Allocation blocked by an overlapping active assignment. Refresh the roster and review; no overlap override is allowed.' }); return;
  }
  if (code === '23505') {
    res.status(409).json({ message: 'An identical pending offer or allocation reference already exists. Review current requests and assignments before creating another reference.' }); return;
  }
  if (code === '40001' || code === '40P01' || code === '55P03') {
    res.status(409).json({ message: 'Configuration or records changed, or a concurrent operation conflicted. Refresh and review; never silently replace a version or mutate a saved request.' }); return;
  }
  if (code === '23514' || code === '23503' || code === '22008' || code === '22007') {
    res.status(400).json({ message: 'Availability/assignment state or fields failed validation. Review the configured region, period and current records.' }); return;
  }
  console.error('EXTRA SHIFT API ERROR', code || 'UNKNOWN');
  res.status(500).json({ message: writing
    ? 'Operation not confirmed. Retain the same submission reference and unchanged body, and review current history before manual recovery.'
    : 'Could not load extra-shift availability.' });
}
async function rollback(c?: PoolClient) {
  if (c) { try { await c.query('ROLLBACK'); } catch { console.error('EXTRA SHIFT ROLLBACK FAILED'); } }
}
function paged(items: Row[], totalText: string, limit: number, offset: number) {
  const total = Number(totalText);
  if (!Number.isSafeInteger(total) || total < 0) throw new ExtraError(503, 'Availability total unavailable.');
  return { items, total, limit, offset, hasMore: offset + items.length < total };
}
async function currentRole(c: PoolClient, actorId: string) {
  const rows = await c.query('SELECT role FROM public.officers WHERE id = $1', [actorId]);
  if (!rows.rows.length) throw new ExtraError(401, 'Officer session is no longer valid.');
  return rows.rows[0].role as string;
}
async function read(req: AuthenticatedRequest, res: Response, adminOnly: boolean,
  work: (c: PoolClient, actorId: string, isAdmin: boolean) => Promise<unknown>) {
  let c: PoolClient | undefined;
  try {
    const actorId = actor(req);
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await requireReviewedExtraShiftScope(c);
    const isAdmin = (await currentRole(c, actorId)) === 'ADMIN';
    if (adminOnly && !isAdmin) throw new ExtraError(403, 'Admin access required');
    const result = await work(c, actorId, isAdmin);
    await c.query('COMMIT'); res.json(result);
  } catch (e) { await rollback(c); failure(res, e, false); } finally { c?.release(); }
}
async function visibleRequest(c: PoolClient, requestId: string, actorId: string, isAdmin: boolean) {
  const rows = await c.query(`SELECT ${DISPLAY} ${JOIN}
    WHERE r.id = $1 AND ($2::boolean OR r.officer_id = $3)`, [requestId, isAdmin, actorId]);
  if (!rows.rows.length) throw new ExtraError(404, 'Availability request not found');
  return rows.rows[0];
}
// Officer IDs are implicit in /mine; caller-supplied overrides are rejected.
router.get('/mine', async (req: AuthenticatedRequest, res) => {
  const p = mineSchema.safeParse(req.query);
  if (!p.success) { validation(res); return; }
  const v = p.data;
  await read(req, res, false, async (c, actorId) => {
    const values = [actorId, v.status || null, v.countryCode || null, v.from || null, v.until || null];
    const filter = `WHERE r.officer_id = $1 AND ($2::text IS NULL OR r.status = $2)
      AND ($3::text IS NULL OR r.country_code = $3)
      AND ($4::timestamptz IS NULL OR r.available_until > $4)
      AND ($5::timestamptz IS NULL OR r.available_from < $5)`;
    const count = await c.query(`SELECT COUNT(*)::text AS total ${JOIN} ${filter}`, values);
    const rows = await c.query(`SELECT ${DISPLAY} ${JOIN} ${filter}
      ORDER BY r.available_from, r.id LIMIT $6 OFFSET $7`, [...values, v.limit, v.offset]);
    return paged(rows.rows, count.rows[0].total, v.limit, v.offset);
  });
});
router.get('/', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const p = queueSchema.safeParse(req.query);
  if (!p.success) { validation(res); return; }
  const v = p.data;
  await read(req, res, true, async c => {
    const values = [v.officerId || null, v.status || null, v.countryCode || null,
      v.from || null, v.until || null, v.q ? `%${v.q}%` : null];
    const filter = `WHERE ($1::uuid IS NULL OR r.officer_id = $1)
      AND ($2::text IS NULL OR r.status = $2) AND ($3::text IS NULL OR r.country_code = $3)
      AND ($4::timestamptz IS NULL OR r.available_until > $4)
      AND ($5::timestamptz IS NULL OR r.available_from < $5)
      AND ($6::text IS NULL OR o.police_id ILIKE $6 OR o.first_name ILIKE $6
        OR o.last_name ILIKE $6 OR r.request_reason ILIKE $6)`;
    const count = await c.query(`SELECT COUNT(*)::text AS total ${JOIN} ${filter}`, values);
    const rows = await c.query(`SELECT ${DISPLAY} ${JOIN} ${filter}
      ORDER BY r.available_from, r.id LIMIT $7 OFFSET $8`, [...values, v.limit, v.offset]);
    return paged(rows.rows, count.rows[0].total, v.limit, v.offset);
  });
});
router.get('/:requestId/history', async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.requestId); const p = historySchema.safeParse(req.query);
  if (!id.success || !p.success) { validation(res); return; }
  await read(req, res, false, async (c, actorId, isAdmin) => {
    await visibleRequest(c, id.data, actorId, isAdmin);
    const count = await c.query('SELECT COUNT(*)::text AS total FROM public.staff_extra_shift_history WHERE request_id = $1', [id.data]);
    const rows = await c.query(`SELECT h.id, h.request_id, h.event_type, h.reason,
      h.previous_version, h.new_version, h.before_data, h.after_data, h.created_at,
      o.police_id AS acted_by_police_id FROM public.staff_extra_shift_history h
      JOIN public.officers o ON o.id = h.acted_by_officer_id
      WHERE h.request_id = $1 ORDER BY h.created_at DESC, h.id DESC LIMIT $2 OFFSET $3`,
      [id.data, p.data.limit, p.data.offset]);
    return paged(rows.rows, count.rows[0].total, p.data.limit, p.data.offset);
  });
});
router.get('/:requestId', async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.requestId);
  if (!id.success || !z.object({}).strict().safeParse(req.query).success) { validation(res); return; }
  await read(req, res, false, async (c, actorId, isAdmin) => ({
    request: await visibleRequest(c, id.data, actorId, isAdmin)
  }));
});
type Outcome = { requestId: string; body: Row };
async function write(req: AuthenticatedRequest, res: Response, operation: Operation,
  payload: Row, work: (c: PoolClient, actorId: string, ownerId: string) => Promise<Outcome>) {
  let c: PoolClient | undefined;
  try {
    const actorId = actor(req); const adminOnly = operation === 'ALLOCATE' || operation === 'DECLINE';
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    await requireReviewedExtraShiftScope(c);
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`extra-shift:${payload.submissionId}`]);
    if (adminOnly && (await currentRole(c, actorId)) !== 'ADMIN') throw new ExtraError(403, 'Admin access required');
    let ownerId = actorId;
    if (operation !== 'REQUEST') {
      // Owner is immutable. Peek without locks; acquire all officer locks in
      // sorted order before shift/assignment/request locks, matching roster APIs.
      const refs = await c.query(`SELECT officer_id FROM public.staff_extra_shift_requests
        WHERE id = $1 AND ($2::boolean OR officer_id = $3)`, [payload.requestId, adminOnly, actorId]);
      if (!refs.rows.length) throw new ExtraError(404, 'Availability request not found');
      ownerId = refs.rows[0].officer_id;
    }
    const staff = await c.query('SELECT id, role FROM public.officers WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [[actorId, ownerId]]);
    const acting = staff.rows.find((r: Row) => r.id === actorId);
    if (!acting) throw new ExtraError(401, 'Officer session is no longer valid.');
    if (adminOnly && acting.role !== 'ADMIN') throw new ExtraError(403, 'Admin access required');
    if (adminOnly && actorId === ownerId) throw new ExtraError(409, 'Another admin must decide this availability request.');
    const saved = await c.query(`SELECT submitted_by_officer_id, operation, request_payload, result_payload
      FROM public.staff_extra_shift_submissions WHERE submission_id = $1`, [payload.submissionId]);
    if (saved.rows.length) {
      const old = saved.rows[0];
      if (old.submitted_by_officer_id !== actorId || old.operation !== operation
        || canonical(old.request_payload) !== canonical(payload)) {
        throw new ExtraError(409, 'This availability submission reference belongs to a different actor, operation or request. Retain its original fields; do not reuse it.');
      }
      // Replay BEFORE pending/version/config/shift-state checks, even if later
      // decisions, cancellation or revocation changed the current records.
      await c.query('COMMIT'); res.setHeader('X-Submission-Replayed', 'true');
      res.status(200).json(old.result_payload); return;
    }
    const result = await work(c, actorId, ownerId);
    const body = plain(result.body);
    await c.query(`INSERT INTO public.staff_extra_shift_submissions
      (submission_id,submitted_by_officer_id,request_id,operation,request_payload,result_payload)
      VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)`,
      [payload.submissionId, actorId, result.requestId, operation, JSON.stringify(payload), JSON.stringify(body)]);
    await c.query('COMMIT'); res.setHeader('X-Submission-Replayed', 'false');
    res.status(operation === 'REQUEST' || operation === 'ALLOCATE' ? 201 : 200).json(body);
  } catch (e) { await rollback(c); failure(res, e, true); } finally { c?.release(); }
}
async function requestHistory(c: PoolClient, requestId: string, event: string, actorId: string,
  why: string, before: Row | null, after: Row) {
  await c.query(`INSERT INTO public.staff_extra_shift_history
    (request_id,event_type,acted_by_officer_id,reason,previous_version,new_version,before_data,after_data)
    VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb)`,
    [requestId, event, actorId, why, before?.row_version ?? null, after.row_version,
      JSON.stringify(before || {}), JSON.stringify(after)]);
}
async function pending(c: PoolClient, requestId: string, expectedVersion: number, ownerId: string) {
  const rows = await c.query(`SELECT ${PROJECTION} FROM public.staff_extra_shift_requests r
    WHERE r.id = $1 FOR UPDATE`, [requestId]);
  const row = rows.rows[0];
  if (!row || row.officer_id !== ownerId) throw new ExtraError(404, 'Availability request not found');
  if (row.status !== 'PENDING') throw new ExtraError(409, 'This request already has a final decision. Refresh its history.');
  if (row.row_version !== expectedVersion) throw new ExtraError(409, 'Availability changed. Refresh and review before deciding.');
  if (row.row_version === 2147483647) throw new ExtraError(409, 'Availability version limit requires maintenance.');
  return row;
}
async function matchingOffset(c: PoolClient, raw: string, zone: string, label: string) {
  const supplied = raw.endsWith('Z') ? 0 : (raw.slice(-6, -5) === '-' ? -1 : 1)
    * (Number(raw.slice(-5, -3)) * 3600 + Number(raw.slice(-2)) * 60);
  const result = await c.query(`SELECT EXTRACT(EPOCH FROM
    (($1::timestamptz AT TIME ZONE $2) - ($1::timestamptz AT TIME ZONE 'UTC')))::integer AS seconds`, [raw, zone]);
  if (result.rows[0].seconds !== supplied) throw new ExtraError(400,
    `${label} offset does not match ${zone} on this date. Resolve and review regional clocks; do not use the phone timezone implicitly.`);
}
router.post('/', async (req: AuthenticatedRequest, res) => {
  const p = offerSchema.safeParse(req.body);
  if (!p.success) { validation(res); return; }
  const v = p.data; const payload = { ...v,
    availableFrom: new Date(v.availableFrom).toISOString(), availableUntil: new Date(v.availableUntil).toISOString() };
  await write(req, res, 'REQUEST', payload, async (c, actorId) => {
    const regions = await c.query(await reviewedExtraShiftRegionSql(c), [v.operatingRegionId]);
    const region = regions.rows[0];
    if (!region || !region.active || !region.country_active) throw new ExtraError(400, 'Choose an active configured operating region.');
    if (region.region_version !== v.regionVersion) throw new ExtraError(409, 'Operating region changed. Refresh and review availability.');
    await matchingOffset(c, v.availableFrom, region.timezone_name, 'Start');
    await matchingOffset(c, v.availableUntil, region.timezone_name, 'End');
    const created = await c.query(`INSERT INTO public.staff_extra_shift_requests
      (officer_id,operating_region_id,region_version,available_from,available_until,request_reason)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [actorId, v.operatingRegionId, v.regionVersion, payload.availableFrom, payload.availableUntil, v.requestReason]);
    const request = created.rows[0];
    await requestHistory(c, request.id, 'AVAILABILITY_REQUESTED', actorId, v.requestReason, null, request);
    return { requestId: request.id, body: { request } };
  });
});
router.post('/:requestId/withdraw', async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.requestId); const p = withdrawalSchema.safeParse(req.body);
  if (!id.success || !p.success) { validation(res); return; }
  const v = p.data;
  await write(req, res, 'WITHDRAW', { ...v, requestId: id.data }, async (c, actorId, ownerId) => {
    const before = await pending(c, id.data, v.expectedVersion, ownerId);
    const rows = await c.query(`UPDATE public.staff_extra_shift_requests SET status = 'WITHDRAWN',
      row_version = row_version + 1, withdrawn_by_officer_id = $1, withdrawal_reason = $2
      WHERE id = $3 AND row_version = $4 RETURNING *`, [actorId, v.withdrawalReason, id.data, v.expectedVersion]);
    if (!rows.rows.length) throw new ExtraError(409, 'Request changed. Refresh and review.');
    const request = rows.rows[0];
    await requestHistory(c, id.data, 'REQUEST_WITHDRAWN', actorId, v.withdrawalReason, before, request);
    return { requestId: id.data, body: { request } };
  });
});
router.post('/:requestId/decline', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.requestId); const p = decisionSchema.safeParse(req.body);
  if (!id.success || !p.success) { validation(res); return; }
  const v = p.data;
  await write(req, res, 'DECLINE', { ...v, requestId: id.data }, async (c, actorId, ownerId) => {
    const before = await pending(c, id.data, v.expectedVersion, ownerId);
    const rows = await c.query(`UPDATE public.staff_extra_shift_requests SET status = 'DECLINED',
      row_version = row_version + 1, decided_by_officer_id = $1, decision_reason = $2
      WHERE id = $3 AND row_version = $4 RETURNING *`, [actorId, v.decisionReason, id.data, v.expectedVersion]);
    if (!rows.rows.length) throw new ExtraError(409, 'Request changed. Refresh and review.');
    const request = rows.rows[0];
    await requestHistory(c, id.data, 'REQUEST_DECLINED', actorId, v.decisionReason, before, request);
    return { requestId: id.data, body: { request } };
  });
});
router.post('/:requestId/allocate', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.requestId); const p = allocationSchema.safeParse(req.body);
  if (!id.success || !p.success) { validation(res); return; }
  const v = p.data; const payload = { ...v, existingAssignmentId: v.existingAssignmentId || null, requestId: id.data };
  await write(req, res, 'ALLOCATE', payload, async (c, actorId, ownerId) => {
    const shifts = await c.query(`SELECT id,title,operating_region_id,starts_at,ends_at,timezone_name,status,row_version
      FROM public.staff_shifts WHERE id = $1 FOR UPDATE`, [v.shiftId]);
    const shift = shifts.rows[0];
    if (!shift) throw new ExtraError(404, 'Shift not found');
    if (shift.status !== 'SCHEDULED') throw new ExtraError(409, 'Only scheduled shifts can be allocated.');
    if (shift.row_version !== v.expectedShiftVersion) throw new ExtraError(409, 'Shift changed. Refresh its assignments/history and review.');
    let assignment: Row | undefined;
    if (v.existingAssignmentId) {
      const rows = await c.query(`SELECT * FROM public.staff_shift_assignments
        WHERE id = $1 AND shift_id = $2 AND officer_id = $3 FOR UPDATE`, [v.existingAssignmentId, v.shiftId, ownerId]);
      assignment = rows.rows[0];
      if (!assignment || assignment.revoked_at) throw new ExtraError(409, 'Reviewed matching assignment is missing or revoked. Refresh and review.');
    }
    const before = await pending(c, id.data, v.expectedVersion, ownerId);
    const matches = await c.query(`SELECT ($1::timestamptz >= $3::timestamptz
      AND $2::timestamptz <= $4::timestamptz AND $2::timestamptz > clock_timestamp()) AS valid`,
      [shift.starts_at, shift.ends_at, before.available_from, before.available_until]);
    if (!matches.rows[0].valid || shift.operating_region_id !== before.operating_region_id
      || shift.timezone_name !== before.timezone_name) {
      throw new ExtraError(409, 'Choose a scheduled, not-ended shift in the offered region/timezone and entirely within the offered period.');
    }
    let shiftVersion = shift.row_version;
    const assignmentCreated = !v.existingAssignmentId;
    if (assignmentCreated) {
      if (shiftVersion === 2147483647) throw new ExtraError(409, 'Shift version limit requires maintenance.');
      const existing = await c.query(`SELECT id FROM public.staff_shift_assignments
        WHERE shift_id = $1 AND officer_id = $2 AND revoked_at IS NULL`, [v.shiftId, ownerId]);
      if (existing.rows.length) throw new ExtraError(409, 'Officer already has an active assignment here. Refresh and explicitly review its reference before linking it.');
      const overlap = await c.query(`SELECT shift_title_snapshot,
        to_char(starts_at AT TIME ZONE timezone_name,'YYYY-MM-DD HH24:MI') AS local_start,
        to_char(ends_at AT TIME ZONE timezone_name,'YYYY-MM-DD HH24:MI') AS local_end,timezone_name
        FROM public.staff_shift_assignments WHERE officer_id = $1 AND revoked_at IS NULL
        AND tstzrange(starts_at,ends_at,'[)') && tstzrange($2::timestamptz,$3::timestamptz,'[)')
        ORDER BY starts_at,id LIMIT 1`, [ownerId, shift.starts_at, shift.ends_at]);
      if (overlap.rows.length) {
        const clash = overlap.rows[0];
        throw new ExtraError(409, `Allocation blocked: active assignment to "${clash.shift_title_snapshot}" runs from ${clash.local_start} to ${clash.local_end} (${clash.timezone_name}) and overlaps the selected shift.`);
      }
      const created = await c.query(`INSERT INTO public.staff_shift_assignments
        (shift_id,officer_id,assigned_by_officer_id,assignment_reason)
        VALUES ($1,$2,$3,$4) RETURNING *`, [v.shiftId, ownerId, actorId, v.decisionReason]);
      assignment = created.rows[0];
      const updated = await c.query(`UPDATE public.staff_shifts SET row_version = row_version + 1,
        updated_by_officer_id = $1, updated_at = NOW()
        WHERE id = $2 AND row_version = $3 RETURNING row_version`, [actorId, v.shiftId, v.expectedShiftVersion]);
      if (!updated.rows.length) throw new ExtraError(409, 'Shift changed. Refresh and review.');
      shiftVersion = updated.rows[0].row_version;
      if (!assignment) throw new Error('Missing assignment result');
      await c.query(`INSERT INTO public.staff_shift_history
        (shift_id,event_type,assignment_id,officer_id,acted_by_officer_id,reason,
          previous_version,new_version,before_data,after_data)
        VALUES ($1,'OFFICER_ASSIGNED',$2,$3,$4,$5,$6,$7,'{}'::jsonb,$8::jsonb)`,
        [v.shiftId, assignment.id, ownerId, actorId, v.decisionReason,
          shift.row_version, shiftVersion, JSON.stringify(assignment)]);
    }
    if (!assignment) throw new Error('Missing reviewed assignment');
    const rows = await c.query(`UPDATE public.staff_extra_shift_requests SET status = 'ALLOCATED',
      row_version = row_version + 1, decided_by_officer_id = $1, decision_reason = $2,
      allocated_shift_id = $3, allocated_assignment_id = $4
      WHERE id = $5 AND row_version = $6 RETURNING *`,
      [actorId, v.decisionReason, v.shiftId, assignment.id, id.data, v.expectedVersion]);
    if (!rows.rows.length) throw new ExtraError(409, 'Request changed. Refresh and review.');
    const request = rows.rows[0];
    await requestHistory(c, id.data, 'EXTRA_SHIFT_ALLOCATED', actorId, v.decisionReason, before, request);
    return { requestId: id.data, body: { request, assignment, assignmentCreated, shiftRowVersion: shiftVersion } };
  });
});
export default router;


// Reviewed deployment attestation; no actor, replay, assignment or lookup writes.
async function requireReviewedExtraShiftScope(c: PoolClient) {
  try {
    const scope = await assertDeploymentScope(c);
    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') throw new Error('SCOPE_REFUSED');
    return scope;
  } catch {
    throw new ExtraError(503, "Availability service requires reviewed deployment scope.");
  }
}
async function reviewedExtraShiftRegionSql(c: PoolClient): Promise<string> {
  const scope = await requireReviewedExtraShiftScope(c);
  return scope.mode === 'LOCAL_TEST' ? `SELECT r.region_version,r.timezone_name,r.active,c.active AS country_active
      FROM public.roster_operating_regions r JOIN public.roster_countries c ON c.country_code = r.country_code
      WHERE r.id = $1 FOR SHARE OF r,c` : "SELECT region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)";
}
