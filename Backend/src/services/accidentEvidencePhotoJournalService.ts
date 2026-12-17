// NEW: Backend/src/services/accidentEvidencePhotoJournalService.ts
// ISOLATED TEST FOUNDATION. No evidence operations run on import.
// Metadata preparation ONLY: never creates images, completes/marks FAILED journals,
// bumps parent versions, inserts attachment/history, changes schema or enables routes.
// prepareAccidentPhotoJournal() MAY COMMIT one immutable PENDING envelope. Do not
// call until its separate runtime test/operator approval. Compile first.
// Actor MUST come from authenticated officer context, never multipart/body data.
// HTTP must authorize current access BEFORE accepting bytes; this helper repeats
// current SQL access AFTER validation, so it does not replace early authorization.
// Pass ONLY the actual validator-produced photo. Its exact received bytes/hash are
// checked again; metadata supplied directly by a client is not a validated photo.
// Hold the outer submission SESSION lease across all future filesystem phases.
// Parent FIRST; immutable namespace row locks the cooperative 100-row quota; then
// journal. All cooperating reservation workers must use this same quota protocol.
// COMPLETED/FAILED candidates require CURRENT access and same original envelope,
// but bypass mutable edit/parent-version checks. PENDING rechecks locks/version.
// A PENDING result is intent, NOT a successful photo receipt or retry instruction.
// COMPLETED candidate still needs original private-file verification before HTTP.
// Future finalizer must store the canonical receipt shape defined below atomically.
// SQL/FS are not one transaction. Uncertain commit/lease failure: keep original
// reference; no automatic retry/rebase/delete/permission repair. Nothing is logged.
// Returned identities/envelopes are INTERNAL; never serialize a PENDING result.
// SQL actor IDs remain claims; no production, authenticity or crash-recovery claim.
// The InSqlScope entry is for trusted server/test callbacks ONLY, inside a live
// lease.transaction(). It cannot prove the caller supplied a real lease scope.

import { z } from 'zod';
import {
  ACCIDENT_PHOTO_MAX_BYTES, ACCIDENT_PHOTO_MAX_PIXELS, ACCIDENT_PHOTO_MAX_SIDE,
  ValidatedAccidentPhoto, verifyPreservedAccidentPhoto
} from './accidentPhotoValidationService';
import {
  AccidentEvidencePhotoLeaseFailure, AccidentEvidencePhotoSubmissionLease,
  AccidentPhotoSqlScope
} from './accidentEvidencePhotoSubmissionLeaseService';

const NIL = '00000000-0000-0000-0000-000000000000';
const uuid = z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(value => value !== NIL);
const referenceUuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const version = z.number().int().min(1).max(2147483646);
const failureCode = z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/);
const inputSchema = z.object({
  incidentId: uuid, officerId: uuid, expectedVersion: version,
  changeReason: z.string().trim().min(5).max(2000),
  caption: z.string().trim().min(1).max(2000).nullable()
}).strict();
const photoSchema = z.object({
  mimeType: z.enum(['image/jpeg','image/png']),
  byteLength: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),
  sha256Hex: z.string().regex(/^[0-9a-f]{64}$/),
  width: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE),
  height: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE)
}).strict().refine(value => value.width * value.height <= ACCIDENT_PHOTO_MAX_PIXELS);
const envelopeSchema = z.object({
  submissionId: referenceUuid, officerId: uuid, incidentId: uuid, attachmentId: uuid,
  namespaceId: uuid, expectedVersion: version,
  changeReason: z.string().min(5).max(2000), caption: z.string().min(1).max(2000).nullable(),
  mimeType: z.enum(['image/jpeg','image/png']), byteLength: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),
  sha256Hex: z.string().regex(/^[0-9a-f]{64}$/),
  width: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE),
  height: z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE)
}).strict();
const rowSchema = envelopeSchema.extend({
  state: z.enum(['PENDING','COMPLETED','FAILED']),
  responseStatus: z.number().int().nullable(), responsePayload: z.record(z.string(), z.unknown()).nullable(),
  failureCode: failureCode.nullable()
});
// Public canonical receipt contracts for the future finalizer. Extra keys are
// rejected, NOT silently stripped; an original receipt must not be reconstructed.
const completedReceipt = z.object({
  attachmentId: uuid, incidentId: uuid,
  incidentVersion: z.number().int().min(2).max(2147483647)
}).strict();
const failedReceipt = z.object({ code: failureCode, message: z.string().min(1).max(2000) }).strict();
const failedStatuses = new Set([400,403,404,409,413,415,422,500,503]);
export const ACCIDENT_PHOTO_JOURNAL_PROTOTYPE_CAP = 100;
export type AccidentPhotoJournalInput = z.infer<typeof inputSchema>;
export type AccidentPhotoJournalEnvelope = Readonly<z.infer<typeof envelopeSchema>>;
export type AccidentPhotoJournalPreparation =
  | { readonly kind: 'PENDING'; readonly created: boolean; readonly envelope: AccidentPhotoJournalEnvelope }
  | { readonly kind: 'REPLAY_CANDIDATE'; readonly state: 'COMPLETED' | 'FAILED'; readonly responseStatus: number;
      readonly responsePayload: Readonly<Record<string, unknown>>; readonly envelope: AccidentPhotoJournalEnvelope }
  | { readonly kind: 'REFUSED'; readonly httpStatus: 404 | 409; readonly code: string; readonly message: string };

const COLUMNS = `submission_id::text AS "submissionId", officer_id::text AS "officerId",
  incident_id::text AS "incidentId", attachment_id::text AS "attachmentId", namespace_id::text AS "namespaceId",
  expected_incident_version AS "expectedVersion", change_reason AS "changeReason", caption,
  mime_type AS "mimeType", byte_length AS "byteLength", sha256_hex AS "sha256Hex",
  pixel_width AS width, pixel_height AS height, state, response_status AS "responseStatus",
  response_payload AS "responsePayload", failure_code AS "failureCode"`;
function stop(code: string): never { throw new AccidentEvidencePhotoLeaseFailure(code); }
function refuse(httpStatus: 404 | 409, code: string, message: string): AccidentPhotoJournalPreparation {
  return Object.freeze({ kind: 'REFUSED', httpStatus, code, message });
}
function parseRow(value: unknown): z.infer<typeof rowSchema> {
  const result = rowSchema.safeParse(value);
  if (!result.success || result.data.width * result.data.height > ACCIDENT_PHOTO_MAX_PIXELS) {
    stop('EVIDENCE_PHOTO_JOURNAL_ROW_INVALID');
  }
  return result.data;
}
function onlyEnvelope(row: z.infer<typeof rowSchema>): AccidentPhotoJournalEnvelope {
  const { state, responseStatus, responsePayload, failureCode: ignored, ...envelope } = row;
  return Object.freeze(envelope);
}
function checkPhoto(photo: ValidatedAccidentPhoto): z.infer<typeof photoSchema> {
  try { verifyPreservedAccidentPhoto(photo); }
  catch { stop('EVIDENCE_PHOTO_JOURNAL_PHOTO_INTEGRITY'); }
  const result = photoSchema.safeParse({ mimeType: photo.mimeType, byteLength: photo.byteLength,
    sha256Hex: photo.sha256Hex, width: photo.width, height: photo.height });
  if (!result.success || photo.extension !== (result.data.mimeType === 'image/png' ? 'png' : 'jpg')) {
    stop('EVIDENCE_PHOTO_JOURNAL_PHOTO_INVALID');
  }
  return result.data;
}

export async function prepareAccidentPhotoJournalInSqlScope(
  database: AccidentPhotoSqlScope,
  namespaceId: string,
  submissionId: string,
  trustedInput: unknown,
  photo: ValidatedAccidentPhoto
): Promise<AccidentPhotoJournalPreparation> {
  const parsed = inputSchema.safeParse(trustedInput);
  const parsedNamespace = uuid.safeParse(namespaceId);
  const parsedReference = referenceUuid.safeParse(submissionId);
  if (!parsed.success || !parsedNamespace.success || !parsedReference.success) stop('EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
  const input: AccidentPhotoJournalInput = parsed.data;
  const ns: string = parsedNamespace.data;
  const reference: string = parsedReference.data;
  const image = checkPhoto(photo);

  // Lock parent FIRST without an access predicate computed before waiting.
  // Then use a NEW READ COMMITTED statement for current officer/assignment access.
  // Both missing and inaccessible parents return the identical public 404.
  // Assignment management must also lock this same parent before its changes.
  const parentResult = await database.query(`
    SELECT incident_type::text AS incident_type, status::text AS status, row_version
    FROM public.incidents WHERE id=$1::uuid FOR UPDATE
  `, [input.incidentId]);
  if (parentResult.rows.length === 0 && parentResult.rowCount === 0) {
    return refuse(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }
  const parent = parentResult.rows[0];
  if (parentResult.rows.length !== 1 || parentResult.rowCount !== 1
    || typeof parent?.row_version !== 'number' || !Number.isInteger(parent.row_version)
    || typeof parent?.status !== 'string' || typeof parent?.incident_type !== 'string') {
    stop('EVIDENCE_PHOTO_JOURNAL_PARENT_INVALID');
  }
  const authorization = await database.query(`
    SELECT current_setting('transaction_isolation') AS isolation,
      EXISTS(SELECT 1 FROM public.incidents i JOIN public.officers o ON o.id=$2::uuid
        WHERE i.id=$1::uuid AND (o.role='ADMIN' OR i.reported_by_officer_id=o.id OR EXISTS(
          SELECT 1 FROM public.incident_assignments a WHERE a.incident_id=i.id
            AND a.officer_id=o.id AND a.revoked_at IS NULL))) AS can_access
  `, [input.incidentId, input.officerId]);
  if (authorization.rows.length !== 1 || authorization.rowCount !== 1
    || authorization.rows[0]?.isolation !== 'read committed'
    || typeof authorization.rows[0]?.can_access !== 'boolean') {
    stop('EVIDENCE_PHOTO_JOURNAL_AUTHORIZATION_STATE_INVALID');
  }
  if (authorization.rows[0].can_access !== true) {
    return refuse(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
  }
  // Serialize quota decisions across different submission leases. This is a
  // row LOCK, not a namespace UPDATE; immutable namespace data remains unchanged.
  const namespace = await database.query(`
    SELECT namespace_id::text AS namespace_id FROM public.accident_evidence_storage_namespace
    WHERE namespace_id=$1::uuid AND singleton AND deployment_scope='ISOLATED_TEST'
      AND database_name_at_creation=current_database()
      AND current_database()='police_app_rebuild_012_test'
      AND current_setting('session_replication_role')='origin'
    FOR UPDATE
  `, [ns]);
  if (namespace.rows.length !== 1 || namespace.rowCount !== 1 || namespace.rows[0]?.namespace_id !== ns) {
    stop('EVIDENCE_PHOTO_JOURNAL_NAMESPACE_INVALID');
  }
  const existing = await database.query(`SELECT ${COLUMNS}
    FROM public.incident_accident_attachment_submissions WHERE submission_id=$1::uuid FOR UPDATE`, [reference]);
  if (existing.rows.length > 1 || existing.rowCount !== existing.rows.length) stop('EVIDENCE_PHOTO_JOURNAL_POPULATION_INVALID');
  let original: z.infer<typeof rowSchema> | undefined;
  if (existing.rows.length === 1) {
    original = parseRow(existing.rows[0]);
    if (original.submissionId !== reference || original.namespaceId !== ns
      || original.officerId !== input.officerId || original.incidentId !== input.incidentId
      || original.expectedVersion !== input.expectedVersion || original.changeReason !== input.changeReason
      || original.caption !== input.caption || original.mimeType !== image.mimeType
      || original.byteLength !== image.byteLength || original.sha256Hex !== image.sha256Hex
      || original.width !== image.width || original.height !== image.height) {
      return refuse(409, 'UPLOAD_REFERENCE_CONFLICT', 'Upload reference was already used for a different original request.');
    }
    if (original.state !== 'PENDING') {
      // CURRENT access already passed. Terminal replay is not a mutable edit.
      const receipt = original.state === 'COMPLETED'
        ? completedReceipt.safeParse(original.responsePayload) : failedReceipt.safeParse(original.responsePayload);
      if (!receipt.success || original.responseStatus === null) stop('EVIDENCE_PHOTO_JOURNAL_RECEIPT_INVALID');
      if (original.state === 'COMPLETED') {
        const completed = completedReceipt.safeParse(original.responsePayload);
        if (!completed.success || original.responseStatus !== 201 || original.failureCode !== null
          || completed.data.attachmentId !== original.attachmentId || completed.data.incidentId !== original.incidentId
          || completed.data.incidentVersion !== original.expectedVersion + 1) stop('EVIDENCE_PHOTO_JOURNAL_RECEIPT_INVALID');
      } else {
        const failed = failedReceipt.safeParse(original.responsePayload);
        if (!failed.success || !failedStatuses.has(original.responseStatus)
          || failed.data.code !== original.failureCode) stop('EVIDENCE_PHOTO_JOURNAL_RECEIPT_INVALID');
      }
      checkPhoto(photo);
      return Object.freeze({ kind: 'REPLAY_CANDIDATE', state: original.state,
        responseStatus: original.responseStatus, responsePayload: Object.freeze({ ...receipt.data }), envelope: onlyEnvelope(original) });
    }
    if (original.responseStatus !== null || original.responsePayload !== null || original.failureCode !== null) {
      stop('EVIDENCE_PHOTO_JOURNAL_PENDING_INVALID');
    }
  }
  if (parent.incident_type !== 'ACCIDENT') {
    return refuse(409, 'ACCIDENT_REQUIRED', 'Accident photos require an ACCIDENT incident; do not silently reclassify GENERAL records.');
  }
  if (['APPROVED','CLOSED'].includes(parent.status)) {
    return refuse(409, 'INCIDENT_LOCKED', 'Incident is locked. An admin must reopen it to UNDER_REVIEW with a reason before adding accident photos.');
  }
  if (parent.row_version !== input.expectedVersion) {
    return refuse(409, 'INCIDENT_VERSION_CONFLICT', 'Incident changed. Refresh and review before retrying.');
  }
  if (original) {
    checkPhoto(photo);
    return Object.freeze({ kind: 'PENDING', created: false, envelope: onlyEnvelope(original) });
  }
  const count = await database.query(`SELECT COUNT(*)::integer AS journal_count
    FROM public.incident_accident_attachment_submissions WHERE namespace_id=$1::uuid`, [ns]);
  const total = count.rows[0]?.journal_count;
  if (count.rows.length !== 1 || count.rowCount !== 1 || typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
    stop('EVIDENCE_PHOTO_JOURNAL_COUNT_INVALID');
  }
  if (total >= ACCIDENT_PHOTO_JOURNAL_PROTOTYPE_CAP) {
    return refuse(409, 'UPLOAD_JOURNAL_LIMIT', 'The isolated test upload-journal limit has been reached. Stop for operator review; no automatic cleanup is allowed.');
  }
  const inserted = await database.query(`
    INSERT INTO public.incident_accident_attachment_submissions(
      submission_id,officer_id,incident_id,namespace_id,expected_incident_version,
      change_reason,caption,mime_type,byte_length,sha256_hex,pixel_width,pixel_height)
    VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING ${COLUMNS}
  `, [reference,input.officerId,input.incidentId,ns,input.expectedVersion,input.changeReason,input.caption,
    image.mimeType,image.byteLength,image.sha256Hex,image.width,image.height]);
  if (inserted.rows.length !== 1 || inserted.rowCount !== 1) stop('EVIDENCE_PHOTO_JOURNAL_INSERT_INVALID');
  const row = parseRow(inserted.rows[0]);
  if (row.state !== 'PENDING' || row.responseStatus !== null || row.responsePayload !== null || row.failureCode !== null) {
    stop('EVIDENCE_PHOTO_JOURNAL_PENDING_INVALID');
  }
  checkPhoto(photo); // Failure before caller COMMIT rolls back reservation.
  return Object.freeze({ kind: 'PENDING', created: true, envelope: onlyEnvelope(row) });
}

export async function prepareAccidentPhotoJournal(
  lease: AccidentEvidencePhotoSubmissionLease,
  trustedInput: unknown,
  photo: ValidatedAccidentPhoto
): Promise<AccidentPhotoJournalPreparation> {
  const binding = await lease.inspectBinding();
  return lease.transaction(database => prepareAccidentPhotoJournalInSqlScope(
    database, binding.namespaceId, lease.submissionId, trustedInput, photo));
}
