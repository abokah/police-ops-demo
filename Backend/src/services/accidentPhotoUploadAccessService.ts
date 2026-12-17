// NEW: Backend/src/services/accidentPhotoUploadAccessService.ts
// EARLY RECEPTION ACCESS GATE ONLY. No routes, body parsing, image reads or writes.
// No DB connection/operations on import. Execute only via a trusted SQL scope.
// Future route: requireAuth first; officerId ONLY from req.user.userId; incidentId
// from validated route. Never trust a supplied body/query role or actor override.
// Gate must finish BEFORE acquiring processing admission or accepting body bytes.
// Current DB role/reporter/non-revoked assignment, not stale JWT role, determines
// reception access. Missing parent and inaccessible parent share the same 404.
// This gate does NOT authorize a new photo write, reserve a reference or disclose
// any receipt. It deliberately does NOT reject APPROVED/CLOSED or stale reviewed
// versions: currently authorized ORIGINAL terminal replay is not a new edit.
// Journal must recheck current access AFTER locking parent and BEFORE reference
// lookup. PENDING/new edits must separately enforce ACCIDENT, locks and version.
// COMPLETED replay still needs original image verification before disclosure.
// Do not hold a parent row lock during slow multipart reception. This early
// snapshot is not a capability token and cannot prevent later access revocation.
// No title/status/version, journal, namespace, attachment or evidence projection.
// Compile first; test with mocks then isolated no-write SQL before route wiring.

import { z } from 'zod';
import type { AccidentPhotoSqlScope } from './accidentEvidencePhotoSubmissionLeaseService';

const identity = z.string().uuid().regex(/^[0-9a-f-]{36}$/)
  .refine(value => value !== '00000000-0000-0000-0000-000000000000');
const trustedInputSchema = z.object({ incidentId: identity, officerId: identity }).strict();
const resultSchema = z.object({
  isolation: z.literal('read committed'),
  allowed: z.boolean()
}).strict();

export type AccidentPhotoUploadAccessResult =
  | { readonly kind: 'RECEPTION_ACCESS_ALLOWED'; readonly writeAuthorized: false; readonly receiptVerified: false }
  | { readonly kind: 'NOT_FOUND'; readonly httpStatus: 404; readonly message: 'Incident not found.' };

export class AccidentPhotoUploadAccessFailure extends Error {
  constructor(public readonly code: 'INVALID_PHOTO_ACCESS_INPUT' | 'PHOTO_ACCESS_CHECK_UNAVAILABLE',
    public readonly httpStatus: 400 | 503) {
    super(httpStatus === 400 ? 'Valid incident and authenticated officer identifiers are required.'
      : 'Photo access could not be checked. Do not accept an upload body or automatically retry.');
    this.name = 'AccidentPhotoUploadAccessFailure';
  }
}

export async function authorizeAccidentPhotoUploadReceptionInSqlScope(
  database: AccidentPhotoSqlScope,
  trustedInput: unknown
): Promise<AccidentPhotoUploadAccessResult> {
  const parsed = trustedInputSchema.safeParse(trustedInput);
  if (!parsed.success) throw new AccidentPhotoUploadAccessFailure('INVALID_PHOTO_ACCESS_INPUT', 400);
  const { incidentId, officerId } = parsed.data;
  try {
    // Single fresh statement; no parent lock, role argument, reference lookup,
    // INSERT/UPDATE/DELETE, quota reservation, image access or mutation.
    const result = await database.query(`
      SELECT current_setting('transaction_isolation') AS isolation,
        EXISTS (
          SELECT 1 FROM public.incidents i
          JOIN public.officers o ON o.id=$2::uuid
          WHERE i.id=$1::uuid
            AND (o.role='ADMIN' OR i.reported_by_officer_id=o.id OR EXISTS (
              SELECT 1 FROM public.incident_assignments a
              WHERE a.incident_id=i.id AND a.officer_id=o.id
                AND a.revoked_at IS NULL
            ))
        ) AS allowed
    `, [incidentId, officerId]);
    if (result.rows.length !== 1 || result.rowCount !== 1) {
      throw new AccidentPhotoUploadAccessFailure('PHOTO_ACCESS_CHECK_UNAVAILABLE', 503);
    }
    const checked = resultSchema.safeParse(result.rows[0]);
    if (!checked.success) {
      throw new AccidentPhotoUploadAccessFailure('PHOTO_ACCESS_CHECK_UNAVAILABLE', 503);
    }
    if (!checked.data.allowed) {
      return Object.freeze({ kind: 'NOT_FOUND', httpStatus: 404, message: 'Incident not found.' });
    }
    return Object.freeze({ kind: 'RECEPTION_ACCESS_ALLOWED', writeAuthorized: false, receiptVerified: false });
  } catch {
    // No SQL diagnostics, IDs, raw error details or role information exposed.
    throw new AccidentPhotoUploadAccessFailure('PHOTO_ACCESS_CHECK_UNAVAILABLE', 503);
  }
}

export class AccidentPhotoUploadAccessRefused extends Error {
  public readonly httpStatus = 404;
  public readonly code = 'INCIDENT_NOT_FOUND';
  constructor() {
    super('Incident not found.');
    this.name = 'AccidentPhotoUploadAccessRefused';
  }
}

// Throw-on-refusal adapter for withAccidentPhotoMultipart's authorization hook.
// A successful return permits reception ONLY, not publication or completion.
// Never silently return a NOT_FOUND decision to a callback expecting void.
export async function requireAccidentPhotoUploadReceptionInSqlScope(
  database: AccidentPhotoSqlScope,
  trustedInput: unknown
): Promise<void> {
  const result = await authorizeAccidentPhotoUploadReceptionInSqlScope(database, trustedInput);
  if (result.kind === 'NOT_FOUND') throw new AccidentPhotoUploadAccessRefused();
}
