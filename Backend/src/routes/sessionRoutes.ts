import { Router } from 'express';
import { db } from '../config/db';
import { requireAuth } from '../middleware/auth';
import type {
  AuthenticatedRequest
} from '../middleware/auth';
import {
  requireCitizenAuth
} from '../middleware/citizenAuth';
import type {
  CitizenAuthenticatedRequest
} from '../middleware/citizenAuth';

const router = Router();

router.get(
  '/officer',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (!req.user) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }

    try {
      const result = await db.query(
        `SELECT id, police_id, role
         FROM officers
         WHERE id = $1`,
        [req.user.userId]
      );

      const officer = result.rows[0];

      if (!officer) {
        res.status(401).json({ message: 'Invalid token' });
        return;
      }

      res.json({
        officer: {
          id: officer.id,
          policeId: officer.police_id,
          role: officer.role
        }
      });
    } catch (error) {
      console.error("BACKEND_SESSION_ROUTES_UNAVAILABLE_1");

      res.status(503).json({
        message: 'Could not validate the session.'
      });
    }
  }
);

router.get(
  '/citizen',
  requireCitizenAuth,
  async (req: CitizenAuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (!req.citizen) {
      res.status(401).json({
        message: 'Citizen session invalid'
      });
      return;
    }

    try {
      const result = await db.query(
        `SELECT id, email, display_name
         FROM citizen_accounts
         WHERE id = $1
           AND active = TRUE`,
        [req.citizen.citizenId]
      );

      const citizen = result.rows[0];

      if (!citizen) {
        res.status(401).json({
          message: 'Citizen session invalid'
        });
        return;
      }

      res.json({
        citizen: {
          id: citizen.id,
          email: citizen.email,
          displayName: citizen.display_name
        }
      });
    } catch (error) {
      console.error("BACKEND_SESSION_ROUTES_UNAVAILABLE_2");

      res.status(503).json({
        message: 'Could not validate the session.'
      });
    }
  }
);

export default router;