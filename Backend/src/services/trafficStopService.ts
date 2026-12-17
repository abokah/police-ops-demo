import { requireReferenceLookupScope, reviewedReferenceLockSql } from "./betaReferenceLocks";
// TRAFFIC_CITATION_SHOWCASE_V1: paired optional coordinates only.
import { randomUUID } from 'crypto';
import { db } from '../config/db';

export interface TrafficStopInput {
  submissionId: string;
  stopReason: string;
  locationText: string;
  latitude: number | null;
  longitude: number | null;
  driverName: string;
  vehiclePlate: string;
  violationCode: string;
  issueType: 'WARNING' | 'CITATION';
  driverPersonId?: string;
}

export class TrafficStopInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TrafficStopInputError';
  }
}

export class SubmissionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SubmissionConflictError';
  }
}

export async function createTrafficStop(
  officerId: string,
  input: TrafficStopInput
) {
  const absent = input.latitude === null && input.longitude === null;
  const valid = typeof input.latitude === 'number' && Number.isFinite(input.latitude)
    && input.latitude >= -90 && input.latitude <= 90
    && typeof input.longitude === 'number' && Number.isFinite(input.longitude)
    && input.longitude >= -180 && input.longitude <= 180;
  if (!absent && !valid) throw new TrafficStopInputError('Provide both valid coordinates or a written location without GPS.');
  // Numeric legacy payloads retain their existing canonical JSON shape.
  const client = await db.connect();

  // Use an explicit, consistently shaped payload.
  const requestPayload = JSON.stringify({
    stopReason: input.stopReason,
    locationText: input.locationText,
    latitude: input.latitude,
    longitude: input.longitude,
    driverName: input.driverName,
    vehiclePlate: input.vehiclePlate,
    violationCode: input.violationCode,
    issueType: input.issueType,
    driverPersonId: input.driverPersonId ?? null
  });

  try {
    await client.query('BEGIN');
    await requireReferenceLookupScope(client);

    // A concurrent request with the same ID waits for this
    // transaction to commit or roll back.
    const claim = await client.query(
      `INSERT INTO traffic_stop_submissions (
        submission_id, officer_id, request_payload
      )
      VALUES ($1, $2, $3::jsonb)
      ON CONFLICT (submission_id) DO NOTHING
      RETURNING submission_id`,
      [input.submissionId, officerId, requestPayload]
    );

    if (claim.rows.length === 0) {
      const existingResult = await client.query(
        `SELECT officer_id,
                request_payload = $2::jsonb AS same_payload,
                result_payload
         FROM traffic_stop_submissions
         WHERE submission_id = $1`,
        [input.submissionId, requestPayload]
      );

      const existing = existingResult.rows[0];

      if (
        !existing ||
        existing.officer_id !== officerId ||
        !existing.same_payload
      ) {
        throw new SubmissionConflictError(
          'This submission ID has already been used with different data or by another officer.'
        );
      }

      if (!existing.result_payload) {
        throw new Error('Submission result is unavailable.');
      }

      await client.query('COMMIT');

      return {
        result: existing.result_payload,
        replayed: true
      };
    }

    // Only new submissions use the current violation settings.
    const violationResult = await client.query(
      await reviewedReferenceLockSql(client, "VIOLATION"),
      [input.violationCode]
    );

    if (violationResult.rows.length === 0) {
      throw new TrafficStopInputError(
        'The selected violation code is unknown or inactive. Refresh the violation list.'
      );
    }

    const violation = violationResult.rows[0];
    const numericFine = Number(violation.fine_amount);

    if (
      violation.fine_amount == null ||
      !Number.isFinite(numericFine) ||
      numericFine < 0 ||
      !violation.currency?.trim()
    ) {
      throw new TrafficStopInputError(
        'This violation has an invalid fine or currency configuration.'
      );
    }

    if (input.driverPersonId) {
      const personResult = await client.query(
        'SELECT id FROM persons WHERE id = $1',
        [input.driverPersonId]
      );

      if (personResult.rows.length === 0) {
        throw new TrafficStopInputError(
          'The selected person record does not exist.'
        );
      }
    }

    const stopResult = await client.query(
      `INSERT INTO traffic_stops (
        stop_number, officer_id, driver_person_id,
        status, stop_reason, latitude, longitude,
        location_text, stop_started_at, stop_completed_at,
        created_at, updated_at
      )
      VALUES (
        $1, $2, $3, 'COMPLETED', $4, $5, $6, $7,
        NOW(), NOW(), NOW(), NOW()
      )
      RETURNING *`,
      [
        `STOP-${randomUUID()}`,
        officerId,
        input.driverPersonId ?? null,
        input.stopReason,
        input.latitude,
        input.longitude,
        input.locationText
      ]
    );

    const stop = stopResult.rows[0];

    const assessedAmount =
      input.issueType === 'WARNING' ? '0.00' : violation.fine_amount;

    const citationResult = await client.query(
      `INSERT INTO citations (
        citation_number, traffic_stop_id, violation_code,
        issue_type, amount_assessed, amount_outstanding,
        currency, status, issued_at, notes,
        created_at, updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $5, $6, 'ISSUED',
        NOW(), $7, NOW(), NOW()
      )
      RETURNING *`,
      [
        `CIT-${randomUUID()}`,
        stop.id,
        violation.code,
        input.issueType,
        assessedAmount,
        violation.currency,
        `${input.driverName} / ${input.vehiclePlate}`
      ]
    );

    const result = {
      stop,
      citation: citationResult.rows[0]
    };

    await client.query(
      `UPDATE traffic_stop_submissions
       SET result_payload = $2::jsonb
       WHERE submission_id = $1`,
      [input.submissionId, JSON.stringify(result)]
    );

    await client.query('COMMIT');

    return { result, replayed: false };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}