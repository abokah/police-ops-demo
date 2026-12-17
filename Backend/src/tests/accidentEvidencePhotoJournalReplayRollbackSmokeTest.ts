// NEW: Backend/src/tests/accidentEvidencePhotoJournalReplayRollbackSmokeTest.ts
// STANDALONE. COMPILE FIRST. Later opt-in: --run-journal-replay-rollback-check
// Two deliberately rolled-back transactions under one real submission lease.
// Synthetic COMPLETED/FAILED metadata ONLY: image stays in memory; no files exist.
// Tests INTERNAL replay candidates, NEVER HTTP receipts or real photo finalization.
// Existing SQL completion guards are exercised, but deferred checks are not forced
// immediate by this helper; prior SQL consistency tests remain separate evidence.
// Synthetic assignment/status/revocation setup is NOT the assignment/status API
// and NOT a concurrency/revocation-race test. No existing officer profiles edited.
// Requires isolated 015/016 DB, binding-only root and EMPTY photo tables. Never
// clear records to meet preconditions. Avoid concurrent incident/assignment/scene/
// namespace writes while baseline snapshots are compared. No committing wrapper.
// No photo writes/deletion, permissions, schema changes, durable receipts or uploads.
// Private identifiers/paths/hashes/raw SQL/driver errors never printed. On failure
// stop without rerun/cleanup. Only this standalone process's pool is closed.

import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE, EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { AccidentEvidenceTestBindingInspection, inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import { AccidentEvidencePhotoLeaseFailure, AccidentPhotoSqlScope, withAccidentEvidencePhotoSubmissionLease } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { AccidentPhotoJournalInput, AccidentPhotoJournalPreparation, prepareAccidentPhotoJournalInSqlScope } from '../services/accidentEvidencePhotoJournalService';
import { validateAccidentPhoto } from '../services/accidentPhotoValidationService';

const MARKER = 'CONTROLLED_PHOTO_REPLAY_TEST_ROLLBACK';
const watchdog = setTimeout(() => {
  console.error('FAIL: PHOTO_REPLAY_ROLLBACK_TIMEOUT. Stop; do not rerun or change data/files.');
  process.exit(1);
},120000);
let checks = 0;
function check(condition: boolean, code: string): void { if (!condition) throw new Error(code); }
function pass(message: string): void { console.log(`PASS ${++checks}: ${message}`); }
function sameBinding(a: AccidentEvidenceTestBindingInspection,b: AccidentEvidenceTestBindingInspection): boolean {
  return a.rootPath === b.rootPath && a.databaseName === b.databaseName && a.namespaceId === b.namespaceId
    && a.bindingId === b.bindingId && a.manifestSha256 === b.manifestSha256
    && b.bindingVerified === true && b.evidenceStorageEnabled === false;
}
async function expectRollback(action: () => Promise<unknown>): Promise<void> {
  try { await action(); }
  catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure) {
      if (error.code === MARKER && error.httpStatus === 503) return;
      throw error;
    }
    throw new Error('UNEXPECTED_REPLAY_ROLLBACK_ERROR');
  }
  throw new Error('CONTROLLED_REPLAY_ROLLBACK_MISSING');
}
const COUNTS = `SELECT current_database() AS database_name,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS submissions`;
function checkCounts(rows: Array<Record<string,unknown>>,attachments: number,history: number,submissions: number): void {
  check(rows.length === 1 && rows[0]?.database_name === ACCIDENT_EVIDENCE_TEST_DATABASE
    && rows[0]?.attachments === attachments && rows[0]?.history === history && rows[0]?.submissions === submissions,'PHOTO_COUNTS_MISMATCH');
}
async function snapshot(): Promise<string> {
  const result = await db.query(`SELECT
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id)::text FROM public.incidents i),'[]')) AS incidents,
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id)::text FROM public.incident_assignments a),'[]')) AS assignments,
    md5(COALESCE((SELECT jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id)::text FROM public.accident_evidence_storage_namespace n),'[]')) AS namespace,
    (SELECT COUNT(*)::text FROM public.incident_accident_scenes) AS scenes,
    (SELECT COUNT(*)::text FROM public.incident_accident_history) AS scene_history,
    (SELECT COUNT(*)::text FROM public.incident_accident_submissions) AS scene_submissions`);
  check(result.rows.length === 1,'BASELINE_SNAPSHOT_UNAVAILABLE');
  return JSON.stringify(result.rows[0]);
}
async function insertFixture(database: AccidentPhotoSqlScope,id: string,reporter: string): Promise<void> {
  await database.query(`INSERT INTO public.incidents(id,incident_number,incident_type,status,title,description,
    occurred_at,reported_by_officer_id,location_text,created_at,updated_at,row_version)
    VALUES($1::uuid,$2,'ACCIDENT','UNDER_REVIEW',$3,$4,TIMESTAMP '2026-10-12 09:00:00',
      $5::uuid,$6,TIMESTAMP '2026-10-12 09:00:00',TIMESTAMP '2026-10-12 09:00:00',1)`,
    [id,`DEMO-RPL-${id}`,'SYNTHETIC journal replay rollback fixture',
      'Synthetic terminal metadata only; no image files exist.',reporter,'SYNTHETIC original report location']);
}
async function localSnapshot(database: AccidentPhotoSqlScope,id: string,reference: string): Promise<string> {
  const result = await database.query(`SELECT
    (SELECT to_jsonb(i) FROM public.incidents i WHERE id=$1::uuid) AS parent,
    (SELECT to_jsonb(j) FROM public.incident_accident_attachment_submissions j WHERE submission_id=$2::uuid) AS journal,
    (SELECT COUNT(*)::integer FROM public.incident_accident_attachments WHERE submission_id=$2::uuid) AS attachments,
    (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history WHERE incident_id=$1::uuid) AS history`,[id,reference]);
  check(result.rows.length === 1,'LOCAL_SNAPSHOT_UNAVAILABLE');
  return JSON.stringify(result.rows[0]);
}
function refused(result: AccidentPhotoJournalPreparation,status: 404 | 409,code: string): void {
  check(result.kind === 'REFUSED' && result.httpStatus === status && result.code === code,'REPLAY_REFUSAL_MISMATCH');
}
function replay(result: AccidentPhotoJournalPreparation,state: 'COMPLETED' | 'FAILED',status: number,payload: Record<string,unknown>): void {
  check(result.kind === 'REPLAY_CANDIDATE' && result.state === state && result.responseStatus === status
    && JSON.stringify(result.responsePayload) === JSON.stringify(payload),'ORIGINAL_REPLAY_RECEIPT_MISMATCH');
}
function countJournalReads(database: AccidentPhotoSqlScope): { scope: AccidentPhotoSqlScope; reads: () => number } {
  let reads = 0;
  return { scope: { query: async (sql,values) => {
    if (/FROM\s+public\.incident_accident_attachment_submissions\s+WHERE\s+submission_id/i.test(sql)) reads += 1;
    return database.query(sql,values);
  } },reads: () => reads };
}

async function main(): Promise<void> {
  let generated: Buffer | undefined, preserved: Buffer | undefined;
  console.log('TERMINAL PHOTO JOURNALS: opt-in; metadata candidates only; two controlled rollbacks; no files.');
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--run-journal-replay-rollback-check') {
      throw new AccidentEvidencePhotoLeaseFailure('EXPLICIT_REPLAY_ROLLBACK_FLAG_REQUIRED');
    }
    const before = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    checkCounts((await db.query(COUNTS)).rows,0,0,0);
    const baseline = await snapshot();
    const entries = (await readdir(before.rootPath)).sort();
    const officers = await db.query(`SELECT id::text AS id,police_id,role::text AS role FROM public.officers
      WHERE (police_id='PD1001' AND role='ADMIN') OR (police_id='PD2001' AND role='PATROL_OFFICER')`);
    const admin = officers.rows.find(row => row.police_id === 'PD1001' && row.role === 'ADMIN')?.id;
    const patrol = officers.rows.find(row => row.police_id === 'PD2001' && row.role === 'PATROL_OFFICER')?.id;
    if (officers.rows.length !== 2 || typeof admin !== 'string' || typeof patrol !== 'string' || admin === patrol) throw new Error('DEMO_OFFICERS_REQUIRED');
    generated = await sharp({ create: { width: 4,height: 4,channels: 3,background: { r: 25,g: 84,b: 111 } } }).png().toBuffer();
    const photo = await validateAccidentPhoto(generated);
    preserved = photo.bytes;
    check(photo.width === 4 && photo.height === 4 && photo.mimeType === 'image/png','SYNTHETIC_IMAGE_INVALID');
    pass('real bound root/empty photo tables verified; generated image validated in memory');
    const reference = randomUUID();
    await withAccidentEvidencePhotoSubmissionLease(db,reference,async lease => {
      const binding = await lease.inspectBinding();
      check(sameBinding(before,binding),'LEASE_BINDING_CHANGED');
      await expectRollback(() => lease.transaction(async database => {
        const incidentId = randomUUID();
        await insertFixture(database,incidentId,admin);
        // Parent-first setup, like the documented assignment protocol, not API.
        await database.query('SELECT id FROM public.incidents WHERE id=$1::uuid FOR UPDATE',[incidentId]);
        const assignment = await database.query(`INSERT INTO public.incident_assignments(incident_id,officer_id,assigned_by_officer_id,assignment_reason)
          VALUES($1::uuid,$2::uuid,$3::uuid,$4) RETURNING id::text AS id`,
          [incidentId,patrol,admin,'Synthetic replay assignment setup']);
        const assignmentId = assignment.rows[0]?.id;
        check(assignment.rows.length === 1 && typeof assignmentId === 'string','ASSIGNMENT_SETUP_FAILED');
        await database.query(`UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid`,[incidentId,admin]);
        const input: AccidentPhotoJournalInput = { incidentId,officerId: patrol,expectedVersion: 2,
          changeReason: 'Synthetic reviewed terminal journal',caption: 'Synthetic memory-only image' };
        const prepare = (candidate: unknown,sql: AccidentPhotoSqlScope = database) =>
          prepareAccidentPhotoJournalInSqlScope(sql,binding.namespaceId,lease.submissionId,candidate,photo);
        const pending = await prepare(input);
        if (pending.kind !== 'PENDING' || !pending.created) throw new Error('ASSIGNEE_PENDING_EXPECTED');
        checkCounts((await database.query(COUNTS)).rows,0,0,1);
        pass('active patrol assignee prepares original PENDING metadata at reviewed parent 2');
        const attachment = await database.query(`INSERT INTO public.incident_accident_attachments(
          id,submission_id,incident_id,namespace_id,created_by_officer_id,caption,mime_type,byte_length,sha256_hex,
          pixel_width,pixel_height,previous_incident_version,change_reason)
          SELECT attachment_id,submission_id,incident_id,namespace_id,officer_id,caption,mime_type,byte_length,sha256_hex,
            pixel_width,pixel_height,expected_incident_version,change_reason
          FROM public.incident_accident_attachment_submissions WHERE submission_id=$1::uuid
          RETURNING id::text AS id,incident_id::text AS incident_id,incident_version`,[reference]);
        const ready = attachment.rows[0];
        check(attachment.rows.length === 1 && ready?.id === pending.envelope.attachmentId
          && ready?.incident_id === incidentId && ready?.incident_version === 3,'SYNTHETIC_COMPLETION_MISMATCH');
        const receipt = { attachmentId: pending.envelope.attachmentId,incidentId,incidentVersion: 3 };
        const completed = await database.query(`UPDATE public.incident_accident_attachment_submissions
          SET state='COMPLETED',response_status=201,response_payload=$2::jsonb WHERE submission_id=$1::uuid`,[reference,JSON.stringify(receipt)]);
        check(completed.rowCount === 1,'COMPLETION_UPDATE_MISMATCH');
        checkCounts((await database.query(COUNTS)).rows,1,1,1);
        pass('synthetic attachment and canonical original 201 metadata receipt coexist; parent 2-to-3 and one history');
        const original = await localSnapshot(database,incidentId,reference);
        replay(await prepare(input),'COMPLETED',201,receipt);
        check((await localSnapshot(database,incidentId,reference)) === original,'REPLAY_CHANGED_TERMINAL_OR_PARENT');
        pass('authorized COMPLETED candidate returns exact original receipt despite newer parent, with no duplicate changes');
        for (const status of ['APPROVED','CLOSED']) {
          await database.query(`UPDATE public.incidents SET status=$2,row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$3::uuid WHERE id=$1::uuid`,[incidentId,status,admin]);
          const locked = await localSnapshot(database,incidentId,reference);
          replay(await prepare(input),'COMPLETED',201,receipt);
          check((await localSnapshot(database,incidentId,reference)) === locked,'REPLAY_REOPENED_OR_CHANGED_LOCKED_PARENT');
        }
        pass('APPROVED/CLOSED retain original candidate receipt without reopening or version/history changes');
        const beforeConflict = await localSnapshot(database,incidentId,reference);
        refused(await prepare({ ...input,caption: 'Changed original caption' }),409,'UPLOAD_REFERENCE_CONFLICT');
        refused(await prepare({ ...input,officerId: admin }),409,'UPLOAD_REFERENCE_CONFLICT');
        check((await localSnapshot(database,incidentId,reference)) === beforeConflict,'CONFLICT_CHANGED_COMPLETED_RECEIPT');
        pass('changed COMPLETED envelope or different authorized actor refused; original terminal metadata unchanged');
        await database.query('SELECT id FROM public.incidents WHERE id=$1::uuid FOR UPDATE',[incidentId]);
        const revoked = await database.query(`UPDATE public.incident_assignments
          SET revoked_at=GREATEST(clock_timestamp(),assigned_at),revoked_by_officer_id=$2::uuid,revocation_reason=$3
          WHERE id=$1::uuid`,[assignmentId,admin,'Synthetic replay revocation setup']);
        check(revoked.rowCount === 1,'REVOCATION_SETUP_FAILED');
        await database.query(`UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid`,[incidentId,admin]);
        const revokedSnapshot = await localSnapshot(database,incidentId,reference);
        const probe = countJournalReads(database);
        refused(await prepare(input,probe.scope),404,'INCIDENT_NOT_FOUND');
        check(probe.reads() === 0 && (await localSnapshot(database,incidentId,reference)) === revokedSnapshot,'REVOKED_ACTOR_READ_OR_CHANGED_RECEIPT');
        pass('revoked original assignee receives 404 before journal lookup, even for their original COMPLETED candidate');
        throw new AccidentEvidencePhotoLeaseFailure(MARKER);
      }));
      checkCounts((await db.query(COUNTS)).rows,0,0,0);
      check((await snapshot()) === baseline && sameBinding(before,await lease.inspectBinding()),'COMPLETED_ROLLBACK_NOT_RESTORED');
      pass('first controlled rollback removes only transactional fixtures/metadata and restores original database/binding');

      await expectRollback(() => lease.transaction(async database => {
        const incidentId = randomUUID();
        await insertFixture(database,incidentId,patrol);
        const input: AccidentPhotoJournalInput = { incidentId,officerId: patrol,expectedVersion: 1,
          changeReason: 'Synthetic reviewed failure journal',caption: null };
        const prepare = (candidate: unknown,sql: AccidentPhotoSqlScope = database) =>
          prepareAccidentPhotoJournalInSqlScope(sql,binding.namespaceId,lease.submissionId,candidate,photo);
        const pending = await prepare(input);
        if (pending.kind !== 'PENDING' || !pending.created) throw new Error('FAILURE_PENDING_EXPECTED');
        const failure = { code: 'SYNTHETIC_PHOTO_OPERATION_FAILED',message: 'Synthetic failure receipt only. No photo file exists.' };
        const failed = await database.query(`UPDATE public.incident_accident_attachment_submissions
          SET state='FAILED',response_status=503,failure_code=$2,response_payload=$3::jsonb WHERE submission_id=$1::uuid`,
          [reference,failure.code,JSON.stringify(failure)]);
        check(failed.rowCount === 1,'FAILURE_RECEIPT_UPDATE_FAILED');
        await database.query(`UPDATE public.incidents SET status='APPROVED',row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid`,[incidentId,admin]);
        const original = await localSnapshot(database,incidentId,reference);
        replay(await prepare(input),'FAILED',503,failure);
        check((await localSnapshot(database,incidentId,reference)) === original,'FAILED_REPLAY_CHANGED_METADATA_OR_PARENT');
        checkCounts((await database.query(COUNTS)).rows,0,0,1);
        pass('authorized FAILED candidate retains canonical original 503 receipt despite locked/newer parent; no attachment/history');
        refused(await prepare({ ...input,caption: 'Changed failed request' }),409,'UPLOAD_REFERENCE_CONFLICT');
        check((await localSnapshot(database,incidentId,reference)) === original,'FAILED_CONFLICT_CHANGED_RECEIPT');
        pass('changed FAILED envelope refused without replacing or rebasing its terminal receipt');
        const probe = countJournalReads(database);
        refused(await prepare({ ...input,officerId: randomUUID() },probe.scope),404,'INCIDENT_NOT_FOUND');
        check(probe.reads() === 0 && (await localSnapshot(database,incidentId,reference)) === original,'MISSING_ACTOR_READ_FAILED_RECEIPT');
        pass('missing claimed officer denied before FAILED journal lookup; terminal state unchanged');
        throw new AccidentEvidencePhotoLeaseFailure(MARKER);
      }));
      check(sameBinding(before,await lease.inspectBinding()),'FINAL_LEASE_BINDING_CHANGED');
    });
    checkCounts((await db.query(COUNTS)).rows,0,0,0);
    check((await snapshot()) === baseline,'FINAL_DATABASE_BASELINE_CHANGED');
    const after = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    const afterEntries = (await readdir(after.rootPath)).sort();
    check(sameBinding(before,after) && JSON.stringify(entries) === JSON.stringify(afterEntries),'FINAL_BINDING_OR_ROOT_CHANGED');
    pass('both controlled rollbacks restore original snapshots, scene counts, empty photo tables and binding/root entries');
    check(checks === 12,'REPLAY_TEST_COUNT_MISMATCH');
    console.log('ALL 12 PHOTO_JOURNAL_TERMINAL_REPLAY_ROLLBACK_CHECKS_PASSED');
    console.log('ACTUAL_HTTP_REPLAY_PRIVATE_FILE_VERIFICATION_DURABLE_COMMIT_RACES_AND_CRASH_RECOVERY=NOT_TESTED');
    console.log('NO PHOTO FILES, INITIALIZATION, PERMISSION CHANGES OR COMMITTED APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof EvidenceStorageConfigurationFailure) {
      console.error(`FAIL: ${error.code}`); console.error(error.message);
    } else {
      console.error('FAIL: Terminal replay rollback test stopped. Leave data/files unchanged; do not paste raw errors or private settings.');
    }
  } finally {
    generated?.fill(0); preserved?.fill(0);
    try { await db.end(); }
    catch { process.exitCode = 1; console.error('FAIL: Standalone database pool did not close cleanly.'); }
    clearTimeout(watchdog);
  }
}
void main().catch(() => {
  clearTimeout(watchdog); process.exitCode = 1;
  console.error('FAIL: Unexpected standalone terminal replay failure. Stop pending review.');
});
