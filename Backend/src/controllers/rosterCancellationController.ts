// NEW FILE: Backend/src/controllers/rosterCancellationController.ts
// Migration 012 required. Mount POST /roster/shifts/:shiftId/cancel with
// requireAdmin. Body: {expectedVersion,cancellationReason}. No deletes.
// Revoke active lifecycle rows first, then cancel + one versioned summary,
// all in one transaction. If response is lost, inspect before retrying.
import { Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import type { AuthenticatedRequest } from '../middleware/auth';
const uuid = z.string().uuid();
const schema = z.object({
  expectedVersion: z.number().int().min(1).max(2147483647),
  cancellationReason: z.string().trim().min(5).max(2000)
}).strict();
class CancelError extends Error { constructor(public status: number, message: string) { super(message); } }
function fail(res: Response, e: unknown) {
  if (e instanceof CancelError) { res.status(e.status).json({ message: e.message }); return; }
  const code = (e as {code?: string} | null)?.code;
  if (code === '40001' || code === '40P01' || code === '23505') {
    res.status(409).json({ message: 'Cancellation conflict. Refresh shift/assignments/history and review before retrying.' }); return;
  }
  if (code === '23514' || code === '23503') {
    res.status(400).json({ message: 'Shift state changed or cancellation fields failed validation. Review current records.' }); return;
  }
  console.error('SHIFT CANCEL ERROR', code || 'UNKNOWN');
  res.status(500).json({ message: 'Cancellation not confirmed. Inspect current shift and assignments before another attempt.' });
}

export async function cancelShiftController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  if (req.user.role !== 'ADMIN') { res.status(403).json({ message: 'Admin access required' }); return; }
  const id = uuid.safeParse(req.params.shiftId); const parsed = schema.safeParse(req.body);
  if (!id.success || !parsed.success) { res.status(400).json({ message: 'Check shift reference, reviewed version and cancellation reason.' }); return; }
  const shiftId = id.data.toLowerCase(); const actorId = req.user.userId.toLowerCase(); const v = parsed.data;
  let c: PoolClient | undefined;
  try {
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const role = await c.query('SELECT role FROM officers WHERE id = $1', [actorId]);
    if (!role.rows.length || role.rows[0].role !== 'ADMIN') throw new CancelError(403, 'Admin access required');
    const peek = await c.query('SELECT officer_id FROM staff_shift_assignments WHERE shift_id = $1 AND revoked_at IS NULL', [shiftId]);
    const ids = [actorId, ...peek.rows.map((r: any) => r.officer_id)];
    // Same officer-first lock ordering as other roster mutations.
    const staff = await c.query('SELECT id, role FROM officers WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [ids]);
    if (!staff.rows.some((r: any) => r.id === actorId && r.role === 'ADMIN')) throw new CancelError(403, 'Admin access required');
    const shifts = await c.query('SELECT id, status, row_version FROM staff_shifts WHERE id = $1 FOR UPDATE', [shiftId]);
    const shift = shifts.rows[0];
    if (!shift) throw new CancelError(404, 'Shift not found');
    if (shift.status === 'CANCELLED') throw new CancelError(409, 'Shift already cancelled. Review current history.');
    if (shift.row_version !== v.expectedVersion) throw new CancelError(409, 'Shift changed. Refresh assignments/history before cancellation.');
    if (shift.row_version === 2147483647) throw new CancelError(409, 'Shift version limit requires maintenance.');
    const active = await c.query('SELECT id, officer_id FROM staff_shift_assignments WHERE shift_id = $1 AND revoked_at IS NULL ORDER BY id FOR UPDATE', [shiftId]);
    const locked = new Set(staff.rows.map((r: any) => r.id));
    if (active.rows.some((r: any) => !locked.has(r.officer_id))) throw new CancelError(409, 'Assignment set changed. Refresh and review before cancelling.');
    const revoked = await c.query(`UPDATE staff_shift_assignments
      SET revoked_at = GREATEST(clock_timestamp(), assigned_at),
      revoked_by_officer_id = $1, revocation_reason = $2
      WHERE shift_id = $3 AND revoked_at IS NULL RETURNING id, officer_id, revoked_at`,
      [actorId, v.cancellationReason, shiftId]);
    if (revoked.rows.length !== active.rows.length) throw new CancelError(409, 'Assignment set changed. Cancellation stopped for review.');
    const cancelled = await c.query(`UPDATE staff_shifts SET status = 'CANCELLED',
      cancelled_at = clock_timestamp(), cancelled_by_officer_id = $1,
      cancellation_reason = $2, updated_by_officer_id = $1,
      updated_at = NOW(), row_version = row_version + 1
      WHERE id = $3 AND row_version = $4 RETURNING id, title, status, row_version,
      starts_at, ends_at, country_code, country_name, region_name, timezone_name,
      cancelled_at, cancelled_by_officer_id, cancellation_reason`,
      [actorId, v.cancellationReason, shiftId, v.expectedVersion]);
    if (!cancelled.rows.length) throw new CancelError(409, 'Shift changed. Refresh and review.');
    const result = JSON.parse(JSON.stringify(cancelled.rows[0]));
    const before = { status: shift.status, active_assignment_ids: active.rows.map((r: any) => r.id) };
    const after = { status: result.status, cancelled_at: result.cancelled_at,
      cancellation_reason: v.cancellationReason, revoked_assignment_ids: revoked.rows.map((r: any) => r.id) };
    await c.query(`INSERT INTO staff_shift_history (
      shift_id, event_type, acted_by_officer_id, reason, previous_version,
      new_version, before_data, after_data
      ) VALUES ($1,'SHIFT_CANCELLED',$2,$3,$4,$5,$6::jsonb,$7::jsonb)`,
      [shiftId, actorId, v.cancellationReason, shift.row_version, result.row_version,
        JSON.stringify(before), JSON.stringify(after)]);
    await c.query('COMMIT');
    res.json({ shift: result, revoked_assignment_ids: after.revoked_assignment_ids });
  } catch (e) {
    if (c) { try { await c.query('ROLLBACK'); } catch { console.error('SHIFT CANCEL ROLLBACK FAILED'); } }
    fail(res, e);
  } finally { c?.release(); }
}

