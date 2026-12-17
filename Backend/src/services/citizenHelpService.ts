import { randomUUID } from 'crypto';
import { db } from '../config/db';
export interface CitizenHelpInput {
  requestType: string; description: string; urgencyLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  latitude: number | null; longitude: number | null; locationText: string;
}
export async function createCitizenHelpRequest(citizenId: string, input: CitizenHelpInput) {
  const absent = input.latitude === null && input.longitude === null;
  const valid = typeof input.latitude === 'number' && Number.isFinite(input.latitude) && input.latitude >= -90 && input.latitude <= 90
    && typeof input.longitude === 'number' && Number.isFinite(input.longitude) && input.longitude >= -180 && input.longitude <= 180;
  if ((!absent && !valid) || typeof input.locationText !== 'string' || input.locationText.trim().length < 3) throw new Error('INVALID_HELP_LOCATION');
  // Owner remains server-authenticated. No idempotency/automatic retry added.
  const sql = 'INSERT INTO help_requests (request_number, citizen_user_id, urgency_level, request_type, description, latitude, longitude, location_text, status, assigned_unit_id, created_at, updated_at) '
    + "VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'OPEN',NULL,NOW(),NOW()) "
    + 'RETURNING id, request_number, urgency_level, request_type, description, latitude, longitude, location_text, status, created_at, updated_at';
  const result = await db.query(sql, ['REQ-' + randomUUID(), citizenId, input.urgencyLevel, input.requestType, input.description, input.latitude, input.longitude, input.locationText]);
  return result.rows[0];
}
