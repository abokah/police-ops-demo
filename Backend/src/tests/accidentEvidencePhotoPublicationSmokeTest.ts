// NEW: Backend/src/tests/accidentEvidencePhotoPublicationSmokeTest.ts
// COMPILE ONLY FIRST. Requires explicit informed approval before execution.
// Later from Backend:
// node -r ts-node/register src/tests/accidentEvidencePhotoPublicationSmokeTest.ts --publish-retained-synthetic-pending
// MUTATES PRIVATE FILE NAMES: exclusively hard-links the one retained synthetic
// PNG to its private published name, then removes ONLY its verified staging link.
// Preserves image bytes and original PENDING journal. No completion/receipt,
// attachment/history, parent version, other app-row writes or enabled uploads.
// One controlled second call proves existing target refusal, NOT retry/recovery.
// Do not rerun this test, old staging-only inspector or durable writer afterward.
// Failure/timeout: leave ALL remaining names/data untouched; no automatic cleanup.
// May leave staging, two-link pair, or published-only pending. No power-loss,
// crash/network/uncertain-commit/HTTP-auth/replay/production claims.
// Never import into app.ts/routes. Prints no UUIDs/paths/hashes/contents/raw errors.

import path from 'node:path';
import { z } from 'zod';
import type { BigIntStats } from 'node:fs';
import { open,lstat,readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { db } from '../config/db';
import { EvidenceStorageConfigurationFailure,ACCIDENT_EVIDENCE_TEST_DATABASE } from '../services/accidentEvidenceStorageConfig';
import { inspectAccidentEvidenceTestBindingForPhotoFiles,AccidentEvidenceTestBindingInspection } from '../services/accidentEvidenceStorageBindingService';
import { AccidentPhotoSqlScope,withAccidentEvidencePhotoSubmissionLease } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { inspectAccidentEvidencePhotoFilePrivacy } from '../services/accidentEvidencePhotoFilePrivacyService';
import { ACCIDENT_PHOTO_MAX_BYTES,validateAccidentPhoto,ValidatedAccidentPhoto } from '../services/accidentPhotoValidationService';
import { publishStagedAccidentPhoto } from '../services/accidentEvidencePhotoPublicationService';

const TITLE='SYNTHETIC durable photo staging test';
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const pendingSchema=z.object({
  submissionId:uuid,incidentId:uuid,officerId:uuid,attachmentId:uuid,namespaceId:uuid,
  expectedVersion:z.literal(1),parentVersion:z.literal(1),state:z.literal('PENDING'),
  incidentType:z.literal('ACCIDENT'),incidentStatus:z.literal('UNDER_REVIEW'),reporterId:uuid,
  officerPoliceId:z.literal('PD1001'),officerRole:z.literal('ADMIN'),
  changeReason:z.literal('SYNTHETIC durable staging review'),caption:z.literal('Generated 4x4 PNG for private staging checks only'),
  mimeType:z.literal('image/png'),byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),
  sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),width:z.literal(4),height:z.literal(4),
  responseStatus:z.null(),responsePayload:z.null(),failureCode:z.null()
}).strict();
type Pending=z.infer<typeof pendingSchema>;
const SELECT_PENDING=`SELECT s.submission_id::text AS "submissionId",s.incident_id::text AS "incidentId",
 s.officer_id::text AS "officerId",s.attachment_id::text AS "attachmentId",s.namespace_id::text AS "namespaceId",
 s.expected_incident_version AS "expectedVersion",i.row_version AS "parentVersion",s.state,
 i.incident_type::text AS "incidentType",i.status::text AS "incidentStatus",i.reported_by_officer_id::text AS "reporterId",
 o.police_id AS "officerPoliceId",o.role::text AS "officerRole",s.change_reason AS "changeReason",s.caption,
 s.mime_type AS "mimeType",s.byte_length AS "byteLength",s.sha256_hex AS "sha256Hex",s.pixel_width AS width,s.pixel_height AS height,
 s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode"
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id
 JOIN public.officers o ON o.id=s.officer_id WHERE i.title=$1 AND o.police_id=$2`;
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function parsePending(rows:Array<Record<string,unknown>>):Pending{
 if(rows.length!==1)throw new Error('ONE_RETAINED_PENDING_REQUIRED');
 const parsed=pendingSchema.safeParse(rows[0]);
 if(!parsed.success || parsed.data.officerId!==parsed.data.reporterId)throw new Error('RETAINED_PENDING_CONTEXT_INVALID');
 return parsed.data;
}
function stable(a:BigIntStats,b:BigIntStats):boolean{
 return a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.nlink===b.nlink && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId
  && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && b.bindingVerified && !b.evidenceStorageEnabled;
}
async function snapshot():Promise<string>{
 const result=await db.query(`SELECT current_database() AS database_name,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='PENDING') AS pending,
  (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state<>'PENDING') AS terminal,
  (SELECT COUNT(*)::integer FROM public.incidents WHERE title=$1) AS fixtures,
  (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
  (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
  (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
  (SELECT md5(COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submission_id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_submissions s) AS journal_snapshot,
  (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
  (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
  (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`,[TITLE]);
 const row=result.rows[0];
 check(result.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row?.attachments===0
  && row?.history===0 && row?.journals===1 && row?.pending===1 && row?.terminal===0 && row?.fixtures===1,'ORIGINAL_PENDING_BASELINE_REQUIRED');
 return JSON.stringify(row);
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(error){if((error as NodeJS.ErrnoException)?.code==='ENOENT')return;throw error;}
 throw new Error('EXPECTED_ABSENT_PRIVATE_NAME_PRESENT');
}
async function content(database:AccidentPhotoSqlScope,pending:Pending,phase:'STAGING'|'PUBLISHED'):
 Promise<{photo:ValidatedAccidentPhoto;stat:BigIntStats}>{
 const privacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:pending.attachmentId,mimeType:pending.mimeType,phase});
 check(privacy.photoFileAclVerified && privacy.byteLength===pending.byteLength,'PRIVATE_PHOTO_ACL_OR_SIZE_INVALID');
 const file=await open(privacy.filePath,'r');
 const bytes=Buffer.alloc(pending.byteLength+1);
 try{
  const before=await file.stat({bigint:true});
  check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1) && before.dev===privacy.device
   && before.ino===privacy.inode && before.size===BigInt(pending.byteLength),'OPENED_PHOTO_IDENTITY_INVALID');
  let used=0;
  while(used<bytes.length){const read=await file.read(bytes,used,bytes.length-used,used);if(read.bytesRead===0)break;used+=read.bytesRead;}
  const after=await file.stat({bigint:true});
  const named=await lstat(privacy.filePath,{bigint:true});
  check(stable(before,after) && stable(after,named) && used===pending.byteLength
   && createHash('sha256').update(bytes.subarray(0,used)).digest('hex')===pending.sha256Hex,'PRIVATE_PHOTO_BYTES_CHANGED');
  const photo=await validateAccidentPhoto(bytes.subarray(0,used));
  if(photo.mimeType!==pending.mimeType || photo.extension!=='png' || photo.byteLength!==pending.byteLength
   || photo.width!==4 || photo.height!==4 || photo.sha256Hex!==pending.sha256Hex){photo.bytes.fill(0);throw new Error('PRIVATE_PHOTO_DECODE_MISMATCH');}
  return{photo,stat:after};
 }finally{bytes.fill(0);await file.close();}
}
async function refuse(action:()=>Promise<unknown>,code:string):Promise<void>{
 try{await action();}catch(error){if(error instanceof EvidenceStorageConfigurationFailure && error.code===code)return;throw error;}
 throw new Error('EXPECTED_PUBLICATION_REFUSAL_MISSING');
}
const watchdog=setTimeout(()=>{
 console.error('FAIL: SYNTHETIC_PUBLICATION_TIMEOUT. Original staging, link pair or published pending MAY REMAIN. Stop without rerun/cleanup.');
 process.exit(1);
},180000);
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--publish-retained-synthetic-pending')throw new Error('EXPLICIT_SYNTHETIC_PUBLICATION_FLAG_REQUIRED');
 console.log('PRIVATE SYNTHETIC PUBLICATION: WILL change retained names and remove verified staging link. Journal stays PENDING.');
 const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
 const baseline=await snapshot();
 const pending=parsePending((await db.query(SELECT_PENDING,[TITLE,'PD1001'])).rows);
 check(pending.namespaceId===initial.namespaceId,'PRIVATE_PENDING_NAMESPACE_MISMATCH');
 const staging=path.win32.join(initial.rootPath,`photo-${pending.attachmentId}.pending.png`);
 const published=path.win32.join(initial.rootPath,`photo-${pending.attachmentId}.png`);
 const entries=(await readdir(initial.rootPath)).sort();
 check(entries.length===2 && entries.includes(path.win32.basename(staging)),'EXACTLY_ONE_RETAINED_STAGING_REQUIRED');
 await absent(published);
 console.log(`Database=${initial.databaseName}`);
 console.log('PASS 1: original retained PENDING, parent version 1, test-admin role and staging-only layout verified');
 let originalPhoto:ValidatedAccidentPhoto|undefined;
 try{
  await withAccidentEvidencePhotoSubmissionLease(db,pending.submissionId,async lease=>{
   const current=parsePending((await lease.readOnly(database=>database.query(SELECT_PENDING,[TITLE,'PD1001']))).rows);
   check(JSON.stringify(current)===JSON.stringify(pending),'PREPUBLICATION_CONTEXT_CHANGED');
   const original=await lease.readOnly(database=>content(database,pending,'STAGING'));
   originalPhoto=original.photo;
   const photo=original.photo;
   const input={incidentId:pending.incidentId,officerId:pending.officerId,expectedVersion:pending.expectedVersion,
    changeReason:pending.changeReason,caption:pending.caption};
   console.log('PASS 2: existing stage ACL, one-link original inode, hash and full PNG decode verified before publication');
   await refuse(()=>publishStagedAccidentPhoto(lease,{...input,path:'../forbidden.png'},photo),'EVIDENCE_PHOTO_JOURNAL_INPUT_INVALID');
   check(baseline===await snapshot() && JSON.stringify((await readdir(initial.rootPath)).sort())===JSON.stringify(entries),'INVALID_INPUT_CHANGED_BASELINE');
   console.log('PASS 3: extra caller path refused with pending/parent/root unchanged');
   const result=await publishStagedAccidentPhoto(lease,input,photo);
   if(result.kind!=='PUBLISHED_PENDING')throw new Error('PUBLISHED_PENDING_REQUIRED');
   check(result.publishedFileVerified && result.stagingLinkRemoved && result.evidenceStorageEnabled===false
    && result.envelope.submissionId===pending.submissionId && result.envelope.attachmentId===pending.attachmentId
    && result.envelope.sha256Hex===pending.sha256Hex,'PUBLICATION_RESULT_MISMATCH');
   console.log('PASS 4: actual helper exclusively linked private published name and removed only verified owned staging link');
   await absent(staging);
   const verified=await lease.readOnly(database=>content(database,pending,'PUBLISHED'));
   let owned:BigIntStats;
   try{
    check(verified.stat.dev===original.stat.dev && verified.stat.ino===original.stat.ino
     && verified.photo.bytes.equals(photo.bytes),'PUBLISHED_ORIGINAL_IDENTITY_CHANGED');
    owned=verified.stat;
   }finally{verified.photo.bytes.fill(0);}
   console.log('PASS 5: published single-link inode, inherited ACL, full decode and exact bytes/hash match original stage');
   check(baseline===await snapshot(),'PUBLICATION_CHANGED_APPLICATION_ROWS');
   console.log('PASS 6: original journal remains PENDING; all database snapshots/counts unchanged; no receipt/attachment/history');
   await refuse(()=>publishStagedAccidentPhoto(lease,input,photo),'EVIDENCE_PHOTO_PUBLISH_EXISTING_TARGET_REVIEW_REQUIRED');
   console.log('PASS 7: controlled same-reference second call refuses existing published target; no overwrite/recovery');
   const again=await lease.readOnly(database=>content(database,pending,'PUBLISHED'));
   try{check(stable(owned,again.stat) && again.photo.bytes.equals(photo.bytes) && baseline===await snapshot(),'EXISTING_TARGET_REFUSAL_CHANGED_ORIGINAL');}
   finally{again.photo.bytes.fill(0);}
   console.log('PASS 8: existing-target refusal preserves same inode/bytes and original pending/database state');
  });
  const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  const expected=entries.filter(name=>name!==path.win32.basename(staging));expected.push(path.win32.basename(published));expected.sort();
  check(sameBinding(initial,final) && JSON.stringify((await readdir(final.rootPath)).sort())===JSON.stringify(expected),'FINAL_PRIVATE_PUBLICATION_LAYOUT_INVALID');
  await absent(staging);
  console.log('PASS 9: after lease cleanup, root retains original binding plus exactly one private published pending image');
  check(baseline===await snapshot(),'FINAL_PENDING_DATABASE_CHANGED');
  console.log('PASS 10: original namespace/parent/journal snapshots and all counts unchanged; fixture/pending retained');
  console.log('ALL 10 PRIVATE_SYNTHETIC_PUBLICATION_CHECKS_PASSED');
  console.log('PublishedPrivateImageRetained=true');
  console.log('StagingLinkRemoved=true');
  console.log('OriginalJournalState=PENDING');
  console.log('CompletionHttpServingReplayRacesCrashAndPowerLossRecovery=NOT_TESTED');
  console.log('DO NOT RERUN THIS WRITER, DURABLE STAGER, STAGING-ONLY INSPECTOR OR OLD EMPTY-TABLE TESTS.');
  console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
 }finally{originalPhoto?.bytes.fill(0);}
}
void main().catch(error=>{
 process.exitCode=1;
 if(error instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${error.code}\n${error.message}`);
 else console.error('FAIL: PRIVATE_PUBLICATION_TEST_STOPPED. No raw error printed. Leave original stage/link pair/published pending and all records untouched.');
}).finally(async()=>{
 try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}
 clearTimeout(watchdog);
});
