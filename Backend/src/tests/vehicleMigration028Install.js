// Save as Backend/src/tests/vehicleMigration028Install.js
// Explicit INSTALL, not a rehearsal:
// node src/tests/vehicleMigration028Install.js --install-028-test-only
// Installs ONLY the pinned rehearsed migration in police_app_rebuild_012_test.
// Requires the specific completed backup/restore rehearsal. No working database,
// restored-copy writes, seed rows, .env changes, file cleanup or evidence operations.
// Stop other database writes/migrations/tests first. Retain the archive/copy.
// NEVER automatically retry after an uncertain COMMIT; inspect state first.
// Existing-row checks are counts within one repeatable-read snapshot, NOT full
// content equality, concurrent-writer detection or production readiness proof.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { Client } = require('pg');
const backend = path.resolve(__dirname, '../..');
require('dotenv').config({ path: path.join(backend,'.env') });
const DATABASE = 'police_app_rebuild_012_test';
const COPY = 'police_vehicle_restore_028_20261130171418_7d365611';
const FOLDER = 'vehicle-pre028-2026-11-30T17-09-18-136Z-1b8e30c5-b6c9-4ced-b98c-99939b01390e';
const HASH = 'ecd63f1f7c673714aef7c4877eedd521c5c0ed98c1394594c8c5416e606ab962';
const NEW_TABLES = ['vehicle_records','vehicle_record_history','vehicle_create_submissions'];
let stage = 'PREFLIGHT', commitAttempted = false, commitAcknowledged = false;
function check(ok) { if (!ok) throw new Error('INSTALL_CHECK_FAILED'); }
function quote(name) { return '"' + name.replace(/"/g,'""') + '"'; }
function readJson(filename) {
  const stat=fs.lstatSync(filename);
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size < 65536);
  return JSON.parse(fs.readFileSync(filename,'utf8'));
}
async function counts(client,names) {
  const result={};
  for(const name of names) {
    const r=await client.query('SELECT COUNT(*)::text AS count FROM public.'+quote(name));
    check(r.rows.length===1 && /^\d+$/.test(r.rows[0].count));
    result[name]=r.rows[0].count;
  }
  return result;
}
async function installedChecks(client) {
  const state=await client.query(`SELECT current_database() AS database_name,
    current_setting('session_replication_role') AS replication_role,
    to_regclass('public.vehicle_records')::text AS records_table,
    to_regclass('public.vehicle_record_history')::text AS history_table,
    to_regclass('public.vehicle_create_submissions')::text AS receipts_table`);
  const s=state.rows[0];
  check(state.rows.length===1 && s.database_name===DATABASE && s.replication_role==='origin'
    && s.records_table && s.history_table && s.receipts_table);
  const triggers=await client.query(`SELECT COUNT(*)::integer AS total,
    COUNT(*) FILTER(WHERE t.tgenabled='O')::integer AS enabled
    FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid
    JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND NOT t.tgisinternal
    AND c.relname IN ('vehicle_records','vehicle_record_history','vehicle_create_submissions')`);
  check(triggers.rows[0]?.total===10 && triggers.rows[0]?.enabled===10);
}
async function main() {
  check(process.platform==='win32' && process.argv.length===3 && process.argv[2]==='--install-028-test-only');
  const url=new URL(process.env.DATABASE_URL||'');
  check(['postgres:','postgresql:'].includes(url.protocol) && url.hostname
    && decodeURIComponent(url.pathname)==='/'+DATABASE && !url.search && !url.hash);
  const source=fs.readFileSync(path.join(backend,'sql/migrations/028-vehicle-demo-register.sql'),'utf8')
    .replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
  check(createHash('sha256').update(source,'utf8').digest('hex')===HASH);
  check((source.match(/^BEGIN;[ \t]*$/gm)||[]).length===1 && (source.match(/^COMMIT;[ \t]*$/gm)||[]).length===1);
  const sql=source.replace(/^BEGIN;[ \t]*$/m,'-- Transaction controlled by installer.')
    .replace(/^COMMIT;[ \t]*$/m,'-- Commit controlled by installer after checks.');
  const appData=process.env.LOCALAPPDATA;
  check(typeof appData==='string' && /^[a-z]:[\\/]/i.test(appData));
  const folder=path.join(appData,'PoliceAppDatabaseBackups',FOLDER);
  let cursor=folder;
  while(true) {
    const stat=fs.lstatSync(cursor);check(stat.isDirectory()&&!stat.isSymbolicLink());
    const parent=path.dirname(cursor);if(parent===cursor)break;cursor=parent;
  }
  const backup=readJson(path.join(folder,'backup-summary.json'));
  const restore=readJson(path.join(folder,'restore-rehearsal-'+COPY+'.json'));
  check(backup.databaseName===DATABASE && backup.archiveListingPassed===true
    && backup.archiveName==='isolated-test-before-028.dump' && backup.archiveBytes===4628053);
  const archive=fs.lstatSync(path.join(folder,backup.archiveName));
  check(archive.isFile()&&!archive.isSymbolicLink()&&archive.size===backup.archiveBytes);
  check(restore.schemaVersion===1 && restore.sourceDatabase===DATABASE && restore.restoredDatabase===COPY
    && restore.restoreCommandPassed===true && restore.allowsConnections===false && restore.migrationInstalled===false);
  const client=new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:10000,
    statement_timeout:30000,idle_in_transaction_session_timeout:30000});
  let connected=false,transaction=false;
  try {
    await client.connect();connected=true;
    const identity=(await client.query("SELECT current_database() AS name,current_setting('session_replication_role') AS role")).rows[0];
    check(identity?.name===DATABASE && identity.role==='origin');
    const copy=(await client.query('SELECT datallowconn FROM pg_catalog.pg_database WHERE datname=$1',[COPY])).rows;
    check(copy.length===1 && copy[0].datallowconn===false);
    console.log('Database='+DATABASE);
    console.log('PinnedMigrationAndBackupRestorePrerequisites=PASS');
    stage='BEGIN_INSTALLATION';
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');transaction=true;
    await client.query("SET LOCAL lock_timeout='5s'");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended('police-demo-migration-028',0))");
    const absent=await client.query(`SELECT to_regclass('public.vehicle_records')::text AS a,
      to_regclass('public.vehicle_record_history')::text AS b,
      to_regclass('public.vehicle_create_submissions')::text AS c,
      to_regprocedure('public.guard_vehicle_demo_insert()')::text AS d,
      to_regprocedure('public.audit_vehicle_demo_insert()')::text AS e,
      to_regprocedure('public.guard_vehicle_demo_history_insert()')::text AS f,
      to_regprocedure('public.guard_vehicle_demo_receipt_insert()')::text AS g,
      to_regprocedure('public.reject_vehicle_demo_mutation()')::text AS h`);
    check(absent.rows.length===1 && Object.values(absent.rows[0]).every(v=>v===null));
    const oldTables=(await client.query(`SELECT c.relname FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind IN ('r','p') ORDER BY c.relname`)).rows.map(r=>r.relname);
    check(oldTables.length>0);
    const before=await counts(client,oldTables);
    stage='APPLY_PINNED_SCHEMA';
    await client.query(sql);
    await installedChecks(client);
    const empty=await counts(client,NEW_TABLES);
    check(Object.values(empty).every(v=>v==='0'));
    check(JSON.stringify(before)===JSON.stringify(await counts(client,oldTables)));
    console.log('ThreeEmptyVehicleTablesAndTenEnabledTriggers=PASS');
    console.log('ExistingPublicTableCountsWithinInstallationSnapshot=PASS');
    stage='COMMIT';commitAttempted=true;
    await client.query('COMMIT');transaction=false;commitAcknowledged=true;
    console.log('CommitAcknowledged=true');
    stage='POST_COMMIT_CHECKS';
    await installedChecks(client);
    check(Object.values(await counts(client,NEW_TABLES)).every(v=>v==='0'));
    console.log('PostCommitVehicleSchemaChecks=PASS');
    console.log('VEHICLE_MIGRATION_028_TEST_INSTALLATION_PASSED');
    console.log('MigrationInstalled=true');
    console.log('SeedVehicleRowsCreated=false');
    console.log('RestoredCopyLeftDisabled=true');
    console.log('VehicleApiAndMobileInterface=NOT_IMPLEMENTED');
    console.log('HttpReplayConcurrencyAndPhoneTests=NOT_RUN');
  } finally {
    if(connected&&transaction) {
      try {
        await client.query('ROLLBACK');
        console.log(commitAttempted?'ConnectionTransactionEndedAfterUncertainCommit=true':'PreCommitFailureRollbackConfirmed=true');
      } catch { console.error('ConnectionTransactionCleanup=NOT_CONFIRMED'); }
    }
    try{await client.end();}catch{process.exitCode=1;console.error('StandaloneConnectionClose=FAILED');}
  }
}
void main().catch(error=>{
  process.exitCode=1;
  const code=error&&typeof error.code==='string'&&/^[0-9A-Z]{5}$/.test(error.code)?error.code:'NOT_REPORTED';
  console.error('VEHICLE_INSTALLER_STOPPED');console.error('Stage='+stage);console.error('DatabaseErrorCode='+code);
  console.error('CommitAttempted='+commitAttempted);console.error('CommitAcknowledged='+commitAcknowledged);
  console.error('Do not rerun blindly, alter guards, delete objects or switch to working data. Review installation state first.');
  console.error('Do not paste raw database errors, credentials, private report contents or connection URLs.');
});
