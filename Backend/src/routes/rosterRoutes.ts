// NEW FILE: Backend/src/routes/rosterRoutes.ts
// READ PHASE ONLY. Requires migration 012. Mount /api/v1/roster.
// All routes require OFFICER auth; admin-wide shift routes also require ADMIN.
// Regions/config: reviewed configuration, not GPS/IP detection.
// My shifts: authenticated officer only, never a caller-supplied officer ID.
// Active assignment means not revoked, NOT proof of attendance/on-duty.
// Times are absolute instants; use returned timezone_name for roster display.
// Create/edit/cancel/assign/revoke and friendly overlap errors come next.
import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { createShiftController } from '../controllers/rosterWriteController';
import {
  assignOfficerToShiftController,
  revokeShiftAssignmentController
} from '../controllers/rosterAssignmentController';
import { cancelShiftController } from '../controllers/rosterCancellationController';
import { resolveRosterLocalTimeController } from '../controllers/rosterTimezoneController';

const router = Router();
router.use(requireAuth);
router.post('/resolve-local-time', requireAdmin, resolveRosterLocalTimeController);
router.post(
  '/shifts/:shiftId/assignments/:assignmentId/revoke',
  requireAdmin,
  revokeShiftAssignmentController
);
router.post('/shifts/:shiftId/assignments', requireAdmin, assignOfficerToShiftController);
router.post('/shifts/:shiftId/cancel', requireAdmin, cancelShiftController);
router.post('/shifts', requireAdmin, createShiftController);
const uuid = z.string().uuid();
const country = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional();
const instant = z.string().datetime({ offset: true })
  .refine(v => Number.isFinite(Date.parse(v)), { message: 'Invalid datetime/offset.' })
  .transform(v => new Date(v).toISOString()).optional();
const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(1000000).default(0)
});
const listBase = pageSchema.extend({ from: instant, until: instant, countryCode: country });
const ordered = (v: { from?: string; until?: string }) => !v.from || !v.until || Date.parse(v.from) < Date.parse(v.until);
const adminQuery = listBase.extend({
  q: z.string().trim().max(200).default(''), status: z.enum(['SCHEDULED', 'CANCELLED']).optional()
}).strict().refine(ordered, { message: 'Until must be after from.' });
const myQuery = listBase.extend({ includeRevoked: z.enum(['true', 'false']).default('false') })
  .strict().refine(ordered, { message: 'Until must be after from.' });
const historyQuery = pageSchema.strict();
const regionsQuery = z.object({ countryCode: country }).strict();
const SHIFT_COLUMNS = ['id','title','operating_region_id','region_version','country_code','country_name',
  'region_name','timezone_name','starts_at','ends_at','division','location_text','notes','status','row_version',
  'created_by_officer_id','updated_by_officer_id','created_at','updated_at','cancelled_at',
  'cancelled_by_officer_id','cancellation_reason'].map(k => `s.${k}`).join(', ');
class RosterError extends Error { constructor(public status: number, message: string) { super(message); } }
function fail(res: Response, e: unknown) {
  if (e instanceof RosterError) { res.status(e.status).json({ message: e.message }); return; }
  console.error('ROSTER READ ERROR', (e as {code?: string} | null)?.code || 'UNKNOWN');
  res.status(500).json({ message: 'Could not load roster data.' });
}
function page(items: unknown[], text: string, limit: number, offset: number) {
  const total = Number(text);
  if (!Number.isSafeInteger(total) || total < 0) throw new RosterError(503, 'Roster total unavailable.');
  return { items, total, limit, offset, hasMore: offset + items.length < total };
}
async function read(res: Response, work: (c: PoolClient) => Promise<unknown>) {
  let c: PoolClient | undefined;
  try {
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await work(c); await c.query('COMMIT'); res.json(result);
  } catch (e) {
    if (c) { try { await c.query('ROLLBACK'); } catch { console.error('ROSTER READ ROLLBACK FAILED'); } }
    fail(res, e);
  } finally { c?.release(); }
}

router.get('/config', async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id AS region_id, c.country_code, c.country_name, r.region_code,
       r.region_name, r.timezone_name, r.region_version
       FROM roster_settings cfg JOIN roster_operating_regions r ON r.id = cfg.default_region_id
       JOIN roster_countries c ON c.country_code = r.country_code
       WHERE cfg.singleton = TRUE AND c.active = TRUE AND r.active = TRUE`);
    // No silent fallback to GMT if deployment configuration becomes invalid.
    res.json({ defaultRegion: result.rows[0] || null });
  } catch (e) { fail(res, e); }
});
router.get('/regions', async (req: AuthenticatedRequest, res) => {
  const parsed = regionsQuery.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ message: 'Use a two-letter configured country code.' }); return; }
  try {
    const result = await db.query(
      `SELECT r.id AS region_id, c.country_code, c.country_name, r.region_code,
       r.region_name, r.timezone_name, r.region_version
       FROM roster_operating_regions r JOIN roster_countries c ON c.country_code = r.country_code
       WHERE r.active = TRUE AND c.active = TRUE AND ($1::text IS NULL OR c.country_code = $1)
       ORDER BY c.country_name, r.region_name, r.id`, [parsed.data.countryCode || null]);
    res.json(result.rows);
  } catch (e) { fail(res, e); }
});
router.get('/shifts', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const parsed = adminQuery.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ message: 'Check search/status/country, pagination and explicit-offset from/until datetimes.' }); return; }
  const { from, until, countryCode, status, q, limit, offset } = parsed.data;
  const values = [from || null, until || null, countryCode || null, status || null, q ? `%${q}%` : null];
  await read(res, async c => {
    const filter = `WHERE ($1::timestamptz IS NULL OR s.ends_at > $1)
      AND ($2::timestamptz IS NULL OR s.starts_at < $2)
      AND ($3::text IS NULL OR s.country_code = $3)
      AND ($4::text IS NULL OR s.status = $4)
      AND ($5::text IS NULL OR s.title ILIKE $5 OR s.division ILIKE $5 OR s.location_text ILIKE $5)`;
    const count = await c.query(`SELECT COUNT(*)::text AS total FROM staff_shifts s ${filter}`, values);
    const rows = await c.query(`SELECT ${SHIFT_COLUMNS},
      (SELECT COUNT(*)::int FROM staff_shift_assignments a WHERE a.shift_id = s.id AND a.revoked_at IS NULL) AS active_assignment_count
      FROM staff_shifts s ${filter} ORDER BY s.starts_at, s.id LIMIT $6 OFFSET $7`, [...values, limit, offset]);
    return page(rows.rows, count.rows[0].total, limit, offset);
  });
});
router.get('/my-shifts', async (req: AuthenticatedRequest, res) => {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  const parsed = myQuery.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ message: 'Check country, pagination, includeRevoked=true/false and explicit-offset from/until datetimes.' }); return; }
  const { from, until, countryCode, includeRevoked, limit, offset } = parsed.data;
  const values = [req.user.userId, from || null, until || null, countryCode || null, includeRevoked === 'true'];
  await read(res, async c => {
    const filter = `WHERE a.officer_id = $1
      AND ($2::timestamptz IS NULL OR a.ends_at > $2)
      AND ($3::timestamptz IS NULL OR a.starts_at < $3)
      AND ($4::text IS NULL OR s.country_code = $4)
      AND ($5::boolean OR a.revoked_at IS NULL)`;
    const join = 'FROM staff_shift_assignments a JOIN staff_shifts s ON s.id = a.shift_id';
    const count = await c.query(`SELECT COUNT(*)::text AS total ${join} ${filter}`, values);
    // Revoked history uses its own immutable period/title snapshot. Do not
    // present later changes to mutable location/notes as historical facts.
    const rows = await c.query(`SELECT a.id AS assignment_id, a.shift_id,
      a.shift_title_snapshot AS shift_title, a.starts_at, a.ends_at, a.timezone_name,
      a.assigned_at, a.assignment_reason, a.revoked_at, a.revocation_reason,
      s.country_code, s.country_name, s.region_name, s.status AS shift_status,
      CASE WHEN a.revoked_at IS NULL THEN s.division ELSE NULL END AS division,
      CASE WHEN a.revoked_at IS NULL THEN s.location_text ELSE NULL END AS location_text,
      CASE WHEN a.revoked_at IS NULL THEN s.notes ELSE NULL END AS notes
      ${join} ${filter} ORDER BY a.starts_at, a.id LIMIT $6 OFFSET $7`, [...values, limit, offset]);
    return page(rows.rows, count.rows[0].total, limit, offset);
  });
});
router.get('/shifts/:shiftId/history', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.shiftId);
  const parsed = historyQuery.safeParse(req.query);
  if (!id.success || !parsed.success) { res.status(400).json({ message: 'Check shift reference and history pagination.' }); return; }
  const { limit, offset } = parsed.data;
  await read(res, async c => {
    const exists = await c.query('SELECT id FROM staff_shifts WHERE id = $1', [id.data]);
    if (!exists.rows.length) throw new RosterError(404, 'Shift not found');
    const count = await c.query('SELECT COUNT(*)::text AS total FROM staff_shift_history WHERE shift_id = $1', [id.data]);
    const rows = await c.query(`SELECT h.id, h.shift_id, h.event_type, h.assignment_id,
      h.officer_id, h.reason, h.previous_version, h.new_version, h.before_data, h.after_data,
      h.created_at, o.police_id AS acted_by_police_id
      FROM staff_shift_history h JOIN officers o ON o.id = h.acted_by_officer_id
      WHERE h.shift_id = $1 ORDER BY h.created_at DESC, h.id DESC LIMIT $2 OFFSET $3`, [id.data, limit, offset]);
    return page(rows.rows, count.rows[0].total, limit, offset);
  });
});
router.get('/shifts/:shiftId', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.shiftId);
  if (!id.success) { res.status(400).json({ message: 'Invalid shift reference.' }); return; }
  await read(res, async c => {
    const shifts = await c.query(`SELECT ${SHIFT_COLUMNS} FROM staff_shifts s WHERE s.id = $1`, [id.data]);
    if (!shifts.rows.length) throw new RosterError(404, 'Shift not found');
    const assignments = await c.query(`SELECT a.id, a.shift_id, a.officer_id,
      a.starts_at, a.ends_at, a.timezone_name, a.shift_title_snapshot,
      a.assignment_reason, a.assigned_at, a.revoked_at, a.revocation_reason,
      o.police_id, o.first_name, o.last_name,
      assigner.police_id AS assigned_by_police_id, revoker.police_id AS revoked_by_police_id
      FROM staff_shift_assignments a JOIN officers o ON o.id = a.officer_id
      JOIN officers assigner ON assigner.id = a.assigned_by_officer_id
      LEFT JOIN officers revoker ON revoker.id = a.revoked_by_officer_id
      WHERE a.shift_id = $1 ORDER BY a.assigned_at, a.id`, [id.data]);
    return { shift: shifts.rows[0], assignments: assignments.rows };
  });
});
export default router;
