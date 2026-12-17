// VEHICLE_DEMO_REGISTER_MVP_V1
// Backend/src/services/vehicleService.ts -- NEW FILE, no route/startup execution.
// Requires installed migration 028. Isolated test database ONLY.
// No official registration/ownership verification, edits, deletions, traffic-stop
// changes, person links, evidence operations or automatic retries.
// Controllers MUST also use requireAuth. Actor ID comes from middleware only.
// Creation and its immutable receipt commit together; authorize BEFORE replay.
// Counts/pages are bounded current results, not a complete frozen registry.
import { z } from 'zod';
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { assertDeploymentScope } from './deploymentScope';

const DATABASE = 'police_app_rebuild_012_test';
const uuid = z.string().uuid().transform(value => value.toLowerCase());
const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()
  .transform(value => value || null);
const country = z.string().trim().regex(/^[A-Za-z]{2}$/).transform(value => value.toUpperCase());
const createSchema = z.object({
  submissionId: uuid,
  registrationCountryCode: country,
  registrationJurisdiction: text(100),
  registrationPlate: text(50),
  make: optionalText(100),
  model: optionalText(100),
  color: optionalText(100),
  modelYear: z.number().finite().int().min(1886).max(9999).nullable().optional().transform(value => value ?? null),
  vinOrChassisNumber: optionalText(100),
  creationReason: z.string().trim().min(5).max(2000)
}).strict();
const pageNumber = (max: number) => z.string().regex(/^(0|[1-9]\d*)$/)
  .transform(Number).refine(value => Number.isSafeInteger(value) && value <= max);
const searchSchema = z.object({
  countryCode: country.optional(),
  jurisdiction: text(100).optional(),
  plate: text(50).optional(),
  vinOrChassisNumber: text(100).optional(),
  limit: pageNumber(50).refine(value => value >= 1).optional(),
  offset: pageNumber(10000).optional()
}).strict().refine(value => Boolean(value.plate || value.vinOrChassisNumber), {
  message: 'Enter an exact plate or VIN/chassis value.'
}).refine(value => !value.plate || Boolean(value.countryCode), {
  message: 'Supply a country code with a plate search.'
});
export type VehicleRecord = Record<string, unknown> & { id: string };
export class VehicleServiceError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message); this.name = 'VehicleServiceError';
  }
}
function parse<T>(schema: z.ZodType<T, any>, raw: unknown, message: string): T {
  const result = schema.safeParse(raw);
  if (!result.success) throw new VehicleServiceError(400, message);
  return result.data;
}
function officerReference(raw: unknown): string {
  const parsed = uuid.safeParse(raw);
  if (!parsed.success) throw new VehicleServiceError(401, 'Invalid token');
  return parsed.data;
}
function record(raw: unknown): VehicleRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new VehicleServiceError(503, 'Vehicle result could not be confirmed.');
  const value = raw as VehicleRecord;
  if (!uuid.safeParse(value.id).success || value.record_scope !== 'SYNTHETIC_DEMO') {
    throw new VehicleServiceError(503, 'Vehicle result could not be confirmed.');
  }
  return value;
}
async function requireReviewedVehicleDeployment(c:Parameters<typeof assertDeploymentScope>[0]){try{return await assertDeploymentScope(c);}catch{throw new VehicleServiceError(503,'Vehicle demonstration is restricted to the isolated test database.');}}
async function context(client: PoolClient, actor: string, writing: boolean): Promise<void> {
  const reviewedOperationalDeployment=await requireReviewedVehicleDeployment(client);
const identity = await client.query('SELECT current_database() AS name');
  if (identity.rows.length !== 1 || identity.rows[0]?.name !== (reviewedOperationalDeployment.mode==='LOCAL_TEST'?DATABASE:reviewedOperationalDeployment.databaseName)) {
    throw new VehicleServiceError(503, 'Vehicle demonstration is restricted to the isolated test database.');
  }
  const current = await client.query('SELECT role FROM public.officers WHERE id=$1' + (writing ? ' FOR SHARE' : ''), [actor]);
  if (current.rows.length !== 1 || typeof current.rows[0].role !== 'string' || !current.rows[0].role.trim()) {
    throw new VehicleServiceError(401, 'Invalid token');
  }
}
async function transaction<T>(writing: boolean, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  let broken = false;
  try {
    await client.query(writing ? 'BEGIN' : 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query("SET LOCAL lock_timeout='5s'");
    await client.query("SET LOCAL statement_timeout='15s'");
    await client.query("SET LOCAL idle_in_transaction_session_timeout='20s'");
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); }
    catch { broken = true; }
    // No raw errors, request bodies, URLs or person/vehicle data are logged here.
    throw error;
  } finally { client.release(broken); }
}

export async function createDemoVehicle(actorId: unknown, raw: unknown): Promise<{
  vehicle: VehicleRecord; replayed: boolean;
}> {
  const actor = officerReference(actorId);
  const input = parse(createSchema, raw,
    'Check vehicle fields, supply a submission reference and a creation reason of 5-2000 characters. Use synthetic data only.');
  // Keep display plate/jurisdiction case and punctuation. SQL derives uppercase
  // lookup keys; do not guess that different punctuation means the same vehicle.
  const fields = {
    registrationCountryCode: input.registrationCountryCode,
    registrationJurisdiction: input.registrationJurisdiction,
    registrationPlate: input.registrationPlate,
    make: input.make, model: input.model, color: input.color,
    modelYear: input.modelYear, vinOrChassisNumber: input.vinOrChassisNumber,
    creationReason: input.creationReason
  };
  const payload = JSON.stringify(fields);
  return transaction(true, async client => {
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended('vehicle-create:' || $1::text,0))", [input.submissionId]);
    await context(client, actor, true);
    const prior = await client.query(`SELECT officer_id,operation,result_payload,
      request_payload=$2::jsonb AS same_payload
      FROM public.vehicle_create_submissions WHERE submission_id=$1`, [input.submissionId,payload]);
    if (prior.rows.length) {
      const saved = prior.rows[0];
      if (saved.officer_id !== actor || saved.operation !== 'CREATE_DEMO_VEHICLE' || saved.same_payload !== true) {
        throw new VehicleServiceError(409, 'Submission reference conflicts with another immutable request. Retain the original reference and fields after an uncertain creation; do not replace them blindly.');
      }
      return { vehicle: record(saved.result_payload), replayed: true };
    }
    const inserted = await client.query(`INSERT INTO public.vehicle_records
      (registration_country_code,registration_jurisdiction,registration_plate,
       make,model,color,model_year,vin_or_chassis_number,creation_reason,created_by_officer_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [fields.registrationCountryCode,fields.registrationJurisdiction,fields.registrationPlate,
        fields.make,fields.model,fields.color,fields.modelYear,fields.vinOrChassisNumber,fields.creationReason,actor]);
    if (inserted.rows.length !== 1) throw new VehicleServiceError(503, 'Creation could not be confirmed. Retain the unchanged reference and fields.');
    // PostgreSQL JSON keeps the exact timestamp representation used by the
    // receipt guard; do not reconstruct a snapshot using JS Date serialization.
    const snapshot = await client.query('SELECT to_jsonb(v) AS vehicle FROM public.vehicle_records v WHERE id=$1', [inserted.rows[0].id]);
    const vehicle = record(snapshot.rows[0]?.vehicle);
    await client.query(`INSERT INTO public.vehicle_create_submissions
      (submission_id,officer_id,vehicle_id,operation,request_payload,result_payload,response_status)
      VALUES ($1,$2,$3,'CREATE_DEMO_VEHICLE',$4::jsonb,$5::jsonb,201)`,
      [input.submissionId,actor,vehicle.id,payload,JSON.stringify(vehicle)]);
    // Migration trigger creates the history. Do not add another history row.
    return { vehicle, replayed: false };
  });
}

export async function searchDemoVehicles(actorId: unknown, raw: unknown): Promise<{
  items: VehicleRecord[]; limit: number; offset: number; hasMore: boolean;
  nextOffset: number | null; refinementRequired: boolean;
}> {
  const actor = officerReference(actorId);
  const input = parse(searchSchema, raw,
    'Search by exact plate plus country code, or an exact VIN/chassis value. Optional jurisdiction narrows results. Use limit 1-50 and offset 0-10000.');
  const limit = input.limit ?? 20, offset = input.offset ?? 0;
  const values: unknown[] = [];
  const conditions = ["v.record_scope='SYNTHETIC_DEMO'"];
  function parameter(value: unknown) { values.push(value); return '$' + values.length; }
  if (input.countryCode !== undefined) conditions.push('v.registration_country_code=' + parameter(input.countryCode));
  if (input.jurisdiction !== undefined) conditions.push('v.jurisdiction_key=upper(' + parameter(input.jurisdiction) + '::text)');
  if (input.plate !== undefined) conditions.push('v.plate_key=upper(' + parameter(input.plate) + '::text)');
  if (input.vinOrChassisNumber !== undefined) conditions.push('upper(v.vin_or_chassis_number)=upper(' + parameter(input.vinOrChassisNumber) + '::text)');
  const limitArg = parameter(limit + 1), offsetArg = parameter(offset);
  return transaction(false, async client => {
    await context(client, actor, false);
    const result = await client.query(`SELECT to_jsonb(v) AS vehicle FROM public.vehicle_records v
      WHERE ${conditions.join(' AND ')} ORDER BY v.created_at DESC,v.id DESC
      LIMIT ${limitArg} OFFSET ${offsetArg}`, values);
    const hasMore = result.rows.length > limit;
    const next = offset + limit;
    return {
      items: result.rows.slice(0,limit).map(row => record(row.vehicle)), limit, offset, hasMore,
      nextOffset: hasMore && next <= 10000 ? next : null,
      refinementRequired: hasMore && next > 10000
    };
  });
}

export async function getDemoVehicle(actorId: unknown, vehicleId: unknown): Promise<VehicleRecord> {
  const actor = officerReference(actorId);
  const id = parse(uuid, vehicleId, 'Invalid vehicle reference.');
  return transaction(false, async client => {
    await context(client, actor, false);
    const result = await client.query(`SELECT to_jsonb(v) AS vehicle FROM public.vehicle_records v
      WHERE v.id=$1 AND v.record_scope='SYNTHETIC_DEMO'`, [id]);
    if (result.rows.length !== 1) throw new VehicleServiceError(404, 'Vehicle record not found.');
    return record(result.rows[0].vehicle);
  });
}
