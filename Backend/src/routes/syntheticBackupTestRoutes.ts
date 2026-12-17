// SYNTHETIC_BACKUP_TEST_MVP_V1. Separate test route. No GPS/body location input.
import { Router, Response } from 'express';
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { createBackupRequest, BackupInputError, BackupSubmissionConflictError } from '../services/backupService';
import { assertSyntheticBackupScope, SyntheticBackupGateError } from '../services/syntheticBackupGate';
import { syntheticBackupBody, syntheticBackupInput, syntheticId, SYNTHETIC_BACKUP_NOTES, SYNTHETIC_LATITUDE, SYNTHETIC_LONGITUDE } from '../services/syntheticBackupContract';
const router=Router();router.use(requireAuth,requireAdmin);
function failure(error:unknown,res:Response){if(error instanceof SyntheticBackupGateError){res.status(error.status).json({message:error.message});return;}if(error instanceof BackupInputError){res.status(400).json({message:error.message});return;}if(error instanceof BackupSubmissionConflictError){res.status(409).json({message:error.message});return;}console.error('SYNTHETIC_BACKUP_OPERATION_UNCONFIRMED');res.status(503).json({message:'Test result could not be confirmed. Keep the original submission reference and check its receipt; do not create a replacement or retry automatically.'});}
function handle(work:(req:AuthenticatedRequest,res:Response)=>Promise<void>){return(req:AuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');void(async()=>{try{if(!req.user){res.status(401).json({message:'Login required'});return;}await work(req,res);}catch(error:unknown){failure(error,res);}})();};}
async function scopedRead<T>(actor:string,work:(c:PoolClient)=>Promise<T>):Promise<T>{const c=await db.connect();let open=false,discard=false;try{await c.query('BEGIN');open=true;await assertSyntheticBackupScope(c,actor);const result=await work(c);await c.query('COMMIT');open=false;return result;}finally{if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}c.release(discard);if(discard)throw new SyntheticBackupGateError(503,'Transaction cleanup is unconfirmed.');}}
function receipt(submissionId:string,clientCreatedAt:string,request:Record<string,unknown>){return{recorded:true,synthetic:true,locationSource:'FIXED_SYNTHETIC_NOT_GPS',submissionId,clientCreatedAt,backupRequest:{id:request.id,status:request.status,severity:request.severity,notes:request.notes}};}
router.get('/capabilities',handle(async(req,res)=>{
 if(Object.keys(req.query).length){res.status(400).json({message:'Query overrides are not accepted.'});return;}
 const options=await scopedRead(req.user!.userId,async c=>{const r=await c.query('SELECT code FROM public.backup_severity_lookup WHERE active=TRUE ORDER BY code LIMIT 101');return{codes:r.rows.slice(0,100).map((v:{code:string})=>v.code),truncated:r.rows.length>100};});
 res.json({enabled:true,databaseScope:'isolated-test-only',syntheticNotes:SYNTHETIC_BACKUP_NOTES,latitude:SYNTHETIC_LATITUDE,longitude:SYNTHETIC_LONGITUDE,...options});
}));
router.post('/',handle(async(req,res)=>{
 const p=syntheticBackupBody.safeParse(req.body);if(!p.success||Object.keys(req.query).length){res.status(400).json({message:'Provide only the original submission ID, client time and selected severity. No location, actor or notes overrides.'});return;}
 // Canonical service locks/rechecks scope on its own write transaction, BEFORE
 // receipt lookup or INSERT. Normal two-argument callers are unchanged.
 const outcome=await createBackupRequest(req.user!.userId,syntheticBackupInput(p.data),true);
 res.setHeader('X-Submission-Replayed',String(outcome.replayed));res.status(outcome.replayed?200:201).json({...receipt(p.data.submissionId,p.data.clientCreatedAt,outcome.request),replayed:outcome.replayed});
}));
router.get('/submissions/:submissionId',handle(async(req,res)=>{
 const id=syntheticId.safeParse(req.params.submissionId);if(!id.success||Object.keys(req.query).length){res.status(400).json({message:'Invalid submission reference.'});return;}
 const found=await scopedRead(req.user!.userId,async c=>{const r=await c.query('SELECT r.id,r.status,r.severity,r.notes,s.request_payload FROM public.backup_request_submissions s JOIN public.backup_requests r ON r.id=s.backup_request_id WHERE s.submission_id=$1::uuid AND s.officer_id=$2::uuid AND r.officer_id=$2::uuid AND r.notes=$3 AND r.latitude=$4 AND r.longitude=$5 AND s.request_payload->>\'notes\'=$3',[id.data,req.user!.userId,SYNTHETIC_BACKUP_NOTES,SYNTHETIC_LATITUDE,SYNTHETIC_LONGITUDE]);return r.rows[0];});
 if(!found){res.json({recorded:false,submissionId:id.data});return;}
 const original=syntheticBackupBody.safeParse({submissionId:id.data,clientCreatedAt:found.request_payload?.clientCreatedAt,severity:found.request_payload?.severity});
 if(!original.success||found.severity!==original.data.severity)throw new Error('RECEIPT_UNAVAILABLE');
 res.json(receipt(id.data,original.data.clientCreatedAt,found));
}));
export default router;
