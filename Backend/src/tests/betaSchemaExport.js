// Save as Backend/src/tests/betaSchemaExport.js
// Run from Backend: node src/tests/betaSchemaExport.js --export-local-schema-only
// SOURCE REVIEW ONLY: no Supabase connection or SQL import is implemented.
// Does not edit .env, source migrations, database rows, roles or triggers.
// Exports public-schema object definitions using a read-only exported snapshot.
// Table rows, login records/password hashes, evidence bytes and local .env are
// NOT exported as data. Function definitions/comments can contain literal text:
// treat this as private review material, not proof the file contains no secrets.
// --schema=public does NOT guarantee all extension/cross-schema dependencies
// are included. Owner/ACL statements are omitted, NOT safely re-created.
// The result is NOT an install-ready beta migration. Never run it in Supabase.
// Files are created in a fresh folder under LOCALAPPDATA, outside this repo.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Client } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const EXPECTED = 'police_app_rebuild_012_test';
const DUMP = 'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe';
let stage = 'PREFLIGHT';
let client;
let began = false;
let childEnv;
function check(ok, issue) {
  if (!ok) { const error = new Error('REVIEW_EXPORT_REFUSED'); error.safeIssue = issue; throw error; }
}
function run(args, timeout) {
  const result = spawnSync(DUMP, args, { env: childEnv || process.env,
    shell: false, windowsHide: true, encoding: 'utf8', timeout,
    maxBuffer: 8 * 1024 * 1024, stdio: ['ignore','pipe','pipe'] });
  check(!result.error && result.status === 0 && !result.signal, 'PG_DUMP_FAILED');
  // Retain a diagnostic-presence flag, never print raw stderr/private paths.
  return { stdout: result.stdout || '', hadDiagnostics: Boolean((result.stderr || '').trim()) };
}
async function main() {
  check(process.platform === 'win32' && process.argv.length === 3
    && process.argv[2] === '--export-local-schema-only', 'EXPLICIT_WINDOWS_EXPORT_FLAG_REQUIRED');
  const raw = process.env.DATABASE_URL || '';
  const uri = new URL(raw);
  check(['postgres:','postgresql:'].includes(uri.protocol)
    && ['localhost','127.0.0.1','[::1]','::1'].includes(uri.hostname.toLowerCase())
    && decodeURIComponent(uri.pathname) === '/' + EXPECTED
    && uri.username && uri.password && !uri.search && !uri.hash, 'LOCAL_SOURCE_CONNECTION_REVIEW_REQUIRED');
  const version = run(['--version'], 10000);
  check(/^pg_dump \(PostgreSQL\) 18\./.test(version.stdout.trim()), 'PG_DUMP_18_REQUIRED');
  client = new Client({ connectionString: raw, connectionTimeoutMillis: 10000,
    statement_timeout: 15000, query_timeout: 20000, application_name: 'police-beta-schema-review-export' });
  client.on('error', () => {});
  stage = 'SOURCE_SNAPSHOT';
  await client.connect();
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  began = true;
  await client.query("SET LOCAL idle_in_transaction_session_timeout = '180s'");
  const identity = await client.query(`SELECT current_database() AS database_name,
    current_setting('server_version_num') AS server_version_num,
    current_setting('transaction_read_only') AS read_only`);
  const row = identity.rows[0];
  check(identity.rows.length === 1 && row.database_name === EXPECTED && row.read_only === 'on'
    && Number(row.server_version_num) >= 120000 && Number(row.server_version_num) < 190000, 'SOURCE_IDENTITY_OR_VERSION_MISMATCH');
  const tables = (await client.query(`SELECT tablename FROM pg_catalog.pg_tables
    WHERE schemaname='public' ORDER BY tablename`)).rows;
  check(tables.length === 67, 'SOURCE_TABLE_INVENTORY_CHANGED_REVIEW_REQUIRED');
  const extensions = (await client.query(`SELECT e.extname, e.extversion, n.nspname AS schema_name
    FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace
    ORDER BY e.extname`)).rows;
  const guards = (await client.query(`SELECT p.oid::regprocedure::text AS routine
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.prokind IN ('f','p') AND (
      p.prosrc ILIKE '%police_app_rebuild_012_test%' OR p.prosrc ILIKE '%ISOLATED_TEST%'
      OR p.prosrc ILIKE '%current_database%') ORDER BY routine`)).rows;
  check(guards.length === 13, 'SOURCE_GUARD_INVENTORY_CHANGED_REVIEW_REQUIRED');
  const snapshot = (await client.query('SELECT pg_export_snapshot() AS snapshot')).rows[0]?.snapshot;
  check(typeof snapshot === 'string' && /^[0-9A-Fa-f-]+$/.test(snapshot), 'SNAPSHOT_UNAVAILABLE');
  const appData = process.env.LOCALAPPDATA;
  check(typeof appData === 'string' && /^[A-Za-z]:[\\/]/.test(appData), 'LOCAL_APPLICATION_DATA_UNAVAILABLE');
  const root = path.join(appData, 'PoliceAppBetaSchemaReviews');
  let cursor = root;
  while (true) {
    try { const stat = fs.lstatSync(cursor); check(stat.isDirectory() && !stat.isSymbolicLink(), 'REVIEW_PATH_REDIRECTED'); }
    catch (error) { if (!error || error.code !== 'ENOENT') throw error; }
    const parent = path.dirname(cursor); if (parent === cursor) break; cursor = parent;
  }
  fs.mkdirSync(root, { recursive: true });
  const folderName = 'source-schema-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID();
  const folder = path.join(root, folderName);
  fs.mkdirSync(folder);
  const sqlPath = path.join(folder, 'local-public-schema-review.sql');
  childEnv = { ...process.env };
  for (const key of Object.keys(childEnv)) {
    if (/^PG/i.test(key) || key.toUpperCase() === 'DATABASE_URL') delete childEnv[key];
  }
  childEnv.PGPASSWORD = decodeURIComponent(uri.password);
  childEnv.PGCONNECT_TIMEOUT = '10';
  uri.password = '';
  stage = 'SCHEMA_ONLY_EXPORT';
  const exported = run(['--dbname=' + uri.toString(), '--schema-only', '--schema=public',
    '--no-owner', '--no-acl', '--no-tablespaces', '--no-publications', '--no-subscriptions',
    '--no-password', '--encoding=UTF8', '--lock-wait-timeout=10000', '--format=plain',
    '--snapshot=' + snapshot, '--file=' + sqlPath], 90000);
  delete childEnv.PGPASSWORD;
  const stat = fs.lstatSync(sqlPath);
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 32 * 1024 * 1024, 'EXPORT_SIZE_OR_TYPE_INVALID');
  const bytes = fs.readFileSync(sqlPath);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const summary = {
    schemaVersion: 1, sourceDatabase: EXPECTED, tableCount: tables.length,
    matchingGuardRoutineCount: guards.length, tables: tables.map(t => t.tablename),
    extensions, matchingGuardRoutines: guards.map(g => g.routine),
    schemaOnly: true, ownersAndPrivilegesOmitted: true, dependencyReviewRequired: true,
    deploymentGuardChangesRequired: true, installReady: false,
    dumpHadDiagnostics: exported.hadDiagnostics, fileName: path.basename(sqlPath),
    fileBytes: stat.size, fileSha256: sha256, createdAt: new Date().toISOString()
  };
  fs.writeFileSync(path.join(folder, 'review-summary.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
  await client.query('ROLLBACK');
  began = false;
  console.log('SourceDatabase=' + EXPECTED);
  console.log('PublicTableCount=' + tables.length);
  console.log('MatchingGuardRoutineCount=' + guards.length);
  console.log('SharedReadOnlySnapshot=PASS');
  console.log('SchemaOnlyExport=PASS');
  console.log('DumpHadDiagnostics=' + exported.hadDiagnostics);
  console.log('ReviewFolderName=' + folderName);
  console.log('ExportBytes=' + stat.size);
  console.log('SourceTableDataExported=false');
  console.log('EnvFilesModified=false');
  console.log('SupabaseConnectionOrImportRequested=false');
  console.log('BetaInstallReady=false');
  console.log('BETA_SCHEMA_REVIEW_EXPORT_PASSED');
}
void main().catch(error => {
  process.exitCode = 1;
  const issue = error && typeof error.safeIssue === 'string' && /^[A-Z0-9_]+$/.test(error.safeIssue)
    ? error.safeIssue : 'NOT_CLASSIFIED';
  console.error('BETA_SCHEMA_REVIEW_EXPORT_STOPPED');
  console.error('Stage=' + stage);
  console.error('SafeIssue=' + issue);
  console.error('Do not run or import any partial export. Leave settings and source data unchanged.');
  console.error('No cloud connection/import is implemented. Do not paste raw errors or credentials.');
}).finally(async () => {
  if (childEnv) delete childEnv.PGPASSWORD;
  if (client) {
    if (began) { try { await client.query('ROLLBACK'); } catch {} }
    try { await client.end(); }
    catch { process.exitCode=1; console.error('SourceConnectionClose=NOT_CONFIRMED'); }
  }
});
