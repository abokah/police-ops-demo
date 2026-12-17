// NEW: Backend/src/tests/accidentPhotoUploadJournalRollbackSmokeTest.ts
// COMPILE FIRST. Later runtime needs approval for temporary synthetic DB writes.
// Integrates text request contract, trusted actor mapping, current access gate,
// exclusive submission lease and low-level journal preparation. NO HTTP server.
// New incidents/assignment and ONE new PENDING journal ALL deliberately rolled
// back. Existing retained COMPLETED photo/parent/receipt remain untouched.
// Do NOT call committing prepareAccidentPhotoJournal wrapper, staging, publication
// or completion. Generated PNG stays in memory. No photo content reads/writes,
// deletion, initialization or permission repairs. Binding reads/file STAT only.
// Requires the current one-completed-photo baseline, not old empty-table tests.
// Stop other test DB writers/mobile sync. SQL actor IDs here are server-test
// claims, NOT HTTP login proof. No durable reservation/replay/recovery claim.
// Explicit flag: --run-upload-journal-integration-rollback-check.

import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { lstat, readdir } from 'node:fs/promises';
import type { BigIntStats } from 'node:fs';
import sharp from 'sharp';
import { z } from 'zod';
import { db } from '../config/db';
import { inspectAccidentEvidenceTestBindingForPhotoFiles,
  AccidentEvidenceTestBindingInspection } from '../services/accidentEvidenceStorageBindingService';
import { AccidentEvidencePhotoLeaseFailure, withAccidentEvidencePhotoSubmissionLease,
  AccidentPhotoSqlScope } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { prepareAccidentPhotoJournalInSqlScope, AccidentPhotoJournalPreparation } from '../services/accidentEvidencePhotoJournalService';
import { validateAccidentPhoto } from '../services/accidentPhotoValidationService';
import { parseAccidentPhotoUploadRequest, buildAccidentPhotoUploadJournalInput } from '../services/accidentPhotoUploadRequestService';
import { requireAccidentPhotoUploadReceptionInSqlScope as requireAccess,
  AccidentPhotoUploadAccessRefused } from '../services/accidentPhotoUploadAccessService';

const DATABASE='police_app_rebuild_012_test';
const MARKER='SYNTHETIC_UPLOAD_JOURNAL_INTEGRATION_ROLLBACK';
const tables=['incidents','incident_assignments','officers','accident_evidence_storage_namespace',
 'incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions',
 'incident_accident_scenes','incident_accident_history','incident_accident_submissions'] as const;
const digest=z.object({total:z.number().int().nonnegative(),digest:z.string().regex(/^[0-9a-f]{32}$/)}).strict();
async function snapshot():Promise<string>{
 const parts:unknown[]=[];
 for(const table of tables){
  const r=await db.query(`SELECT COUNT(*)::integer AS total,
   md5(COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text) AS digest FROM public.${table} t`);
  assert.equal(r.rows.length,1);parts.push([table,digest.parse(r.rows[0])]);
 }return JSON.stringify(parts); // Private internal comparisons only.
}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection){
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId
  && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && b.bindingVerified && !b.evidenceStorageEnabled;
}
function sameFile(a:BigIntStats,b:BigIntStats){
 return a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.nlink===b.nlink
  && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}
function refusal(value:AccidentPhotoJournalPreparation,status:404|409,code:string){
 assert.ok(value.kind==='REFUSED');assert.equal(value.httpStatus,status);assert.equal(value.code,code);
}
async function counts(d:AccidentPhotoSqlScope,pending:number){
 const r=await d.query(`SELECT
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED') AS completed,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='PENDING') AS pending`);
 assert.equal(r.rows.length,1);const x=r.rows[0];
 assert.equal(x.attachments,1);assert.equal(x.history,1);assert.equal(x.completed,1);
 assert.equal(x.journals,1+pending);assert.equal(x.pending,pending);
}
class DeliberateRollback extends AccidentEvidencePhotoLeaseFailure{
 constructor(){super(MARKER);}
}
async function main():Promise<void>{
 assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-upload-journal-integration-rollback-check');
 let generated:Buffer|undefined,preserved:Buffer|undefined;
 let passed=0;const pass=(label:string)=>{passed+=1;console.log(`PASS ${passed}: ${label}`);};
 try{
  const dbName=await db.query('SELECT current_database() AS name');assert.equal(dbName.rows[0]?.name,DATABASE);
  const binding=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  assert.equal(binding.databaseName,DATABASE);assert.ok(binding.bindingVerified && !binding.evidenceStorageEnabled);
  const retained=await db.query(`SELECT a.id::text AS attachment_id,i.row_version AS version,s.state,s.response_status
   FROM public.incident_accident_attachments a JOIN public.incident_accident_attachment_submissions s
    ON s.submission_id=a.submission_id AND s.attachment_id=a.id
   JOIN public.incidents i ON i.id=a.incident_id WHERE i.title=$1 AND i.incident_type='ACCIDENT'`,
   ['SYNTHETIC durable photo staging test']);
  assert.equal(retained.rows.length,1);
  const old=z.object({attachment_id:z.string().uuid(),version:z.literal(2),state:z.literal('COMPLETED'),response_status:z.literal(201)}).strict().parse(retained.rows[0]);
  const before=await snapshot();
  const filename=path.win32.join(binding.rootPath,`photo-${old.attachment_id}.png`);
  const imageBefore=await lstat(filename,{bigint:true}),entries=(await readdir(binding.rootPath)).sort();
  assert.ok(imageBefore.isFile() && !imageBefore.isSymbolicLink());assert.equal(imageBefore.nlink,BigInt(1));assert.equal(entries.length,2);
  const actorRows=await db.query('SELECT id::text AS id,police_id,role::text AS role FROM public.officers WHERE police_id IN ($1,$2)',['PD1001','PD2001']);
  const actors=z.array(z.object({id:z.string().uuid(),police_id:z.string(),role:z.string()}).strict()).parse(actorRows.rows);
  assert.equal(actors.length,2);
  const admin=actors.find(v=>v.police_id==='PD1001' && v.role==='ADMIN');
  const patrol=actors.find(v=>v.police_id==='PD2001' && v.role==='PATROL_OFFICER');assert.ok(admin && patrol);
  const adminId:string=admin.id,patrolId:string=patrol.id;
  console.log('UPLOAD JOURNAL INTEGRATION: temporary fixtures/PENDING journal; ROLLBACK only; generated PNG in memory.');
  console.log(`Database=${DATABASE}`);
  pass('existing completed photo baseline, private binding and published file identity verified');
  generated=await sharp({create:{width:4,height:4,channels:3,background:{r:21,g:72,b:119}}}).png().toBuffer();
  const photo=await validateAccidentPhoto(generated);preserved=photo.bytes;
  assert.equal(photo.width,4);assert.equal(photo.height,4);assert.equal(photo.mimeType,'image/png');
  const reference=randomUUID();
  const textFields=(version:string,caption='  Synthetic journal integration image  ')=>(
   {submissionId:reference,expectedVersion:version,changeReason:'  Synthetic reviewed upload journal integration  ',caption});
  const reviewed=parseAccidentPhotoUploadRequest(textFields('2'));
  assert.ok(Object.isFrozen(reviewed));assert.equal(reviewed.expectedVersion,2);
  pass('generated PNG fully validated; original text fields normalized without client actor metadata');
  let rolledBack=false;
  await withAccidentEvidencePhotoSubmissionLease(db,reference,async lease=>{
   assert.ok(sameBinding(binding,await lease.inspectBinding()));
   try{
    await lease.transaction(async d=>{
     // The lease itself sets bounded lock/statement timeouts. Scoped SQL
     // deliberately disallows SET; do not override settings or weaken its guard.
     await counts(d,0);
     const incidentId=randomUUID(),generalId=randomUUID(),lockedId=randomUUID(),assignmentId=randomUUID();
     const fixtures:Array<readonly[string,string,string]>=[
      [incidentId,'ACCIDENT','UNDER_REVIEW'],[generalId,'GENERAL','UNDER_REVIEW'],[lockedId,'ACCIDENT','APPROVED']];
     for(const[id,type,status]of fixtures){
      await d.query(`INSERT INTO public.incidents
       (id,incident_number,incident_type,status,title,description,occurred_at,reported_by_officer_id,location_text,created_at,updated_at,row_version)
       VALUES($1::uuid,$2,$3,$4,$5,$6,TIMESTAMP '2026-09-01 09:00:00',$7::uuid,$8,NOW(),NOW(),1)`,
       [id,`DEMO-UPLOAD-JOURNAL-${id}`,type,status,'SYNTHETIC upload journal integration rollback fixture',
        'Generated image only; all SQL changes rolled back',adminId,'SYNTHETIC LOCATION']);
     }
     let lookups=0;
     const counted:AccidentPhotoSqlScope={async query(sql,values){
      if(/FROM\s+public\.incident_accident_attachment_submissions\s+WHERE\s+submission_id/i.test(sql))lookups+=1;
      return await d.query(sql,values);
     }};
     const inputFor=(id:string,actor:string,version:string,caption?:string)=>
      buildAccidentPhotoUploadJournalInput(id,actor,parseAccidentPhotoUploadRequest(textFields(version,caption)));
     const prepare=(input:unknown)=>prepareAccidentPhotoJournalInSqlScope(counted,binding.namespaceId,lease.submissionId,input,photo);
     pass('new fixtures are isolated inside exclusive lease transaction; retained parent untouched');
     await requireAccess(d,{incidentId,officerId:adminId});
     const beforeDenied=lookups;
     await assert.rejects(()=>requireAccess(d,{incidentId,officerId:patrolId}),AccidentPhotoUploadAccessRefused);
     refusal(await prepare(inputFor(incidentId,patrolId,'1')),404,'INCIDENT_NOT_FOUND');
     assert.equal(lookups,beforeDenied);await counts(d,0);
     pass('early gate and journal current-access denial precede original-reference lookup');
     await requireAccess(d,{incidentId:generalId,officerId:adminId});
     refusal(await prepare(inputFor(generalId,adminId,'1')),409,'ACCIDENT_REQUIRED');await counts(d,0);
     pass('authorized GENERAL reception still cannot reserve an accident photo');
     refusal(await prepare(inputFor(lockedId,adminId,'1')),409,'INCIDENT_LOCKED');
     await d.query("UPDATE public.incidents SET status='CLOSED',row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid",[lockedId,adminId]);
     refusal(await prepare(inputFor(lockedId,adminId,'2')),409,'INCIDENT_LOCKED');await counts(d,0);
     pass('APPROVED and CLOSED refuse new admin reservation without reopening');
     refusal(await prepare(inputFor(incidentId,adminId,'2')),409,'INCIDENT_VERSION_CONFLICT');await counts(d,0);
     pass('unreviewed version mismatch refuses reservation without rebasing');
     await d.query(`INSERT INTO public.incident_assignments(id,incident_id,officer_id,assigned_by_officer_id,assignment_reason)
      VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5)`,[assignmentId,incidentId,patrolId,adminId,'Synthetic journal integration assignment']);
     await d.query('UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,adminId]);
     await requireAccess(d,{incidentId,officerId:patrolId});
     const original=buildAccidentPhotoUploadJournalInput(incidentId,patrolId,reviewed);
     const parentBefore=await d.query('SELECT to_jsonb(i) AS value FROM public.incidents i WHERE id=$1::uuid',[incidentId]);
     const first=await prepare(original);assert.ok(first.kind==='PENDING' && first.created);
     assert.equal(first.envelope.submissionId,reference);assert.equal(first.envelope.officerId,patrolId);
     assert.equal(first.envelope.incidentId,incidentId);assert.equal(first.envelope.namespaceId,binding.namespaceId);
     assert.equal(first.envelope.expectedVersion,2);assert.equal(first.envelope.sha256Hex,photo.sha256Hex);
     assert.equal(first.envelope.byteLength,photo.byteLength);assert.equal(first.envelope.mimeType,photo.mimeType);
     assert.equal(first.envelope.width,4);assert.equal(first.envelope.height,4);
     assert.equal(first.envelope.caption,reviewed.caption);assert.equal(first.envelope.changeReason,reviewed.changeReason);
     const parentAfter=await d.query('SELECT to_jsonb(i) AS value FROM public.incidents i WHERE id=$1::uuid',[incidentId]);
     assert.deepEqual(parentAfter.rows,parentBefore.rows);await counts(d,1);
     pass('request-to-journal mapping creates one temporary PENDING envelope without parent/attachment/history changes');
     const repeat=await prepare(original);assert.ok(repeat.kind==='PENDING' && !repeat.created);
     assert.deepEqual(repeat.envelope,first.envelope);await counts(d,1);
     pass('identical original request reuses temporary reservation with no duplicate journal');
     refusal(await prepare(inputFor(incidentId,patrolId,'2','Different caption')),409,'UPLOAD_REFERENCE_CONFLICT');
     refusal(await prepare(inputFor(incidentId,adminId,'2')),409,'UPLOAD_REFERENCE_CONFLICT');
     const unchanged=await prepare(original);assert.ok(unchanged.kind==='PENDING' && !unchanged.created);
     assert.deepEqual(unchanged.envelope,first.envelope);await counts(d,1);
     pass('changed caption or different authorized actor cannot alter the original reference envelope');
     await d.query(`UPDATE public.incident_assignments SET revoked_at=GREATEST(clock_timestamp(),assigned_at),
      revoked_by_officer_id=$2::uuid,revocation_reason=$3 WHERE id=$1::uuid`,[assignmentId,adminId,'Synthetic journal integration revocation']);
     await d.query('UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,adminId]);
     const deniedLookups=lookups;
     await assert.rejects(()=>requireAccess(d,{incidentId,officerId:patrolId}),AccidentPhotoUploadAccessRefused);
     refusal(await prepare(original),404,'INCIDENT_NOT_FOUND');assert.equal(lookups,deniedLookups);await counts(d,1);
     pass('revoked original uploader cannot discover pending reference before current access passes');
     throw new DeliberateRollback();
    });
   }catch(error:unknown){
    if(error instanceof AccidentEvidencePhotoLeaseFailure && error.code===MARKER)rolledBack=true;
    else throw error;
   }
   assert.ok(rolledBack);assert.ok(sameBinding(binding,await lease.inspectBinding()));
  });
  assert.ok(rolledBack);assert.equal(await snapshot(),before);
  const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  assert.ok(sameBinding(binding,final));assert.ok(sameFile(imageBefore,await lstat(filename,{bigint:true})));
  assert.deepEqual((await readdir(final.rootPath)).sort(),entries);
  pass('controlled rollback restored database snapshots, retained completed receipt, binding and published file identity');
  assert.equal(passed,12);
  console.log('ALL 12 UPLOAD_JOURNAL_INTEGRATION_ROLLBACK_CHECKS_PASSED');
  console.log('TemporaryPendingJournalAndFixturesRolledBack=true');
  console.log('RetainedCompletedPhotoBaselineUnchanged=true');
  console.log('HTTPMultipartToJournalDurableReservationVerifiedTerminalReplayRacesCrashRecovery=NOT_TESTED');
  console.log('NO PHOTO CONTENT READS, FILE WRITES, COMPLETION, RECEIPT RESET OR COMMITTED APPLICATION WRITES REQUESTED. UPLOADS REMAIN DISABLED.');
 }finally{generated?.fill(0);preserved?.fill(0);}
}
void main().catch((error:unknown)=>{
 process.exitCode=1;
 if(error instanceof AccidentEvidencePhotoLeaseFailure && /^EVIDENCE_[A-Z_]{1,120}$/.test(error.code)){
  console.error(`FailureCode=${error.code}`);
  if(error.sqlState)console.error(`SqlState=${error.sqlState}`);
  console.error(`OutcomeMayBeUnknown=${error.outcomeMayBeUnknown}`);
 }
 console.error('FAIL: upload journal integration rollback stopped. No private diagnostics printed. Do not rerun or alter retained evidence.');
})
 .finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone test pool did not close.');}});
