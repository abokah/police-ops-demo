/**
 * SUPABASE REFERENCE LOOKUP ROLLBACK REHEARSAL -- NEVER AN INSTALLER.
 * Save as Backend/src/tests/supabaseReferenceLookupRollbackRehearsal.js.
 * First run: node src/tests/supabaseReferenceLookupRollbackRehearsal.js --local-review-only
 * Live mode, ONLY after local PASS and separate masked-password instructions:
 *   --reference-lookup-rollback-only --ca-file <absolute authenticated CA path>
 *
 * Implements the approved December 5, 2026 bounded experiment: current pinned
 * 44-module SQL, three new reference helpers, existing party-role regression,
 * and no more than TWO synthetic public rows in EACH of backup_severity_lookup,
 * violation_codes, dispatch_units and incident_party_roles: EIGHT public rows.
 * One private synthetic control row is also needed by the existing verifier.
 * No account, password, operational, assignment, incident, country/region,
 * accident configuration, scene, photo or token rows are seeded. Older alternate
 * country/region/accident fixture executor functions are omitted from this file.
 * No application modules are imported; no JWT/auth/business route runs.
 *
 * Local mode reads pinned reviews and source as DATA, checks exact helper/grant
 * reconstruction and fixed fixture column/default needs. It loads no pg driver,
 * certificate or .env, performs no network/SQL, and writes no files. The existing
 * 44-module type check and selected mocks are verified metadata, not rerun here.
 * Unknown required fixture columns stop BEFORE any connection. Actual CHECK/FK
 * behavior, SQL compilation and native %TYPE outputs remain a live test.
 *
 * Live mode uses one certificate-verifying standalone connection to the exact
 * previously reviewed Supabase session-pooler target. Existing empty-target,
 * extension, role-name, cooperating advisory-lock and catalog checks are reused.
 * ALL candidate DDL, fixture DML, new NONLOGIN roles, grants, default privileges,
 * policies, extension changes and temporary role memberships occur in ONE outer
 * transaction, which is always ROLLED BACK, never committed. Negative probes use
 * savepoints and are undone even if unexpectedly successful. Protected control
 * CHECKs and original table RLS enabled/forced flags are NOT relaxed. A forced
 * RLS public table or changed input requires review, not bypass or data deletion.
 *
 * Three new fixed functions are independently reconstructed, not accepted from
 * arbitrary metadata SQL. Existing public SQL and six private definitions are
 * preserved. New runtime privileges are three fixed EXECUTE proposals only;
 * selected-column reads and id/code UPDATE belong only to NONLOGIN locker.
 * The locker is NOT read-only; its minimal column UPDATE enables row locking.
 * It is never granted to runtime. No full application privilege plan is applied.
 *
 * Actual helper results are compared with fixed owner reference queries; native
 * output OIDs/modes/names, function owner/body/search path/ACL, column privileges,
 * direct-access denials, inactive/unknown/null values, control scope, revoked
 * EXECUTE and required locker UPDATE/SELECT are checked. No cross-session tuple
 * contention/lock proof is claimed. SET ROLE from an admin session is NOT real
 * runtime login, authenticated-session isolation or a general escalation proof.
 * Existing rollback/release application behavior is not executed or certified.
 *
 * Rollback acknowledgement, checked catalog fingerprint restoration, absence of
 * all three roles/private schema/public tables, input recheck and connection close
 * are required for overall PASS. A failure is STOP, not auto-repair, a broader
 * grant, trigger/RLS/TLS weakening, dropped objects, edited hashes or a rerun.
 * Logs/statistics/OID counters are not rolled back; the catalog snapshot is not
 * a full database/privilege/security audit. If restoration is unconfirmed, stop.
 * No source, reviews, credentials, .env, certificates or provider settings change.
 * BetaDeploymentReady=false; business/auth/login/concurrency/mobile remain pending.
 *
 * Verified executor fragments are embedded at authoring time. No prior helper
 * source is executed at runtime. New source has local static validation only;
 * Node syntax, local contract tests and live SQL must run in the user's project.
 * https://www.postgresql.org/docs/17/catalog-pg-proc.html
 * https://www.postgresql.org/docs/17/sql-createfunction.html
 */
'use strict';
let Client;
const { TextDecoder } = require('node:util');
const fs = require('node:fs');
const path = require('node:path');
const { X509Certificate, createHash, randomUUID } = require('node:crypto');
const TARGET = Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,
  database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const OWNER='police_beta_owner', RUNTIME='police_beta_runtime';
const ISSUES=Object.freeze({
  EXPLICIT_MODE_REQUIRED:'Use only the documented rollback-only command after a syntax check.',
  TLS_BYPASS_DETECTED:'Do not disable TLS verification in this terminal.',
  CA_FILE_INVALID:'Use the valid single CA certificate downloaded from the authenticated Supabase dashboard.',
  PASSWORD_INPUT_INVALID:'Enter only the database password at the masked prompt.',
  TARGET_STATE_CHANGED:'Target identity, permissions, public-table inventory, role names or private schema differ from the expected empty beta project.',
  CONCURRENT_REHEARSAL:'Another cooperating rehearsal holds the test lock. Stop; do not retry automatically.',
  ROLE_ATTRIBUTES_OR_MEMBERSHIP_UNEXPECTED:'Temporary role attributes or role membership differ from the restricted test design.',
  PRIVATE_ACL_UNEXPECTED:'The new private control objects have unexpected access. No broadening or automatic repair was attempted.',
  PUBLIC_OR_DATABASE_CREATE_AVAILABLE:'The runtime role has effective CREATE access outside the approved boundary. Separate review is needed; no existing grants were changed.',
  CONTROL_READ_FAILED:'Restricted-role control-record reading did not match the synthetic fixture.',
  EXPECTED_DENIAL_NOT_CONFIRMED:'A permission probe was not denied with SQLSTATE 42501. The probe savepoint is rolled back before stopping.',
  ROLLBACK_NOT_CONFIRMED:'Rollback was not acknowledged. Stop; do not assume the target state.',
  CATALOG_NOT_RESTORED:'The checked catalogs do not match the starting state. Stop; do not delete objects or retry.',
  CANDIDATE_INPUT_MISMATCH:'The reviewed candidate, source snapshot or completion summary does not match the pinned checkpoint. Do not repair hashes or rerun the builder.',
  CANDIDATE_SQL_REVIEW_REQUIRED:'An unreviewed SQL form or definition was found locally. No candidate SQL should be executed.',
  CANDIDATE_INVENTORY_MISMATCH:'Candidate inventories, unchanged definitions or server function bodies differ from the approved review.',
  CANDIDATE_PRIVILEGE_OR_OWNER_MISMATCH:'Candidate ownership, function security or default access differs from the restricted rehearsal design.',
  CANDIDATE_FORCED_RLS_REVIEW_REQUIRED:'An application table has forced RLS; the owner-based empty-row proof would not be sufficient. No RLS weakening was attempted.',
  CANDIDATE_APPLICATION_ROWS_PRESENT:'An application table is not empty. Stop; no automatic deletion is performed.',
  DEPLOYMENT_GATE_RESULT_MISMATCH:'The private deployment gate did not return the expected explicit boolean.',
  ROSTER_REVIEW_MISMATCH:'The approved roster review, source hashes or one-function patch differs from its pinned checkpoint. Do not repair hashes or rebuild reviews.',
  ROSTER_LOOKUP_BOUNDARY_FAILED:'The roster helper, role, column ACL, table ownership or RLS boundary differs from the reviewed scope.',
  ROSTER_LOOKUP_RESULT_FAILED:'The real roster lookup fields or inactive/version/timezone behavior differ from the original owner query.',
  ROSTER_FIXTURE_SCOPE_FAILED:'Public rows differ from exactly one synthetic country and one region with all other application tables empty. No automatic deletion is performed.',
  ACCIDENT_REVIEW_MISMATCH:'The approved accident review, exact source hashes or fixed definitions differ from the pinned checkpoint. Do not repair hashes or rebuild reviews.',
  ACCIDENT_BOUNDARY_FAILED:'The accident helper owner, body, search path, RLS or column privileges differ from the reviewed scope.',
  ACCIDENT_RESULT_FAILED:'Actual lookup results differ from the fixed owner reference or the expected explicit active flag.',
  ACCIDENT_FIXTURE_SCOPE_FAILED:'Public rows differ from exactly three synthetic accident configuration rows with all other application tables empty. No deletion/cleanup is attempted.',
  REHEARSAL_FAILED:'A rehearsal stage failed. Share only the sanitized status, never raw errors or credentials.'
});
let stage='INPUT',client,inTransaction=false,beforeState,denialCount=0,noticeCount=0;
const noticeMetadata=[];
function recordNotice(n){
  noticeCount++;
  if(noticeMetadata.length>=8)return;
  const safe=(value,pattern)=>typeof value==='string'&&pattern.test(value)?value:'NOT_REPORTED';
  noticeMetadata.push({stage:safe(stage,/^[A-Z0-9_]+$/),
    code:safe(n&&n.code,/^[0-9A-Z]{5}$/),severity:safe(n&&n.severity,/^[A-Z]{1,16}$/),
    routine:safe(n&&n.routine,/^[A-Za-z0-9_]{1,120}$/)});
}
function printNoticeMetadata(){
  for(const n of noticeMetadata)console.log('DiagnosticNoticeMetadata=Stage:'+n.stage+' SQLSTATE:'+n.code+' Severity:'+n.severity+' Routine:'+n.routine);
  if(noticeCount>noticeMetadata.length)console.log('DiagnosticNoticeMetadataShown='+noticeMetadata.length+' of '+noticeCount);
}
function check(ok,issue){if(!ok){const e=new Error('REHEARSAL_REFUSED');e.safeIssue=issue;throw e;}}
function loadCa(filename){
  let fd;
  try{
    const named=fs.lstatSync(filename);
    check(named.isFile()&&!named.isSymbolicLink()&&named.size>0&&named.size<=65536,'CA_FILE_INVALID');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    check(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'CA_FILE_INVALID');
    const buffer=Buffer.alloc(65537);let used=0;
    while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    check(used===opened.size&&used<=65536&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'CA_FILE_INVALID');
    const bytes=Buffer.from(buffer.subarray(0,used));
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
    check(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)
      &&(text.match(/-----BEGIN CERTIFICATE-----/g)||[]).length===1&&!text.includes('PRIVATE KEY'),'CA_FILE_INVALID');
    const ca=new X509Certificate(text),now=Date.now();
    check(ca.ca&&now>=Date.parse(ca.validFrom)&&now<=Date.parse(ca.validTo),'CA_FILE_INVALID');
    return bytes;
  }catch{check(false,'CA_FILE_INVALID');}finally{if(fd!==undefined)fs.closeSync(fd);}
}
async function readPassword(){
  check(!process.stdin.isTTY,'PASSWORD_INPUT_INVALID');
  const chunks=[];let used=0,combined;
  try{
    for await(const part of process.stdin){
      const bytes=Buffer.isBuffer(part)?part:Buffer.from(part,'utf8');chunks.push(bytes);used+=bytes.length;
      check(used<=16384,'PASSWORD_INPUT_INVALID');
    }
    combined=Buffer.concat(chunks);
    let value;
    try{value=new TextDecoder('utf-8',{fatal:true}).decode(combined).replace(/\r?\n$/,'');}
    catch{check(false,'PASSWORD_INPUT_INVALID');}
    check(value.length>0&&value.length<=4096&&!/[\r\n\x00]/.test(value),'PASSWORD_INPUT_INVALID');
    return value;
  }finally{for(const bytes of chunks)bytes.fill(0);if(combined)combined.fill(0);}
}
const SNAPSHOT_SQL=`SELECT jsonb_build_object(
 'roles',(SELECT COALESCE(jsonb_agg(jsonb_build_array(oid::text,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls,rolconnlimit,rolvaliduntil) ORDER BY oid),'[]'::jsonb) FROM pg_catalog.pg_roles),
 'memberships',(SELECT COALESCE(jsonb_agg(jsonb_build_array(roleid::text,member::text,grantor::text,admin_option,inherit_option,set_option) ORDER BY roleid,member,grantor),'[]'::jsonb) FROM pg_catalog.pg_auth_members),
 'database',(SELECT jsonb_build_array(oid::text,datname,datdba::text,datacl) FROM pg_catalog.pg_database WHERE datname=current_database()),
 'schemas',(SELECT COALESCE(jsonb_agg(jsonb_build_array(nspname,nspowner::text,nspacl) ORDER BY nspname),'[]'::jsonb) FROM pg_catalog.pg_namespace WHERE nspname IN ('private_beta','public','extensions','auth','storage')),
 'defaults',(SELECT COALESCE(jsonb_agg(jsonb_build_array(defaclrole::text,defaclnamespace::text,defaclobjtype,defaclacl) ORDER BY defaclrole,defaclnamespace,defaclobjtype),'[]'::jsonb) FROM pg_catalog.pg_default_acl),
 'public_relations',(SELECT COALESCE(jsonb_agg(jsonb_build_array(c.relname,c.relkind,c.relowner::text,c.relacl,c.relrowsecurity,c.relforcerowsecurity) ORDER BY c.relname),'[]'::jsonb) FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'),
 'public_routines',(SELECT COALESCE(jsonb_agg(jsonb_build_array(p.oid::text,p.proowner::text,p.proacl,pg_catalog.pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb) FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind IN ('f','p')),
 'extensions',(SELECT COALESCE(jsonb_agg(jsonb_build_array(e.extname,e.extversion,n.nspname,e.extowner::text) ORDER BY e.extname),'[]'::jsonb) FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace)
) AS state`;
async function fingerprint(){
  const q=await client.query(SNAPSHOT_SQL);
  check(q.rows.length===1&&q.rows[0].state,'CATALOG_NOT_RESTORED');
  return createHash('sha256').update(JSON.stringify(q.rows[0].state)).digest('hex');
}
async function preflight(){
  const q=await client.query(`SELECT current_database() AS database_name,
    current_user::text AS current_role,session_user::text AS session_role,
    current_setting('server_version') AS server_version,
    current_setting('server_version_num') AS version_number,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_tables WHERE schemaname='public') AS public_tables,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[])) AS existing_test_roles,
    to_regnamespace('private_beta') IS NULL AS private_schema_absent,
    EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=current_user AND (rolcreaterole OR rolsuper)) AS can_create_roles`,[[OWNER,RUNTIME]]);
  const r=q.rows[0];
  check(q.rows.length===1&&r.database_name==='postgres'&&r.current_role==='postgres'&&r.session_role==='postgres'
    &&Number(r.version_number)>=170000&&Number(r.version_number)<180000
    &&r.public_tables===0&&r.existing_test_roles===0&&r.private_schema_absent===true&&r.can_create_roles===true,'TARGET_STATE_CHANGED');
  return r.server_version;
}
async function verifyControlPrivileges(includeRosterLocker=false){
  const q=await client.query(`SELECT
    current_user::text AS current_role,session_user::text AS session_role,
    pg_catalog.pg_has_role($1::name,$2::name,'MEMBER') AS runtime_member_of_owner,
    pg_catalog.pg_has_role($1::name,$2::name,'SET') AS runtime_can_set_owner,
    pg_catalog.pg_has_role($1::name,'postgres'::name,'SET') AS runtime_can_set_admin,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_auth_members m JOIN pg_catalog.pg_roles r ON r.oid=m.member WHERE r.rolname=$1) AS runtime_parent_memberships,
    pg_catalog.has_schema_privilege($1::name,'private_beta','USAGE') AS private_usage,
    pg_catalog.has_schema_privilege($1::name,'private_beta','CREATE') AS private_create,
    pg_catalog.has_database_privilege($1::name,current_database(),'CREATE') AS database_create,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_namespace n WHERE n.nspname NOT LIKE 'pg_temp_%' AND n.nspname NOT LIKE 'pg_toast_temp_%' AND pg_catalog.has_schema_privilege($1::name,n.oid,'CREATE')) AS create_accessible_schemas,
    pg_catalog.has_table_privilege($1::name,'private_beta.deployment_context','SELECT') AS select_allowed,
    pg_catalog.has_table_privilege($1::name,'private_beta.deployment_context','SELECT WITH GRANT OPTION') AS select_grantable,
    pg_catalog.has_table_privilege($1::name,'private_beta.deployment_context','INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS any_write_or_maintenance,
    (SELECT c.relrowsecurity AND c.relforcerowsecurity AND c.relowner=$2::regrole FROM pg_catalog.pg_class c WHERE c.oid='private_beta.deployment_context'::regclass) AS owned_and_rls_protected,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_policy WHERE polrelid='private_beta.deployment_context'::regclass) AS policy_count,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_class c CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) a WHERE c.oid='private_beta.deployment_context'::regclass AND a.grantee NOT IN ($1::regrole,$2::regrole) AND ($3::text IS NULL OR a.grantee<>to_regrole($3::text))) AS unexpected_table_grantees,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_namespace n CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a WHERE n.nspname='private_beta' AND a.grantee NOT IN ($1::regrole,$2::regrole) AND ($3::text IS NULL OR a.grantee<>to_regrole($3::text))) AS unexpected_schema_grantees`,[RUNTIME,OWNER,includeRosterLocker?ROSTER_LOCKER:null]);
  const r=q.rows[0];
  check(q.rows.length===1&&r.current_role===RUNTIME&&r.session_role==='postgres'
    &&r.runtime_member_of_owner===false&&r.runtime_can_set_owner===false&&r.runtime_can_set_admin===false
    &&r.runtime_parent_memberships===0,'ROLE_ATTRIBUTES_OR_MEMBERSHIP_UNEXPECTED');
  check(r.private_usage===true&&r.private_create===false&&r.select_allowed===true&&r.select_grantable===false
    &&r.any_write_or_maintenance===false&&r.owned_and_rls_protected===true&&r.policy_count===(includeRosterLocker?3:2)
    &&r.unexpected_table_grantees===0&&r.unexpected_schema_grantees===0,'PRIVATE_ACL_UNEXPECTED');
  check(r.database_create===false&&r.create_accessible_schemas===0,'PUBLIC_OR_DATABASE_CREATE_AVAILABLE');
  console.log('RuntimeEffectiveControlPrivileges=SELECT_ONLY');
  console.log('PrivateControlRlsEnabledAndForced=PASS');
  console.log('CatalogRuntimeHasNoOwnerOrAdminSetPath=PASS');
  console.log('RuntimeHasNoParentRoleMembership=PASS');
  console.log('RuntimeCreateInExistingSchemasOrDatabase=false');
}
async function verifyRoles(){
  const q=await client.query(`SELECT rolname,rolcanlogin,rolsuper,rolcreaterole,rolcreatedb,rolreplication,rolbypassrls,rolinherit,rolconnlimit
    FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[]) ORDER BY rolname`,[[OWNER,RUNTIME]]);
  check(q.rows.length===2&&q.rows.every(r=>[OWNER,RUNTIME].includes(r.rolname)
    &&!r.rolcanlogin&&!r.rolsuper&&!r.rolcreaterole&&!r.rolcreatedb&&!r.rolreplication&&!r.rolbypassrls&&!r.rolinherit&&r.rolconnlimit===0),
    'ROLE_ATTRIBUTES_OR_MEMBERSHIP_UNEXPECTED');
  console.log('BothTemporaryRolesNonLoginAndRestricted=PASS');
}
async function controlRecord(fixtureId){
  const q=await client.query(`SELECT deployment_id::text,deployment_scope,schema_version,synthetic_data_only,enabled,backup_tests_enabled,photos_enabled
    FROM private_beta.deployment_context WHERE singleton IS TRUE`);
  const r=q.rows[0];
  check(q.rows.length===1&&r.deployment_id===fixtureId&&r.deployment_scope==='PRIVATE_SYNTHETIC_BETA'
    &&r.schema_version===1&&r.synthetic_data_only===true&&r.enabled===false&&r.backup_tests_enabled===false&&r.photos_enabled===false,'CONTROL_READ_FAILED');
}
async function expectDenied(label,sql,values){
  stage='DENIAL_'+label;
  await client.query('SAVEPOINT permission_probe');
  let error;
  try{await client.query(sql,values);}catch(e){error=e;}
  // Always undo the probe, even if it unexpectedly succeeded. Never keep a
  // successful negative-test ALTER/DROP/INSERT/GRANT in the test transaction.
  await client.query('ROLLBACK TO SAVEPOINT permission_probe');
  await client.query('RELEASE SAVEPOINT permission_probe');
  check(error&&error.code==='42501','EXPECTED_DENIAL_NOT_CONFIRMED');
  denialCount++;console.log('Denied='+label+' SQLSTATE_42501');
}
async function performRehearsal(){
  stage='TRANSACTION_LOCK';
  const lock=await client.query("SELECT pg_try_advisory_xact_lock(hashtextextended('police-beta-permission-rehearsal-v1',0)) AS acquired");
  check(lock.rows[0]?.acquired===true,'CONCURRENT_REHEARSAL');
  stage='CREATE_NONLOGIN_ROLES';
  await client.query('CREATE ROLE police_beta_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT CONNECTION LIMIT 0 PASSWORD NULL');
  await client.query('CREATE ROLE police_beta_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT CONNECTION LIMIT 0 PASSWORD NULL');
  // These grants affect only NEW test roles and the existing admin session.
  // No owner role is granted to the runtime role, directly or indirectly.
  await client.query('GRANT police_beta_owner TO postgres WITH SET TRUE');
  await client.query('GRANT police_beta_runtime TO postgres WITH SET TRUE');
  await client.query('GRANT police_beta_owner TO postgres WITH INHERIT FALSE');
  await client.query('GRANT police_beta_runtime TO postgres WITH INHERIT FALSE');
  await verifyRoles();
  stage='CREATE_PRIVATE_CONTROL_SCHEMA';
  await client.query('CREATE SCHEMA private_beta AUTHORIZATION police_beta_owner');
  await client.query('SET LOCAL ROLE police_beta_owner');
  await client.query('REVOKE ALL ON SCHEMA private_beta FROM PUBLIC');
  await client.query(`CREATE TABLE private_beta.deployment_context(
    singleton boolean PRIMARY KEY CHECK(singleton IS TRUE),
    deployment_id uuid NOT NULL CHECK(deployment_id<>'00000000-0000-0000-0000-000000000000'::uuid),
    deployment_scope text NOT NULL CHECK(deployment_scope='PRIVATE_SYNTHETIC_BETA'),
    schema_version integer NOT NULL CHECK(schema_version=1),
    synthetic_data_only boolean NOT NULL CHECK(synthetic_data_only IS TRUE),
    enabled boolean NOT NULL DEFAULT false,
    backup_tests_enabled boolean NOT NULL DEFAULT false,
    photos_enabled boolean NOT NULL DEFAULT false CHECK(photos_enabled IS FALSE)
  )`);
  await client.query('REVOKE ALL ON TABLE private_beta.deployment_context FROM PUBLIC');
  const fixtureId=randomUUID();
  await client.query(`INSERT INTO private_beta.deployment_context
    (singleton,deployment_id,deployment_scope,schema_version,synthetic_data_only)
    VALUES(true,$1::uuid,'PRIVATE_SYNTHETIC_BETA',1,true)`,[fixtureId]);
  await client.query('GRANT USAGE ON SCHEMA private_beta TO police_beta_runtime');
  await client.query('GRANT SELECT ON TABLE private_beta.deployment_context TO police_beta_runtime');
  await client.query('ALTER TABLE private_beta.deployment_context ENABLE ROW LEVEL SECURITY');
  await client.query('ALTER TABLE private_beta.deployment_context FORCE ROW LEVEL SECURITY');
  await client.query('CREATE POLICY control_owner_maintenance ON private_beta.deployment_context FOR ALL TO police_beta_owner USING(true) WITH CHECK(true)');
  await client.query('CREATE POLICY control_runtime_read ON private_beta.deployment_context FOR SELECT TO police_beta_runtime USING(singleton IS TRUE)');
  stage='SET_RUNTIME_ROLE';
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await verifyControlPrivileges();
  await controlRecord(fixtureId);
  console.log('RuntimeReadOfSyntheticControlRecord=PASS');
  console.log('SyntheticControlRowsCreated=1');
  console.log('DeploymentBackupAndPhotoEnablement=false');
  await expectDenied('CONTROL_UPDATE','UPDATE private_beta.deployment_context SET enabled=true');
  await expectDenied('CONTROL_DELETE','DELETE FROM private_beta.deployment_context');
  await expectDenied('CONTROL_TRUNCATE','TRUNCATE TABLE private_beta.deployment_context');
  await expectDenied('CONTROL_INSERT',`INSERT INTO private_beta.deployment_context(singleton,deployment_id,deployment_scope,schema_version,synthetic_data_only)
    VALUES(true,$1::uuid,'PRIVATE_SYNTHETIC_BETA',1,true)`,[randomUUID()]);
  await expectDenied('CONTROL_ALTER','ALTER TABLE private_beta.deployment_context ADD COLUMN permission_probe integer');
  await expectDenied('CONTROL_DROP','DROP TABLE private_beta.deployment_context');
  await expectDenied('PRIVATE_SCHEMA_CREATE','CREATE TABLE private_beta.permission_probe(id integer)');
  await expectDenied('CONTROL_OWNERSHIP_CHANGE','ALTER TABLE private_beta.deployment_context OWNER TO police_beta_runtime');
  await expectDenied('OWNER_MEMBERSHIP_SELF_GRANT','GRANT police_beta_owner TO police_beta_runtime WITH SET TRUE');
  await expectDenied('RUNTIME_LOGIN_ENABLEMENT','ALTER ROLE police_beta_runtime LOGIN');
  stage='FINAL_RESTRICTED_ROLE_CHECKS';
  await verifyRoles();
  await verifyControlPrivileges();
  await controlRecord(fixtureId);
  console.log('ControlFixtureAndRestrictionsStillIntact=PASS');
  console.log('ExpectedPermissionDenials='+denialCount);
}
const CANDIDATE_FOLDER='beta-guard-candidate-2026-12-03T22-54-08-555Z-712841f1-7808-4f3e-856e-83e39ea86f61';
const CANDIDATE_SHA='fe4b40715f0374257cc5a984bc05bb25183bf3cac7e16f1348635dc3bb88e6c2';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const GUARD_CAPABILITIES=Object.freeze({assert_accident_photo_edit_context:'PHOTO_METADATA',
  capture_citizen_report_admin_reply_update:'CORE',guard_accident_photo_submission:'PHOTO_METADATA',
  guard_citizen_credential_version:'CORE',guard_citizen_demo_registration_insert:'CORE',
  guard_citizen_password_intent_insert:'CORE',guard_citizen_password_intent_transition:'CORE',
  guard_citizen_profile_receipt_insert:'CORE',guard_citizen_report_thread_insert:'CORE',
  guard_citizen_report_thread_message_insert:'CORE',guard_citizen_update_event_insert:'CORE',
  guard_citizen_update_seen_insert:'CORE',guard_vehicle_demo_insert:'CORE'});
const hash=value=>createHash('sha256').update(value).digest('hex');
function readCandidateFileUntracked(filename,max){
  let fd;
  try{
    let cursor=path.resolve(filename);
    for(;;){check(!fs.lstatSync(cursor).isSymbolicLink(),'CANDIDATE_INPUT_MISMATCH');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
    const named=fs.lstatSync(filename);
    check(named.isFile()&&named.size>0&&named.size<=max,'CANDIDATE_INPUT_MISMATCH');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    check(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'CANDIDATE_INPUT_MISMATCH');
    const bytes=Buffer.alloc(max+1);let used=0;
    while(used<bytes.length){const n=fs.readSync(fd,bytes,used,bytes.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    check(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'CANDIDATE_INPUT_MISMATCH');
    return Buffer.from(bytes.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function candidateLeading(text){
  let s=text;
  for(;;){
    s=s.trimStart();
    if(s.startsWith('--')){const n=s.indexOf('\n');if(n<0)return '';s=s.slice(n+1);continue;}
    if(s.startsWith('/*')){
      let i=2,depth=1;
      while(i<s.length&&depth){if(s.slice(i,i+2)==='/*'){depth++;i+=2;}else if(s.slice(i,i+2)==='*/'){depth--;i+=2;}else i++;}
      check(depth===0,'CANDIDATE_SQL_REVIEW_REQUIRED');s=s.slice(i);continue;
    }
    return s.trimEnd();
  }
}
// Delimiter scanner, not a general SQL parser. Dollar bodies stay opaque.
function candidateStatements(sql){
  const out=[];let i=0,start=0,state='normal',tag='',depth=0,escape=false;
  while(i<sql.length){const c=sql[i],n=sql[i+1];
    if(state==='line'){if(c==='\n')state='normal';i++;continue;}
    if(state==='block'){if(c==='/'&&n==='*'){depth++;i+=2;}else if(c==='*'&&n==='/'){if(--depth===0)state='normal';i+=2;}else i++;continue;}
    if(state==='single'){if(escape&&c==='\\'){i+=2;continue;}if(c==="'"&&n==="'"){i+=2;continue;}if(c==="'")state='normal';i++;continue;}
    if(state==='double'){if(c==='"'&&n==='"'){i+=2;continue;}if(c==='"')state='normal';i++;continue;}
    if(state==='dollar'){if(sql.startsWith(tag,i)){i+=tag.length;state='normal';}else i++;continue;}
    if(c==='-'&&n==='-'){state='line';i+=2;continue;}
    if(c==='/'&&n==='*'){state='block';depth=1;i+=2;continue;}
    if(c==="'"){escape=/[eE]/.test(sql[i-1]||'')&&!/[A-Za-z0-9_$]/.test(sql[i-2]||'');state='single';i++;continue;}
    if(c==='"'){state='double';i++;continue;}
    if(c==='$'&&!/[A-Za-z0-9_$]/.test(sql[i-1]||'')){
      const m=/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if(m){tag=m[0];state='dollar';i+=tag.length;continue;}
    }
    if(c===';'){const s=candidateLeading(sql.slice(start,i+1));if(s)out.push(s);start=i+1;}i++;
  }
  check((state==='normal'||state==='line')&&candidateLeading(sql.slice(start))==='','CANDIDATE_SQL_REVIEW_REQUIRED');
  return out;
}
function candidateBody(statement){
  const m=/\bAS\s+(\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$)/.exec(statement);
  check(m,'CANDIDATE_SQL_REVIEW_REQUIRED');
  const start=m.index+m[0].length,end=statement.indexOf(m[1],start);
  check(end>=start&&/^\s*;\s*$/.test(statement.slice(end+m[1].length)),'CANDIDATE_SQL_REVIEW_REQUIRED');
  return statement.slice(start,end);
}
function candidatePublicSql(sql){
  const marker=/^\\(restrict|unrestrict)[ \t]+([A-Za-z0-9]+)[ \t]*\r?$/gm;
  const markers=[...sql.matchAll(marker)];
  check(markers.length===2&&markers[0][1]==='restrict'&&markers[1][1]==='unrestrict'&&markers[0][2]===markers[1][2],
    'CANDIDATE_SQL_REVIEW_REQUIRED');
  const cleaned=sql.replace(marker,'');
  const ddl=[],functions=new Map(),tables=new Map(),triggers=[];let publicSchemaSkipped=0;
  const settings=new Set(['SET statement_timeout = 0;','SET lock_timeout = 0;',
    'SET idle_in_transaction_session_timeout = 0;','SET transaction_timeout = 0;',
    "SET client_encoding = 'UTF8';",'SET standard_conforming_strings = on;',
    'SET check_function_bodies = false;','SET xmloption = content;',
    'SET client_min_messages = warning;','SET row_security = off;','SET default_table_access_method = heap;',
    "SELECT pg_catalog.set_config('search_path', '', false);"]);
  for(const s of candidateStatements(cleaned)){
    if(settings.has(s)||/^COMMENT ON\s/.test(s))continue;
    if(s==='CREATE SCHEMA public;'){publicSchemaSkipped++;continue;}
    let m;
    if((m=/^CREATE FUNCTION public\.([a-z_][a-z0-9_]*)\(/.exec(s))){
      check(!functions.has(m[1])&&/\bLANGUAGE\s+(?:plpgsql|sql)\b/i.test(s)&&!/\bSECURITY\s+DEFINER\b/i.test(s),'CANDIDATE_SQL_REVIEW_REQUIRED');
      candidateBody(s);functions.set(m[1],s);
    }else if((m=/^CREATE TABLE public\.([a-z_][a-z0-9_]*)\s*\(/.exec(s))){check(!tables.has(m[1]),'CANDIDATE_SQL_REVIEW_REQUIRED');tables.set(m[1],s);
    }else if(/^ALTER TABLE (?:ONLY )?public\.[a-z_][a-z0-9_]*\s+(?:ADD CONSTRAINT\s|ALTER COLUMN\s|ENABLE ROW LEVEL SECURITY\s*;|FORCE ROW LEVEL SECURITY\s*;)/.test(s)){
      check(!/\bDISABLE\s+TRIGGER\b|\bOWNER\s+TO\b|\bDROP\s|\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b/i.test(s),'CANDIDATE_SQL_REVIEW_REQUIRED');
    }else if(/^CREATE (?:UNIQUE )?INDEX [a-z_][a-z0-9_]* ON (?:ONLY )?public\.[a-z_][a-z0-9_]*\s/.test(s)){
    }else if(/^CREATE (?:CONSTRAINT )?TRIGGER [a-z_][a-z0-9_]*\s/.test(s)){
      check(/\bON public\.[a-z_][a-z0-9_]*\b/.test(s)&&/\bEXECUTE FUNCTION public\.[a-z_][a-z0-9_]*\(/.test(s),'CANDIDATE_SQL_REVIEW_REQUIRED');triggers.push(s);
    }else check(false,'CANDIDATE_SQL_REVIEW_REQUIRED');
    ddl.push(s);
  }
  check(publicSchemaSkipped===1&&functions.size===50&&tables.size===67&&triggers.length===79,'CANDIDATE_INVENTORY_MISMATCH');
  return {ddl,functions,tables,triggers};
}
function reviewCandidate(){
  const appData=process.env.LOCALAPPDATA;
  check(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'CANDIDATE_INPUT_MISMATCH');
  const root=path.join(appData,'PoliceAppBetaSchemaReviews');
  const folder=path.join(root,CANDIDATE_FOLDER);
  const bytes=candidateFile(path.join(folder,'beta-schema-candidate.review.json'),2*1024*1024);
  check(hash(bytes)===CANDIDATE_SHA,'CANDIDATE_INPUT_MISMATCH');
  const decode=buffer=>new TextDecoder('utf-8',{fatal:true}).decode(buffer);
  const b=JSON.parse(decode(bytes));
  const report=JSON.parse(decode(candidateFile(path.join(folder,'review-summary.json'),1024*1024)));
  const sourceBytes=candidateFile(path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql'),1024*1024);
  check(hash(sourceBytes)===SOURCE_SHA&&sourceBytes.length===266433,'CANDIDATE_INPUT_MISMATCH');
  const source=decode(sourceBytes);
  check(b.kind==='BETA_SCHEMA_GUARD_CANDIDATE_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
    &&b.sourceSha256===SOURCE_SHA&&b.sourceFolder===SOURCE_FOLDER&&b.sourceBytes===266433
    &&b.deploymentScope==='PRIVATE_SYNTHETIC_BETA'&&b.intendedOwnerRole===OWNER&&b.intendedRuntimeRole===RUNTIME
    &&report.kind==='BETA_SCHEMA_GUARD_CANDIDATE_COMPLETED_REVIEW_ONLY'&&report.installReady===false
    &&report.candidateSha256===CANDIDATE_SHA&&report.candidateBytes===bytes.length
    &&report.sourceSha256===SOURCE_SHA&&report.proposedDeploymentId===b.proposedDeploymentId
    &&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(b.proposedDeploymentId)
    &&Array.isArray(b.patches)&&b.patches.length===13,'CANDIDATE_INPUT_MISMATCH');
  const original=candidatePublicSql(source),prepared=candidatePublicSql(b.candidatePublicSchemaSql);
  let rebuilt='',cursor=0;const seen=new Set();
  for(const p of [...b.patches].sort((a,c)=>a.sourceStartUtf16-c.sourceStartUtf16)){
    const expected=GUARD_CAPABILITIES[p.routine],statement=original.functions.get(p.routine);
    check(expected&&!seen.has(p.routine)&&p.capability===expected&&statement
      &&p.originalFunctionSha256===hash(statement)
      &&p.candidateFunctionSha256===hash(prepared.functions.get(p.routine))
      &&p.replacementPredicate==="NOT private_beta.runtime_context_valid('"+expected+"')"
      &&/^current_database\s*\(\s*\)\s*<>\s*'police_app_rebuild_012_test'$/.test(p.originalPredicate)
      &&Number.isInteger(p.sourceStartUtf16)&&Number.isInteger(p.sourceEndUtf16)
      &&p.sourceStartUtf16>=cursor&&p.sourceEndUtf16>p.sourceStartUtf16
      &&source.slice(p.sourceStartUtf16,p.sourceEndUtf16)===p.originalPredicate
      &&p.sourceStartUtf16>=source.indexOf(statement)
      &&p.sourceEndUtf16<=source.indexOf(statement)+statement.length,'CANDIDATE_INPUT_MISMATCH');
    rebuilt+=source.slice(cursor,p.sourceStartUtf16)+p.replacementPredicate;cursor=p.sourceEndUtf16;seen.add(p.routine);
  }
  rebuilt+=source.slice(cursor);
  check(rebuilt===b.candidatePublicSchemaSql&&seen.size===13,'CANDIDATE_INPUT_MISMATCH');
  let unchanged=0;
  for(const [name,s]of original.functions){if(!seen.has(name)){check(prepared.functions.get(name)===s,'CANDIDATE_INPUT_MISMATCH');unchanged++;}}
  check(unchanged===37&&JSON.stringify(prepared.triggers)===JSON.stringify(original.triggers),'CANDIDATE_INVENTORY_MISMATCH');
  for(const [name,s]of original.tables)check(prepared.tables.get(name)===s,'CANDIDATE_INVENTORY_MISMATCH');
  const gateDdl=candidateStatements(b.draftPrivateDeploymentGateSql);
  check(gateDdl.length===4&&gateDdl[0].startsWith('CREATE FUNCTION private_beta.runtime_context_valid(p_capability text)')
    &&gateDdl[1]==='ALTER FUNCTION private_beta.runtime_context_valid(text) OWNER TO police_beta_owner;'
    &&gateDdl[2]==='REVOKE ALL ON FUNCTION private_beta.runtime_context_valid(text) FROM PUBLIC;'
    &&gateDdl[3]==='GRANT EXECUTE ON FUNCTION private_beta.runtime_context_valid(text) TO police_beta_runtime;'
    &&gateDdl[0].includes("d.deployment_id='"+b.proposedDeploymentId+"'::uuid")
    &&gateDdl[0].includes("AND p_capability='CORE'")&&gateDdl[0].includes('SECURITY INVOKER'),
    'CANDIDATE_SQL_REVIEW_REQUIRED');
  prepared.deploymentId=b.proposedDeploymentId;prepared.gateDdl=gateDdl;
  console.log('PinnedCandidateAndOriginalSnapshotHashes=PASS');
  console.log('ExactlyThirteenReviewedPredicateChanges=PASS');
  console.log('OtherFunctionsTablesAndTriggersPreserved=PASS');
  console.log('CandidateSqlStatementAllowlist=PASS');
  return prepared;
}
async function candidateDependencies(prepared){
  const q=await client.query(`SELECT
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname=ANY($1::text[])) AS routine_conflicts,
    (SELECT extversion FROM pg_catalog.pg_extension WHERE extname='btree_gist') AS installed_btree,
    (SELECT default_version FROM pg_catalog.pg_available_extensions WHERE name='btree_gist') AS available_btree,
    (SELECT e.extversion FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pgcrypto' AND n.nspname='extensions') AS installed_pgcrypto`,[[...prepared.functions.keys()]]);
  const r=q.rows[0];check(q.rows.length===1&&r.routine_conflicts===0&&r.installed_btree===null&&r.available_btree==='1.7'&&r.installed_pgcrypto==='1.3','TARGET_STATE_CHANGED');
}
async function verifyCandidateDefinitions(prepared){
  const q=await client.query(`SELECT p.proname,p.prosrc,p.prosecdef,p.proowner=$2::regrole AS intended_owner
    FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname=ANY($1::text[])`,[[...prepared.functions.keys()],OWNER]);
  check(q.rows.length===50&&q.rows.every(r=>prepared.functions.has(r.proname)&&r.prosrc===candidateBody(prepared.functions.get(r.proname))
    &&r.prosecdef===false&&r.intended_owner===true),'CANDIDATE_INVENTORY_MISMATCH');
  const t=await client.query(`SELECT c.relname,c.relowner=$2::regrole AS intended_owner,c.relforcerowsecurity
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=ANY($1::text[])`,[[...prepared.tables.keys()],OWNER]);
  check(t.rows.length===67&&t.rows.every(r=>r.intended_owner===true),'CANDIDATE_PRIVILEGE_OR_OWNER_MISMATCH');
  check(t.rows.every(r=>r.relforcerowsecurity===false),'CANDIDATE_FORCED_RLS_REVIEW_REQUIRED');
  const triggers=await client.query(`SELECT COUNT(*)::integer AS enabled_count FROM pg_catalog.pg_trigger t
    JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND NOT t.tgisinternal AND t.tgenabled='O'`);
  check(triggers.rows[0]?.enabled_count===79,'CANDIDATE_INVENTORY_MISMATCH');
  const terms=[...prepared.tables.keys()].map(name=>{check(/^[a-z_][a-z0-9_]*$/.test(name),'CANDIDATE_SQL_REVIEW_REQUIRED');return '(SELECT count(*) FROM public.'+name+')';});
  const count=await client.query('SELECT ('+terms.join('+')+')::text AS application_rows');
  check(count.rows[0]?.application_rows==='0','CANDIDATE_APPLICATION_ROWS_PRESENT');
  console.log('ServerPublicFunctionBodiesMatchReviewedCandidate=50');
  console.log('ApplicationTablesVerifiedEmptyAsNonForcedRlsOwner=67');
  console.log('EnabledCandidateTriggers=79');
}
async function validateCandidate(prepared){
  stage='CANDIDATE_EXTENSION_AND_OWNER_PREPARATION';
  await client.query('SET LOCAL ROLE NONE');
  await client.query("CREATE EXTENSION btree_gist WITH SCHEMA extensions VERSION '1.7'");
  const extension=await client.query("SELECT e.extversion,n.nspname FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='btree_gist'");
  check(extension.rows.length===1&&extension.rows[0].extversion==='1.7'&&extension.rows[0].nspname==='extensions','CANDIDATE_INVENTORY_MISMATCH');
  console.log('TemporaryBtreeGistVersionAndSchema=PASS');
  await client.query('GRANT USAGE,CREATE ON SCHEMA public TO police_beta_owner');
  await client.query('GRANT USAGE ON SCHEMA extensions TO police_beta_owner');
  await client.query('SET LOCAL ROLE police_beta_owner');
  await client.query('SET LOCAL search_path=pg_catalog,public,extensions,pg_temp');
  await client.query('ALTER DEFAULT PRIVILEGES FOR ROLE police_beta_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC');
  await client.query('UPDATE private_beta.deployment_context SET deployment_id=$1::uuid,enabled=false',[prepared.deploymentId]);
  stage='PRIVATE_DEPLOYMENT_GATE_DEFINITION';
  for(const s of prepared.gateDdl)await client.query(s);
  stage='CANDIDATE_PUBLIC_SCHEMA_DEFINITIONS';
  await client.query('SET LOCAL check_function_bodies=false');
  await client.query(prepared.ddl.join('\n'));
  if(prepared.roster)await installRosterHelper(prepared);
  stage='CANDIDATE_FUNCTION_DEFINITION_VALIDATION';
  await client.query('SET LOCAL check_function_bodies=true');
  for(const s of prepared.functions.values())await client.query(s.replace(/^CREATE FUNCTION /,'CREATE OR REPLACE FUNCTION '));
  await verifyCandidateDefinitions(prepared);
  stage='CANDIDATE_RUNTIME_PRIVILEGES';
  const privileges=await client.query(`SELECT
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname=ANY($2::text[]) AND
      (pg_catalog.has_table_privilege($1::name,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
       OR pg_catalog.has_any_column_privilege($1::name,c.oid,'SELECT,INSERT,UPDATE,REFERENCES'))) AS runtime_accessible_tables,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='public' AND p.proname=ANY($3::text[]) AND pg_catalog.has_function_privilege($1::name,p.oid,'EXECUTE')) AS runtime_executable_app_functions,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
      CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a
      WHERE n.nspname='public' AND p.proname=ANY($3::text[]) AND a.grantee<>p.proowner) AS unexpected_function_grantees,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
      CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) a
      WHERE n.nspname='public' AND c.relname=ANY($2::text[]) AND a.grantee<>c.relowner) AS unexpected_table_grantees,
    (SELECT NOT p.prosecdef AND p.provolatile='s' AND p.proowner=$4::regrole AND p.prosrc=$5::text
      FROM pg_catalog.pg_proc p WHERE p.oid='private_beta.runtime_context_valid(text)'::regprocedure) AS gate_matches_definition`,
    [RUNTIME,[...prepared.tables.keys()],[...prepared.functions.keys()],OWNER,candidateBody(prepared.gateDdl[0])]);
  const access=privileges.rows[0];
  check(privileges.rows.length===1&&access.runtime_accessible_tables===0&&access.runtime_executable_app_functions===0
    &&access.unexpected_function_grantees===0&&access.unexpected_table_grantees===0&&access.gate_matches_definition===true,
    'CANDIDATE_PRIVILEGE_OR_OWNER_MISMATCH');
  console.log('RuntimeApplicationTableAndBusinessFunctionGrants=NONE_IN_REHEARSAL');
  console.log('NewOwnerPublicFunctionDefaultsDenyPublicExecute=PASS');
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await verifyControlPrivileges(Boolean(prepared.roster));
  let gateCases=0;
  async function gate(label,expected,capability='CORE'){
    stage='GATE_'+label;
    const q=await client.query('SELECT private_beta.runtime_context_valid($1::text) AS allowed',[capability]);
    check(q.rows.length===1&&q.rows[0].allowed===expected,'DEPLOYMENT_GATE_RESULT_MISMATCH');
    gateCases++;console.log('DeploymentGateCase='+label+' PASS');
  }
  async function changedControl(label,sql,values){
    await client.query('SAVEPOINT deployment_gate_probe');
    await client.query('SET LOCAL ROLE police_beta_owner');await client.query(sql,values);
    await client.query('SET LOCAL ROLE police_beta_runtime');await gate(label,false);
    await client.query('ROLLBACK TO SAVEPOINT deployment_gate_probe');await client.query('RELEASE SAVEPOINT deployment_gate_probe');
  }
  await gate('DEFAULT_DISABLED',false);
  await client.query('SET LOCAL ROLE police_beta_owner');
  await client.query('UPDATE private_beta.deployment_context SET enabled=true');
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await gate('EXACT_CORE_BINDING',true);
  await gate('PHOTO_ALWAYS_DENIED',false,'PHOTO_METADATA');
  await gate('UNKNOWN_CAPABILITY_DENIED',false,'UNREVIEWED_CAPABILITY');
  await gate('NULL_CAPABILITY_DENIED',false,null);
  await client.query('SET LOCAL ROLE police_beta_owner');await gate('OWNER_IS_NOT_RUNTIME',false);
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await changedControl('WRONG_BINDING','UPDATE private_beta.deployment_context SET deployment_id=$1::uuid',[randomUUID()]);
  await changedControl('DISABLED_CONTEXT','UPDATE private_beta.deployment_context SET enabled=false');
  await changedControl('NO_CONTROL_ROW','DELETE FROM private_beta.deployment_context');
  await client.query('SAVEPOINT deployment_gate_probe');
  await client.query('SET LOCAL ROLE police_beta_owner');
  await client.query('REVOKE SELECT ON private_beta.deployment_context FROM police_beta_runtime');
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await expectDenied('GATE_WITHOUT_CONTROL_SELECT',"SELECT private_beta.runtime_context_valid('CORE')");
  await client.query('ROLLBACK TO SAVEPOINT deployment_gate_probe');await client.query('RELEASE SAVEPOINT deployment_gate_probe');
  await client.query('SET LOCAL ROLE police_beta_owner');
  await client.query('UPDATE private_beta.deployment_context SET enabled=false');
  await verifyCandidateDefinitions(prepared);
  await client.query('SET LOCAL ROLE police_beta_runtime');
  await controlRecord(prepared.deploymentId);await verifyRoles();await verifyControlPrivileges(Boolean(prepared.roster));
  console.log('DeploymentGateBooleanCasesPassed='+gateCases);
  console.log('ExpectedPermissionDenialsIncludingInvokerCheck='+denialCount);
  console.log('TemporaryCoreEnablementResetToFalse=PASS');
  console.log(prepared.roster?'RosterShiftGuardRuntimePath=NOT_EXECUTED':'BusinessGuardFunctionsExecuted=false');
  console.log('OnlyPrivateDeploymentFunctionExecutedAtCandidateStage=true');
  console.log('CandidateInputFilesWrittenOrModified=false');
}
const ROSTER_LOCKER='police_beta_lookup_locker';
const ROSTER_FOLDER='beta-roster-lookup-2026-12-04T21-26-47-657Z-4da4aa64-059d-45e1-91bc-07cf53aca5be';
const ROSTER_SHA='c89ddab251e9eeaeef170072c2549ca5e254859de760f4446871477662dfacb4';
function reviewRoster(){
  const prepared=reviewCandidate();
  const folder=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',ROSTER_FOLDER);
  const bytes=candidateFile(path.join(folder,'roster-lookup-integration.review.json'),5*1024*1024);
  check(hash(bytes)===ROSTER_SHA,'ROSTER_REVIEW_MISMATCH');
  const decode=buffer=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer).replace(/^\uFEFF/,'');
  const b=JSON.parse(decode(bytes)),summary=JSON.parse(decode(candidateFile(path.join(folder,'review-summary.json'),1024*1024)));
  check(b.kind==='BETA_ROSTER_LOOKUP_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
    &&b.baseCandidateSha256===CANDIDATE_SHA&&b.sourceSnapshotSha256===SOURCE_SHA
    &&b.accessObservationSha256==='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57'
    &&b.proposedDeploymentId===prepared.deploymentId&&summary.kind==='BETA_ROSTER_LOOKUP_INTEGRATION_REVIEW_COMPLETE'
    &&summary.sha256===ROSTER_SHA&&summary.bytes===bytes.length&&summary.installReady===false
    &&summary.noEmitTypeChecksPassed===true&&Array.isArray(b.sourceModules)&&b.sourceModules.length===4
    &&Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108
    &&Array.isArray(b.additionalPublicFunctionLookupEdits)&&b.additionalPublicFunctionLookupEdits.length===1,
    'ROSTER_REVIEW_MISMATCH');
  const backend=path.resolve(__dirname,'..','..');
  const sourceRoot=path.join(backend,'src');const seen=new Set();
  for(const entry of b.sourceFileManifest){
    check(typeof entry.file==='string'&&/^[A-Za-z0-9_./-]+$/.test(entry.file)&&!entry.file.split('/').includes('..')
      &&!path.isAbsolute(entry.file)&&/^[0-9a-f]{64}$/.test(entry.sha256)&&!seen.has(entry.file),'ROSTER_REVIEW_MISMATCH');
    const data=candidateFile(path.join(sourceRoot,...entry.file.split('/')),2*1024*1024);
    check(data.length===entry.bytes&&hash(data)===entry.sha256,'ROSTER_REVIEW_MISMATCH');seen.add(entry.file);
  }
  for(const module of b.sourceModules)check(typeof module.text==='string'&&hash(module.text)===module.sha256,'ROSTER_REVIEW_MISMATCH');
  const basePublic=prepared.ddl; // Re-read the pinned base bytes as DATA, not SQL execution.
  const originalBundle=JSON.parse(decode(candidateFile(path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',CANDIDATE_FOLDER,'beta-schema-candidate.review.json'),2*1024*1024)));
  const source=originalBundle.candidatePublicSchemaSql,e=b.additionalPublicFunctionLookupEdits[0];
  check(hash(source)===b.basePublicSchemaSqlSha256&&Number.isInteger(e.start)&&Number.isInteger(e.end)
    &&e.start>=0&&e.end>e.start&&source.slice(e.start,e.end)===e.before
    &&e.kind==='BETA_TRIGGER_LOOKUP_ONLY'&&typeof e.after==='string'
    &&e.after.includes('private_beta.lock_roster_creation_region(NEW.operating_region_id)')
    &&source.slice(0,e.start)+e.after+source.slice(e.end)===b.candidatePublicSchemaSql
    &&hash(b.candidatePublicSchemaSql)===b.candidatePublicSchemaSqlSha256,'ROSTER_REVIEW_MISMATCH');
  const next=candidatePublicSql(b.candidatePublicSchemaSql);
  let changed=0;
  for(const [name,text]of prepared.functions){
    const after=next.functions.get(name);if(after!==text){check(name==='roster_guard_shift','ROSTER_REVIEW_MISMATCH');changed++;}
  }
  check(changed===1&&JSON.stringify(prepared.triggers)===JSON.stringify(next.triggers),'ROSTER_REVIEW_MISMATCH');
  for(const [name,text]of prepared.tables)check(next.tables.get(name)===text,'ROSTER_REVIEW_MISMATCH');
  const h=b.helper,sql=b.roleSpecificSqlReviewData;
  check(h&&h.name==='private_beta.lock_roster_creation_region(uuid)'&&h.owner===ROSTER_LOCKER
    &&h.security==='DEFINER'&&h.dynamicSql===false&&h.lockClause==='FOR SHARE OF r,cc'
    &&Array.isArray(sql.ownerSetup)&&sql.ownerSetup.length===6
    &&Array.isArray(sql.lockerDefinition)&&sql.lockerDefinition.length===4
    &&Array.isArray(sql.ownerFinalize)&&sql.ownerFinalize.length===1
    &&sql.lockerDefinition[1]===h.sql&&hash(candidateBody(h.sql))===h.bodySha256
    &&h.sql.startsWith('CREATE FUNCTION private_beta.lock_roster_creation_region(p_region_id uuid)')
    &&! /\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(candidateBody(h.sql))
    &&candidateStatements(h.sql).length===1,'ROSTER_REVIEW_MISMATCH');
  prepared.ddl=next.ddl;prepared.functions=next.functions;prepared.tables=next.tables;prepared.triggers=next.triggers;
  prepared.roster={helper:h,sql,sourceManifest:b.sourceFileManifest,sourceRoot};
  check(basePublic.length===prepared.ddl.length,'ROSTER_REVIEW_MISMATCH');
  console.log('PinnedRosterIntegrationReview=PASS');console.log('All108BackendSourceHashesStillMatch=PASS');
  console.log('OnlyAdditionalPublicFunctionChange=roster_guard_shift_LOOKUP_ONLY');
  console.log('RosterHelperAndRoleSpecificSqlReview=PASS');return prepared;
}
async function rosterUnusedRole(){
  const q=await client.query('SELECT COUNT(*)::integer AS count FROM pg_catalog.pg_roles WHERE rolname=$1',[ROSTER_LOCKER]);
  check(q.rows[0]?.count===0,'TARGET_STATE_CHANGED');
}
async function installRosterHelper(prepared){
  stage='ROSTER_RETURN_TO_ADMIN';
  await client.query('SET LOCAL ROLE NONE');
  stage='ROSTER_CREATE_LOCKER_NONLOGIN';
  await client.query('CREATE ROLE police_beta_lookup_locker NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT CONNECTION LIMIT 0 PASSWORD NULL');
  // Match the successful three-role fixture rehearsal. Do NOT re-grant ADMIN
  // back to the creator/current grantor: PostgreSQL rejects circular ADMIN
  // chains with 0LP01. Only request the SET/INHERIT options actually needed.
  stage='ROSTER_GRANT_LOCKER_SET';
  await client.query('GRANT police_beta_lookup_locker TO postgres WITH SET TRUE');
  stage='ROSTER_DISABLE_LOCKER_INHERIT';
  await client.query('GRANT police_beta_lookup_locker TO postgres WITH INHERIT FALSE');
  // Public belongs to the provider/database owner, not the new app owner.
  // Split the reviewed combined USAGE grant by the actual schema owners;
  // do not grant the app owner a broad schema GRANT OPTION to work around it.
  stage='ROSTER_GRANT_LOCKER_PUBLIC_USAGE';
  await client.query('GRANT USAGE ON SCHEMA public TO police_beta_lookup_locker');
  stage='ROSTER_SET_LOOKUP_OWNER';
  await client.query('SET LOCAL ROLE police_beta_owner');
  check(prepared.roster.sql.ownerSetup[0]==='GRANT USAGE ON SCHEMA public,private_beta TO police_beta_lookup_locker;','ROSTER_REVIEW_MISMATCH');
  stage='ROSTER_GRANT_LOCKER_PRIVATE_USAGE';
  await client.query('GRANT USAGE ON SCHEMA private_beta TO police_beta_lookup_locker');
  for(let i=1;i<prepared.roster.sql.ownerSetup.length;i++){
    stage='ROSTER_OWNER_SETUP_'+(i+1);await client.query(prepared.roster.sql.ownerSetup[i]);
  }
  // Read policies are scoped ONLY to the newly created helper owner. Existing
  // RLS enabled/forced flags are never weakened or toggled by this rehearsal.
  stage='ROSTER_COUNTRY_LOCKER_READ_POLICY';
  await client.query('CREATE POLICY beta_roster_locker_read ON public.roster_countries FOR SELECT TO police_beta_lookup_locker USING(true)');
  stage='ROSTER_REGION_LOCKER_READ_POLICY';
  await client.query('CREATE POLICY beta_roster_locker_read ON public.roster_operating_regions FOR SELECT TO police_beta_lookup_locker USING(true)');
  const rls=await client.query("SELECT relname,relrowsecurity FROM pg_catalog.pg_class WHERE oid=ANY(ARRAY['public.roster_countries'::regclass,'public.roster_operating_regions'::regclass])");
  let lockingPolicies=0;
  for(const r of rls.rows)if(r.relrowsecurity){
    check(['roster_countries','roster_operating_regions'].includes(r.relname),'ROSTER_LOOKUP_BOUNDARY_FAILED');
    stage='ROSTER_LOCKER_RLS_UPDATE_POLICY_'+r.relname.toUpperCase();
    await client.query('CREATE POLICY beta_roster_locker_lock ON public.'+r.relname+' FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true)');
    lockingPolicies++;
  }
  console.log('ExistingLookupRlsSettingsPreserved=PASS');
  console.log('LockerOnlyRlsLockingPoliciesNeeded='+lockingPolicies);
  stage='ROSTER_SET_RESTRICTED_LOCKER';
  await client.query('SET LOCAL ROLE NONE');
  await client.query('SET LOCAL ROLE police_beta_lookup_locker');
  await client.query('SET LOCAL check_function_bodies=true');
  for(let i=0;i<prepared.roster.sql.lockerDefinition.length;i++){
    stage='ROSTER_LOCKER_DEFINITION_'+(i+1);await client.query(prepared.roster.sql.lockerDefinition[i]);
  }
  stage='ROSTER_RETURN_TO_OWNER_FOR_FINALIZE';
  await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');
  for(let i=0;i<prepared.roster.sql.ownerFinalize.length;i++){
    stage='ROSTER_OWNER_FINALIZE_'+(i+1);await client.query(prepared.roster.sql.ownerFinalize[i]);
  }
  console.log('RosterHelperInstalledAsNonLoginLockerWithPinnedBody=TEMPORARY');
}
const ACCIDENT_FOLDER='beta-accident-lookup-2026-12-04T22-12-48-099Z-bd28d86e-c523-4d6e-8a52-3d03f6b63350';
const ACCIDENT_SHA='9ea4c05c6c618b100bb873474612a8b968fd00350f91ed100ad4c30143c3fe01';
const ACCIDENT_TABLES=Object.freeze([
  {table:'accident_weather_lookup',fn:'lock_accident_weather'},
  {table:'accident_road_condition_lookup',fn:'lock_accident_road_condition'},
  {table:'accident_lighting_lookup',fn:'lock_accident_lighting'}]);
function reviewAccident(){
  const prepared=reviewRoster();
  const root=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');
  const folder=path.join(root,ACCIDENT_FOLDER),bytes=candidateFile(path.join(folder,'accident-lookup-integration.review.json'),5*1024*1024);
  check(hash(bytes)===ACCIDENT_SHA,'ACCIDENT_REVIEW_MISMATCH');
  const decode=buffer=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer);
  const json=buffer=>JSON.parse(decode(buffer).replace(/^\uFEFF/,''));
  const b=json(bytes),report=json(candidateFile(path.join(folder,'review-summary.json'),1024*1024));
  const roster=json(candidateFile(path.join(root,ROSTER_FOLDER,'roster-lookup-integration.review.json'),5*1024*1024));
  check(b.kind==='BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
    &&b.rosterReviewSha256===ROSTER_SHA&&b.baseCandidateSha256===CANDIDATE_SHA&&b.sourceSnapshotSha256===SOURCE_SHA
    &&b.accessObservationSha256==='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57'
    &&b.proposedDeploymentId===prepared.deploymentId&&b.publicSqlChangedRelativeToRosterReview===false
    &&b.candidatePublicSchemaSql===roster.candidatePublicSchemaSql
    &&hash(b.candidatePublicSchemaSql)===b.candidatePublicSchemaSqlSha256
    &&b.draftPrivateDeploymentGateSql===roster.draftPrivateDeploymentGateSql
    &&JSON.stringify(b.sourceFileManifest)===JSON.stringify(roster.sourceFileManifest)
    &&Array.isArray(b.sourceModules)&&b.sourceModules.length===5
    &&Array.isArray(b.accidentRouteEdits)&&b.accidentRouteEdits.length===5
    &&report.kind==='BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_COMPLETE'&&report.installReady===false
    &&report.sha256===ACCIDENT_SHA&&report.bytes===bytes.length&&report.noEmitTypeChecksPassed===true
    &&report.sourceFilesChecked===108&&report.sourceModulesTypeChecked===5&&report.newHelpers===3&&report.additionalPublicSqlEdits===0,
    'ACCIDENT_REVIEW_MISMATCH');
  const modules=new Map();
  for(const m of b.sourceModules){
    check(typeof m.file==='string'&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'ACCIDENT_REVIEW_MISMATCH');
    modules.set(m.file,m.text);
  }
  for(const m of roster.sourceModules)check(modules.get(m.file)===m.text,'ACCIDENT_REVIEW_MISMATCH');
  const originalBytes=candidateFile(path.join(prepared.roster.sourceRoot,'routes','accidentSceneRoutes.ts'),2*1024*1024);
  check(hash(originalBytes)===b.accidentRouteOriginalSha256,'ACCIDENT_REVIEW_MISMATCH');
  const original=decode(originalBytes);let rebuilt='',cursor=0;
  for(const e of [...b.accidentRouteEdits].sort((a,c)=>a.start-c.start)){
    check(Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=cursor&&e.end>=e.start
      &&original.slice(e.start,e.end)===e.before&&typeof e.after==='string','ACCIDENT_REVIEW_MISMATCH');
    rebuilt+=original.slice(cursor,e.start)+e.after;cursor=e.end;
  }
  rebuilt+=original.slice(cursor);
  check(rebuilt===modules.get('Backend/src/routes/accidentSceneRoutes.ts'),'ACCIDENT_REVIEW_MISMATCH');
  check(Array.isArray(b.accidentHelpers)&&b.accidentHelpers.length===3,'ACCIDENT_REVIEW_MISMATCH');
  for(let i=0;i<ACCIDENT_TABLES.length;i++){
    const t=ACCIDENT_TABLES[i],h=b.accidentHelpers[i];
    check(h.table===t.table&&h.fn===t.fn&&h.name==='private_beta.'+t.fn+'(text)'&&h.owner===ROSTER_LOCKER
      &&h.security==='DEFINER'&&h.dynamicSql===false&&h.lockClause==='FOR SHARE OF cfg'
      &&candidateStatements(h.sql).length===1&&h.sql.startsWith('CREATE FUNCTION private_beta.'+t.fn+'(p_code text)')
      &&hash(candidateBody(h.sql))===h.bodySha256
      &&candidateBody(h.sql).includes("d.deployment_id='"+prepared.deploymentId+"'::uuid")
      &&candidateBody(h.sql).includes('RETURN QUERY SELECT cfg.active FROM public.'+t.table+' cfg')
      &&candidateBody(h.sql).includes('WHERE cfg.code=p_code FOR SHARE OF cfg;')
      &&! /\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(candidateBody(h.sql))
      &&! /WHERE cfg\.active|AND cfg\.active/.test(candidateBody(h.sql)),'ACCIDENT_REVIEW_MISMATCH');
  }
  const sql=b.roleSpecificSqlReviewData;
  check(sql&&JSON.stringify(sql.adminSetup)===JSON.stringify(['GRANT USAGE ON SCHEMA public TO police_beta_lookup_locker;'])
    &&Array.isArray(sql.ownerSetup)&&sql.ownerSetup.length===8
    &&Array.isArray(sql.lockerDefinition)&&sql.lockerDefinition.length===10
    &&JSON.stringify(sql.ownerFinalize)===JSON.stringify(['REVOKE CREATE ON SCHEMA private_beta FROM police_beta_lookup_locker;'])
    &&Array.isArray(sql.conditionalPoliciesWhenTableRlsEnabled)&&sql.conditionalPoliciesWhenTableRlsEnabled.length===3,'ACCIDENT_REVIEW_MISMATCH');
  prepared.accident={helpers:b.accidentHelpers,sql};
  console.log('PinnedAccidentIntegrationReviewAndFiveModules=PASS');
  console.log('AccidentRouteOnlyFiveReviewedEdits=PASS');
  console.log('ThreeFixedAccidentHelpersAndColumnGrants=PASS');
  console.log('AdditionalPublicSqlChangesRelativeToRoster=0');
  return prepared;
}
async function installAccidentHelpers(prepared){
  const a=prepared.accident;
  stage='ACCIDENT_RETURN_TO_ADMIN';await client.query('SET LOCAL ROLE NONE');
  for(let i=0;i<a.sql.adminSetup.length;i++){stage='ACCIDENT_ADMIN_SETUP_'+(i+1);await client.query(a.sql.adminSetup[i]);}
  await client.query('SET LOCAL ROLE police_beta_owner');
  for(let i=0;i<a.sql.ownerSetup.length;i++){stage='ACCIDENT_OWNER_SETUP_'+(i+1);await client.query(a.sql.ownerSetup[i]);}
  const flags=await client.query(`SELECT relname,relrowsecurity,relforcerowsecurity FROM pg_catalog.pg_class WHERE oid=ANY($1::regclass[]) ORDER BY relname`,[ACCIDENT_TABLES.map(t=>'public.'+t.table)]);
  check(flags.rows.length===3&&flags.rows.every(r=>r.relforcerowsecurity===false),'ACCIDENT_BOUNDARY_FAILED');
  a.rlsBefore=flags.rows;
  let policies=0;
  for(let i=0;i<ACCIDENT_TABLES.length;i++){
    const t=ACCIDENT_TABLES[i],p=a.sql.conditionalPoliciesWhenTableRlsEnabled[i],flag=flags.rows.find(r=>r.relname===t.table);
    check(p.table==='public.'+t.table&&flag,'ACCIDENT_REVIEW_MISMATCH');
    if(flag.relrowsecurity){
      for(const field of ['selectLocker','lockLocker','selectRuntime']){
        check(candidateStatements(p[field]).length===1,'ACCIDENT_REVIEW_MISMATCH');
        stage='ACCIDENT_POLICY_'+t.fn.toUpperCase()+'_'+field.toUpperCase();await client.query(p[field]);policies++;
      }
    }
  }
  console.log('AccidentLookupRlsSettingsPreserved=PASS');console.log('ConditionalAccidentPoliciesNeeded='+policies);
  stage='ACCIDENT_SET_NONLOGIN_LOCKER';await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_lookup_locker');
  await client.query('SET LOCAL check_function_bodies=true');
  for(let i=0;i<a.sql.lockerDefinition.length;i++){stage='ACCIDENT_LOCKER_DEFINITION_'+(i+1);await client.query(a.sql.lockerDefinition[i]);}
  stage='ACCIDENT_OWNER_FINALIZE';await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');
  for(const sql of a.sql.ownerFinalize)await client.query(sql);
}

const LOCKER='police_beta_lookup_locker';
const CURRENT_FOLDER='beta-incident-role-lookup-2026-12-05T19-05-49-108Z-b49e1fc6-a063-4ead-9364-c08cf8161d05';
const CURRENT_SHA='9d2d369b66db7fd5060c671812cf288e797585dca05800a78f5ba6bc342bfb9e';
const CURRENT_ISSUES=Object.freeze({
 CURRENT_CHECKPOINT_MISMATCH:'The current review, completion summary, source hashes or inherited SQL contracts do not match. Do not repair hashes.',
 CURRENT_SQL_DIFFERENCE:'SQL differs from the exact approved extra-shift replacement or fixed party-role helper/privileges. No SQL should be executed.',
 CURRENT_INCIDENT_BOUNDARY_FAILED:'The new helper, owner, ACL, RLS or restricted column boundary differs from the reviewed scope.',
 CURRENT_INCIDENT_RESULT_FAILED:'The real helper did not match the fixed active-code reference, expected refusal or empty result.',
 CURRENT_FIXTURE_SCOPE_FAILED:'Public rows differ from exactly two synthetic party-role lookup rows and 66 empty application tables.',
 CURRENT_TLS_NOT_CONFIRMED:'The authenticated connection did not expose a verified TLS socket.',
 CURRENT_CONTROL_CONSTRAINT_BOUNDARY:'The two protected control-flag CHECK definitions do not match the unchanged rehearsal DDL.',
 CURRENT_EXPECTED_CONSTRAINT_DENIAL_MISSING:'A forbidden control-flag mutation did not produce the expected named-table CHECK violation. Constraints were not relaxed.'
});
const ACTIVE_ROLE='BETA_PARTY_ROLE_ACTIVE',INACTIVE_ROLE='BETA_PARTY_ROLE_INACTIVE';
let currentRehearsalPassed=false,controlConstraintDenials=0;
const CONTROL_FLAG_CHECKS=Object.freeze({synthetic_data_only:'CHECKsynthetic_data_onlyISTRUE',photos_enabled:'CHECKphotos_enabledISFALSE'});
function controlCheckDefinitionMatches(column,definition){return Object.prototype.hasOwnProperty.call(CONTROL_FLAG_CHECKS,column)&&typeof definition==='string'&&definition.replace(/[()\s]/g,'').toUpperCase()===CONTROL_FLAG_CHECKS[column].toUpperCase();}
function currentIssue(ok,issue='CURRENT_CHECKPOINT_MISMATCH'){check(ok,issue);}
function sameData(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function currentMetadata(file,max=20*1024*1024){const bytes=candidateFile(file,max);let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes).replace(/^\uFEFF/,''));}catch{currentIssue(false);}return{bytes,data};}
function reconstructExtraShiftSql(sql){
 const headers=[...sql.matchAll(/CREATE\s+FUNCTION\s+public\.guard_extra_shift_request\s*\(\s*\)\s+RETURNS\s+trigger\b[\s\S]*?\bAS\s+(\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$)/gi)];
 currentIssue(headers.length===1,'CURRENT_SQL_DIFFERENCE');const h=headers[0],start=h.index+h[0].length,end=sql.indexOf(h[1],start);currentIssue(end>start,'CURRENT_SQL_DIFFERENCE');
 const body=sql.slice(start,end);currentIssue(hash(body.replace(/\r\n/g,'\n').trim())==='2a3da87be07e97ca83780e65449661b46481193025ade3b6954e933daafac868','CURRENT_SQL_DIFFERENCE');
 const p=/SELECT\s+rr\.region_version,\s*rr\.region_name,\s*rr\.timezone_name,\s*rr\.country_code,\s*rr\.active,\s*cc\.active\s+AS\s+country_active,\s*cc\.country_name\s+INTO\s+r\s+FROM\s+public\.roster_operating_regions\s+rr\s+JOIN\s+public\.roster_countries\s+cc\s+ON\s+cc\.country_code\s*=\s*rr\.country_code\s+WHERE\s+rr\.id\s*=\s*NEW\.operating_region_id\s+FOR\s+SHARE\s+OF\s+rr,\s*cc;/g;
 const matches=[...body.matchAll(p)];currentIssue(matches.length===1,'CURRENT_SQL_DIFFERENCE');const m=matches[0];
 const replacement='SELECT rr.region_version, rr.region_name, rr.timezone_name, rr.country_code,\n      rr.active, rr.country_active, rr.country_label AS country_name\n      INTO r FROM private_beta.lock_roster_creation_region(NEW.operating_region_id) AS rr;';
 return sql.slice(0,start+m.index)+replacement+sql.slice(start+m.index+m[0].length);
}
function expectedIncidentHelper(id){
 const body=`
BEGIN
 IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'
    OR p_code IS NULL OR char_length(p_code) NOT BETWEEN 1 AND 100
    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(
      d.singleton IS TRUE AND d.deployment_id='${id}'::uuid
      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1
      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE
      AND d.photos_enabled IS FALSE
    ),false) FROM private_beta.deployment_context d),false) THEN
   RAISE EXCEPTION 'Reviewed incident party-role lookup scope unavailable.' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT cfg.code FROM public.incident_party_roles cfg
   WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg;
END
`;
 const sql=`CREATE FUNCTION private_beta.lock_incident_party_role(p_code text)
RETURNS TABLE(code text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT
SET search_path=pg_catalog,pg_temp
AS $incident_party_role_lookup$${body}$incident_party_role_lookup$;`;
 return{body,sql,ownerGrant:'GRANT SELECT(code,active),UPDATE(code) ON TABLE public.incident_party_roles TO police_beta_lookup_locker;',
 revoke:'REVOKE ALL ON FUNCTION private_beta.lock_incident_party_role(text) FROM PUBLIC;',
 executeGrant:'GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;',
 policies:{table:'public.incident_party_roles',selectLocker:'CREATE POLICY beta_incident_role_locker_read ON public.incident_party_roles FOR SELECT TO police_beta_lookup_locker USING(true);',
 lockLocker:'CREATE POLICY beta_incident_role_locker_lock ON public.incident_party_roles FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true);',
 meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'}};
}
function reviewCurrentCandidate(){
 stage='PINNED_CURRENT_FORTY_MODULE_REVIEW';
 const prepared=reviewAccident(),reviews=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');
 stage='CURRENT_REFERENCED_FIVE_MODULE_FILE';
 const originalReview=currentMetadata(path.join(reviews,ACCIDENT_FOLDER,'accident-lookup-integration.review.json'));currentIssue(hash(originalReview.bytes)===ACCIDENT_SHA);const original=originalReview.data;
 const filename=path.join(reviews,CURRENT_FOLDER,'incident-role-lookup-integration.review.json');
 stage='CURRENT_FORTY_MODULE_FILES';
 const current=currentMetadata(filename),b=current.data,summary=currentMetadata(path.join(reviews,CURRENT_FOLDER,'review-summary.json')).data;
 currentIssue(hash(current.bytes)===CURRENT_SHA&&b.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false);
 stage='CURRENT_FORTY_MODULE_COMPLETION_CONTRACT';
 currentIssue(summary.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false&&summary.file==='incident-role-lookup-integration.review.json'&&summary.bytes===current.bytes.length&&summary.sha256===CURRENT_SHA&&summary.totalDraftModules===40&&summary.reusedModuleCount===39&&summary.sourceFilesVerified===108&&summary.noEmitTypeChecksPassed===true&&summary.sqlExecuted===false);
 currentIssue(summary.extraShiftReviewSha256==='ec8a31301afe2e70e73f659fcf485bf9f5a3eb3c9efe316aaa75762bd9211810'&&b.extraShiftReviewSha256===summary.extraShiftReviewSha256);
 currentIssue(b.testing?.scopeImportContract==='MATCHED_PINNED_SCOPE_EXPORT_IMPLEMENTATION_NOT_EXECUTED'&&b.sourceSnapshotSha256===SOURCE_SHA&&b.proposedDeploymentId===prepared.deploymentId);
 currentIssue(Array.isArray(b.sourceModules)&&b.sourceModules.length===40&&Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108&&sameData(b.sourceFileManifest,original.sourceFileManifest));
 stage='CURRENT_SOURCE_MANIFEST';
 const root=path.resolve(__dirname,'..','..','..'),src=path.join(root,'Backend','src'),seen=new Set(),drafts=new Map();
 for(const row of b.sourceFileManifest){currentIssue(row&&typeof row.file==='string'&&/^[A-Za-z0-9_./-]+\.tsx?$/.test(row.file)&&!row.file.split('/').some(s=>s==='..'||s==='.'||s==='')&&!seen.has(row.file.toLowerCase()));seen.add(row.file.toLowerCase());const bytes=candidateFile(path.join(src,...row.file.split('/')),2*1024*1024);currentIssue(bytes.length===row.bytes&&hash(bytes)===row.sha256);}
 const found=[];function walk(dir){currentIssue(!fs.lstatSync(dir).isSymbolicLink());for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);currentIssue(!entry.isSymbolicLink());if(entry.isDirectory()){if(!['tests','__tests__'].includes(entry.name.toLowerCase()))walk(f);}else if(entry.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(entry.name);if(!test&&/\.[cm]?jsx?$/i.test(entry.name))currentIssue(false);if(!test&&/\.tsx?$/i.test(entry.name)&&!/\.d\.ts$/i.test(entry.name))found.push(path.relative(src,f).replace(/\\/g,'/'));}}}walk(src);currentIssue(found.length===108&&found.every(f=>seen.has(f.toLowerCase())));
 stage='CURRENT_FORTY_DRAFT_HASHES';
 for(const m of b.sourceModules){currentIssue(m&&typeof m.file==='string'&&/^Backend\/src\/[A-Za-z0-9_./-]+\.ts$/.test(m.file)&&!m.file.split('/').some(s=>s==='..'||s==='.'||s==='')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!drafts.has(m.file));drafts.set(m.file,m);}
 for(const m of original.sourceModules){const n=drafts.get(m.file);currentIssue(n&&n.sha256===m.sha256&&n.text===m.text);}
 currentIssue(hash(candidateFile(path.join(root,'Backend','package.json'),65536))===b.backendPackageSha256);
 stage='CURRENT_PUBLIC_SQL_RECONSTRUCTION';
 const rebuilt=reconstructExtraShiftSql(original.candidatePublicSchemaSql);
 currentIssue(b.candidatePublicSchemaSql===rebuilt&&hash(rebuilt)===b.candidatePublicSchemaSqlSha256,'CURRENT_SQL_DIFFERENCE');
 currentIssue(sameData(b.draftPrivateDeploymentGateSql,original.draftPrivateDeploymentGateSql)&&sameData(b.priorRosterHelper,original.priorRosterHelper)&&sameData(b.priorRosterRoleSpecificSqlReviewData,original.priorRosterRoleSpecificSqlReviewData)&&sameData(b.accidentHelpers,original.accidentHelpers),'CURRENT_SQL_DIFFERENCE');
 stage='CURRENT_NEW_HELPER_AND_ROLE_BINDING';
 const e=expectedIncidentHelper(b.proposedDeploymentId),h=b.additionalLookupHelpers?.[0];
 currentIssue(Array.isArray(b.additionalLookupHelpers)&&b.additionalLookupHelpers.length===1&&h?.name==='private_beta.lock_incident_party_role(text)'&&h.owner===LOCKER&&h.security==='DEFINER'&&sameData(h.searchPath,['pg_catalog','pg_temp'])&&sameData(h.returns,['code'])&&h.sql===e.sql&&h.bodySha256===hash(e.body)&&h.dynamicSql===false&&h.sqlExecuted===false&&h.privilegesApplied===false,'CURRENT_SQL_DIFFERENCE');
 stage='CURRENT_ROLE_SQL_DELTAS';
 const sql=b.roleSpecificSqlReviewData,prior=original.roleSpecificSqlReviewData;
 currentIssue(sql&&sameData(sql.adminSetup,prior.adminSetup)&&sameData(sql.ownerSetup,[...prior.ownerSetup,e.ownerGrant])&&sameData(sql.lockerDefinition,[...prior.lockerDefinition,e.sql,e.revoke,e.executeGrant])&&sameData(sql.ownerFinalize,prior.ownerFinalize)&&sameData(sql.conditionalPoliciesWhenTableRlsEnabled,[...prior.conditionalPoliciesWhenTableRlsEnabled,e.policies]),'CURRENT_SQL_DIFFERENCE');
 currentIssue(sameData(b.incidentRoleProposedGrantStatements,[e.ownerGrant,e.executeGrant])&&summary.runtimeLookupUpdateGranted===false,'CURRENT_SQL_DIFFERENCE');
 stage='CURRENT_PUBLIC_DEFINITION_PRESERVATION';
 const parsed=candidatePublicSql(rebuilt),priorParsed=prepared;
 currentIssue(sameData([...parsed.tables],[...priorParsed.tables])&&sameData(parsed.triggers,priorParsed.triggers),'CURRENT_SQL_DIFFERENCE');
 for(const [name,text]of parsed.functions)currentIssue(name==='guard_extra_shift_request'||text===priorParsed.functions.get(name),'CURRENT_SQL_DIFFERENCE');
 const roleTable=parsed.tables.get('incident_party_roles');currentIssue(/\bcode text\b/.test(roleTable)&&/\bactive boolean\b/.test(roleTable)&&/^\s+label\s+(?:text|character varying)/m.test(roleTable),'CURRENT_SQL_DIFFERENCE');
 const extraRequired=[...roleTable.matchAll(/^\s{4}([a-z_][a-z0-9_]*)\s+([^\n]+)/gm)].filter(m=>!['code','label','active'].includes(m[1])&&/\bNOT NULL\b/.test(m[2])&&!/\bDEFAULT\b|\bGENERATED\b/.test(m[2]));currentIssue(extraRequired.length===0,'CURRENT_SQL_DIFFERENCE');
 Object.assign(prepared,parsed);
 prepared.accident={...prepared.accident,sql};prepared.current={filename,bytes:current.bytes,base:b,summary,drafts,helper:h,expected:e,rlsBefore:null,sourceHashes:b.sourceFileManifest.map(x=>({...x})),root};
 console.log('PinnedCurrentFortyModuleAndPriorSqlChain=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('All40DraftModuleHashesMatched=PASS');
 console.log('IndependentExtraShiftSqlReconstruction=PASS');console.log('ExactNewHelperBodyAndTwoGrantDeltas=PASS');
 console.log('AllOtherPublicTablesFunctionsTriggersAndPriorPrivateHelpers=UNCHANGED');
 return prepared;
}
function recheckCurrentInputs(p){const c=p.current;currentIssue(hash(candidateFile(c.filename,20*1024*1024))===CURRENT_SHA);for(const r of c.sourceHashes){const bytes=candidateFile(path.join(c.root,'Backend','src',...r.file.split('/')),2*1024*1024);currentIssue(bytes.length===r.bytes&&hash(bytes)===r.sha256);}console.log('SourceAndCurrentPinnedReviewRecheckedUnchanged=PASS');}
function localRehearsalSelfTests(){
 let cases=0;const test=(ok)=>{currentIssue(ok,'CURRENT_SQL_DIFFERENCE');cases++;};
 test(LOCKER==='police_beta_lookup_locker');test(new Set([OWNER,RUNTIME,LOCKER]).size===3);
 test(controlCheckDefinitionMatches('synthetic_data_only','CHECK ((synthetic_data_only IS TRUE))'));
 test(!controlCheckDefinitionMatches('synthetic_data_only','CHECK (synthetic_data_only IS FALSE)'));
 test(controlCheckDefinitionMatches('photos_enabled','CHECK (photos_enabled IS FALSE)'));
 test(!controlCheckDefinitionMatches('photos_enabled','CHECK (photos_enabled IS TRUE)'));
 test(!controlCheckDefinitionMatches('enabled','CHECK (enabled IS TRUE)'));
 test(!controlCheckDefinitionMatches('synthetic_data_only','CHECK (synthetic_data_only IS TRUE OR TRUE)'));
 test(performRehearsal.toString().includes('synthetic_data_only boolean NOT NULL CHECK(synthetic_data_only IS TRUE)'));
 test(performRehearsal.toString().includes('photos_enabled boolean NOT NULL DEFAULT false CHECK(photos_enabled IS FALSE)'));
 const e=expectedIncidentHelper('00000000-0000-4000-8000-000000000001');
 test(candidateStatements(e.sql).length===1);test(candidateBody(e.sql)===e.body);test(e.ownerGrant.includes('SELECT(code,active),UPDATE(code)')&&e.ownerGrant.endsWith('TO police_beta_lookup_locker;'));
 test(e.executeGrant==='GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;');
 test(!e.body.match(/\b(?:INSERT|UPDATE|DELETE|TRUNCATE|EXECUTE)\b/i));test(e.body.includes('p_code IS NULL')&&e.body.includes('NOT BETWEEN 1 AND 100'));
 test(e.body.includes('d.photos_enabled IS FALSE')&&e.body.includes('d.enabled IS TRUE'));test(e.body.includes('cfg.active IS TRUE FOR SHARE OF cfg;'));
 test([ACTIVE_ROLE,INACTIVE_ROLE].every(x=>/^[A-Z_]{1,100}$/.test(x))&&ACTIVE_ROLE!==INACTIVE_ROLE);console.log('CurrentRehearsalContractSelfTests='+cases+' PASS');
}
async function currentControlConstraintCatalog(){
 stage='CURRENT_CONTROL_FLAG_CONSTRAINT_CATALOG';
 const q=await client.query(`SELECT a.attname AS column_name,c.conname,c.convalidated,pg_catalog.pg_get_constraintdef(c.oid) AS definition
 FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=ANY(c.conkey)
 WHERE c.conrelid='private_beta.deployment_context'::regclass AND c.contype='c' AND pg_catalog.array_length(c.conkey,1)=1 AND a.attname=ANY($1::text[])`,[Object.keys(CONTROL_FLAG_CHECKS)]);
 const found=new Map();currentIssue(q.rows.length===2,'CURRENT_CONTROL_CONSTRAINT_BOUNDARY');
 for(const row of q.rows){currentIssue(row.convalidated===true&&typeof row.conname==='string'&&controlCheckDefinitionMatches(row.column_name,row.definition)&&!found.has(row.column_name),'CURRENT_CONTROL_CONSTRAINT_BOUNDARY');found.set(row.column_name,row.conname);}
 console.log('ProtectedSyntheticAndPhotoCheckDefinitions=UNCHANGED_AND_VERIFIED');return found;
}
async function expectControlConstraintRefusal(label,column,sql,constraints){
 stage='CURRENT_CONTROL_CHECK_'+label+'_SAVEPOINT';await client.query('SAVEPOINT current_control_check');let error;
 try{await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');stage='CURRENT_CONTROL_CHECK_'+label+'_UPDATE';try{await client.query(sql);}catch(e){error=e;}}
 finally{await client.query('ROLLBACK TO SAVEPOINT current_control_check');await client.query('RELEASE SAVEPOINT current_control_check');}
 currentIssue(error&&error.code==='23514'&&error.schema==='private_beta'&&error.table==='deployment_context'&&error.constraint===constraints.get(column),'CURRENT_EXPECTED_CONSTRAINT_DENIAL_MISSING');
 controlConstraintDenials++;console.log('DeniedByControlConstraint='+label+' SQLSTATE_23514');
}
async function currentRoleLookupRlsSetup(p){
 stage='CURRENT_INCIDENT_LOOKUP_RLS_FLAGS';await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');
 const q=await client.query("SELECT c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='incident_party_roles' AND c.relkind='r'");
 const row=q.rows[0];currentIssue(q.rows.length===1&&row.owner===OWNER&&!row.relforcerowsecurity,'CURRENT_INCIDENT_BOUNDARY_FAILED');p.current.rlsBefore={enabled:row.relrowsecurity,forced:row.relforcerowsecurity};
 if(row.relrowsecurity){await client.query(p.current.expected.policies.selectLocker);await client.query(p.current.expected.policies.lockLocker);}
}
async function currentIncidentAuthority(p){
 stage='CURRENT_INCIDENT_HELPER_AUTHORITY';const q=await client.query(`SELECT p.prosrc,p.prosecdef,p.proconfig,p.provolatile,p.proparallel,p.proisstrict,pg_catalog.pg_get_function_result(p.oid) AS result_type,pg_catalog.pg_get_userbyid(p.proowner) AS owner,
  pg_catalog.has_function_privilege($1,p.oid,'EXECUTE') AS runtime_execute,
  (SELECT count(*)::integer FROM pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE a.grantee=0 OR a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname=$1),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname=$2)) OR a.privilege_type<>'EXECUTE' OR a.is_grantable) AS unexpected_acl
 FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('private_beta.lock_incident_party_role(text)')`,[RUNTIME,LOCKER]);
 const r=q.rows[0];currentIssue(q.rows.length===1&&r.prosecdef&&r.owner===LOCKER&&r.provolatile==='v'&&r.proparallel==='u'&&!r.proisstrict&&r.result_type==='TABLE(code text)'&&r.runtime_execute&&r.unexpected_acl===0&&sameData(r.proconfig,['search_path=pg_catalog, pg_temp'])&&hash(r.prosrc)===p.current.helper.bodySha256,'CURRENT_INCIDENT_BOUNDARY_FAILED');
 const role=await client.query(`SELECT rolcanlogin,rolsuper,rolinherit,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls,pg_catalog.pg_has_role($2,$1,'MEMBER') AS runtime_member,pg_catalog.pg_has_role($1,$2,'MEMBER') AS locker_runtime_member,pg_catalog.pg_has_role($1,$3,'MEMBER') AS locker_owner_member FROM pg_catalog.pg_roles WHERE rolname=$1`,[LOCKER,RUNTIME,OWNER]);
 currentIssue(role.rows.length===1&&Object.values(role.rows[0]).every(value=>value===false),'CURRENT_INCIDENT_BOUNDARY_FAILED');
 const cols=await client.query(`SELECT a.attname,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT') AS locker_select,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'UPDATE') AS locker_update,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'SELECT') AS runtime_select,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'INSERT') AS runtime_insert,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'UPDATE') AS runtime_update,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'REFERENCES') AS runtime_references
 FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_class c ON c.oid=a.attrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='incident_party_roles' AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`,[LOCKER,RUNTIME]);
 currentIssue(cols.rows.length>=3&&['code','label','active'].every(name=>cols.rows.some(x=>x.attname===name)),'CURRENT_INCIDENT_BOUNDARY_FAILED');
 for(const x of cols.rows)currentIssue(x.locker_select===(x.attname==='code'||x.attname==='active')&&x.locker_update===(x.attname==='code')&&!x.runtime_select&&!x.runtime_insert&&!x.runtime_update&&!x.runtime_references,'CURRENT_INCIDENT_BOUNDARY_FAILED');
 const flags=await client.query(`SELECT c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner,
 pg_catalog.has_table_privilege($1,c.oid,'INSERT') AS li,pg_catalog.has_table_privilege($1,c.oid,'DELETE') AS ld,pg_catalog.has_table_privilege($1,c.oid,'TRUNCATE') AS lt,pg_catalog.has_table_privilege($1,c.oid,'REFERENCES') AS lr,pg_catalog.has_table_privilege($1,c.oid,'TRIGGER') AS lg,
 pg_catalog.has_table_privilege($2,c.oid,'DELETE') AS rd,pg_catalog.has_table_privilege($2,c.oid,'TRUNCATE') AS rt,pg_catalog.has_table_privilege($2,c.oid,'TRIGGER') AS rg,
 pg_catalog.has_schema_privilege($1,'private_beta','CREATE') AS locker_schema_create
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='incident_party_roles'`,[LOCKER,RUNTIME]);
 const f=flags.rows[0];currentIssue(flags.rows.length===1&&f.owner===OWNER&&f.relrowsecurity===p.current.rlsBefore.enabled&&f.relforcerowsecurity===p.current.rlsBefore.forced&&!f.li&&!f.ld&&!f.lt&&!f.lr&&!f.lg&&!f.rd&&!f.rt&&!f.rg&&!f.locker_schema_create,'CURRENT_INCIDENT_BOUNDARY_FAILED');
 const privateCount=await client.query("SELECT count(*)::integer AS total,count(*) FILTER(WHERE p.prosecdef)::integer AS definers FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private_beta'");
 currentIssue(privateCount.rows[0].total===9&&privateCount.rows[0].definers===8,'CURRENT_INCIDENT_BOUNDARY_FAILED');
 console.log('NewHelperBodyOwnerAclSearchPathAndReturnContract=PASS');console.log('LockerSelectedReadAndCodeUpdateOnly=PASS');console.log('RuntimePartyRoleTablePrivilegesAbsent=PASS');console.log('OriginalPartyRoleRlsFlagsPreserved=PASS');
}
async function validateCurrentIncidentLookup(p){
 stage='CURRENT_INCIDENT_LOOKUP_HELPERS';await currentRoleLookupRlsSetup(p);await installAccidentHelpers(p);
 stage='CURRENT_TWO_SYNTHETIC_ROLE_ROWS';await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');
 await client.query('INSERT INTO public.incident_party_roles(code,label,active) VALUES($1,$2,true),($3,$4,false)',[ACTIVE_ROLE,'Synthetic rollback active role',INACTIVE_ROLE,'Synthetic rollback inactive role']);
 await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_runtime');
 await verifyRoles();await verifyControlPrivileges(true);await currentIncidentAuthority(p);
 const lookup='SELECT code FROM private_beta.lock_incident_party_role($1::text)';let cases=0;
 async function queryCase(label,value,expected){stage='CURRENT_ROLE_'+label;const q=await client.query(lookup,[value]);currentIssue(sameData(q.rows,expected),'CURRENT_INCIDENT_RESULT_FAILED');cases++;console.log('RealCurrentRoleHelperCase='+label+' PASS');}
 async function mutate(label,sql,values,work){stage='CURRENT_MUTATION_'+label+'_SAVEPOINT';await client.query('SAVEPOINT current_incident_mutation');try{await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');stage='CURRENT_MUTATION_'+label+'_UPDATE';await client.query(sql,values);await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_runtime');await work();}finally{await client.query('ROLLBACK TO SAVEPOINT current_incident_mutation');await client.query('RELEASE SAVEPOINT current_incident_mutation');}}
 await expectDenied('CURRENT_ROLE_DISABLED_CONTEXT',lookup,[ACTIVE_ROLE]);
 await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');await client.query('UPDATE private_beta.deployment_context SET enabled=true');await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_runtime');
 await queryCase('ACTIVE_CODE_EXACT',ACTIVE_ROLE,[{code:ACTIVE_ROLE}]);await queryCase('INACTIVE_CODE_EMPTY',INACTIVE_ROLE,[]);await queryCase('UNKNOWN_CODE_EMPTY','BETA_PARTY_ROLE_UNKNOWN',[]);await queryCase('LOWERCASE_NOT_NORMALIZED',ACTIVE_ROLE.toLowerCase(),[]);await queryCase('WHITESPACE_NOT_NORMALIZED',' '+ACTIVE_ROLE+' ',[]);
 await expectDenied('CURRENT_ROLE_NULL_INPUT',lookup,[null]);await expectDenied('CURRENT_ROLE_EMPTY_INPUT',lookup,['']);await expectDenied('CURRENT_ROLE_OVERLONG_INPUT',lookup,['X'.repeat(101)]);
 await mutate('ENABLE_INACTIVE','UPDATE public.incident_party_roles SET active=true WHERE code=$1',[INACTIVE_ROLE],()=>queryCase('ENABLED_INACTIVE_CODE',INACTIVE_ROLE,[{code:INACTIVE_ROLE}]));
 await queryCase('INACTIVE_RESTORED',INACTIVE_ROLE,[]);
 await mutate('DISABLE_ACTIVE','UPDATE public.incident_party_roles SET active=false WHERE code=$1',[ACTIVE_ROLE],()=>queryCase('DISABLED_ACTIVE_CODE_EMPTY',ACTIVE_ROLE,[]));
 await queryCase('ACTIVE_RESTORED',ACTIVE_ROLE,[{code:ACTIVE_ROLE}]);
 await mutate('DISABLE_CONTEXT','UPDATE private_beta.deployment_context SET enabled=false',[],()=>expectDenied('CURRENT_ROLE_CONTEXT_DISABLED_AFTER_ENABLE',lookup,[ACTIVE_ROLE]));
 const constraints=await currentControlConstraintCatalog();
 await expectControlConstraintRefusal('SYNTHETIC_FALSE','synthetic_data_only','UPDATE private_beta.deployment_context SET synthetic_data_only=false',constraints);
 await queryCase('ACTIVE_AFTER_SYNTHETIC_CONSTRAINT_REFUSAL',ACTIVE_ROLE,[{code:ACTIVE_ROLE}]);
 await expectControlConstraintRefusal('PHOTOS_TRUE','photos_enabled','UPDATE private_beta.deployment_context SET photos_enabled=true',constraints);
 await queryCase('ACTIVE_AFTER_PHOTO_CONSTRAINT_REFUSAL',ACTIVE_ROLE,[{code:ACTIVE_ROLE}]);
 await mutate('WRONG_BINDING','UPDATE private_beta.deployment_context SET deployment_id=$1::uuid',[randomUUID()],()=>expectDenied('CURRENT_ROLE_WRONG_BINDING',lookup,[ACTIVE_ROLE]));
 await client.query('SAVEPOINT current_incident_execute');try{await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_lookup_locker');await client.query('REVOKE EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) FROM police_beta_runtime');await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_runtime');await expectDenied('CURRENT_ROLE_WITHOUT_EXECUTE',lookup,[ACTIVE_ROLE]);}finally{await client.query('ROLLBACK TO SAVEPOINT current_incident_execute');await client.query('RELEASE SAVEPOINT current_incident_execute');}
 await queryCase('EXECUTE_PRIVILEGE_RESTORED',ACTIVE_ROLE,[{code:ACTIVE_ROLE}]);
 const runtimeDenials=[['DIRECT_ROLE_READ','SELECT code FROM public.incident_party_roles'],['ORIGINAL_ROLE_ROW_LOCK','SELECT code FROM public.incident_party_roles WHERE code=$1 AND active=true FOR SHARE',[ACTIVE_ROLE]],['ROLE_CODE_UPDATE','UPDATE public.incident_party_roles SET code=code WHERE code=$1',[ACTIVE_ROLE]],['ROLE_ACTIVE_UPDATE','UPDATE public.incident_party_roles SET active=false WHERE code=$1',[ACTIVE_ROLE]],['ROLE_LABEL_UPDATE',"UPDATE public.incident_party_roles SET label='Synthetic denied label' WHERE code=$1",[ACTIVE_ROLE]],['ROLE_INSERT','INSERT INTO public.incident_party_roles(code,label) VALUES($1,$2)',[ACTIVE_ROLE,'Synthetic duplicate probe']],['ROLE_DELETE','DELETE FROM public.incident_party_roles WHERE code=$1',[ACTIVE_ROLE]],['ROLE_TRUNCATE','TRUNCATE public.incident_party_roles'],['HELPER_REPLACE',p.current.helper.sql.replace(/^CREATE FUNCTION/,'CREATE OR REPLACE FUNCTION')],['HELPER_DROP','DROP FUNCTION private_beta.lock_incident_party_role(text)'],['HELPER_TABLE_ALTER','ALTER TABLE public.incident_party_roles ADD COLUMN denied_probe integer']];
 for(const [label,sql,values]of runtimeDenials)await expectDenied('CURRENT_RUNTIME_'+label,sql,values);
 await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_lookup_locker');
 for(const [label,sql,values]of [['LABEL_READ','SELECT label FROM public.incident_party_roles'],['ACTIVE_UPDATE','UPDATE public.incident_party_roles SET active=false WHERE code=$1',[ACTIVE_ROLE]],['LABEL_UPDATE',"UPDATE public.incident_party_roles SET label='Synthetic denied label' WHERE code=$1",[ACTIVE_ROLE]],['INSERT','INSERT INTO public.incident_party_roles(code,label) VALUES($1,$2)',[ACTIVE_ROLE,'Synthetic duplicate probe']],['DELETE','DELETE FROM public.incident_party_roles WHERE code=$1',[ACTIVE_ROLE]],['TRUNCATE','TRUNCATE public.incident_party_roles'],['PRIVATE_SCHEMA_CREATE','CREATE TABLE private_beta.current_incident_probe(id integer)']])await expectDenied('CURRENT_LOCKER_'+label,sql,values);
 await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_owner');await expectDenied('CURRENT_TABLE_OWNER_WITHOUT_HELPER_EXECUTE',lookup,[ACTIVE_ROLE]);
 stage='CURRENT_SYNTHETIC_FIXTURE_COUNTS';let total=0;
 for(const name of p.tables.keys()){const rows=await client.query('SELECT count(*)::text AS total FROM public.'+name);const n=Number(rows.rows[0]?.total);currentIssue(Number.isSafeInteger(n)&&n===(name==='incident_party_roles'?2:0),'CURRENT_FIXTURE_SCOPE_FAILED');total+=n;}
 currentIssue(total===2,'CURRENT_FIXTURE_SCOPE_FAILED');
 const rows=await client.query('SELECT code,label,active FROM public.incident_party_roles ORDER BY code');
 currentIssue(sameData(rows.rows,[{code:ACTIVE_ROLE,label:'Synthetic rollback active role',active:true},{code:INACTIVE_ROLE,label:'Synthetic rollback inactive role',active:false}]),'CURRENT_FIXTURE_SCOPE_FAILED');
 await client.query('UPDATE private_beta.deployment_context SET enabled=false');await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE police_beta_runtime');
 await expectDenied('CURRENT_ROLE_FINAL_DISABLED_CONTEXT',lookup,[ACTIVE_ROLE]);await currentIncidentAuthority(p);await verifyRoles();await verifyControlPrivileges(true);
 console.log('ActualIncidentRoleHelperResultCasesPassed='+cases);console.log('ExpectedPermissionAndScopeDenialsIncludingBaseChecks='+denialCount);console.log('ExpectedProtectedControlCheckViolations='+controlConstraintDenials);
 console.log('ImpossibleSyntheticFalseAndPhotoTrueStatesBlockedByTableChecks=true');console.log('HelperExecutionInThoseImpossibleStates=NOT_ATTEMPTED_CONSTRAINTS_NOT_RELAXED');
 console.log('ExactlyTwoSyntheticPartyRoleLookupRows=PASS');console.log('AllOther66ApplicationTablesVerifiedEmpty=PASS');
 console.log('TemporaryCoreEnablementResetToFalse=PASS');console.log('AccountsIncidentsAssignmentsPhotosCountriesOrRegionsCreated=false');
 console.log('ExtraShiftAndIncidentBusinessTriggerPathsExecuted=false');
}


// New bounded rehearsal extension. Earlier reviews are read as DATA only.
const REFERENCE_FOLDER='beta-reference-lock-lookup-2026-12-05T21-14-47-163Z-53d9162e-504a-4d37-820f-b26d1381b5c0';
const REFERENCE_SHA='332af047cf94deab5b9ac4a8021965e55e37892a5a3534b5e87ef2cfd0ea29c2';
const REF_ISSUES=Object.freeze({
 REFERENCE_REVIEW_MISMATCH:'The 44-module checkpoint, completion summary, source hashes or inherited review differs. Do not repair hashes.',
 REFERENCE_SQL_MISMATCH:'The new helper definitions or exact six column/EXECUTE grant proposals differ from independent reconstruction.',
 REFERENCE_FIXTURE_DDL_REVIEW:'A fixed synthetic fixture needs a missing column, unsupported type or additional required value. Stop for source review before connecting.',
 REFERENCE_BOUNDARY_MISMATCH:'A helper body, owner, ACL, native return type, RLS flag, column grant or role boundary differs from the reviewed scope.',
 REFERENCE_RESULT_MISMATCH:'Actual helper output differs from the owner reference query or expected active/inactive/null behavior.',
 REFERENCE_FIXTURE_SCOPE:'Public rows differ from exactly two synthetic lookup rows in each of the four approved tables and 63 empty tables.',
 REFERENCE_INPUT_CHANGED:'A protected input or current source-file inventory changed during the rehearsal.',
 REFERENCE_SELF_TEST_FAILED:'A local rehearsal contract self-test failed; do not connect or bypass the check.'
});
const REFERENCE_SPECS=Object.freeze([
 {fn:'lock_backup_severity',arg:'p_code text',signature:'text',table:'backup_severity_lookup',selectColumns:['code','active'],lockColumn:'code',returns:['code public.backup_severity_lookup.code%TYPE'],select:'cfg.code',where:'cfg.code=p_code',output:[['code','code']],active:'BETA_S_ON',inactive:'BETA_S_OFF',unknown:'BETA_S_UNKNOWN',reference:'SELECT code FROM public.backup_severity_lookup WHERE code = $1 AND active = TRUE FOR SHARE',helperQuery:'SELECT code FROM private_beta.lock_backup_severity($1::text)',seeds:[{code:'BETA_S_ON',label:'Synthetic rollback active severity',active:true,sort_order:0},{code:'BETA_S_OFF',label:'Synthetic rollback inactive severity',active:false,sort_order:1}]},
 {fn:'lock_violation_settings',arg:'p_code text',signature:'text',table:'violation_codes',selectColumns:['code','active','default_fine_amount','currency'],lockColumn:'code',returns:['code public.violation_codes.code%TYPE','fine_amount text','currency public.violation_codes.currency%TYPE'],select:'cfg.code,cfg.default_fine_amount::text,cfg.currency',where:'cfg.code=p_code',output:[['code','code'],['fine_amount',null],['currency','currency']],active:'BETA_V_ON',inactive:'BETA_V_OFF',unknown:'BETA_V_UNKNOWN',reference:'SELECT code,default_fine_amount::text AS fine_amount,currency FROM public.violation_codes WHERE code = $1 AND active = TRUE FOR SHARE',helperQuery:'SELECT code,fine_amount,currency FROM private_beta.lock_violation_settings($1::text)',seeds:[{code:'BETA_V_ON',label:'Synthetic rollback active violation',description:'Synthetic rollback-only fixture',default_fine_amount:'200.25',currency:'GMD',points:0,sort_order:0,active:true},{code:'BETA_V_OFF',label:'Synthetic rollback inactive violation',description:'Synthetic rollback-only fixture',default_fine_amount:'0.00',currency:'GMD',points:0,sort_order:1,active:false}]},
 {fn:'lock_dispatch_unit',arg:'p_id uuid',signature:'uuid',table:'dispatch_units',selectColumns:['id','unit_name','active'],lockColumn:'id',returns:['id public.dispatch_units.id%TYPE','unit_name public.dispatch_units.unit_name%TYPE'],select:'cfg.id,cfg.unit_name',where:'cfg.id=p_id',output:[['id','id'],['unit_name','unit_name']],active:'aaaaaaaa-0000-4000-8000-000000009001',inactive:'aaaaaaaa-0000-4000-8000-000000009002',unknown:'aaaaaaaa-0000-4000-8000-000000009003',reference:'SELECT id,unit_name FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE',helperQuery:'SELECT id,unit_name FROM private_beta.lock_dispatch_unit($1::uuid)',seeds:[{id:'aaaaaaaa-0000-4000-8000-000000009001',unit_code:'BETA_U_ON',unit_name:'Synthetic rollback active unit',is_demo:true,active:true},{id:'aaaaaaaa-0000-4000-8000-000000009002',unit_code:'BETA_U_OFF',unit_name:'Synthetic rollback inactive unit',is_demo:true,active:false}]}
]);
const protectedReferenceInputs=new Map();let referenceInputsSealed=false,referenceRehearsalPassed=false,referenceResultCases=0;
function refCheck(ok,issue='REFERENCE_REVIEW_MISMATCH'){check(ok,issue);}
// All inherited readers call this wrapper after the complete program is loaded.
function candidateFile(filename,max){
 const bytes=readCandidateFileUntracked(filename,max),id=path.resolve(filename).replace(/\\/g,'/').toLowerCase(),prior=protectedReferenceInputs.get(id),digest=hash(bytes);
 if(prior)refCheck(prior.bytes===bytes.length&&prior.sha256===digest,'REFERENCE_INPUT_CHANGED');else{refCheck(!referenceInputsSealed,'REFERENCE_INPUT_CHANGED');protectedReferenceInputs.set(id,{filename,max,bytes:bytes.length,sha256:digest});}
 return bytes;
}
function expectedReferenceHelper(spec,id){
 const body='\nBEGIN\n'+
  " IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'\n"+
  '    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(\n'+
  "      d.singleton IS TRUE AND d.deployment_id='"+id+"'::uuid\n"+
  "      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1\n"+
  '      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE\n'+
  '      AND d.photos_enabled IS FALSE\n'+
  '    ),false) FROM private_beta.deployment_context d),false) THEN\n'+
  "   RAISE EXCEPTION 'Reviewed reference lookup scope unavailable.' USING ERRCODE='42501';\n"+
  ' END IF;\n RETURN QUERY SELECT '+spec.select+' FROM public.'+spec.table+' cfg\n'+
  '   WHERE '+spec.where+' AND cfg.active IS TRUE FOR SHARE OF cfg;\nEND\n';
 const name='private_beta.'+spec.fn+'('+spec.signature+')',tag='$'+spec.fn+'$';
 return {name,body,sql:'CREATE FUNCTION private_beta.'+spec.fn+'('+spec.arg+')\nRETURNS TABLE('+spec.returns.join(',')+')\nLANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\nSET search_path=pg_catalog,pg_temp\nAS '+tag+body+tag+';',ownerGrant:'GRANT SELECT('+spec.selectColumns.join(',')+'),UPDATE('+spec.lockColumn+') ON TABLE public.'+spec.table+' TO police_beta_lookup_locker;',revoke:'REVOKE ALL ON FUNCTION '+name+' FROM PUBLIC;',executeGrant:'GRANT EXECUTE ON FUNCTION '+name+' TO police_beta_runtime;',policies:{table:'public.'+spec.table,selectLocker:'CREATE POLICY beta_'+spec.fn+'_read ON public.'+spec.table+' FOR SELECT TO police_beta_lookup_locker USING(true);',lockLocker:'CREATE POLICY beta_'+spec.fn+'_lock ON public.'+spec.table+' FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true);',meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'}};
}
function fixturePlan(spec,tableDdl){
 refCheck(typeof tableDdl==='string','REFERENCE_FIXTURE_DDL_REVIEW');const columns=new Map();
 for(const row of tableDdl.matchAll(/^    ([a-z_][a-z0-9_]*)\s+([^\r\n]+?)(?:,)?\r?$/gm)){
  const name=row[1],definition=row[2];if(['CONSTRAINT','CHECK','PRIMARY','UNIQUE','FOREIGN'].includes(name.toUpperCase()))continue;refCheck(!columns.has(name),'REFERENCE_FIXTURE_DDL_REVIEW');columns.set(name,definition);
 }
 refCheck(columns.size>=spec.selectColumns.length,'REFERENCE_FIXTURE_DDL_REVIEW');
 const mandatory=spec.signature==='uuid'?['id','unit_code','unit_name','is_demo','active']:spec.table==='violation_codes'?['code','label','default_fine_amount','currency','active']:['code','label','active'];
 refCheck(mandatory.every(c=>columns.has(c)&&Object.prototype.hasOwnProperty.call(spec.seeds[0],c)),'REFERENCE_FIXTURE_DDL_REVIEW');
 const seeded=Object.keys(spec.seeds[0]).filter(c=>columns.has(c));
 refCheck(seeded.length>=mandatory.length&&seeded.every(c=>/^[a-z_]+$/.test(c)&&Object.prototype.hasOwnProperty.call(spec.seeds[1],c)),'REFERENCE_FIXTURE_DDL_REVIEW');
 for(const [name,definition] of columns){
  refCheck(seeded.includes(name)||!/\bNOT NULL\b/.test(definition)||/\bDEFAULT\b|\bGENERATED\b/.test(definition),'REFERENCE_FIXTURE_DDL_REVIEW');
  if(seeded.includes(name)){refCheck(!/\bGENERATED\b/.test(definition),'REFERENCE_FIXTURE_DDL_REVIEW');const limit=/^character varying\((\d+)\)/.exec(definition);if(limit)for(const seed of spec.seeds)refCheck(typeof seed[name]!=='string'||Array.from(seed[name]).length<=Number(limit[1]),'REFERENCE_FIXTURE_DDL_REVIEW');}
 }
 refCheck(/^boolean\b/.test(columns.get('active')),'REFERENCE_FIXTURE_DDL_REVIEW');
 if(spec.signature==='uuid')refCheck(/^uuid\b/.test(columns.get('id'))&&/^boolean\b/.test(columns.get('is_demo')),'REFERENCE_FIXTURE_DDL_REVIEW');else refCheck(/^(?:text|character varying)\b/.test(columns.get('code')),'REFERENCE_FIXTURE_DDL_REVIEW');
 if(spec.table==='violation_codes')refCheck(/^(?:numeric|decimal)\b/.test(columns.get('default_fine_amount'))&&/^(?:text|character(?: varying)?)\b/.test(columns.get('currency')),'REFERENCE_FIXTURE_DDL_REVIEW');
 const values=spec.seeds.flatMap(seed=>seeded.map(c=>seed[c])),row=(offset)=>'('+seeded.map((c,i)=>'$'+(offset+i+1)).join(',')+')';
 return {columns:seeded,insert:'INSERT INTO public.'+spec.table+'('+seeded.join(',')+') VALUES'+row(0)+','+row(seeded.length),values,oneRowInsert:'INSERT INTO public.'+spec.table+'('+seeded.join(',')+') VALUES'+row(0),oneRowValues:seeded.map(c=>spec.seeds[0][c]),expected:spec.seeds.map(seed=>Object.fromEntries(seeded.map(c=>[c,seed[c]])))};
}
function reviewReferenceCandidate(){
 const prepared=reviewCurrentCandidate(),reviews=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews'),folder=path.join(reviews,REFERENCE_FOLDER),record=currentMetadata(path.join(folder,'reference-lock-integration.review.json')),b=record.data,report=currentMetadata(path.join(folder,'review-summary.json')).data,prior=prepared.current.base;
 stage='PINNED_FORTY_FOUR_MODULE_CHECKPOINT';
 refCheck(hash(record.bytes)===REFERENCE_SHA&&b.kind==='BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&report.kind==='BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_COMPLETE'&&report.schemaVersion===1&&report.installReady===false&&report.file==='reference-lock-integration.review.json'&&report.bytes===record.bytes.length&&report.sha256===REFERENCE_SHA);
 refCheck(report.priorIncidentRoleReviewSha256===CURRENT_SHA&&b.priorIncidentRoleReviewSha256===CURRENT_SHA&&b.priorIncidentRoleReviewFolder===CURRENT_FOLDER&&report.permissionEvidenceReviewSha256==='fab5d361b01fe7b2d50b4e238271c0826c0e1da52130a310f9d76880b60abfa3'&&b.permissionEvidenceReviewSha256===report.permissionEvidenceReviewSha256);
 refCheck(report.previewHelperRevision===2&&report.lookupPrivacyAstSelfTests===16&&report.totalDraftModules===44&&report.reusedModuleCount===38&&report.modifiedPriorModuleCount===2&&report.newlyOverlaidExistingModules===3&&report.newSourceModules===1&&report.sourceFilesVerified===108&&report.noEmitTypeChecksPassed===true&&report.selectedMockCases===100&&report.referenceQuerySitesChanged===5&&report.newServiceScopePrefixes===2&&report.lookupLogCallsSanitized===2&&report.lookupErrorMessageFallbacksSanitized===2&&report.newPrivateFunctions===3&&report.totalPrivateFunctions===9&&report.newGrantStatementsDrafted===6&&report.runtimeLookupUpdateGranted===false&&report.sqlExecuted===false&&report.databaseConnected===false&&report.originalSourcesModified===false);
 refCheck(b.testing.previewHelperRevision===2&&b.testing.lookupPrivacyAstSelfTests===16&&b.testing.fixedCatchShape==='TWO_FIXED_OPERATIONS_NO_RAW_DATA'&&b.testing.overlayTypeCheck==='PASS'&&b.testing.baselineTypeCheck==='PASS'&&b.testing.sourceModules===44&&b.testing.selectedMockCases===100&&b.testing.sqlSyntaxTypesActualLocksRlsPrivilegesAndRuntime==='NOT_EXECUTED');
 refCheck(b.sourceSnapshotSha256===SOURCE_SHA&&b.proposedDeploymentId===prepared.deploymentId&&sameData(b.sourceFileManifest,prior.sourceFileManifest)&&b.backendPackageSha256===prior.backendPackageSha256&&b.candidatePublicSchemaSql===prior.candidatePublicSchemaSql&&b.candidatePublicSchemaSqlSha256===prior.candidatePublicSchemaSqlSha256&&report.candidatePublicSchemaSqlSha256===prior.candidatePublicSchemaSqlSha256);
 for(const field of ['draftPrivateDeploymentGateSql','priorRosterHelper','priorRosterRoleSpecificSqlReviewData','accidentHelpers','incidentRoleProposedGrantStatements'])refCheck(sameData(b[field],prior[field]),'REFERENCE_SQL_MISMATCH');
 const modules=new Map(),amended=new Set(['Backend/src/routes/dispatchOperationsRoutes.ts','Backend/src/services/backupDispatchService.ts']),added=['Backend/src/services/backupService.ts','Backend/src/services/trafficStopService.ts','Backend/src/controllers/lookupController.ts','Backend/src/services/betaReferenceLocks.ts'];
 refCheck(Array.isArray(b.sourceModules)&&b.sourceModules.length===44);
 for(const m of b.sourceModules){refCheck(m&&typeof m.file==='string'&&/^Backend\/src\/[A-Za-z0-9_./-]+\.ts$/.test(m.file)&&!m.file.split('/').some(s=>s==='.'||s==='..'||!s)&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file));modules.set(m.file,m);}
 for(const m of prior.sourceModules){refCheck(modules.has(m.file));if(!amended.has(m.file))refCheck(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256);}
 refCheck(added.every(n=>modules.has(n)&&!prepared.current.drafts.has(n))&&Array.from(modules.keys()).every(n=>prepared.current.drafts.has(n)||added.includes(n))&&!fs.existsSync(path.join(prepared.current.root,'Backend','src','services','betaReferenceLocks.ts')));
 refCheck(Array.isArray(b.referenceLookupHelpers)&&b.referenceLookupHelpers.length===3&&Array.isArray(b.additionalLookupHelpers)&&b.additionalLookupHelpers.length===4&&sameData(b.additionalLookupHelpers[0],prior.additionalLookupHelpers[0])&&sameData(b.additionalLookupHelpers.slice(1),b.referenceLookupHelpers));
 stage='THREE_EXACT_PRIVATE_REFERENCE_HELPERS';const expected=REFERENCE_SPECS.map(spec=>expectedReferenceHelper(spec,prepared.deploymentId));
 for(let i=0;i<REFERENCE_SPECS.length;i++){
  const spec=REFERENCE_SPECS[i],e=expected[i],h=b.referenceLookupHelpers[i];
  refCheck(h.name===e.name&&h.owner===LOCKER&&h.security==='DEFINER'&&sameData(h.searchPath,['pg_catalog','pg_temp'])&&sameData(h.returns,spec.returns)&&h.sql===e.sql&&h.bodySha256===hash(e.body)&&h.lookupTable==='public.'+spec.table&&sameData(h.lockerSelectColumns,spec.selectColumns)&&sameData(h.lockerUpdateColumns,[spec.lockColumn])&&h.runtimeTableUpdate===false&&h.dynamicSql===false&&h.lockClause==='FOR SHARE OF cfg'&&h.sqlExecuted===false&&h.privilegesApplied===false&&candidateStatements(h.sql).length===1&&candidateBody(h.sql)===e.body,'REFERENCE_SQL_MISMATCH');
 }
 const sql=b.roleSpecificSqlReviewData,old=prior.roleSpecificSqlReviewData,grants=expected.flatMap(e=>[e.ownerGrant,e.executeGrant]);
 refCheck(sameData(sql.adminSetup,old.adminSetup)&&sameData(sql.ownerSetup,old.ownerSetup.concat(expected.map(e=>e.ownerGrant)))&&sameData(sql.lockerDefinition,old.lockerDefinition.concat(expected.flatMap(e=>[e.sql,e.revoke,e.executeGrant])))&&sameData(sql.ownerFinalize,old.ownerFinalize)&&sameData(sql.conditionalPoliciesWhenTableRlsEnabled,old.conditionalPoliciesWhenTableRlsEnabled.concat(expected.map(e=>e.policies)))&&sameData(b.referenceLookupProposedGrantStatements,grants),'REFERENCE_SQL_MISMATCH');
 refCheck(Array.isArray(sql.prerequisites)&&sql.prerequisites.length===old.prerequisites.length+4&&sameData(sql.prerequisites.slice(0,old.prerequisites.length),old.prerequisites),'REFERENCE_SQL_MISMATCH');
 stage='BOUNDED_REFERENCE_FIXTURE_DDL';const plans=REFERENCE_SPECS.map(s=>fixturePlan(s,prepared.tables.get(s.table)));
 // The verified installer consumes the now-verified delta collection, not source modules.
 prepared.accident.sql=sql;prepared.reference={base:b,report,expected,plans,rlsBefore:new Map(),columns:new Map(),modules};referenceInputsSealed=true;
 console.log('PinnedFortyFourModuleReviewAndCompletionSummary=PASS');console.log('All44DraftModuleHashesMatched=PASS');console.log('Other38PriorModulesAndPublicSqlAndSixPrivateDefinitions=UNCHANGED');console.log('ThreeNewHelpersAndSixGrantDeltasIndependentlyReconstructed=PASS');console.log('NativeOutputColumnTypes=PINNED_COLUMN_PERCENT_TYPE_REFERENCES');console.log('FixedSyntheticFixtureColumnAndRequiredDefaultChecks=PASS');console.log('ApprovedPublicFixtureLimit=EIGHT_ROWS_FOUR_LOOKUP_TABLES_ONLY');console.log('ProtectedInputsSealedForRecheck='+protectedReferenceInputs.size);return prepared;
}
function recheckReferenceInputs(prepared){
 for(const input of protectedReferenceInputs.values()){const bytes=readCandidateFileUntracked(input.filename,input.max);refCheck(bytes.length===input.bytes&&hash(bytes)===input.sha256,'REFERENCE_INPUT_CHANGED');}
 const src=path.join(prepared.current.root,'Backend','src'),found=[];function walk(dir){refCheck(!fs.lstatSync(dir).isSymbolicLink(),'REFERENCE_INPUT_CHANGED');for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);refCheck(!entry.isSymbolicLink(),'REFERENCE_INPUT_CHANGED');if(entry.isDirectory()){if(!['tests','__tests__'].includes(entry.name.toLowerCase()))walk(f);}else if(entry.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(entry.name);if(!test&&/\.[cm]?jsx?$/i.test(entry.name))refCheck(false,'REFERENCE_INPUT_CHANGED');if(!test&&/\.tsx?$/i.test(entry.name)&&!/\.d\.ts$/i.test(entry.name))found.push(path.relative(src,f).replace(/\\/g,'/'));}}}
 walk(src);refCheck(found.length===108&&sameData(found.sort(),prepared.current.sourceHashes.map(s=>s.file).sort()),'REFERENCE_INPUT_CHANGED');
 recheckCurrentInputs(prepared);console.log('AllPinnedReviewInputsAnd108SourceInventoryRecheckedUnchanged=PASS');
}
function referenceLocalSelfTests(){
 let count=0;const test=(ok)=>{refCheck(ok,'REFERENCE_SELF_TEST_FAILED');count++;};
 test(REFERENCE_SPECS.length===3&&new Set(REFERENCE_SPECS.map(s=>s.table)).size===3);
 test(new Set([OWNER,RUNTIME,LOCKER]).size===3&&LOCKER===ROSTER_LOCKER);
 for(const spec of REFERENCE_SPECS){
  const e=expectedReferenceHelper(spec,'00000000-0000-4000-8000-000000000001');test(candidateStatements(e.sql).length===1&&candidateBody(e.sql)===e.body);test(!/\b(?:INSERT|UPDATE|DELETE|TRUNCATE|EXECUTE)\b/i.test(e.body));test(e.body.includes('FOR SHARE OF cfg;')&&!e.body.includes('p_code IS NULL'));test(e.ownerGrant.endsWith('TO police_beta_lookup_locker;')&&!e.ownerGrant.includes('police_beta_runtime'));test(e.executeGrant==='GRANT EXECUTE ON FUNCTION '+e.name+' TO police_beta_runtime;');test(spec.seeds.length===2&&spec.seeds[0].active===true&&spec.seeds[1].active===false&&spec.active!==spec.inactive);test(spec.selectColumns.includes(spec.lockColumn)&&spec.output.every(o=>o[1]===null||spec.selectColumns.includes(o[1])));
 }
 test(REFERENCE_SPECS.flatMap(s=>s.seeds).length+2===8);
 test(currentIncidentAuthority.toString().includes('privateCount.rows[0].total===9&&privateCount.rows[0].definers===8'));
 test(performRehearsal.toString().includes('synthetic_data_only boolean NOT NULL CHECK(synthetic_data_only IS TRUE)'));
 test(performRehearsal.toString().includes('photos_enabled boolean NOT NULL DEFAULT false CHECK(photos_enabled IS FALSE)'));
 const fake='CREATE TABLE public.backup_severity_lookup (\n    code text NOT NULL,\n    label text NOT NULL,\n    active boolean NOT NULL,\n    sort_order integer DEFAULT 0 NOT NULL\n);';const fixture=fixturePlan(REFERENCE_SPECS[0],fake);test(fixture.values.length===8&&fixture.columns.length===4&&fixture.insert.includes('VALUES($1,$2,$3,$4),($5,$6,$7,$8)'));
 let refused=false;try{fixturePlan(REFERENCE_SPECS[0],fake.replace('    sort_order integer DEFAULT 0 NOT NULL','    unreviewed_column text NOT NULL'));}catch(e){refused=e.safeIssue==='REFERENCE_FIXTURE_DDL_REVIEW';}test(refused);
 console.log('ReferenceRehearsalContractSelfTests='+count+' PASS');
}
async function referenceSetRole(role){refCheck([OWNER,RUNTIME,LOCKER].includes(role),'REFERENCE_BOUNDARY_MISMATCH');await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE '+role);}
async function referenceRlsSetup(p){
 stage='REFERENCE_RLS_FLAG_CATALOG';await referenceSetRole(OWNER);
 const q=await client.query(`SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=ANY($1::text[]) ORDER BY c.relname`,[REFERENCE_SPECS.map(s=>s.table)]);
 refCheck(q.rows.length===3,'REFERENCE_BOUNDARY_MISMATCH');let policies=0;
 for(let i=0;i<REFERENCE_SPECS.length;i++){const spec=REFERENCE_SPECS[i],row=q.rows.find(r=>r.relname===spec.table);refCheck(row&&row.owner===OWNER&&!row.relforcerowsecurity,'REFERENCE_BOUNDARY_MISMATCH');p.reference.rlsBefore.set(spec.table,{enabled:row.relrowsecurity,forced:row.relforcerowsecurity});if(row.relrowsecurity){await client.query(p.reference.expected[i].policies.selectLocker);await client.query(p.reference.expected[i].policies.lockLocker);policies+=2;}}
 console.log('NewReferenceTableRlsEnabledAndForcedFlags=UNCHANGED');console.log('ConditionalNewLockerOnlyPoliciesNeeded='+policies);
}
async function referenceAuthority(p){
 stage='REFERENCE_AUTHORITY_CATALOG';
 for(let i=0;i<REFERENCE_SPECS.length;i++){
  const spec=REFERENCE_SPECS[i],e=p.reference.expected[i],h=p.reference.base.referenceLookupHelpers[i];
  const columns=await client.query(`SELECT a.attname,a.atttypid::text AS type_oid,
   pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT') AS locker_select,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'UPDATE') AS locker_update,
   pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT WITH GRANT OPTION') AS locker_select_grantable,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'UPDATE WITH GRANT OPTION') AS locker_update_grantable,
   pg_catalog.has_column_privilege($2,c.oid,a.attnum,'SELECT') AS runtime_select,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'INSERT') AS runtime_insert,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'UPDATE') AS runtime_update,pg_catalog.has_column_privilege($2,c.oid,a.attnum,'REFERENCES') AS runtime_references
   FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_class c ON c.oid=a.attrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=$3 AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`,[LOCKER,RUNTIME,spec.table]);
  refCheck(columns.rows.length>=spec.selectColumns.length,'REFERENCE_BOUNDARY_MISMATCH');const columnMap=new Map(columns.rows.map(r=>[r.attname,r]));
  for(const name of spec.selectColumns)refCheck(columnMap.has(name),'REFERENCE_BOUNDARY_MISMATCH');
  for(const c of columns.rows)refCheck(c.locker_select===spec.selectColumns.includes(c.attname)&&c.locker_update===(c.attname===spec.lockColumn)&&!c.locker_select_grantable&&!c.locker_update_grantable&&!c.runtime_select&&!c.runtime_insert&&!c.runtime_update&&!c.runtime_references,'REFERENCE_BOUNDARY_MISMATCH');
  const authority=await client.query(`SELECT p.prosrc,p.prosecdef,p.proconfig,p.provolatile,p.proparallel,p.proisstrict,p.proretset,p.pronargs,p.pronargdefaults,p.provariadic::text AS variadic,p.prokind,l.lanname,
   pg_catalog.pg_get_userbyid(p.proowner) AS owner,pg_catalog.to_json(p.proargnames) AS arg_names,pg_catalog.to_json(p.proargmodes) AS arg_modes,pg_catalog.to_json(p.proallargtypes) AS all_arg_types,
   'text'::regtype::oid::text AS text_type,'uuid'::regtype::oid::text AS uuid_type,
   pg_catalog.has_function_privilege($1,p.oid,'EXECUTE') AS runtime_execute,
   (SELECT count(*)::integer FROM pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE a.grantee=0 OR a.grantee NOT IN ((SELECT oid FROM pg_catalog.pg_roles WHERE rolname=$1),(SELECT oid FROM pg_catalog.pg_roles WHERE rolname=$2)) OR a.privilege_type<>'EXECUTE' OR a.is_grantable) AS unexpected_acl
   FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_language l ON l.oid=p.prolang WHERE p.oid=pg_catalog.to_regprocedure($3)`,[RUNTIME,LOCKER,e.name]);
  const r=authority.rows[0];refCheck(authority.rows.length===1&&r.prosecdef&&r.owner===LOCKER&&r.provolatile==='v'&&r.proparallel==='u'&&!r.proisstrict&&r.proretset&&r.pronargs===1&&r.pronargdefaults===0&&r.variadic==='0'&&r.prokind==='f'&&r.lanname==='plpgsql'&&r.runtime_execute&&r.unexpected_acl===0&&sameData(r.proconfig,['search_path=pg_catalog, pg_temp'])&&hash(r.prosrc)===h.bodySha256,'REFERENCE_BOUNDARY_MISMATCH');
  const expectedTypes=[spec.signature==='text'?r.text_type:r.uuid_type].concat(spec.output.map(o=>o[1]===null?r.text_type:columnMap.get(o[1]).type_oid));
  refCheck(sameData(r.arg_names,[spec.signature==='text'?'p_code':'p_id'].concat(spec.output.map(o=>o[0])))&&sameData(r.arg_modes,['i'].concat(spec.output.map(()=>'t')))&&Array.isArray(r.all_arg_types)&&sameData(r.all_arg_types.map(String),expectedTypes),'REFERENCE_BOUNDARY_MISMATCH');
  const flags=await client.query(`SELECT c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner,
   pg_catalog.has_table_privilege($1,c.oid,'INSERT,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS locker_extra,
   pg_catalog.has_table_privilege($2,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS runtime_table_access
   FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=$3`,[LOCKER,RUNTIME,spec.table]);
  const flag=flags.rows[0],before=p.reference.rlsBefore.get(spec.table);refCheck(flags.rows.length===1&&flag.owner===OWNER&&flag.relrowsecurity===before.enabled&&flag.relforcerowsecurity===before.forced&&!flag.locker_extra&&!flag.runtime_table_access,'REFERENCE_BOUNDARY_MISMATCH');p.reference.columns.set(spec.table,columnMap);
 }
 const locker=await client.query(`SELECT rolcanlogin,rolsuper,rolinherit,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls,rolconnlimit,
  pg_catalog.pg_has_role($2,$1,'MEMBER') AS runtime_member,pg_catalog.pg_has_role($2,$1,'SET') AS runtime_set_locker,
  pg_catalog.pg_has_role($1,$2,'MEMBER') AS locker_runtime_member,pg_catalog.pg_has_role($1,$3,'MEMBER') AS locker_owner_member,
  pg_catalog.has_schema_privilege($1,'private_beta','CREATE') AS locker_schema_create
  FROM pg_catalog.pg_roles WHERE rolname=$1`,[LOCKER,RUNTIME,OWNER]);
 const l=locker.rows[0];refCheck(locker.rows.length===1&&l.rolconnlimit===0&&Object.entries(l).filter(([k])=>k!=='rolconnlimit').every(([,v])=>v===false),'REFERENCE_BOUNDARY_MISMATCH');
 const count=await client.query("SELECT count(*)::integer AS total,count(*) FILTER(WHERE p.prosecdef)::integer AS definers FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private_beta'");refCheck(count.rows[0].total===9&&count.rows[0].definers===8,'REFERENCE_BOUNDARY_MISMATCH');
 console.log('ThreeNewFunctionBodiesOwnersAclsAndNativeReturnTypes=PASS');console.log('ThreeNewLockerColumnReadAndLockUpdateBoundaries=PASS');console.log('RuntimeDirectNewReferenceTableAndColumnPrivileges=ABSENT');console.log('RuntimeLockerMembershipAndSetPath=ABSENT_IN_CATALOG');console.log('NinePrivateDefinitionsEightDefiners=PASS');
}
async function referenceMutation(label,work,checkWork){
 stage='REFERENCE_MUTATION_'+label+'_SAVEPOINT';await client.query('SAVEPOINT bounded_reference_mutation');try{await referenceSetRole(OWNER);stage='REFERENCE_MUTATION_'+label+'_WORK';await work();await referenceSetRole(RUNTIME);await checkWork();}finally{await client.query('ROLLBACK TO SAVEPOINT bounded_reference_mutation');await client.query('RELEASE SAVEPOINT bounded_reference_mutation');}
}
async function referenceActualCase(label,spec,value,expected){
 stage='REFERENCE_RESULT_'+label;const q=await client.query(spec.helperQuery,[value]);refCheck(sameData(q.rows,expected),'REFERENCE_RESULT_MISMATCH');referenceResultCases++;console.log('RealReferenceHelperCase='+label+' PASS');return q.rows;
}
async function referenceOwnerExpected(spec,value){await referenceSetRole(OWNER);const q=await client.query(spec.reference,[value]);await referenceSetRole(RUNTIME);return q.rows;}
async function validateReferenceLookups(p){
 stage='REFERENCE_SEED_SIX_SYNTHETIC_ROWS';await referenceSetRole(OWNER);
 for(let i=0;i<REFERENCE_SPECS.length;i++){const plan=p.reference.plans[i];const result=await client.query(plan.insert,plan.values);refCheck(result.rowCount===2,'REFERENCE_FIXTURE_SCOPE');}
 await referenceSetRole(RUNTIME);await referenceAuthority(p);await verifyRoles();await verifyControlPrivileges(true);
 for(const spec of REFERENCE_SPECS){await expectDenied('REFERENCE_DISABLED_'+spec.fn,spec.helperQuery,[spec.active]);await expectDenied('REFERENCE_DISABLED_NULL_'+spec.fn,spec.helperQuery,[null]);}
 await referenceSetRole(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=true');await referenceSetRole(RUNTIME);
 for(let i=0;i<REFERENCE_SPECS.length;i++){
  const spec=REFERENCE_SPECS[i],e=p.reference.expected[i],plan=p.reference.plans[i],active=await referenceOwnerExpected(spec,spec.active);
  refCheck(active.length===1&&Object.keys(active[0]).sort().join(',')===spec.output.map(o=>o[0]).sort().join(','),'REFERENCE_RESULT_MISMATCH');
  const got=await referenceActualCase(spec.fn+'_ACTIVE_MATCHES_ORIGINAL',spec,spec.active,active);
  if(spec.table==='violation_codes')refCheck(typeof got[0].fine_amount==='string'&&Number.isFinite(Number(got[0].fine_amount))&&Number(got[0].fine_amount)>=0&&got[0].currency==='GMD','REFERENCE_RESULT_MISMATCH');
  await referenceActualCase(spec.fn+'_INACTIVE_EMPTY',spec,spec.inactive,[]);await referenceActualCase(spec.fn+'_UNKNOWN_EMPTY',spec,spec.unknown,[]);await referenceActualCase(spec.fn+'_NULL_EMPTY_WHEN_ENABLED',spec,null,[]);
  if(spec.signature==='text')for(const [label,value]of [['EMPTY',''],['LOWERCASE',spec.active.toLowerCase()],['WHITESPACE',' '+spec.active+' '],['OVERLONG','X'.repeat(101)]])await referenceActualCase(spec.fn+'_'+label+'_NOT_NORMALIZED',spec,value,[]);
  await referenceMutation(spec.fn+'_ACTIVATE_INACTIVE',()=>client.query('UPDATE public.'+spec.table+' SET active=true WHERE '+spec.lockColumn+'=$1',[spec.inactive]),async()=>{const expected=await referenceOwnerExpected(spec,spec.inactive);await referenceActualCase(spec.fn+'_INACTIVE_NOW_ENABLED',spec,spec.inactive,expected);});
  await referenceActualCase(spec.fn+'_INACTIVE_RESTORED',spec,spec.inactive,[]);
  await referenceMutation(spec.fn+'_DEACTIVATE_ACTIVE',()=>client.query('UPDATE public.'+spec.table+' SET active=false WHERE '+spec.lockColumn+'=$1',[spec.active]),()=>referenceActualCase(spec.fn+'_ACTIVE_NOW_DISABLED',spec,spec.active,[]));
  await referenceActualCase(spec.fn+'_ACTIVE_RESTORED',spec,spec.active,active);
  if(spec.table==='violation_codes'){
   await referenceMutation('FINE_TEXT_CHANGE',()=>client.query('UPDATE public.violation_codes SET default_fine_amount=$1 WHERE code=$2',['123.40',spec.active]),async()=>{const expected=await referenceOwnerExpected(spec,spec.active);const actual=await referenceActualCase('VIOLATION_FINE_NATIVE_TEXT_AND_CURRENCY',spec,spec.active,expected);refCheck(typeof actual[0].fine_amount==='string'&&actual[0].currency==='GMD','REFERENCE_RESULT_MISMATCH');});await referenceActualCase('VIOLATION_FINE_RESTORED',spec,spec.active,active);
  }
  if(spec.table==='dispatch_units')for(const column of ['id','unit_name']){stage='REFERENCE_UNIT_CALLER_PROJECTION_'+column.toUpperCase();const q=await client.query('SELECT '+column+' FROM private_beta.lock_dispatch_unit($1::uuid)',[spec.active]);refCheck(sameData(q.rows,[{[column]:active[0][column]}]),'REFERENCE_RESULT_MISMATCH');referenceResultCases++;console.log('RealReferenceHelperCase=DISPATCH_UNIT_'+column.toUpperCase()+'_CALLER_PROJECTION PASS');}
  await referenceMutation(spec.fn+'_DISABLED_CONTEXT',()=>client.query('UPDATE private_beta.deployment_context SET enabled=false'),async()=>{await expectDenied('REFERENCE_REDISABLED_'+spec.fn,spec.helperQuery,[spec.active]);await expectDenied('REFERENCE_REDISABLED_NULL_'+spec.fn,spec.helperQuery,[null]);});
  await referenceMutation(spec.fn+'_WRONG_BINDING',()=>client.query('UPDATE private_beta.deployment_context SET deployment_id=$1::uuid',[randomUUID()]),()=>expectDenied('REFERENCE_WRONG_BINDING_'+spec.fn,spec.helperQuery,[spec.active]));
  await referenceMutation(spec.fn+'_NO_CONTROL_ROW',()=>client.query('DELETE FROM private_beta.deployment_context'),()=>expectDenied('REFERENCE_MISSING_CONTROL_'+spec.fn,spec.helperQuery,[spec.active]));
  await referenceMutation(spec.fn+'_WITHOUT_LOCK_COLUMN_UPDATE',()=>client.query('REVOKE UPDATE('+spec.lockColumn+') ON TABLE public.'+spec.table+' FROM police_beta_lookup_locker'),()=>expectDenied('REFERENCE_WITHOUT_LOCKER_UPDATE_'+spec.fn,spec.helperQuery,[spec.active]));
  await referenceActualCase(spec.fn+'_LOCK_COLUMN_UPDATE_RESTORED',spec,spec.active,active);
  await client.query('SAVEPOINT bounded_reference_execute');try{await referenceSetRole(LOCKER);await client.query('REVOKE EXECUTE ON FUNCTION '+e.name+' FROM police_beta_runtime');await referenceSetRole(RUNTIME);await expectDenied('REFERENCE_WITHOUT_RUNTIME_EXECUTE_'+spec.fn,spec.helperQuery,[spec.active]);}finally{await client.query('ROLLBACK TO SAVEPOINT bounded_reference_execute');await client.query('RELEASE SAVEPOINT bounded_reference_execute');}
  await referenceActualCase(spec.fn+'_EXECUTE_RESTORED',spec,spec.active,active);
  await referenceMutation(spec.fn+'_WITHOUT_CONTROL_SELECT',()=>client.query('REVOKE SELECT ON TABLE private_beta.deployment_context FROM police_beta_lookup_locker'),()=>expectDenied('REFERENCE_WITHOUT_LOCKER_CONTROL_SELECT_'+spec.fn,spec.helperQuery,[spec.active]));
  await referenceActualCase(spec.fn+'_CONTROL_SELECT_RESTORED',spec,spec.active,active);
  const nonLockColumn=spec.table==='dispatch_units'?'unit_name':spec.table==='violation_codes'?'default_fine_amount':'label';
  const runtime=[['DIRECT_READ','SELECT '+spec.lockColumn+' FROM public.'+spec.table],['DIRECT_ORIGINAL_LOCK',spec.reference,[spec.active]],['LOCK_COLUMN_UPDATE','UPDATE public.'+spec.table+' SET '+spec.lockColumn+'='+spec.lockColumn+' WHERE '+spec.lockColumn+'=$1',[spec.active]],['ACTIVE_UPDATE','UPDATE public.'+spec.table+' SET active=false WHERE '+spec.lockColumn+'=$1',[spec.active]],['OTHER_COLUMN_UPDATE','UPDATE public.'+spec.table+' SET '+nonLockColumn+'='+nonLockColumn+' WHERE '+spec.lockColumn+'=$1',[spec.active]],['INSERT_DUPLICATE',plan.oneRowInsert,plan.oneRowValues],['DELETE','DELETE FROM public.'+spec.table+' WHERE '+spec.lockColumn+'=$1',[spec.active]],['TRUNCATE','TRUNCATE public.'+spec.table],['HELPER_REPLACE',e.sql.replace(/^CREATE FUNCTION/,'CREATE OR REPLACE FUNCTION')],['HELPER_DROP','DROP FUNCTION '+e.name],['TABLE_ALTER','ALTER TABLE public.'+spec.table+' ADD COLUMN denied_reference_probe integer']];
  for(const [label,sql,values]of runtime)await expectDenied('REFERENCE_RUNTIME_'+spec.fn+'_'+label,sql,values);
  await referenceSetRole(LOCKER);const unreadable=spec.table==='dispatch_units'?'unit_code':'label';
  for(const [label,sql,values]of [['NONOUTPUT_READ','SELECT '+unreadable+' FROM public.'+spec.table],['ACTIVE_UPDATE','UPDATE public.'+spec.table+' SET active=false WHERE '+spec.lockColumn+'=$1',[spec.active]],['OTHER_COLUMN_UPDATE','UPDATE public.'+spec.table+' SET '+nonLockColumn+'='+nonLockColumn+' WHERE '+spec.lockColumn+'=$1',[spec.active]],['INSERT_DUPLICATE',plan.oneRowInsert,plan.oneRowValues],['DELETE','DELETE FROM public.'+spec.table+' WHERE '+spec.lockColumn+'=$1',[spec.active]],['TRUNCATE','TRUNCATE public.'+spec.table]])await expectDenied('REFERENCE_LOCKER_'+spec.fn+'_'+label,sql,values);
  await referenceSetRole(OWNER);await expectDenied('REFERENCE_TABLE_OWNER_NO_EXECUTE_'+spec.fn,spec.helperQuery,[spec.active]);await referenceSetRole(RUNTIME);
 }
 stage='REFERENCE_CONTROL_CONSTRAINT_RECHECK';await currentControlConstraintCatalog();await referenceAuthority(p);
 await referenceSetRole(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=false');await referenceSetRole(RUNTIME);
 for(const spec of REFERENCE_SPECS)await expectDenied('REFERENCE_FINAL_DISABLED_'+spec.fn,spec.helperQuery,[spec.active]);await verifyRoles();await verifyControlPrivileges(true);await controlRecord(p.deploymentId);
 stage='REFERENCE_FINAL_EIGHT_ROW_COUNTS';await referenceSetRole(OWNER);const approved=new Set(['incident_party_roles'].concat(REFERENCE_SPECS.map(s=>s.table)));let total=0;
 for(const name of p.tables.keys()){const q=await client.query('SELECT count(*)::text AS total FROM public.'+name),n=Number(q.rows[0].total);refCheck(Number.isSafeInteger(n)&&n===(approved.has(name)?2:0),'REFERENCE_FIXTURE_SCOPE');total+=n;}refCheck(total===8,'REFERENCE_FIXTURE_SCOPE');
 const party=await client.query('SELECT code,label,active FROM public.incident_party_roles ORDER BY code');refCheck(sameData(party.rows,[{code:ACTIVE_ROLE,label:'Synthetic rollback active role',active:true},{code:INACTIVE_ROLE,label:'Synthetic rollback inactive role',active:false}]),'REFERENCE_FIXTURE_SCOPE');
 for(let i=0;i<REFERENCE_SPECS.length;i++){const spec=REFERENCE_SPECS[i],plan=p.reference.plans[i];const q=await client.query('SELECT '+plan.columns.map(c=>spec.table==='violation_codes'&&c==='default_fine_amount'?c+'::text AS '+c:c).join(',')+' FROM public.'+spec.table+' ORDER BY '+spec.lockColumn);const expected=plan.expected.slice().sort((a,b)=>a[spec.lockColumn]<b[spec.lockColumn]?-1:1);refCheck(q.rows.length===2,'REFERENCE_FIXTURE_SCOPE');for(let j=0;j<2;j++)for(const column of plan.columns){const actual=q.rows[j][column],wanted=expected[j][column];if(spec.table==='violation_codes'&&column==='default_fine_amount')refCheck(typeof actual==='string'&&Number(actual)===Number(wanted),'REFERENCE_FIXTURE_SCOPE');else refCheck(actual===wanted,'REFERENCE_FIXTURE_SCOPE');}}
 await referenceSetRole(RUNTIME);console.log('ActualNewReferenceHelperResultCasesPassed='+referenceResultCases);console.log('ExpectedPermissionAndScopeDenialsIncludingRegression='+denialCount);console.log('ExpectedProtectedControlCheckViolations='+controlConstraintDenials);console.log('ExactlyEightSyntheticPublicLookupRowsAcrossFourTables=PASS');console.log('AllOther63ApplicationTablesVerifiedEmpty=PASS');console.log('TemporaryCoreEnablementResetToFalse=PASS');console.log('AccountsOperationalRecordsAssignmentsPhotosCountriesOrRegionsCreated=false');console.log('CompleteApplicationGrantPlan=NOT_APPLIED');
}
async function main(){
 console.log('SUPABASE REFERENCE LOOKUP ROLLBACK: current 44-module SQL, three new helpers, at most eight synthetic public lookup rows; never an installer.');console.log('ReferenceRollbackRevision=1_PINNED_44_MODULE_EIGHT_ROW_SCOPE');
 const local=process.argv.length===3&&process.argv[2]==='--local-review-only';check(process.platform==='win32'&&(local||(process.argv.length===5&&process.argv[2]==='--reference-lookup-rollback-only'&&process.argv[3]==='--ca-file'&&path.isAbsolute(process.argv[4]))),'EXPLICIT_MODE_REQUIRED');
 stage='LOCAL_REHEARSAL_SELF_TESTS';localRehearsalSelfTests();referenceLocalSelfTests();const prepared=reviewReferenceCandidate();recheckReferenceInputs(prepared);
 if(local){console.log('SUPABASE_REFERENCE_LOOKUP_ROLLBACK_LOCAL_REVIEW_PASSED');console.log('PostgresDriverApplicationOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('FilesSourceProbeOrReviewModified=false');console.log('RolesHelpersPoliciesOrGrantsApplied=false');console.log('SqlCompilationNativeTypesActualHelperPrivilegesAndResults=NOT_TESTED');console.log('BetaDeploymentReady=false');return;}
 check(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'&&!process.env.PGOPTIONS,'TLS_BYPASS_DETECTED');stage='CA_FILE';const ca=loadCa(process.argv[4]);stage='PASSWORD_INPUT';let password=await readPassword();
 Client=require('pg').Client;stage='CONNECT';client=new Client(Object.assign({},TARGET,{password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,application_name:'police-beta-reference-lookup-rollback'}));password=undefined;client.on('error',()=>{});client.on('notice',recordNotice);await client.connect();currentIssue(client.connection&&client.connection.stream&&client.connection.stream.encrypted===true&&client.connection.stream.authorized===true,'CURRENT_TLS_NOT_CONFIRMED');console.log('CertificateVerifyingTlsAndExpectedHostname=PASS');
 stage='REFERENCE_TARGET_PREFLIGHT';console.log('TargetPostgreSQL='+await preflight());await candidateDependencies(prepared);await rosterUnusedRole();beforeState=await fingerprint();console.log('ExpectedEmptyTargetExtensionsAndThreeUnusedRoleNames=PASS');stage='REFERENCE_PRE_TRANSACTION_INPUT_RECHECK';recheckReferenceInputs(prepared);
 let operationError,failedStage;
 try{stage='BEGIN_REFERENCE_ROLLBACK';await client.query('BEGIN');inTransaction=true;await client.query("SET LOCAL lock_timeout='3s'");await client.query("SET LOCAL statement_timeout='20s'");await client.query("SET LOCAL idle_in_transaction_session_timeout='60s'");await client.query('SET LOCAL row_security=on');await performRehearsal();await validateCandidate(prepared);await referenceRlsSetup(prepared);await validateCurrentIncidentLookup(prepared);await validateReferenceLookups(prepared);}catch(error){operationError=error;failedStage=stage;}
 stage='REFERENCE_OUTER_ROLLBACK';try{const result=await client.query('ROLLBACK');check(result.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;}catch(rollbackOrCloseFailure){check(false,'ROLLBACK_NOT_CONFIRMED');}console.log('RollbackAcknowledged=true');
 stage='REFERENCE_POST_ROLLBACK_VERIFICATION';check(await fingerprint()===beforeState,'CATALOG_NOT_RESTORED');await preflight();await candidateDependencies(prepared);await rosterUnusedRole();recheckReferenceInputs(prepared);console.log('ReviewedRolesMembershipsAclsCatalogAndExtensionsRestored=PASS');console.log('AllThreeTemporaryBetaRolesAbsentAfterRollback=true');console.log('PrivateBetaSchemaAbsentAfterRollback=true');console.log('PublicApplicationTablesAfterRollback=0');if(operationError){stage=failedStage;throw operationError;}
 console.log('DiagnosticNoticeCount='+noticeCount);printNoticeMetadata();referenceRehearsalPassed=true;console.log('CurrentPublicSqlAndNinePrivateDefinitionsRecreatedThenRolledBack=true');console.log('OnlyEightSyntheticPublicLookupRowsCreatedThenRolledBack=true');console.log('CandidateSchemaRolesPoliciesGrantsAndBtreeGistRetained=false');console.log('RealRuntimeLoginAndAuthenticatedSessionIsolation=NOT_TESTED');console.log('SetRoleFromAdministrativeSession=NOT_A_RUNTIME_LOGIN_OR_ESCALATION_PROOF');console.log('FullApplicationPermissionsAuthReplayMutationsAndBusinessTriggers=NOT_TESTED');console.log('CrossSessionContentionAndIndividualTupleLockProof=NOT_TESTED');console.log('GlobalSecurityDefinerAndPrivilegeAudit=NOT_PERFORMED');console.log('ApplicationAccountsOrUsablePasswordsCreated=false');console.log('FilesEnvSourceProbeReviewOrCertificateModified=false');console.log('GitOrRenderActionsPerformed=false');console.log('ServerLogsStatisticsAndOidCounters=NOT_ROLLED_BACK');console.log('BetaDeploymentReady=false');
}
void main().catch(error=>{
 process.exitCode=1;const code=error&&typeof error.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(error.code)?error.code:'NOT_REPORTED';const issue=error&&Object.prototype.hasOwnProperty.call(REF_ISSUES,error.safeIssue)?error.safeIssue:(error&&Object.prototype.hasOwnProperty.call(CURRENT_ISSUES,error.safeIssue)?error.safeIssue:(error&&Object.prototype.hasOwnProperty.call(ISSUES,error.safeIssue)?error.safeIssue:'REHEARSAL_FAILED'));
 console.error('SUPABASE_REFERENCE_LOOKUP_ROLLBACK_REHEARSAL_STOPPED');console.error('Stage='+stage);console.error('FailureCode='+code);console.error('SafeIssue='+issue);if(error instanceof ReferenceError)console.error('HelperImplementationFault=REFERENCE_ERROR');else if(error instanceof TypeError)console.error('HelperImplementationFault=TYPE_ERROR');printNoticeMetadata();console.error(REF_ISSUES[issue]||CURRENT_ISSUES[issue]||ISSUES[issue]);console.error('Do not rerun, delete roles/objects, broaden grants, edit hashes, or disable TLS/RLS.');console.error('Share only status lines, not raw database errors or credentials.');
}).finally(async()=>{
 if(client){if(inTransaction){try{const r=await client.query('ROLLBACK');inTransaction=false;console.error('FinalRollbackAcknowledged='+(r.command==='ROLLBACK'));}catch(rollbackOrCloseFailure){console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}console.error('FinalCatalogRestoration=NOT_VERIFIED_STOP');}try{await client.end();console.log('StandaloneConnectionClosed=true');if(referenceRehearsalPassed)console.log('SUPABASE_REFERENCE_LOOKUP_ROLLBACK_REHEARSAL_PASSED');}catch(rollbackOrCloseFailure){process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}}
});
