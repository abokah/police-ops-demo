// Save as Backend/src/tests/supabaseSchemaRollbackRehearsal.js
// First: node --check src/tests/supabaseSchemaRollbackRehearsal.js
// Execution requires the separate masked-password PowerShell command:
// node ... --rehearse-beta-schema-rollback-only --ca-file <downloaded-CA>
//
// APPROVED SCOPE: temporary DDL in the pinned, initially empty Supabase beta
// public schema, in ONE transaction that is explicitly ROLLED BACK.
// NO installation/commit mode, row imports, seeds, app-function calls, .env
// changes, RLS disabling, source-file rewrites, role changes or public uploads.
// Temporarily tries btree_gist 1.7 in extensions; does not change pgcrypto.
// Original test-only guards and namespace constraints remain unchanged.
// Excludes dump session settings/comments and existing-public-schema creation.
// Compiles newly created function definitions after tables exist, but does NOT
// exercise trigger behavior, authorization, replay, SQL inside lazy PL/pgSQL
// paths, data compatibility, cloud-photo storage or full constraint equivalence.
// This is a DDL rehearsal, not a beta-ready migration or production proof.
//
// STOP other schema changes/tests. On failure, leave settings untouched and
// report only sanitized status; never auto-rerun, drop objects, or weaken TLS.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash, X509Certificate } = require('node:crypto');
const { TextDecoder } = require('node:util');
const { Client } = require('pg');
const TARGET = Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,
  database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const FOLDER = 'source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const EXPECTED_TABLES = `accident_evidence_storage_namespace accident_lighting_lookup
accident_road_condition_lookup accident_weather_lookup backup_request_dispatch
backup_request_messages backup_request_submissions backup_requests backup_severity_lookup
backup_status_lookup citation_review_events citation_review_requests citations citizen_accounts
citizen_citation_access citizen_password_change_intents citizen_profile_change_receipts
citizen_report_attachment_bytes citizen_report_attachments citizen_report_status_events
citizen_report_submissions citizen_report_thread_messages citizen_report_threads citizen_reports
citizen_update_events citizen_update_seen dispatch_alert_acknowledgements dispatch_request_alerts
dispatch_status_lookup dispatch_units help_request_dispatch help_requests
incident_accident_attachment_history incident_accident_attachment_submissions
incident_accident_attachments incident_accident_history incident_accident_scenes
incident_accident_submissions incident_assignments incident_edit_history incident_parties
incident_party_roles incident_status_history incident_status_lookup incident_submissions incidents
officer_profile_history officers payment_transactions person_submissions persons roster_countries
roster_operating_regions roster_settings staff_extra_shift_history staff_extra_shift_requests
staff_extra_shift_submissions staff_shift_assignments staff_shift_history staff_shift_submissions
staff_shifts traffic_stop_submissions traffic_stops vehicle_create_submissions vehicle_record_history
vehicle_records violation_codes`.trim().split(/\s+/).sort();
const ISSUES = {
  EXPLICIT_MODE_REQUIRED:'Use the documented rollback-only command with --ca-file.',
  CA_FILE_INVALID:'Use the single valid PEM CA downloaded directly from the authenticated Supabase dashboard.',
  TLS_BYPASS_DETECTED:'Do not disable TLS verification in this terminal.',
  SOURCE_SNAPSHOT_MISMATCH:'The local export or summary differs from the approved review checkpoint. Do not edit hashes or bypass the check.',
  SOURCE_SQL_REVIEW_REQUIRED:'An unreviewed SQL form was found. No cloud DDL should be attempted; review the reported statement number.',
  PASSWORD_INPUT_INVALID:'Enter only the database password at the masked prompt.',
  TARGET_NOT_EMPTY_OR_CHANGED:'The target version, public objects, extension state or schemas differ from the expected empty beta project.',
  TARGET_STATE_NOT_RESTORED:'Post-run catalog checks did not confirm the starting state. Stop; do not clean up or retry automatically.',
  REHEARSAL_OBJECT_CHECK_FAILED:'Temporary objects did not match the reviewed inventory.',
  ROLLBACK_NOT_CONFIRMED:'Rollback was not acknowledged. Stop; do not assume the target state.',
  REHEARSAL_FAILED:'A rehearsal statement failed. Use only the sanitized code and statement information.'
};
let stage = 'PREFLIGHT', client, inTransaction = false, beforeState;
let sourceStatement = null, noticeCount = 0;
function check(ok, issue) { if (!ok) { const e=new Error('REHEARSAL_REFUSED'); e.safeIssue=issue; throw e; } }
const digest = value => createHash('sha256').update(value).digest('hex');
function readBounded(filename, maximum) {
  const stat=fs.lstatSync(filename);
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size>0 && stat.size<=maximum,'SOURCE_SNAPSHOT_MISMATCH');
  const bytes=fs.readFileSync(filename);
  check(bytes.length===stat.size && bytes.length<=maximum,'SOURCE_SNAPSHOT_MISMATCH');
  return bytes;
}
function caCertificate(filename) {
  try {
    const bytes=readBounded(filename,65536), text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
    check(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)
      && (text.match(/-----BEGIN CERTIFICATE-----/g)||[]).length===1 && !text.includes('PRIVATE KEY'),'CA_FILE_INVALID');
    const ca=new X509Certificate(text), now=Date.now();
    check(ca.ca && now>=Date.parse(ca.validFrom) && now<=Date.parse(ca.validTo),'CA_FILE_INVALID');
    return bytes;
  } catch { check(false,'CA_FILE_INVALID'); }
}
async function readPassword() {
  check(!process.stdin.isTTY,'PASSWORD_INPUT_INVALID');
  const chunks=[]; let size=0, combined;
  try {
    for await(const part of process.stdin) {
      const bytes=Buffer.isBuffer(part)?part:Buffer.from(part,'utf8'); chunks.push(bytes); size+=bytes.length;
      check(size<=16384,'PASSWORD_INPUT_INVALID');
    }
    combined=Buffer.concat(chunks);
    const password=new TextDecoder('utf-8',{fatal:true}).decode(combined).replace(/\r?\n$/,'');
    check(password.length>0 && password.length<=4096 && !/[\r\n\x00]/.test(password),'PASSWORD_INPUT_INVALID');
    return password;
  } finally { for(const bytes of chunks)bytes.fill(0); if(combined)combined.fill(0); }
}
function leadingCode(text) {
  let value=text;
  while(true) {
    value=value.trimStart();
    if(value.startsWith('--')) { const n=value.indexOf('\n'); if(n<0)return ''; value=value.slice(n+1); continue; }
    if(value.startsWith('/*')) {
      let depth=1,i=2;
      for(;i<value.length && depth;i++) {
        if(value.slice(i,i+2)==='/*'){depth++;i++;}
        else if(value.slice(i,i+2)==='*/'){depth--;i++;}
      }
      check(depth===0,'SOURCE_SQL_REVIEW_REQUIRED'); value=value.slice(i); continue;
    }
    return value.trimEnd();
  }
}
// Delimiter scanner, not a complete PostgreSQL grammar. Unknown top-level
// command forms are refused below. Dollar-quoted function bodies stay opaque.
function splitSql(sql) {
  const statements=[]; let start=0,i=0,state='normal',tag='',depth=0,escape=false;
  while(i<sql.length) {
    const c=sql[i],next=sql[i+1];
    if(state==='line'){if(c==='\n')state='normal';i++;continue;}
    if(state==='block'){
      if(c==='/'&&next==='*'){depth++;i+=2;continue;}
      if(c==='*'&&next==='/'){if(--depth===0)state='normal';i+=2;continue;}
      i++;continue;
    }
    if(state==='single'){
      if(escape&&c==='\\'){i+=2;continue;}
      if(c==="'"&&next==="'"){i+=2;continue;}
      if(c==="'")state='normal';i++;continue;
    }
    if(state==='double'){
      if(c==='"'&&next==='"'){i+=2;continue;}
      if(c==='"')state='normal';i++;continue;
    }
    if(state==='dollar'){
      if(sql.startsWith(tag,i)){i+=tag.length;state='normal';continue;}
      i++;continue;
    }
    if(c==='-'&&next==='-'){state='line';i+=2;continue;}
    if(c==='/'&&next==='*'){state='block';depth=1;i+=2;continue;}
    if(c==="'"){
      escape=/[eE]/.test(sql[i-1]||'') && !/[A-Za-z0-9_$]/.test(sql[i-2]||'');
      state='single';i++;continue;
    }
    if(c==='"'){state='double';i++;continue;}
    if(c==='$'&&!/[A-Za-z0-9_$]/.test(sql[i-1]||'')){
      const found=/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if(found){tag=found[0];state='dollar';i+=tag.length;continue;}
    }
    if(c===';'){
      const code=leadingCode(sql.slice(start,i+1));
      if(code)statements.push(code);
      start=i+1;
    }
    i++;
  }
  check((state==='normal'||state==='line') && leadingCode(sql.slice(start))==='','SOURCE_SQL_REVIEW_REQUIRED');
  return statements;
}
function prepareSource() {
  const root=path.join(process.env.LOCALAPPDATA||'', 'PoliceAppBetaSchemaReviews', FOLDER);
  check(path.isAbsolute(root),'SOURCE_SNAPSHOT_MISMATCH');
  const summary=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(readBounded(path.join(root,'review-summary.json'),1024*1024)));
  const bytes=readBounded(path.join(root,'local-public-schema-review.sql'),1024*1024);
  check(summary.sourceDatabase==='police_app_rebuild_012_test' && summary.schemaOnly===true
    && summary.ownersAndPrivilegesOmitted===true && summary.installReady===false
    && summary.tableCount===67 && summary.matchingGuardRoutineCount===13
    && summary.fileName==='local-public-schema-review.sql' && summary.fileBytes===266433
    && bytes.length===266433 && digest(bytes)===summary.fileSha256
    && JSON.stringify([...summary.tables].sort())===JSON.stringify(EXPECTED_TABLES),'SOURCE_SNAPSHOT_MISMATCH');
  let sql=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  check(/^-- Dumped from database version 18\.6\r?$/m.test(sql)
    && /^-- Dumped by pg_dump version 18\.6\r?$/m.test(sql),'SOURCE_SNAPSHOT_MISMATCH');
  const controls=[...sql.matchAll(/^\\(restrict|unrestrict)[ \t]+([A-Za-z0-9]+)[ \t]*\r?$/gm)];
  check(controls.length===2 && controls[0][1]==='restrict' && controls[1][1]==='unrestrict'
    && controls[0][2]===controls[1][2]
    && controls[0].index<sql.indexOf('CREATE FUNCTION public.')
    && leadingCode(sql.slice(controls[1].index+controls[1][0].length))==='','SOURCE_SQL_REVIEW_REQUIRED');
  // psql-only safety markers are not SQL; remove only the validated pair.
  sql=sql.replace(/^\\(?:unrestrict|restrict)[ \t]+[A-Za-z0-9]+[ \t]*\r?$/gm,'');
  const statements=splitSql(sql), ddl=[], functions=[], tables=[], functionNames=[];
  let schemasSkipped=0, settingsSkipped=0, commentsSkipped=0, triggerCount=0;
  const sourceSettings=new Set([
    'SET statement_timeout = 0;','SET lock_timeout = 0;',
    'SET idle_in_transaction_session_timeout = 0;','SET transaction_timeout = 0;',
    "SET client_encoding = 'UTF8';",'SET standard_conforming_strings = on;',
    'SET check_function_bodies = false;','SET xmloption = content;',
    'SET client_min_messages = warning;','SET row_security = off;',
    'SET default_table_access_method = heap;'
  ]);
  for(let n=0;n<statements.length;n++) {
    const s=statements[n];sourceStatement=n+1;
    if(sourceSettings.has(s)){settingsSkipped++;continue;}
    if(/^SELECT pg_catalog\.set_config\('search_path', '', false\);$/.test(s)){settingsSkipped++;continue;}
    if(s==='CREATE SCHEMA public;'){schemasSkipped++;continue;}
    if(/^COMMENT ON\s/.test(s)){commentsSkipped++;continue;}
    let match;
    if((match=/^CREATE FUNCTION public\.([a-z_][a-z0-9_]*)\(/.exec(s))){
      const body=/\bAS\s+(\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$)/.exec(s);
      check(body && /\bLANGUAGE\s+(?:plpgsql|sql)\b/i.test(s.slice(0,body.index))
        && !/\bSECURITY\s+DEFINER\b/i.test(s.slice(0,body.index)),'SOURCE_SQL_REVIEW_REQUIRED');
      functions.push(s);functionNames.push(match[1]);
    } else if((match=/^CREATE TABLE public\.([a-z_][a-z0-9_]*)\s*\(/.exec(s))){
      check(EXPECTED_TABLES.includes(match[1]),'SOURCE_SQL_REVIEW_REQUIRED');tables.push(match[1]);
    } else if(/^ALTER TABLE (?:ONLY )?public\.[a-z_][a-z0-9_]*\s+(?:ADD CONSTRAINT\s|ALTER COLUMN\s|ENABLE ROW LEVEL SECURITY\s*;|FORCE ROW LEVEL SECURITY\s*;)/.test(s)){
      check(!/\bDISABLE\s+TRIGGER\b|\bOWNER\s+TO\b|\bDROP\s|\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b/i.test(s),'SOURCE_SQL_REVIEW_REQUIRED');
    } else if(/^CREATE (?:UNIQUE )?INDEX [a-z_][a-z0-9_]* ON (?:ONLY )?public\.[a-z_][a-z0-9_]*\s/.test(s)){
      // Indexes on newly created public tables only.
    } else if(/^CREATE (?:CONSTRAINT )?TRIGGER [a-z_][a-z0-9_]*\s/.test(s)){
      check(/\bON public\.[a-z_][a-z0-9_]*\b/.test(s)
        && /\bEXECUTE FUNCTION public\.[a-z_][a-z0-9_]*\(/.test(s),'SOURCE_SQL_REVIEW_REQUIRED');triggerCount++;
    } else {check(false,'SOURCE_SQL_REVIEW_REQUIRED');}
    ddl.push(s);
  }
  check(schemasSkipped===1 && settingsSkipped>=10 && functions.length>13 && triggerCount>0
    && JSON.stringify(tables.sort())===JSON.stringify(EXPECTED_TABLES),'SOURCE_SNAPSHOT_MISMATCH');
  sourceStatement=null;
  return {ddl,functions,functionNames:[...new Set(functionNames)],triggerCount,
    schemasSkipped,settingsSkipped,commentsSkipped};
}
const STATE_SQL=`SELECT jsonb_build_object(
 'schemas',(SELECT COALESCE(jsonb_agg(jsonb_build_array(nspname,nspowner,nspacl) ORDER BY nspname),'[]'::jsonb) FROM pg_catalog.pg_namespace WHERE nspname IN ('public','extensions')),
 'extensions',(SELECT COALESCE(jsonb_agg(jsonb_build_array(e.extname,e.extversion,n.nspname,e.extowner) ORDER BY e.extname),'[]'::jsonb) FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace),
 'relations',(SELECT COALESCE(jsonb_agg(jsonb_build_array(c.relname,c.relkind,c.relowner,c.relacl,c.relrowsecurity,c.relforcerowsecurity,n.nspname) ORDER BY n.nspname,c.relname),'[]'::jsonb) FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','extensions')),
 'routines',(SELECT COALESCE(jsonb_agg(jsonb_build_array(p.oid::text,p.proacl,pg_catalog.pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb) FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('public','extensions') AND p.prokind IN ('f','p')),
 'types',(SELECT COALESCE(jsonb_agg(jsonb_build_array(t.oid::text,t.typname,t.typtype,t.typowner,t.typacl,n.nspname) ORDER BY t.oid),'[]'::jsonb) FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname IN ('public','extensions')),
 'events',(SELECT COALESCE(jsonb_agg(jsonb_build_array(evtname,evtevent,evtenabled,evtfoid,evttags) ORDER BY evtname),'[]'::jsonb) FROM pg_catalog.pg_event_trigger)
) AS state`;
async function catalogState(){
  const q=await client.query(STATE_SQL);check(q.rows.length===1,'TARGET_STATE_NOT_RESTORED');
  return digest(JSON.stringify(q.rows[0].state));
}
async function preflight(prepared){
  const q=await client.query(`SELECT current_database() AS database_name,
    current_setting('server_version') AS server_version,
    current_setting('server_version_num') AS server_version_num,
    current_user AS role_name,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_tables WHERE schemaname='public') AS table_count,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname=ANY($1::text[])) AS routine_conflicts,
    to_regnamespace('public') IS NOT NULL AND to_regnamespace('extensions') IS NOT NULL AS schemas_present,
    (SELECT extversion FROM pg_catalog.pg_extension WHERE extname='btree_gist') AS installed_btree,
    (SELECT default_version FROM pg_catalog.pg_available_extensions WHERE name='btree_gist') AS available_btree,
    (SELECT e.extversion FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pgcrypto' AND n.nspname='extensions') AS installed_pgcrypto`,[prepared.functionNames]);
  const r=q.rows[0];
  check(q.rows.length===1 && r.database_name==='postgres' && r.role_name==='postgres'
    && Number(r.server_version_num)>=170000 && Number(r.server_version_num)<180000
    && r.table_count===0 && r.routine_conflicts===0 && r.schemas_present===true
    && r.installed_btree===null && r.available_btree==='1.7' && r.installed_pgcrypto==='1.3','TARGET_NOT_EMPTY_OR_CHANGED');
  console.log('TargetPostgreSQL='+r.server_version);
}
async function verifyInside(prepared){
  const tables=(await client.query(`SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public' ORDER BY tablename`)).rows.map(r=>r.tablename);
  const q=await client.query(`SELECT
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgenabled='O') AS enabled_triggers,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind IN ('f','p') AND (p.prosrc ILIKE '%police_app_rebuild_012_test%' OR p.prosrc ILIKE '%ISOLATED_TEST%' OR p.prosrc ILIKE '%current_database%')) AS guarded_routines,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_constraint WHERE conrelid='public.accident_evidence_storage_namespace'::regclass AND contype='c' AND pg_catalog.pg_get_constraintdef(oid) LIKE '%police_app_rebuild_012_test%') AS namespace_database_check,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_constraint WHERE conrelid='public.accident_evidence_storage_namespace'::regclass AND contype='c' AND pg_catalog.pg_get_constraintdef(oid) LIKE '%ISOLATED_TEST%') AS namespace_scope_check,
    (SELECT extversion FROM pg_catalog.pg_extension WHERE extname='btree_gist') AS btree_version`);
  const r=q.rows[0];
  check(JSON.stringify(tables)===JSON.stringify(EXPECTED_TABLES) && q.rows.length===1
    && r.enabled_triggers===prepared.triggerCount && r.guarded_routines===13
    && r.namespace_database_check===1 && r.namespace_scope_check===1 && r.btree_version==='1.7','REHEARSAL_OBJECT_CHECK_FAILED');
  console.log('TemporaryPublicTables=67');
  console.log('EnabledSourceTriggers='+r.enabled_triggers);
  console.log('OriginalThirteenGuardRoutinesAndNamespaceChecks=PASS');
}
async function main(){
  check(process.platform==='win32' && process.argv.length===5
    && process.argv[2]==='--rehearse-beta-schema-rollback-only' && process.argv[3]==='--ca-file'
    && path.isAbsolute(process.argv[4]),'EXPLICIT_MODE_REQUIRED');
  check(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0','TLS_BYPASS_DETECTED');
  console.log('SUPABASE SCHEMA: temporary DDL; rollback only; no installation mode.');
  const ca=caCertificate(process.argv[4]);
  stage='SOURCE_REVIEW';const prepared=prepareSource();
  console.log('ReviewedLocalSnapshotAndStatementAllowlist=PASS');
  stage='PASSWORD_INPUT';let password=await readPassword();
  stage='CONNECT';
  client=new Client({...TARGET,password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},
    connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,
    application_name:'police-beta-schema-rollback-rehearsal'});
  password=undefined;
  client.on('error',()=>{});client.on('notice',()=>{noticeCount++;});
  await client.connect();
  console.log('CertificateVerifyingTLSConnection=PASS');
  stage='TARGET_PREFLIGHT';await preflight(prepared);beforeState=await catalogState();
  console.log('ExpectedEmptyBetaTargetAndExtensionState=PASS');
  let operationError;
  try {
    await client.query('BEGIN');inTransaction=true;
    await client.query("SET LOCAL lock_timeout='3s'");
    await client.query("SET LOCAL statement_timeout='20s'");
    await client.query("SET LOCAL idle_in_transaction_session_timeout='60s'");
    await client.query('SET LOCAL row_security=on');
    stage='TEMPORARY_EXTENSION';
    await client.query("CREATE EXTENSION btree_gist WITH SCHEMA extensions VERSION '1.7'");
    // Dump order creates functions before referenced tables. Compile again
    // with validation enabled only AFTER all table/type definitions exist.
    await client.query('SET LOCAL check_function_bodies=false');
    stage='TEMPORARY_SCHEMA';
    // This batch contains ONLY the allowlisted DDL statements, never BEGIN,
    // COMMIT, ROLLBACK, COPY, DML, role/privilege changes or psql commands.
    await client.query(prepared.ddl.join('\n'));
    stage='FUNCTION_DEFINITION_VALIDATION';
    await client.query('SET LOCAL check_function_bodies=true');
    for(let i=0;i<prepared.functions.length;i++){
      sourceStatement=i+1;
      await client.query(prepared.functions[i].replace(/^CREATE FUNCTION /,'CREATE OR REPLACE FUNCTION '));
    }
    sourceStatement=null;
    console.log('NewFunctionDefinitionsRevalidated='+prepared.functions.length);
    stage='TEMPORARY_OBJECT_CHECKS';await verifyInside(prepared);
  } catch(e){operationError=e;}
  // No COMMIT exists anywhere in this helper's execution path.
  stage=operationError?'ROLLBACK_AFTER_REHEARSAL_ERROR':'ROLLBACK';
  try {const rollback=await client.query('ROLLBACK');check(rollback.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;}
  catch {check(false,'ROLLBACK_NOT_CONFIRMED');}
  console.log('RollbackAcknowledged=true');
  stage='POST_ROLLBACK_CATALOG_CHECKS';
  check(await catalogState()===beforeState,'TARGET_STATE_NOT_RESTORED');
  await preflight(prepared);
  console.log('ReviewedCatalogStateRestored=PASS');
  console.log('PublicApplicationTablesAfterRollback=0');
  console.log('TemporaryBtreeGistInstallationRetained=false');
  if(operationError){throw operationError;}
  console.log('DiagnosticNoticeCount='+noticeCount);
  console.log('SUPABASE_SCHEMA_ROLLBACK_REHEARSAL_PASSED');
  console.log('SchemaInstalled=false');
  console.log('ApplicationRowsImportedOrSeeded=false');
  console.log('OriginalSnapshotAndEnvModified=false');
  console.log('TestOnlyGuardsAdapted=false');
  console.log('ApplicationFunctionsExecuted=false');
  console.log('AuthorizationReplayFullConstraintEquivalenceAndPhotoStorage=NOT_TESTED');
}
void main().catch(e=>{
  process.exitCode=1;
  const code=e&&typeof e.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(e.code)?e.code:'NOT_REPORTED';
  const issue=e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'REHEARSAL_FAILED';
  console.error('SUPABASE_SCHEMA_ROLLBACK_REHEARSAL_STOPPED');
  console.error('Stage='+stage);console.error('FailureCode='+code);console.error('SafeIssue='+issue);
  if(sourceStatement!==null)console.error('ReviewStatementNumber='+sourceStatement);
  console.error(ISSUES[issue]);
  console.error('Do not rerun or clean up automatically. Do not disable TLS, triggers or RLS.');
  console.error('Share only these status lines, not raw errors, SQL dumps or credentials.');
}).finally(async()=>{
  if(client){
    if(inTransaction){try{await client.query('ROLLBACK');console.error('FinalRollbackAcknowledged=true');}
      catch{console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}}
    try{await client.end();}catch{process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}
  }
});
