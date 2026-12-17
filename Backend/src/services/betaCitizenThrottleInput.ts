// DRAFT ONLY. Temporary process-local synthetic-beta input, NOT client identity.
import type { Request } from 'express';
import { deploymentMode } from './deploymentScope';
export function reviewedCitizenThrottleInput(req:Pick<Request,'ip'>):string {
 const mode=deploymentMode();
 // Deliberately do not read req.ip or any request header in this beta branch.
 if(mode==='PRIVATE_SYNTHETIC_BETA')return 'PRIVATE_SYNTHETIC_BETA_SHARED_CITIZEN_ATTEMPTS';
 if(mode==='LOCAL_TEST')return req.ip??'unknown';
 throw new Error('Reviewed citizen throttle policy is unavailable.');
}
