// NEW Backend/src/routes/accidentPhotoReadRoutes.ts
// UNMOUNTED FOUNDATION. Compile/test in isolated loopback server before app.ts.
// Intended mount /api/v1/accident-photos
// GET /:incidentId/:attachmentId        public-only metadata, NOT file verification
// GET /:incidentId/:attachmentId/file   verified original, attachment download
// GET only. No upload/save/replay/list/mutation, static root, redirect or public URL.
// requireAuth verifies OFFICER tokens and current role. Actor ONLY from req.user.
// Preliminary access before discovering reference; recheck after parent lock.
// Serving consumer awaits response finish before its ephemeral buffer is zeroed.
// Bounded 15-second transport wait; not proof of client receipt or race immunity.
// Original downloads may retain embedded metadata: this is NOT an EXIF-stripped preview.
// Test-only storage policy persists; no real police photos over LAN HTTP.
import {Router,Response} from 'express';
import {z} from 'zod';
import {db} from '../config/db';
import {AuthenticatedRequest,requireAuth} from '../middleware/auth';
import {withAccidentEvidencePhotoReadLease,AccidentEvidencePhotoLeaseFailure} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {authorizeCompletedAccidentPhotoReadInSqlScope} from '../services/accidentEvidencePhotoReadAuthorizationService';
import {withVerifiedCompletedAccidentPhotoReadInSqlScope} from '../services/accidentEvidencePhotoVerifiedReadService';
const router=Router();
const uuid=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const identifiers=z.object({incidentId:uuid,attachmentId:uuid,officerId:uuid}).strict();
const notFound={message:'Incident or photo not found.'};
router.use((_req,res,next)=>{
 res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Pragma','no-cache');
 res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Accept-Ranges','none');next();
});
router.use(requireAuth);
router.all(['/:incidentId/:attachmentId','/:incidentId/:attachmentId/file'],(req,res,next)=>{
 if(req.method!=='GET'){res.setHeader('Allow','GET');res.status(405).json({message:'Photo reads support GET only. Uploads remain disabled.'});return;}next();
});
// Await native finish, never merely res.end() queuing mutable bytes. No copies.
async function send(res:Response,status:number,type:string,bytes:Buffer):Promise<void>{
 if(res.destroyed || res.writableEnded)throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_HTTP_RESPONSE_CLOSED');
 await new Promise<void>((resolve,reject)=>{
  let settled=false;
  const cleanup=()=>{clearTimeout(timer);res.off('finish',finished);res.off('close',closed);res.off('error',failed);};
  const finished=()=>{if(settled)return;settled=true;cleanup();resolve();};
  const failed=()=>{if(settled)return;settled=true;cleanup();reject(new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_HTTP_TRANSFER_STOPPED'));};
  const closed=()=>{if(res.writableFinished)finished();else failed();};
  const timer=setTimeout(()=>{failed();res.destroy();},15000);
  res.once('finish',finished);res.once('close',closed);res.once('error',failed);
  try{res.statusCode=status;res.setHeader('Content-Type',type);res.setHeader('Content-Length',String(bytes.length));res.end(bytes);}catch{failed();res.destroy();}
 });
}
async function json(res:Response,status:number,value:unknown):Promise<void>{
 // Raw end bypasses Express conditional freshness/automatic ETag generation.
 const bytes=Buffer.from(JSON.stringify(value),'utf8');await send(res,status,'application/json; charset=utf-8',bytes);
}
async function read(req:AuthenticatedRequest,res:Response,file:boolean):Promise<void>{
 try{
  if(!req.user){await json(res,401,{message:'Missing bearer token'});return;}
  const parsed=identifiers.safeParse({incidentId:req.params.incidentId,attachmentId:req.params.attachmentId,officerId:req.user.userId});
  if(!parsed.success){await json(res,400,{message:'Valid incident and photo identifiers are required.'});return;}
  if(Object.keys(req.query).length || (req.body && Object.keys(req.body).length) || req.headers.range || req.headers['if-range']){
   await json(res,400,{message:'Photo reads do not accept query/body overrides or range requests.'});return;
  }
  const input=parsed.data;
  // Query actual role, reporter and active assignment before any photo reference.
  const access=await db.query(`SELECT i.id FROM public.incidents i JOIN public.officers o ON o.id=$2::uuid
   WHERE i.id=$1::uuid AND (o.role='ADMIN' OR i.reported_by_officer_id=o.id OR EXISTS (
    SELECT 1 FROM public.incident_assignments a WHERE a.incident_id=i.id AND a.officer_id=o.id AND a.revoked_at IS NULL))`,[input.incidentId,input.officerId]);
  if(access.rows.length!==1){await json(res,404,notFound);return;}
  const selected=await db.query(`SELECT s.submission_id::text AS reference FROM public.incident_accident_attachments a
   JOIN public.incident_accident_attachment_submissions s ON s.submission_id=a.submission_id AND s.attachment_id=a.id
   WHERE a.id=$2::uuid AND a.incident_id=$1::uuid AND s.incident_id=a.incident_id AND s.namespace_id=a.namespace_id
   AND s.state='COMPLETED' AND s.response_status=201`,[input.incidentId,input.attachmentId]);
  if(selected.rows.length!==1){await json(res,404,notFound);return;}
  const reference=uuid.safeParse(selected.rows[0]?.reference);
  if(!reference.success)throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_HTTP_REFERENCE_INVALID');
  const submissionId=reference.data;
  await withAccidentEvidencePhotoReadLease(db,submissionId,async lease=>{
   const binding=await lease.inspectBinding();
   await lease.transaction(async d=>{
    if(!file){
     const candidate=await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input);
     if(candidate.kind==='NOT_FOUND'){await json(res,404,notFound);return;}
     await json(res,200,{attachment:candidate.metadata,currentIncidentVersion:candidate.currentIncidentVersion,privateImageVerified:false});return;
    }
    const result=await withVerifiedCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input,async(metadata,bytes)=>{
     const ext=metadata.mimeType==='image/png'?'png':'jpg';
     res.setHeader('Content-Disposition',`attachment; filename="accident-photo-${metadata.attachmentId}.${ext}"`);
     res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
     await send(res,200,metadata.mimeType,bytes);
    });
    if(result.kind==='NOT_FOUND')await json(res,404,notFound);
   });
  });
 }catch(error){
  // Operator diagnostic only: a constrained library code, never raw error text,
  // tokens, request paths, IDs, hashes, descriptors, headers or SQL. HTTP body unchanged.
  const diagnostic=error instanceof EvidenceStorageConfigurationFailure
   && /^EVIDENCE_[A-Z_]{1,120}$/.test(error.code) ? error.code : 'PHOTO_HTTP_OTHER_REFUSAL';
  console.error(`PhotoReadRefusalCode=${diagnostic}`);
  if(res.headersSent || res.writableEnded || res.destroyed){if(!res.writableFinished)res.destroy();return;}
  try{await json(res,503,{message:'Private photo read is temporarily unavailable. No file or receipt changes were requested.'});}catch{res.destroy();}
 }
}
router.get('/:incidentId/:attachmentId',async(req:AuthenticatedRequest,res:Response)=>{await read(req,res,false);});
router.get('/:incidentId/:attachmentId/file',async(req:AuthenticatedRequest,res:Response)=>{await read(req,res,true);});
export default router;
