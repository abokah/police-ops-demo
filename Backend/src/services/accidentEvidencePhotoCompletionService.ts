// NEW: Backend/src/services/accidentEvidencePhotoCompletionService.ts
// ISOLATED TEST FOUNDATION. COMPILE ONLY; no runtime call before review/approval.
// No operations on import; no routes, HTTP serving or enabled uploads.
// MAY COMMIT attachment + automatic history + original COMPLETED/201 receipt
// in ONE transaction. Attachment trigger alone advances parent/history.
// Requires existing committed PENDING and private published single-link image.
// Hold same submission session lease; actor from future authenticated officer
// context, never client body. Does not replace early HTTP authorization.
// Parent/current access checked before journal disclosure/private image bytes.
// ACL-before-read, opened/name identity, bounded bytes/hash/full decode verified.
// No image writes/renames/deletion, new pending commit, FAILED or rebase/retry.
// InSqlScope is INTERNAL for trusted live lease.transaction() tests only.
// Terminal preparation is NOT_COMPLETED candidate, not verified HTTP replay.
// Envelope INTERNAL. Only canonical three-field receipt is response-safe after
// future auth/replay policy. Never expose paths/namespace/hashes/raw errors.
// SQL/FS are NOT one transaction. No crash/power-loss/uncertain-commit claims.
// Failure: keep original reference/files/data for review; no automatic cleanup.

import path from 'node:path';
import { z } from 'zod';
import type { BigIntStats } from 'node:fs';
import { open,lstat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { ACCIDENT_PHOTO_MAX_BYTES,ValidatedAccidentPhoto,validateAccidentPhoto,verifyPreservedAccidentPhoto } from './accidentPhotoValidationService';
import { AccidentEvidencePhotoLeaseFailure,AccidentEvidencePhotoSubmissionLease,AccidentPhotoSqlScope } from './accidentEvidencePhotoSubmissionLeaseService';
import { AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles } from './accidentEvidenceStorageBindingService';
import { AccidentPhotoJournalEnvelope,AccidentPhotoJournalPreparation,prepareAccidentPhotoJournalInSqlScope } from './accidentEvidencePhotoJournalService';
import { inspectAccidentEvidencePhotoFilePrivacy } from './accidentEvidencePhotoFilePrivacyService';

const uuid=z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(v=>v!=='00000000-0000-0000-0000-000000000000');
const receiptSchema=z.object({attachmentId:uuid,incidentId:uuid,incidentVersion:z.number().int().min(2).max(2147483647)}).strict();
const attachmentSchema=z.object({
 attachmentId:uuid,submissionId:uuid,incidentId:uuid,namespaceId:uuid,officerId:uuid,
 previousVersion:z.number().int().min(1).max(2147483646),incidentVersion:z.number().int().min(2).max(2147483647),
 caption:z.string().min(1).max(2000).nullable(),changeReason:z.string().min(5).max(2000),
 mimeType:z.enum(['image/jpeg','image/png']),extension:z.enum(['jpg','png']),
 byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),
 width:z.number().int().min(1).max(10000),height:z.number().int().min(1).max(10000)
}).strict();
export type AccidentPhotoCompletedReceipt=Readonly<z.infer<typeof receiptSchema>>;
export type AccidentEvidencePhotoCompletionResult=
 | {readonly kind:'NOT_COMPLETED';readonly preparation:Exclude<AccidentPhotoJournalPreparation,{kind:'PENDING'}>}
 | {readonly kind:'COMPLETED';readonly responseStatus:201;readonly responsePayload:AccidentPhotoCompletedReceipt;
    readonly envelope:AccidentPhotoJournalEnvelope;readonly privateFileVerified:true;readonly evidenceStorageEnabled:false};
function stop(code:string):never{throw new AccidentEvidencePhotoLeaseFailure(code);}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{
 return a.rootPath===b.rootPath && a.databaseName===b.databaseName && a.namespaceId===b.namespaceId
  && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && b.bindingVerified===true && b.evidenceStorageEnabled===false;
}
function stable(a:BigIntStats,b:BigIntStats):boolean{
 return a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.nlink===b.nlink && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}
function ordinary(s:BigIntStats,length:number):void{
 if(!s.isFile() || s.isSymbolicLink() || s.nlink!==BigInt(1) || s.size!==BigInt(length)
  || length<1 || length>ACCIDENT_PHOTO_MAX_BYTES)stop('EVIDENCE_PHOTO_COMPLETION_FILE_INVALID');
}
async function absent(filename:string):Promise<void>{
 try{await lstat(filename,{bigint:true});}catch(e){if((e as NodeJS.ErrnoException)?.code==='ENOENT')return;throw e;}
 stop('EVIDENCE_PHOTO_COMPLETION_STAGING_MUST_BE_ABSENT');
}
async function requirePending(database:AccidentPhotoSqlScope,binding:AccidentEvidenceTestBindingInspection,
 reference:string,input:unknown,photo:ValidatedAccidentPhoto):Promise<AccidentPhotoJournalPreparation>{
 const p=await prepareAccidentPhotoJournalInSqlScope(database,binding.namespaceId,reference,input,photo);
 // Generic preparation may INSERT. Throw before caller COMMIT, rolling it back.
 if(p.kind==='PENDING' && p.created)stop('EVIDENCE_PHOTO_COMPLETION_EXISTING_PENDING_REQUIRED');
 return p;
}

export async function completePublishedAccidentPhotoInSqlScope(
 database:AccidentPhotoSqlScope,binding:AccidentEvidenceTestBindingInspection,
 submissionId:string,trustedInput:unknown,photo:ValidatedAccidentPhoto,
 validateStoredPhoto:(bytes:Buffer)=>Promise<ValidatedAccidentPhoto>=validateAccidentPhoto
):Promise<AccidentEvidencePhotoCompletionResult>{
 const p=await requirePending(database,binding,submissionId,trustedInput,photo);
 if(p.kind!=='PENDING')return Object.freeze({kind:'NOT_COMPLETED',preparation:p});
 const e=p.envelope;
 const current=await inspectAccidentEvidenceTestBindingForPhotoFiles(database);
 if(!sameBinding(binding,current) || e.namespaceId!==current.namespaceId)stop('EVIDENCE_PHOTO_COMPLETION_BINDING_MISMATCH');
 const extension=e.mimeType==='image/png'?'png':'jpg';
 const staging=path.win32.join(current.rootPath,`photo-${e.attachmentId}.pending.${extension}`);
 await absent(staging);
 const privacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:e.attachmentId,mimeType:e.mimeType,phase:'PUBLISHED'});
 if(!privacy.photoFileAclVerified || privacy.filePath!==path.win32.join(current.rootPath,`photo-${e.attachmentId}.${extension}`)
  || privacy.byteLength!==e.byteLength)stop('EVIDENCE_PHOTO_COMPLETION_PRIVACY_MISMATCH');
 verifyPreservedAccidentPhoto(photo);
 const original=Buffer.from(photo.bytes),actual=Buffer.alloc(e.byteLength+1);
 let file:Awaited<ReturnType<typeof open>>|undefined;
 try{
  if(original.length!==e.byteLength || createHash('sha256').update(original).digest('hex')!==e.sha256Hex)stop('EVIDENCE_PHOTO_COMPLETION_ORIGINAL_INTEGRITY');
  file=await open(privacy.filePath,'r');
  const before=await file.stat({bigint:true});ordinary(before,e.byteLength);
  if(before.dev!==privacy.device || before.ino!==privacy.inode)stop('EVIDENCE_PHOTO_COMPLETION_OPENED_IDENTITY');
  let used=0;
  while(used<actual.length){const r=await file.read(actual,used,actual.length-used,used);if(r.bytesRead===0)break;used+=r.bytesRead;}
  const after=await file.stat({bigint:true}),named=await lstat(privacy.filePath,{bigint:true});
  if(!stable(before,after) || !stable(after,named) || used!==e.byteLength || !actual.subarray(0,used).equals(original)
   || createHash('sha256').update(actual.subarray(0,used)).digest('hex')!==e.sha256Hex)stop('EVIDENCE_PHOTO_COMPLETION_BYTES_CHANGED');
  const decoded=await validateStoredPhoto(actual.subarray(0,used));
  try{
   if(decoded.mimeType!==e.mimeType || decoded.extension!==extension || decoded.byteLength!==e.byteLength
    || decoded.sha256Hex!==e.sha256Hex || decoded.width!==e.width || decoded.height!==e.height)stop('EVIDENCE_PHOTO_COMPLETION_DECODE_MISMATCH');
  }finally{decoded.bytes.fill(0);}
  // Parent/journal remain locked. Recheck current access and original edit context.
  const again=await requirePending(database,current,submissionId,trustedInput,photo);
  if(again.kind!=='PENDING' || JSON.stringify(again.envelope)!==JSON.stringify(e))stop('EVIDENCE_PHOTO_COMPLETION_PENDING_RECHECK');
  const inserted=await database.query(`INSERT INTO public.incident_accident_attachments(
   id,submission_id,incident_id,namespace_id,created_by_officer_id,caption,mime_type,
   byte_length,sha256_hex,pixel_width,pixel_height,previous_incident_version,change_reason)
   VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6,$7,$8,$9,$10,$11,$12,$13)
   RETURNING id::text AS "attachmentId",submission_id::text AS "submissionId",incident_id::text AS "incidentId",
   namespace_id::text AS "namespaceId",created_by_officer_id::text AS "officerId",previous_incident_version AS "previousVersion",
   incident_version AS "incidentVersion",caption,change_reason AS "changeReason",mime_type AS "mimeType",file_extension AS extension,
   byte_length AS "byteLength",sha256_hex AS "sha256Hex",pixel_width AS width,pixel_height AS height`,
   [e.attachmentId,e.submissionId,e.incidentId,e.namespaceId,e.officerId,e.caption,e.mimeType,
    e.byteLength,e.sha256Hex,e.width,e.height,e.expectedVersion,e.changeReason]);
  const parsed=attachmentSchema.safeParse(inserted.rows[0]);
  if(inserted.rowCount!==1 || inserted.rows.length!==1 || !parsed.success)stop('EVIDENCE_PHOTO_COMPLETION_INSERT_INVALID');
  const a=parsed.data;
  if(a.attachmentId!==e.attachmentId || a.submissionId!==e.submissionId || a.incidentId!==e.incidentId
   || a.namespaceId!==e.namespaceId || a.officerId!==e.officerId || a.previousVersion!==e.expectedVersion
   || a.incidentVersion!==e.expectedVersion+1 || a.caption!==e.caption || a.changeReason!==e.changeReason
   || a.mimeType!==e.mimeType || a.extension!==extension || a.byteLength!==e.byteLength || a.sha256Hex!==e.sha256Hex
   || a.width!==e.width || a.height!==e.height)stop('EVIDENCE_PHOTO_COMPLETION_ATTACHMENT_MISMATCH');
  const receipt:AccidentPhotoCompletedReceipt=Object.freeze(receiptSchema.parse({attachmentId:a.attachmentId,incidentId:a.incidentId,incidentVersion:a.incidentVersion}));
  const updated=await database.query(`UPDATE public.incident_accident_attachment_submissions
   SET state='COMPLETED',response_status=201,response_payload=$2::jsonb WHERE submission_id=$1::uuid AND state='PENDING'
   RETURNING state,response_status AS "responseStatus",response_payload AS "responsePayload",failure_code AS "failureCode"`,[e.submissionId,JSON.stringify(receipt)]);
  const row=updated.rows[0],returned=receiptSchema.safeParse(row?.responsePayload);
  if(updated.rowCount!==1 || updated.rows.length!==1 || row?.state!=='COMPLETED' || row?.responseStatus!==201
   || row?.failureCode!==null || !returned.success || returned.data.attachmentId!==receipt.attachmentId
   || returned.data.incidentId!==receipt.incidentId || returned.data.incidentVersion!==receipt.incidentVersion)stop('EVIDENCE_PHOTO_COMPLETION_RECEIPT_MISMATCH');
  const history=await database.query(`SELECT COUNT(*)::integer AS history_count,
   COUNT(*) FILTER(WHERE h.incident_id=$2::uuid AND h.edited_by_officer_id=$3::uuid AND h.event_type='ACCIDENT_PHOTO_ADDED'
    AND h.change_reason=$4 AND h.previous_version=$5 AND h.new_version=$6 AND h.before_data='{}'::jsonb
    AND h.after_data=(SELECT to_jsonb(a) FROM public.incident_accident_attachments a WHERE a.id=$1::uuid))::integer AS exact_count
   FROM public.incident_accident_attachment_history h WHERE h.attachment_id=$1::uuid`,
   [e.attachmentId,e.incidentId,e.officerId,e.changeReason,e.expectedVersion,receipt.incidentVersion]);
  if(history.rows.length!==1 || history.rowCount!==1 || history.rows[0]?.history_count!==1 || history.rows[0]?.exact_count!==1)stop('EVIDENCE_PHOTO_COMPLETION_HISTORY_MISMATCH');
  const parent=await database.query('SELECT row_version,updated_by_officer_id::text AS actor FROM public.incidents WHERE id=$1::uuid',[e.incidentId]);
  if(parent.rows.length!==1 || parent.rowCount!==1 || parent.rows[0]?.row_version!==receipt.incidentVersion || parent.rows[0]?.actor!==e.officerId)stop('EVIDENCE_PHOTO_COMPLETION_PARENT_MISMATCH');
  const finalPrivacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:e.attachmentId,mimeType:e.mimeType,phase:'PUBLISHED'});
  if(finalPrivacy.filePath!==privacy.filePath || finalPrivacy.device!==before.dev || finalPrivacy.inode!==before.ino
   || finalPrivacy.byteLength!==e.byteLength || !finalPrivacy.photoFileAclVerified)stop('EVIDENCE_PHOTO_COMPLETION_FINAL_PRIVACY');
  await absent(staging);
  const opened=await file.stat({bigint:true});ordinary(opened,e.byteLength);
  const last=await lstat(privacy.filePath,{bigint:true});
  if(!stable(before,opened) || !stable(opened,last))stop('EVIDENCE_PHOTO_COMPLETION_FINAL_FILE_CHANGED');
  verifyPreservedAccidentPhoto(photo);
  if(!sameBinding(current,await inspectAccidentEvidenceTestBindingForPhotoFiles(database)))stop('EVIDENCE_PHOTO_COMPLETION_FINAL_BINDING');
  // Close BEFORE outer COMMIT. Close failure rolls back SQL. Unavoidable later
  // FS/COMMIT race is not claimed atomic against local attackers/power loss.
  return Object.freeze({kind:'COMPLETED',responseStatus:201,responsePayload:receipt,envelope:e,privateFileVerified:true,evidenceStorageEnabled:false});
 }finally{original.fill(0);actual.fill(0);if(file)await file.close();}
}

export async function completePublishedAccidentPhoto(
 lease:AccidentEvidencePhotoSubmissionLease,trustedInput:unknown,photo:ValidatedAccidentPhoto,
 validateStoredPhoto:(bytes:Buffer)=>Promise<ValidatedAccidentPhoto>=validateAccidentPhoto
):Promise<AccidentEvidencePhotoCompletionResult>{
 const binding=await lease.inspectBinding();
 // Only this outer transaction commits; deferred checks see attachment + receipt.
 const result=await lease.transaction(database=>completePublishedAccidentPhotoInSqlScope(database,binding,lease.submissionId,trustedInput,photo,validateStoredPhoto));
 if(!sameBinding(binding,await lease.inspectBinding()))stop('EVIDENCE_PHOTO_COMPLETION_POSTCOMMIT_BINDING_REVIEW');
 return result;
}
