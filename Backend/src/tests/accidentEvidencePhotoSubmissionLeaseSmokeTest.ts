// NEW: Backend/src/tests/accidentEvidencePhotoSubmissionLeaseSmokeTest.ts
// STANDALONE TEST. Never import into app.ts/routes.
// From Backend: node -r ts-node/register src/tests/accidentEvidencePhotoSubmissionLeaseSmokeTest.ts
// Requires 015/016, verified binding-only private root and EMPTY photo tables.
// Uses real competing PostgreSQL sessions and session advisory locks, plus
// SELECT-only SQL transactions (commit and controlled rollback). No application
// row writes, files, images, migrations, permission repairs or initialization.
// Cooperative cross-session exclusion, not separate-OS-worker/process-crash,
// network-loss, uncertain COMMIT, reentrant-residue or journal/file recovery tests.
// No authentication/replay/parent-version enforcement is established by this test.
// Do not mutate test data/root concurrently. No UUIDs/PIDs/hashes/private paths
// or raw driver errors are printed. Closes THIS standalone process's pool only.

import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE, EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { AccidentEvidenceTestBindingInspection, inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import {
  AccidentEvidencePhotoLeaseFailure,
  AccidentEvidencePhotoSubmissionLease,
  AccidentPhotoSqlScope,
  withAccidentEvidencePhotoSubmissionLease
} from '../services/accidentEvidencePhotoSubmissionLeaseService';

const watchdog = setTimeout(() => {
  console.error('FAIL: PHOTO_SUBMISSION_LEASE_TEST_TIMEOUT. No image or application-row writes were requested; do not rerun pending review.');
  process.exit(1);
}, 90000);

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
    throw new Error('EMPTY_TEST_PHOTO_TABLES_REQUIRED');
  }
}
function sameBinding(a: AccidentEvidenceTestBindingInspection, b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName
    && a.namespaceId === b.namespaceId && a.bindingId === b.bindingId
    && a.manifestSha256 === b.manifestSha256 && b.bindingVerified === true
    && b.evidenceStorageEnabled === false;
}
async function sessionPid(database: AccidentPhotoSqlScope, readOnly: boolean): Promise<number> {
  const result = await database.query(`
    SELECT pg_backend_pid() AS backend_pid, current_database() AS database_name,
      current_setting('transaction_read_only') AS read_only
  `);
  const row = result.rows[0];
  const pid = row?.backend_pid;
  if (result.rows.length !== 1 || result.rowCount !== 1
    || typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 0
    || row?.database_name !== ACCIDENT_EVIDENCE_TEST_DATABASE
    || row?.read_only !== (readOnly ? 'on' : 'off')) {
    throw new Error('SQL_SESSION_OR_READ_ONLY_STATE_MISMATCH');
  }
  return pid;
}
async function expectRefusal(action: () => Promise<unknown>, code: string): Promise<void> {
  try { await action(); }
  catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) {
      if (error.code === code && error.httpStatus === 503) return;
      throw error; // Preserve already-sanitized helper failures for diagnosis.
    }
    throw new Error('UNEXPECTED_LEASE_TEST_REFUSAL');
  }
  throw new Error('EXPECTED_LEASE_TEST_REFUSAL_MISSING');
}
async function requireCompetitorBusy(reference: string): Promise<void> {
  let entered = false;
  await expectRefusal(() => withAccidentEvidencePhotoSubmissionLease(db, reference, async () => {
    entered = true;
    throw new Error('SAME_REFERENCE_COMPETITOR_ENTERED');
  }), 'EVIDENCE_PHOTO_SUBMISSION_BUSY');
  if (entered) throw new Error('SAME_REFERENCE_WORK_WAS_STARTED');
}

async function main(): Promise<void> {
  console.log('PHOTO SUBMISSION LEASE: real database sessions; SELECT-only commits/rollback; no photo writes.');
  try {
    const before = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    await requireEmptyTables();
    const beforeEntries = (await readdir(before.rootPath)).sort();
    const reference = randomUUID();
    let otherReference = randomUUID();
    while (otherReference === reference) otherReference = randomUUID();
    const retained: { lease?: AccidentEvidencePhotoSubmissionLease; database?: AccidentPhotoSqlScope } = {};
    console.log(`Database=${before.databaseName}`);

    await withAccidentEvidencePhotoSubmissionLease(db, reference, async lease => {
      retained.lease = lease;
      const binding = await lease.inspectBinding();
      if (lease.submissionId !== reference || !sameBinding(before, binding)) throw new Error('INITIAL_LEASE_BINDING_MISMATCH');
      const firstPid = await lease.readOnly(async database => {
        retained.database = database;
        return sessionPid(database, true);
      });
      console.log('PASS 1: real dedicated session owns submission lease; binding and READ ONLY transaction verified');

      await requireCompetitorBusy(reference);
      console.log('PASS 2: same-reference competing session refused before its callback runs');

      await withAccidentEvidencePhotoSubmissionLease(db, otherReference, async otherLease => {
        const otherPid = await otherLease.readOnly(database => sessionPid(database, true));
        const otherBinding = await otherLease.inspectBinding();
        if (otherPid === firstPid || !sameBinding(before, otherBinding)) throw new Error('DIFFERENT_REFERENCE_SESSION_MISMATCH');
      });
      console.log('PASS 3: different reference works on a genuinely different database session while first lease stays held');

      const committedPid = await lease.transaction(database => sessionPid(database, false));
      if (committedPid !== firstPid) throw new Error('COMMIT_CHANGED_DEDICATED_SESSION');
      await lease.inspectBinding();
      console.log('PASS 4: SELECT-only transaction commits on original connection; session lease remains held');

      await expectRefusal(() => lease.transaction(async database => {
        const rollbackPid = await sessionPid(database, false);
        if (rollbackPid !== firstPid) throw new Error('ROLLBACK_SESSION_CHANGED');
        throw new AccidentEvidencePhotoLeaseFailure('CONTROLLED_PHOTO_LEASE_ROLLBACK_TEST');
      }), 'CONTROLLED_PHOTO_LEASE_ROLLBACK_TEST');
      const afterRollbackPid = await lease.readOnly(database => sessionPid(database, true));
      if (afterRollbackPid !== firstPid) throw new Error('ROLLBACK_LOST_OR_CHANGED_SESSION');
      await lease.inspectBinding();
      console.log('PASS 5: controlled SELECT-only rollback retains original connection and session lease');

      await requireCompetitorBusy(reference);
      console.log('PASS 6: same-reference competing session still refused after commit and rollback');
    });

    await withAccidentEvidencePhotoSubmissionLease(db, reference, async lease => {
      const binding = await lease.inspectBinding();
      await lease.readOnly(database => sessionPid(database, true));
      if (!sameBinding(before, binding)) throw new Error('REACQUIRED_LEASE_BINDING_CHANGED');
    });
    console.log('PASS 7: original reference reacquired after scope cleanup; released lock does not remain pooled');

    const oldLease = retained.lease;
    const oldDatabase = retained.database;
    if (!oldLease || !oldDatabase) throw new Error('RETAINED_TEST_SCOPE_MISSING');
    await expectRefusal(() => oldLease.inspectBinding(), 'EVIDENCE_PHOTO_LEASE_SCOPE_CLOSED');
    console.log('PASS 8: retained closed lease refuses inspection before issuing more work');
    await expectRefusal(() => oldDatabase.query('SELECT 1 AS test_value'), 'EVIDENCE_PHOTO_SQL_SCOPE_CLOSED');
    console.log('PASS 9: retained SQL callback scope refuses queries after its transaction ends');

    const after = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    const afterEntries = (await readdir(after.rootPath)).sort();
    await requireEmptyTables();
    if (!sameBinding(before, after) || JSON.stringify(beforeEntries) !== JSON.stringify(afterEntries)) {
      throw new Error('FINAL_LEASE_TEST_CONTEXT_CHANGED');
    }
    console.log('PASS 10: original binding/hash/root entries unchanged; photo tables remain empty');
    console.log('ALL 10 REAL_SESSION_PHOTO_SUBMISSION_LEASE_CHECKS_PASSED');
    console.log('PROCESS_CRASH_NETWORK_LOSS_UNCERTAIN_COMMIT_AND_JOURNALLED_UPLOAD_RECOVERY=NOT_TESTED');
    console.log('NO IMAGE FILES, JOURNALS, PERMISSION REPAIRS OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else {
      console.error('FAIL: Real-session lease test stopped. Leave files/data unchanged; do not paste raw diagnostics or private settings.');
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
  console.error('FAIL: Unexpected standalone lease test failure. No photo or application-row writes requested.');
});
