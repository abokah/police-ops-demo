// CITIZEN_REPORT_JOURNEY_MVP_V1
import { Response } from 'express';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { reportSubmissionSchema } from '../services/citizenReportContract';
import { createCitizenReport, ReportWriteError } from '../services/citizenReportService';
export async function createCitizenReportController(req:CitizenAuthenticatedRequest,res:Response){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');
 if(!req.citizen){res.status(401).json({code:'REPORT_LOGIN_REQUIRED',message:'Citizen login required.'});return;}
 const parsed=reportSubmissionSchema.safeParse(req.body);
 if(!parsed.success){res.status(400).json({code:'REPORT_FIELDS_INVALID',message:'Review the report fields and submission reference.'});return;}
 try{
  const result=await createCitizenReport(req.citizen.citizenId,parsed.data);
  res.setHeader('X-Report-Submission-Id',parsed.data.submissionId);
  res.setHeader('X-Report-Replayed',result.replayed?'true':'false');res.status(201).json(result.body);
 }catch(e){
  if(e instanceof ReportWriteError){res.status(e.status).json({code:e.code,message:'Report not accepted under this reference. Check the session or recover the original submission.'});return;}
  console.error('CREATE_CITIZEN_REPORT_OUTCOME_UNCONFIRMED');
  res.status(503).json({code:'REPORT_OUTCOME_UNKNOWN',message:'Delivery outcome is unconfirmed. Recover this same reference before any explicit retry.'});
 }
}
