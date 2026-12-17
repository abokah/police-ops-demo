// CITIZEN_DEMO_RECEIPT_MVP_V1. No POST/PUT/PATCH/DELETE or export-write endpoint.
import { Router,Request,Response } from 'express';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { receiptUuid,DemoReceiptRefusal } from '../services/demoReceiptContract';
import { demoReceiptContext,readDemoReceipt } from '../services/demoReceiptService';
const router=Router();router.use(requireCitizenAuth);
function handle(fn:(actor:string,req:Request)=>Promise<unknown>){return(req:CitizenAuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');void(async()=>{try{if(!req.citizen)throw new DemoReceiptRefusal('CITIZEN_LOGIN_REQUIRED',401);if(Object.keys(req.query).length)throw new DemoReceiptRefusal('INVALID_RECEIPT_QUERY',400);const value=await fn(req.citizen.citizenId,req);if(req.aborted||res.destroyed)return;res.json(value);}catch(e:unknown){if(res.destroyed||res.headersSent)return;res.status(e instanceof DemoReceiptRefusal?e.status:503).json({message:e instanceof DemoReceiptRefusal?e.code:'DEMONSTRATION_RECEIPT_UNAVAILABLE'});}})();};}
router.get('/context',handle(async actor=>demoReceiptContext(actor)));
router.get('/:paymentId',handle(async(actor,req)=>{const v=req.params.paymentId;if(typeof v!=='string'||!receiptUuid(v.toLowerCase()))throw new DemoReceiptRefusal('INVALID_PAYMENT_REFERENCE',400);return readDemoReceipt(actor,v.toLowerCase());}));
export default router;
