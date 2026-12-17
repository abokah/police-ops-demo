import { Response } from 'express';
import { z } from 'zod';
import type {
  AuthenticatedRequest
} from '../middleware/auth';
import { db } from '../config/db';

const incidentUpdateSchema = z.object({
  expectedVersion: z.number().int().positive(),
  status: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'APPROVED',
    'REJECTED',
    'CLOSED'
  ]),
  reviewNotes: z.string().trim().max(5000).optional(),
  rejectionReason: z.string().trim().max(2000).optional(),
  reopenReason: z.string().trim().max(2000).optional()
}).strict();

export async function updateIncidentStatusController(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  if (req.user.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }

  const parsedId = z.string().uuid().safeParse(
    req.params.incidentId
  );

  const parsedBody = incidentUpdateSchema.safeParse(req.body);

  if (!parsedId.success || !parsedBody.success) {
    res.status(400).json({
      message: 'Check the incident reference, version, and review fields.'
    });
    return;
  }

  const incidentId = parsedId.data;
  const input = parsedBody.data;

  let client;

  try {
    client = await db.connect();
    await client.query('BEGIN');

    const currentResult = await client.query(
      `SELECT *
       FROM incidents
       WHERE id = $1
       FOR UPDATE`,
      [incidentId]
    );

    const current = currentResult.rows[0];

    if (!current) {
      await client.query('ROLLBACK');
      res.status(404).json({ message: 'Incident not found' });
      return;
    }

    if (current.row_version !== input.expectedVersion) {
      await client.query('ROLLBACK');

      res.status(409).json({
        message: 'This incident changed. Refresh it before reviewing.',
        currentVersion: current.row_version
      });
      return;
    }

    const locked =
      current.status === 'APPROVED' ||
      current.status === 'CLOSED';

    const reopening =
      locked &&
      input.status === 'UNDER_REVIEW';

    const closingApproved =
      current.status === 'APPROVED' &&
      input.status === 'CLOSED';

    if (locked && !reopening && !closingApproved) {
      await client.query('ROLLBACK');

      res.status(409).json({
        message: 'This incident is locked. Reopen it with a reason before making further review changes.'
      });
      return;
    }

    if (
      reopening &&
      (!input.reopenReason || input.reopenReason.length < 5)
    ) {
      await client.query('ROLLBACK');

      res.status(400).json({
        message: 'Enter a reopening reason of at least 5 characters.'
      });
      return;
    }

    if (!reopening && input.reopenReason) {
      await client.query('ROLLBACK');

      res.status(400).json({
        message: 'A reopening reason is accepted only when reopening an approved or closed incident.'
      });
      return;
    }

    if (
      input.status === 'REJECTED' &&
      (!input.rejectionReason || input.rejectionReason.length < 5)
    ) {
      await client.query('ROLLBACK');

      res.status(400).json({
        message: 'Enter a rejection reason of at least 5 characters.'
      });
      return;
    }

    const reviewNotes = input.reviewNotes ?? current.review_notes;

    // Keep the prior rejection in history, but remove it from
    // the current incident when it is no longer rejected.
    const rejectionReason =
      input.status === 'REJECTED'
        ? input.rejectionReason
        : null;

    const updatedResult = await client.query(
      `UPDATE incidents
       SET status = $1,
           review_notes = $2,
           rejection_reason = $3,
           updated_by_officer_id = $4,
           updated_at = NOW(),
           row_version = row_version + 1
       WHERE id = $5
       RETURNING *`,
      [
        input.status,
        reviewNotes,
        rejectionReason,
        req.user.userId,
        incidentId
      ]
    );

    const updated = updatedResult.rows[0];

    const historyNotes = reopening
      ? `Reopened from ${current.status}. Reason: ${input.reopenReason}` +
        (input.reviewNotes
          ? `\nReview notes: ${input.reviewNotes}`
          : '')
      : input.reviewNotes ?? null;

    await client.query(
      `INSERT INTO incident_status_history (
        incident_id,
        status,
        review_notes,
        rejection_reason,
        updated_by_officer_id,
        created_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        incidentId,
        updated.status,
        historyNotes,
        rejectionReason,
        req.user.userId
      ]
    );

    await client.query('COMMIT');
    res.json(updated);
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch {
        console.error('INCIDENT REVIEW ROLLBACK FAILED');
      }
    }

    console.error("BACKEND_INCIDENT_UPDATE_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not update incident review.'
    });
  } finally {
    client?.release();
  }
}