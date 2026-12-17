// CITIZEN_REPORT_PHOTOS_MVP_V1. Mounted beneath the existing citizen report middleware.
import { Router,Response } from 'express';
import { z } from 'zod';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { CitizenPhotoFailure } from '../services/citizenReportPhotoContract';
import { authorizeCitizenPhoto,saveCitizenPhoto,listCitizenPhotos,recoverCitizenPhoto,withCitizenPhotoScope,readCitizenPhotoInScope } from '../services/citizenReportPhotoService';
import { receiveCitizenPhoto } from '../services/citizenReportPhotoTransport';
import { acquireAccidentPhotoProcessingSlot,AccidentPhotoValidationFailure } from '../services/accidentPhotoValidationService';
const router=Router({mergeParams:true}),uuid=z.string().uuid();
router.use((req,res,next)=>{res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Accept-Ranges','none');if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');res.status(405).end();return;}next();});
function ids(req:CitizenAuthenticatedRequest){const actor=uuid.safeParse(req.citizen?.citizenId),report=uuid.safeParse(req.params.reportId);if(!actor.success)throw new CitizenPhotoFailure('CITIZEN_PHOTO_LOGIN_REQUIRED',401);if(!report.success)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REFERENCE_INVALID',400);if(Object.keys(req.query).length||req.headers.range||req.headers['if-range'])throw new CitizenPhotoFailure('CITIZEN_PHOTO_READ_OPTIONS_INVALID',400);return {actor:actor.data,reportId:report.data};}
function json(res:Response,status:number,value:unknown){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));}
function fail(res:Response,e:unknown){if(res.destroyed||res.writableEnded||res.headersSent){if(!res.writableFinished)res.destroy();return;}const status=e instanceof CitizenPhotoFailure?e.status:e instanceof AccidentPhotoValidationFailure?e.httpStatus:503;const code=e instanceof CitizenPhotoFailure?e.code:e instanceof AccidentPhotoValidationFailure?'CITIZEN_PHOTO_'+e.code:'CITIZEN_PHOTO_OUTCOME_UNCONFIRMED';json(res,status,{code,message:'Photo action not confirmed. Keep the saved reference and original staged bytes. Check delivery before any explicit same-reference retry.'});}
async function sendFile(res:Response,mime:string,bytes:Buffer){
 await new Promise<void>((resolve,reject)=>{let done=false;const finish=()=>{if(done)return;done=true;cleanup();resolve();},failure=()=>{if(done)return;done=true;cleanup();reject(new CitizenPhotoFailure('CITIZEN_PHOTO_TRANSFER_UNCONFIRMED'));},close=()=>{if(res.writableFinished)finish();else failure();};const timer=setTimeout(()=>{failure();res.destroy();},15000);const cleanup=()=>{clearTimeout(timer);res.off('finish',finish);res.off('close',close);res.off('error',failure);};res.once('finish',finish);res.once('close',close);res.once('error',failure);try{res.statusCode=200;res.setHeader('Content-Type',mime);res.setHeader('Content-Length',String(bytes.length));res.end(bytes);}catch{failure();res.destroy();}});
}
router.get('/',async(req:CitizenAuthenticatedRequest,res)=>{try{const i=ids(req);json(res,200,{attachments:await listCitizenPhotos(i.actor,i.reportId)});}catch(e){fail(res,e);}});
router.get('/uploads/:submissionId',async(req:CitizenAuthenticatedRequest,res)=>{try{const i=ids(req),id=uuid.safeParse(req.params.submissionId);if(!id.success)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REFERENCE_INVALID',400);json(res,200,{attachment:await recoverCitizenPhoto(i.actor,i.reportId,id.data)});}catch(e){fail(res,e);}});
router.post('/',async(req:CitizenAuthenticatedRequest,res)=>{try{
 const i=ids(req);const result=await receiveCitizenPhoto(req,res,()=>authorizeCitizenPhoto(i.actor,i.reportId),async(e,p,check)=>{if(e.reportId!==i.reportId)throw new CitizenPhotoFailure('CITIZEN_PHOTO_PARENT_MISMATCH',409);return saveCitizenPhoto(i.actor,e,p,check);});
 res.setHeader('X-Citizen-Photo-Reference',result.attachment.submissionId);res.setHeader('X-Citizen-Photo-Replayed',result.replayed?'true':'false');json(res,201,{attachment:result.attachment});
 }catch(e){fail(res,e);}});
router.get('/:attachmentId/file',async(req:CitizenAuthenticatedRequest,res)=>{let bytes:Buffer|undefined,validated:Buffer|undefined;let slot:ReturnType<typeof acquireAccidentPhotoProcessingSlot>|undefined;
 try{const i=ids(req),id=uuid.safeParse(req.params.attachmentId);if(!id.success)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REFERENCE_INVALID',400);
  await authorizeCitizenPhoto(i.actor,i.reportId);slot=acquireAccidentPhotoProcessingSlot();
  await withCitizenPhotoScope(i.actor,i.reportId,false,async c=>{const result=await readCitizenPhotoInScope(c,i.actor,i.reportId,id.data);bytes=result.bytes;const checked=await slot!.validate(bytes);validated=checked.bytes;
   if(checked.sha256Hex!==result.attachment.sha256Hex||checked.byteLength!==result.attachment.byteLength||checked.mimeType!==result.attachment.mimeType||checked.width!==result.attachment.width||checked.height!==result.attachment.height)throw new CitizenPhotoFailure('CITIZEN_PHOTO_STORED_BYTES_INVALID');
   res.setHeader('X-Citizen-Photo-SHA256',checked.sha256Hex);res.setHeader('Content-Disposition','attachment; filename="citizen-report-photo.'+checked.extension+'"');res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");await sendFile(res,checked.mimeType,checked.bytes);
  });
 }catch(e){fail(res,e);}finally{validated?.fill(0);bytes?.fill(0);slot?.release();}
});
export default router;
