import { randomUUID } from 'crypto';
import { db } from '../config/db';

export interface IncidentPartyInput {
  personId: string;
  role: string;
  notes?: string;
}

export interface IncidentInput {
  submissionId: string;
  title: string;
  incidentType: 'GENERAL' | 'ACCIDENT';
  description: string;
  latitude: number;
  longitude: number;
  locationText: string;
  occurredAt: string;
  draft?: boolean;
  parties?: IncidentPartyInput[];
}

export class IncidentInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IncidentInputError';
  }
}

export class IncidentSubmissionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IncidentSubmissionConflictError';
  }
}

export async function createIncident(
  officerId: string,
  input: IncidentInput
) {
  const client = await db.connect();

  const parties = input.parties ?? [];

  // Consistent payload shape for retry comparison.
  const requestPayload = JSON.stringify({
    title: input.title,
    incidentType: input.incidentType,
    description: input.description,
    latitude: input.latitude,
    longitude: input.longitude,
    locationText: input.locationText,
    occurredAt: input.occurredAt,
    draft: input.draft ?? false,
    parties: parties.map((party) => ({
      personId: party.personId,
      role: party.role,
      notes: party.notes || null
    }))
  });

  try {
    await client.query('BEGIN');

    // Serialize requests sharing this submission ID.
    // Complete IDs are still used for identity checks.
    await client.query(
      `SELECT pg_advisory_xact_lock(
        hashtextextended($1::text, 0)
      )`,
      [`incident:${input.submissionId}`]
    );

    const existingResult = await client.query(
      `SELECT
         officer_id,
         request_payload = $2::jsonb AS same_payload,
         result_payload
       FROM incident_submissions
       WHERE submission_id = $1`,
      [input.submissionId, requestPayload]
    );

    const existing = existingResult.rows[0];

    if (existing) {
      if (
        existing.officer_id !== officerId ||
        !existing.same_payload
      ) {
        throw new IncidentSubmissionConflictError(
          'This submission reference was used with different data or by another officer.'
        );
      }

      await client.query('COMMIT');

      return {
        incident: existing.result_payload,
        replayed: true
      };
    }

    // Validate new submissions only.
    // Successful retries must not depend on later lookup changes.
    for (const party of parties) {
      const validation = await client.query(
        `SELECT
           EXISTS (
             SELECT 1 FROM persons WHERE id = $1
           ) AS person_exists,
           EXISTS (
             SELECT 1
             FROM incident_party_roles
             WHERE code = $2 AND active = TRUE
           ) AS role_active`,
        [party.personId, party.role]
      );

      if (!validation.rows[0].person_exists) {
        throw new IncidentInputError(
          'A linked person no longer exists.'
        );
      }

      if (!validation.rows[0].role_active) {
        throw new IncidentInputError(
          'A selected person role is unknown or inactive.'
        );
      }
    }

    const status = input.draft ? 'DRAFT' : 'SUBMITTED';

    const incidentResult = await client.query(
      `INSERT INTO incidents (
        incident_number,
        incident_type,
        status,
        title,
        description,
        occurred_at,
        reported_by_officer_id,
        latitude,
        longitude,
        location_text,
        created_at,
        updated_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
        NOW(), NOW()
      )
      RETURNING *`,
      [
        `INC-${randomUUID()}`,
        input.incidentType,
        status,
        input.title,
        input.description,
        input.occurredAt,
        officerId,
        input.latitude,
        input.longitude,
        input.locationText
      ]
    );

    const incident = incidentResult.rows[0];

    for (const party of parties) {
      await client.query(
        `INSERT INTO incident_parties (
          incident_id, person_id, role, notes, created_at
        )
        VALUES ($1, $2, $3, $4, NOW())`,
        [
          incident.id,
          party.personId,
          party.role,
          party.notes || null
        ]
      );
    }

    await client.query(
      `INSERT INTO incident_status_history (
        incident_id,
        status,
        review_notes,
        rejection_reason,
        updated_by_officer_id,
        created_at
      )
      VALUES ($1, $2, NULL, NULL, $3, NOW())`,
      [incident.id, status, officerId]
    );

    await client.query(
      `INSERT INTO incident_submissions (
        submission_id,
        officer_id,
        incident_id,
        request_payload,
        result_payload
      )
      VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)`,
      [
        input.submissionId,
        officerId,
        incident.id,
        requestPayload,
        JSON.stringify(incident)
      ]
    );

    await client.query('COMMIT');

    return {
      incident,
      replayed: false
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}