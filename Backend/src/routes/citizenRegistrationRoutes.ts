// CITIZEN_DEMO_REGISTRATION_MVP_V1. Generic public response; private origin read.
import { Router,Request,Response } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { registrationInputSchema,RegistrationFailure } from '../services/citizenRegistrationContract';
import * as service from '../services/citizenRegistrationService';
import { reviewedCitizenThrottleInput } from '../services/betaCitizenThrottleInput';
const router=Router();
router.use((req,res,next)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Authorization');if(!req.secure){res.status(403).json({message:'HTTPS_REQUIRED_FOR_DEMONSTRATION_REGISTRATION'});return;}next();});
function connected(req:Request,res:Response){if(req.aborted||res.destroyed)throw new RegistrationFailure('REGISTRATION_OUTCOME_UNCONFIRMED');}
function failure(res:Response,e:unknown){if(!res.destroyed&&!res.headersSent)res.status(e instanceof RegistrationFailure?e.status:503).json({message:e instanceof RegistrationFailure?e.code:'REGISTRATION_OUTCOME_UNCONFIRMED_KEEP_ORIGINAL_REFERENCE'});}
router.get('/context',async(req,res)=>{try{if(Object.keys(req.query).length)throw new RegistrationFailure('INVALID_QUERY',400);const v=await service.registrationContext();connected(req,res);res.json(v);}catch(e){failure(res,e);}});
router.post('/',async(req,res)=>{const parsed=registrationInputSchema.safeParse(req.body);try{service.registrationThrottle(reviewedCitizenThrottleInput(req));if(Object.keys(req.query).length||!parsed.success)throw new RegistrationFailure('DEMONSTRATION_REGISTRATION_INPUT_NOT_ACCEPTED',400);const v=await service.createDemoCitizen(parsed.data,()=>connected(req,res));connected(req,res);res.status(202).json(v);}catch(e){failure(res,e);}finally{if(parsed.success){parsed.data.password='';parsed.data.confirmation='';}req.body=undefined;}});
router.get('/origin',requireCitizenAuth,async(req:CitizenAuthenticatedRequest,res)=>{try{if(Object.keys(req.query).length)throw new RegistrationFailure('INVALID_QUERY',400);if(!req.citizen)throw new RegistrationFailure('Citizen login required',401);const v=await service.ownRegistrationOrigin(req.citizen.citizenId,req.citizen.credentialVersion);connected(req,res);res.json(v);}catch(e){failure(res,e);}});
export default router;
