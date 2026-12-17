// CITIZEN_PASSWORD_MVP_V1. No insecure-password transport exception.
import { Router,Request,Response } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { credentialUuid,CredentialFailure,preparePasswordSchema,passwordCommitSchema,credentialPageSchema } from '../services/citizenCredentialContract';
import * as service from '../services/citizenCredentialService';
const router=Router();router.use(requireCitizenAuth);
const connected=(req:Request,res:Response)=>{if(req.aborted||res.destroyed)throw new CredentialFailure('OUTCOME_UNCONFIRMED');};
const empty=(req:Request)=>{if(Object.keys(req.query).length)throw new CredentialFailure('INVALID_QUERY',400);};
const id=(raw:unknown)=>{if(typeof raw!=='string'||!credentialUuid(raw.toLowerCase()))throw new CredentialFailure('INVALID_INTENT_REFERENCE',400);return raw.toLowerCase();};
function handle(fn:(a:string,v:number,req:Request,res:Response)=>Promise<unknown>){return(req:CitizenAuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');void(async()=>{try{if(!req.citizen)throw new CredentialFailure('Citizen login required',401);const value=await fn(req.citizen.citizenId,req.citizen.credentialVersion,req,res);connected(req,res);res.json(value);}catch(e:unknown){if(!res.destroyed&&!res.headersSent)res.status(e instanceof CredentialFailure?e.status:503).json({message:e instanceof CredentialFailure?e.code:'SECURITY_OUTCOME_UNCONFIRMED_KEEP_REFERENCE'});}})();};}
router.get('/context',handle(async(a,v,req)=>{empty(req);return service.credentialContext(a,v,req.secure);}));
router.get('/intents',handle(async(a,v,req)=>{const p=credentialPageSchema.safeParse(req.query);if(!p.success)throw new CredentialFailure('INVALID_PAGE',400);return service.credentialHistory(a,v,p.data.offset);}));
router.get('/intents/:intentId',handle(async(a,v,req)=>{empty(req);return service.credentialRead(a,v,id(req.params.intentId));}));
router.post('/prepare',handle(async(a,v,req,res)=>{empty(req);if(!req.secure)throw new CredentialFailure('HTTPS_REQUIRED_FOR_PASSWORD_PREPARATION',403);const p=preparePasswordSchema.safeParse(req.body);if(!p.success)throw new CredentialFailure('INVALID_PREPARATION',400);return service.credentialPrepare(a,v,p.data.intentId,p.data.expectedCredentialVersion,()=>connected(req,res));}));
router.post('/commit',handle(async(a,v,req,res)=>{empty(req);if(!req.secure)throw new CredentialFailure('HTTPS_REQUIRED_FOR_PASSWORD_SUBMISSION',403);const p=passwordCommitSchema.safeParse(req.body);if(!p.success)throw new CredentialFailure('PASSWORD_INPUT_NOT_ACCEPTED',400);return service.credentialCommit(a,v,p.data.intentId,p.data.currentPassword,p.data.newPassword,()=>connected(req,res));}));
for(const route of ['/cancel','/reconcile'] as const)router.post(route,handle(async(a,v,req,res)=>{empty(req);if(!req.body||Object.keys(req.body).length!==1)throw new CredentialFailure('INVALID_INTENT_REFERENCE',400);return service.credentialSettle(a,v,id(req.body.intentId),route==='/cancel',()=>connected(req,res));}));
export default router;
