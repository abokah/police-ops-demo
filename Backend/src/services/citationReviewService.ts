// CITATION_REVIEW_MVP_V1. No writes to citations, grants, payments or receipts.
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { ReviewRefusal } from './citationReviewContract';
import type { ReviewCreateInput,ReviewCommandInput } from './citationReviewContract';
import { assertDeploymentScope } from './deploymentScope';
type Role='citizen'|'admin';
const requireValue=(v:unknown,code:string,status=409)=>{if(!v)throw new ReviewRefusal(code,status);};
const iso=(v:unknown)=>new Date(v as string|Date).toISOString();
const requestCols='r.id,r.citation_id,r.citizen_id,r.submission_id,r.reason,r.citation_number_snapshot,r.submitted_at';
const latest=' JOIN LATERAL (SELECT version,status FROM public.citation_review_events WHERE review_id=r.id ORDER BY version DESC LIMIT 1) e ON TRUE ';
function event(r:Record<string,any>){return {version:r.version,previousStatus:r.previous_status,status:r.status,publicResponse:r.public_response,recordedAt:iso(r.recorded_at)};}
function summary(r:Record<string,any>){return {id:r.id,citationId:r.citation_id,citationNumber:r.citation_number_snapshot,reason:r.reason,submittedAt:iso(r.submitted_at),version:r.version,status:r.status};}
function page(rows:any[],offset:number){return {offset,items:rows.slice(0,20),hasMore:rows.length>20&&offset<100000};}
async function requireReviewedCitationReviewDeployment(c:Parameters<typeof assertDeploymentScope>[0]){try{return await assertDeploymentScope(c);}catch{throw new ReviewRefusal('REVIEW_TEST_DATABASE_AND_MIGRATION_REQUIRED',503);}}
async function scope<T>(role:Role,actor:string,write:boolean,work:(c:PoolClient)=>Promise<T>,connected:()=>void=()=>{}):Promise<T>{
 const c=await db.connect();let opened=false,discard=false;
 try{
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');opened=true;
  await c.query("SET LOCAL lock_timeout='3s'");await c.query("SET LOCAL statement_timeout='15s'");
  const reviewedOperationalDeployment=await requireReviewedCitationReviewDeployment(c);
const environment=await c.query("SELECT current_database() AS name,to_regclass('public.citation_review_requests') IS NOT NULL AND to_regclass('public.citation_review_events') IS NOT NULL AS installed");
  requireValue(environment.rows[0]?.name===reviewedOperationalDeployment.databaseName&&environment.rows[0]?.installed,'REVIEW_TEST_DATABASE_AND_MIGRATION_REQUIRED',503);
  const a=role==='citizen'?await c.query('SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE '+(write?'FOR UPDATE':'FOR SHARE'),[actor]):await c.query("SELECT id FROM public.officers WHERE id=$1::uuid AND role='ADMIN' FOR SHARE",[actor]);
  requireValue(a.rowCount===1,'REVIEW_CURRENT_ACCESS_REQUIRED',403);
  const value=await work(c);connected();await c.query('COMMIT');opened=false;return value;
 }catch(e){if(opened){try{await c.query('ROLLBACK');}catch{discard=true;}}throw e;}
 finally{c.release(discard);}
}
async function citationAccess(c:PoolClient,actor:string,citationId:string){
 const a=await c.query('SELECT citation_id FROM public.citizen_citation_access WHERE citizen_id=$1::uuid AND citation_id=$2::uuid AND active=TRUE FOR SHARE',[actor,citationId]);
 requireValue(a.rowCount===1,'REVIEW_NOT_FOUND',404);
 const q=await c.query('SELECT id,citation_number,status FROM public.citations WHERE id=$1::uuid FOR SHARE',[citationId]);requireValue(q.rowCount===1,'REVIEW_NOT_FOUND',404);return q.rows[0];
}
async function owned(c:PoolClient,actor:string,id:string){const q=await c.query('SELECT '+requestCols+' FROM public.citation_review_requests r WHERE r.id=$1::uuid AND r.citizen_id=$2::uuid',[id,actor]);requireValue(q.rowCount===1,'REVIEW_NOT_FOUND',404);await citationAccess(c,actor,q.rows[0].citation_id);return q.rows[0];}
async function administrative(c:PoolClient,id:string,write:boolean){const q=await c.query('SELECT '+requestCols+' FROM public.citation_review_requests r WHERE r.id=$1::uuid '+(write?'FOR UPDATE':'FOR SHARE'),[id]);requireValue(q.rowCount===1,'REVIEW_NOT_FOUND',404);return q.rows[0];}
async function submissionReceipt(c:PoolClient,r:Record<string,any>){const q=await c.query('SELECT recorded_at FROM public.citation_review_events WHERE review_id=$1::uuid AND version=1',[r.id]);requireValue(q.rowCount===1,'REVIEW_RECEIPT_UNCONFIRMED',503);return {kind:'SUBMISSION',reference:r.submission_id,reviewId:r.id,citationId:r.citation_id,citationNumber:r.citation_number_snapshot,reason:r.reason,status:'SUBMITTED',version:1,recordedAt:iso(q.rows[0].recorded_at)};}
function commandReceipt(e:Record<string,any>){return {kind:'COMMAND',reference:e.command_id,reviewId:e.review_id,expectedVersion:e.expected_version,status:e.status,version:e.version,publicResponse:e.public_response,recordedAt:iso(e.recorded_at)};}
export const reviewContext=(role:Role,actor:string)=>scope(role,actor,false,async()=>({role,actorId:actor.toLowerCase()}));
export const reviewCitationAccess=(actor:string,id:string)=>scope('citizen',actor,false,async c=>{const r=await citationAccess(c,actor,id);return {citationId:r.id,citationNumber:r.citation_number,citationStatus:r.status};});
export const reviewCitationOptions=(actor:string,offset:number)=>scope('citizen',actor,false,async c=>{
 const q=await c.query('SELECT c.id AS "citationId",c.citation_number AS "citationNumber",c.status AS "citationStatus",r.id AS "reviewId" FROM public.citizen_citation_access a JOIN public.citations c ON c.id=a.citation_id LEFT JOIN public.citation_review_requests r ON r.citizen_id=a.citizen_id AND r.citation_id=a.citation_id WHERE a.citizen_id=$1::uuid AND a.active=TRUE ORDER BY c.created_at DESC,c.id DESC LIMIT 21 OFFSET $2 FOR SHARE OF a,c',[actor,offset]);return page(q.rows,offset);
});
export const reviewHistory=(actor:string,offset:number)=>scope('citizen',actor,false,async c=>{
 const q=await c.query('SELECT '+requestCols+',e.version,e.status FROM public.citation_review_requests r JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id AND a.citation_id=r.citation_id AND a.active=TRUE '+latest+' WHERE r.citizen_id=$1::uuid ORDER BY r.submitted_at DESC,r.id DESC LIMIT 21 OFFSET $2 FOR SHARE OF a',[actor,offset]);return page(q.rows.map(summary),offset);
});
export const reviewQueue=(actor:string,offset:number,status:string)=>scope('admin',actor,false,async c=>{
 const q=await c.query('SELECT '+requestCols+',e.version,e.status FROM public.citation_review_requests r '+latest+' WHERE ($2::text IS NULL OR e.status=$2::text) ORDER BY r.submitted_at DESC,r.id DESC LIMIT 21 OFFSET $1',[offset,status==='ALL'?null:status]);return page(q.rows.map(summary),offset);
});
export const readReview=(role:Role,actor:string,id:string)=>scope(role,actor,false,async c=>{
 const r=role==='citizen'?await owned(c,actor,id):await administrative(c,id,false);
 const q=await c.query('SELECT version,previous_status,status,public_response,recorded_at FROM public.citation_review_events WHERE review_id=$1::uuid ORDER BY version ASC',[id]);requireValue(q.rows.length>=1&&q.rows.length<=3,'REVIEW_PROGRESS_UNCONFIRMED',503);const last=q.rows[q.rows.length-1];return {...summary({...r,version:last.version,status:last.status}),events:q.rows.map(event)};
});
export const createReview=(actor:string,input:ReviewCreateInput,connected:()=>void)=>scope('citizen',actor,true,async c=>{
 const old=await c.query('SELECT '+requestCols+' FROM public.citation_review_requests r WHERE r.citizen_id=$1::uuid AND r.submission_id=$2::uuid',[actor,input.submissionId]);
 if(old.rowCount){const r=old.rows[0];await citationAccess(c,actor,r.citation_id);requireValue(r.citation_id===input.citationId&&r.reason===input.reason,'REVIEW_REFERENCE_CONFLICT');return submissionReceipt(c,r);}
 await citationAccess(c,actor,input.citationId);
 const exists=await c.query('SELECT id FROM public.citation_review_requests WHERE citizen_id=$1::uuid AND citation_id=$2::uuid',[actor,input.citationId]);requireValue(!exists.rowCount,'REVIEW_ALREADY_EXISTS_OPEN_HISTORY');connected();
 const q=await c.query('INSERT INTO public.citation_review_requests (id,citizen_id,citation_id,submission_id,reason) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5) RETURNING *',[randomUUID(),actor,input.citationId,input.submissionId,input.reason]);return submissionReceipt(c,q.rows[0]);
},connected);
export const recoverReviewSubmission=(actor:string,reference:string)=>scope('citizen',actor,false,async c=>{
 const q=await c.query('SELECT '+requestCols+' FROM public.citation_review_requests r WHERE r.citizen_id=$1::uuid AND r.submission_id=$2::uuid',[actor,reference]);requireValue(q.rowCount===1,'REVIEW_RECEIPT_NOT_VISIBLE',404);await citationAccess(c,actor,q.rows[0].citation_id);return submissionReceipt(c,q.rows[0]);
});
export const recordReviewCommand=(actor:string,id:string,input:ReviewCommandInput,connected:()=>void)=>scope('admin',actor,true,async c=>{
 await administrative(c,id,true);
 const old=await c.query('SELECT * FROM public.citation_review_events WHERE review_id=$1::uuid AND command_id=$2::uuid',[id,input.commandId]);
 if(old.rowCount){const e=old.rows[0];requireValue(e.officer_id===actor.toLowerCase()&&e.expected_version===input.expectedVersion&&e.status===input.targetStatus&&e.public_response===input.publicResponse,'REVIEW_COMMAND_REFERENCE_CONFLICT');return commandReceipt(e);}
 const latestRow=await c.query('SELECT version,status FROM public.citation_review_events WHERE review_id=$1::uuid ORDER BY version DESC LIMIT 1',[id]);const last=latestRow.rows[0];requireValue(last?.version===input.expectedVersion,'REVIEW_VERSION_CONFLICT_READ_CURRENT');
 requireValue((last.status==='SUBMITTED'&&input.targetStatus==='IN_REVIEW')||(last.status==='IN_REVIEW'&&input.targetStatus==='RESPONDED'),'REVIEW_TRANSITION_NOT_ALLOWED');connected();
 const q=await c.query('INSERT INTO public.citation_review_events (review_id,version,expected_version,previous_status,status,command_id,officer_id,public_response) VALUES ($1::uuid,$2,$3,$4,$5,$6::uuid,$7::uuid,$8) RETURNING *',[id,last.version+1,input.expectedVersion,last.status,input.targetStatus,input.commandId,actor,input.publicResponse]);return commandReceipt(q.rows[0]);
},connected);
export const recoverReviewCommand=(actor:string,id:string,reference:string)=>scope('admin',actor,false,async c=>{
 await administrative(c,id,false);const q=await c.query('SELECT * FROM public.citation_review_events WHERE review_id=$1::uuid AND command_id=$2::uuid AND officer_id=$3::uuid',[id,reference,actor]);requireValue(q.rowCount===1,'REVIEW_RECEIPT_NOT_VISIBLE',404);return commandReceipt(q.rows[0]);
});
