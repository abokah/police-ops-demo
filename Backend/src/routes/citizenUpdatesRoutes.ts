// CITIZEN_REPLY_INBOX_MVP_V1
// CITIZEN_UPDATES_INBOX_MVP_V1
import { Router,Request,Response } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { inboxIdSchema,inboxPageSchema,inboxSeenSchema,InboxRefusal } from '../services/citizenUpdatesContract';
import * as service from '../services/citizenUpdatesService';
const router=Router();router.use(requireCitizenAuth);
function connected(req:Request,res:Response){if(req.aborted||res.destroyed)throw new InboxRefusal('INBOX_SEEN_OUTCOME_UNCONFIRMED');}
function noQuery(req:Request){if(Object.keys(req.query).length)throw new InboxRefusal('INVALID_INBOX_QUERY',400);}
function id(v:unknown){const p=inboxIdSchema.safeParse(v);if(!p.success)throw new InboxRefusal('INVALID_INBOX_ID',400);return p.data;}
function handle(work:(actor:string,version:number,req:Request,res:Response)=>Promise<unknown>){return(req:CitizenAuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');void(async()=>{try{if(!req.secure)throw new InboxRefusal('INBOX_PRIVATE_HTTPS_REQUIRED',403);if(!req.citizen)throw new InboxRefusal('CITIZEN_LOGIN_REQUIRED',401);const result=await work(req.citizen.citizenId,req.citizen.credentialVersion,req,res);connected(req,res);res.json(result);}catch(e:unknown){if(res.destroyed||res.headersSent)return;if(e instanceof InboxRefusal){res.status(e.status).json({message:e.code});return;}res.status(503).json({message:'INBOX_RESULT_UNCONFIRMED_KEEP_SAME_UPDATE'});}})();};}
router.get('/context',handle(async(a,v,req)=>{noQuery(req);return service.citizenInboxContext(a,v);}));
router.get('/count',handle(async(a,v,req)=>{noQuery(req);return service.citizenInboxCount(a,v);}));
router.get('/',handle(async(a,v,req)=>{const p=inboxPageSchema.safeParse(req.query);if(!p.success)throw new InboxRefusal('INVALID_INBOX_PAGE',400);return service.citizenInboxPage(a,v,p.data.before??null);}));
router.get('/:updateId/help-details',handle(async(a,v,req)=>{noQuery(req);return service.citizenInboxHelpDetails(a,v,id(req.params.updateId));}));
router.get('/:updateId',handle(async(a,v,req)=>{noQuery(req);return service.citizenInboxRead(a,v,id(req.params.updateId));}));
router.post('/:updateId/seen',handle(async(a,v,req,res)=>{noQuery(req);const p=inboxSeenSchema.safeParse(req.body);if(!p.success)throw new InboxRefusal('INVALID_INBOX_SEEN_BODY',400);const updateId=id(req.params.updateId),value=await service.citizenInboxMarkSeen(a,v,updateId,()=>connected(req,res));res.setHeader('X-Citizen-Update-Id',updateId);return value;}));
export default router;
