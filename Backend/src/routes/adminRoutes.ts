import { Router } from 'express';
import { listAdminBackupRequests, listAdminHelpRequests, listAdminIncidents, updateAdminHelpRequestStatus } from '../controllers/adminController';
import { requireAuth, requireAdmin } from '../middleware/auth';
const router = Router();
router.get('/help-requests', requireAuth, requireAdmin, listAdminHelpRequests);
router.patch('/help-requests/:requestId/status', requireAuth, requireAdmin, updateAdminHelpRequestStatus);
router.get('/incidents', requireAuth, requireAdmin, listAdminIncidents);
router.get('/backup-requests', requireAuth, requireAdmin, listAdminBackupRequests);
export default router;
