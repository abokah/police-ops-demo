import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import { db } from '../config/db';

const backupUpdateSchema = z.object({
  assignedUnit: z.string().min(1),
  etaMinutes: z.number().int().nonnegative(),
  status: z.enum(['OPEN', 'ACKNOWLEDGED', 'EN_ROUTE', 'ARRIVED', 'CLOSED']),
  responderLatitude: z.number().optional(),
  responderLongitude: z.number().optional()
});

export async function updateBackupRequestController(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const backupRequestId = req.params.backupRequestId;
    const parsed = backupUpdateSchema.parse(req.body);

    const result = await db.query(
      `UPDATE backup_requests
       SET assigned_unit = $1,
           eta_minutes = $2,
           status = $3,
           responder_latitude = COALESCE($4, responder_latitude),
           responder_longitude = COALESCE($5, responder_longitude),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        parsed.assignedUnit,
        parsed.etaMinutes,
        parsed.status,
        parsed.responderLatitude ?? null,
        parsed.responderLongitude ?? null,
        backupRequestId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Backup request not found' });
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to update backup request' });
  }
}