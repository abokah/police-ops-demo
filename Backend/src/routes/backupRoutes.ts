import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import { createBackupRequestController } from '../controllers/backupController';
import { updateBackupRequestController } from '../controllers/backupUpdateController';
import { db } from '../config/db';

const router = Router();

router.post('/', requireAuth, createBackupRequestController);

router.patch('/:backupRequestId', requireAuth, requireAdmin, updateBackupRequestController);

router.get(
  '/submissions/:submissionId',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    const submissionId = String(req.params.submissionId);

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(submissionId)) {
      res.status(400).json({
        message: 'Invalid submission reference.'
      });
      return;
    }

    try {
      const result = await db.query(
        `SELECT b.*
         FROM backup_request_submissions s
         JOIN backup_requests b
           ON b.id = s.backup_request_id
         WHERE s.submission_id = $1
           AND s.officer_id = $2
         LIMIT 1`,
        [submissionId, req.user.userId]
      );

      if (result.rows.length === 0) {
        // Do not reveal another officer's submission.
        res.status(404).json({
          message: 'No recorded submission found for this officer.'
        });
        return;
      }

      res.json({
        recorded: true,
        backupRequest: result.rows[0]
      });
    } catch (error) {
      console.error("BACKEND_BACKUP_ROUTES_UNAVAILABLE_1");

      res.status(500).json({
        message: 'Could not check backup request delivery.'
      });
    }
  }
);

router.get('/:backupRequestId', requireAuth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *
       FROM backup_requests
       WHERE id = $1
       LIMIT 1`,
      [req.params.backupRequestId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Backup request not found' });
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to load backup request' });
  }
});

export default router;