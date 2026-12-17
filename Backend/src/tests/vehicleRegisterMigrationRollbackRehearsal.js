// Save as Backend/src/tests/vehicleRegisterMigrationRollbackRehearsal.js
// Run with node, not ts-node. No arguments. Isolated test database ONLY.
// NOT read-only: creates transactional schema/synthetic rows, then ROLLBACK.
// Pins migration contents; NEVER commits, installs, repairs or changes files.
// Stop concurrent schema changes/tests first. Does not change .env.
// PASS is not HTTP/authentication/replay-concurrency/backup/phone validation.
'use strict';
const path = require('node:path');
const { readFileSync } = require('node:fs');
const { createHash, randomUUID } = require('node:crypto');
const { Client } = require('pg');
const backend = path.resolve(__dirname, '../..');
require('dotenv').config({ path: path.join(backend, '.env') });
const DATABASE = 'police_app_rebuild_012_test';
const HASH = 'ecd63f1f7c673714aef7c4877eedd521c5c0ed98c1394594c8c5416e606ab962';
let stage = 'PREFLIGHT';
function check(ok) { if (!ok) throw new Error('REHEARSAL_CHECK_FAILED'); }
async function absent(client) {
  const result = await client.query(`SELECT current_database() AS database_name,
    current_setting('session_replication_role') AS replication_role,
    to_regclass('public.vehicle_records')::text AS records_table,
    to_regclass('public.vehicle_record_history')::text AS history_table,
    to_regclass('public.vehicle_create_submissions')::text AS receipts_table,
    to_regprocedure('public.guard_vehicle_demo_insert()')::text AS insert_guard,
    to_regprocedure('public.audit_vehicle_demo_insert()')::text AS insert_audit,
    to_regprocedure('public.guard_vehicle_demo_history_insert()')::text AS history_guard,
    to_regprocedure('public.guard_vehicle_demo_receipt_insert()')::text AS receipt_guard,
    to_regprocedure('public.reject_vehicle_demo_mutation()')::text AS mutation_guard`);
  const row = result.rows[0];
  check(result.rows.length === 1 && row.database_name === DATABASE && row.replication_role === 'origin');
  check(Object.entries(row).every(([key, value]) => ['database_name','replication_role'].includes(key) || value === null));
  return JSON.stringify(row);
}
async function refuse(client, sql, values, code) {
  await client.query('SAVEPOINT vehicle_expected_refusal');
  let rejected = false;
  try { await client.query(sql, values); }
  catch (error) { if (!error || error.code !== code) throw error; rejected = true; }
  await client.query('ROLLBACK TO SAVEPOINT vehicle_expected_refusal');
  await client.query('RELEASE SAVEPOINT vehicle_expected_refusal');
  check(rejected);
}
async function main() {
  check(process.argv.length === 2);
  const declared = new URL(process.env.DATABASE_URL || '');
  check(['postgres:','postgresql:'].includes(declared.protocol) && decodeURIComponent(declared.pathname) === '/' + DATABASE);
  const filename = path.join(backend, 'sql/migrations/028-vehicle-demo-register.sql');
  const source = readFileSync(filename, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  check(createHash('sha256').update(source, 'utf8').digest('hex') === HASH);
  check((source.match(/^BEGIN;[ \t]*$/gm) || []).length === 1 && (source.match(/^COMMIT;[ \t]*$/gm) || []).length === 1);
  const rehearsal = source.replace(/^BEGIN;[ \t]*$/m, '-- Outer transaction supplied by rehearsal.')
    .replace(/^COMMIT;[ \t]*$/m, '-- Deliberately no commit.');
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000,
    statement_timeout: 30000, idle_in_transaction_session_timeout: 30000 });
  let connected = false, transaction = false;
  try {
    await client.connect(); connected = true;
    const before = await absent(client);
    console.log('Database=' + DATABASE);
    console.log('PinnedMigrationAndAbsentVehicleObjects=PASS');
    stage = 'SCHEMA_REHEARSAL';
    await client.query('BEGIN'); transaction = true;
    await client.query(rehearsal);
    const guards = await client.query(`SELECT COUNT(*)::integer AS total,
      COUNT(*) FILTER (WHERE t.tgenabled='O')::integer AS enabled
      FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
      JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND NOT t.tgisinternal
      AND c.relname IN ('vehicle_records','vehicle_record_history','vehicle_create_submissions')`);
    check(guards.rows[0]?.total === 10 && guards.rows[0]?.enabled === 10);
    console.log('MigrationSchemaAndTenEnabledTriggers=PASS');
    stage = 'SYNTHETIC_CREATE';
    const actor = await client.query("SELECT id FROM public.officers WHERE role IS NOT NULL AND btrim(role)<>'' ORDER BY id LIMIT 1");
    check(actor.rows.length === 1);
    const officerId = actor.rows[0].id, plate = 'DEMO-' + randomUUID();
    const created = await client.query(`INSERT INTO public.vehicle_records
      (registration_country_code,registration_jurisdiction,registration_plate,make,model,color,
       model_year,creation_reason,created_by_officer_id)
      VALUES ('GM','SYNTHETIC REHEARSAL',$1,'DEMO MAKE','DEMO MODEL','DEMO COLOR',2020,
       'Synthetic migration rollback rehearsal only',$2) RETURNING id,plate_key,record_scope`, [plate,officerId]);
    const vehicleId = created.rows[0]?.id;
    check(typeof vehicleId === 'string' && created.rows[0].plate_key === plate.toUpperCase() && created.rows[0].record_scope === 'SYNTHETIC_DEMO');
    const audit = await client.query(`SELECT COUNT(*)::integer AS total,
      COUNT(*) FILTER (WHERE h.after_data=to_jsonb(v) AND h.actor_officer_id=v.created_by_officer_id
       AND h.change_reason=v.creation_reason)::integer AS exact
      FROM public.vehicle_record_history h JOIN public.vehicle_records v ON v.id=h.vehicle_id WHERE v.id=$1`, [vehicleId]);
    check(audit.rows[0]?.total === 1 && audit.rows[0]?.exact === 1);
    const submissionId = randomUUID();
    await client.query(`INSERT INTO public.vehicle_create_submissions
      (submission_id,officer_id,vehicle_id,request_payload,result_payload)
      SELECT $1,$2,id,$3::jsonb,to_jsonb(v) FROM public.vehicle_records v WHERE id=$4`,
      [submissionId,officerId,JSON.stringify({syntheticRehearsal:true,plate}),vehicleId]);
    console.log('SyntheticVehicleGeneratedKeysHistoryAndReceipt=PASS');
    stage = 'REFUSAL_CHECKS';
    await refuse(client, `INSERT INTO public.vehicle_records
      (registration_country_code,registration_jurisdiction,registration_plate,creation_reason,created_by_officer_id)
      VALUES ('GM','synthetic rehearsal',$1,'Duplicate synthetic rollback check',$2)`, [plate.toLowerCase(),officerId], '23505');
    await refuse(client,'UPDATE public.vehicle_records SET color=$1 WHERE id=$2',['OTHER',vehicleId],'23514');
    await refuse(client,'DELETE FROM public.vehicle_records WHERE id=$1',[vehicleId],'23514');
    await refuse(client,'UPDATE public.vehicle_record_history SET change_reason=$1 WHERE vehicle_id=$2',['Synthetic altered reason',vehicleId],'23514');
    await refuse(client,'DELETE FROM public.vehicle_create_submissions WHERE submission_id=$1',[submissionId],'23514');
    await refuse(client,'TRUNCATE public.vehicle_record_history',[],'23514');
    console.log('ScopedCaseInsensitiveDuplicateAndSelectedMutationRefusals=PASS');
    stage = 'ROLLBACK';
    await client.query('ROLLBACK'); transaction = false;
    stage = 'POST_ROLLBACK_VERIFICATION';
    check(before === await absent(client));
    console.log('RollbackConfirmed=true');
    console.log('VehicleTablesAndFunctionsAbsentAfterRollback=PASS');
    console.log('VEHICLE_MIGRATION_ROLLBACK_REHEARSAL_PASSED');
    console.log('MigrationInstalled=false');
    console.log('SyntheticRowsRetained=false');
    console.log('HttpReplayConcurrencyBackupRestoreAndPhoneTests=NOT_TESTED');
  } finally {
    if (connected && transaction) {
      try { await client.query('ROLLBACK'); console.log('FailureCleanupRollbackConfirmed=true'); }
      catch { console.error('RollbackConfirmation=FAILED; stop and review before another attempt.'); }
    }
    // Closing the connection is also attempted after connect/query failures.
    try { await client.end(); }
    catch { process.exitCode = 1; console.error('StandaloneConnectionClose=FAILED'); }
  }
}
void main().catch(error => {
  process.exitCode = 1;
  const code = error && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code) ? error.code : 'NOT_REPORTED';
  console.error('VEHICLE_REHEARSAL_STOPPED');
  console.error('Stage=' + stage);
  console.error('DatabaseErrorCode=' + code);
  console.error('No commit requested. Do not run migration directly or change guards to force a pass.');
  console.error('Do not paste credentials, private paths or raw database errors.');
});
