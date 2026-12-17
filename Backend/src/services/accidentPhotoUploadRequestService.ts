// NEW: Backend/src/services/accidentPhotoUploadRequestService.ts
// REQUEST CONTRACT ONLY: no routes, DB/FS access, image decoding or writes.
// Importing this module does not enable uploads.
// Future multipart contract: one photo file; exactly these four text fields:
// submissionId, expectedVersion, changeReason, caption (empty means null).
// Authenticate/current-access authorize BEFORE accepting file bytes; acquire
// processing admission BEFORE bounded multipart parsing. This is NOT a stream
// size/count/header/time limit, authentication or authorization check.
// Actor, attachment/namespace identity, MIME/hash/size/dimensions are server-only.
// Preserve the same original reference/version/reason/caption/image for retries.
// Never automatically rebase, retry, reset receipts, delete or repair evidence.
// Current access must precede receipt disclosure; completed replay needs private
// image verification. PENDING is not success. Upload mounting remains disabled.

import { z } from 'zod';
import type { AccidentPhotoJournalInput } from './accidentEvidencePhotoJournalService';

const identity = z.string().uuid().regex(/^[0-9a-f-]{36}$/)
  .refine(value => value !== '00000000-0000-0000-0000-000000000000');
const reference = z.string().regex(
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
);
const version = z.number().int().min(1).max(2147483646);
const reason = z.string().max(2000).trim().min(5).max(2000);
const caption = z.string().trim().min(1).max(2000).nullable();
const normalizedSchema = z.object({
  submissionId: reference, expectedVersion: version,
  changeReason: reason, caption
}).strict();
const transportSchema = z.object({
  submissionId: reference,
  // Refuse arrays, numeric JSON values, signs, whitespace, exponents/decimals,
  // noncanonical leading zeros and versions outside the journal range.
  expectedVersion: z.string().regex(/^[1-9][0-9]{0,9}$/)
    .transform(value => Number(value)).pipe(version),
  changeReason: reason,
  caption: z.string().max(2000).transform(value => value.trim() || null)
}).strict();

export type AccidentPhotoUploadRequest = Readonly<z.infer<typeof normalizedSchema>>;
export class AccidentPhotoUploadRequestFailure extends Error {
  public readonly code = 'INVALID_PHOTO_UPLOAD_REQUEST';
  public readonly httpStatus = 400;
  constructor() {
    super('Invalid photo upload request. Review the original photo request fields.');
    this.name = 'AccidentPhotoUploadRequestFailure';
  }
}

// Only multipart TEXT fields, not a file or entire request. Unknown keys and
// duplicate scalar fields represented as arrays are refused. Future middleware
// must separately detect duplicate fields/files and enforce aggregate limits.
export function parseAccidentPhotoUploadRequest(fields: unknown): AccidentPhotoUploadRequest {
  const parsed = transportSchema.safeParse(fields);
  if (!parsed.success) throw new AccidentPhotoUploadRequestFailure();
  return Object.freeze(parsed.data);
}

// Officer comes ONLY from authenticated current officer context; incident from
// route. UUID checks are not authentication/access/role/edit permission checks.
// Journal must repeat transactional current authorization/locks/version checks.
export function buildAccidentPhotoUploadJournalInput(
  routeIncidentId: unknown,
  authenticatedOfficerId: unknown,
  request: AccidentPhotoUploadRequest
): Readonly<AccidentPhotoJournalInput> {
  const incident = identity.safeParse(routeIncidentId);
  const officer = identity.safeParse(authenticatedOfficerId);
  const normalized = normalizedSchema.safeParse(request);
  if (!incident.success || !officer.success || !normalized.success) {
    throw new AccidentPhotoUploadRequestFailure();
  }
  return Object.freeze({
    incidentId: incident.data, officerId: officer.data,
    expectedVersion: normalized.data.expectedVersion,
    changeReason: normalized.data.changeReason, caption: normalized.data.caption
  });
}
