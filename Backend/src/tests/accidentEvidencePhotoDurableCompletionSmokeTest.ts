// NEW: Backend/src/tests/accidentEvidencePhotoDurableCompletionSmokeTest.ts
// COMPILE ONLY FIRST; informed approval BEFORE execution.
// Later: node -r ts-node/register src/tests/accidentEvidencePhotoDurableCompletionSmokeTest.ts --complete-and-retain-synthetic-photo
// WILL COMMIT/RETAIN attachment, automatic history, original COMPLETED/201 receipt
// and synthetic parent 1-to-2. Same private PNG retained. No file changes/cleanup.
// Immutable completed data cannot be reset. Do NOT rerun writer or old PENDING,
// empty-table/staging tests afterward. Failure MAY be post-COMMIT: stop, keep all.
// No enabled HTTP/uploads or auth/replay/races/crash/power-loss recovery claims.
// Never import executable into app.ts/routes. Stop other edits/tests.
// No paths/IDs/hashes/bytes/raw errors printed. Git is NOT evidence/DB backup.

import path from 'node:path';
import {z} from 'zod';
import {createHash} from 'node:crypto';
import type {BigIntStats} from 'node:fs';
import {open,lstat,readdir} from 'node:fs/promises';
import {db} from '../config/db';
import {ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {withAccidentEvidencePhotoSubmissionLease} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {inspectAccidentEvidencePhotoFilePrivacy} from '../services/accidentEvidencePhotoFilePrivacyService';
import {ACCIDENT_PHOTO_MAX_BYTES,ValidatedAccidentPhoto,validateAccidentPhoto} from '../services/accidentPhotoValidationService';
import {completePublishedAccidentPhoto} from '../services/accidentEvidencePhotoCompletionService';
const TITLE='SYNTHETIC durable photo staging test';
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const receiptSchema=z.object({attachmentId:uuid,incidentId:uuid,incidentVersion:z.literal(2)}).strict();
const pendingSchema=z.object({submissionId:uuid,incidentId:uuid,officerId:uuid,attachmentId:uuid,namespaceId:uuid,
 expectedVersion:z.literal(1),parentVersion:z.literal(1),state:z.literal('PENDING'),officerRole:z.literal('ADMIN'),
 incidentType:z.literal('ACCIDENT'),incidentStatus:z.literal('UNDER_REVIEW'),changeReason:z.literal('SYNTHETIC durable staging review'),
 caption:z.literal('Generated 4x4 PNG for private staging checks only'),mimeType:z.literal('image/png'),
 byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),width:z.literal(4),height:z.literal(4),
 responseStatus:z.null(),responsePayload:z.null(),failureCode:z.null()}).strict();
const SELECT_PENDING=`SELECT s.submission_id::text AS "submissionId",s.incident_id::text AS "incidentId",s.officer_id::text AS "officerId",
 s.attachment_id::text AS "attachmentId",s.namespace_id::text AS "namespaceId",s.expected_incident_version AS "expectedVersion",i.row_version AS "parentVersion",
 s.state,o.role::text AS "officerRole",i.incident_type::text AS "incidentType",i.status::text AS "incidentStatus",s.change_reason AS "changeReason",s.caption,
 s.mime_type AS "mimeType",s.byte_length AS "byteLength",s.sha256_hex AS "sha256Hex",s.pixel_width AS width,s.pixel_height AS height,
 s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode"
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND o.police_id=$2 AND i.reported_by_officer_id=o.id`;
let passed=0;
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function pass(text:string):void{passed++;console.log(`PASS ${passed}: ${text}`);}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId && a.bindingId===b.bindingId
 && a.manifestSha256===b.manifestSha256 && b.bindingVerified && !b.evidenceStorageEnabled;
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(e){if((e as NodeJS.ErrnoException)?.code==='ENOENT')return;throw e;}throw new Error('STAGING_MUST_REMAIN_ABSENT');
}
async function originals(incidentId:string):Promise<string>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i WHERE i.id<>$1::uuid) AS other_incidents,
 (SELECT (to_jsonb(i)-ARRAY['row_version','updated_at','updated_by_officer_id']::text[])::text FROM public.incidents i WHERE i.id=$1::uuid) AS original_report,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
 (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
 (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`,[incidentId]);
 check(r.rows.length===1 && r.rows[0]?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && typeof r.rows[0]?.original_report==='string','ORIGINAL_REPORT_INVALID');return JSON.stringify(r.rows[0]);
}
async function counts(done:boolean):Promise<void>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='PENDING') AS pending,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED') AS completed,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='FAILED') AS failed,
 (SELECT COUNT(*)::integer FROM public.incidents WHERE title=$1) AS fixtures`,[TITLE]);
 const row=r.rows[0];check(r.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row?.journals===1 && row?.fixtures===1 && row?.failed===0
  && row?.attachments===(done?1:0) && row?.history===(done?1:0) && row?.pending===(done?0:1) && row?.completed===(done?1:0),'DURABLE_COMPLETION_COUNTS_INVALID');
}
async function guard(action:()=>Promise<unknown>,code:string):Promise<void>{
 try{await action();}catch(e){if(e instanceof EvidenceStorageConfigurationFailure && e.code===code)return;throw e;}throw new Error('EXPECTED_COMPLETION_GUARD_MISSING');
}
const watchdog=setTimeout(()=>{console.error('FAIL: DURABLE_COMPLETION_TIMEOUT. Receipt may already exist. Stop; no rerun/reset/cleanup.');process.exit(1);},180000);
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--complete-and-retain-synthetic-photo')throw new Error('EXPLICIT_DURABLE_COMPLETION_FLAG_REQUIRED');
 console.log('DURABLE SYNTHETIC COMPLETION: WILL COMMIT/RETAIN attachment, history, original receipt and parent 1-to-2. PNG unchanged.');
 const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);await counts(false);
 const result=await db.query(SELECT_PENDING,[TITLE,'PD1001']),parsed=pendingSchema.safeParse(result.rows[0]);
 if(result.rows.length!==1 || !parsed.success)throw new Error('ORIGINAL_RETAINED_PENDING_REQUIRED');const p=parsed.data;
 check(p.namespaceId===initial.namespaceId,'ORIGINAL_NAMESPACE_MISMATCH');
 const baseline=await originals(p.incidentId),entries=(await readdir(initial.rootPath)).sort();
 const staging=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.pending.png`),published=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.png`);
 check(entries.length===2 && entries.includes(path.win32.basename(published)),'PUBLISHED_ONLY_LAYOUT_REQUIRED');await absent(staging);
 console.log(`Database=${initial.databaseName}`);pass('original PENDING, parent 1, admin context, published-only image and empty completion tables verified');
 let photo:ValidatedAccidentPhoto|undefined;
 try{
  await withAccidentEvidencePhotoSubmissionLease(db,p.submissionId,async lease=>{
   const verified=await lease.readOnly(async d=>{
    const privacy=await inspectAccidentEvidencePhotoFilePrivacy(d,{attachmentId:p.attachmentId,mimeType:p.mimeType,phase:'PUBLISHED'});
    check(privacy.photoFileAclVerified && privacy.byteLength===p.byteLength,'PRIVATE_IMAGE_PRIVACY_INVALID');
    const file=await open(privacy.filePath,'r'),bytes=Buffer.alloc(p.byteLength+1);
    try{
     const before=await file.stat({bigint:true});check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1) && before.dev===privacy.device
      && before.ino===privacy.inode && before.size===BigInt(p.byteLength),'PRIVATE_IMAGE_IDENTITY_INVALID');
     let used=0;while(used<bytes.length){const read=await file.read(bytes,used,bytes.length-used,null);if(read.bytesRead===0)break;used+=read.bytesRead;}
     const after=await file.stat({bigint:true}),named=await lstat(privacy.filePath,{bigint:true});
     check(stable(before,after) && stable(after,named) && used===p.byteLength && createHash('sha256').update(bytes.subarray(0,used)).digest('hex')===p.sha256Hex,'PRIVATE_IMAGE_BYTES_INVALID');
     const decoded=await validateAccidentPhoto(bytes.subarray(0,used));
     if(decoded.mimeType!==p.mimeType || decoded.extension!=='png' || decoded.width!==4 || decoded.height!==4 || decoded.sha256Hex!==p.sha256Hex
      || decoded.byteLength!==p.byteLength){decoded.bytes.fill(0);throw new Error('PRIVATE_IMAGE_DECODE_INVALID');}return{photo:decoded,stat:after};
    }finally{bytes.fill(0);await file.close();}
   });
   photo=verified.photo;const image=verified.photo;
   const input={incidentId:p.incidentId,officerId:p.officerId,expectedVersion:p.expectedVersion,changeReason:p.changeReason,caption:p.caption};
   pass('actual private child ACL, one-link inode, hash and full 4x4 PNG decode verified');
   await guard(()=>completePublishedAccidentPhoto(lease,{...input,path:'../forbidden'},image),'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
   await counts(false);check(baseline===await originals(p.incidentId),'PATH_REFUSAL_CHANGED_BASELINE');pass('extra caller path refused without attachment/history/terminal changes');
   const done=await completePublishedAccidentPhoto(lease,input,image);if(done.kind!=='COMPLETED')throw new Error('DURABLE_COMPLETION_REQUIRED');
   const canonical=receiptSchema.safeParse(done.responsePayload);
   check(canonical.success && canonical.data.attachmentId===p.attachmentId && canonical.data.incidentId===p.incidentId && done.responseStatus===201
    && done.privateFileVerified && !done.evidenceStorageEnabled,'DURABLE_COMPLETION_RESULT_INVALID');
   pass('actual helper committed attachment/history/original COMPLETED receipt together, including deferred COMMIT checks');
   await counts(true);
   const journal=await db.query(`SELECT state,response_status,response_payload,failure_code,i.row_version,i.updated_by_officer_id::text AS actor,s.expected_incident_version
    FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id WHERE s.submission_id=$1::uuid`,[p.submissionId]);
   const row=journal.rows[0],receipt=receiptSchema.safeParse(row?.response_payload);
   check(journal.rows.length===1 && row?.state==='COMPLETED' && row?.response_status===201 && row?.failure_code===null && row?.row_version===2
    && row?.actor===p.officerId && row?.expected_incident_version===1 && receipt.success && receipt.data.attachmentId===p.attachmentId
    && receipt.data.incidentId===p.incidentId,'DURABLE_ORIGINAL_RECEIPT_INVALID');
   pass('separate pool read sees canonical original 201 receipt, completed journal and synthetic parent 2');
   const history=await db.query(`SELECT COUNT(*)::integer AS total,COUNT(*) FILTER(WHERE h.incident_id=$2::uuid AND h.edited_by_officer_id=$3::uuid
    AND h.event_type='ACCIDENT_PHOTO_ADDED' AND h.change_reason=$4 AND h.previous_version=1 AND h.new_version=2 AND h.before_data='{}'::jsonb
    AND h.after_data=(SELECT to_jsonb(a) FROM public.incident_accident_attachments a WHERE a.id=$1::uuid))::integer AS exact
    FROM public.incident_accident_attachment_history h WHERE h.attachment_id=$1::uuid`,[p.attachmentId,p.incidentId,p.officerId,p.changeReason]);
   check(history.rows.length===1 && history.rows[0]?.total===1 && history.rows[0]?.exact===1,'DURABLE_HISTORY_INVALID');
   pass('one exact immutable attachment-added history matches full stored attachment and parent 1-to-2');
   check(baseline===await originals(p.incidentId),'UNRELATED_ORIGINAL_DATA_CHANGED');pass('other incidents/assignments/namespace and original report/scene counts unchanged');
   const again=await completePublishedAccidentPhoto(lease,input,image);
   check(again.kind==='NOT_COMPLETED' && again.preparation.kind==='REPLAY_CANDIDATE' && again.preparation.state==='COMPLETED' && again.preparation.responseStatus===201
    && JSON.stringify(again.preparation.responsePayload)===JSON.stringify(done.responsePayload),'SECOND_TERMINAL_CANDIDATE_INVALID');
   await counts(true);check(baseline===await originals(p.incidentId),'SECOND_CALL_CHANGED_ORIGINALS');pass('controlled second call returns metadata candidate only; no duplicate completion or parent bump');
   const privacy=await lease.readOnly(d=>inspectAccidentEvidencePhotoFilePrivacy(d,{attachmentId:p.attachmentId,mimeType:p.mimeType,phase:'PUBLISHED'}));
   const file=await open(privacy.filePath,'r'),bytes=Buffer.alloc(p.byteLength+1);
   try{
    const before=await file.stat({bigint:true});check(privacy.photoFileAclVerified && before.dev===privacy.device && before.ino===privacy.inode && stable(verified.stat,before),'POSTCOMPLETION_ORIGINAL_INODE_INVALID');
    let used=0;while(used<bytes.length){const r=await file.read(bytes,used,bytes.length-used,null);if(r.bytesRead===0)break;used+=r.bytesRead;}
    const after=await file.stat({bigint:true});check(stable(before,after) && stable(after,await lstat(privacy.filePath,{bigint:true}))
     && used===p.byteLength && bytes.subarray(0,used).equals(image.bytes),'POSTCOMPLETION_ORIGINAL_BYTES_CHANGED');
   }finally{bytes.fill(0);await file.close();}await absent(staging);pass('same private PNG inode/permissions/exact bytes retained; no staging or file mutations');
  });
  const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);await counts(true);
  check(sameBinding(initial,final) && baseline===await originals(p.incidentId) && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'FINAL_DURABLE_COMPLETION_INVALID');
  pass('after lease cleanup, one completed journal/attachment/history retained; binding/root unchanged');check(passed===10,'DURABLE_COMPLETION_CHECK_COUNT_INVALID');
  console.log('ALL 10 RETAINED_SYNTHETIC_DURABLE_COMPLETION_CHECKS_PASSED');console.log('OriginalJournalState=COMPLETED');console.log('SyntheticParentVersion=2');
  console.log('AttachmentAndHistoryRetained=true');console.log('PublishedPrivateImageRetained=true');console.log('HttpAuthorizationServingVerifiedReplayRacesCrashAndPowerLossRecovery=NOT_TESTED');
  console.log('DO NOT RERUN THIS WRITER, OLD PENDING/EMPTY-TABLE/STAGING TESTS OR RESET IMMUTABLE RECEIPTS. NO AUTO-CLEANUP.');
  console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
 }finally{photo?.bytes.fill(0);}
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);
 else console.error('FAIL: DURABLE_COMPLETION_STOPPED. Receipt may already be committed. Leave all names/records unchanged; no rerun/reset.');
}).finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
