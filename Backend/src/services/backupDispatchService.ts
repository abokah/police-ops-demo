import { reviewedReferenceLockSql } from "./betaReferenceLocks";
// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1. Isolated test DB; current state, not history.
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { backupNext } from './backupDispatchContract';
import type { BackupDispatchChange } from './backupDispatchContract';
import { assertDeploymentScope } from './deploymentScope';
export class BackupDispatchRefusal extends Error{constructor(public status:number,message:string){super(message);this.name='BackupDispatchRefusal';}}
function check(v:unknown,status:number,message:string):asserts v{if(!v)throw new BackupDispatchRefusal(status,message);}
const columns=[
 'b.id::text AS id','b.id::text AS reference',"'OFFICER_BACKUP'::text AS request_type",'b.status','b.severity','b.severity AS priority','b.notes','b.notes AS description',
 "CASE WHEN COALESCE(b.notes LIKE 'SYNTHETIC-DEMO-NO-GPS |%',FALSE) THEN 'SYNTHETIC TEST VALUES - NOT GPS OR A REPORTED LOCATION' ELSE NULL END::text AS location_text",'b.latitude','b.longitude',
 "COALESCE(b.notes LIKE 'SYNTHETIC-DEMO-NO-GPS |%',FALSE) AS synthetic_location",'d.request_id IS NOT NULL AS has_dispatch',
 'd.request_id IS NULL AND (b.assigned_unit IS NOT NULL OR b.eta_minutes IS NOT NULL) AS legacy_assignment',
 'b.responder_latitude IS NOT NULL OR b.responder_longitude IS NOT NULL AS legacy_responder_data',
 'd.assigned_officer_id::text AS assigned_officer_id','d.assigned_unit_id::text AS assigned_unit_id','d.assigned_officer_id IS NOT NULL AS officer_assigned','o.police_id AS assigned_officer',
 'CASE WHEN d.request_id IS NOT NULL THEN u.unit_name ELSE b.assigned_unit END AS assigned_unit',
 'CASE WHEN d.request_id IS NOT NULL THEN d.eta_minutes ELSE b.eta_minutes END AS eta_minutes',
 'd.assigned_at','d.eta_recorded_at','d.recorded_at','COALESCE(d.version,0) AS dispatch_version'
].join(', ');
const from=' FROM public.backup_requests b LEFT JOIN public.backup_request_dispatch d ON d.request_id=b.id LEFT JOIN public.officers o ON o.id=d.assigned_officer_id LEFT JOIN public.dispatch_units u ON u.id=d.assigned_unit_id';
export const BACKUP_DISPATCH_QUEUE_SQL='SELECT '+columns+from+' ORDER BY b.requested_at DESC,b.id DESC LIMIT $1 OFFSET $2';
async function requireReviewedBackupDispatchDeployment(c:Parameters<typeof assertDeploymentScope>[0]){try{return await assertDeploymentScope(c);}catch{throw new BackupDispatchRefusal(503,'Backup dispatch requires the isolated test database and migration 018.');}}
async function scope<T>(actor:string,adminOnly:boolean,work:(c:PoolClient,admin:boolean)=>Promise<T>):Promise<T>{
 const c=await db.connect();let open=false,discard=false;
 try{await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');open=true;await c.query("SET LOCAL statement_timeout='8s'");await c.query("SET LOCAL lock_timeout='3s'");
  const reviewedOperationalDeployment=await requireReviewedBackupDispatchDeployment(c);
const s=await c.query("SELECT current_database() AS name,to_regclass('public.backup_request_dispatch') IS NOT NULL AS ready");
  check(s.rows.length===1&&s.rows[0].name===reviewedOperationalDeployment.databaseName&&s.rows[0].ready===true,503,'Backup dispatch requires the isolated test database and migration 018.');
  const officer=await c.query('SELECT role FROM public.officers WHERE id=$1::uuid FOR SHARE',[actor]);check(officer.rows.length===1,401,'Current officer login required.');const admin=officer.rows[0].role==='ADMIN';check(!adminOnly||admin,403,'Current admin authorization required.');
  const result=await work(c,admin);await c.query('COMMIT');open=false;return result;
 }finally{if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}c.release(discard);if(discard)throw new BackupDispatchRefusal(503,'Transaction cleanup could not be confirmed. Stop and do not retry automatically.');}
}
async function fetch(c:PoolClient,id:string){const r=await c.query('SELECT '+columns+from+' WHERE b.id=$1::uuid',[id]);check(r.rows.length===1,404,'Backup request not found.');return r.rows[0];}
export async function listBackupDispatch(actor:string,limit:number,offset:number){return scope(actor,true,async c=>{const r=await c.query(BACKUP_DISPATCH_QUEUE_SQL,[limit+1,offset]);return{items:r.rows.slice(0,limit),limit,offset,hasMore:r.rows.length>limit};});}
export async function readBackupDispatch(actor:string,id:string){return scope(actor,false,async(c,admin)=>{
 const r=await c.query('SELECT '+columns+from+' WHERE b.id=$1::uuid AND ($3::boolean OR b.officer_id=$2::uuid)',[id,actor,admin]);check(r.rows.length===1,404,'Backup request not found.');const row=r.rows[0];
 if(admin)return{...row,viewer_admin:true};return{...row,assigned_officer_id:null,assigned_unit_id:null,viewer_admin:false};
});}
export async function changeBackupDispatch(actor:string,id:string,input:BackupDispatchChange){return scope(actor,true,async c=>{
 const p=await c.query('SELECT status,assigned_unit,eta_minutes FROM public.backup_requests WHERE id=$1::uuid FOR UPDATE',[id]);check(p.rows.length===1,404,'Backup request not found.');const parent=p.rows[0];
 check(parent.status===input.expectedStatus&&!!backupNext[parent.status],409,'Request status changed, is unknown or is closed. Refresh and review.');
 const previous=await c.query('SELECT * FROM public.backup_request_dispatch WHERE request_id=$1::uuid FOR UPDATE',[id]);check(previous.rows.length<=1,409,'Dispatch state requires review.');const old=previous.rows[0],version=old?Number(old.version):0;
 check(Number.isInteger(version)&&version>=0&&(!old||version>=1)&&version<=2147483645&&version===input.expectedVersion,409,'Dispatch revision changed or reached its bound. Refresh and review; no automatic retry.');
 const legacy=!old&&(parent.assigned_unit!==null||parent.eta_minutes!==null);
 if(input.action==='ASSIGN'){
  check(!legacy||input.acceptLegacyReplacement,409,'Explicit review required before replacing legacy unit/ETA values.');let unitName:string|null=null;
  if(input.officerId){const officer=await c.query('SELECT id FROM public.officers WHERE id=$1::uuid FOR SHARE',[input.officerId]);check(officer.rows.length===1,400,'Selected officer unavailable. Refresh the directory.');}
  if(input.unitId){const unit=await c.query(await reviewedReferenceLockSql(c, "UNIT_NAME"),[input.unitId]);check(unit.rows.length===1,400,'Selected unit inactive or unavailable. Refresh the directory.');unitName=unit.rows[0].unit_name;}
  const r=await c.query('INSERT INTO public.backup_request_dispatch(request_id,assigned_officer_id,assigned_unit_id,assigned_at,eta_minutes,eta_recorded_at,change_reason,updated_by_officer_id,version,recorded_at) VALUES($1::uuid,$2::uuid,$3::uuid,clock_timestamp(),$4,CASE WHEN $4::integer IS NULL THEN NULL ELSE clock_timestamp() END,$5,$6::uuid,1,clock_timestamp()) ON CONFLICT(request_id) DO UPDATE SET assigned_officer_id=EXCLUDED.assigned_officer_id,assigned_unit_id=EXCLUDED.assigned_unit_id,assigned_at=EXCLUDED.assigned_at,eta_minutes=EXCLUDED.eta_minutes,eta_recorded_at=EXCLUDED.eta_recorded_at,change_reason=EXCLUDED.change_reason,updated_by_officer_id=EXCLUDED.updated_by_officer_id,version=backup_request_dispatch.version+1,recorded_at=EXCLUDED.recorded_at WHERE backup_request_dispatch.version=$7 RETURNING version',[id,input.officerId,input.unitId,input.etaMinutes,input.reason,actor,input.expectedVersion]);
  check(r.rows.length===1,409,'Assignment changed. Refresh and review.');
  // Explicit compatibility mirror, NOT automatic matching of legacy unit text.
  await c.query('UPDATE public.backup_requests SET assigned_unit=$2,eta_minutes=$3,updated_at=NOW() WHERE id=$1::uuid',[id,unitName,input.etaMinutes]);
 }else{
  check(backupNext[parent.status]===input.nextStatus,409,'Only the next recorded response stage is allowed. Refresh and review.');check(!legacy,409,'Explicitly replace legacy assignment/ETA values before changing status.');
  if(input.nextStatus==='EN_ROUTE'){check(old&&(old.assigned_officer_id!==null||old.assigned_unit_id!==null),409,'Record an officer or unit assignment before marking en route.');if(old.assigned_unit_id){const unit=await c.query(await reviewedReferenceLockSql(c, "UNIT_ID"),[old.assigned_unit_id]);check(unit.rows.length===1,409,'Assigned unit inactive. Review assignment before marking en route.');}}
  if(old){const r=await c.query('UPDATE public.backup_request_dispatch SET version=version+1,change_reason=$2,updated_by_officer_id=$3::uuid,recorded_at=clock_timestamp() WHERE request_id=$1::uuid AND version=$4 RETURNING version',[id,input.reason,actor,input.expectedVersion]);check(r.rows.length===1,409,'Dispatch changed. Refresh and review.');}
  else{await c.query('INSERT INTO public.backup_request_dispatch(request_id,change_reason,updated_by_officer_id) VALUES($1::uuid,$2,$3::uuid)',[id,input.reason,actor]);}
  // Assignment, ETA anchor and ALL coordinates remain untouched.
  const r=await c.query('UPDATE public.backup_requests SET status=$2,updated_at=NOW() WHERE id=$1::uuid AND status=$3 RETURNING id',[id,input.nextStatus,input.expectedStatus]);check(r.rows.length===1,409,'Request status changed. Refresh and review.');
 }
 return fetch(c,id);
});}
