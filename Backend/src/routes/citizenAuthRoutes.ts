// CITIZEN_PASSWORD_MVP_V1. Versioned login; current-password verification at change.
import { Router } from 'express';
import { CredentialFailure,credentialLoginSchema } from '../services/citizenCredentialContract';
import { credentialLogin } from '../services/citizenCredentialService';
import { reviewedCitizenThrottleInput } from '../services/betaCitizenThrottleInput';
const router=Router();
router.post('/login',async(req,res)=>{res.setHeader('Cache-Control','no-store');const p=credentialLoginSchema.safeParse(req.body);if(!p.success){res.status(400).json({message:'Enter a valid email and password.'});return;}try{const value=await credentialLogin(p.data.email,p.data.password,reviewedCitizenThrottleInput(req),()=>{if(req.aborted||res.destroyed)throw new CredentialFailure('AUTHENTICATION_UNAVAILABLE');});if(!res.destroyed)res.json(value);}catch(e:unknown){if(!res.destroyed&&!res.headersSent)res.status(e instanceof CredentialFailure?e.status:503).json({message:e instanceof CredentialFailure&&e.status===401?'Invalid credentials':e instanceof CredentialFailure&&e.status===429?'Login temporarily limited. Try later.':'Login is temporarily unavailable.'});}});
export default router;
