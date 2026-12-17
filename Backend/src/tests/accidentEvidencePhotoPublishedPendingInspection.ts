// NEW: Backend/src/tests/accidentEvidencePhotoPublishedPendingInspection.ts
// STANDALONE READ-ONLY check AFTER the synthetic private publication test.
// COMPILE ONLY first. Later from Backend:
// node -r ts-node/register src/tests/accidentEvidencePhotoPublishedPendingInspection.ts
// Requires one retained synthetic fixture, one original PENDING journal, no
// attachments/history/terminal receipts, and binding + private published PNG.
// The staging name MUST be absent. Uses existing reference and real session lease.
// SELECT-only READ ONLY transaction; child ACL BEFORE reading, opened identity,
// single link, bounded actual bytes/SHA-256 and full PNG decoding checked.
// No insert/reservation/write/publication/completion/delete/permission repair.
// Never import this executable into app.ts/routes. No work is automatically
// resumed. This is fresh-process observation, NOT HTTP authorization/replay,
// crash/network/uncertain-commit/power-loss recovery or enabled evidence storage.
// Prints no UUIDs/paths/hashes/bytes/raw errors. Stop other edits/tests while run.
// Failure: leave all retained names/records/permissions unchanged pending review.

import path from 'node:path';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import type { BigIntStats } from 'node:fs';
import { open,lstat,readdir } from 'node:fs/promises';
import { db } from '../config/db';
import { ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure } from '../services/accidentEvidenceStorageConfig';
import { AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles } from '../services/accidentEvidenceStorageBindingService';
import { withAccidentEvidencePhotoSubmissionLease } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { inspectAccidentEvidencePhotoFilePrivacy } from '../services/accidentEvidencePhotoFilePrivacyService';
import { ACCIDENT_PHOTO_MAX_BYTES,validateAccidentPhoto } from '../services/accidentPhotoValidationService';

const TITLE='SYNTHETIC durable photo staging test';
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const pendingSchema=z.object({
 submissionId:uuid,incidentId:uuid,officerId:uuid,attachmentId:uuid,namespaceId:uuid,
 expectedVersion:z.literal(1),parentVersion:z.literal(1),state:z.literal('PENDING'),
 incidentType:z.literal('ACCIDENT'),incidentStatus:z.literal('UNDER_REVIEW'),
 reporterId:uuid,officerPoliceId:z.literal('PD1001'),officerRole:z.literal('ADMIN'),
 changeReason:z.literal('SYNTHETIC durable staging review'),
 caption:z.literal('Generated 4x4 PNG for private staging checks only'),
 mimeType:z.literal('image/png'),byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),
 sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),width:z.literal(4),height:z.literal(4),
 responseStatus:z.null(),responsePayload:z.null(),failureCode:z.null()
}).strict();
const SELECT_PENDING=`SELECT s.submission_id::text AS "submissionId",s.incident_id::text AS "incidentId",
 s.officer_id::text AS "officerId",s.attachment_id::text AS "attachmentId",s.namespace_id::text AS "namespaceId",
 s.expected_incident_version AS "expectedVersion",i.row_version AS "parentVersion",s.state,
 i.incident_type::text AS "incidentType",i.status::text AS "incidentStatus",
 i.reported_by_officer_id::text AS "reporterId",o.police_id AS "officerPoliceId",o.role::text AS "officerRole",
 s.change_reason AS "changeReason",s.caption,s.mime_type AS "mimeType",s.byte_length AS "byteLength",
 s.sha256_hex AS "sha256Hex",s.pixel_width AS width,s.pixel_height AS height,
 s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode"
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id
 JOIN public.officers o ON o.id=s.officer_id WHERE i.title=$1 AND o.police_id=$2`;
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function parsePending(rows:Array<Record<string,unknown>>):z.infer<typeof pendingSchema>{
 if(rows.length!==1)throw new Error('ONE_RETAINED_PUBLISHED_PENDING_REQUIRED');
 const parsed=pendingSchema.safeParse(rows[0]);
 if(!parsed.success || parsed.data.reporterId!==parsed.data.officerId)throw new Error('PUBLISHED_PENDING_CONTEXT_INVALID');
 return parsed.data;
}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId
  && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && b.bindingVerified===true && b.evidenceStorageEnabled===false;
}
function sameFile(a:BigIntStats,b:BigIntStats):boolean{
 return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(error){if((error as NodeJS.ErrnoException)?.code==='ENOENT')return;throw error;}
 throw new Error('STAGING_NAME_MUST_REMAIN_ABSENT');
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
  && row?.history===0 && row?.journals===1 && row?.pending===1 && row?.terminal===0 && row?.fixtures===1,'PUBLISHED_PENDING_COUNTS_REQUIRED');
 return JSON.stringify(row); // INTERNAL ONLY; never printed.
}
const watchdog=setTimeout(()=>{
 console.error('FAIL: READ_ONLY_PUBLISHED_PENDING_TIMEOUT. No writes/cleanup requested; leave retained files/data unchanged.');
 process.exit(1);
},120000);
async function main():Promise<void>{
 if(process.argv.length!==2)throw new Error('READ_ONLY_INSPECTION_ACCEPTS_NO_EXTRA_ARGUMENTS');
 console.log('PUBLISHED PENDING INSPECTION: fresh process; read-only; no completion or recovery.');
 const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
 const entries=(await readdir(initial.rootPath)).sort();
 const baseline=await snapshot();
 const candidate=parsePending((await db.query(SELECT_PENDING,[TITLE,'PD1001'])).rows);
 check(candidate.namespaceId===initial.namespaceId,'PUBLISHED_PENDING_NAMESPACE_MISMATCH');
 const staging=path.win32.join(initial.rootPath,`photo-${candidate.attachmentId}.pending.png`);
 const publishedName=`photo-${candidate.attachmentId}.png`;
 check(entries.length===2 && entries.includes(publishedName),'EXACTLY_ONE_PUBLISHED_PENDING_IMAGE_REQUIRED');
 await absent(staging);
 console.log(`Database=${initial.databaseName}`);
 console.log('PASS 1: original retained PENDING, parent version 1, test-admin role and published-only layout verified');
 await withAccidentEvidencePhotoSubmissionLease(db,candidate.submissionId,async lease=>{
  await lease.readOnly(async database=>{
   const mode=await database.query("SELECT current_setting('transaction_read_only') AS read_only");
   check(mode.rows.length===1 && mode.rows[0]?.read_only==='on','READ_ONLY_TRANSACTION_REQUIRED');
   const current=parsePending((await database.query(SELECT_PENDING,[TITLE,'PD1001'])).rows);
   check(JSON.stringify(current)===JSON.stringify(candidate),'PUBLISHED_PENDING_CONTEXT_CHANGED');
   const privacy=await inspectAccidentEvidencePhotoFilePrivacy(database,
    {attachmentId:candidate.attachmentId,mimeType:candidate.mimeType,phase:'PUBLISHED'});
   check(privacy.photoFileAclVerified && privacy.byteLength===candidate.byteLength,'PUBLISHED_ACL_SIZE_MISMATCH');
   const file=await open(privacy.filePath,'r');
   const bytes=Buffer.alloc(candidate.byteLength+1);
   try{
    const before=await file.stat({bigint:true});
    check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1)
     && before.dev===privacy.device && before.ino===privacy.inode && before.size===BigInt(candidate.byteLength),'PUBLISHED_OPENED_IDENTITY_MISMATCH');
    let used=0;
    while(used<bytes.length){const part=await file.read(bytes,used,bytes.length-used,null);if(part.bytesRead===0)break;used+=part.bytesRead;}
    const after=await file.stat({bigint:true});
    const named=await lstat(privacy.filePath,{bigint:true});
    check(sameFile(before,after) && sameFile(after,named) && used===candidate.byteLength
     && createHash('sha256').update(bytes.subarray(0,used)).digest('hex')===candidate.sha256Hex,'PUBLISHED_BYTES_OR_IDENTITY_CHANGED');
    const decoded=await validateAccidentPhoto(bytes.subarray(0,used));
    try{
     check(decoded.mimeType===candidate.mimeType && decoded.extension==='png' && decoded.width===4 && decoded.height===4
      && decoded.byteLength===candidate.byteLength && decoded.sha256Hex===candidate.sha256Hex,'PUBLISHED_DECODED_IMAGE_JOURNAL_MISMATCH');
    }finally{decoded.bytes.fill(0);}
    await absent(staging);
    console.log('PASS 2: published child ACL before read, one-link opened identity, full decode and actual bytes/hash match original pending metadata');
   }finally{bytes.fill(0);await file.close();}
   const last=parsePending((await database.query(SELECT_PENDING,[TITLE,'PD1001'])).rows);
   check(JSON.stringify(last)===JSON.stringify(candidate),'POST_READ_PUBLISHED_PENDING_CONTEXT_CHANGED');
  });
  check(sameBinding(initial,await lease.inspectBinding()),'PUBLISHED_PENDING_LEASE_BINDING_CHANGED');
 });
 const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
 await absent(staging);
 check(sameBinding(initial,final) && baseline===await snapshot()
  && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'READ_ONLY_PUBLISHED_INSPECTION_CHANGED_BASELINE');
 console.log('PASS 3: original snapshots, PENDING envelope, binding/hash and published-only root unchanged after lease cleanup');
 console.log('READ_ONLY_PUBLISHED_PENDING_INSPECTION_PASSED');
 console.log('PublishedPrivateImageRetained=true');
 console.log('OriginalJournalState=PENDING');
 console.log('CompletionHttpServingReplayRacesCrashAndPowerLossRecovery=NOT_TESTED');
 console.log('NO RESERVATIONS, FILE WRITES, PUBLICATION, COMPLETION, DELETION OR PERMISSION REPAIRS REQUESTED.');
 console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
}
void main().catch(error=>{
 process.exitCode=1;
 if(error instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${error.code}\n${error.message}`);
 else console.error('FAIL: PUBLISHED_PENDING_INSPECTION_STOPPED. No raw errors printed. Leave all names/records/permissions unchanged.');
}).finally(async()=>{
 try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}
 clearTimeout(watchdog);
});
