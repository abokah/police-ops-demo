// NEW: Backend/src/tests/accidentEvidencePhotoJournalRollbackSmokeTest.ts
// STANDALONE; never import in app.ts/routes. COMPILE ONLY first.
// Later explicit opt-in: --run-journal-rollback-check
// Uses the low-level journal helper inside ONE live lease.transaction(), then
// deliberately throws a recognized marker to ROLLBACK ALL synthetic incident
// fixtures and the single PENDING journal. Does NOT call the committing wrapper.
// Generated 4x4 PNG stays in memory. NO photo/manifest writes, deletion, migrations,
// permission repairs, terminal receipts or actual HTTP requests. No real photos.
// Requires isolated DB 015/016, normal guards, bound root and EMPTY photo tables;
// never clear existing data to satisfy this precondition. Do not run concurrently
// with writes to the incident/scene/assignment/namespace tables being snapshotted.
// Actor IDs are demo SQL claims, NOT HTTP authentication. The quota case injects
// only a returned count; no 100-row population is created. No pending durability,
// terminal replay, revocation race, finalization, crash or power-loss claim.
// No identifiers/hashes/private paths/SQL/raw driver errors are printed. Own pool
// closes on exit. The process watchdog can end this test; PG rolls back an open
// transaction when its connection ends. On failure stop; do not auto-rerun/repair.

import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE, EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { AccidentEvidenceTestBindingInspection, inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import { AccidentEvidencePhotoLeaseFailure, AccidentPhotoSqlScope, withAccidentEvidencePhotoSubmissionLease } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { AccidentPhotoJournalInput, AccidentPhotoJournalPreparation, ACCIDENT_PHOTO_JOURNAL_PROTOTYPE_CAP, prepareAccidentPhotoJournalInSqlScope } from '../services/accidentEvidencePhotoJournalService';
import { validateAccidentPhoto } from '../services/accidentPhotoValidationService';

const MARKER = 'CONTROLLED_PHOTO_JOURNAL_TEST_ROLLBACK';
const watchdog = setTimeout(() => {
  console.error('FAIL: JOURNAL_ROLLBACK_TEST_TIMEOUT. Stop; do not rerun or change files/data pending review.');
  process.exit(1);
}, 90000);
let passed = 0;
function check(condition: boolean, code: string): void { if (!condition) throw new Error(code); }
function pass(message: string): void { passed += 1; console.log(`PASS ${passed}: ${message}`); }
function sameBinding(a: AccidentEvidenceTestBindingInspection, b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName
    && a.namespaceId === b.namespaceId && a.bindingId === b.bindingId
    && a.manifestSha256 === b.manifestSha256 && b.bindingVerified === true && b.evidenceStorageEnabled === false;
}
async function expectGuard(action: () => Promise<unknown>, code: string): Promise<void> {
  try { await action(); }
  catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) {
      if (error.code === code && error.httpStatus === 503) return;
      throw error;
    }
    throw new Error('UNEXPECTED_JOURNAL_TEST_REFUSAL');
  }
  throw new Error('EXPECTED_JOURNAL_TEST_REFUSAL_MISSING');
}
function requireRefusal(result: AccidentPhotoJournalPreparation, status: 404 | 409, code: string): void {
  check(result.kind === 'REFUSED' && result.httpStatus === status && result.code === code, 'UNEXPECTED_JOURNAL_REFUSAL_RESULT');
}
const COUNTS = `SELECT current_database() AS database_name,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS submissions`;
function checkCounts(rows: Array<Record<string, unknown>>, submissions: number): void {
  check(rows.length === 1 && rows[0]?.database_name === ACCIDENT_EVIDENCE_TEST_DATABASE
    && rows[0]?.attachments === 0 && rows[0]?.history === 0 && rows[0]?.submissions === submissions,
    'PHOTO_TABLE_COUNT_MISMATCH');
}
async function snapshot(): Promise<string> {
  const result = await db.query(`SELECT
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id)::text FROM public.incidents i),'[]')) AS incidents,
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id)::text FROM public.incident_assignments a),'[]')) AS assignments,
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id)::text FROM public.accident_evidence_storage_namespace n),'[]')) AS namespace,
    (SELECT COUNT(*)::text FROM public.incident_accident_scenes) AS scenes,
    (SELECT COUNT(*)::text FROM public.incident_accident_history) AS scene_history,
    (SELECT COUNT(*)::text FROM public.incident_accident_submissions) AS scene_submissions`);
  check(result.rows.length === 1, 'BASELINE_SNAPSHOT_UNAVAILABLE');
  return JSON.stringify(result.rows[0]); // INTERNAL ONLY. Not printed.
}
async function main(): Promise<void> {
  let generated: Buffer | undefined;
  let preserved: Buffer | undefined;
  console.log('JOURNAL PREPARATION: explicit opt-in; synthetic SQL changes ALL rolled back; image memory only.');
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--run-journal-rollback-check') {
      throw new AccidentEvidencePhotoLeaseFailure('EXPLICIT_JOURNAL_ROLLBACK_FLAG_REQUIRED');
    }
    const before = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    checkCounts((await db.query(COUNTS)).rows, 0);
    const beforeSnapshot = await snapshot();
    const beforeEntries = (await readdir(before.rootPath)).sort();
    const officers = await db.query(`SELECT id::text AS id, police_id, role::text AS role FROM public.officers
      WHERE (police_id='PD1001' AND role='ADMIN') OR (police_id='PD2001' AND role='PATROL_OFFICER')`);
    const admin = officers.rows.find(row => row.police_id === 'PD1001' && row.role === 'ADMIN')?.id;
    const patrol = officers.rows.find(row => row.police_id === 'PD2001' && row.role === 'PATROL_OFFICER')?.id;
    check(officers.rows.length === 2 && typeof admin === 'string' && typeof patrol === 'string' && admin !== patrol,
      'EXPECTED_DEMO_OFFICERS_REQUIRED');
    if (typeof admin !== 'string' || typeof patrol !== 'string') throw new Error('DEMO_ID_TYPE_INVALID');
    generated = await sharp({ create: { width: 4, height: 4, channels: 3, background: { r: 21, g: 72, b: 119 } } }).png().toBuffer();
    const photo = await validateAccidentPhoto(generated);
    preserved = photo.bytes;
    check(photo.width === 4 && photo.height === 4 && photo.mimeType === 'image/png', 'SYNTHETIC_PHOTO_INVALID');
    pass('real bound root/empty photo tables verified; generated 4x4 PNG validated in memory');
    const reference = randomUUID();

    await withAccidentEvidencePhotoSubmissionLease(db, reference, async lease => {
      const binding = await lease.inspectBinding();
      check(sameBinding(before, binding), 'LEASE_BINDING_CHANGED');
      await expectGuard(() => lease.transaction(async database => {
        const incidentId = randomUUID();
        const unassignedIncident = randomUUID();
        const generalIncident = randomUUID();
        const approvedIncident = randomUUID();
        const closedIncident = randomUUID();
        const input: AccidentPhotoJournalInput = { incidentId, officerId: admin, expectedVersion: 1,
          changeReason: '  Synthetic reviewed journal preparation  ', caption: '  Synthetic memory-only image  ' };
        const prepare = (candidate: unknown, sql: AccidentPhotoSqlScope = database) =>
          prepareAccidentPhotoJournalInSqlScope(sql, binding.namespaceId, lease.submissionId, candidate, photo);

        await expectGuard(() => prepare({ ...input, path: '../unexpected' }), 'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
        const altered = { ...photo, bytes: Buffer.from(photo.bytes) };
        try {
          altered.bytes[0] ^= 1;
          await expectGuard(() => prepareAccidentPhotoJournalInSqlScope(database, binding.namespaceId,
            lease.submissionId, input, altered), 'EVIDENCE_PHOTO_JOURNAL_PHOTO_INTEGRITY');
        } finally { altered.bytes.fill(0); }
        pass('extra caller path and mutated preserved bytes refused before any SQL reservation');

        requireRefusal(await prepare(input), 404, 'INCIDENT_NOT_FOUND');
        const fixtures = [
          [incidentId, 'ACCIDENT', 'UNDER_REVIEW', patrol],
          [unassignedIncident, 'ACCIDENT', 'UNDER_REVIEW', admin],
          [generalIncident, 'GENERAL', 'UNDER_REVIEW', patrol],
          [approvedIncident, 'ACCIDENT', 'APPROVED', patrol],
          [closedIncident, 'ACCIDENT', 'CLOSED', patrol]
        ];
        for (const [id, type, status, reporter] of fixtures) {
          await database.query(`INSERT INTO public.incidents(id,incident_number,incident_type,status,title,description,
            occurred_at,reported_by_officer_id,latitude,longitude,location_text,created_at,updated_at,row_version)
            VALUES($1::uuid,$2,$3,$4,'SYNTHETIC journal rollback fixture',$6,
              TIMESTAMP '2026-10-12 09:00:00',$5::uuid,13.45,-16.58,'SYNTHETIC original report location',
              TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1)`,
          [id, `DEMO-JRN-${id}`, type, status, reporter,
            'Memory-only generated photo; all SQL work rolls back.']);
        }
        requireRefusal(await prepare({ ...input, officerId: randomUUID() }), 404, 'INCIDENT_NOT_FOUND');
        pass('missing incident and missing claimed officer return identical 404 without journal disclosure');
        requireRefusal(await prepare({ ...input, incidentId: unassignedIncident, officerId: patrol }), 404, 'INCIDENT_NOT_FOUND');
        pass('unassigned patrol non-reporter refused with nondisclosing 404');
        requireRefusal(await prepare({ ...input, incidentId: generalIncident }), 409, 'ACCIDENT_REQUIRED');
        pass('GENERAL refused without reclassification or reservation');
        requireRefusal(await prepare({ ...input, incidentId: approvedIncident }), 409, 'INCIDENT_LOCKED');
        requireRefusal(await prepare({ ...input, incidentId: closedIncident }), 409, 'INCIDENT_LOCKED');
        pass('APPROVED and CLOSED refuse admin reservation without reopening');
        requireRefusal(await prepare({ ...input, expectedVersion: 2 }), 409, 'INCIDENT_VERSION_CONFLICT');
        pass('different reviewed version refused without automatic rebasing');

        let injections = 0;
        const capped: AccidentPhotoSqlScope = { query: async (sql, values) => {
          const actual = await database.query(sql, values);
          if (/SELECT\s+COUNT\(\*\)::integer\s+AS\s+journal_count/i.test(sql)) {
            check(actual.rows.length === 1 && actual.rows[0]?.journal_count === 0, 'INJECTION_SOURCE_COUNT_MISMATCH');
            injections += 1;
            return { rows: [{ journal_count: ACCIDENT_PHOTO_JOURNAL_PROTOTYPE_CAP }], rowCount: 1 };
          }
          return actual;
        } };
        requireRefusal(await prepare(input, capped), 409, 'UPLOAD_JOURNAL_LIMIT');
        check(injections === 1, 'EXPECTED_QUOTA_COUNT_INJECTION_MISSING');
        checkCounts((await database.query(COUNTS)).rows, 0);
        pass('injected count at prototype cap refuses insert; no quota population actually created');

        const originalParent = await database.query('SELECT to_jsonb(i) AS snapshot FROM public.incidents i WHERE id=$1::uuid', [incidentId]);
        const first = await prepare(input);
        if (first.kind !== 'PENDING' || !first.created) throw new Error('PENDING_RESERVATION_EXPECTED');
        check(first.envelope.submissionId === reference && first.envelope.officerId === admin
          && first.envelope.incidentId === incidentId && first.envelope.namespaceId === binding.namespaceId
          && first.envelope.expectedVersion === 1 && first.envelope.byteLength === photo.byteLength
          && first.envelope.sha256Hex === photo.sha256Hex && first.envelope.mimeType === photo.mimeType
          && first.envelope.width === 4 && first.envelope.height === 4
          && first.envelope.changeReason === input.changeReason.trim() && first.envelope.caption === input.caption?.trim(),
          'ORIGINAL_ENVELOPE_MISMATCH');
        const afterParent = await database.query('SELECT to_jsonb(i) AS snapshot FROM public.incidents i WHERE id=$1::uuid', [incidentId]);
        check(JSON.stringify(originalParent.rows) === JSON.stringify(afterParent.rows), 'PENDING_CHANGED_ORIGINAL_PARENT');
        checkCounts((await database.query(COUNTS)).rows, 1);
        pass('admin non-reporter prepares one normalized real PENDING envelope; parent snapshot/version and attachment/history unchanged');
        const repeat = await prepare(input);
        check(repeat.kind === 'PENDING' && repeat.created === false
          && JSON.stringify(repeat.envelope) === JSON.stringify(first.envelope), 'REPEATED_ENVELOPE_CHANGED');
        checkCounts((await database.query(COUNTS)).rows, 1);
        pass('same original request reuses reserved identity/envelope without another row or version increment');
        requireRefusal(await prepare({ ...input, caption: 'Different original caption' }), 409, 'UPLOAD_REFERENCE_CONFLICT');
        requireRefusal(await prepare({ ...input, officerId: patrol }), 409, 'UPLOAD_REFERENCE_CONFLICT');
        const unchanged = await prepare(input);
        check(unchanged.kind === 'PENDING' && !unchanged.created
          && JSON.stringify(unchanged.envelope) === JSON.stringify(first.envelope), 'CONFLICT_CHANGED_ORIGINAL_JOURNAL');
        checkCounts((await database.query(COUNTS)).rows, 1);
        pass('changed caption or different authorized original actor refuses reference reuse; original journal unchanged');
        throw new AccidentEvidencePhotoLeaseFailure(MARKER); // Expected rollback, never COMMIT.
      }), MARKER);
      const restored = await lease.inspectBinding();
      check(sameBinding(before, restored), 'BINDING_CHANGED_AFTER_ROLLBACK');
    });
    checkCounts((await db.query(COUNTS)).rows, 0);
    check((await snapshot()) === beforeSnapshot, 'DATABASE_BASELINE_NOT_RESTORED');
    const after = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    const afterEntries = (await readdir(after.rootPath)).sort();
    check(sameBinding(before, after) && JSON.stringify(beforeEntries) === JSON.stringify(afterEntries), 'FILESYSTEM_BASELINE_NOT_RESTORED');
    pass('controlled rollback restored incident/assignment/namespace snapshots, scene counts, empty photo tables and original binding/root entries');
    check(passed === 12, 'EXPECTED_TEST_COUNT_MISMATCH');
    console.log('ALL 12 PHOTO_JOURNAL_PREPARATION_ROLLBACK_CHECKS_PASSED');
    console.log('DURABLE_PENDING_COMMIT_TERMINAL_REPLAY_RACES_AND_JOURNALLED_FILE_RECOVERY=NOT_TESTED');
    console.log('NO IMAGE FILES, INITIALIZATION, PERMISSION REPAIRS OR COMMITTED APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`);
      console.error(error.message);
    } else {
      console.error('FAIL: Journal rollback test stopped. Leave data/files unchanged; do not paste private settings or raw errors.');
    }
  } finally {
    generated?.fill(0); preserved?.fill(0);
    try { await db.end(); }
    catch { process.exitCode = 1; console.error('FAIL: Standalone database pool did not close cleanly.'); }
    clearTimeout(watchdog);
  }
}
void main().catch(() => {
  clearTimeout(watchdog);
  process.exitCode = 1;
  console.error('FAIL: Unexpected standalone journal rollback failure; stop pending review.');
});
