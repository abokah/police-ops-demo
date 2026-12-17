
// CITIZEN_REPORT_JOURNEY_MVP_V1. Current owner + active account on every read.
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { createCitizenReportController } from '../controllers/citizenReportController';
import { reportColumns } from '../services/citizenReportService';
import type { QueryResult } from 'pg';
import { assertDeploymentScope } from '../services/deploymentScope';
import { reviewedPhotoRouter } from '../services/betaPhotoPolicy';
const router=Router();router.use(requireCitizenAuth);
router.use(async(req:CitizenAuthenticatedRequest,res,next)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');
 if(!req.citizen){res.status(401).json({message:'Citizen login required.'});return;}
 try{const reviewedReportRouteClient=await db.connect();
let reviewedReportRouteDeployment:Awaited<ReturnType<typeof assertDeploymentScope>>;
let a:QueryResult;
try{
 reviewedReportRouteDeployment=await assertDeploymentScope(reviewedReportRouteClient);
 a=await reviewedReportRouteClient.query('SELECT id,current_database() AS database_name FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE',[req.citizen.citizenId]);
}finally{reviewedReportRouteClient.release();}

  if(a.rowCount!==1){res.status(403).json({message:'Active citizen login required.'});return;}
  if(a.rows[0].database_name!==reviewedReportRouteDeployment.databaseName){res.status(503).json({message:'This report MVP requires the approved isolated test database.'});return;}next();
 }catch{res.status(503).json({message:'Citizen session could not be checked.'});}
});
const ownerJoin=' JOIN public.citizen_accounts a ON a.id=r.citizen_user_id AND a.active=TRUE ';
const uuid=z.string().uuid();
router.get('/context',async(req:CitizenAuthenticatedRequest,res)=>{
 try{const a=await db.query('SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE',[req.citizen!.citizenId]);
  if(a.rowCount!==1){res.status(403).json({message:'Active citizen login required.'});return;}res.json({citizenId:a.rows[0].id});
 }catch{res.status(503).json({message:'Citizen session could not be checked.'});}
});
router.post('/',createCitizenReportController);
router.use('/:reportId/photos',reviewedPhotoRouter(()=>require('./citizenReportPhotoRoutes').default));
router.get('/submissions/:submissionId',async(req:CitizenAuthenticatedRequest,res)=>{
 const id=uuid.safeParse(req.params.submissionId);if(!id.success){res.status(400).json({message:'Invalid submission reference.'});return;}
 try{const found=await db.query('SELECT s.response_body FROM public.citizen_report_submissions s JOIN public.citizen_reports r ON r.id=s.report_id AND r.citizen_user_id=s.citizen_id JOIN public.citizen_accounts a ON a.id=s.citizen_id AND a.active=TRUE WHERE s.citizen_id=$1::uuid AND s.submission_id=$2::uuid',[req.citizen!.citizenId,id.data]);
  if(found.rowCount!==1){res.status(404).json({code:'REPORT_RECEIPT_NOT_FOUND',message:'No completed receipt is visible. An earlier attempt may still finish; do not create another reference.'});return;}
  res.json({submissionId:id.data,responseStatus:201,report:found.rows[0].response_body});
 }catch{res.status(503).json({message:'Could not confirm the submission outcome.'});}
});
const paging=z.object({limit:z.coerce.number().int().min(1).max(100).default(20),offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict();
router.get('/',async(req:CitizenAuthenticatedRequest,res)=>{
 const p=paging.safeParse(req.query);if(!p.success){res.status(400).json({message:'Invalid pagination values.'});return;}
 try{const rows=await db.query('SELECT '+reportColumns+' FROM public.citizen_reports r'+ownerJoin+'WHERE r.citizen_user_id=$1::uuid ORDER BY r.created_at DESC,r.id DESC LIMIT $2 OFFSET $3',[req.citizen!.citizenId,p.data.limit,p.data.offset]);res.json(rows.rows);
 }catch{res.status(503).json({message:'Could not load your report page.'});}
});
const eventPaging=z.object({before:z.string().regex(/^[1-9][0-9]{0,18}$/).refine(v=>BigInt(v)<=BigInt('9223372036854775807')).optional()}).strict();
router.get('/:reportId/events',async(req:CitizenAuthenticatedRequest,res)=>{
 const id=uuid.safeParse(req.params.reportId),p=eventPaging.safeParse(req.query);
 if(!id.success||!p.success){res.status(400).json({message:'Invalid event page reference.'});return;}
 try{const found=await db.query('WITH owned AS (SELECT r.id FROM public.citizen_reports r'+ownerJoin+'WHERE r.id=$1::uuid AND r.citizen_user_id=$2::uuid), page AS (SELECT e.event_id,e.event_kind,e.previous_status,e.recorded_status,e.recorded_at FROM public.citizen_report_status_events e JOIN owned o ON o.id=e.report_id WHERE ($3::bigint IS NULL OR e.event_id<$3::bigint) ORDER BY e.event_id DESC LIMIT 21) SELECT EXISTS(SELECT 1 FROM owned) AS owned,COALESCE((SELECT jsonb_agg(jsonb_build_object(\'eventId\',event_id::text,\'kind\',event_kind,\'previousStatus\',previous_status,\'status\',recorded_status,\'recordedAt\',recorded_at) ORDER BY event_id DESC) FROM page),\'[]\'::jsonb) AS events',[id.data,req.citizen!.citizenId,p.data.before??null]);
  if(found.rows[0]?.owned!==true){res.status(404).json({message:'Report not found.'});return;}
  const all=found.rows[0].events as Array<{eventId:string}>,events=all.slice(0,20);
  res.json({events,nextBefore:all.length>20?events[events.length-1].eventId:null});
 }catch{res.status(503).json({message:'Could not load recorded report events.'});}
});
router.get('/:reportId',async(req:CitizenAuthenticatedRequest,res)=>{
 const id=uuid.safeParse(req.params.reportId);if(!id.success){res.status(400).json({message:'Invalid report reference.'});return;}
 try{const found=await db.query('SELECT '+reportColumns+' FROM public.citizen_reports r'+ownerJoin+'WHERE r.id=$1::uuid AND r.citizen_user_id=$2::uuid',[id.data,req.citizen!.citizenId]);
  if(found.rowCount!==1){res.status(404).json({message:'Report not found.'});return;}res.json(found.rows[0]);
 }catch{res.status(503).json({message:'Could not load report details.'});}
});
export default router;
