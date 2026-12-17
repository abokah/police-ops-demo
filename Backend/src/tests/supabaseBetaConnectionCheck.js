// Save as Backend/src/tests/supabaseBetaConnectionCheck.js
// Use the accompanying PowerShell Read-Host -AsSecureString command.
// This revision requires --ca-file pointing to the CA downloaded directly
// from the authenticated Supabase project's SSL Configuration page.
// CA trust is scoped to THIS client. No Windows/global trust store is modified.
// This revision has NO URL prompt. It pins the non-secret Session pooler
// parameters already supplied by the operator. Password arrives over stdin,
// never in process arguments, an environment variable or an application file.
// Does not load/change .env, import data, create buckets or change permissions.
// Strict TLS plus a READ ONLY transaction. Connectivity is not app readiness.
// Password necessarily exists briefly in process memory; this is not protection
// against a compromised/local-privileged machine. Never log raw diagnostics.
'use strict';
const { Client } = require('pg');
const { TextDecoder } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const { X509Certificate } = require('node:crypto');
const TARGET = Object.freeze({
  host: 'aws-0-eu-west-1.pooler.supabase.com',
  port: 5432,
  database: 'postgres',
  user: 'postgres.kkqorffwefdbyoxsptpq'
});
let stage = 'INPUT';
let client;
let began = false;
const ISSUES = Object.freeze({
  PASSWORD_PIPE_REQUIRED: 'Use the accompanying masked-password PowerShell command with --ca-file, not the old URL-prompt command.',
  CA_FILE_REQUIRED: 'Supply --ca-file followed by the full path of the CA certificate downloaded from your Supabase dashboard.',
  CA_FILE_UNAVAILABLE: 'The CA file could not be opened safely. Confirm its location; do not install it or disable verification.',
  CA_FILE_INVALID: 'The file must contain one PEM CA certificate, without a private key. Redownload only from the authenticated Supabase dashboard.',
  CA_VALIDITY_CHECK_FAILED: 'The CA certificate is outside its validity dates or the system clock needs checking. Do not bypass this check.',
  PASSWORD_INPUT_INVALID: 'Password input was empty, too long or contained a line break. Enter only the database password at the masked prompt.',
  TLS_BYPASS_DETECTED: 'TLS verification is disabled in this terminal environment. Do not bypass verification.',
  READ_ONLY_RESULT_INVALID: 'The read-only query did not return the expected database state.'
});
function check(condition, reason) {
  if (!condition) { const error = new Error('CHECK_REFUSED'); error.safeReason = reason; throw error; }
}
const watchdog = setTimeout(() => {
  console.error('SUPABASE_READ_ONLY_CHECK_TIMEOUT');
  console.error('No imports or application writes were requested. Leave .env unchanged.');
  process.exit(1);
}, 90000);
function loadCertificate() {
  check(process.argv.length === 5 && process.argv[2] === '--password-stdin'
    && process.argv[3] === '--ca-file' && path.isAbsolute(process.argv[4]), 'CA_FILE_REQUIRED');
  let file;
  let bytes;
  try {
    const named = fs.lstatSync(process.argv[4]);
    check(named.isFile() && !named.isSymbolicLink() && named.size > 0 && named.size <= 65536, 'CA_FILE_INVALID');
    file = fs.openSync(process.argv[4], 'r');
    const opened = fs.fstatSync(file);
    check(opened.isFile() && opened.dev === named.dev && opened.ino === named.ino
      && opened.size === named.size, 'CA_FILE_INVALID');
    const buffer = Buffer.alloc(65537);
    let used = 0;
    while (used < buffer.length) {
      const count = fs.readSync(file, buffer, used, buffer.length - used, null);
      if (count === 0) break;
      used += count;
    }
    const after = fs.fstatSync(file);
    check(used === opened.size && after.size === opened.size
      && after.mtimeMs === opened.mtimeMs && used <= 65536, 'CA_FILE_INVALID');
    bytes = Buffer.from(buffer.subarray(0, used));
  } catch (error) {
    if (error && error.safeReason) throw error;
    check(false, 'CA_FILE_UNAVAILABLE');
  } finally {
    if (file !== undefined) fs.closeSync(file);
  }
  let text;
  let certificate;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim();
    check(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)
      && (text.match(/-----BEGIN CERTIFICATE-----/g) || []).length === 1
      && !text.includes('PRIVATE KEY'), 'CA_FILE_INVALID');
    certificate = new X509Certificate(text);
    check(certificate.ca === true, 'CA_FILE_INVALID');
  } catch (error) {
    if (error && error.safeReason) throw error;
    check(false, 'CA_FILE_INVALID');
  }
  const now = Date.now();
  const from = Date.parse(certificate.validFrom);
  const to = Date.parse(certificate.validTo);
  check(Number.isFinite(from) && Number.isFinite(to) && now >= from && now <= to, 'CA_VALIDITY_CHECK_FAILED');
  // Parsing does NOT independently authenticate the download's provenance.
  // The operator must obtain this public CA from Supabase, never an error page.
  console.log('DownloadedCaParsedAndWithinValidity=PASS');
  return bytes;
}
async function readPassword() {
  check(!process.stdin.isTTY, 'PASSWORD_PIPE_REQUIRED');
  const chunks = [];
  let length = 0;
  let combined;
  try {
    for await (const part of process.stdin) {
      const bytes = Buffer.isBuffer(part) ? part : Buffer.from(part, 'utf8');
      chunks.push(bytes);
      length += bytes.length;
      check(length <= 16384, 'PASSWORD_INPUT_INVALID');
    }
    combined = Buffer.concat(chunks);
    let value;
    try { value = new TextDecoder('utf-8', { fatal: true }).decode(combined); }
    catch { check(false, 'PASSWORD_INPUT_INVALID'); }
    // Remove exactly the single line terminator added by the PowerShell pipe.
    // Do not trim: leading/trailing spaces may belong to a real password.
    value = value.replace(/\r?\n$/, '');
    check(value.length > 0 && value.length <= 4096 && !/[\r\n\x00]/.test(value), 'PASSWORD_INPUT_INVALID');
    return value;
  } finally {
    for (const chunk of chunks) chunk.fill(0);
    if (combined) combined.fill(0);
  }
}
async function main() {
  check(process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0', 'TLS_BYPASS_DETECTED');
  console.log('SUPABASE BETA: read-only connectivity check.');
  console.log('HelperMode=FIXED_BETA_SESSION_POOLER_EXPLICIT_CA_PASSWORD_STDIN');
  stage = 'CA_FILE';
  const ca = loadCertificate();
  stage = 'INPUT';
  let password = await readPassword();
  stage = 'CONNECT';
  client = new Client({ ...TARGET, password,
    ssl: { ca, rejectUnauthorized: true, servername: TARGET.host },
    connectionTimeoutMillis: 15000, query_timeout: 15000,
    statement_timeout: 15000, application_name: 'police-beta-readonly-preflight'
  });
  password = undefined;
  client.on('error', () => { /* Do not forward raw connection errors. */ });
  await client.connect();
  stage = 'READ_ONLY_QUERY';
  await client.query('BEGIN READ ONLY');
  began = true;
  const result = await client.query(`SELECT current_database() AS database_name,
    current_setting('transaction_read_only') AS read_only,
    (SELECT COUNT(*)::integer FROM information_schema.tables
     WHERE table_schema='public' AND table_type='BASE TABLE') AS public_tables`);
  const row = result.rows[0];
  check(result.rows.length === 1 && row.database_name === 'postgres' && row.read_only === 'on'
    && Number.isInteger(row.public_tables) && row.public_tables >= 0, 'READ_ONLY_RESULT_INVALID');
  await client.query('ROLLBACK');
  began = false;
  console.log('ExpectedSupabaseProjectRoute=PASS');
  console.log('CertificateVerifyingTLSConnection=PASS');
  console.log('Database=' + row.database_name);
  console.log('ReadOnlyTransaction=PASS');
  console.log('VisiblePublicBaseTables=' + row.public_tables);
  console.log('SUPABASE_READ_ONLY_CONNECTION_CHECK_PASSED');
  console.log('EnvFilesModified=false');
  console.log('ApplicationWritesOrImportsRequested=false');
  console.log('ApplicationAuthorizationRlsAndPhotoStorage=NOT_TESTED');
}
void main().catch(error => {
  process.exitCode = 1;
  const code = error && typeof error.code === 'string'
    && /^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN|DEPTH_ZERO_SELF_SIGNED_CERT|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(error.code)
    ? error.code : 'NOT_REPORTED';
  const issue = error && Object.prototype.hasOwnProperty.call(ISSUES, error.safeReason) ? error.safeReason : 'NOT_CLASSIFIED';
  console.error('SUPABASE_READ_ONLY_CONNECTION_CHECK_STOPPED');
  console.error('Stage=' + stage);
  console.error('FailureCode=' + code);
  console.error('SafeIssue=' + issue);
  if (issue !== 'NOT_CLASSIFIED') console.error(ISSUES[issue]);
  console.error('Leave .env unchanged. Do not paste raw errors, passwords or keys.');
  console.error('Do not disable TLS verification or database safeguards to make this pass.');
}).finally(async () => {
  if (client) {
    if (began) { try { await client.query('ROLLBACK'); } catch { /* No writes requested. */ } }
    try { await client.end(); }
    catch { process.exitCode = 1; console.error('StandaloneConnectionClose=NOT_CONFIRMED'); }
  }
  clearTimeout(watchdog);
});
