// NEW FILE: Backend/src/controllers/rosterTimezoneController.ts
// Read-only local-clock resolver for the reviewed operating region.
// POST /api/v1/roster/resolve-local-time: requireAuth + requireAdmin.
// No migration and no roster writes. Does NOT authorize/create a shift.
// Body: operatingRegionId, regionVersion, localDateTime (YYYY-MM-DDTHH:mm).
// Supports years 2000-2100, IANA offsets within +/-24 hours, minute-form ISO
// offsets. A repeated hour returns ALL choices; a skipped hour returns none.
// Never silently choose a DST branch or use the phone/server timezone.
// Bounded exhaustive offset search (172801 seconds), 5-second SQL timeout.
// Prototype: add deployment-level admin request rate limiting before production.

import { Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import type { AuthenticatedRequest } from '../middleware/auth';

function validLocalMinute(value: string): boolean {
  if (!/^(20\d{2}|2100)-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 16) === value;
}
const schema = z.object({
  operatingRegionId: z.string().uuid(),
  regionVersion: z.number().int().min(1).max(2147483647),
  localDateTime: z.string().length(16).refine(validLocalMinute, {
    message: 'Use a real regional date/time as YYYY-MM-DDTHH:mm, years 2000-2100, without an offset.'
  })
}).strict();
class ResolutionError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
function offsetLabel(seconds: number): string {
  if (!Number.isInteger(seconds) || Math.abs(seconds) > 86400 || seconds % 60 !== 0) {
    throw new ResolutionError(422, 'This regional offset cannot be represented by the current shift-creation form. Do not substitute GMT or a phone timezone.');
  }
  // ISO timezone hours must be below 24 even though the search includes bounds.
  if (Math.abs(seconds) >= 86400) throw new ResolutionError(422, 'Regional offset is outside the supported ISO range.');
  const minutes = Math.abs(seconds) / 60;
  return `${seconds < 0 ? '-' : '+'}${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export async function resolveRosterLocalTimeController(req: AuthenticatedRequest, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  if (req.user.role !== 'ADMIN') { res.status(403).json({ message: 'Admin access required' }); return; }
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Check the selected operating region, reviewed version, and local date/time (YYYY-MM-DDTHH:mm).',
      errors: parsed.error.flatten()
    });
    return;
  }
  const v = parsed.data;
  let c: PoolClient | undefined;
  try {
    c = await db.connect();
    await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await c.query("SET LOCAL statement_timeout = '5s'");
    // Recheck current database role, not just the role captured in a token.
    const actor = await c.query('SELECT role FROM officers WHERE id = $1', [req.user.userId]);
    if (!actor.rows.length || actor.rows[0].role !== 'ADMIN') {
      throw new ResolutionError(403, 'Admin access required');
    }
    const regions = await c.query(`SELECT r.id AS region_id, r.region_version,
      r.region_code, r.region_name, r.timezone_name, r.active,
      cc.country_code, cc.country_name, cc.active AS country_active
      FROM roster_operating_regions r
      JOIN roster_countries cc ON cc.country_code = r.country_code
      WHERE r.id = $1`, [v.operatingRegionId.toLowerCase()]);
    const region = regions.rows[0];
    if (!region) throw new ResolutionError(404, 'Operating region not found.');
    if (!region.active || !region.country_active) {
      throw new ResolutionError(400, 'Choose an active configured operating region.');
    }
    if (region.region_version !== v.regionVersion) {
      throw new ResolutionError(409, 'Operating timezone configuration changed. Refresh and review it before resolving the shift clock.');
    }
    const zoneExists = await c.query('SELECT 1 FROM pg_timezone_names WHERE name = $1', [region.timezone_name]);
    if (!zoneExists.rows.length) {
      throw new ResolutionError(503, 'Configured operating timezone is unavailable. Ask an administrator to review the configuration; there is no GMT fallback.');
    }
    // Treat entered fields as a wall clock, NOT as an instant. For every
    // integral-second offset in the supported range, construct its possible
    // UTC instant and accept it only if the selected named zone round-trips
    // exactly to that wall clock. This avoids PostgreSQL's default choice for
    // ambiguous/nonexistent local times and avoids coarse transition sampling.
    const matches = await c.query(`WITH candidates AS (
      SELECT n AS offset_seconds,
        (($1::timestamp - n * INTERVAL '1 second') AT TIME ZONE 'UTC') AS instant
      FROM generate_series(-86400, 86400) AS offsets(n)
    )
    SELECT offset_seconds,
      to_char(instant AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS utc
    FROM candidates
    WHERE (instant AT TIME ZONE $2) = $1::timestamp
    ORDER BY instant`, [`${v.localDateTime}:00`, region.timezone_name]);
    const candidates = matches.rows.map((row: { offset_seconds: number; utc: string }) => {
      const label = offsetLabel(row.offset_seconds);
      return {
        utc: row.utc,
        isoWithOffset: `${v.localDateTime}:00${label}`,
        offsetSeconds: row.offset_seconds,
        offsetLabel: label
      };
    });
    const status = candidates.length === 0 ? 'NONEXISTENT'
      : candidates.length === 1 ? 'UNIQUE' : 'AMBIGUOUS';
    const result = {
      region: {
        region_id: region.region_id, region_version: region.region_version,
        country_code: region.country_code, country_name: region.country_name,
        region_code: region.region_code, region_name: region.region_name,
        timezone_name: region.timezone_name
      },
      localDateTime: v.localDateTime,
      status,
      candidates,
      message: status === 'NONEXISTENT'
        ? 'This local clock time does not exist in the selected region. Choose another time; it will not be moved automatically.'
        : status === 'AMBIGUOUS'
          ? 'This local clock time occurs more than once. Explicitly select a listed offset/UTC instant before creation.'
          : 'One matching instant found. Review both shift endpoints before creation.'
    };
    await c.query('COMMIT');
    res.json(result);
  } catch (error) {
    if (c) {
      try { await c.query('ROLLBACK'); }
      catch { console.error('ROSTER TIME RESOLUTION ROLLBACK FAILED'); }
    }
    if (error instanceof ResolutionError) {
      res.status(error.status).json({ message: error.message }); return;
    }
    const code = (error as { code?: string } | null)?.code;
    if (code === '57014') {
      res.status(503).json({ message: 'Timezone resolution timed out. Nothing was created. Retry this lookup manually.' }); return;
    }
    console.error('ROSTER TIME RESOLUTION ERROR', code || 'UNKNOWN');
    res.status(500).json({ message: 'Could not resolve the regional clock. Nothing was created. Do not guess the offset.' });
  } finally { c?.release(); }
}
