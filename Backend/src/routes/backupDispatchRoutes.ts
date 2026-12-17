// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1. Mount BEFORE legacy backup routes.
// POST creation and /backup-requests/submissions/:id are not intercepted.
import { Router, Response } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { backupDispatchId, backupDispatchChange, backupDispatchPage } from '../services/backupDispatchContract';
import { BackupDispatchRefusal, listBackupDispatch, readBackupDispatch, changeBackupDispatch } from '../services/backupDispatchService';
const router=Router();
function handle(work:(req:AuthenticatedRequest,res:Response)=>Promise<void>){return(req:AuthenticatedRequest,res:Response)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');void(async()=>{try{if(!req.user){res.status(401).json({message:'Officer login required.'});return;}await work(req,res);}catch(error:unknown){if(error instanceof BackupDispatchRefusal){res.status(error.status).json({message:error.message});return;}console.error('BACKUP_DISPATCH_RESULT_UNCONFIRMED');res.status(503).json({message:'Result could not be confirmed. Refresh saved state; do not retry a write automatically.'});}})();};}
router.get('/admin/backup-dispatch',requireAuth,requireAdmin,handle(async(req,res)=>{const p=backupDispatchPage.safeParse(req.query);if(!p.success){res.status(400).json({message:'Invalid backup queue page.'});return;}res.json(await listBackupDispatch(req.user!.userId,p.data.limit,p.data.offset));}));
router.get('/backup-requests/:requestId',requireAuth,handle(async(req,res)=>{const id=backupDispatchId.safeParse(req.params.requestId);if(!id.success||Object.keys(req.query).length){res.status(400).json({message:'Invalid backup request reference.'});return;}res.json(await readBackupDispatch(req.user!.userId,id.data));}));
router.patch('/backup-requests/:requestId',requireAuth,requireAdmin,handle(async(req,res)=>{const id=backupDispatchId.safeParse(req.params.requestId),p=backupDispatchChange.safeParse(req.body);if(!id.success||!p.success||Object.keys(req.query).length){res.status(400).json({message:'Use the current form with action, original status, revision and reason. Legacy free-text units, simulated coordinates and extra fields are not accepted.'});return;}res.json(await changeBackupDispatch(req.user!.userId,id.data,p.data));}));
export default router;
