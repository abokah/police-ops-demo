import { reviewedReferenceLockSql } from "../services/betaReferenceLocks";
// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1: shared current-state projection.
import { BACKUP_DISPATCH_QUEUE_SQL } from '../services/backupDispatchService';
// DISPATCH_OPERATIONS_MVP_V1: isolated test database only.
// Foreground polling, not push or guaranteed emergency delivery. Assignment
// storage is separate from legacy help_requests.assigned_unit_id. No unit-duty,
// membership, availability, ETA guarantee, immutable assignment history or auto dispatch.
import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { db } from '../config/db';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { dispatchId, dispatchPaging, dispatchAssignment, dispatchAlertId } from '../services/dispatchOperationsSchemas';
import { assertDeploymentScope } from '../services/deploymentScope';
const router=Router();
class Refused extends Error {constructor(public status:number,public publicMessage:string){super('DISPATCH_REQUEST_REFUSED');}}
function need(value:unknown,status:number,message:string):asserts value {if(!value)throw new Refused(status,message);}
async function testDatabase(existingClient?:PoolClient){
 const reviewedDispatchRouteClient=existingClient??await db.connect();
 try{
  const reviewedDispatchRouteDeployment=await requireReviewedDispatchRouteDeployment(reviewedDispatchRouteClient);
const r=await reviewedDispatchRouteClient.query('SELECT current_database() AS name');need(r.rows.length===1&&r.rows[0]?.name===reviewedDispatchRouteDeployment.databaseName,503,'Dispatch showcase is available only in the isolated test database.');
 }finally{if(!existingClient)reviewedDispatchRouteClient.release();}
}
function fail(error:unknown,res:Response){res.setHeader('Cache-Control','private, no-store');if(error instanceof Refused){res.status(error.status).json({message:error.publicMessage});return;}console.error('DISPATCH_OPERATION_UNAVAILABLE');res.status(503).json({message:'Dispatch operation could not be confirmed. Refresh before another action; do not retry writes automatically.'});}
type AdminWork=(req:AuthenticatedRequest,res:Response)=>Promise<void>;
function admin(work:AdminWork){return(req:AuthenticatedRequest,res:Response)=>{void(async()=>{try{need(req.user,401,'Officer login required.');await testDatabase();res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');await work(req,res);}catch(error:unknown){fail(error,res);}})();};}
async function write<T>(actor:string,work:(c:PoolClient)=>Promise<T>):Promise<T>{
 const c=await db.connect();let open=false,discard=false;
 try{await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');open=true;await c.query("SET LOCAL statement_timeout='8s'");await c.query("SET LOCAL lock_timeout='3s'");
 await testDatabase(c);

  const role=await c.query('SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE',[actor,'ADMIN']);need(role.rows.length===1,403,'Admin access required');
  const result=await work(c);await c.query('COMMIT');open=false;return result;
 }finally{if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}c.release(discard);if(discard)throw new Refused(503,'Transaction cleanup could not be confirmed. Do not retry automatically.');}
}
router.get('/admin/dispatch/options',requireAuth,requireAdmin,admin(async(_req,res)=>{
 const [officers,units]=await Promise.all([
  db.query('SELECT id::text AS id,police_id,first_name,last_name FROM public.officers ORDER BY police_id,id LIMIT 501'),
  db.query('SELECT id::text AS id,unit_code,unit_name,is_demo FROM public.dispatch_units WHERE active=TRUE ORDER BY unit_code,id LIMIT 501')]);
 res.json({officers:officers.rows.slice(0,500),units:units.rows.slice(0,500),truncated:officers.rows.length>500||units.rows.length>500});
}));
router.get('/admin/dispatch/queue',requireAuth,requireAdmin,admin(async(req,res)=>{
 const p=dispatchPaging.safeParse(req.query);need(p.success,400,'Invalid queue page.');const {kind,limit,offset}=p.data;
 const sql=kind==='help'?
  'SELECT h.id::text AS id,h.request_number AS reference,h.request_type,h.status,h.urgency_level AS priority,h.description,h.location_text,h.latitude,h.longitude,h.assigned_unit_id IS NOT NULL AND d.request_id IS NULL AS legacy_assignment,d.assigned_officer_id::text AS assigned_officer_id,d.assigned_unit_id::text AS assigned_unit_id,o.police_id AS assigned_officer,u.unit_name AS assigned_unit,d.eta_minutes,d.eta_recorded_at,d.recorded_at,COALESCE(d.version,0) AS dispatch_version FROM public.help_requests h LEFT JOIN public.help_request_dispatch d ON d.request_id=h.id LEFT JOIN public.officers o ON o.id=d.assigned_officer_id LEFT JOIN public.dispatch_units u ON u.id=d.assigned_unit_id ORDER BY h.created_at DESC,h.id DESC LIMIT $1 OFFSET $2':
  BACKUP_DISPATCH_QUEUE_SQL;
 const r=await db.query(sql,[limit+1,offset]);res.json({items:r.rows.slice(0,limit),limit,offset,hasMore:r.rows.length>limit});
}));
router.patch('/admin/dispatch/help/:requestId/assignment',requireAuth,requireAdmin,admin(async(req,res)=>{
 const id=dispatchId.safeParse(req.params.requestId),p=dispatchAssignment.safeParse(req.body);
 need(id.success&&p.success&&Object.keys(req.query).length===0,400,'Check assignment fields, reason, ETA and original version.');
 const input=p.data,requestId=id.data;
 const result=await write(req.user!.userId,async c=>{
  const parent=await c.query('SELECT status,assigned_unit_id FROM public.help_requests WHERE id=$1::uuid FOR UPDATE',[requestId]);need(parent.rows.length===1,404,'Help request not found.');
  need(parent.rows[0].status===input.expectedStatus&&['OPEN','ACKNOWLEDGED','EN_ROUTE','ARRIVED'].includes(parent.rows[0].status),409,'Request status changed or is closed. Refresh and review.');
  const previous=await c.query('SELECT version FROM public.help_request_dispatch WHERE request_id=$1::uuid FOR UPDATE',[requestId]);
  const version=previous.rows.length===0?0:previous.rows[0].version;
  need(previous.rows.length<=1&&Number.isInteger(version)&&version===input.expectedVersion,409,'Assignment changed. Refresh and review; no automatic retry.');
  need(!(version===0&&parent.rows[0].assigned_unit_id!==null),409,'Legacy unit reference needs review before creating a new dispatch assignment.');
  if(input.officerId){const r=await c.query('SELECT id FROM public.officers WHERE id=$1::uuid FOR SHARE',[input.officerId]);need(r.rows.length===1,400,'Selected officer unavailable. Refresh the directory.');}
  if(input.unitId){const r=await c.query(await reviewedReferenceLockSql(c, "UNIT_ID"),[input.unitId]);need(r.rows.length===1,400,'Selected unit unavailable. Refresh the directory.');}
  const r=await c.query('INSERT INTO public.help_request_dispatch(request_id,assigned_officer_id,assigned_unit_id,eta_minutes,assignment_reason,updated_by_officer_id,version,recorded_at,eta_recorded_at) VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5,$6::uuid,1,clock_timestamp(),CASE WHEN $4::integer IS NULL THEN NULL ELSE clock_timestamp() END) ON CONFLICT(request_id) DO UPDATE SET assigned_officer_id=EXCLUDED.assigned_officer_id,assigned_unit_id=EXCLUDED.assigned_unit_id,eta_minutes=EXCLUDED.eta_minutes,assignment_reason=EXCLUDED.assignment_reason,updated_by_officer_id=EXCLUDED.updated_by_officer_id,version=help_request_dispatch.version+1,recorded_at=EXCLUDED.recorded_at,eta_recorded_at=EXCLUDED.eta_recorded_at WHERE help_request_dispatch.version=$7 RETURNING request_id::text,version',[requestId,input.officerId,input.unitId,input.etaMinutes,input.reason,req.user!.userId,input.expectedVersion]);
  need(r.rows.length===1,409,'Assignment changed. Refresh and review.');
  await c.query('UPDATE public.help_requests SET updated_at=NOW() WHERE id=$1::uuid',[requestId]);return r.rows[0];
 });res.json(result);
}));
const unread=' FROM public.dispatch_request_alerts e WHERE NOT EXISTS (SELECT 1 FROM public.dispatch_alert_acknowledgements a WHERE a.alert_id=e.id AND a.officer_id=$1::uuid) AND ((e.request_kind=\'CITIZEN_HELP\' AND EXISTS(SELECT 1 FROM public.help_requests h WHERE h.id=e.request_id)) OR (e.request_kind=\'OFFICER_BACKUP\' AND EXISTS(SELECT 1 FROM public.backup_requests b WHERE b.id=e.request_id)))';
router.get('/admin/dispatch/alerts',requireAuth,requireAdmin,admin(async(req,res)=>{
 need(Object.keys(req.query).length===0,400,'Alert query overrides are not accepted.');
 const r=await db.query('SELECT (SELECT count(*)::text'+unread+') AS total,COALESCE((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.event_order DESC) FROM (SELECT e.id::text AS id,e.id AS event_order,e.request_kind,e.request_id::text,e.recorded_at'+unread+' ORDER BY e.id DESC LIMIT 25) x),\'[]\'::jsonb) AS items',[req.user!.userId]);
 res.json({total:r.rows[0].total,items:r.rows[0].items.map((item:Record<string,unknown>)=>({id:item.id,request_kind:item.request_kind,request_id:item.request_id,recorded_at:item.recorded_at})),limit:25});
}));
router.post('/admin/dispatch/alerts/:alertId/seen',requireAuth,requireAdmin,admin(async(req,res)=>{
 const p=dispatchAlertId.safeParse(req.params.alertId);need(p.success&&z.object({}).strict().safeParse(req.body).success&&Object.keys(req.query).length===0,400,'Invalid alert acknowledgement.');
 await write(req.user!.userId,async c=>{const e=await c.query('SELECT id FROM public.dispatch_request_alerts WHERE id=$1::bigint FOR SHARE',[p.data]);need(e.rows.length===1,404,'Alert not found.');await c.query('INSERT INTO public.dispatch_alert_acknowledgements(alert_id,officer_id) VALUES($1::bigint,$2::uuid) ON CONFLICT(alert_id,officer_id) DO NOTHING',[p.data,req.user!.userId]);});res.json({seen:true,requestStatusChanged:false});
}));
router.get('/citizen/help-requests/:requestId/dispatch',requireCitizenAuth,(req:CitizenAuthenticatedRequest,res:Response)=>{
 void(async()=>{try{need(req.citizen,401,'Citizen login required');await testDatabase();const id=dispatchId.safeParse(req.params.requestId);need(id.success&&Object.keys(req.query).length===0,400,'Invalid help request reference.');
  const r=await db.query('SELECT h.id::text AS request_id,h.status,d.request_id IS NOT NULL AS recorded,h.assigned_unit_id IS NOT NULL AND d.request_id IS NULL AS legacy_assignment,d.assigned_officer_id IS NOT NULL AS officer_assigned,u.unit_name,d.eta_minutes,d.eta_recorded_at,d.recorded_at FROM public.help_requests h LEFT JOIN public.help_request_dispatch d ON d.request_id=h.id LEFT JOIN public.dispatch_units u ON u.id=d.assigned_unit_id WHERE h.id=$1::uuid AND h.citizen_user_id=$2::uuid',[id.data,req.citizen!.citizenId]);
  need(r.rows.length===1,404,'Help request not found');res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');res.json(r.rows[0]);
 }catch(error:unknown){fail(error,res);}})();
});
export default router;

async function requireReviewedDispatchRouteDeployment(c:PoolClient){
 try{return await assertDeploymentScope(c);}
 catch{throw new Refused(503,'Dispatch showcase is available only in the isolated test database.');}
}
