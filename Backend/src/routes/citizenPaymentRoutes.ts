// CITIZEN_DEMO_RECEIPT_MVP_V1
import demoReceiptReadRoutes from './demoReceiptReadRoutes';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import { requireCitizenAuth } from '../middleware/citizenAuth';
import type {
  CitizenAuthenticatedRequest
} from '../middleware/citizenAuth';
import {
  createCitizenPaymentController
} from '../controllers/citizenPaymentController';

const router = Router();

router.use(requireCitizenAuth);
router.post('/', createCitizenPaymentController);
router.use('/records', demoReceiptReadRoutes);

const pagingSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0)
});

router.get('/', async (req: CitizenAuthenticatedRequest, res) => {
  if (!req.citizen) {
    res.status(401).json({ message: 'Citizen login required' });
    return;
  }

  const parsed = pagingSchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid pagination values.' });
    return;
  }

  try {
    const result = await db.query(
      `SELECT
         p.id, p.provider_reference, p.payment_method,
         p.status, p.amount, p.currency, p.paid_at,
         p.created_at, p.is_simulated,
         c.citation_number
       FROM payment_transactions p
       JOIN citations c ON c.id = p.citation_id
       WHERE p.citizen_user_id = $1
         AND p.is_simulated = TRUE
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT $2 OFFSET $3`,
      [
        req.citizen.citizenId,
        parsed.data.limit,
        parsed.data.offset
      ]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("BACKEND_CITIZEN_PAYMENT_ROUTES_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not load demonstration payment history.'
    });
  }
});

router.get(
  '/:paymentId',
  async (req: CitizenAuthenticatedRequest, res) => {
    if (!req.citizen) {
      res.status(401).json({ message: 'Citizen login required' });
      return;
    }

    const parsedId = z.string().uuid().safeParse(
      req.params.paymentId
    );

    if (!parsedId.success) {
      res.status(400).json({ message: 'Invalid payment reference.' });
      return;
    }

    try {
      const result = await db.query(
        `SELECT
           p.id, p.provider_reference, p.payment_method,
           p.status, p.amount, p.currency, p.paid_at,
           p.created_at, p.is_simulated,
           c.citation_number
         FROM payment_transactions p
         JOIN citations c ON c.id = p.citation_id
         WHERE p.id = $1
           AND p.citizen_user_id = $2
           AND p.is_simulated = TRUE
         LIMIT 1`,
        [parsedId.data, req.citizen.citizenId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ message: 'Payment not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error("BACKEND_CITIZEN_PAYMENT_ROUTES_UNAVAILABLE_2");

      res.status(500).json({
        message: 'Could not load demonstration receipt.'
      });
    }
  }
);

export default router;
