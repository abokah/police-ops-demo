// NEW FILE: Backend/src/controllers/rosterWriteController.ts
// Creation phase only. Requires migration 012 and existing officer auth.
// POST /api/v1/roster/shifts must also use requireAdmin.
// Body: submissionId,title,operatingRegionId,regionVersion,startsAt,endsAt,
// creationReason,division?,locationText?,notes?. Dates require explicit offsets.
// Offset must match selected regional timezone for EACH date. During repeated
// DST hours the explicit offset chooses the instant; missing/gap offsets fail.
// No mobile form or assignment/cancellation implementation in this file yet.

import { Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { assertDeploymentScope, DeploymentScopeFailure } from '../services/deploymentScope';
import type { AuthenticatedRequest } from '../middleware/auth';

const dateInput = z.string().datetime({ offset: true })
  .refine(v => {
    const dateOnly = v.slice(0, 10);
    const date = new Date(`${dateOnly}T00:00:00.000Z`);
    return Number.isFinite(Date.parse(v)) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === dateOnly;
  }, { message: 'Invalid calendar date/time offset.' });
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const creationSchema = z.object({
  submissionId: z.string().uuid(), title: z.string().trim().min(3).max(200),
  operatingRegionId: z.string().uuid(), regionVersion: z.number().int().min(1).max(2147483647),
  startsAt: dateInput, endsAt: dateInput,
  creationReason: z.string().trim().min(5).max(2000),
  division: optionalText(200), locationText: optionalText(500), notes: optionalText(5000)
}).strict().refine(v => Date.parse(v.endsAt) > Date.parse(v.startsAt), { message: 'End must be after start.' });
class CreationError extends Error { constructor(public status: number, message: string) { super(message); } }
const shiftColumns = ['id','title','operating_region_id','region_version','country_code','country_name',
  'region_name','timezone_name','starts_at','ends_at','division','location_text','notes','status','row_version',
  'created_by_officer_id','updated_by_officer_id','created_at','updated_at','cancelled_at',
  'cancelled_by_officer_id','cancellation_reason'].join(', ');
function suppliedOffset(raw: string): number {
  const match = /(?:Z|([+-])(\d{2}):?(\d{2}))$/.exec(raw);
  if (!match) throw new CreationError(400, 'Use an explicit ISO date/time offset.');
  if (!match[1]) return 0;
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) * 60;
}
async function checkOffset(c: PoolClient, raw: string, zone: string, label: string) {
  const actual = await c.query(
    `SELECT EXTRACT(EPOCH FROM (($1::timestamptz AT TIME ZONE $2)
      - ($1::timestamptz AT TIME ZONE 'UTC')))::integer AS offset_seconds`, [raw, zone]);
  if (actual.rows[0].offset_seconds !== suppliedOffset(raw)) {
    throw new CreationError(400, `${label} offset does not match ${zone} for that date. Review the regional clock and daylight-saving boundary; do not use the phone timezone implicitly.`);
  }
}
function fail(res: Response, error: unknown) {
  if (error instanceof CreationError) { res.status(error.status).json({ message: error.message }); return; }
  if (error instanceof DeploymentScopeFailure) { res.status(503).json({ message: 'Reviewed deployment scope is unavailable. No shift creation was attempted.' }); return; }
  const code = (error as {code?: string} | null)?.code;
  if (code === '40001' || code === '40P01' || code === '23505') {
    res.status(409).json({ message: 'Shift/configuration conflict. Retain the same creation reference and review before retrying.' }); return;
  }
  if (code === '23514' || code === '23503' || code === '22007' || code === '22008' || code === '22P02') {
    res.status(400).json({ message: 'Check the selected region, reviewed version, and shift fields.' }); return;
  }
  console.error('SHIFT CREATE ERROR', code || 'UNKNOWN'); // No personal data/tokens/raw database detail.
  res.status(500).json({ message: 'Shift creation not confirmed. Keep the same submission reference and fields; do not create a replacement blindly.' });
}

export async function createShiftController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  if (req.user.role !== 'ADMIN') { res.status(403).json({ message: 'Admin access required' }); return; }
  const parsed = creationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Check shift fields, explicit date offsets, region version, submission reference and creation reason.', errors: parsed.error.flatten() });
    return;
  }
  const v = parsed.data;
  const actorId = req.user.userId.toLowerCase();
  const submissionId = v.submissionId.toLowerCase();
  const normalized = {
    title: v.title, operatingRegionId: v.operatingRegionId.toLowerCase(), regionVersion: v.regionVersion,
    startsAt: new Date(v.startsAt).toISOString(), endsAt: new Date(v.endsAt).toISOString(),
    creationReason: v.creationReason, division: v.division || null,
    locationText: v.locationText || null, notes: v.notes || null
  };
  const requestJson = JSON.stringify(normalized);
  let c: PoolClient | undefined;
  try {
    c = await db.connect(); await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    const reviewedRosterScope = await assertDeploymentScope(c);
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`shift-create:${submissionId}`]);
    const actor = await c.query('SELECT id, role FROM officers WHERE id = $1 FOR SHARE', [actorId]);
    if (!actor.rows.length || actor.rows[0].role !== 'ADMIN') throw new CreationError(403, 'Admin access required');
    const replay = await c.query(`SELECT officer_id, result_payload,
      request_payload = $2::jsonb AS request_matches FROM staff_shift_submissions
      WHERE submission_id = $1`, [submissionId, requestJson]);
    if (replay.rows.length) {
      const old = replay.rows[0];
      if (old.officer_id !== actorId || old.request_matches !== true) throw new CreationError(409, 'This shift creation reference belongs to a different request. Do not change its fields or reuse it for another creator.');
      await c.query('COMMIT');
      res.setHeader('X-Submission-Replayed', 'true'); res.status(200).json(old.result_payload); return;
    }
    const regions = await c.query((reviewedRosterScope.mode === 'LOCAL_TEST' ? `SELECT r.id, r.region_version, r.timezone_name,
      r.active, cc.active AS country_active FROM roster_operating_regions r
      JOIN roster_countries cc ON cc.country_code = r.country_code
      WHERE r.id = $1 FOR SHARE OF r, cc` : 'SELECT id, region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)'), [normalized.operatingRegionId]);
    const region = regions.rows[0];
    if (!region || !region.active || !region.country_active) throw new CreationError(400, 'Choose an active configured operating region.');
    if (region.region_version !== normalized.regionVersion) throw new CreationError(409, 'Operating timezone configuration changed. Refresh and review it before creation.');
    await checkOffset(c, v.startsAt, region.timezone_name, 'Start');
    await checkOffset(c, v.endsAt, region.timezone_name, 'End');
    // Migration-012 BEFORE INSERT trigger fills region/country/timezone snapshots.
    const inserted = await c.query(`INSERT INTO staff_shifts (
      title, operating_region_id, region_version, starts_at, ends_at,
      division, location_text, notes, created_by_officer_id, updated_by_officer_id
      ) VALUES ($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7,$8,$9,$9)
      RETURNING ${shiftColumns}`, [normalized.title, normalized.operatingRegionId,
      normalized.regionVersion, normalized.startsAt, normalized.endsAt,
      normalized.division, normalized.locationText, normalized.notes, actorId]);
    const shift = JSON.parse(JSON.stringify(inserted.rows[0]));
    if (typeof shift?.id !== 'string' || shift.row_version !== 1) throw new Error('Invalid creation result.');
    const initial = {
      title: shift.title, operating_region_id: shift.operating_region_id,
      country_code: shift.country_code, country_name: shift.country_name,
      region_name: shift.region_name, timezone_name: shift.timezone_name,
      starts_at: shift.starts_at, ends_at: shift.ends_at, division: shift.division,
      location_text: shift.location_text, notes: shift.notes, status: shift.status
    };
    await c.query(`INSERT INTO staff_shift_history (
      shift_id, event_type, acted_by_officer_id, reason, previous_version,
      new_version, before_data, after_data
      ) VALUES ($1,'SHIFT_CREATED',$2,$3,NULL,1,'{}'::jsonb,$4::jsonb)`,
      [shift.id, actorId, normalized.creationReason, JSON.stringify(initial)]);
    await c.query(`INSERT INTO staff_shift_submissions (
      submission_id, officer_id, shift_id, request_payload, result_payload
      ) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb)`,
      [submissionId, actorId, shift.id, requestJson, JSON.stringify(shift)]);
    await c.query('COMMIT');
    res.setHeader('X-Submission-Replayed', 'false'); res.status(201).json(shift);
  } catch (error) {
    if (c) { try { await c.query('ROLLBACK'); } catch { console.error('SHIFT CREATE ROLLBACK FAILED'); } }
    fail(res, error);
  } finally { c?.release(); }
}

