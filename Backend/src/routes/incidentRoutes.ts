import { assertDeploymentScope } from '../services/deploymentScope';
// Replace Backend/src/routes/incidentRoutes.ts completely.
// Requires migrations 008/009 and the tested version-aware status controller.
// ADMIN: all incidents. Other officers: original reporter OR active assignment.
// GET / remains owner-only; GET /assigned lists current active assignments.
// APPROVED/CLOSED details and party edits are locked, even for admins.
// Assignment/revocation is admin-only access management, allowed while locked.
// It increments row_version but does not change status or unlock editing.
//
// New JSON request contracts:
// POST /:incidentId/assignments: {officerId,expectedVersion,assignmentReason}
// POST /:incidentId/assignments/:assignmentId/revoke: {expectedVersion,revocationReason}
// PATCH /:incidentId/details: {expectedVersion,changeReason,title?,description?,locationText?}
// POST /:incidentId/parties: {expectedVersion,changeReason,personId,role,notes?}
// PATCH /parties/:partyId: {expectedVersion,changeReason,role,notes?}
// DELETE /parties/:partyId: JSON BODY {expectedVersion,changeReason}
// Reasons: 5-2000 trimmed characters. Never automatically refresh-and-retry edits.
// Existing mobile party editing requests need the matching UI update next.
// Old edit/delete bodies now fail with 400 rather than bypass safety checks.
// Details editor supports title/description/location text only, not type,
// GPS, occurrence time, original reporter, or admin-only status.
// Party removal deletes the relationship, NEVER the persons record.
// Audit storage is transactional but not a tamper-proof evidence archive.

import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { createIncidentController } from '../controllers/incidentController';
import { updateIncidentStatusController } from '../controllers/incidentUpdateController';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';

const router = Router();
router.use(requireAuth);
const uuid = z.string().uuid();
const version = z.number().int().positive();
const reason = z.string().trim().min(5).max(2000);
const roleCode = z.string().trim().min(1).max(100);
const notes = z.string().trim().max(2000).nullable().optional();
const assignBody = z.object({ officerId: uuid, expectedVersion: version, assignmentReason: reason }).strict();
const revokeBody = z.object({ expectedVersion: version, revocationReason: reason }).strict();
const detailBody = z.object({
  expectedVersion: version, changeReason: reason,
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(5).max(10000).optional(),
  locationText: z.string().trim().min(3).max(500).optional()
}).strict().refine(v => v.title !== undefined || v.description !== undefined || v.locationText !== undefined,
  { message: 'Provide at least one detail to change.' });
const addPartyBody = z.object({ expectedVersion: version, changeReason: reason, personId: uuid, role: roleCode, notes }).strict();
const partyBody = z.object({ expectedVersion: version, changeReason: reason, role: roleCode, notes }).strict();
const removeBody = z.object({ expectedVersion: version, changeReason: reason }).strict();
type User = NonNullable<AuthenticatedRequest['user']>;
interface Incident {
  id: string; reported_by_officer_id: string; status: string; row_version: number;
  title: string; description: string; location_text: string;
}
interface Party { id: string; incident_id: string; person_id: string; role: string; notes: string | null; }
class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const access = `(i.reported_by_officer_id = $2 OR $3::boolean OR EXISTS (
  SELECT 1 FROM incident_assignments a WHERE a.incident_id = i.id
  AND a.officer_id = $2 AND a.revoked_at IS NULL))`;
function userOf(req: AuthenticatedRequest): User {
  if (!req.user) throw new HttpError(401, 'Not authenticated');
  return req.user;
}
function idOf(value: unknown): string {
  const result = uuid.safeParse(value);
  if (!result.success) throw new HttpError(400, 'Invalid record reference.');
  return result.data;
}
function body<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400,
    'Check request fields. Supply expectedVersion and the required reason (5-2000 characters).');
  return result.data;
}
function fail(res: Response, error: unknown): void {
  if (error instanceof HttpError) { res.status(error.status).json({ message: error.message }); return; }
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') { res.status(409).json({ message: 'A conflicting record exists. Refresh before retrying.' }); return; }
  if (code === '23503') { res.status(400).json({ message: 'A referenced record no longer exists. Refresh before retrying.' }); return; }
  console.error('INCIDENT_ROUTE_UNAVAILABLE');
  res.status(500).json({ message: 'Request not confirmed. Refresh and check the incident before retrying.' });
}
async function transaction(req: AuthenticatedRequest, res: Response,
  work: (client: PoolClient, user: User) => Promise<unknown>): Promise<void> {
  let client: PoolClient | undefined;
  try {
    const user = userOf(req);
    client = await db.connect();
    await client.query('BEGIN');
    await requireReviewedIncidentScope(client);
    const result = await work(client, user);
    await client.query('COMMIT');
    res.json(result);
  } catch (error) {
    if (client) { try { await client.query('ROLLBACK'); } catch { console.error('INCIDENT ROLLBACK FAILED'); } }
    fail(res, error);
  } finally { client?.release(); }
}
// All writes take the same parent-first lock. After acquiring it, a separate
// query sees committed assignment revocations before granting edit access.
async function lockIncident(client: PoolClient, id: string, user: User): Promise<Incident> {
  const result = await client.query('SELECT * FROM incidents WHERE id = $1 FOR UPDATE', [id]);
  const incident = result.rows[0] as Incident | undefined;
  if (!incident) throw new HttpError(404, 'Incident not found');
  if (user.role !== 'ADMIN' && incident.reported_by_officer_id !== user.userId) {
    const assigned = await client.query(
      'SELECT id FROM incident_assignments WHERE incident_id = $1 AND officer_id = $2 AND revoked_at IS NULL',
      [id, user.userId]);
    if (!assigned.rows.length) throw new HttpError(404, 'Incident not found');
  }
  return incident;
}
function checkVersion(i: Incident, expected: number): void {
  if (i.row_version !== expected) throw new HttpError(409, 'Incident changed. Refresh and review before retrying.');
}
function checkEditable(i: Incident): void {
  if (i.status === 'APPROVED' || i.status === 'CLOSED') throw new HttpError(409,
    'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before editing details or linked people.');
}
async function bump(client: PoolClient, i: Incident, user: User): Promise<number> {
  const result = await client.query(
    `UPDATE incidents SET row_version = row_version + 1, updated_at = NOW(), updated_by_officer_id = $1
     WHERE id = $2 AND row_version = $3 RETURNING row_version`, [user.userId, i.id, i.row_version]);
  if (!result.rows.length) throw new HttpError(409, 'Incident changed. Refresh before retrying.');
  return result.rows[0].row_version;
}
async function audit(client: PoolClient, i: Incident, user: User,
  type: 'DETAILS_UPDATED' | 'PARTY_ADDED' | 'PARTY_UPDATED' | 'PARTY_REMOVED',
  partyId: string | null, changeReason: string, newVersion: number,
  before: Record<string, unknown>, after: Record<string, unknown>): Promise<void> {
  await client.query(
    `INSERT INTO incident_edit_history (incident_id, edited_by_officer_id, change_type,
     linked_party_id, change_reason, previous_version, new_version, before_data, after_data)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb)`,
    [i.id, user.userId, type, partyId, changeReason, i.row_version, newVersion,
      JSON.stringify(before), JSON.stringify(after)]);
}
async function checkRole(client: PoolClient, role: string): Promise<void> {
  const result = await client.query(
    await reviewedIncidentPartyRoleSql(client), [role]);
  if (!result.rows.length) throw new HttpError(400, 'Selected role is unknown or inactive.');
}
function snapshot(p: Party): Record<string, unknown> {
  return { person_id: p.person_id, role: p.role, notes: p.notes };
}

router.post('/', createIncidentController);
router.patch('/:incidentId', requireAdmin, async (req: AuthenticatedRequest, res) => {
  if (!uuid.safeParse(req.params.incidentId).success) {
    res.status(400).json({ message: 'Invalid incident reference.' }); return;
  }
  await updateIncidentStatusController(req, res);
});
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM incidents WHERE reported_by_officer_id = $1 ORDER BY created_at DESC, id DESC', [userOf(req).userId]);
    res.json(result.rows);
  } catch (error) { fail(res, error); }
});
// Static paths must be registered before /:incidentId.
router.get('/assigned', async (req: AuthenticatedRequest, res) => {
  try {
    const result = await db.query(
      `SELECT i.* FROM incidents i WHERE EXISTS (SELECT 1 FROM incident_assignments a
       WHERE a.incident_id = i.id AND a.officer_id = $1 AND a.revoked_at IS NULL)
       ORDER BY i.created_at DESC, i.id DESC`, [userOf(req).userId]);
    res.json(result.rows);
  } catch (error) { fail(res, error); }
});
router.get('/assignment-officers', requireAdmin, async (_req, res) => {
  try {
    const result = await db.query(
      'SELECT id, police_id, first_name, last_name, role FROM officers ORDER BY last_name, first_name, police_id');
    res.json(result.rows);
  } catch (error) { fail(res, error); }
});
async function readIncident(req: AuthenticatedRequest, res: Response,
  section: 'detail' | 'history' | 'parties' | 'assignments' | 'edit-history'): Promise<void> {
  let client: PoolClient | undefined;
  try {
    const user = userOf(req);
    const values = [idOf(req.params.incidentId), user.userId, user.role === 'ADMIN'];
    client = await db.connect();
    // One consistent snapshot: authorized empty history is [], unauthorized is 404.
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await requireReviewedIncidentScope(client);
    const incident = await client.query(
      `SELECT i.*, o.police_id AS updated_by_police_id, o.first_name AS updated_by_first_name,
       o.last_name AS updated_by_last_name FROM incidents i
       LEFT JOIN officers o ON o.id = i.updated_by_officer_id WHERE i.id = $1 AND ${access}`, values);
    if (!incident.rows.length) throw new HttpError(404, 'Incident not found');
    let data: unknown;
    if (section === 'detail') {
      data = { ...incident.rows[0], can_edit: !['APPROVED', 'CLOSED'].includes(incident.rows[0].status) };
    } else {
      const queries = {
        history: `SELECT h.*, o.police_id AS updated_by_police_id,
          o.first_name AS updated_by_first_name, o.last_name AS updated_by_last_name
          FROM incident_status_history h JOIN incidents i ON i.id = h.incident_id
          LEFT JOIN officers o ON o.id = h.updated_by_officer_id
          WHERE i.id = $1 AND ${access} ORDER BY h.created_at, h.id`,
        parties: `SELECT ip.id, ip.incident_id, ip.person_id, ip.role, ip.notes, ip.created_at,
          p.first_name, p.last_name, p.middle_name, p.national_id_number,
          p.driver_license_number, p.primary_phone, p.city
          FROM incident_parties ip JOIN incidents i ON i.id = ip.incident_id
          LEFT JOIN persons p ON p.id = ip.person_id
          WHERE i.id = $1 AND ${access} ORDER BY ip.created_at, ip.id`,
        assignments: `SELECT a.*, o.police_id AS assigned_officer_police_id,
          o.first_name AS assigned_officer_first_name, o.last_name AS assigned_officer_last_name,
          creator.police_id AS assigned_by_police_id, revoker.police_id AS revoked_by_police_id
          FROM incident_assignments a JOIN incidents i ON i.id = a.incident_id
          JOIN officers o ON o.id = a.officer_id JOIN officers creator ON creator.id = a.assigned_by_officer_id
          LEFT JOIN officers revoker ON revoker.id = a.revoked_by_officer_id
          WHERE i.id = $1 AND ${access} ORDER BY a.assigned_at, a.id`,
        'edit-history': `SELECT h.*, o.police_id AS edited_by_police_id,
          o.first_name AS edited_by_first_name, o.last_name AS edited_by_last_name
          FROM incident_edit_history h JOIN incidents i ON i.id = h.incident_id
          JOIN officers o ON o.id = h.edited_by_officer_id
          WHERE i.id = $1 AND ${access} ORDER BY h.created_at, h.id`
      };
      data = (await client.query(queries[section], values)).rows;
    }
    await client.query('COMMIT');
    res.json(data);
  } catch (error) {
    if (client) { try { await client.query('ROLLBACK'); } catch { console.error('INCIDENT READ ROLLBACK FAILED'); } }
    fail(res, error);
  } finally { client?.release(); }
}
router.get('/:incidentId/history', async (req: AuthenticatedRequest, res) => { await readIncident(req, res, 'history'); });
router.get('/:incidentId/parties', async (req: AuthenticatedRequest, res) => { await readIncident(req, res, 'parties'); });
router.get('/:incidentId/assignments', async (req: AuthenticatedRequest, res) => { await readIncident(req, res, 'assignments'); });
router.get('/:incidentId/edit-history', async (req: AuthenticatedRequest, res) => { await readIncident(req, res, 'edit-history'); });
router.get('/:incidentId', async (req: AuthenticatedRequest, res) => { await readIncident(req, res, 'detail'); });

router.post('/:incidentId/assignments', requireAdmin, async (req: AuthenticatedRequest, res) => {
  await transaction(req, res, async (client, user) => {
    const incidentId = idOf(req.params.incidentId);
    const input = body(assignBody, req.body);
    const incident = await lockIncident(client, incidentId, user);
    checkVersion(incident, input.expectedVersion);
    const officer = await client.query('SELECT id FROM officers WHERE id = $1 FOR KEY SHARE', [input.officerId]);
    if (!officer.rows.length) throw new HttpError(400, 'Selected officer does not exist.');
    const existing = await client.query(
      'SELECT id FROM incident_assignments WHERE incident_id = $1 AND officer_id = $2 AND revoked_at IS NULL',
      [incidentId, input.officerId]);
    if (existing.rows.length) throw new HttpError(409, 'Officer is already actively assigned.');
    const result = await client.query(
      `INSERT INTO incident_assignments (incident_id, officer_id, assigned_by_officer_id, assignment_reason)
       VALUES ($1,$2,$3,$4) RETURNING *`, [incidentId, input.officerId, user.userId, input.assignmentReason]);
    const newVersion = await bump(client, incident, user);
    return { assignment: result.rows[0], row_version: newVersion };
  });
});
router.post('/:incidentId/assignments/:assignmentId/revoke', requireAdmin, async (req: AuthenticatedRequest, res) => {
  await transaction(req, res, async (client, user) => {
    const incidentId = idOf(req.params.incidentId);
    const assignmentId = idOf(req.params.assignmentId);
    const input = body(revokeBody, req.body);
    const incident = await lockIncident(client, incidentId, user);
    checkVersion(incident, input.expectedVersion);
    const existing = await client.query(
      'SELECT * FROM incident_assignments WHERE id = $1 AND incident_id = $2 FOR UPDATE', [assignmentId, incidentId]);
    if (!existing.rows.length) throw new HttpError(404, 'Assignment not found');
    if (existing.rows[0].revoked_at) throw new HttpError(409, 'Assignment is already revoked.');
    const result = await client.query(
      `UPDATE incident_assignments SET revoked_at = GREATEST(clock_timestamp(), assigned_at), revoked_by_officer_id = $1,
       revocation_reason = $2 WHERE id = $3 RETURNING *`, [user.userId, input.revocationReason, assignmentId]);
    const newVersion = await bump(client, incident, user);
    return { assignment: result.rows[0], row_version: newVersion };
  });
});
router.patch('/:incidentId/details', async (req: AuthenticatedRequest, res) => {
  await transaction(req, res, async (client, user) => {
    const incidentId = idOf(req.params.incidentId);
    const input = body(detailBody, req.body);
    const incident = await lockIncident(client, incidentId, user);
    checkEditable(incident);
    checkVersion(incident, input.expectedVersion);
    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};
    if (input.title !== undefined && input.title !== incident.title) {
      before.title = incident.title; after.title = input.title;
    }
    if (input.description !== undefined && input.description !== incident.description) {
      before.description = incident.description; after.description = input.description;
    }
    if (input.locationText !== undefined && input.locationText !== incident.location_text) {
      before.location_text = incident.location_text; after.location_text = input.locationText;
    }
    if (!Object.keys(after).length) throw new HttpError(400, 'No incident detail changed.');
    await client.query('UPDATE incidents SET title = $1, description = $2, location_text = $3 WHERE id = $4',
      [input.title ?? incident.title, input.description ?? incident.description,
        input.locationText ?? incident.location_text, incidentId]);
    const newVersion = await bump(client, incident, user);
    await audit(client, incident, user, 'DETAILS_UPDATED', null, input.changeReason, newVersion, before, after);
    return (await client.query('SELECT * FROM incidents WHERE id = $1', [incidentId])).rows[0];
  });
});
router.post('/:incidentId/parties', async (req: AuthenticatedRequest, res) => {
  await transaction(req, res, async (client, user) => {
    const incidentId = idOf(req.params.incidentId);
    const input = body(addPartyBody, req.body);
    const incident = await lockIncident(client, incidentId, user);
    checkEditable(incident);
    checkVersion(incident, input.expectedVersion);
    await checkRole(client, input.role);
    const person = await client.query('SELECT id FROM persons WHERE id = $1 FOR KEY SHARE', [input.personId]);
    if (!person.rows.length) throw new HttpError(400, 'Selected person does not exist.');
    const existing = await client.query('SELECT id FROM incident_parties WHERE incident_id = $1 AND person_id = $2',
      [incidentId, input.personId]);
    if (existing.rows.length) throw new HttpError(409, 'Person is already linked to this incident.');
    const result = await client.query(
      'INSERT INTO incident_parties (id, incident_id, person_id, role, notes, created_at) VALUES (gen_random_uuid(),$1,$2,$3,$4,NOW()) RETURNING *',
      [incidentId, input.personId, input.role, input.notes || null]);
    const party = result.rows[0] as Party;
    const newVersion = await bump(client, incident, user);
    await audit(client, incident, user, 'PARTY_ADDED', party.id, input.changeReason, newVersion, {}, snapshot(party));
    return { ...party, row_version: newVersion };
  });
});
async function changeParty(req: AuthenticatedRequest, res: Response, remove: boolean): Promise<void> {
  await transaction(req, res, async (client, user) => {
    const partyId = idOf(req.params.partyId);
    const input = remove ? body(removeBody, req.body) : body(partyBody, req.body);
    // Discover parent, lock parent FIRST, authorize, then lock/recheck link.
    // No party data is sent to the caller before the access check.
    const reference = await client.query('SELECT incident_id FROM incident_parties WHERE id = $1', [partyId]);
    if (!reference.rows.length) throw new HttpError(404, 'Incident party not found');
    const incident = await lockIncident(client, reference.rows[0].incident_id, user);
    checkEditable(incident);
    checkVersion(incident, input.expectedVersion);
    const result = await client.query(
      'SELECT * FROM incident_parties WHERE id = $1 AND incident_id = $2 FOR UPDATE', [partyId, incident.id]);
    if (!result.rows.length) throw new HttpError(404, 'Incident party not found');
    const oldParty = result.rows[0] as Party;
    let updated: Party | undefined;
    let before: Record<string, unknown>;
    let after: Record<string, unknown>;
    if (remove) {
      before = snapshot(oldParty); after = {};
      await client.query('DELETE FROM incident_parties WHERE id = $1', [partyId]);
    } else {
      const edit = body(partyBody, req.body);
      const nextNotes = edit.notes === undefined ? oldParty.notes : edit.notes || null;
      await checkRole(client, edit.role);
      before = {}; after = {};
      if (edit.role !== oldParty.role) { before.role = oldParty.role; after.role = edit.role; }
      if (nextNotes !== oldParty.notes) { before.notes = oldParty.notes; after.notes = nextNotes; }
      if (!Object.keys(after).length) throw new HttpError(400, 'No linked-person information changed.');
      const changed = await client.query('UPDATE incident_parties SET role = $1, notes = $2 WHERE id = $3 RETURNING *',
        [edit.role, nextNotes, partyId]);
      updated = changed.rows[0] as Party;
    }
    const newVersion = await bump(client, incident, user);
    await audit(client, incident, user, remove ? 'PARTY_REMOVED' : 'PARTY_UPDATED',
      partyId, input.changeReason, newVersion, before, after);
    return remove ? { success: true, row_version: newVersion } : { ...updated, row_version: newVersion };
  });
}
router.patch('/parties/:partyId', async (req: AuthenticatedRequest, res) => { await changeParty(req, res, false); });
router.delete('/parties/:partyId', async (req: AuthenticatedRequest, res) => { await changeParty(req, res, true); });

export default router;

// Reviewed deployment-only helpers. They never acquire or release a client.
async function requireReviewedIncidentScope(client: PoolClient) {
  try {
    const scope = await assertDeploymentScope(client);
    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') {
      throw new Error('INVALID_INCIDENT_SCOPE_MODE');
    }
    return scope;
  } catch {
    throw new HttpError(503, "Incident service requires reviewed deployment scope.");
  }
}
async function reviewedIncidentPartyRoleSql(client: PoolClient): Promise<string> {
  const scope = await requireReviewedIncidentScope(client);
  return scope.mode === 'LOCAL_TEST' ? 'SELECT code FROM incident_party_roles WHERE code = $1 AND active = TRUE FOR SHARE' : "SELECT code FROM private_beta.lock_incident_party_role($1::text)";
}
