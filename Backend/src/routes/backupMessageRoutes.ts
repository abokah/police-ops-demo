import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  createBackupMessageController,
  listBackupMessagesController
} from '../controllers/backupMessageController';

const router = Router();

router.get('/:backupRequestId', requireAuth, listBackupMessagesController);
router.post('/', requireAuth, createBackupMessageController);

export default router;