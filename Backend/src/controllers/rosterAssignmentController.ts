// COMPLETE REPLACEMENT: Backend/src/controllers/rosterAssignmentController.ts
// Requires migration 012. Add POST /roster/shifts/:shiftId/assignments with
// requireAdmin. Body: {officerId,expectedVersion,assignmentReason} only.
// No overlap override. UTC ranges are checked across all configured regions.
// Same-request retry may return 409 after commit: refresh assignment/history,
// never substitute a version and resend blindly.
// Revocation: POST /shifts/:shiftId/assignments/:assignmentId/revoke with
// requireAdmin; body {expectedVersion,revocationReason}. Cancellation pending.
import { Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import type { AuthenticatedRequest } from '../middleware/auth';

const uuid = z.string().uuid();
const bodySchema = z.object({
  officerId: uuid, expectedVersion: z.number().int().min(1).max(2147483647),
  assignmentReason: z.string().trim().min(5).max(2000)
}).strict();
class AssignmentError extends Error { constructor(public status: number, message: string) { super(message); } }
async function conflict(c: PoolClient, officerId: string, starts: Date | string, ends: Date | string) {
  const result = await c.query(`SELECT a.shift_id, a.shift_title_snapshot,
    a.starts_at, a.ends_at, a.timezone_name,
    to_char(a.starts_at AT TIME ZONE a.timezone_name, 'YYYY-MM-DD HH24:MI') AS local_start,
    to_char(a.ends_at AT TIME ZONE a.timezone_name, 'YYYY-MM-DD HH24:MI') AS local_end
    FROM staff_shift_assignments a WHERE a.officer_id = $1 AND a.revoked_at IS NULL
    AND tstzrange(a.starts_at,a.ends_at,'[)') && tstzrange($2::timestamptz,$3::timestamptz,'[)')
    ORDER BY a.starts_at, a.id LIMIT 1`, [officerId, starts, ends]);
  return result.rows[0];
}
function conflictMessage(row: any) {
  return row ? `Assignment blocked: an active assignment to "${row.shift_title_snapshot}" runs from ${row.local_start} to ${row.local_end} (${row.timezone_name}) and overlaps the requested shift.`
    : 'Assignment blocked: an overlapping active assignment prevented this request. Refresh the roster and review.';
}
function codeOf(error: unknown) { return (error as {code?: string} | null)?.code; }

const revokeSchema = z.object({ expectedVersion: z.number().int().min(1).max(2147483647),
  revocationReason: z.string().trim().min(5).max(2000) }).strict();
export async function revokeShiftAssignmentController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  if (req.user.role !== 'ADMIN') { res.status(403).json({ message: 'Admin access required' }); return; }
  const sid = uuid.safeParse(req.params.shiftId); const aid = uuid.safeParse(req.params.assignmentId);
  const parsed = revokeSchema.safeParse(req.body);
  if (!sid.success || !aid.success || !parsed.success) {
    res.status(400).json({ message: 'Check shift/assignment references, reviewed version and revocation reason.' }); return;
  }
  const shiftId = sid.data.toLowerCase(); const assignmentId = aid.data.toLowerCase();
  const actorId = req.user.userId.toLowerCase(); const v = parsed.data;
  let c: PoolClient | undefined;
  try {
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const role = await c.query('SELECT role FROM officers WHERE id = $1', [actorId]);
    if (!role.rows.length || role.rows[0].role !== 'ADMIN') throw new AssignmentError(403, 'Admin access required');
    const reference = await c.query('SELECT officer_id FROM staff_shift_assignments WHERE id = $1 AND shift_id = $2', [assignmentId, shiftId]);
    if (!reference.rows.length) throw new AssignmentError(404, 'Shift assignment not found');
    const officerId = reference.rows[0].officer_id;
    const staff = await c.query('SELECT id, role FROM officers WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [[actorId, officerId]]);
    if (!staff.rows.some((r: any) => r.id === actorId && r.role === 'ADMIN')) throw new AssignmentError(403, 'Admin access required');
    const shifts = await c.query('SELECT id, status, row_version FROM staff_shifts WHERE id = $1 FOR UPDATE', [shiftId]);
    const shift = shifts.rows[0];
    if (!shift) throw new AssignmentError(404, 'Shift not found');
    if (shift.row_version !== v.expectedVersion) throw new AssignmentError(409, 'Shift changed. Refresh assignments/history before revoking.');
    if (shift.row_version === 2147483647) throw new AssignmentError(409, 'Shift version limit requires maintenance.');
    const rows = await c.query(`SELECT id, officer_id, starts_at, ends_at, timezone_name,
      shift_title_snapshot, assigned_at, revoked_at FROM staff_shift_assignments
      WHERE id = $1 AND shift_id = $2 FOR UPDATE`, [assignmentId, shiftId]);
    const old = rows.rows[0];
    if (!old) throw new AssignmentError(404, 'Shift assignment not found');
    if (old.revoked_at) throw new AssignmentError(409, 'Assignment is already revoked. Refresh its history.');
    if (shift.status !== 'SCHEDULED') throw new AssignmentError(409, 'Shift is not scheduled. Review cancellation/history.');
    const revoked = await c.query(`UPDATE staff_shift_assignments
      SET revoked_at = GREATEST(clock_timestamp(), assigned_at),
      revoked_by_officer_id = $1, revocation_reason = $2
      WHERE id = $3 AND shift_id = $4 RETURNING id, shift_id, officer_id,
      starts_at, ends_at, timezone_name, shift_title_snapshot, assigned_at,
      revoked_at, revoked_by_officer_id, revocation_reason`,
      [actorId, v.revocationReason, assignmentId, shiftId]);
    const assignment = JSON.parse(JSON.stringify(revoked.rows[0]));
    const updated = await c.query(`UPDATE staff_shifts SET row_version = row_version + 1,
      updated_by_officer_id = $1, updated_at = NOW()
      WHERE id = $2 AND row_version = $3 RETURNING row_version`, [actorId, shiftId, v.expectedVersion]);
    if (!updated.rows.length) throw new AssignmentError(409, 'Shift changed. Refresh and review.');
    const version = updated.rows[0].row_version;
    const before = { assignment_id: assignmentId, officer_id: officerId,
      starts_at: old.starts_at, ends_at: old.ends_at, timezone_name: old.timezone_name, revoked_at: null };
    const after = { assignment_id: assignmentId, officer_id: officerId,
      revoked_at: assignment.revoked_at, revocation_reason: v.revocationReason };
    await c.query(`INSERT INTO staff_shift_history (
      shift_id, event_type, assignment_id, officer_id, acted_by_officer_id,
      reason, previous_version, new_version, before_data, after_data
      ) VALUES ($1,'ASSIGNMENT_REVOKED',$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb)`,
      [shiftId, assignmentId, officerId, actorId, v.revocationReason,
        shift.row_version, version, JSON.stringify(before), JSON.stringify(after)]);
    await c.query('COMMIT'); res.json({ assignment, row_version: version });
  } catch (error) {
    if (c) { try { await c.query('ROLLBACK'); } catch { console.error('SHIFT REVOKE ROLLBACK FAILED'); } }
    if (error instanceof AssignmentError) { res.status(error.status).json({ message: error.message }); return; }
    const code = codeOf(error);
    if (code === '23505' || code === '40001' || code === '40P01') {
      res.status(409).json({ message: 'Revocation conflict. Refresh assignments/history and review before retrying.' }); return;
    }
    if (code === '23514' || code === '23503') {
      res.status(400).json({ message: 'Assignment/shift state changed or revocation fields failed validation. Review current records.' }); return;
    }
    console.error('SHIFT REVOKE ERROR', code || 'UNKNOWN');
    res.status(500).json({ message: 'Revocation not confirmed. Check current assignments/history before retrying.' });
  } finally { c?.release(); }
}


export async function assignOfficerToShiftController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  if (req.user.role !== 'ADMIN') { res.status(403).json({ message: 'Admin access required' }); return; }
  const id = uuid.safeParse(req.params.shiftId);
  const parsed = bodySchema.safeParse(req.body);
  if (!id.success || !parsed.success) {
    res.status(400).json({ message: 'Check officer/shift references, reviewed shift version, and a reason of 5-2000 characters. No period or overlap override is accepted.' }); return;
  }
  const v = parsed.data;
  const actorId = req.user.userId.toLowerCase();
  const officerId = v.officerId.toLowerCase();
  const shiftId = id.data.toLowerCase();
  let c: PoolClient | undefined;
  let period: { starts: Date | string; ends: Date | string } | undefined;
  try {
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    // Stable officer lock order matches profile editing. Locking the target
    // officer serializes cooperating assignment writers across DIFFERENT shifts.
    const staff = await c.query('SELECT id, role, police_id FROM officers WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [[actorId, officerId]]);
    const actor = staff.rows.find((r: any) => r.id === actorId);
    if (!actor || actor.role !== 'ADMIN') throw new AssignmentError(403, 'Admin access required');
    if (!staff.rows.some((r: any) => r.id === officerId)) throw new AssignmentError(400, 'Selected officer does not exist.');
    const shifts = await c.query('SELECT id, title, starts_at, ends_at, timezone_name, status, row_version FROM staff_shifts WHERE id = $1 FOR UPDATE', [shiftId]);
    const shift = shifts.rows[0];
    if (!shift) throw new AssignmentError(404, 'Shift not found');
    if (shift.status !== 'SCHEDULED') throw new AssignmentError(409, 'Only scheduled shifts can receive assignments.');
    if (shift.row_version !== v.expectedVersion) throw new AssignmentError(409, 'Shift changed. Refresh assignments/history and review before retrying.');
    if (shift.row_version === 2147483647) throw new AssignmentError(409, 'Shift version limit requires database maintenance.');
    period = { starts: shift.starts_at, ends: shift.ends_at };
    const duplicate = await c.query('SELECT id FROM staff_shift_assignments WHERE shift_id = $1 AND officer_id = $2 AND revoked_at IS NULL', [shiftId, officerId]);
    if (duplicate.rows.length) throw new AssignmentError(409, 'Assignment blocked: this officer is already actively assigned to this shift.');
    const overlaps = await conflict(c, officerId, shift.starts_at, shift.ends_at);
    if (overlaps) throw new AssignmentError(409, conflictMessage(overlaps));
    // Trigger copies parent period/timezone/title before constraints run.
    const inserted = await c.query(`INSERT INTO staff_shift_assignments (
      shift_id, officer_id, assigned_by_officer_id, assignment_reason
      ) VALUES ($1,$2,$3,$4) RETURNING id, shift_id, officer_id,
      starts_at, ends_at, timezone_name, shift_title_snapshot,
      assigned_by_officer_id, assignment_reason, assigned_at,
      revoked_at, revoked_by_officer_id, revocation_reason`,
      [shiftId, officerId, actorId, v.assignmentReason]);
    const assignment = JSON.parse(JSON.stringify(inserted.rows[0]));
    if (typeof assignment?.id !== 'string') throw new Error('Invalid assignment result.');
    const updated = await c.query(`UPDATE staff_shifts SET row_version = row_version + 1,
      updated_by_officer_id = $1, updated_at = NOW()
      WHERE id = $2 AND row_version = $3 RETURNING row_version`, [actorId, shiftId, v.expectedVersion]);
    if (!updated.rows.length) throw new AssignmentError(409, 'Shift changed. Refresh before another attempt.');
    const version = updated.rows[0].row_version;
    const after = { assignment_id: assignment.id, officer_id: officerId,
      starts_at: assignment.starts_at, ends_at: assignment.ends_at,
      timezone_name: assignment.timezone_name, shift_title_snapshot: assignment.shift_title_snapshot };
    await c.query(`INSERT INTO staff_shift_history (
      shift_id, event_type, assignment_id, officer_id, acted_by_officer_id,
      reason, previous_version, new_version, before_data, after_data
      ) VALUES ($1,'OFFICER_ASSIGNED',$2,$3,$4,$5,$6,$7,'{}'::jsonb,$8::jsonb)`,
      [shiftId, assignment.id, officerId, actorId, v.assignmentReason,
        shift.row_version, version, JSON.stringify(after)]);
    await c.query('COMMIT');
    res.status(201).json({ assignment, row_version: version });
  } catch (error) {
    if (c) { try { await c.query('ROLLBACK'); } catch { console.error('SHIFT ASSIGN ROLLBACK FAILED'); } }
    if (error instanceof AssignmentError) {
      res.status(error.status).json({ message: error.message }); return;
    }
    const code = codeOf(error);
    if (code === '23P01') {
      // Exclusion is the final race-safe guard, including external SQL writers.
      // Recheck authorization after rollback before exposing conflict details.
      let message = conflictMessage(null);
      try {
        if (c) {
          const currentRole = await c.query('SELECT role FROM officers WHERE id = $1', [actorId]);
          if (!currentRole.rows.length || currentRole.rows[0].role !== 'ADMIN') {
            res.status(403).json({ message: 'Admin access required' }); return;
          }
          if (period) message = conflictMessage(await conflict(c, officerId, period.starts, period.ends));
        }
      } catch { /* Conflict may disappear meanwhile; keep generic safe denial. */ }
      res.status(409).json({ message }); return;
    }
    if (code === '23505' || code === '40001' || code === '40P01') {
      res.status(409).json({ message: 'Assignment conflict or concurrent update. Refresh assignments/history and review; do not retry blindly.' }); return;
    }
    if (code === '23514' || code === '23503') {
      res.status(400).json({ message: 'Officer or shift state changed, or assignment fields failed validation. Refresh and review.' }); return;
    }
    console.error('SHIFT ASSIGN ERROR', code || 'UNKNOWN');
    res.status(500).json({ message: 'Assignment not confirmed. Check current assignments/history before another attempt.' });
  } finally { c?.release(); }
}

