// CITIZEN_REPORT_PHOTOS_MVP_V1. Isolated DB bytes, NOT officer evidence storage.
import { randomUUID,createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { CitizenPhotoFailure,samePhotoEnvelope } from './citizenReportPhotoContract';
import type { PhotoEnvelope } from './citizenReportPhotoContract';
import { verifyPreservedAccidentPhoto } from './accidentPhotoValidationService';
import type { ValidatedAccidentPhoto } from './accidentPhotoValidationService';
const columns='m.id,m.report_id,m.submission_id,m.mime_type,m.byte_length,m.sha256_hex,m.width,m.height,m.recorded_at';
function dto(r:Record<string,any>){return {attachmentId:r.id,reportId:r.report_id,submissionId:r.submission_id,mimeType:r.mime_type,byteLength:r.byte_length,sha256Hex:r.sha256_hex,width:r.width,height:r.height,recordedAt:new Date(r.recorded_at).toISOString()};}
export async function authorizeCitizenPhoto(actor:string,reportId:string){
 const q=await db.query('SELECT current_database() AS scope FROM public.citizen_reports r JOIN public.citizen_accounts a ON a.id=r.citizen_user_id AND a.active=TRUE WHERE r.id=$1::uuid AND a.id=$2::uuid',[reportId,actor]);
 if(q.rowCount!==1)throw new CitizenPhotoFailure('CITIZEN_PHOTO_NOT_FOUND',404);
 if(q.rows[0].scope!=='police_app_rebuild_012_test')throw new CitizenPhotoFailure('CITIZEN_PHOTO_TEST_DATABASE_REQUIRED');
}
export async function withCitizenPhotoScope<T>(actor:string,reportId:string,write:boolean,fn:(c:PoolClient,status:string)=>Promise<T>):Promise<T>{
 const c=await db.connect();let open=false,discard=false;
 try{
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');open=true;
  await c.query("SET LOCAL lock_timeout='3s'");await c.query("SET LOCAL statement_timeout='15s'");
  const scope=await c.query('SELECT current_database() AS name');if(scope.rows[0]?.name!=='police_app_rebuild_012_test')throw new CitizenPhotoFailure('CITIZEN_PHOTO_TEST_DATABASE_REQUIRED');
  const a=await c.query('SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE '+(write?'FOR UPDATE':'FOR SHARE'),[actor]);
  if(a.rowCount!==1)throw new CitizenPhotoFailure('CITIZEN_PHOTO_NOT_FOUND',404);
  const r=await c.query('SELECT status FROM public.citizen_reports WHERE id=$1::uuid AND citizen_user_id=$2::uuid '+(write?'FOR UPDATE':'FOR SHARE'),[reportId,actor]);
  if(r.rowCount!==1)throw new CitizenPhotoFailure('CITIZEN_PHOTO_NOT_FOUND',404);
  const value=await fn(c,r.rows[0].status);await c.query('COMMIT');open=false;return value;
 }catch(e){if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}throw e;}
 finally{c.release(discard);}
}
export async function saveCitizenPhoto(actor:string,envelope:PhotoEnvelope,photo:ValidatedAccidentPhoto,checkConnection:()=>void){
 verifyPreservedAccidentPhoto(photo);
 if(photo.sha256Hex!==envelope.sha256Hex||photo.byteLength!==envelope.byteLength||photo.mimeType!==envelope.mimeType)throw new CitizenPhotoFailure('CITIZEN_PHOTO_ENVELOPE_MISMATCH',409);
 return withCitizenPhotoScope(actor,envelope.reportId,true,async(c,status)=>{
  const old=await c.query('SELECT '+columns+' FROM public.citizen_report_attachments m JOIN public.citizen_report_attachment_bytes b ON b.attachment_id=m.id WHERE m.citizen_id=$1::uuid AND m.submission_id=$2::uuid',[actor,envelope.submissionId]);
  if(old.rowCount){const saved=dto(old.rows[0]);if(!samePhotoEnvelope(envelope,saved))throw new CitizenPhotoFailure('CITIZEN_PHOTO_REFERENCE_CONFLICT',409);checkConnection();return {attachment:saved,replayed:true};}
  if(status!=='SUBMITTED')throw new CitizenPhotoFailure('CITIZEN_PHOTO_FRESH_UPLOAD_STATUS',409);
  const count=await c.query('SELECT count(*)::integer AS n FROM public.citizen_report_attachments WHERE report_id=$1::uuid',[envelope.reportId]);
  if(count.rows[0].n>=3)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REPORT_LIMIT',409);
  checkConnection();verifyPreservedAccidentPhoto(photo);
  const id=randomUUID();await c.query('INSERT INTO public.citizen_report_attachments (id,report_id,citizen_id,submission_id,mime_type,byte_length,sha256_hex,width,height) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6,$7,$8,$9)',[id,envelope.reportId,actor,envelope.submissionId,photo.mimeType,photo.byteLength,photo.sha256Hex,photo.width,photo.height]);
  await c.query('INSERT INTO public.citizen_report_attachment_bytes (attachment_id,content) VALUES ($1::uuid,$2)',[id,photo.bytes]);
  const saved=await c.query('SELECT '+columns+' FROM public.citizen_report_attachments m WHERE m.id=$1::uuid',[id]);
  checkConnection();return {attachment:dto(saved.rows[0]),replayed:false};
 });
}
export async function listCitizenPhotos(actor:string,reportId:string){return withCitizenPhotoScope(actor,reportId,false,async c=>{
 const q=await c.query('SELECT '+columns+' FROM public.citizen_report_attachments m JOIN public.citizen_report_attachment_bytes b ON b.attachment_id=m.id WHERE m.report_id=$1::uuid AND m.citizen_id=$2::uuid ORDER BY m.recorded_at DESC,m.id DESC LIMIT 4',[reportId,actor]);
 if(q.rows.length>3)throw new CitizenPhotoFailure('CITIZEN_PHOTO_UNEXPECTED_COUNT');return q.rows.map(dto);
});}
export async function recoverCitizenPhoto(actor:string,reportId:string,submissionId:string){return withCitizenPhotoScope(actor,reportId,false,async c=>{
 const q=await c.query('SELECT '+columns+' FROM public.citizen_report_attachments m JOIN public.citizen_report_attachment_bytes b ON b.attachment_id=m.id WHERE m.report_id=$1::uuid AND m.citizen_id=$2::uuid AND m.submission_id=$3::uuid',[reportId,actor,submissionId]);
 if(q.rowCount!==1)throw new CitizenPhotoFailure('CITIZEN_PHOTO_RECEIPT_NOT_FOUND',404);return q.rows.map(dto)[0];
});}
export async function readCitizenPhotoInScope(c:PoolClient,actor:string,reportId:string,attachmentId:string){
 const q=await c.query('SELECT '+columns+',b.content FROM public.citizen_report_attachments m JOIN public.citizen_report_attachment_bytes b ON b.attachment_id=m.id WHERE m.id=$1::uuid AND m.report_id=$2::uuid AND m.citizen_id=$3::uuid',[attachmentId,reportId,actor]);
 if(q.rowCount!==1)throw new CitizenPhotoFailure('CITIZEN_PHOTO_NOT_FOUND',404);
 const row=q.rows[0],bytes=row.content;if(!Buffer.isBuffer(bytes)||bytes.length!==row.byte_length||createHash('sha256').update(bytes).digest('hex')!==row.sha256_hex)throw new CitizenPhotoFailure('CITIZEN_PHOTO_STORED_BYTES_INVALID');
 return {attachment:dto(row),bytes};
}
