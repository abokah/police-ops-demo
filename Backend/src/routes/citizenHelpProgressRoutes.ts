// CITIZEN_HELP_PROGRESS_MVP_V1. No POST/PATCH/PUT/DELETE or seen acknowledgement.
import { Router } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { HelpProgressFailure,helpProgressQuerySchema,helpProgressRequestSchema } from '../services/citizenHelpProgressContract';
import { readCitizenHelpProgress } from '../services/citizenHelpProgressService';
const router=Router();
router.use((req,res,next)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Authorization');if(!req.secure){res.status(403).json({message:'HTTPS_REQUIRED_FOR_HELP_PROGRESS'});return;}next();});
router.use(requireCitizenAuth);
router.get('/:requestId',async(req:CitizenAuthenticatedRequest,res)=>{try{if(!req.citizen)throw new HelpProgressFailure('Citizen login required',401);const id=helpProgressRequestSchema.safeParse(req.params.requestId),p=helpProgressQuerySchema.safeParse(req.query);if(!id.success||!p.success)throw new HelpProgressFailure('INVALID_HELP_PROGRESS_REFERENCE_OR_PAGE',400);const value=await readCitizenHelpProgress(req.citizen.citizenId,req.citizen.credentialVersion,id.data,p.data.before??null);if(!req.aborted&&!res.destroyed)res.json(value);}catch(e:unknown){if(!res.destroyed&&!res.headersSent)res.status(e instanceof HelpProgressFailure?e.status:503).json({message:e instanceof HelpProgressFailure?e.code:'HELP_PROGRESS_UNCONFIRMED_NO_CHANGES_MADE'});}});
export default router;
