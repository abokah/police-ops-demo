// NEW: Backend/src/services/accidentEvidencePhotoPublicationService.ts
// WINDOWS / ISOLATED TEST FOUNDATION. COMPILE ONLY until opt-in approval/test.
// No evidence operations on import. No HTTP/static serving, finalization/receipt,
// parent-version/history bump, FAILED transition, new committed journal or upload enablement.
// Private "publication" = exclusive second HARD LINK to verified staging inode,
// followed by unlink of ONLY its verified staging name. Bytes remain private.
// Calling changes names and REMOVES the staging link: requires informed approval.
// Run/await under the SAME real submission session lease throughout filesystem I/O.
// trustedInput.officerId must come from authenticated server context, not client.
// Authenticate/current-authorize BEFORE multipart bytes in future HTTP. SQL IDs
// remain claims; this module does not itself establish HTTP authentication.
// Rechecks original pending envelope/access/status/version between phases.
// Existing published target is REFUSED. Never rename-overwrite, truncate, rebase,
// automatically repair/resume/delete on failure, or reconstruct terminal receipts.
// May leave original staging, a verified TWO-link pair, or published-only PENDING
// file after uncertain/interrupted work. Preserve original reference for review.
// SQL/FS are NOT atomic. No SQL transaction spans actual hard-link/unlink operations.
// No directory/power-loss durability or encryption/cloud-sync claim. Point-in-time
// identity/ACL checks are not protection against privileged/local path-swap attackers.
// No paths/bytes/hash/IDs/raw native errors logged. Results are INTERNAL, not HTTP.

import path from 'node:path';
import type { BigIntStats } from 'node:fs';
import { open, lstat, link, unlink } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { ACCIDENT_PHOTO_MAX_BYTES, ValidatedAccidentPhoto, verifyPreservedAccidentPhoto } from './accidentPhotoValidationService';
import { AccidentEvidencePhotoSubmissionLease, AccidentEvidencePhotoLeaseFailure } from './accidentEvidencePhotoSubmissionLeaseService';
import { AccidentEvidenceTestBindingInspection } from './accidentEvidenceStorageBindingService';
import { AccidentPhotoJournalEnvelope, AccidentPhotoJournalPreparation, prepareAccidentPhotoJournalInSqlScope } from './accidentEvidencePhotoJournalService';
import { inspectAccidentEvidencePhotoFilePrivacy } from './accidentEvidencePhotoFilePrivacyService';
import { EvidenceStorageConfigurationFailure } from './accidentEvidenceStorageConfig';

export type AccidentEvidencePhotoPublicationResult =
  | { readonly kind: 'NOT_PUBLISHED'; readonly preparation: Exclude<AccidentPhotoJournalPreparation,{ kind: 'PENDING' }> }
  | { readonly kind: 'PUBLISHED_PENDING'; readonly envelope: AccidentPhotoJournalEnvelope;
      readonly publishedFileVerified: true; readonly stagingLinkRemoved: true; readonly evidenceStorageEnabled: false };
function stop(code: string): never { throw new AccidentEvidencePhotoLeaseFailure(code); }
function sameFile(a: BigIntStats,b: BigIntStats): boolean { return a.dev === b.dev && a.ino === b.ino; }
function stable(a: BigIntStats,b: BigIntStats): boolean {
  return sameFile(a,b) && a.size === b.size && a.nlink === b.nlink && a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs;
}
function ordinary(stat: BigIntStats,length: number,links: 1 | 2): void {
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== BigInt(links) || stat.size !== BigInt(length)
    || length < 1 || length > ACCIDENT_PHOTO_MAX_BYTES) stop('EVIDENCE_PHOTO_PUBLISH_FILE_INVALID');
}
function sameBinding(a: AccidentEvidenceTestBindingInspection,b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName && a.namespaceId === b.namespaceId
    && a.bindingId === b.bindingId && a.manifestSha256 === b.manifestSha256 && b.bindingVerified === true
    && b.evidenceStorageEnabled === false;
}
async function originalPreparation(lease: AccidentEvidencePhotoSubmissionLease,namespaceId: string,
  input: unknown,photo: ValidatedAccidentPhoto): Promise<AccidentPhotoJournalPreparation> {
  return lease.transaction(async database => {
    const prepared = await prepareAccidentPhotoJournalInSqlScope(database,namespaceId,lease.submissionId,input,photo);
    // If absent, the generic preparation may INSERT. Throw BEFORE COMMIT so the
    // insertion rolls back: this publisher never commits a new pending intent.
    if (prepared.kind === 'PENDING' && prepared.created) stop('EVIDENCE_PHOTO_PUBLISH_EXISTING_PENDING_REQUIRED');
    return prepared;
  });
}
async function requireSamePending(lease: AccidentEvidencePhotoSubmissionLease,original: AccidentPhotoJournalEnvelope,
  input: unknown,photo: ValidatedAccidentPhoto): Promise<void> {
  const current = await originalPreparation(lease,original.namespaceId,input,photo);
  if (current.kind !== 'PENDING' || current.created || JSON.stringify(current.envelope) !== JSON.stringify(original)) {
    stop('EVIDENCE_PHOTO_PUBLISH_PENDING_RECHECK_REFUSED');
  }
}
async function requireAbsent(filename: string): Promise<void> {
  try { await lstat(filename,{ bigint: true }); }
  catch (error) { if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return; throw error; }
  stop('EVIDENCE_PHOTO_PUBLISH_EXISTING_TARGET_REVIEW_REQUIRED');
}
async function verifyOpened(file: FileHandle,owned: BigIntStats,expected: Buffer,sha256: string,links: 1 | 2): Promise<BigIntStats> {
  const before = await file.stat({ bigint: true }); ordinary(before,expected.length,links);
  if (!sameFile(before,owned)) stop('EVIDENCE_PHOTO_PUBLISH_OPENED_IDENTITY_CHANGED');
  const bytes = Buffer.alloc(expected.length+1);
  try {
    let used = 0;
    while (used < bytes.length) {
      const read = await file.read(bytes,used,bytes.length-used,used);
      if (read.bytesRead === 0) break;
      used += read.bytesRead;
    }
    const after = await file.stat({ bigint: true }); ordinary(after,expected.length,links);
    if (!stable(before,after) || used !== expected.length || !bytes.subarray(0,used).equals(expected)
      || createHash('sha256').update(bytes.subarray(0,used)).digest('hex') !== sha256) {
      stop('EVIDENCE_PHOTO_PUBLISH_ORIGINAL_BYTES_CHANGED');
    }
    return after;
  } finally { bytes.fill(0); }
}
async function verifyPair(file: FileHandle,owned: BigIntStats,staging: string,published: string,
  expected: Buffer,sha256: string): Promise<void> {
  const actual = await verifyOpened(file,owned,expected,sha256,2);
  const a = await lstat(staging,{ bigint: true }),b = await lstat(published,{ bigint: true });
  ordinary(a,expected.length,2); ordinary(b,expected.length,2);
  if (!stable(actual,a) || !stable(a,b)) stop('EVIDENCE_PHOTO_PUBLISH_PAIR_CHANGED');
}

export async function publishStagedAccidentPhoto(lease: AccidentEvidencePhotoSubmissionLease,
  trustedInput: unknown,photo: ValidatedAccidentPhoto): Promise<AccidentEvidencePhotoPublicationResult> {
  let preserved: Buffer | undefined;
  let publicationAttempted = false;
  let originalIdentity: BigIntStats | undefined;
  try {
    const initial = await lease.inspectBinding();
    const prepared = await originalPreparation(lease,initial.namespaceId,trustedInput,photo);
    if (prepared.kind !== 'PENDING') return Object.freeze({ kind: 'NOT_PUBLISHED',preparation: prepared });
    const envelope = prepared.envelope;
    try { verifyPreservedAccidentPhoto(photo); }
    catch { stop('EVIDENCE_PHOTO_PUBLISH_PHOTO_INTEGRITY'); }
    if (envelope.submissionId !== lease.submissionId || envelope.namespaceId !== initial.namespaceId
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(envelope.attachmentId)
      || envelope.mimeType !== photo.mimeType || envelope.byteLength !== photo.byteLength || envelope.sha256Hex !== photo.sha256Hex
      || envelope.width !== photo.width || envelope.height !== photo.height
      || photo.extension !== (photo.mimeType === 'image/png' ? 'png' : 'jpg')) stop('EVIDENCE_PHOTO_PUBLISH_ENVELOPE_MISMATCH');
    preserved = Buffer.from(photo.bytes);
    if (preserved.length !== envelope.byteLength || createHash('sha256').update(preserved).digest('hex') !== envelope.sha256Hex) {
      stop('EVIDENCE_PHOTO_PUBLISH_COPY_INTEGRITY');
    }
    const extension = envelope.mimeType === 'image/png' ? 'png' : 'jpg';
    const staging = path.win32.join(initial.rootPath,`photo-${envelope.attachmentId}.pending.${extension}`);
    const published = path.win32.join(initial.rootPath,`photo-${envelope.attachmentId}.${extension}`);
    if (path.win32.dirname(staging) !== initial.rootPath || path.win32.dirname(published) !== initial.rootPath) {
      stop('EVIDENCE_PHOTO_PUBLISH_PATH_INVALID');
    }
    await requireAbsent(published);
    const privacy = await lease.readOnly(database => inspectAccidentEvidencePhotoFilePrivacy(database,
      { attachmentId: envelope.attachmentId,mimeType: envelope.mimeType,phase: 'STAGING' }));
    if (privacy.filePath !== staging || privacy.byteLength !== preserved.length || !privacy.photoFileAclVerified) {
      stop('EVIDENCE_PHOTO_PUBLISH_STAGING_PRIVACY_CHANGED');
    }
    const file = await open(staging,'r'); // Hold ORIGINAL verified inode throughout link changes.
    try {
      const owned = await file.stat({ bigint: true });
      originalIdentity = owned;
      ordinary(owned,preserved.length,1);
      if (owned.dev !== privacy.device || owned.ino !== privacy.inode) stop('EVIDENCE_PHOTO_PUBLISH_STAGING_IDENTITY_CHANGED');
      const verified = await verifyOpened(file,owned,preserved,envelope.sha256Hex,1);
      const named = await lstat(staging,{ bigint: true }); ordinary(named,preserved.length,1);
      if (!stable(verified,named)) stop('EVIDENCE_PHOTO_PUBLISH_STAGING_NAME_CHANGED');
      await requireSamePending(lease,envelope,trustedInput,photo);
      if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_PUBLISH_BINDING_CHANGED');
      await requireAbsent(published);
      const beforeLink = await lstat(staging,{ bigint: true }); ordinary(beforeLink,preserved.length,1);
      if (!stable(verified,beforeLink)) stop('EVIDENCE_PHOTO_PUBLISH_PRELINK_IDENTITY_CHANGED');
      publicationAttempted = true; // Mark BEFORE awaiting potentially uncertain OS outcome.
      await link(staging,published); // Exclusive target; no rename-overwrite or byte copy.
      await verifyPair(file,owned,staging,published,preserved,envelope.sha256Hex);
      if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_PUBLISH_PAIR_BINDING_CHANGED');
      await requireSamePending(lease,envelope,trustedInput,photo);
      await verifyPair(file,owned,staging,published,preserved,envelope.sha256Hex);
      // Remove ONLY owned staging NAME after proving published hard link retains
      // the identical verified bytes. Not general file cleanup/recovery/deletion.
      await unlink(staging);
      const single = await verifyOpened(file,owned,preserved,envelope.sha256Hex,1);
      const finalName = await lstat(published,{ bigint: true }); ordinary(finalName,preserved.length,1);
      if (!stable(single,finalName)) stop('EVIDENCE_PHOTO_PUBLISH_FINAL_NAME_CHANGED');
    } finally { await file.close(); }
    if (!originalIdentity) stop('EVIDENCE_PHOTO_PUBLISH_ORIGINAL_IDENTITY_MISSING');
    const original = originalIdentity;
    await lease.readOnly(async database => {
      const finalPrivacy = await inspectAccidentEvidencePhotoFilePrivacy(database,
        { attachmentId: envelope.attachmentId,mimeType: envelope.mimeType,phase: 'PUBLISHED' });
      if (finalPrivacy.filePath !== published || finalPrivacy.byteLength !== preserved?.length || !finalPrivacy.photoFileAclVerified
        || finalPrivacy.device !== original.dev || finalPrivacy.inode !== original.ino) {
        stop('EVIDENCE_PHOTO_PUBLISH_FINAL_PRIVACY_CHANGED');
      }
      const finalFile = await open(published,'r');
      try {
        const owned = await finalFile.stat({ bigint: true });
        if (owned.dev !== finalPrivacy.device || owned.ino !== finalPrivacy.inode
          || !sameFile(owned,original) || !preserved) {
          stop('EVIDENCE_PHOTO_PUBLISH_FINAL_OPENED_IDENTITY_CHANGED');
        }
        const checked = await verifyOpened(finalFile,owned,preserved,envelope.sha256Hex,1);
        const named = await lstat(published,{ bigint: true }); ordinary(named,preserved.length,1);
        if (!stable(checked,named)) stop('EVIDENCE_PHOTO_PUBLISH_POSTREAD_IDENTITY_CHANGED');
      } finally { await finalFile.close(); }
    });
    await requireSamePending(lease,envelope,trustedInput,photo);
    if (!sameBinding(initial,await lease.inspectBinding())) stop('EVIDENCE_PHOTO_PUBLISH_FINAL_BINDING_CHANGED');
    return Object.freeze({ kind: 'PUBLISHED_PENDING',envelope,publishedFileVerified: true as const,
      stagingLinkRemoved: true as const,evidenceStorageEnabled: false as const });
  } catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) throw error;
    throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_PUBLISH_STOPPED',publicationAttempted);
  } finally { preserved?.fill(0); }
}
