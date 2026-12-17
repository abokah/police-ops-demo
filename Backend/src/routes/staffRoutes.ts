// NEW FILE: Backend/src/routes/staffRoutes.ts
// Requires migration 011. Mount at /api/v1/staff; all routes ADMIN-only.
// GET /?q=&limit=30&offset=0 -> paginated directory
// GET /:officerId -> profile; GET /:officerId/history -> paginated history
// PATCH /:officerId -> {expectedVersion,changeReason,firstName?,lastName?,
//                       badgeNumber?,rank?,division?}
// Optional edited fields may be null; blank text becomes null.
// No passwords selected. No police ID/role/password changes, account
// creation, deactivation, shifts or deletion in this first-stage router.
// Direct SQL and other writers are not automatically audited here.
import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';

const router = Router();
router.use(requireAuth, requireAdmin);
const uuid = z.string().uuid();
const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(1000000).default(0)
});
const listSchema = pageSchema.extend({ q: z.string().trim().max(200).default('') }).strict();
const historySchema = pageSchema.strict();
function editableText(max: number) { return z.string().trim().max(max).nullable().optional(); }
const editSchema = z.object({
  expectedVersion: z.number().int().min(1).max(2147483647),
  changeReason: z.string().trim().min(5).max(2000),
  firstName: editableText(200), lastName: editableText(200),
  badgeNumber: editableText(100), rank: editableText(100), division: editableText(200)
}).strict().refine(v => v.firstName !== undefined || v.lastName !== undefined ||
  v.badgeNumber !== undefined || v.rank !== undefined || v.division !== undefined,
  { message: 'Provide at least one editable profile field.' });
function columns(alias: string) {
  // Alias is an internal constant, never user input.
  return ['id', 'police_id', 'role', 'first_name', 'last_name', 'badge_number',
    'rank', 'division', 'profile_version', 'created_at', 'updated_at']
    .map(column => `${alias}.${column}`).join(', ');
}
class StaffError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function officerReference(value: unknown): string {
  const parsed = uuid.safeParse(value);
  if (!parsed.success) throw new StaffError(400, 'Invalid officer reference.');
  return parsed.data.toLowerCase();
}
function fail(res: Response, error: unknown) {
  if (error instanceof StaffError) { res.status(error.status).json({ message: error.message }); return; }
  const code = (error as { code?: string } | null)?.code;
  if (code === '23505') {
    res.status(409).json({ message: 'A profile value or history version conflicts with an existing record. Refresh and review.' }); return;
  }
  if (code === '40P01' || code === '40001') {
    res.status(409).json({ message: 'A concurrent update prevented this change. Refresh and review before retrying.' }); return;
  }
  console.error('STAFF ROUTE ERROR', code || 'UNKNOWN'); // No raw data/errors.
  res.status(500).json({ message: 'Staff request was not confirmed. Refresh and check profile/history before retrying.' });
}
function pageResult(items: unknown[], totalText: string, limit: number, offset: number) {
  const total = Number(totalText);
  if (!Number.isSafeInteger(total) || total < 0) throw new StaffError(503, 'Could not determine the staff result total.');
  return { items, total, limit, offset, hasMore: offset + items.length < total };
}
async function readSnapshot(res: Response, work: (client: PoolClient) => Promise<unknown>) {
  let client: PoolClient | undefined;
  try {
    client = await db.connect();
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await work(client);
    await client.query('COMMIT');
    res.json(result);
  } catch (error) {
    if (client) { try { await client.query('ROLLBACK'); } catch { console.error('STAFF READ ROLLBACK FAILED'); } }
    fail(res, error);
  } finally { client?.release(); }
}

router.get('/', async (req: AuthenticatedRequest, res) => {
  const parsed = listSchema.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ message: 'Check search text, limit (1-100), and offset.' }); return; }
  const { q, limit, offset } = parsed.data;
  await readSnapshot(res, async client => {
    const filter = `WHERE ($1 = '' OR o.police_id ILIKE $2 OR o.first_name ILIKE $2
      OR o.last_name ILIKE $2 OR o.badge_number ILIKE $2 OR o.rank ILIKE $2 OR o.division ILIKE $2
      OR (COALESCE(o.first_name, '') || ' ' || COALESCE(o.last_name, '')) ILIKE $2)`;
    const count = await client.query(`SELECT COUNT(*)::text AS total FROM officers o ${filter}`, [q, `%${q}%`]);
    const rows = await client.query(
      `SELECT ${columns('o')} FROM officers o ${filter}
       ORDER BY o.last_name NULLS LAST, o.first_name NULLS LAST, o.police_id, o.id
       LIMIT $3 OFFSET $4`, [q, `%${q}%`, limit, offset]);
    return pageResult(rows.rows, count.rows[0].total, limit, offset);
  });
});
router.get('/:officerId/history', async (req: AuthenticatedRequest, res) => {
  const id = uuid.safeParse(req.params.officerId);
  const parsed = historySchema.safeParse(req.query);
  if (!id.success || !parsed.success) { res.status(400).json({ message: 'Check officer reference and history pagination.' }); return; }
  const { limit, offset } = parsed.data;
  await readSnapshot(res, async client => {
    const exists = await client.query('SELECT id FROM officers WHERE id = $1', [id.data]);
    if (!exists.rows.length) throw new StaffError(404, 'Officer not found');
    const count = await client.query('SELECT COUNT(*)::text AS total FROM officer_profile_history WHERE officer_id = $1', [id.data]);
    const rows = await client.query(
      `SELECT h.id, h.officer_id, h.edited_by_officer_id, h.change_reason,
       h.previous_version, h.new_version, h.before_data, h.after_data, h.created_at,
       a.police_id AS edited_by_police_id, a.first_name AS edited_by_first_name,
       a.last_name AS edited_by_last_name
       FROM officer_profile_history h JOIN officers a ON a.id = h.edited_by_officer_id
       WHERE h.officer_id = $1 ORDER BY h.created_at DESC, h.id DESC LIMIT $2 OFFSET $3`,
      [id.data, limit, offset]);
    return pageResult(rows.rows, count.rows[0].total, limit, offset);
  });
});
router.get('/:officerId', async (req: AuthenticatedRequest, res) => {
  try {
    const id = officerReference(req.params.officerId);
    const result = await db.query(`SELECT ${columns('o')} FROM officers o WHERE o.id = $1`, [id]);
    if (!result.rows.length) throw new StaffError(404, 'Officer not found');
    res.json(result.rows[0]);
  } catch (error) { fail(res, error); }
});
router.patch('/:officerId', async (req: AuthenticatedRequest, res) => {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  const id = uuid.safeParse(req.params.officerId);
  const parsed = editSchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    res.status(400).json({ message: 'Check editable fields, text limits, profile version, and a reason of 5-2000 characters. Account/security fields are not editable here.' });
    return;
  }
  const officerId = id.data.toLowerCase();
  const actorId = req.user.userId.toLowerCase();
  const input = parsed.data;
  let client: PoolClient | undefined;
  try {
    client = await db.connect();
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    // Lock actor and target in stable UUID order. This rechecks current
    // admin role and prevents crossed profile edits from taking opposite
    // lock orders. No password columns are read even for authorization.
    const locked = await client.query(
      `SELECT ${columns('o')} FROM officers o WHERE o.id = ANY($1::uuid[])
       ORDER BY o.id FOR UPDATE`, [[actorId, officerId]]);
    const actor = locked.rows.find((row: any) => row.id === actorId);
    if (!actor || actor.role !== 'ADMIN') throw new StaffError(403, 'Admin access required');
    const target = locked.rows.find((row: any) => row.id === officerId);
    if (!target) throw new StaffError(404, 'Officer not found');
    if (target.profile_version !== input.expectedVersion) {
      throw new StaffError(409, 'This officer profile changed. Refresh and review before editing.');
    }
    if (target.profile_version === 2147483647) throw new StaffError(409, 'Profile version limit reached. Database maintenance is required before further edits.');
    const mapping = {
      firstName: 'first_name', lastName: 'last_name', badgeNumber: 'badge_number',
      rank: 'rank', division: 'division'
    } as const;
    const before: Record<string, string | null> = {};
    const after: Record<string, string | null> = {};
    for (const key of Object.keys(mapping) as (keyof typeof mapping)[]) {
      const value = input[key];
      if (value === undefined) continue;
      const column = mapping[key];
      const next = value || null;
      if (target[column] !== next) { before[column] = target[column]; after[column] = next; }
    }
    if (!Object.keys(after).length) throw new StaffError(400, 'No profile field changed.');
    const nextValue = (column: string) => Object.prototype.hasOwnProperty.call(after, column) ? after[column] : target[column];
    const updated = await client.query(
      `UPDATE officers o SET first_name = $1, last_name = $2, badge_number = $3,
       rank = $4, division = $5, updated_at = NOW(), profile_version = profile_version + 1
       WHERE o.id = $6 AND o.profile_version = $7 RETURNING ${columns('o')}`,
      [nextValue('first_name'), nextValue('last_name'), nextValue('badge_number'),
        nextValue('rank'), nextValue('division'), officerId, input.expectedVersion]);
    if (!updated.rows.length) throw new StaffError(409, 'Profile changed. Refresh and review.');
    const result = updated.rows[0];
    await client.query(
      `INSERT INTO officer_profile_history (
        officer_id, edited_by_officer_id, change_reason, previous_version,
        new_version, before_data, after_data
       ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb)`,
      [officerId, actorId, input.changeReason, target.profile_version,
        result.profile_version, JSON.stringify(before), JSON.stringify(after)]);
    await client.query('COMMIT');
    res.json(result);
  } catch (error) {
    if (client) { try { await client.query('ROLLBACK'); } catch { console.error('STAFF EDIT ROLLBACK FAILED'); } }
    fail(res, error);
  } finally { client?.release(); }
});
export default router;
