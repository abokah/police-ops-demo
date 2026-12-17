import { db } from '../config/db';
import type { PoolClient } from 'pg';

export interface CreatePersonInput {
  submissionId: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  dateOfBirth?: string;
  gender?: string;
  nationalIdNumber?: string;
  tin?: string;
  driverLicenseNumber?: string;
  primaryPhone?: string;
  addressLine?: string;
  city?: string;
  region?: string;
  country?: string;
}
export interface CreatePersonOutcome {
  person: Record<string, unknown>;
  replayed: boolean;
}
export class PersonSubmissionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PersonSubmissionConflictError';
  }
}

// Search retains the same fields, ordering, and 20-result limit.
export async function searchPersons(query?: string) {
  if (!query || !query.trim()) {
    const result = await db.query(
      `SELECT * FROM persons ORDER BY created_at DESC LIMIT 20`
    );
    return result.rows;
  }
  const q = `%${query.trim()}%`;
  const result = await db.query(
    `SELECT * FROM persons
     WHERE first_name ILIKE $1 OR last_name ILIKE $1
        OR middle_name ILIKE $1 OR national_id_number ILIKE $1
        OR driver_license_number ILIKE $1 OR tin ILIKE $1
        OR primary_phone ILIKE $1
     ORDER BY created_at DESC LIMIT 20`, [q]
  );
  return result.rows;
}
function optionalText(value: string | undefined): string | null {
  return value?.trim() || null;
}
function normalize(input: CreatePersonInput) {
  // Blank and omitted optional fields both match the null database value.
  return {
    firstName: input.firstName.trim(), lastName: input.lastName.trim(),
    middleName: optionalText(input.middleName),
    dateOfBirth: optionalText(input.dateOfBirth), gender: optionalText(input.gender),
    nationalIdNumber: optionalText(input.nationalIdNumber), tin: optionalText(input.tin),
    driverLicenseNumber: optionalText(input.driverLicenseNumber),
    primaryPhone: optionalText(input.primaryPhone), addressLine: optionalText(input.addressLine),
    city: optionalText(input.city), region: optionalText(input.region), country: optionalText(input.country)
  };
}
export async function createPerson(
  officerId: string, input: CreatePersonInput
): Promise<CreatePersonOutcome> {
  const submissionId = input.submissionId.toLowerCase();
  const fields = normalize(input);
  const requestJson = JSON.stringify(fields);
  let client: PoolClient | undefined;
  try {
    client = await db.connect();
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    // Serialize the same reference globally, including other-officer attempts.
    // Hash collisions only add waiting; UUID/owner/request checks decide replay.
    // The advisory lock is released by transaction COMMIT/ROLLBACK.
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
      [`person-create:${submissionId}`]
    );
    // Read AFTER locking, so a concurrent committed request is visible.
    // JSONB equality ignores object-key ordering.
    const existing = await client.query(
      `SELECT officer_id, result_payload, request_payload = $2::jsonb AS request_matches
       FROM person_submissions WHERE submission_id = $1`, [submissionId, requestJson]
    );
    if (existing.rows.length) {
      const stored = existing.rows[0];
      if (stored.officer_id.toLowerCase() !== officerId.toLowerCase() || stored.request_matches !== true) {
        throw new PersonSubmissionConflictError(
          'This creation reference is already used for a different request. Do not change its details or reuse it for another officer.'
        );
      }
      await client.query('COMMIT');
      return { person: stored.result_payload, replayed: true };
    }
    const result = await client.query(
      `INSERT INTO persons (
        first_name, last_name, middle_name, date_of_birth, gender,
        national_id_number, tin, driver_license_number, primary_phone,
        address_line, city, region, country, created_at, updated_at
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NOW()) RETURNING *`,
      [fields.firstName, fields.lastName, fields.middleName, fields.dateOfBirth,
        fields.gender, fields.nationalIdNumber, fields.tin, fields.driverLicenseNumber,
        fields.primaryPhone, fields.addressLine, fields.city, fields.region, fields.country]
    );
    // First response and replay use the same JSON-compatible snapshot,
    // which does not claim to reflect later edits to this person.
    const person: Record<string, unknown> = JSON.parse(JSON.stringify(result.rows[0]));
    if (typeof person.id !== 'string') throw new Error('Person insertion returned no valid reference.');
    await client.query(
      `INSERT INTO person_submissions (
        submission_id, officer_id, person_id, request_payload, result_payload
       ) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb)`,
      [submissionId, officerId, person.id, requestJson, JSON.stringify(person)]
    );
    // Person and submission commit together; a lost response can be recovered
    // by retrying the original reference and immutable request.
    await client.query('COMMIT');
    return { person, replayed: false };
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); }
      catch { console.error('PERSON CREATION ROLLBACK FAILED'); }
    }
    throw error;
  } finally { client?.release(); }
}