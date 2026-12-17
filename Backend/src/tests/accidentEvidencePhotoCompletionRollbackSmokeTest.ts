// NEW: Backend/src/tests/accidentEvidencePhotoCompletionRollbackSmokeTest.ts
// COMPILE ONLY FIRST. Later explicit opt-in from Backend:
// node -r ts-node/register src/tests/accidentEvidencePhotoCompletionRollbackSmokeTest.ts --run-completion-rollback-check
// Reads retained published synthetic PNG only. Separate controlled SQL rollbacks
// restore temporarily modified synthetic parent and temporary completion metadata.
// No file writes/publication/deletion, permission repair, durable completion,
// initialization, automatic retry or cleanup. Original PENDING/file remain.
// NOT deferred-at-COMMIT, HTTP auth/replay, races, crash/network/power-loss tests.
// Never import into app.ts/routes. Stop other edits/tests. On failure leave all
// retained names/data/permissions unchanged. No raw errors/IDs/paths/hashes printed.

import path from 'node:path';
import {z} from 'zod';
import {randomUUID,createHash} from 'node:crypto';
import type {BigIntStats} from 'node:fs';
import {open,lstat,readdir} from 'node:fs/promises';
import {db} from '../config/db';
import {ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {AccidentEvidencePhotoLeaseFailure,withAccidentEvidencePhotoSubmissionLease} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {inspectAccidentEvidencePhotoFilePrivacy} from '../services/accidentEvidencePhotoFilePrivacyService';
import {ACCIDENT_PHOTO_MAX_BYTES,ValidatedAccidentPhoto,validateAccidentPhoto} from '../services/accidentPhotoValidationService';
import {completePublishedAccidentPhotoInSqlScope,AccidentEvidencePhotoCompletionResult} from '../services/accidentEvidencePhotoCompletionService';
const TITLE='SYNTHETIC durable photo staging test',MARKER='SYNTHETIC_COMPLETION_CONTROLLED_ROLLBACK';
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const schema=z.object({submissionId:uuid,incidentId:uuid,officerId:uuid,attachmentId:uuid,namespaceId:uuid,
 expectedVersion:z.literal(1),parentVersion:z.literal(1),state:z.literal('PENDING'),officerRole:z.literal('ADMIN'),
 incidentStatus:z.literal('UNDER_REVIEW'),incidentType:z.literal('ACCIDENT'),changeReason:z.literal('SYNTHETIC durable staging review'),
 caption:z.literal('Generated 4x4 PNG for private staging checks only'),mimeType:z.literal('image/png'),
 byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),
 width:z.literal(4),height:z.literal(4),responseStatus:z.null(),responsePayload:z.null(),failureCode:z.null()}).strict();
const SELECT_PENDING=`SELECT s.submission_id::text AS "submissionId",s.incident_id::text AS "incidentId",s.officer_id::text AS "officerId",
 s.attachment_id::text AS "attachmentId",s.namespace_id::text AS "namespaceId",s.expected_incident_version AS "expectedVersion",
 i.row_version AS "parentVersion",s.state,o.role::text AS "officerRole",i.status::text AS "incidentStatus",i.incident_type::text AS "incidentType",
 s.change_reason AS "changeReason",s.caption,s.mime_type AS "mimeType",s.byte_length AS "byteLength",s.sha256_hex AS "sha256Hex",
 s.pixel_width AS width,s.pixel_height AS height,s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode"
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND o.police_id=$2 AND i.reported_by_officer_id=o.id`;
let passed=0;
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function pass(message:string):void{passed++;console.log(`PASS ${passed}: ${message}`);}
function pending(rows:Array<Record<string,unknown>>):z.infer<typeof schema>{
 const r=schema.safeParse(rows[0]);if(rows.length!==1 || !r.success)throw new Error('ORIGINAL_RETAINED_PENDING_REQUIRED');return r.data;
}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId && a.bindingId===b.bindingId
 && a.manifestSha256===b.manifestSha256 && b.bindingVerified && !b.evidenceStorageEnabled;
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(e){if((e as NodeJS.ErrnoException)?.code==='ENOENT')return;throw e;}throw new Error('STAGING_MUST_REMAIN_ABSENT');
}
async function expectGuard(action:()=>Promise<unknown>,code:string):Promise<void>{
 try{await action();}catch(e){if(e instanceof EvidenceStorageConfigurationFailure && e.code===code)return;throw e;}throw new Error('EXPECTED_COMPLETION_REFUSAL_MISSING');
}
async function rollback(action:()=>Promise<unknown>):Promise<void>{await expectGuard(action,MARKER);}
function refused(r:AccidentEvidencePhotoCompletionResult,status:404|409,code:string):void{
 check(r.kind==='NOT_COMPLETED' && r.preparation.kind==='REFUSED' && r.preparation.httpStatus===status && r.preparation.code===code,'COMPLETION_REFUSAL_MISMATCH');
}
async function snapshot():Promise<string>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='PENDING') AS pending,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state<>'PENDING') AS terminal,
 (SELECT COUNT(*)::integer FROM public.incidents WHERE title=$1) AS fixtures,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submission_id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_submissions s) AS original_journal,
 (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
 (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`,[TITLE]);
 const row=r.rows[0];check(r.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row?.attachments===0 && row?.history===0
 && row?.journals===1 && row?.pending===1 && row?.terminal===0 && row?.fixtures===1,'ORIGINAL_PENDING_COUNTS_REQUIRED');return JSON.stringify(row);
}
const watchdog=setTimeout(()=>{console.error('FAIL: COMPLETION_ROLLBACK_TIMEOUT. Leave all retained names/data unchanged; no cleanup/retry.');process.exit(1);},180000);
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--run-completion-rollback-check')throw new Error('EXPLICIT_COMPLETION_ROLLBACK_FLAG_REQUIRED');
 console.log('PHOTO COMPLETION: controlled SQL rollbacks; retained private image read only; no durable completion.');
 const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db),baseline=await snapshot();
 const p=pending((await db.query(SELECT_PENDING,[TITLE,'PD1001'])).rows);
 check(p.namespaceId===initial.namespaceId,'ORIGINAL_NAMESPACE_MISMATCH');
 const staging=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.pending.png`),published=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.png`);
 const entries=(await readdir(initial.rootPath)).sort();check(entries.length===2 && entries.includes(path.win32.basename(published)),'PUBLISHED_ONLY_ROOT_REQUIRED');await absent(staging);
 console.log(`Database=${initial.databaseName}`);pass('original PENDING, reviewed parent 1, test-admin role and published-only private layout verified');
 let photo:ValidatedAccidentPhoto|undefined;
 try{
  await withAccidentEvidencePhotoSubmissionLease(db,p.submissionId,async lease=>{
   const binding=await lease.inspectBinding();
   const verified=await lease.readOnly(async database=>{
    const privacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:p.attachmentId,mimeType:p.mimeType,phase:'PUBLISHED'});
    check(privacy.photoFileAclVerified && privacy.byteLength===p.byteLength,'INITIAL_PHOTO_PRIVACY_INVALID');
    const file=await open(privacy.filePath,'r'),bytes=Buffer.alloc(p.byteLength+1);
    try{
     const before=await file.stat({bigint:true});check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1)
      && before.dev===privacy.device && before.ino===privacy.inode && before.size===BigInt(p.byteLength),'INITIAL_FILE_IDENTITY_INVALID');
     let used=0;while(used<bytes.length){const q=await file.read(bytes,used,bytes.length-used,null);if(q.bytesRead===0)break;used+=q.bytesRead;}
     const after=await file.stat({bigint:true}),named=await lstat(privacy.filePath,{bigint:true});
     check(stable(before,after) && stable(after,named) && used===p.byteLength && createHash('sha256').update(bytes.subarray(0,used)).digest('hex')===p.sha256Hex,'INITIAL_BYTES_INVALID');
     const decoded=await validateAccidentPhoto(bytes.subarray(0,used));
     if(decoded.mimeType!==p.mimeType || decoded.width!==4 || decoded.height!==4 || decoded.sha256Hex!==p.sha256Hex || decoded.byteLength!==p.byteLength){decoded.bytes.fill(0);throw new Error('INITIAL_DECODE_INVALID');}
     return{photo:decoded,stat:after};
    }finally{bytes.fill(0);await file.close();}
   });
   photo=verified.photo;const originalPhoto=verified.photo;
   const input={incidentId:p.incidentId,officerId:p.officerId,expectedVersion:p.expectedVersion,changeReason:p.changeReason,caption:p.caption};
   pass('actual child ACL, one-link opened identity, hash and full 4x4 PNG decode verified');
   await expectGuard(()=>lease.transaction(d=>completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,{...input,path:'../forbidden'},originalPhoto)),'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
   check(baseline===await snapshot(),'PATH_REFUSAL_CHANGED_BASELINE');pass('extra caller path refused before completion; original state unchanged');
   refused(await lease.transaction(d=>completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,{...input,caption:'Different synthetic caption'},originalPhoto)),409,'UPLOAD_REFERENCE_CONFLICT');
   check(baseline===await snapshot(),'CAPTION_REFUSAL_CHANGED_BASELINE');pass('changed caption refused without replacing original envelope/receipt');
   refused(await lease.transaction(d=>completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,{...input,officerId:randomUUID()},originalPhoto)),404,'INCIDENT_NOT_FOUND');
   check(baseline===await snapshot(),'ACTOR_REFUSAL_CHANGED_BASELINE');pass('missing claimed officer denied before original journal disclosure');
   for(const status of ['APPROVED','CLOSED']){
    await rollback(()=>lease.transaction(async d=>{
     const r=await d.query('UPDATE public.incidents SET status=$2,row_version=row_version+1 WHERE id=$1::uuid',[p.incidentId,status]);check(r.rowCount===1,'SYNTHETIC_LOCK_UPDATE_INVALID');
     refused(await completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,input,originalPhoto),409,'INCIDENT_LOCKED');throw new AccidentEvidencePhotoLeaseFailure(MARKER);
    }));check(baseline===await snapshot(),'LOCK_ROLLBACK_CHANGED_BASELINE');
   }
   pass('temporary APPROVED/CLOSED reject admin completion; both changes deliberately rolled back');
   await rollback(()=>lease.transaction(async d=>{
    const r=await d.query('UPDATE public.incidents SET row_version=row_version+1 WHERE id=$1::uuid',[p.incidentId]);check(r.rowCount===1,'SYNTHETIC_STALE_UPDATE_INVALID');
    refused(await completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,input,originalPhoto),409,'INCIDENT_VERSION_CONFLICT');throw new AccidentEvidencePhotoLeaseFailure(MARKER);
   }));check(baseline===await snapshot(),'STALE_ROLLBACK_CHANGED_BASELINE');pass('temporary newer parent refuses original review; no rebase; change rolled back');
   await rollback(()=>lease.transaction(async d=>{
    const done=await completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,input,originalPhoto);
    if(done.kind!=='COMPLETED')throw new Error('TEMPORARY_COMPLETION_REQUIRED');
    check(done.privateFileVerified && !done.evidenceStorageEnabled && done.responseStatus===201 && done.responsePayload.attachmentId===p.attachmentId
     && done.responsePayload.incidentId===p.incidentId && done.responsePayload.incidentVersion===2,'TEMPORARY_COMPLETION_INVALID');
    pass('actual completion verifies file; temporary attachment/automatic history and parent 1-to-2 accepted');
    const r=await d.query(`SELECT (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
     (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
     (SELECT row_version FROM public.incidents WHERE id=$2::uuid) AS parent_version,state,response_status,response_payload,failure_code
     FROM public.incident_accident_attachment_submissions WHERE submission_id=$1::uuid`,[p.submissionId,p.incidentId]);
    const row=r.rows[0],receipt=z.object({attachmentId:uuid,incidentId:uuid,incidentVersion:z.literal(2)}).strict().safeParse(row?.response_payload);
    check(r.rows.length===1 && r.rowCount===1 && row?.attachments===1 && row?.history===1 && row?.parent_version===2 && row?.state==='COMPLETED'
     && row?.response_status===201 && row?.failure_code===null && receipt.success && receipt.data.attachmentId===p.attachmentId && receipt.data.incidentId===p.incidentId,'TEMPORARY_RECEIPT_INVALID');
    pass('one transaction contains exactly one attachment/history and canonical original COMPLETED/201 receipt');
    const again=await completePublishedAccidentPhotoInSqlScope(d,binding,p.submissionId,input,originalPhoto);
    check(again.kind==='NOT_COMPLETED' && again.preparation.kind==='REPLAY_CANDIDATE' && again.preparation.state==='COMPLETED'
     && again.preparation.responseStatus===201 && JSON.stringify(again.preparation.responsePayload)===JSON.stringify(done.responsePayload),'TERMINAL_CANDIDATE_INVALID');
    const counts=await d.query('SELECT row_version,(SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,(SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history FROM public.incidents WHERE id=$1::uuid',[p.incidentId]);
    check(counts.rows[0]?.row_version===2 && counts.rows[0]?.attachments===1 && counts.rows[0]?.history===1,'TERMINAL_CANDIDATE_CHANGED_COUNTS');
    pass('second call yields terminal metadata candidate only; no duplicate attachment/history/version');throw new AccidentEvidencePhotoLeaseFailure(MARKER);
   }));
   check(baseline===await snapshot() && JSON.stringify(pending((await db.query(SELECT_PENDING,[TITLE,'PD1001'])).rows))===JSON.stringify(p),'ORIGINAL_PENDING_NOT_RESTORED');
   pass('controlled completion rollback restores original PENDING, parent 1 and zero attachment/history/receipts');
   const privacy=await lease.readOnly(d=>inspectAccidentEvidencePhotoFilePrivacy(d,{attachmentId:p.attachmentId,mimeType:p.mimeType,phase:'PUBLISHED'}));
   check(privacy.photoFileAclVerified && stable(verified.stat,await lstat(privacy.filePath,{bigint:true})),'ORIGINAL_PUBLISHED_FILE_CHANGED');await absent(staging);
  });
  const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  check(sameBinding(initial,final) && baseline===await snapshot() && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'FINAL_ROLLBACK_BASELINE_CHANGED');
  pass('original database snapshots, scene counts, binding/root and retained published pending file unchanged');check(passed===12,'COMPLETION_TEST_COUNT_MISMATCH');
  console.log('ALL 12 PHOTO_COMPLETION_ROLLBACK_CHECKS_PASSED');console.log('OriginalJournalState=PENDING');console.log('PublishedPrivateImageRetained=true');
  console.log('DurableCompletionDeferredCommitHttpAuthorizationReplayRacesCrashAndPowerLoss=NOT_TESTED');
  console.log('NO IMAGE WRITES, PUBLICATION, DELETION, PERMISSION REPAIRS OR COMMITTED APPLICATION DATABASE WRITES REQUESTED.');
  console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
 }finally{photo?.bytes.fill(0);}
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);
 else console.error('FAIL: COMPLETION_ROLLBACK_TEST_STOPPED. No raw errors printed. Leave all retained names/data unchanged.');
}).finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
