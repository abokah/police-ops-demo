import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  listBackupSeverities,
  listViolationCodes
} from '../controllers/lookupController';

const router = Router();

router.get('/backup-severities', requireAuth, listBackupSeverities);
router.get('/violation-codes', requireAuth, listViolationCodes);

export default router;