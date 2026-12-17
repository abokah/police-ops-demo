// DRAFT ONLY. Explicit deferral, not a cloud photo-storage implementation.
import { Router } from 'express';
import type { Application, RequestHandler } from 'express';
import { deploymentMode } from './deploymentScope';
function betaPhotosDeferred():boolean {
 const mode=deploymentMode();
 if(mode==='LOCAL_TEST')return false;
 if(mode==='PRIVATE_SYNTHETIC_BETA')return true;
 throw new Error('Reviewed photo deployment mode is unavailable.');
}
const unavailablePhoto:RequestHandler=(_req,res)=>{
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Pragma','no-cache');
 res.setHeader('Vary','Authorization');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.status(503).json({code:'BETA_PHOTOS_UNAVAILABLE',message:'Photos are unavailable in this private beta.'});
};
// Loader must be a fixed local module factory, never request/config input.
export function reviewedPhotoRouter(loadLocal:()=>Router):Router {
 if(!betaPhotosDeferred())return loadLocal();
 const router=Router();router.use(unavailablePhoto);return router;
}
// Deliberately precedes CORS/JSON parsing, after existing ingress restrictions.
// Generic refusal does not inspect a token, account, body, file or storage path.
export function installReviewedBetaPhotoDeferral(app:Application):void {
 if(!betaPhotosDeferred())return;
 app.use('/api/v1/accident-photos',unavailablePhoto);
 app.use('/api/v1/accident-photo-uploads',unavailablePhoto);
 app.use('/api/v1/citizen/reports/:reportId/photos',unavailablePhoto);
}
