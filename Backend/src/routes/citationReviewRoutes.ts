// CITATION_REVIEW_MVP_V1. Every route uses current DB authorization in service.
import { Router,Request,Response } from 'express';
import { requireAuth,requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { reviewUuid,reviewCreateSchema,reviewCommandSchema,reviewPageSchema,reviewAdminPageSchema,ReviewRefusal } from '../services/citationReviewContract';
import * as service from '../services/citationReviewService';
const router=Router();
type Result={body:unknown;status?:number;reference?:string};
type Work=(actor:string,req:Request,res:Response)=>Promise<Result>;
function connected(req:Request,res:Response){if(req.aborted||res.destroyed)throw new ReviewRefusal('REVIEW_DELIVERY_UNCONFIRMED');}
function run(req:Request,res:Response,work:()=>Promise<Result>){res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');void(async()=>{try{const result=await work();connected(req,res);if(result.reference)res.setHeader('X-Citation-Review-Reference',result.reference);res.status(result.status??200).json(result.body);}catch(e:unknown){if(res.destroyed||res.headersSent)return;if(e instanceof ReviewRefusal){res.status(e.status).json({message:e.code});return;}res.status(503).json({message:'REVIEW_RESULT_UNCONFIRMED_KEEP_REFERENCE'});}})();}
const citizen=(work:Work)=>(req:CitizenAuthenticatedRequest,res:Response)=>run(req,res,()=>{if(!req.citizen)throw new ReviewRefusal('CITIZEN_LOGIN_REQUIRED',401);return work(req.citizen.citizenId,req,res);});
const admin=(work:Work)=>(req:AuthenticatedRequest,res:Response)=>run(req,res,()=>{if(!req.user)throw new ReviewRefusal('OFFICER_LOGIN_REQUIRED',401);return work(req.user.userId,req,res);});
function id(value:unknown){const p=reviewUuid.safeParse(value);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_REFERENCE',400);return p.data;}
function noQuery(req:Request){if(Object.keys(req.query).length)throw new ReviewRefusal('INVALID_REVIEW_QUERY',400);}
router.use('/citizen',requireCitizenAuth);
router.use('/admin',requireAuth,requireAdmin);
router.get('/citizen/context',citizen(async(actor,req)=>{noQuery(req);return {body:await service.reviewContext('citizen',actor)};}));
router.get('/admin/context',admin(async(actor,req)=>{noQuery(req);return {body:await service.reviewContext('admin',actor)};}));
router.get('/citizen/citations',citizen(async(actor,req)=>{const p=reviewPageSchema.safeParse(req.query);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_PAGE',400);return {body:await service.reviewCitationOptions(actor,p.data.offset)};}));
router.get('/citizen/citations/:citationId/access',citizen(async(actor,req)=>{noQuery(req);return {body:await service.reviewCitationAccess(actor,id(req.params.citationId))};}));
router.get('/citizen/requests',citizen(async(actor,req)=>{const p=reviewPageSchema.safeParse(req.query);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_PAGE',400);return {body:await service.reviewHistory(actor,p.data.offset)};}));
router.post('/citizen/requests',citizen(async(actor,req,res)=>{noQuery(req);const p=reviewCreateSchema.safeParse(req.body);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_REQUEST',400);return {status:201,reference:p.data.submissionId,body:await service.createReview(actor,p.data,()=>connected(req,res))};}));
router.get('/citizen/submissions/:reference',citizen(async(actor,req)=>{noQuery(req);return {body:await service.recoverReviewSubmission(actor,id(req.params.reference))};}));
router.get('/citizen/requests/:reviewId',citizen(async(actor,req)=>{noQuery(req);return {body:await service.readReview('citizen',actor,id(req.params.reviewId))};}));
router.get('/admin/requests',admin(async(actor,req)=>{const p=reviewAdminPageSchema.safeParse(req.query);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_PAGE',400);return {body:await service.reviewQueue(actor,p.data.offset,p.data.status)};}));
router.get('/admin/requests/:reviewId',admin(async(actor,req)=>{noQuery(req);return {body:await service.readReview('admin',actor,id(req.params.reviewId))};}));
router.post('/admin/requests/:reviewId/commands',admin(async(actor,req,res)=>{noQuery(req);const p=reviewCommandSchema.safeParse(req.body);if(!p.success)throw new ReviewRefusal('INVALID_REVIEW_COMMAND',400);return {status:201,reference:p.data.commandId,body:await service.recordReviewCommand(actor,id(req.params.reviewId),p.data,()=>connected(req,res))};}));
router.get('/admin/requests/:reviewId/commands/:reference',admin(async(actor,req)=>{noQuery(req);return {body:await service.recoverReviewCommand(actor,id(req.params.reviewId),id(req.params.reference))};}));
export default router;
