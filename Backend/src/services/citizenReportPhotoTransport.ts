// CITIZEN_REPORT_PHOTOS_MVP_V1. Auth callback BEFORE parsing; shared bounded decoder slot.
import type { Request,Response } from 'express';
import multer from 'multer';
import { acquireAccidentPhotoProcessingSlot } from './accidentPhotoValidationService';
import type { ValidatedAccidentPhoto } from './accidentPhotoValidationService';
import { CitizenPhotoFailure,PHOTO_MAX_BYTES,photoEnvelopeSchema } from './citizenReportPhotoContract';
import type { PhotoEnvelope } from './citizenReportPhotoContract';
export async function receiveCitizenPhoto<T>(req:Request,res:Response,authorize:()=>Promise<void>,consume:(e:PhotoEnvelope,p:ValidatedAccidentPhoto,check:()=>void)=>Promise<T>):Promise<T>{
 await authorize();
 if(req.method!=='POST'||!req.is('multipart/form-data'))throw new CitizenPhotoFailure('CITIZEN_PHOTO_MULTIPART_REQUIRED',415);
 if(req.aborted||req.destroyed||req.readableEnded||req.readableFlowing===true||res.destroyed||res.writableEnded)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REQUEST_UNAVAILABLE',400);
 const max=PHOTO_MAX_BYTES+65536,length=req.headers['content-length'];
 if(length!==undefined&&(typeof length!=='string'||!/^[1-9][0-9]{0,9}$/.test(length)||Number(length)>max))throw new CitizenPhotoFailure('CITIZEN_PHOTO_REQUEST_SIZE',413);
 const slot=acquireAccidentPhotoProcessingSlot();let pending=false,closed=false,stopped:CitizenPhotoFailure|undefined,rejectParser:((e:CitizenPhotoFailure)=>void)|undefined,total=0;
 let photo:ValidatedAccidentPhoto|undefined,timer:ReturnType<typeof setTimeout>|undefined;
 const release=()=>{if(closed&&!pending)slot.release();};
 const stop=(code:string)=>{if(!stopped)stopped=new CitizenPhotoFailure(code,400);req.destroy();rejectParser?.(stopped);};
 const abort=()=>stop('CITIZEN_PHOTO_STREAM_ABORTED'),error=()=>stop('CITIZEN_PHOTO_STREAM_FAILED'),responseClose=()=>{if(!res.writableFinished)abort();};
 const data=(chunk:unknown)=>{if(!Buffer.isBuffer(chunk)){abort();return;}total+=chunk.length;if(total>max)stop('CITIZEN_PHOTO_STREAM_LIMIT');};
 const check=()=>{if(stopped)throw stopped;if(req.aborted||!req.complete||res.destroyed||res.writableEnded)throw new CitizenPhotoFailure('CITIZEN_PHOTO_REQUEST_UNAVAILABLE',400);};
 try{
  req.pause();req.on('aborted',abort);req.on('error',error);res.on('close',responseClose);req.on('data',data);
  timer=setTimeout(()=>stop('CITIZEN_PHOTO_STREAM_TIMEOUT'),30000);timer.unref();
  const parse=multer({storage:multer.memoryStorage(),limits:{fileSize:PHOTO_MAX_BYTES,files:1,fields:1,parts:3,fieldNameSize:32,fieldSize:2048,headerPairs:32},fileFilter:(_r,file,cb)=>{if(file.fieldname!=='photo'||!['image/jpeg','image/png'].includes(file.mimetype)){cb(new CitizenPhotoFailure('CITIZEN_PHOTO_MEDIA_CLAIM',415));return;}cb(null,true);}}).single('photo');
  await new Promise<void>((resolve,reject)=>{let settled=false;const rejectOnce=(e:CitizenPhotoFailure)=>{if(!settled){settled=true;reject(e);}};rejectParser=rejectOnce;pending=true;
   try{parse(req,res,(e:unknown)=>{pending=false;release();if(stopped){rejectOnce(stopped);return;}if(e){rejectOnce(e instanceof CitizenPhotoFailure?e:new CitizenPhotoFailure('CITIZEN_PHOTO_MULTIPART_REJECTED',e instanceof multer.MulterError&&e.code==='LIMIT_FILE_SIZE'?413:400));return;}if(!settled){settled=true;resolve();}});}catch{stop('CITIZEN_PHOTO_PARSER_UNCONFIRMED');}
  });
  rejectParser=undefined;if(timer){clearTimeout(timer);timer=undefined;}req.removeListener('data',data);check();
  if(!req.body||Object.keys(req.body).length!==1||typeof req.body.envelope!=='string')throw new CitizenPhotoFailure('CITIZEN_PHOTO_FIELDS_INVALID',400);
  let raw:unknown;try{raw=JSON.parse(req.body.envelope);}catch{throw new CitizenPhotoFailure('CITIZEN_PHOTO_FIELDS_INVALID',400);}
  const envelope=photoEnvelopeSchema.safeParse(raw),file=req.file;
  if(!envelope.success||!file||file.fieldname!=='photo'||!Buffer.isBuffer(file.buffer)||file.size!==file.buffer.length||file.buffer.length<1||file.buffer.length>PHOTO_MAX_BYTES)throw new CitizenPhotoFailure('CITIZEN_PHOTO_FIELDS_INVALID',400);
  photo=await slot.validate(file.buffer);check();
  if(photo.mimeType!==file.mimetype)throw new CitizenPhotoFailure('CITIZEN_PHOTO_MEDIA_MISMATCH',415);
  const result=await consume(envelope.data,photo,check);check();return result;
 }finally{
  if(timer)clearTimeout(timer);req.removeListener('data',data);req.removeListener('aborted',abort);req.removeListener('error',error);res.removeListener('close',responseClose);rejectParser=undefined;closed=true;release();
  if(!pending){req.file?.buffer?.fill(0);photo?.bytes.fill(0);delete req.file;req.body=undefined;}
 }
}
