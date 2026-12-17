import { requireReferenceLookupScope, reviewedReferenceLockSql } from "./betaReferenceLocks";
import { assertSyntheticBackupScope } from './syntheticBackupGate';
import { SYNTHETIC_BACKUP_NOTES, SYNTHETIC_LATITUDE, SYNTHETIC_LONGITUDE } from './syntheticBackupContract';
import { db } from '../config/db';

export interface BackupRequestInput {
  submissionId: string;
  clientCreatedAt: string;
  severity: string;
  latitude: number;
  longitude: number;
  notes?: string;
}

export class BackupInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupInputError';
  }
}

export class BackupSubmissionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupSubmissionConflictError';
  }
}

export async function createBackupRequest(
  officerId: string,
  input: BackupRequestInput,
  syntheticDemo = false
) {
  const client = await db.connect();

  const requestPayload = JSON.stringify({
    clientCreatedAt: input.clientCreatedAt,
    severity: input.severity,
    latitude: input.latitude,
    longitude: input.longitude,
    notes: input.notes || null
  });

  try {
    await client.query('BEGIN');
    await requireReferenceLookupScope(client);

    // SYNTHETIC_BACKUP_TEST_MVP_V1: same-transaction gate; normal callers unchanged.
    if (syntheticDemo) {
      await assertSyntheticBackupScope(client, officerId);
      if (input.latitude !== SYNTHETIC_LATITUDE || input.longitude !== SYNTHETIC_LONGITUDE || input.notes !== SYNTHETIC_BACKUP_NOTES) {
        throw new BackupInputError('Synthetic test values do not match the fixed contract.');
      }
    }

    // Serialize requests sharing this submission ID.
    // Hash collisions only serialize unrelated requests;
    // identity checks still use the complete UUID.
    await client.query(
      `SELECT pg_advisory_xact_lock(
        hashtextextended($1::text, 0)
      )`,
      [input.submissionId]
    );

    const previousResult = await client.query(
      `SELECT
         officer_id,
         request_payload = $2::jsonb AS same_payload,
         backup_request_id
       FROM backup_request_submissions
       WHERE submission_id = $1`,
      [input.submissionId, requestPayload]
    );

    const previous = previousResult.rows[0];

    if (previous) {
      if (
        previous.officer_id !== officerId ||
        !previous.same_payload
      ) {
        throw new BackupSubmissionConflictError(
          'This submission ID was already used with different data or by another officer.'
        );
      }

      const requestResult = await client.query(
        `SELECT *
         FROM backup_requests
         WHERE id = $1`,
        [previous.backup_request_id]
      );

      if (requestResult.rows.length === 0) {
        throw new Error('Recorded backup request is unavailable.');
      }

      await client.query('COMMIT');

      return {
        request: requestResult.rows[0],
        replayed: true
      };
    }

    // Validate against the database lookup, not a hardcoded enum.
    const severityResult = await client.query(
      await reviewedReferenceLockSql(client, "BACKUP_SEVERITY"),
      [input.severity]
    );

    if (severityResult.rows.length === 0) {
      throw new BackupInputError(
        'The selected severity is unknown or inactive. Refresh severity options.'
      );
    }

    const result = await client.query(
      `INSERT INTO backup_requests (
        officer_id,
        severity,
        latitude,
        longitude,
        requested_at,
        status,
        notes,
        assigned_unit,
        eta_minutes,
        client_created_at,
        received_at
      )
      VALUES (
        $1, $2, $3, $4, NOW(), 'OPEN',
        $5, NULL, NULL, $6, NOW()
      )
      RETURNING *`,
      [
        officerId,
        input.severity,
        input.latitude,
        input.longitude,
        input.notes || null,
        input.clientCreatedAt
      ]
    );

    const request = result.rows[0];

    await client.query(
      `INSERT INTO backup_request_submissions (
        submission_id,
        officer_id,
        request_payload,
        backup_request_id
      )
      VALUES ($1, $2, $3::jsonb, $4)`,
      [
        input.submissionId,
        officerId,
        requestPayload,
        request.id
      ]
    );

    await client.query('COMMIT');

    return {
      request,
      replayed: false
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}