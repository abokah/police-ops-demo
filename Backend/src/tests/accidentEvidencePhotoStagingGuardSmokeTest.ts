// NEW: Backend/src/tests/accidentEvidencePhotoStagingGuardSmokeTest.ts
// Standalone SELECT/refusal smoke test. Never import into app.ts/routes.
// COMPILE ONLY first. Later explicit command from Backend:
// node -r ts-node/register src/tests/accidentEvidencePhotoStagingGuardSmokeTest.ts --run-staging-guard-check
// Requires test-only 015/016, verified binding-only root and EMPTY photo tables.
// Uses real session lease/SQL transactions. Invalid inputs fail before reservation;
// the valid-input case uses a positively verified absent incident and returns 404.
// No INSERT/UPDATE/DELETE, files, permissions, schema or initialization requested.
// The generated 4x4 PNG stays in memory. No successful staging/file I/O or durable
// reservation is established by this test. No HTTP/auth/crash recovery claim.
// Do not edit incidents/root concurrently. Prints no UUIDs/paths/hashes/raw errors.
// If failure/timeout: do not rerun or clear anything; inspect baseline first.

import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE, EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import { withAccidentEvidencePhotoSubmissionLease } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { validateAccidentPhoto } from '../services/accidentPhotoValidationService';
import { stageAccidentPhotoForSubmission } from '../services/accidentEvidencePhotoFileStoreService';

const watchdog = setTimeout(() => {
  console.error('FAIL: PHOTO_STAGING_GUARD_TEST_TIMEOUT. Stop without rerun or cleanup; no successful staging was requested.');
  process.exit(1);
},120000);
function check(ok: boolean,code: string): void { if (!ok) throw new Error(code); }
async function snapshot(): Promise<string> {
  const result = await db.query(`SELECT current_database() AS database_name,
    (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
    (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
    (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
    (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
    (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
    (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
    (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
    (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history`);
  const row = result.rows[0];
  check(result.rows.length === 1 && row?.database_name === ACCIDENT_EVIDENCE_TEST_DATABASE
    && row?.attachments === 0 && row?.history === 0 && row?.journals === 0,'EMPTY_TEST_BASELINE_REQUIRED');
  return JSON.stringify(row);
}
async function refuse(action: () => Promise<unknown>,code: string): Promise<void> {
  try { await action(); }
  catch (error) {
    if (error instanceof EvidenceStorageConfigurationFailure && error.code === code) return;
    throw error;
  }
  throw new Error('EXPECTED_STAGING_REFUSAL_MISSING');
}
async function main(): Promise<void> {
  check(process.argv.length === 3 && process.argv[2] === '--run-staging-guard-check','EXPLICIT_STAGING_GUARD_FLAG_REQUIRED');
  console.log('STAGING REFUSALS: opt-in; invalid inputs and verified absent incident only; image memory only.');
  const initial = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  const entries = JSON.stringify((await readdir(initial.rootPath)).sort());
  const baseline = await snapshot();
  const adminRows = await db.query(`SELECT id::text AS id FROM public.officers
    WHERE police_id=$1 AND role::text=$2`,['PD1001','ADMIN']);
  const officerId = adminRows.rows[0]?.id;
  check(adminRows.rows.length === 1 && typeof officerId === 'string','TEST_ADMIN_REQUIRED');
  const incidentId = randomUUID();
  const absent = await db.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[incidentId]);
  check(absent.rows.length === 0,'ABSENT_SYNTHETIC_ID_REQUIRED');
  const png = await sharp({ create: { width: 4,height: 4,channels: 3,background: { r: 19,g: 90,b: 42 } } }).png().toBuffer();
  const photo = await validateAccidentPhoto(png);
  const input = { incidentId,officerId,expectedVersion: 1,changeReason: 'SYNTHETIC staging refusal review',caption: null };
  console.log(`Database=${initial.databaseName}`);
  console.log('PASS 1: real binding-only/empty-table baseline verified; generated PNG validated in memory');
  try {
    await withAccidentEvidencePhotoSubmissionLease(db,randomUUID(),async lease => {
      await refuse(() => stageAccidentPhotoForSubmission(lease,{ ...input,path: '../caller-selected.png' },photo),
        'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
      console.log('PASS 2: extra caller-controlled path refused before reservation or file creation');
      await refuse(() => stageAccidentPhotoForSubmission(lease,{ ...input,incidentId: '00000000-0000-0000-0000-000000000000' },photo),
        'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
      console.log('PASS 3: nil incident identity refused before reservation or file creation');
      await refuse(() => stageAccidentPhotoForSubmission(lease,{ ...input,expectedVersion: 0 },photo),
        'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
      console.log('PASS 4: invalid reviewed version refused without automatic correction');
      await refuse(() => stageAccidentPhotoForSubmission(lease,{ ...input,caption: '' },photo),
        'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
      console.log('PASS 5: empty caption refused rather than silently changing the request');
      const mutated = Buffer.from(photo.bytes);
      try {
        mutated[0] = mutated[0] ^ 0xff;
        await refuse(() => stageAccidentPhotoForSubmission(lease,input,{ ...photo,bytes: mutated }),
          'EVIDENCE_PHOTO_JOURNAL_PHOTO_INTEGRITY');
      } finally { mutated.fill(0); }
      console.log('PASS 6: mutated preserved bytes refused before reservation or file creation');
      const missing = await stageAccidentPhotoForSubmission(lease,input,photo);
      check(missing.kind === 'NOT_STAGED' && missing.preparation.kind === 'REFUSED'
        && missing.preparation.httpStatus === 404 && missing.preparation.code === 'INCIDENT_NOT_FOUND',
        'ABSENT_INCIDENT_STAGING_MUST_BE_REFUSED');
      console.log('PASS 7: verified absent incident returns NOT_STAGED/404; no durable journal or staging file');
    });
    const final = await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
    check(initial.rootPath === final.rootPath && initial.databaseName === final.databaseName
      && initial.namespaceId === final.namespaceId && initial.bindingId === final.bindingId
      && initial.manifestSha256 === final.manifestSha256 && final.bindingVerified === true
      && final.evidenceStorageEnabled === false && entries === JSON.stringify((await readdir(final.rootPath)).sort())
      && baseline === await snapshot(),'BASELINE_MUST_REMAIN_UNCHANGED');
    console.log('PASS 8: original incident/assignment/namespace snapshots, scene counts, binding/root and empty photo tables unchanged');
    console.log('ALL 8 NO_WRITE_PHOTO_STAGING_GUARD_CHECKS_PASSED');
    console.log('DURABLE_PENDING_STAGING_PUBLICATION_FINALIZATION_RACES_AND_CRASH_RECOVERY=NOT_TESTED');
    console.log('NO FILES, RESERVATIONS, INITIALIZATION, PERMISSION REPAIRS OR APPLICATION DATABASE WRITES REQUESTED.');
    console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
  } finally { photo.bytes.fill(0); png.fill(0); }
}
void main().catch(error => {
  process.exitCode = 1;
  if (error instanceof EvidenceStorageConfigurationFailure) console.error(`FAIL: ${error.code}\n${error.message}`);
  else console.error('FAIL: PHOTO_STAGING_GUARD_TEST_STOPPED. No raw error is printed; stop without rerun/cleanup and verify baseline.');
}).finally(async () => {
  try { await db.end(); }
  catch { process.exitCode = 1; console.error('FAIL: standalone pool did not close cleanly.'); }
  clearTimeout(watchdog);
});
