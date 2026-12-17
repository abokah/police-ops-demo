// ONLINE SHOWCASE ONLY; no operational evidence or automatic recovery.
import {Router} from 'express';
import {z} from 'zod';
import {db} from '../config/db';
import {requireAuth,AuthenticatedRequest} from '../middleware/auth';
import {withAccidentPhotoMultipart,AccidentPhotoMultipartFailure} from '../services/accidentPhotoMultipartService';
import {AccidentPhotoUploadRequestFailure,buildAccidentPhotoUploadJournalInput} from '../services/accidentPhotoUploadRequestService';
import {AccidentPhotoUploadAccessFailure,AccidentPhotoUploadAccessRefused,requireAccidentPhotoUploadReceptionInSqlScope} from '../services/accidentPhotoUploadAccessService';
import {AccidentPhotoValidationFailure} from '../services/accidentPhotoValidationService';
import {withAccidentEvidencePhotoSubmissionLease} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {prepareAccidentPhotoJournal} from '../services/accidentEvidencePhotoJournalService';
import {stageAccidentPhotoForSubmission} from '../services/accidentEvidencePhotoFileStoreService';
import {publishStagedAccidentPhoto} from '../services/accidentEvidencePhotoPublicationService';
import {completePublishedAccidentPhoto} from '../services/accidentEvidencePhotoCompletionService';
const router=Router(),DEMO='DEMO - accident photo showcase';
const id=z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(v=>v!=='00000000-0000-0000-0000-000000000000');
const enabled=()=>process.env.ACCIDENT_PHOTO_UPLOADS_ENABLED==='SHOWCASE_ONLY';
class Refusal extends Error{constructor(public status:number,public message:string){super(message);}}
async function access(incidentId:string,officerId:string){
 const c=await db.connect();let open=false,discard=false;
 try{await c.query('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');open=true;await c.query("SET LOCAL statement_timeout='5s'");
  await requireAccidentPhotoUploadReceptionInSqlScope({async query(sql,values){const r=await c.query(sql,[...(values??[])]);return{rows:r.rows,rowCount:r.rowCount};}},{incidentId,officerId});
 }finally{if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}c.release(discard);if(discard)throw new Refusal(503,'Photo access unavailable.');}
}
function identities(req:AuthenticatedRequest){
 if(!req.user)throw new Refusal(401,'Missing bearer token');
 const v=z.object({incidentId:id,officerId:id}).strict().safeParse({incidentId:req.params.incidentId,officerId:req.user.userId});
 if(!v.success)throw new Refusal(400,'Valid incident and officer identifiers required.');return v.data;
}
router.use((_req,res,next)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');next();});
router.use(requireAuth);
router.get('/:incidentId',async(req:AuthenticatedRequest,res)=>{try{
 const v=identities(req);await access(v.incidentId,v.officerId);
 const p=z.object({limit:z.coerce.number().int().min(1).max(20).default(20),offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict().safeParse(req.query);
 if(!p.success)throw new Refusal(400,'Invalid photo pagination.');
 const r=await db.query('SELECT a.id::text AS "attachmentId",a.caption,a.mime_type AS "mimeType",a.byte_length AS "byteLength",a.pixel_width AS width,a.pixel_height AS height,a.incident_version AS "incidentVersion" '
 +'FROM public.incident_accident_attachments a JOIN public.incident_accident_attachment_submissions s ON s.submission_id=a.submission_id AND s.attachment_id=a.id AND s.namespace_id=a.namespace_id '
 +'WHERE a.incident_id=$1::uuid AND s.state=\'COMPLETED\' AND s.response_status=201 AND EXISTS '
 +'(SELECT 1 FROM public.incidents i JOIN public.officers o ON o.id=$2::uuid WHERE i.id=a.incident_id AND (o.role=\'ADMIN\' OR i.reported_by_officer_id=o.id OR EXISTS '
 +'(SELECT 1 FROM public.incident_assignments x WHERE x.incident_id=i.id AND x.officer_id=o.id AND x.revoked_at IS NULL))) '
 +'ORDER BY a.created_at DESC,a.id DESC LIMIT $3 OFFSET $4',[v.incidentId,v.officerId,p.data.limit+1,p.data.offset]);
 await access(v.incidentId,v.officerId);res.json({items:r.rows.slice(0,p.data.limit),hasMore:r.rows.length>p.data.limit,limit:p.data.limit,offset:p.data.offset,uploadsEnabled:enabled(),demoTitle:DEMO});
 }catch(e:unknown){const status=e instanceof Refusal?e.status:e instanceof AccidentPhotoUploadAccessRefused?404:e instanceof AccidentPhotoUploadAccessFailure?e.httpStatus:503;res.status(status).json({message:status===404?'Incident not found.':'Could not load photos.'});}});
router.post('/:incidentId',async(req:AuthenticatedRequest,res)=>{
 let attempted=false;try{
 const v=identities(req);if(Object.keys(req.query).length)throw new Refusal(400,'Uploads do not accept query overrides.');
 const result=await withAccidentPhotoMultipart(req,res,async()=>{
  await access(v.incidentId,v.officerId);if(!enabled())throw new Refusal(503,'Photo showcase uploads are disabled.');
  const r=await db.query('SELECT current_database() AS database_name,i.title,i.incident_type FROM public.incidents i WHERE i.id=$1::uuid',[v.incidentId]);
  if(r.rows[0]?.database_name!=='police_app_rebuild_012_test'||r.rows[0]?.title!==DEMO||r.rows[0]?.incident_type!=='ACCIDENT')throw new Refusal(409,'Use the separate ACCIDENT photo showcase fixture only.');
 },async input=>{
  const trusted=buildAccidentPhotoUploadJournalInput(v.incidentId,v.officerId,input.request);
  return await withAccidentEvidencePhotoSubmissionLease(db,input.request.submissionId,async lease=>{
   await lease.transaction(async d=>{await requireAccidentPhotoUploadReceptionInSqlScope(d,v);const r=await d.query('SELECT title,incident_type FROM public.incidents WHERE id=$1::uuid FOR UPDATE',[v.incidentId]);if(r.rows[0]?.title!==DEMO||r.rows[0]?.incident_type!=='ACCIDENT')throw new Refusal(409,'Photo fixture changed.');});
   attempted=true;const p=await prepareAccidentPhotoJournal(lease,trusted,input.photo);
   if(p.kind==='REFUSED')return{status:p.httpStatus,payload:{message:p.message,code:p.code,outcomeMayBeUnknown:false}};
   if(p.kind==='REPLAY_CANDIDATE')return{status:409,payload:{message:'Original reference is terminal. Review saved photos; automatic replay is not implemented.',code:'PHOTO_REFERENCE_ALREADY_TERMINAL',outcomeMayBeUnknown:true}};
   if(!p.created)return{status:409,payload:{message:'Original reference is PENDING. Leave files/receipts unchanged for operator review.',code:'PHOTO_PENDING_REVIEW',outcomeMayBeUnknown:true}};
   const staged=await stageAccidentPhotoForSubmission(lease,trusted,input.photo);if(staged.kind!=='STAGED_PENDING')throw new Error('STAGING_STOPPED');
   const published=await publishStagedAccidentPhoto(lease,trusted,input.photo);if(published.kind!=='PUBLISHED_PENDING')throw new Error('PUBLICATION_STOPPED');
   // Completion must reuse the held admission, never request a second slot.
   const complete=await completePublishedAccidentPhoto(lease,trusted,input.photo,input.validateStoredPhoto);if(complete.kind!=='COMPLETED')throw new Error('COMPLETION_STOPPED');
   return{status:201,payload:{...complete.responsePayload,submissionId:input.request.submissionId}};
  });
 });if(!res.destroyed&&!res.headersSent)res.status(result.status).json(result.payload);
 }catch(e:unknown){if(res.destroyed||res.headersSent||res.writableEnded)return;
 let status=503,message='Photo operation stopped. Keep the original reference; check photos. Do not retry, reset receipts or delete anything.';
 if(!attempted){if(e instanceof Refusal){status=e.status;message=e.message;}else if(e instanceof AccidentPhotoUploadAccessRefused){status=404;message='Incident not found.';}
 else if(e instanceof AccidentPhotoMultipartFailure||e instanceof AccidentPhotoUploadRequestFailure||e instanceof AccidentPhotoUploadAccessFailure||e instanceof AccidentPhotoValidationFailure){status=e.httpStatus;message=e.message;}}
 res.status(status).json({message,outcomeMayBeUnknown:attempted});}
});export default router;
