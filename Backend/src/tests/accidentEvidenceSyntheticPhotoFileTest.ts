// NEW: Backend/src/tests/accidentEvidenceSyntheticPhotoFileTest.ts
// STANDALONE, EXPLICIT OPT-IN WINDOWS / ISOLATED TEST ONLY. Never import into app/routes.
// Compile first. Running requires exactly: --run-synthetic-photo-file-check
// Creates one generated 4x4 PNG in the private test root, checks staging and
// published-file ACLs/hash/bytes and exclusive hard-link publication, then removes
// ONLY its own identified synthetic file on the successful path. NOT read-only.
// No actual police image, upload, journal, application DB write or permission repair.
// Test-specific exception: UUID generated here is not reserved in SQL. Its file
// is UNJOURNALLED; the photo-layout inspector MUST reject it while present.
// This isolated test is NOT the production storage worker/recovery protocol.
// Real storage must persist PENDING metadata and hold a dedicated submission lease
// before filesystem work; finalization/replay require current auth/access/version.
// Do not run concurrent root/database mutations. Do not rerun on failure.
// Any failure leaves remaining test files for explicit operator review; no broad,
// wildcard or failure-path cleanup. No overwrite fallback. Never log private paths,
// UUIDs, hashes, bytes, raw decoder or filesystem/database errors.
// File sync does NOT certify directory/power-loss durability, crash reconciliation,
// encryption, malware detection, authenticity or privileged/local-attacker safety.

import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import type { BigIntStats } from 'node:fs';
import { open, lstat, link, unlink } from 'node:fs/promises';
import sharp from 'sharp';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE, EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestBinding, inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import { inspectAccidentEvidencePhotoFilePrivacy } from '../services/accidentEvidencePhotoFilePrivacyService';
import { validateAccidentPhoto, verifyPreservedAccidentPhoto } from '../services/accidentPhotoValidationService';

const ONE = BigInt(1), TWO = BigInt(2);
let phase = 'NO_FILE_CREATED';
const watchdog = setTimeout(() => {
  console.error('FAIL: SYNTHETIC_FILE_TEST_TIMEOUT. Test files may remain; do not rerun, delete or repair anything.');
  process.exit(1);
}, 120000);

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}
function ordinary(stat: BigIntStats, size: number, links = ONE): void {
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== links || stat.size !== BigInt(size)) {
    throw new Error('SYNTHETIC_FILE_METADATA_MISMATCH');
  }
}
async function requireEmptyTables(): Promise<void> {
  const result = await db.query(`
    SELECT current_database() AS database_name,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachments) AS attachments_empty,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachment_history) AS history_empty,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachment_submissions) AS submissions_empty
  `);
  const row = result.rows[0];
  if (result.rows.length !== 1 || row?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE
    || row?.attachments_empty !== true || row?.history_empty !== true || row?.submissions_empty !== true) {
    throw new Error('STOP_EMPTY_TEST_PHOTO_TABLES_REQUIRED');
  }
}
async function verifyOwnBytes(filename: string, owned: BigIntStats, expected: Buffer, hash: string): Promise<void> {
  const namedBefore = await lstat(filename, { bigint: true });
  ordinary(namedBefore, expected.length);
  if (!sameFile(owned, namedBefore)) throw new Error('SYNTHETIC_FILE_IDENTITY_CHANGED');
  const file = await open(filename, 'r');
  const buffer = Buffer.alloc(expected.length + 1);
  try {
    const opened = await file.stat({ bigint: true });
    ordinary(opened, expected.length);
    if (!sameFile(owned, opened)) throw new Error('SYNTHETIC_OPENED_FILE_CHANGED');
    let used = 0;
    while (used < buffer.length) {
      const result = await file.read(buffer, used, buffer.length - used, null);
      if (result.bytesRead === 0) break;
      used += result.bytesRead;
    }
    const after = await file.stat({ bigint: true });
    const namedAfter = await lstat(filename, { bigint: true });
    ordinary(after, expected.length); ordinary(namedAfter, expected.length);
    if (!sameFile(owned, after) || !sameFile(owned, namedAfter)
      || after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs
      || namedAfter.mtimeNs !== after.mtimeNs || namedAfter.ctimeNs !== after.ctimeNs
      || used !== expected.length || !buffer.subarray(0, used).equals(expected)
      || createHash('sha256').update(buffer.subarray(0, used)).digest('hex') !== hash) {
      throw new Error('SYNTHETIC_EXACT_BYTES_OR_HASH_CHANGED');
    }
  } finally { buffer.fill(0); await file.close(); }
}

async function main(): Promise<void> {
  console.log('SYNTHETIC PHOTO FILE CHECK: opt-in; generated image only; no application DB writes.');
  try {
    const flags = process.argv.slice(2);
    if (flags.length !== 1 || flags[0] !== '--run-synthetic-photo-file-check') {
      throw new EvidenceStorageConfigurationFailure('EXPLICIT_SYNTHETIC_FILE_TEST_FLAG_REQUIRED',
        'This test creates and removes its own generated image. Do not run without explicit operator approval.');
    }
    const before = await inspectAccidentEvidenceTestBinding(db);
    const beforePhoto = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    await requireEmptyTables();
    if (beforePhoto.bindingId !== before.bindingId || beforePhoto.manifestSha256 !== before.manifestSha256) {
      throw new Error('INITIAL_BINDING_CHANGED');
    }
    console.log(`Database=${before.databaseName}`);
    console.log('PASS 1: original binding-only root and empty photo tables verified');

    const generated = await sharp({ create: {
      width: 4, height: 4, channels: 3, background: { r: 20, g: 60, b: 100 }
    } }).png().toBuffer();
    const photo = await validateAccidentPhoto(generated);
    verifyPreservedAccidentPhoto(photo);
    if (photo.mimeType !== 'image/png' || photo.extension !== 'png' || photo.width !== 4 || photo.height !== 4) {
      throw new Error('GENERATED_SYNTHETIC_PNG_INVALID');
    }
    const bytes = Buffer.from(photo.bytes);
    if (createHash('sha256').update(bytes).digest('hex') !== photo.sha256Hex) throw new Error('SYNTHETIC_COPY_CHANGED');
    console.log('PASS 2: generated 4x4 PNG fully validated; preserved bytes/hash verified');

    const attachmentId = randomUUID();
    const staging = path.win32.join(before.rootPath, `photo-${attachmentId}.pending.png`);
    const published = path.win32.join(before.rootPath, `photo-${attachmentId}.png`);
    const file = await open(staging, 'wx', 0o600);
    phase = 'STAGING_CREATED';
    let owned: BigIntStats | undefined;
    try {
      owned = await file.stat({ bigint: true }); ordinary(owned, 0);
      const privacy = await inspectAccidentEvidencePhotoFilePrivacy(db,
        { attachmentId, mimeType: 'image/png', phase: 'STAGING' });
      if (privacy.byteLength !== 0 || privacy.device !== owned.dev || privacy.inode !== owned.ino) {
        throw new Error('EMPTY_STAGING_PRIVACY_IDENTITY_CHANGED');
      }
      console.log('PASS 3: exclusively created empty staging file has expected owner/inherited Windows ACL');
      verifyPreservedAccidentPhoto(photo);
      await file.writeFile(bytes);
      await file.sync();
      const written = await file.stat({ bigint: true }); ordinary(written, bytes.length);
      if (!sameFile(owned, written)) throw new Error('WRITTEN_STAGING_IDENTITY_CHANGED');
    } finally { await file.close(); }
    if (!owned) throw new Error('OWNED_STAGING_IDENTITY_MISSING');
    await inspectAccidentEvidencePhotoFilePrivacy(db, { attachmentId, mimeType: 'image/png', phase: 'STAGING' });
    await verifyOwnBytes(staging, owned, bytes, photo.sha256Hex);
    console.log('PASS 4: staging bytes flushed; actual file ACL, exact bytes and SHA-256 match generated original');

    try {
      await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
      throw new Error('UNJOURNALLED_SYNTHETIC_FILE_WAS_ACCEPTED');
    } catch (error) {
      if (!(error instanceof EvidenceStorageConfigurationFailure)
        || error.code !== 'EVIDENCE_PHOTO_LAYOUT_UNRECOGNIZED_ENTRY') throw error;
    }
    console.log('PASS 5: unjournalled synthetic staging entry intentionally rejected by photo layout');

    await link(staging, published);
    phase = 'STAGING_AND_PUBLISHED';
    const stageStat = await lstat(staging, { bigint: true });
    const finalStat = await lstat(published, { bigint: true });
    ordinary(stageStat, bytes.length, TWO); ordinary(finalStat, bytes.length, TWO);
    if (!sameFile(owned, stageStat) || !sameFile(owned, finalStat)) throw new Error('SYNTHETIC_PUBLICATION_IDENTITY_CHANGED');
    console.log('PASS 6: exclusive publication has the same owned inode and exactly two verified links');

    // Successful publication only: remove OUR verified staging name, no wildcard.
    await unlink(staging);
    phase = 'PUBLISHED_ONLY';
    await inspectAccidentEvidencePhotoFilePrivacy(db, { attachmentId, mimeType: 'image/png', phase: 'PUBLISHED' });
    await verifyOwnBytes(published, owned, bytes, photo.sha256Hex);
    console.log('PASS 7: published single-link file has expected Windows ACL and unchanged exact bytes/hash');

    let overwriteRefused = false;
    try {
      const unexpected = await open(published, 'wx', 0o600);
      await unexpected.close();
      throw new Error('EXCLUSIVE_NO_OVERWRITE_CHECK_FAILED');
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error;
      overwriteRefused = true;
    }
    if (!overwriteRefused) throw new Error('NO_OVERWRITE_REFUSAL_MISSING');
    await inspectAccidentEvidencePhotoFilePrivacy(db, { attachmentId, mimeType: 'image/png', phase: 'PUBLISHED' });
    await verifyOwnBytes(published, owned, bytes, photo.sha256Hex);
    console.log('PASS 8: existing published name cannot be overwritten; original file/hash unchanged');

    // Opt-in successful-test cleanup only. Point-in-time checks are NOT protection
    // against a privileged/local attacker replacing a path between calls.
    const cleanupStat = await lstat(published, { bigint: true }); ordinary(cleanupStat, bytes.length);
    if (!sameFile(owned, cleanupStat)) throw new Error('OWN_TEST_CLEANUP_IDENTITY_CHANGED');
    await unlink(published);
    phase = 'OWN_TEST_FILE_REMOVED';
    bytes.fill(0); photo.bytes.fill(0); generated.fill(0);
    console.log("PASS 9: only this test's identified synthetic published file removed; no failure-path cleanup");

    const after = await inspectAccidentEvidenceTestBinding(db);
    const afterPhoto = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    await requireEmptyTables();
    if (after.rootPath !== before.rootPath || after.namespaceId !== before.namespaceId
      || after.bindingId !== before.bindingId || after.manifestSha256 !== before.manifestSha256
      || afterPhoto.bindingId !== before.bindingId || afterPhoto.manifestSha256 !== before.manifestSha256
      || after.evidenceStorageEnabled !== false || afterPhoto.evidenceStorageEnabled !== false) {
      throw new Error('FINAL_BINDING_CONTEXT_CHANGED');
    }
    console.log('PASS 10: original binding identity/hash and binding-only root restored; photo tables remain empty');
    console.log('ALL 10 SYNTHETIC_PRIVATE_PHOTO_FILE_CHECKS_PASSED');
    console.log('REAL_JOURNALLED_UPLOAD_CRASH_RECOVERY_AUTHORIZATION_AND_POWER_LOSS=NOT_TESTED');
    console.log('NO ACTUAL POLICE PHOTOS, UPLOADS OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else {
      console.error('FAIL: Synthetic private photo-file check stopped. Do not paste raw diagnostics or private values.');
    }
    console.error(`SyntheticFilePhase=${phase}`);
    console.error('STOP: do not rerun, delete remaining files or repair permissions; report sanitized output for review.');
  } finally {
    try { await db.end(); }
    catch {
      process.exitCode = 1;
      console.error('FAIL: The standalone database pool did not close cleanly.');
    }
    clearTimeout(watchdog);
  }
}

void main().catch(() => {
  clearTimeout(watchdog);
  process.exitCode = 1;
  console.error('FAIL: Unexpected synthetic test failure. Test files may remain; leave root/data unchanged pending review.');
});
