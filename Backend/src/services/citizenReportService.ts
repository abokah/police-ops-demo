// CITIZEN_REPORT_JOURNEY_MVP_V1. Requires APPROVED SQL 019; no automatic retries.
import { randomUUID } from 'crypto';
import { db } from '../config/db';
import { canonicalReportInput, reportSubmissionSchema } from './citizenReportContract';
import type { CitizenReportInput, ReportSubmission } from './citizenReportContract';
import { assertDeploymentScope } from './deploymentScope';
export type { CitizenReportInput };
export class ReportWriteError extends Error { constructor(public status:number,public code:string){super(code);} }
// Preserve legacy wall-clock semantics as text; never let the PG Date parser invent UTC.
export const reportColumns="r.id,r.report_number,r.category,r.description,r.latitude,r.longitude,r.location_text,r.status,to_char(r.created_at,'YYYY-MM-DD HH24:MI:SS.US') AS created_at,to_char(r.updated_at,'YYYY-MM-DD HH24:MI:SS.US') AS updated_at";
export async function createCitizenReport(citizenId:string,submission:ReportSubmission){
 const parsed=reportSubmissionSchema.safeParse(submission);
 if(!parsed.success)throw new ReportWriteError(400,'REPORT_FIELDS_INVALID');
 const payload=canonicalReportInput(parsed.data.payload),encoded=JSON.stringify(payload);
 const c=await db.connect();let open=false,discard=false;
 try{
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');open=true;
  
const reviewedCommunicationDeployment=await requireReviewedReportDeployment(c);
const scope=await c.query('SELECT current_database() AS name');
  if(scope.rows[0]?.name!==reviewedCommunicationDeployment.databaseName)throw new ReportWriteError(503,'REPORT_TEST_DATABASE_REQUIRED');
  await c.query("SET LOCAL lock_timeout='3s'");await c.query("SET LOCAL statement_timeout='15s'");
  // Serialize all supported report submissions for this citizen. Check receipts
  // only AFTER this lock, using ordinary READ COMMITTED statement snapshots.
  const account=await c.query('SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE FOR UPDATE',[citizenId]);
  if(account.rowCount!==1)throw new ReportWriteError(403,'REPORT_ACCOUNT_INACTIVE');
  const prior=await c.query('SELECT s.request_payload=$3::jsonb AS matches,s.response_body,r.citizen_user_id=$1::uuid AS still_owned FROM public.citizen_report_submissions s JOIN public.citizen_reports r ON r.id=s.report_id WHERE s.citizen_id=$1::uuid AND s.submission_id=$2::uuid FOR SHARE OF r',[citizenId,parsed.data.submissionId,encoded]);
  if(prior.rowCount){
   if(prior.rows[0].still_owned!==true)throw new ReportWriteError(404,'REPORT_NOT_FOUND');
   if(prior.rows[0].matches!==true)throw new ReportWriteError(409,'REPORT_REFERENCE_CONFLICT');
   const body=prior.rows[0].response_body;
   await c.query('COMMIT');open=false;return {body,replayed:true};
  }
  const inserted=await c.query("INSERT INTO public.citizen_reports (report_number,citizen_user_id,category,description,latitude,longitude,location_text,status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,'SUBMITTED',NOW(),NOW()) RETURNING id",['REP-'+randomUUID(),citizenId,payload.category,payload.description,payload.latitude,payload.longitude,payload.locationText]);
  const saved=await c.query('SELECT '+reportColumns+' FROM public.citizen_reports r WHERE r.id=$1::uuid AND r.citizen_user_id=$2::uuid',[inserted.rows[0].id,citizenId]);
  if(saved.rowCount!==1)throw new Error('REPORT_NOT_CONFIRMED');
  const body=saved.rows[0];
  await c.query('INSERT INTO public.citizen_report_submissions (citizen_id,submission_id,request_payload,report_id,response_status,response_body) VALUES ($1::uuid,$2::uuid,$3::jsonb,$4::uuid,201,$5::jsonb)',[citizenId,parsed.data.submissionId,encoded,body.id,JSON.stringify(body)]);
  await c.query('COMMIT');open=false;return {body,replayed:false};
 }catch(e){if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}throw e;}
 finally{c.release(discard);}
}

async function requireReviewedReportDeployment(c:Parameters<typeof assertDeploymentScope>[0]){
 try{return await assertDeploymentScope(c);}
 catch{throw new ReportWriteError(503,'REPORT_TEST_DATABASE_REQUIRED');}
}
