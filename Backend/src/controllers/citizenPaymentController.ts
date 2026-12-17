import { randomUUID } from 'crypto';
import { Response } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import type {
  CitizenAuthenticatedRequest
} from '../middleware/citizenAuth';

const paymentSchema = z.object({
  citationNumber: z.string().trim().min(1).max(100),
  submissionId: z.string().uuid(),
  paymentMethod: z.literal('SIMULATED')
}).strict();

export async function createCitizenPaymentController(
  req: CitizenAuthenticatedRequest,
  res: Response
) {
  if (!req.citizen) {
    res.status(401).json({ message: 'Citizen login required' });
    return;
  }

  if (
    process.env.NODE_ENV === 'production' ||
    process.env.ENABLE_SIMULATED_FINE_PAYMENTS !== 'true'
  ) {
    res.status(403).json({
      message: 'Demonstration payments are disabled.'
    });
    return;
  }

  const parsed = paymentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: 'Invalid demonstration payment request.',
      errors: parsed.error.flatten()
    });
    return;
  }

  const citizenId = req.citizen.citizenId;
  const input = parsed.data;

  let client;

  try {
    client = await db.connect();
    await client.query('BEGIN');

    // Serialize retries for this citizen and submission reference.
    await client.query(
      `SELECT pg_advisory_xact_lock(
        hashtextextended($1::text, 0)
      )`,
      [`citizen-payment:${citizenId}:${input.submissionId}`]
    );

    const citationResult = await client.query(
      `SELECT
         c.id,
         c.citation_number,
         c.issue_type,
         c.status,
         c.amount_outstanding::text AS balance,
         c.currency
       FROM citations c
       JOIN citizen_citation_access a ON a.citation_id = c.id
       WHERE c.citation_number = $1
         AND a.citizen_id = $2
         AND a.active = TRUE
       FOR UPDATE OF c
       FOR SHARE OF a`,
      [input.citationNumber, citizenId]
    );

    if (citationResult.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ message: 'Citation not found' });
      return;
    }

    const citation = citationResult.rows[0];

    const previousResult = await client.query(
      `SELECT
         id, citation_id, provider_reference, payment_method,
         status, amount, currency, paid_at, created_at,
         submission_id, is_simulated
       FROM payment_transactions
       WHERE citizen_user_id = $1
         AND submission_id = $2`,
      [citizenId, input.submissionId]
    );

    const previous = previousResult.rows[0];

    if (previous) {
      if (
        previous.citation_id !== citation.id ||
        previous.payment_method !== 'SIMULATED' ||
        previous.is_simulated !== true
      ) {
        await client.query('ROLLBACK');

        res.status(409).json({
          message: 'Submission reference was used for a different payment.'
        });
        return;
      }

      await client.query('COMMIT');

      res.status(200).json({
        ...previous,
        citation_number: citation.citation_number
      });
      return;
    }

    const balance = Number(citation.balance);

    if (
      citation.issue_type !== 'CITATION' ||
      !['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'].includes(citation.status) ||
      !Number.isFinite(balance) ||
      balance <= 0
    ) {
      await client.query('ROLLBACK');

      res.status(409).json({
        message: 'This citation has no currently payable balance.'
      });
      return;
    }

    // Preserve PostgreSQL's decimal string; do not take an amount
    // from the phone or recalculate historical fines.
    const paymentResult = await client.query(
      `INSERT INTO payment_transactions (
        citation_id, citizen_user_id, provider_reference,
        payment_method, status, amount, currency,
        paid_at, created_at, updated_at,
        submission_id, is_simulated
      )
      VALUES (
        $1, $2, $3, 'SIMULATED', 'SIMULATED_SUCCEEDED',
        $4, $5, NOW(), NOW(), NOW(), $6, TRUE
      )
      RETURNING
        id, citation_id, provider_reference, payment_method,
        status, amount, currency, paid_at, created_at,
        submission_id, is_simulated`,
      [
        citation.id,
        citizenId,
        `DEMO-${randomUUID()}`,
        citation.balance,
        citation.currency,
        input.submissionId
      ]
    );

    // Demonstration balance settlement only.
    await client.query(
      `UPDATE citations
       SET amount_outstanding = 0,
           status = 'PAID',
           updated_at = NOW()
       WHERE id = $1`,
      [citation.id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      ...paymentResult.rows[0],
      citation_number: citation.citation_number
    });
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch {
        console.error('PAYMENT ROLLBACK FAILED');
      }
    }

    console.error("BACKEND_CITIZEN_PAYMENT_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not complete the demonstration payment.'
    });
  } finally {
    client?.release();
  }
}