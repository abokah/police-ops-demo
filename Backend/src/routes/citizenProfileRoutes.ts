// CITIZEN_PROFILE_MVP_V1. Only mutation: reviewed display name + original receipt.
import { Router,Request,Response } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { profileUuid,profileCommandSchema,profilePageSchema,ProfileRefusal } from '../services/citizenProfileContract';
import * as service from '../services/citizenProfileService';
const router=Router();router.use(requireCitizenAuth);
function connected(req:Request,res:Response){if(req.aborted||res.destroyed)throw new ProfileRefusal('PROFILE_RESULT_UNCONFIRMED');}
function noQuery(req:Request){if(Object.keys(req.query).length)throw new ProfileRefusal('INVALID_PROFILE_QUERY',400);}
function command(req:Request){const p=profileCommandSchema.safeParse(req.body);if(!p.success)throw new ProfileRefusal('INVALID_PROFILE_COMMAND',400);return p.data;}
function id(v:unknown){if(typeof v!=='string'||!profileUuid(v.toLowerCase()))throw new ProfileRefusal('INVALID_PROFILE_REFERENCE',400);return v.toLowerCase();}
function handle(fn:(actor:string,req:Request,res:Response)=>Promise<unknown>){return(req:CitizenAuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');void(async()=>{try{if(!req.citizen)throw new ProfileRefusal('CITIZEN_LOGIN_REQUIRED',401);const value=await fn(req.citizen.citizenId,req,res);connected(req,res);res.json(value);}catch(e:unknown){if(res.destroyed||res.headersSent)return;res.status(e instanceof ProfileRefusal?e.status:503).json({message:e instanceof ProfileRefusal?e.code:'PROFILE_RESULT_UNCONFIRMED_KEEP_REFERENCE'});}})();};}
router.get('/context',handle(async(a,req)=>{noQuery(req);return service.citizenProfileContext(a);}));
router.get('/',handle(async(a,req)=>{noQuery(req);return service.citizenProfileRead(a);}));
router.get('/changes',handle(async(a,req)=>{const p=profilePageSchema.safeParse(req.query);if(!p.success)throw new ProfileRefusal('INVALID_PROFILE_PAGE',400);return service.citizenProfileReceiptPage(a,p.data.offset);}));
router.get('/changes/:commandId',handle(async(a,req)=>{noQuery(req);return service.citizenProfileReceiptRead(a,id(req.params.commandId));}));
router.post('/changes/recovery',handle(async(a,req)=>{noQuery(req);return service.citizenProfileRecover(a,command(req));}));
router.post('/changes',handle(async(a,req,res)=>{noQuery(req);const e=command(req),r=await service.citizenProfileChange(a,e,()=>connected(req,res));res.status(201);res.setHeader('X-Citizen-Profile-Command',e.commandId);return r;}));
export default router;
