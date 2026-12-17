import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createBackupRequest,
  BackupInputError,
  BackupSubmissionConflictError
} from '../services/backupService';

const backupSchema = z.object({
  submissionId: z.string().uuid(),
  clientCreatedAt: z.string().datetime(),
  severity: z.string().trim().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  notes: z.string().trim().max(2000).optional()
});

export async function createBackupRequestController(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  const parsed = backupSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: 'Please check the backup request fields.',
      errors: parsed.error.flatten()
    });
    return;
  }

  try {
    const outcome = await createBackupRequest(
      req.user.userId,
      parsed.data
    );

    res.setHeader(
      'X-Submission-Replayed',
      String(outcome.replayed)
    );

    // Preserve the response shape expected by BackupStatus.
    res.status(outcome.replayed ? 200 : 201).json(outcome.request);
  } catch (error) {
    if (error instanceof BackupSubmissionConflictError) {
      res.status(409).json({ message: error.message });
      return;
    }

    if (error instanceof BackupInputError) {
      res.status(400).json({ message: error.message });
      return;
    }

    console.error("BACKEND_BACKUP_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not record the backup request.'
    });
  }
}