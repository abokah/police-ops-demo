// Save as Backend/src/tests/vehicleBackupRestoreRehearsal.js
// Run: node src/tests/vehicleBackupRestoreRehearsal.js --restore-rehearsal-only
// Explicitly authorized RESTORE rehearsal of the fixed pre-028 archive below.
// Creates a NEW database only; NEVER drops/replaces an existing database.
// Does not install 028, change .env, modify source application tables, copy
// evidence bytes, launch the application or initialize/rebind evidence storage.
// Restored copy is retained and set ALLOW_CONNECTIONS=false after inspection.
// On failure, retain all files/databases; sealing is attempted, never deletion.
// Uses --no-owner --no-privileges --no-tablespaces: original ownership, grants
// and tablespace layout are intentionally NOT reproduced or verified.
// Database clone contains copied identities/namespaces and potentially private
// test data. NEVER point the app/evidence helpers at it or use it operationally.
// Windows ACLs/encryption, point-in-time recovery and external files NOT tested.
// Password goes into the short-lived restore child's environment, not arguments;
// this is not protection against privileged local process inspection.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Client } = require('pg');
const backend = path.resolve(__dirname, '../..');
require('dotenv').config({ path: path.join(backend, '.env') });
const SOURCE = 'police_app_rebuild_012_test';
const FOLDER = 'vehicle-pre028-2026-11-30T17-09-18-136Z-1b8e30c5-b6c9-4ced-b98c-99939b01390e';
const ARCHIVE = 'isolated-test-before-028.dump';
const RESTORE = 'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_restore.exe';
let stage = 'PREFLIGHT', targetName = null;
function check(ok) { if (!ok) throw new Error('RESTORE_CHECK_FAILED'); }
function quoted(name) { check(/^[a-z0-9_]+$/.test(name)); return '"' + name + '"'; }
function client(url) { return new Client({connectionString:url, connectionTimeoutMillis:10000, statement_timeout:30000}); }
function run(args, env, timeout) {
  const r = spawnSync(RESTORE, args, {env, shell:false, windowsHide:true, encoding:'utf8',
    timeout, maxBuffer:32*1024*1024, stdio:['ignore','pipe','pipe']});
  check(!r.error && r.status === 0 && !r.signal);
  return { text:r.stdout, diagnostics:Boolean(r.stderr.trim()) };
}
const identitySql = `SELECT current_database() AS database_name,
 to_regclass('public.vehicle_records')::text AS records_table,
 to_regclass('public.vehicle_record_history')::text AS history_table,
 to_regclass('public.vehicle_create_submissions')::text AS receipts_table`;
function pre028(row, expected) {
  check(row && row.database_name === expected && row.records_table === null
    && row.history_table === null && row.receipts_table === null);
}
async function main() {
  check(process.platform === 'win32' && process.argv.length === 3 && process.argv[2] === '--restore-rehearsal-only');
  const sourceUrl = new URL(process.env.DATABASE_URL || '');
  check(['postgres:','postgresql:'].includes(sourceUrl.protocol) && sourceUrl.hostname
    && decodeURIComponent(sourceUrl.pathname) === '/' + SOURCE
    && sourceUrl.username && sourceUrl.password && !sourceUrl.search && !sourceUrl.hash);
  const appData = process.env.LOCALAPPDATA;
  check(typeof appData === 'string' && /^[a-z]:[\\/]/i.test(appData));
  const folder = path.join(appData,'PoliceAppDatabaseBackups',FOLDER);
  const archive = path.join(folder,ARCHIVE);
  // Check directory ancestors without listing/printing private paths.
  let cursor = folder;
  while (true) {
    const s = fs.lstatSync(cursor); check(s.isDirectory() && !s.isSymbolicLink());
    const parent = path.dirname(cursor); if (parent === cursor) break; cursor = parent;
  }
  const summaryFile = path.join(folder,'backup-summary.json');
  const meta = fs.lstatSync(summaryFile); check(meta.isFile() && !meta.isSymbolicLink() && meta.size < 16384);
  const summary = JSON.parse(fs.readFileSync(summaryFile,'utf8'));
  const stat = fs.lstatSync(archive);
  check(summary.schemaVersion === 1 && summary.databaseName === SOURCE && summary.archiveName === ARCHIVE
    && summary.archiveListingPassed === true && summary.migrationInstalledByThisScript === false
    && stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size === summary.archiveBytes
    && stat.size === 4628053);
  const childEnv = {...process.env};
  for (const key of Object.keys(childEnv)) if (/^PG/i.test(key) || key.toUpperCase() === 'DATABASE_URL') delete childEnv[key];
  childEnv.PGCONNECT_TIMEOUT = '10';
  check(/^pg_restore \(PostgreSQL\) 18\./.test(run(['--version'],childEnv,10000).text.trim()));
  const listing = run(['--list',archive],childEnv,60000).text;
  const tables = [...listing.matchAll(/^\d+;\s+\d+\s+\d+\s+TABLE\s+public\s+([a-z_][a-z0-9_]*)\s+/gm)].map(m=>m[1]);
  check(tables.length > 0 && new Set(tables).size === tables.length);
  for (const required of ['officers','persons','traffic_stops','citations']) check(tables.includes(required));
  check(!tables.some(name=>['vehicle_records','vehicle_record_history','vehicle_create_submissions'].includes(name)));
  const source = client(sourceUrl.toString());
  let created = false, copy = null, sealed = false;
  try {
    await source.connect();
    const sourceState = (await source.query(identitySql)).rows[0]; pre028(sourceState,SOURCE);
    console.log('SourceDatabase=' + SOURCE);
    console.log('FixedArchiveSizeListingAndPre028Source=PASS');
    const stamp = new Date().toISOString().replace(/\D/g,'').slice(0,14);
    targetName = 'police_vehicle_restore_028_' + stamp + '_' + randomUUID().slice(0,8);
    check(targetName.length <= 63 && targetName !== SOURCE);
    stage = 'CREATE_NEW_RESTORE_DATABASE';
    check((await source.query('SELECT 1 FROM pg_catalog.pg_database WHERE datname=$1',[targetName])).rows.length === 0);
    // CREATE DATABASE is intentionally outside any transaction; only a fresh name.
    await source.query('CREATE DATABASE ' + quoted(targetName) + ' TEMPLATE template0'); created = true;
    console.log('RestoreDatabase=' + targetName);
    await source.query('REVOKE CONNECT ON DATABASE ' + quoted(targetName) + ' FROM PUBLIC');
    stage = 'RESTORE_ARCHIVE';
    const targetUrl = new URL(sourceUrl.toString()); targetUrl.pathname = '/' + targetName;
    const password = decodeURIComponent(targetUrl.password); targetUrl.password = '';
    let restored;
    try {
      childEnv.PGPASSWORD = password;
      restored = run(['--dbname=' + targetUrl.toString(),'--single-transaction','--exit-on-error',
        '--no-owner','--no-privileges','--no-tablespaces','--no-password',archive],childEnv,300000);
    } finally { delete childEnv.PGPASSWORD; }
    console.log('ArchiveRestoreCommand=PASS');
    console.log('RestoreHadDiagnostics=' + restored.diagnostics);
    stage = 'INSPECT_RESTORED_COPY';
    const connectUrl = new URL(sourceUrl.toString()); connectUrl.pathname = '/' + targetName;
    copy = client(connectUrl.toString()); await copy.connect();
    await copy.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    pre028((await copy.query(identitySql)).rows[0],targetName);
    const actual = (await copy.query(`SELECT c.relname FROM pg_catalog.pg_class c
      JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind IN ('r','p')`)).rows.map(r=>r.relname);
    check(tables.every(name=>actual.includes(name)));
    const counts = (await copy.query(`SELECT
      (SELECT COUNT(*)::text FROM public.officers) AS officers,
      (SELECT COUNT(*)::text FROM public.persons) AS persons,
      (SELECT COUNT(*)::text FROM public.traffic_stops) AS traffic_stops,
      (SELECT COUNT(*)::text FROM public.citations) AS citations`)).rows[0];
    check(Object.values(counts).every(value=>typeof value === 'string' && /^\d+$/.test(value)));
    await copy.query('ROLLBACK'); await copy.end(); copy = null;
    console.log('ArchivedPublicTableDefinitionsPresent=PASS');
    console.log('SelectedRestoredTablesReadable=PASS');
    // Counts are deliberately not claimed equal to a backup-time source snapshot:
    // the earlier backup did not record one and source data may have changed.
    pre028((await source.query(identitySql)).rows[0],SOURCE);
    stage = 'SEAL_RESTORED_COPY';
    await source.query('ALTER DATABASE ' + quoted(targetName) + ' WITH ALLOW_CONNECTIONS false');
    const state = (await source.query('SELECT datallowconn FROM pg_catalog.pg_database WHERE datname=$1',[targetName])).rows[0];
    check(state && state.datallowconn === false); sealed = true;
    const report = {
      schemaVersion:1, sourceDatabase:SOURCE, restoredDatabase:targetName, archiveName:ARCHIVE,
      restoreCommandPassed:true, publicTableDefinitionsChecked:tables.length,
      selectedRestoredTableCounts:counts, allowsConnections:false,
      ownershipAndPrivilegesReproduced:false, externalFilesRestored:false,
      sourceRowEqualityVerified:false, migrationInstalled:false,
      createdAt:new Date().toISOString()
    };
    fs.writeFileSync(path.join(folder,'restore-rehearsal-' + targetName + '.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log('RestoredDatabaseConnectionsDisabled=PASS');
    console.log('VEHICLE_BACKUP_RESTORE_REHEARSAL_PASSED');
    console.log('RestoredCopyRetained=true');
    console.log('OriginalApplicationRowsModifiedByHelper=false');
    console.log('Migration028Installed=false');
    console.log('EvidenceFilesRestored=false');
    console.log('BackupTimeRowEqualityOwnershipPrivilegesAndPhoneTests=NOT_VERIFIED');
  } finally {
    if (copy) {
      try { await copy.end(); } catch { process.exitCode=1; console.error('RestoreCopyConnectionClose=FAILED'); }
    }
    if (created && !sealed) {
      try {
        await source.query('ALTER DATABASE ' + quoted(targetName) + ' WITH ALLOW_CONNECTIONS false');
        const row=(await source.query('SELECT datallowconn FROM pg_catalog.pg_database WHERE datname=$1',[targetName])).rows[0];
        check(row?.datallowconn === false);
        console.log('FailureCleanupRestoredDatabaseConnectionsDisabled=true');
      } catch { console.error('RestoredCopyIsolation=NOT_CONFIRMED; keep the app and evidence tools away from the copy.'); }
    }
    try { await source.end(); } catch { process.exitCode=1; console.error('SourceConnectionClose=FAILED'); }
  }
}
void main().catch(error=>{
  process.exitCode=1;
  const code=error && typeof error.code==='string' && /^[0-9A-Z]{5}$/.test(error.code)?error.code:'NOT_REPORTED';
  console.error('VEHICLE_RESTORE_REHEARSAL_STOPPED');
  console.error('Stage=' + stage); console.error('DatabaseErrorCode=' + code);
  if(targetName)console.error('RestoreDatabase=' + targetName);
  console.error('Any created copy is retained. No automatic deletion, source restore or migration requested.');
  console.error('Stop and review; do not paste raw errors, credentials or connection URLs.');
});
