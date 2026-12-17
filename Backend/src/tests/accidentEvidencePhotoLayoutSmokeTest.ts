// NEW: Backend/src/tests/accidentEvidencePhotoLayoutSmokeTest.ts
// STANDALONE READ-ONLY TEST. Never import into app.ts/routes.
// From Backend: node -r ts-node/register src/tests/accidentEvidencePhotoLayoutSmokeTest.ts
// Requires 014/015/016, verified binding-only root, and EMPTY photo tables.
// Faults affect response COPIES only: no journals, files, permission repairs,
// initialization, trigger changes, namespace changes or upload enablement.
// Synthetic UUIDs below are NOT reserved live attachments. Metadata-only layout
// acceptance is NOT successful photo ACL/hash/storage or authentication testing.
// Do not mutate test data/root concurrently. No private values/raw errors printed.
// This separate process closes only its own pool, not the HTTP server's pool.

import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { db } from '../config/db';
import {
  ACCIDENT_EVIDENCE_TEST_DATABASE,
  EvidenceDatabaseProbe,
  EvidenceStorageConfigurationFailure
} from '../services/accidentEvidenceStorageConfig';
import {
  AccidentEvidenceTestBindingInspection,
  inspectAccidentEvidenceTestBinding,
  inspectAccidentEvidenceTestBindingForPhotoFiles
} from '../services/accidentEvidenceStorageBindingService';

type Row = Record<string, unknown>;
const watchdog = setTimeout(() => {
  console.error('FAIL: READ_ONLY_PHOTO_LAYOUT_TEST_TIMEOUT. No writes were requested.');
  process.exit(1);
}, 90000);

// Calls real read-only SQL first. Only the designated result is replaced.
function probe(photoRows?: Row[], guardPatch?: Row): EvidenceDatabaseProbe {
  return {
    async query(sql: string): Promise<{ rows: Row[] }> {
      const actual = await db.query(sql);
      if (photoRows !== undefined && sql.includes('COUNT(*) OVER()::integer AS total_rows')) {
        return { rows: photoRows.map(row => ({ ...row })) };
      }
      if (guardPatch && sql.includes('AS deferred_check_count')) {
        return { rows: actual.rows.map(row => ({ ...row, ...guardPatch })) };
      }
      return { rows: actual.rows };
    }
  };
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
    throw new Error('EMPTY_TEST_PHOTO_TABLES_REQUIRED');
  }
}
function sameBinding(a: AccidentEvidenceTestBindingInspection, b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName
    && a.namespaceId === b.namespaceId && a.bindingId === b.bindingId
    && a.manifestSha256 === b.manifestSha256 && b.bindingVerified === true
    && b.evidenceStorageEnabled === false;
}
async function rejectCase(number: number, label: string, database: EvidenceDatabaseProbe, expected: string): Promise<void> {
  try { await inspectAccidentEvidenceTestBindingForPhotoFiles(database); }
  catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) {
      if (error.code === expected && error.httpStatus === 503) {
        console.log(`PASS ${number}: ${label} (${expected})`);
        return;
      }
      throw error; // Already sanitized by helper; do not wrap into raw diagnostics.
    }
    throw new Error('UNEXPECTED_LAYOUT_REFUSAL');
  }
  throw new Error('EXPECTED_LAYOUT_REFUSAL_NOT_RETURNED');
}

async function main(): Promise<void> {
  console.log('JOURNALLED PHOTO LAYOUT: read-only; faults in response copies only.');
  try {
    const baseline = await inspectAccidentEvidenceTestBinding(db);
    await requireEmptyTables();
    const beforeEntries = (await readdir(baseline.rootPath)).sort();
    const real = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    if (!sameBinding(baseline, real)) throw new Error('REAL_LAYOUT_BINDING_CHANGED');
    console.log(`Database=${real.databaseName}`);
    console.log('PASS 1: new real photo-layout inspector accepts unchanged binding-only root and normal metadata guards');

    const pending: Row = {
      attachment_id: randomUUID(), namespace_id: baseline.namespaceId,
      mime_type: 'image/png', byte_length: 128, state: 'PENDING', total_rows: 1
    };
    const pendingResult = await inspectAccidentEvidenceTestBindingForPhotoFiles(probe([pending]));
    if (!sameBinding(baseline, pendingResult)) throw new Error('INJECTED_PENDING_BINDING_CHANGED');
    console.log('PASS 2: injected valid PENDING envelope accepts no file; nothing actually reserved or created');

    let differentNamespace = randomUUID();
    while (differentNamespace === baseline.namespaceId) differentNamespace = randomUUID();
    await rejectCase(3, 'injected different journal namespace rejected',
      probe([{ ...pending, namespace_id: differentNamespace }]), 'EVIDENCE_PHOTO_LAYOUT_JOURNAL_INVALID');
    await rejectCase(4, 'injected COMPLETED journal with no published file rejected',
      probe([{ ...pending, state: 'COMPLETED' }]), 'EVIDENCE_PHOTO_LAYOUT_STATE_MISMATCH');
    await rejectCase(5, 'injected duplicate attachment identities rejected',
      probe([{ ...pending, total_rows: 2 }, { ...pending, total_rows: 2 }]), 'EVIDENCE_PHOTO_LAYOUT_JOURNAL_INVALID');
    await rejectCase(6, 'injected truncated population rejected',
      probe([{ ...pending, total_rows: 2 }]), 'EVIDENCE_PHOTO_LAYOUT_JOURNAL_INVALID');
    await rejectCase(7, 'injected journal population above prototype cap rejected',
      probe(Array.from({ length: 101 }, () => ({ ...pending, attachment_id: randomUUID(), total_rows: 101 }))),
      'EVIDENCE_PHOTO_LAYOUT_LIMIT');
    await rejectCase(8, 'injected missing enabled photo guard rejected',
      probe(undefined, { enabled_guard_count: 8 }), 'EVIDENCE_PHOTO_LAYOUT_GUARDS_INVALID');
    await rejectCase(9, 'injected missing initially deferred completion check rejected',
      probe(undefined, { deferred_check_count: 1 }), 'EVIDENCE_PHOTO_LAYOUT_GUARDS_INVALID');

    const strictAfter = await inspectAccidentEvidenceTestBinding(db);
    const photoAfter = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    const afterEntries = (await readdir(photoAfter.rootPath)).sort();
    await requireEmptyTables();
    if (!sameBinding(baseline, strictAfter) || !sameBinding(baseline, photoAfter)
      || JSON.stringify(beforeEntries) !== JSON.stringify(afterEntries)) {
      throw new Error('READ_ONLY_LAYOUT_CONTEXT_CHANGED');
    }
    console.log('PASS 10: both real inspector modes retain original binding/hash/root entries; photo tables remain empty');
    console.log('ALL 10 READ_ONLY_JOURNALLED_PHOTO_LAYOUT_CHECKS_PASSED');
    console.log('ACTUAL_PHOTO_FILE_ACL_HASH_PUBLICATION_AND_RECOVERY=NOT_TESTED');
    console.log('NO FILES, JOURNALS, PERMISSION REPAIRS OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else {
      console.error('FAIL: Read-only journalled-layout test stopped. Leave files/data unchanged; do not paste raw errors or private settings.');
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
  console.error('FAIL: Unexpected standalone layout test failure. No writes were requested.');
});
