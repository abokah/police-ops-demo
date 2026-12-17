// Save as Backend/src/tests/vehiclePreMigrationBackup.js
// Run: node src/tests/vehiclePreMigrationBackup.js --backup-test-only
// Creates a database archive OUTSIDE the repository under LOCALAPPDATA.
// Does not install migrations, restore, drop databases, copy evidence files,
// alter .env or print credentials. The archive can contain private test data:
// do not commit, upload or share it. Encryption/Windows ACLs are not certified.
// Password is passed only in the dump child's environment, not its arguments.
// Environment variables are not a secret vault against local process inspection.
// Archive listing is NOT a restore rehearsal. Leave partial files on failure.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Client } = require('pg');
const backend = path.resolve(__dirname, '../..');
require('dotenv').config({ path: path.join(backend, '.env') });
const DATABASE = 'police_app_rebuild_012_test';
const bin = 'C:\\Program Files\\PostgreSQL\\18\\bin';
let stage = 'PREFLIGHT';
function check(ok) { if (!ok) throw new Error('BACKUP_CHECK_FAILED'); }
function run(executable, args, env, timeout) {
  const result = spawnSync(executable, args, { env, shell: false, windowsHide: true,
    encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore','pipe','pipe'] });
  check(!result.error && result.status === 0 && !result.signal);
  return result.stdout;
}
async function main() {
  check(process.platform === 'win32' && process.argv.length === 3 && process.argv[2] === '--backup-test-only');
  const raw = process.env.DATABASE_URL || '';
  const url = new URL(raw);
  check(['postgres:','postgresql:'].includes(url.protocol) && url.hostname
    && decodeURIComponent(url.pathname) === '/' + DATABASE);
  // Refuse unsupported URI options rather than silently changing TLS/connection behavior.
  check(url.search === '' && url.hash === '' && url.username && url.password);
  const dump = path.join(bin, 'pg_dump.exe'), restore = path.join(bin, 'pg_restore.exe');
  check(/^pg_dump \(PostgreSQL\) 18\./.test(run(dump, ['--version'], process.env, 10000).trim()));
  check(/^pg_restore \(PostgreSQL\) 18\./.test(run(restore, ['--version'], process.env, 10000).trim()));
  const client = new Client({ connectionString: raw, connectionTimeoutMillis: 10000, statement_timeout: 10000 });
  try {
    await client.connect();
    const result = await client.query(`SELECT current_database() AS database_name,
      current_setting('server_version_num') AS server_version_num,
      to_regclass('public.vehicle_records')::text AS records_table,
      to_regclass('public.vehicle_record_history')::text AS history_table,
      to_regclass('public.vehicle_create_submissions')::text AS receipts_table`);
    const row = result.rows[0];
    check(result.rows.length === 1 && row.database_name === DATABASE
      && Number(row.server_version_num) >= 120000 && Number(row.server_version_num) < 190000
      && row.records_table === null && row.history_table === null && row.receipts_table === null);
  } finally { await client.end(); }
  console.log('Database=' + DATABASE);
  console.log('PreMigrationDatabaseAndTools=PASS');
  const appData = process.env.LOCALAPPDATA;
  check(typeof appData === 'string' && /^[A-Za-z]:[\\/]/.test(appData));
  const root = path.join(appData, 'PoliceAppDatabaseBackups');
  // Refuse observable links along an existing backup path; no repair or removal.
  let cursor = root;
  while (true) {
    try { const stat = fs.lstatSync(cursor); check(stat.isDirectory() && !stat.isSymbolicLink()); }
    catch (error) { if (!error || error.code !== 'ENOENT') throw error; }
    const parent = path.dirname(cursor); if (parent === cursor) break; cursor = parent;
  }
  fs.mkdirSync(root, { recursive: true });
  const folderName = 'vehicle-pre028-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID();
  const folder = path.join(root, folderName);
  fs.mkdirSync(folder); // Fresh unique directory; never reuse an earlier archive.
  const archive = path.join(folder, 'isolated-test-before-028.dump');
  const childEnv = { ...process.env };
  for (const key of Object.keys(childEnv)) {
    if (/^PG/i.test(key) || key.toUpperCase() === 'DATABASE_URL') delete childEnv[key];
  }
  childEnv.PGPASSWORD = decodeURIComponent(url.password);
  childEnv.PGCONNECT_TIMEOUT = '10';
  // Remove password from connection arguments. No URL/options are printed.
  url.password = '';
  stage = 'DUMP';
  try {
    run(dump, ['--dbname=' + url.toString(), '--format=custom', '--no-password',
      '--lock-wait-timeout=10000', '--file=' + archive], childEnv, 300000);
  } finally { delete childEnv.PGPASSWORD; }
  const stat = fs.lstatSync(archive);
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0);
  stage = 'ARCHIVE_LIST';
  const listing = run(restore, ['--list', archive], childEnv, 60000);
  check(listing.includes('; Archive created at') && listing.includes('TABLE'));
  fs.writeFileSync(path.join(folder, 'backup-summary.json'), JSON.stringify({
    schemaVersion: 1, databaseName: DATABASE, archiveName: path.basename(archive),
    archiveBytes: stat.size, archiveListingPassed: true, restoreRehearsalPassed: false,
    migrationInstalledByThisScript: false, createdAt: new Date().toISOString()
  }, null, 2) + '\n', { flag: 'wx' });
  console.log('BackupFolderName=' + folderName);
  console.log('ArchiveBytes=' + stat.size);
  console.log('CustomFormatArchiveCreated=PASS');
  console.log('ArchiveTableOfContents=PASS');
  console.log('VEHICLE_PRE_MIGRATION_BACKUP_CREATED');
  console.log('RestoreRehearsal=NOT_RUN');
  console.log('MigrationInstalledByThisScript=false');
  console.log('EvidenceFilesCopied=false');
  console.log('BackupEncryptionAndWindowsACL=NOT_VERIFIED');
}
void main().catch(error => {
  process.exitCode = 1;
  const code = error && typeof error.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code) ? error.code : 'NOT_REPORTED';
  console.error('VEHICLE_BACKUP_STOPPED');
  console.error('Stage=' + stage);
  console.error('DatabaseErrorCode=' + code);
  console.error('Leave any partial archive untouched; do not treat it as a verified backup.');
  console.error('No restore or migration requested. Do not paste raw errors, passwords or connection URLs.');
});
