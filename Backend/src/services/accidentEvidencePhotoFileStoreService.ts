// NEW: Backend/src/services/accidentEvidencePhotoFileStoreService.ts
// WINDOWS / ISOLATED TEST FOUNDATION. COMPILE ONLY initially.
// No evidence operations run on import. No HTTP routes/static exposure.
// STAGING ONLY. Never publishes, completes/marks FAILED, bumps parent version,
// adds history, deletes files, changes permissions/schema or enables uploads.
// Calling MAY COMMIT a PENDING journal and leave one private staging file.
// DO NOT invoke until separately reviewed opt-in test/operator approval.
// Future HTTP must authenticate/current-authorize BEFORE accepting bytes; actor
// comes from auth, never the body. Pass actual validator-produced received bytes.
// Hold/await the real outer SESSION lease throughout file I/O. Commit pending
// intent before writing; no SQL transaction/parent lock spans actual byte writes.
// Existing staging/published names are refused. Failed/uncertain work leaves the
// original journal/file for review: no automatic retry/rebase/cleanup/repair.
// Post-write access/version refusal also leaves private bytes pending. Publication,
// finalization, recovery and authenticated replay/file reads remain separate work.
// SQL/FS are NOT one transaction. Sync does not prove directory/power-loss durability.
// ACL/path checks are point-in-time, not local/privileged-attacker or path-swap
// protection. Encryption/cloud sync unverified. No authenticity/production claim.
// All returned envelopes/hash/receipt candidates are INTERNAL, not HTTP responses.
// No paths, content, private identifiers or raw storage errors are logged/exposed.

import path from 'node:path';
import type { BigIntStats } from 'node:fs';
import { open, lstat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { ValidatedAccidentPhoto, verifyPreservedAccidentPhoto, ACCIDENT_PHOTO_MAX_BYTES } from './accidentPhotoValidationService';
import { AccidentEvidencePhotoLeaseFailure, AccidentEvidencePhotoSubmissionLease } from './accidentEvidencePhotoSubmissionLeaseService';
import { AccidentEvidenceTestBindingInspection } from './accidentEvidenceStorageBindingService';
import { AccidentPhotoJournalEnvelope, AccidentPhotoJournalPreparation, prepareAccidentPhotoJournal } from './accidentEvidencePhotoJournalService';
import { inspectAccidentEvidencePhotoFilePrivacy } from './accidentEvidencePhotoFilePrivacyService';
import { EvidenceStorageConfigurationFailure } from './accidentEvidenceStorageConfig';

const ONE = BigInt(1);
export type AccidentEvidencePhotoStagingResult =
  | { readonly kind: 'NOT_STAGED'; readonly preparation: Exclude<AccidentPhotoJournalPreparation,{ kind: 'PENDING' }> }
  | { readonly kind: 'STAGED_PENDING'; readonly envelope: AccidentPhotoJournalEnvelope;
      readonly byteLength: number; readonly sha256Hex: string; readonly stagedFileVerified: true;
      readonly evidenceStorageEnabled: false };
function stop(code: string): never { throw new AccidentEvidencePhotoLeaseFailure(code); }
function sameFile(a: BigIntStats,b: BigIntStats): boolean { return a.dev === b.dev && a.ino === b.ino; }
function stable(a: BigIntStats,b: BigIntStats): boolean {
  return sameFile(a,b) && a.size === b.size && a.nlink === b.nlink
    && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}
function ordinary(stat: BigIntStats,length: number): void {
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== ONE || stat.size !== BigInt(length)
    || length < 0 || length > ACCIDENT_PHOTO_MAX_BYTES) stop('EVIDENCE_PHOTO_STAGE_METADATA_INVALID');
}
function sameBinding(a: AccidentEvidenceTestBindingInspection,b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName && a.namespaceId === b.namespaceId
    && a.bindingId === b.bindingId && a.manifestSha256 === b.manifestSha256
    && b.bindingVerified === true && b.evidenceStorageEnabled === false;
}
function matchPhoto(envelope: AccidentPhotoJournalEnvelope,photo: ValidatedAccidentPhoto): void {
  try { verifyPreservedAccidentPhoto(photo); }
  catch { stop('EVIDENCE_PHOTO_STAGE_PHOTO_INTEGRITY'); }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(envelope.attachmentId)
    || envelope.mimeType !== photo.mimeType || envelope.byteLength !== photo.byteLength
    || envelope.sha256Hex !== photo.sha256Hex || envelope.width !== photo.width || envelope.height !== photo.height
    || photo.extension !== (photo.mimeType === 'image/png' ? 'png' : 'jpg')) stop('EVIDENCE_PHOTO_STAGE_ENVELOPE_MISMATCH');
}
async function requireAbsent(filename: string): Promise<void> {
  try { await lstat(filename,{ bigint: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return;
    throw error;
  }
  stop('EVIDENCE_PHOTO_STAGE_EXISTING_FILE_REVIEW_REQUIRED');
}
async function verifyStaging(lease: AccidentEvidencePhotoSubmissionLease,envelope: AccidentPhotoJournalEnvelope,
  owned: BigIntStats,expected: Buffer): Promise<void> {
  // SELECT-only SQL and filesystem READS. Child ACL checked BEFORE content read.
  await lease.readOnly(async database => {
    const privacy = await inspectAccidentEvidencePhotoFilePrivacy(database,
      { attachmentId: envelope.attachmentId,mimeType: envelope.mimeType,phase: 'STAGING' });
    if (privacy.device !== owned.dev || privacy.inode !== owned.ino || privacy.byteLength !== expected.length) {
      stop('EVIDENCE_PHOTO_STAGE_PRIVACY_IDENTITY_CHANGED');
    }
    const file = await open(privacy.filePath,'r');
    const buffer = Buffer.alloc(expected.length + 1); // Bounded extra-byte detection.
    try {
      const before = await file.stat({ bigint: true }); ordinary(before,expected.length);
      if (!sameFile(before,owned)) stop('EVIDENCE_PHOTO_STAGE_OPENED_IDENTITY_CHANGED');
      let used = 0;
      while (used < buffer.length) {
        const part = await file.read(buffer,used,buffer.length-used,null);
        if (part.bytesRead === 0) break;
        used += part.bytesRead;
      }
      const after = await file.stat({ bigint: true }); ordinary(after,expected.length);
      const named = await lstat(privacy.filePath,{ bigint: true }); ordinary(named,expected.length);
      if (!stable(before,after) || !stable(after,named) || used !== expected.length
        || !buffer.subarray(0,used).equals(expected)
        || createHash('sha256').update(buffer.subarray(0,used)).digest('hex') !== envelope.sha256Hex) {
        stop('EVIDENCE_PHOTO_STAGE_EXACT_BYTES_CHANGED');
      }
    } finally { buffer.fill(0); await file.close(); }
  });
}

export async function stageAccidentPhotoForSubmission(lease: AccidentEvidencePhotoSubmissionLease,
  trustedInput: unknown,photo: ValidatedAccidentPhoto): Promise<AccidentEvidencePhotoStagingResult> {
  let preserved: Buffer | undefined;
  let reservationAttempted = false,stageMayExist = false;
  try {
    const initial = await lease.inspectBinding();
    reservationAttempted = true;
    const prepared = await prepareAccidentPhotoJournal(lease,trustedInput,photo);
    if (prepared.kind !== 'PENDING') return Object.freeze({ kind: 'NOT_STAGED',preparation: prepared });
    const envelope = prepared.envelope;
    if (envelope.submissionId !== lease.submissionId || envelope.namespaceId !== initial.namespaceId) {
      stop('EVIDENCE_PHOTO_STAGE_LEASE_OR_NAMESPACE_MISMATCH');
    }
    matchPhoto(envelope,photo);
    preserved = Buffer.from(photo.bytes);
    if (preserved.length !== envelope.byteLength || createHash('sha256').update(preserved).digest('hex') !== envelope.sha256Hex) {
      stop('EVIDENCE_PHOTO_STAGE_COPY_INTEGRITY');
    }
    if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_STAGE_BINDING_CHANGED');
    const extension = envelope.mimeType === 'image/png' ? 'png' : 'jpg';
    const staging = path.win32.join(initial.rootPath,`photo-${envelope.attachmentId}.pending.${extension}`);
    const published = path.win32.join(initial.rootPath,`photo-${envelope.attachmentId}.${extension}`);
    if (path.win32.dirname(staging) !== initial.rootPath || path.win32.dirname(published) !== initial.rootPath) {
      stop('EVIDENCE_PHOTO_STAGE_PATH_INVALID');
    }
    await requireAbsent(staging);
    await requireAbsent(published);
    const file = await open(staging,'wx',0o600); // Exclusive, inherits Windows ACL.
    stageMayExist = true;
    let owned: BigIntStats | undefined;
    try {
      owned = await file.stat({ bigint: true }); ordinary(owned,0);
      const own = owned;
      await lease.readOnly(async database => {
        const privacy = await inspectAccidentEvidencePhotoFilePrivacy(database,
          { attachmentId: envelope.attachmentId,mimeType: envelope.mimeType,phase: 'STAGING' });
        if (privacy.device !== own.dev || privacy.inode !== own.ino || privacy.byteLength !== 0) {
          stop('EVIDENCE_PHOTO_STAGE_EMPTY_FILE_PRIVACY_CHANGED');
        }
      });
      if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_STAGE_BINDING_CHANGED');
      matchPhoto(envelope,photo);
      // No SQL transaction/parent lock during actual byte write and sync.
      await file.writeFile(preserved);
      await file.sync();
      const written = await file.stat({ bigint: true }); ordinary(written,preserved.length);
      const named = await lstat(staging,{ bigint: true }); ordinary(named,preserved.length);
      if (!sameFile(own,written) || !stable(written,named)) stop('EVIDENCE_PHOTO_STAGE_WRITTEN_IDENTITY_CHANGED');
    } finally { await file.close(); }
    if (!owned) stop('EVIDENCE_PHOTO_STAGE_OWNED_IDENTITY_MISSING');
    await verifyStaging(lease,envelope,owned,preserved);
    const rechecked = await prepareAccidentPhotoJournal(lease,trustedInput,photo);
    if (rechecked.kind !== 'PENDING' || rechecked.created || JSON.stringify(rechecked.envelope) !== JSON.stringify(envelope)) {
      stop('EVIDENCE_PHOTO_STAGE_PENDING_RECHECK_REFUSED');
    }
    if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_STAGE_FINAL_BINDING_CHANGED');
    await verifyStaging(lease,envelope,owned,preserved);
    return Object.freeze({ kind: 'STAGED_PENDING',envelope,byteLength: envelope.byteLength,
      sha256Hex: envelope.sha256Hex,stagedFileVerified: true as const,evidenceStorageEnabled: false as const });
  } catch (error) {
    // No cleanup. Unknown errors must not disclose filesystem paths/diagnostics.
    if (error instanceof EvidenceStorageConfigurationFailure) throw error;
    throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_STAGE_STOPPED',reservationAttempted || stageMayExist);
  } finally { preserved?.fill(0); }
}
