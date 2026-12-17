import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import {
  requireCitizenAuth
} from '../middleware/citizenAuth';
import type {
  CitizenAuthenticatedRequest
} from '../middleware/citizenAuth';
import {
  createCitizenHelpController
} from '../controllers/citizenHelpController';

const router = Router();

router.use(requireCitizenAuth);

router.post('/', createCitizenHelpController);

const pagingSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0)
});

router.get('/', async (req: CitizenAuthenticatedRequest, res) => {
  const parsed = pagingSchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid pagination values.' });
    return;
  }

  if (!req.citizen) {
    res.status(401).json({ message: 'Citizen login required' });
    return;
  }

  try {
    const result = await db.query(
      `SELECT
         id, request_number, urgency_level, request_type,
         description, latitude, longitude, location_text,
         status, created_at, updated_at
       FROM help_requests
       WHERE citizen_user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [
        req.citizen.citizenId,
        parsed.data.limit,
        parsed.data.offset
      ]
    );

    // Preserve the array format used by the history screen.
    res.json(result.rows);
  } catch (error) {
    console.error("BACKEND_CITIZEN_HELP_ROUTES_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not load help request history.'
    });
  }
});

router.get(
  '/:requestId',
  async (req: CitizenAuthenticatedRequest, res) => {
    const parsedId = z.string().uuid().safeParse(req.params.requestId);

    if (!parsedId.success) {
      res.status(400).json({ message: 'Invalid request reference.' });
      return;
    }

    if (!req.citizen) {
      res.status(401).json({ message: 'Citizen login required' });
      return;
    }

    try {
      const result = await db.query(
        `SELECT
           id, request_number, urgency_level, request_type,
           description, latitude, longitude, location_text,
           status, created_at, updated_at
         FROM help_requests
         WHERE id = $1
           AND citizen_user_id = $2
         LIMIT 1`,
        [parsedId.data, req.citizen.citizenId]
      );

      if (result.rows.length === 0) {
        // Same response for missing and another citizen's records.
        res.status(404).json({ message: 'Help request not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error("BACKEND_CITIZEN_HELP_ROUTES_UNAVAILABLE_2");

      res.status(500).json({
        message: 'Could not load help request details.'
      });
    }
  }
);

export default router;