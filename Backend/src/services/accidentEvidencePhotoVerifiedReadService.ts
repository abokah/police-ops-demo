// NEW: Backend/src/services/accidentEvidencePhotoVerifiedReadService.ts
// COMPILE ONLY. Internal bounded VERIFIED original-image read, NO HTTP/routes.
// Live lease.transaction() ONLY: parent lock/current officer SQL authorization
// before private file inspection/open; reauthorize before trusted consumer.
// Scope caller MUST pass req.user actor, never client claims. No token validation
// here. Parent lock held through awaited consumer; assignment writers lock parent.
// Cannot stop privilege changes outside that locking policy or undo sent bytes.
// Uses processing admission BEFORE image-buffer allocation; ACL before open;
// ordinary one-link opened identity/size, bounded EOF read, SHA/full decode,
// named/opened stability, repeated ACL and immutable metadata verification.
// Consumer receives ONLY public metadata plus ephemeral verified original bytes.
// Await consumption fully; do not retain, mutate, log or serialize bytes/descriptors.
// All owned image buffers zeroed on exit; best-effort memory clearing, not secure
// erasure. Admission process-local, not global across backend instances.
// No file/record changes/reservation/receipt reset/permission repair/recovery.
// No public/static paths. Future HTTP requires no-store, nosniff, attachment
// disposition, generic server filename, auth and synthetic tests before mounting.
// Original JPEG/PNG can contain EXIF; authorized originals may disclose metadata.
// Hash/full decode not authenticity, malware scan, chain of custody or encryption.
// No HTTP auth/replay/race/crash/production-readiness claim; uploads disabled.

import {createHash} from 'node:crypto';
import type {BigIntStats} from 'node:fs';
import {open,lstat} from 'node:fs/promises';
import {AccidentPhotoSqlScope,AccidentEvidencePhotoLeaseFailure} from './accidentEvidencePhotoSubmissionLeaseService';
import {authorizeCompletedAccidentPhotoReadInSqlScope,AccidentPhotoPublicMetadata,AccidentPhotoReadAuthorizationResult} from './accidentEvidencePhotoReadAuthorizationService';
import {inspectAccidentEvidencePhotoFilePrivacy} from './accidentEvidencePhotoFilePrivacyService';
import {ACCIDENT_PHOTO_MAX_BYTES,ValidatedAccidentPhoto,acquireAccidentPhotoProcessingSlot,verifyPreservedAccidentPhoto} from './accidentPhotoValidationService';
export type AccidentPhotoVerifiedReadResult=
 |Extract<AccidentPhotoReadAuthorizationResult,{kind:'NOT_FOUND'}>
 |{readonly kind:'VERIFIED_READ';readonly metadata:AccidentPhotoPublicMetadata;readonly byteLength:number;
 readonly privateImageVerified:true;readonly evidenceStorageEnabled:false};
export type AccidentPhotoVerifiedConsumer=(metadata:AccidentPhotoPublicMetadata,bytes:Buffer)=>Promise<void>;
function stop(code:string):never{throw new AccidentEvidencePhotoLeaseFailure(code);}
function ordinary(stat:BigIntStats,size:number):boolean{return stat.isFile() && !stat.isSymbolicLink() && stat.nlink===BigInt(1) && stat.size===BigInt(size);}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
export async function withVerifiedCompletedAccidentPhotoReadInSqlScope(
 database:AccidentPhotoSqlScope,namespaceId:string,trustedInput:unknown,consume:AccidentPhotoVerifiedConsumer
):Promise<AccidentPhotoVerifiedReadResult>{
 if(typeof consume!=='function')stop('EVIDENCE_PHOTO_READ_CONSUMER_INVALID');
 const access=await authorizeCompletedAccidentPhotoReadInSqlScope(database,namespaceId,trustedInput);
 if(access.kind==='NOT_FOUND')return access;
 const descriptor=access.privateDescriptor,size=descriptor.byteLength;
 if(!Number.isInteger(size) || size<1 || size>ACCIDENT_PHOTO_MAX_BYTES)stop('EVIDENCE_PHOTO_READ_SIZE_INVALID');
 const slot=acquireAccidentPhotoProcessingSlot();
 let imageBuffer:Buffer|undefined,decoded:ValidatedAccidentPhoto|undefined;
 try{
  const privacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:descriptor.attachmentId,mimeType:descriptor.mimeType,phase:'PUBLISHED'});
  if(!privacy.photoFileAclVerified || privacy.byteLength!==size)stop('EVIDENCE_PHOTO_READ_PRIVACY_INVALID');
  const file=await open(privacy.filePath,'r');
  try{
   const before=await file.stat({bigint:true});
   if(!ordinary(before,size) || before.dev!==privacy.device || before.ino!==privacy.inode)stop('EVIDENCE_PHOTO_READ_OPEN_IDENTITY_INVALID');
   imageBuffer=Buffer.alloc(size+1);let used=0;
   while(used<imageBuffer.length){const chunk=await file.read(imageBuffer,used,imageBuffer.length-used,null);if(chunk.bytesRead===0)break;used+=chunk.bytesRead;}
   const after=await file.stat({bigint:true}),named=await lstat(privacy.filePath,{bigint:true});
   if(used!==size || !ordinary(after,size) || !stable(before,after) || !stable(after,named)
    || createHash('sha256').update(imageBuffer.subarray(0,used)).digest('hex')!==descriptor.sha256Hex)stop('EVIDENCE_PHOTO_READ_BYTES_CHANGED');
   decoded=await slot.validate(imageBuffer.subarray(0,used));verifyPreservedAccidentPhoto(decoded);
   if(decoded.mimeType!==descriptor.mimeType || decoded.extension!==descriptor.extension || decoded.byteLength!==size
    || decoded.width!==descriptor.width || decoded.height!==descriptor.height || decoded.sha256Hex!==descriptor.sha256Hex)stop('EVIDENCE_PHOTO_READ_DECODE_MISMATCH');
   const again=await authorizeCompletedAccidentPhotoReadInSqlScope(database,namespaceId,trustedInput);
   if(again.kind==='NOT_FOUND')return again;
   if(JSON.stringify(again.metadata)!==JSON.stringify(access.metadata) || JSON.stringify(again.privateDescriptor)!==JSON.stringify(descriptor)
    || JSON.stringify(again.originalReceipt)!==JSON.stringify(access.originalReceipt))stop('EVIDENCE_PHOTO_READ_METADATA_CHANGED');
   const finalPrivacy=await inspectAccidentEvidencePhotoFilePrivacy(database,{attachmentId:descriptor.attachmentId,mimeType:descriptor.mimeType,phase:'PUBLISHED'});
   const last=await file.stat({bigint:true}),lastNamed=await lstat(privacy.filePath,{bigint:true});
   if(!finalPrivacy.photoFileAclVerified || finalPrivacy.filePath!==privacy.filePath || finalPrivacy.device!==before.dev
    || finalPrivacy.inode!==before.ino || finalPrivacy.byteLength!==size || !ordinary(last,size) || !stable(before,last) || !stable(last,lastNamed))stop('EVIDENCE_PHOTO_READ_FINAL_IDENTITY_CHANGED');
   // Final current-role/access statement after waiting for second ACL inspection.
   const finalAccess=await authorizeCompletedAccidentPhotoReadInSqlScope(database,namespaceId,trustedInput);
   if(finalAccess.kind==='NOT_FOUND')return finalAccess;
   if(JSON.stringify(finalAccess.metadata)!==JSON.stringify(access.metadata)
    || JSON.stringify(finalAccess.privateDescriptor)!==JSON.stringify(descriptor))stop('EVIDENCE_PHOTO_READ_FINAL_METADATA_CHANGED');
   verifyPreservedAccidentPhoto(decoded);
   await consume(access.metadata,decoded.bytes);
   verifyPreservedAccidentPhoto(decoded); // trusted consumer must not mutate originals
   return Object.freeze({kind:'VERIFIED_READ',metadata:access.metadata,byteLength:size,privateImageVerified:true,evidenceStorageEnabled:false});
  }finally{await file.close();}
 }catch(e){
  if(e instanceof AccidentEvidencePhotoLeaseFailure)throw e;
  throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_VERIFIED_READ_STOPPED'); // explicit terminal branch; never propagate native paths/decoder/raw errors
 }finally{imageBuffer?.fill(0);decoded?.bytes.fill(0);slot.release();}
}
