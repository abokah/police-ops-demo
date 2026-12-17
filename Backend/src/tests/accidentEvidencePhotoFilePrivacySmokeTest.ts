// NEW: Backend/src/tests/accidentEvidencePhotoFilePrivacySmokeTest.ts
// STANDALONE READ-ONLY TEST. Never import into app.ts/routes.
// From Backend: node -r ts-node/register src/tests/accidentEvidencePhotoFilePrivacySmokeTest.ts
// Requires the isolated test database, verified binding-only root and EMPTY photo
// metadata tables. No initialization, files, permission changes, application
// database writes, uploads or binding/layout alterations are requested.
// Negative identity/missing-file tests ONLY. No actual photo exists, so successful
// photo-file ACL checks, publication, hashing and recovery are NOT tested.
// Generated missing UUIDs are synthetic probes, NOT reserved attachment identities.
// Do not mutate test data/root concurrently. No private values/raw errors printed.
// This separate process closes only its own pool; never run inside the HTTP server.

import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { db } from '../config/db';
import {
  ACCIDENT_EVIDENCE_TEST_DATABASE,
  EvidenceStorageConfigurationFailure
} from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestBinding } from '../services/accidentEvidenceStorageBindingService';
import {
  AccidentEvidencePhotoFileIdentity,
  inspectAccidentEvidencePhotoFilePrivacy
} from '../services/accidentEvidencePhotoFilePrivacyService';

const watchdog = setTimeout(() => {
  console.error('FAIL: READ_ONLY_PHOTO_PRIVACY_TEST_TIMEOUT. No initialization or photo writes were requested.');
  process.exit(1);
}, 60000);

async function requireEmptyPhotoTables(): Promise<void> {
  const result = await db.query(`
    SELECT current_database() AS database_name,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachments) AS attachments_empty,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachment_history) AS history_empty,
      NOT EXISTS(SELECT 1 FROM public.incident_accident_attachment_submissions) AS submissions_empty
  `);
  if (result.rows.length !== 1 || result.rows[0]?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE
    || result.rows[0]?.attachments_empty !== true || result.rows[0]?.history_empty !== true
    || result.rows[0]?.submissions_empty !== true) throw new Error('TEST_REQUIRES_EMPTY_PHOTO_TABLES');
}

async function expectRefusal(number: number, label: string, input: unknown, code: string): Promise<void> {
  try {
    // Deliberate cast for runtime-guard tests, never a production request pattern.
    await inspectAccidentEvidencePhotoFilePrivacy(db, input as AccidentEvidencePhotoFileIdentity);
  } catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) {
      if (error.code === code && error.httpStatus === 503) {
        console.log(`PASS ${number}: ${label} (${code})`);
        return;
      }
      throw error; // Preserve the helper's already-sanitized failure for diagnosis.
    }
    throw new Error('UNEXPECTED_PHOTO_PRIVACY_REFUSAL');
  }
  throw new Error('EXPECTED_PHOTO_PRIVACY_REFUSAL_WAS_NOT_RETURNED');
}

async function main(): Promise<void> {
  console.log('PHOTO FILE PRIVACY GUARDS: read-only; invalid identities and absent files only.');
  try {
    const before = await inspectAccidentEvidenceTestBinding(db);
    await requireEmptyPhotoTables();
    const entriesBefore = (await readdir(before.rootPath)).sort();
    console.log(`Database=${before.databaseName}`);
    console.log('PASS 1: real binding-only root accepted; photo tables empty; uploads remain disabled');

    const validShape = { attachmentId: randomUUID(), mimeType: 'image/png', phase: 'PUBLISHED' };
    await expectRefusal(2, 'traversal attachment identity rejected',
      { ...validShape, attachmentId: '../../not-a-server-uuid' }, 'EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    await expectRefusal(3, 'nil attachment identity rejected',
      { ...validShape, attachmentId: '00000000-0000-0000-0000-000000000000' }, 'EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    await expectRefusal(4, 'extra caller-controlled path field rejected',
      { ...validShape, path: 'ignored-path-must-not-be-accepted' }, 'EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    await expectRefusal(5, 'unsupported MIME rejected',
      { ...validShape, mimeType: 'image/svg+xml' }, 'EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    await expectRefusal(6, 'unsupported file phase rejected',
      { ...validShape, phase: 'READY' }, 'EVIDENCE_PHOTO_FILE_IDENTITY_INVALID');
    await expectRefusal(7, 'absent staging file fails closed',
      { ...validShape, phase: 'STAGING' }, 'EVIDENCE_PHOTO_FILE_MISSING');
    await expectRefusal(8, 'absent published file fails closed', validShape, 'EVIDENCE_PHOTO_FILE_MISSING');

    const after = await inspectAccidentEvidenceTestBinding(db);
    const entriesAfter = (await readdir(after.rootPath)).sort();
    await requireEmptyPhotoTables();
    if (after.rootPath !== before.rootPath || after.databaseName !== before.databaseName
      || after.namespaceId !== before.namespaceId || after.bindingId !== before.bindingId
      || after.manifestSha256 !== before.manifestSha256 || after.evidenceStorageEnabled !== false
      || JSON.stringify(entriesAfter) !== JSON.stringify(entriesBefore)) {
      throw new Error('READ_ONLY_PHOTO_PRIVACY_TEST_CONTEXT_CHANGED');
    }
    console.log('PASS 9: fresh binding identity/hash and root entries unchanged; photo tables remain empty');
    console.log('ALL 9 READ_ONLY_PHOTO_FILE_PRIVACY_GUARD_CHECKS_PASSED');
    console.log('ACTUAL_PHOTO_FILE_ACL_HASH_PUBLICATION_AND_RECOVERY=NOT_TESTED');
    console.log('NO INITIALIZATION, FILE WRITES, PERMISSION CHANGES OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message); // Sanitized helper message, not raw diagnostics.
    } else {
      console.error('FAIL: Read-only photo privacy guard check stopped. Leave root/data unchanged; do not paste raw errors or private settings.');
    }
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
  console.error('FAIL: Unexpected standalone photo privacy test failure. No photo writes were requested.');
});
