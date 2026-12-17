// NEW: Backend/src/tests/accidentEvidencePhotoCompletedInspection.ts
// COMPILE ONLY FIRST. Later from Backend:
// node -r ts-node/register src/tests/accidentEvidencePhotoCompletedInspection.ts
// Fresh-process READ-ONLY initial completed-synthetic inspection. Requires one
// fixture at parent 2, COMPLETED/201 journal, immutable attachment/history, private
// published single-link PNG, no staging. Existing-reference real session lease.
// READ ONLY transaction; attachment/history/envelope equality, ACL before read,
// bounded actual bytes/hash/full decode, unchanged snapshots checked.
// No writes/completion/deletion/permissions/resume/retry/migrations/initialization.
// Never import executable into app.ts/routes. Stop other edits/tests first.
// NOT HTTP auth/serving/replay/races/crash/network/power-loss recovery proof.
// Later deliberate parent/status changes need different tests, NEVER reset to pass.
// No IDs/paths/hashes/bytes/raw errors printed. On failure leave all retained data.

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
import {ACCIDENT_PHOTO_MAX_BYTES,validateAccidentPhoto} from '../services/accidentPhotoValidationService';
const TITLE='SYNTHETIC durable photo staging test';
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const receipt=z.object({attachmentId:uuid,incidentId:uuid,incidentVersion:z.literal(2)}).strict();
const schema=z.object({submissionId:uuid,incidentId:uuid,officerId:uuid,attachmentId:uuid,namespaceId:uuid,
 expectedVersion:z.literal(1),parentVersion:z.literal(2),state:z.literal('COMPLETED'),officerRole:z.literal('ADMIN'),incidentType:z.literal('ACCIDENT'),
 incidentStatus:z.literal('UNDER_REVIEW'),changeReason:z.literal('SYNTHETIC durable staging review'),caption:z.literal('Generated 4x4 PNG for private staging checks only'),
 mimeType:z.literal('image/png'),byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),
 width:z.literal(4),height:z.literal(4),responseStatus:z.literal(201),responsePayload:receipt,failureCode:z.null()}).strict();
const SELECT_COMPLETED=`SELECT s.submission_id::text AS "submissionId",s.incident_id::text AS "incidentId",s.officer_id::text AS "officerId",
 s.attachment_id::text AS "attachmentId",s.namespace_id::text AS "namespaceId",s.expected_incident_version AS "expectedVersion",i.row_version AS "parentVersion",
 s.state,o.role::text AS "officerRole",i.incident_type::text AS "incidentType",i.status::text AS "incidentStatus",s.change_reason AS "changeReason",s.caption,
 s.mime_type AS "mimeType",s.byte_length AS "byteLength",s.sha256_hex AS "sha256Hex",s.pixel_width AS width,s.pixel_height AS height,
 s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode"
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND o.police_id=$2 AND i.reported_by_officer_id=o.id AND i.updated_by_officer_id=o.id`;
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function completed(rows:Array<Record<string,unknown>>):z.infer<typeof schema>{
 const r=schema.safeParse(rows[0]);if(rows.length!==1 || !r.success)throw new Error('ORIGINAL_COMPLETED_CONTEXT_REQUIRED');
 if(r.data.responsePayload.attachmentId!==r.data.attachmentId || r.data.responsePayload.incidentId!==r.data.incidentId)throw new Error('ORIGINAL_RECEIPT_IDENTITY_INVALID');return r.data;
}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId && a.bindingId===b.bindingId
 && a.manifestSha256===b.manifestSha256 && b.bindingVerified && !b.evidenceStorageEnabled;
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(e){if((e as NodeJS.ErrnoException)?.code==='ENOENT')return;throw e;}throw new Error('STAGING_MUST_REMAIN_ABSENT');
}
async function snapshot():Promise<string>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED') AS completed,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state<>'COMPLETED') AS noncompleted,
 (SELECT COUNT(*)::integer FROM public.incidents WHERE title=$1) AS fixtures,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submission_id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_submissions s) AS journal_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_accident_attachments a) AS attachment_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_history h) AS history_snapshot,
 (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
 (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`,[TITLE]);
 const row=r.rows[0];check(r.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row?.attachments===1 && row?.history===1
 && row?.journals===1 && row?.completed===1 && row?.noncompleted===0 && row?.fixtures===1,'ONE_COMPLETED_PHOTO_BASELINE_REQUIRED');return JSON.stringify(row);
}
const watchdog=setTimeout(()=>{console.error('FAIL: READ_ONLY_COMPLETED_PHOTO_TIMEOUT. No writes/cleanup requested; leave file/metadata unchanged.');process.exit(1);},120000);
async function main():Promise<void>{
 if(process.argv.length!==2)throw new Error('READ_ONLY_COMPLETED_INSPECTION_ACCEPTS_NO_ARGUMENTS');
 console.log('COMPLETED SYNTHETIC PHOTO: fresh process; read-only; original receipt and private image retained.');
 const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db),baseline=await snapshot();
 const p=completed((await db.query(SELECT_COMPLETED,[TITLE,'PD1001'])).rows);check(p.namespaceId===initial.namespaceId,'COMPLETED_NAMESPACE_MISMATCH');
 const staging=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.pending.png`),published=path.win32.join(initial.rootPath,`photo-${p.attachmentId}.png`);
 const entries=(await readdir(initial.rootPath)).sort();check(entries.length===2 && entries.includes(path.win32.basename(published)),'COMPLETED_PRIVATE_LAYOUT_INVALID');await absent(staging);
 console.log(`Database=${initial.databaseName}`);console.log('PASS 1: original COMPLETED/201 receipt, reviewed version 1, synthetic parent 2, test-admin role and private layout verified');
 await withAccidentEvidencePhotoSubmissionLease(db,p.submissionId,async lease=>{
  await lease.readOnly(async d=>{
   const mode=await d.query("SELECT current_setting('transaction_read_only') AS read_only");check(mode.rows.length===1 && mode.rows[0]?.read_only==='on','READ_ONLY_TRANSACTION_REQUIRED');
   check(JSON.stringify(completed((await d.query(SELECT_COMPLETED,[TITLE,'PD1001'])).rows))===JSON.stringify(p),'COMPLETED_CONTEXT_CHANGED');
   const match=await d.query(`SELECT COUNT(*)::integer AS total,COUNT(*) FILTER(WHERE a.id=$1::uuid AND a.submission_id=$2::uuid AND a.incident_id=$3::uuid
    AND a.namespace_id=$4::uuid AND a.created_by_officer_id=$5::uuid AND a.caption IS NOT DISTINCT FROM $6::text AND a.change_reason=$7
    AND a.mime_type=$8 AND a.file_extension='png' AND a.byte_length=$9 AND a.sha256_hex=$10 AND a.pixel_width=4 AND a.pixel_height=4
    AND a.previous_incident_version=1 AND a.incident_version=2)::integer AS exact FROM public.incident_accident_attachments a WHERE a.submission_id=$2::uuid`,
    [p.attachmentId,p.submissionId,p.incidentId,p.namespaceId,p.officerId,p.caption,p.changeReason,p.mimeType,p.byteLength,p.sha256Hex]);
   check(match.rows.length===1 && match.rows[0]?.total===1 && match.rows[0]?.exact===1,'COMPLETED_ATTACHMENT_MISMATCH');
   const history=await d.query(`SELECT COUNT(*)::integer AS total,COUNT(*) FILTER(WHERE h.incident_id=$2::uuid AND h.edited_by_officer_id=$3::uuid
    AND h.event_type='ACCIDENT_PHOTO_ADDED' AND h.change_reason=$4 AND h.previous_version=1 AND h.new_version=2 AND h.before_data='{}'::jsonb
    AND h.after_data=(SELECT to_jsonb(a) FROM public.incident_accident_attachments a WHERE a.id=$1::uuid))::integer AS exact
    FROM public.incident_accident_attachment_history h WHERE h.attachment_id=$1::uuid`,[p.attachmentId,p.incidentId,p.officerId,p.changeReason]);
   check(history.rows.length===1 && history.rows[0]?.total===1 && history.rows[0]?.exact===1,'COMPLETED_HISTORY_MISMATCH');
   console.log('PASS 2: one immutable attachment matches original journal; one full exact history matches attachment/version 1-to-2');
   const privacy=await inspectAccidentEvidencePhotoFilePrivacy(d,{attachmentId:p.attachmentId,mimeType:p.mimeType,phase:'PUBLISHED'});
   check(privacy.photoFileAclVerified && privacy.byteLength===p.byteLength,'COMPLETED_PRIVACY_MISMATCH');
   const file=await open(privacy.filePath,'r'),bytes=Buffer.alloc(p.byteLength+1);
   try{
    const before=await file.stat({bigint:true});check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1) && before.dev===privacy.device
     && before.ino===privacy.inode && before.size===BigInt(p.byteLength),'COMPLETED_OPENED_IDENTITY_MISMATCH');
    let used=0;while(used<bytes.length){const part=await file.read(bytes,used,bytes.length-used,null);if(part.bytesRead===0)break;used+=part.bytesRead;}
    const after=await file.stat({bigint:true}),named=await lstat(privacy.filePath,{bigint:true});
    check(stable(before,after) && stable(after,named) && used===p.byteLength && createHash('sha256').update(bytes.subarray(0,used)).digest('hex')===p.sha256Hex,'COMPLETED_BYTES_CHANGED');
    const decoded=await validateAccidentPhoto(bytes.subarray(0,used));
    try{check(decoded.mimeType===p.mimeType && decoded.extension==='png' && decoded.width===4 && decoded.height===4 && decoded.byteLength===p.byteLength
     && decoded.sha256Hex===p.sha256Hex,'COMPLETED_DECODE_MISMATCH');}finally{decoded.bytes.fill(0);}
    console.log('PASS 3: child ACL before read, single-link identity, full PNG decode and actual bytes/hash match completed metadata');
   }finally{bytes.fill(0);await file.close();}
   await absent(staging);check(JSON.stringify(completed((await d.query(SELECT_COMPLETED,[TITLE,'PD1001'])).rows))===JSON.stringify(p),'POST_READ_COMPLETED_CONTEXT_CHANGED');
  });check(sameBinding(initial,await lease.inspectBinding()),'COMPLETED_BINDING_CHANGED');
 });
 const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);await absent(staging);
 check(sameBinding(initial,final) && baseline===await snapshot() && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'READ_ONLY_COMPLETED_BASELINE_CHANGED');
 console.log('PASS 4: original receipt/attachment/history/parent and all snapshots, binding/hash/root unchanged after lease cleanup');
 console.log('READ_ONLY_COMPLETED_SYNTHETIC_PHOTO_INSPECTION_PASSED');console.log('OriginalJournalState=COMPLETED');console.log('SyntheticParentVersion=2');console.log('PublishedPrivateImageRetained=true');
 console.log('HttpAuthorizationServingVerifiedReplayRacesCrashAndPowerLossRecovery=NOT_TESTED');
 console.log('NO RESERVATIONS, FILE WRITES, COMPLETION, DELETION, MIGRATIONS OR PERMISSION REPAIRS REQUESTED.');
 console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);
 else console.error('FAIL: COMPLETED_PHOTO_INSPECTION_STOPPED. No raw errors printed. Leave retained file/receipt/data unchanged.');
}).finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
