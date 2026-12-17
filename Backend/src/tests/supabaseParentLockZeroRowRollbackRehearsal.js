/**
 * SUPABASE PARENT LOCK ZERO-PUBLIC-ROW ROLLBACK -- NEVER AN INSTALLER.
 * Save as Backend/src/tests/supabaseParentLockZeroRowRollbackRehearsal.js.
 * First run: node src/tests/supabaseParentLockZeroRowRollbackRehearsal.js --local-review-only
 * Live mode ONLY after local PASS and separate masked-password instructions:
 *   --zero-public-row-rollback-only --ca-file <absolute authenticated CA path>
 *
 * Approved December 5, 2026: recreate the pinned parent SQL candidate and three
 * temporary restricted NONLOGIN roles; one private control row; ZERO public
 * rows. Compile the 50 public and 16 private definitions. Test only NULL and
 * deliberately absent identifiers in seven new fixed helpers, including empty
 * standalone PERFORM/INTO behavior and permission/scope refusals. No successful
 * parent-row result, business trigger, authenticated session, API, or contention
 * test is authorized or claimed. No 56-read/63-write application grants applied.
 * Earlier public-row fixture executor functions are omitted from this program.
 *
 * Local mode reads pinned reviews and source as DATA, loads no pg driver, .env,
 * certificate or application module, connects nowhere and writes NO files.
 * The inherited 44-module TypeScript and source proof results are verified
 * metadata; they are not rerun or represented as a new compilation here.
 *
 * Live mode uses one certificate-verifying standalone connection to the pinned
 * Supabase session-pooler target. Existing empty-target, role/extension checks,
 * advisory lock, rollback, protected input and catalog restoration checks apply.
 * Scope toggles, all DDL/grants, the one private row and role changes stay inside
 * one transaction and must roll back. Unexpected results STOP, never broaden
 * grants, weaken constraints/RLS/TLS, create accounts or attempt automatic repair.
 * Provider logs/statistics/OID counters are NOT rolled back. No usable password
 * is created, saved or logged. A privileged session SET ROLE is NOT real login.
 * The history access binding and wider application permissions stay unresolved.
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
  console.log('RuntimeApplicationTableAndBusinessFunctionGrants=NONE_BEFORE_ADDITIONAL_HELPER_SETUP');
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
 stage='REFERENCE_CHECKPOINT_NO_PUBLIC_FIXTURE_PLAN';const plans=[];
 // The verified installer consumes the now-verified delta collection, not source modules.
 prepared.accident.sql=sql;prepared.reference={base:b,report,expected,plans,rlsBefore:new Map(),columns:new Map(),modules};referenceInputsSealed=true;
 console.log('PinnedFortyFourModuleReviewAndCompletionSummary=PASS');console.log('All44DraftModuleHashesMatched=PASS');console.log('Other38PriorModulesAndPublicSqlAndSixPrivateDefinitions=UNCHANGED');console.log('ThreeNewHelpersAndSixGrantDeltasIndependentlyReconstructed=PASS');console.log('NativeOutputColumnTypes=PINNED_COLUMN_PERCENT_TYPE_REFERENCES');console.log('PriorReferenceHelperDefinitionsAndGrantBoundaries=PASS');console.log('PriorEightRowCheckpoint=DATA_ONLY_NO_FIXTURE_EXECUTORS');console.log('ProtectedInputsSealedForRecheck='+protectedReferenceInputs.size);return prepared;
}
function recheckReferenceInputs(prepared){
 for(const input of protectedReferenceInputs.values()){const bytes=readCandidateFileUntracked(input.filename,input.max);refCheck(bytes.length===input.bytes&&hash(bytes)===input.sha256,'REFERENCE_INPUT_CHANGED');}
 const src=path.join(prepared.current.root,'Backend','src'),found=[];function walk(dir){refCheck(!fs.lstatSync(dir).isSymbolicLink(),'REFERENCE_INPUT_CHANGED');for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);refCheck(!entry.isSymbolicLink(),'REFERENCE_INPUT_CHANGED');if(entry.isDirectory()){if(!['tests','__tests__'].includes(entry.name.toLowerCase()))walk(f);}else if(entry.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(entry.name);if(!test&&/\.[cm]?jsx?$/i.test(entry.name))refCheck(false,'REFERENCE_INPUT_CHANGED');if(!test&&/\.tsx?$/i.test(entry.name)&&!/\.d\.ts$/i.test(entry.name))found.push(path.relative(src,f).replace(/\\/g,'/'));}}}
 walk(src);refCheck(found.length===108&&sameData(found.sort(),prepared.current.sourceHashes.map(s=>s.file).sort()),'REFERENCE_INPUT_CHANGED');
 recheckCurrentInputs(prepared);console.log('AllPinnedReviewInputsAnd108SourceInventoryRecheckedUnchanged=PASS');
}

// SQL-only parent-lock boundary draft. Never executes SQL or application modules.
const PASSED_READ_DRAFT_FOLDER='beta-runtime-read-grant-draft-2026-12-05T23-10-06-832Z-d8099b5d-994c-48c7-9efa-d06e5b8dc9ca';
const PASSED_READ_DRAFT_SHA='a912f0ee67878ac7cca671355b7839864a108f1f65b08deaa7acb2aec528ee7d';
const PARENT_SOURCE_DATABASE='police_app_rebuild_012_test';
const PARENT_LOCKER='police_beta_lookup_locker';
const PARENT_RUNTIME='police_beta_runtime';
const PARENT_HELPER_SPECS=Object.freeze([
 {fn:'lock_review_request_parent',args:[['p_review_id','citation_review_requests','id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citation_review_requests r WHERE r.id=p_review_id FOR UPDATE OF r',lock:'FOR UPDATE OF r'},
 {fn:'lock_active_citation_access',args:[['p_citizen_id','citizen_citation_access','citizen_id'],['p_citation_id','citizen_citation_access','citation_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citizen_citation_access a WHERE a.citizen_id=p_citizen_id AND a.citation_id=p_citation_id AND a.active=TRUE FOR SHARE OF a',lock:'FOR SHARE OF a'},
 {fn:'lock_owned_citizen_report',args:[['p_report_id','citizen_reports','id'],['p_citizen_id','citizen_reports','citizen_user_id']],returns:[['report_number','citizen_reports','report_number']],query:'SELECT r.report_number FROM public.citizen_reports r WHERE r.id=p_report_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r',lock:'FOR SHARE OF r'},
 {fn:'lock_report_thread_parent',args:[['p_thread_id','citizen_report_threads','id']],returns:[['report_id','citizen_report_threads','report_id'],['citizen_id','citizen_report_threads','citizen_id'],['starter_command_id','citizen_report_threads','starter_command_id'],['created_at','citizen_report_threads','created_at']],query:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at FROM public.citizen_report_threads t WHERE t.id=p_thread_id FOR UPDATE OF t',lock:'FOR UPDATE OF t'},
 {fn:'lock_seen_message_report',args:[['p_message_id','citizen_report_thread_messages','id'],['p_citizen_id','citizen_report_threads','citizen_id']],returns:[['lock_found',null,null]],query:"SELECT 1 FROM public.citizen_report_thread_messages m JOIN public.citizen_report_threads t ON t.id=m.thread_id JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id WHERE m.id=p_message_id AND m.sender_kind='ADMIN' AND t.citizen_id=p_citizen_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r",lock:'FOR SHARE OF r'},
 {fn:'lock_seen_report_event',args:[['p_report_event_id','citizen_report_status_events','event_id'],['p_citizen_id','citizen_reports','citizen_user_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citizen_report_status_events e JOIN public.citizen_reports r ON r.id=e.report_id WHERE e.event_id=p_report_event_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r',lock:'FOR SHARE OF r'},
 {fn:'lock_seen_review_access',args:[['p_review_request_id','citation_review_requests','id'],['p_citizen_id','citation_review_requests','citizen_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citation_review_requests r JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id AND a.citation_id=r.citation_id AND a.active=TRUE WHERE r.id=p_review_request_id AND r.citizen_id=p_citizen_id FOR SHARE OF a',lock:'FOR SHARE OF a'}
]);
const PARENT_LOCKER_ACCESS=Object.freeze([
 {table:'citation_review_requests',select:['id','citizen_id','citation_id'],update:['id']},
 {table:'citizen_citation_access',select:['citizen_id','citation_id','active'],update:['citizen_id']},
 {table:'citizen_reports',select:['id','citizen_user_id','report_number'],update:['id']},
 {table:'citizen_report_threads',select:['id','report_id','citizen_id','starter_command_id','created_at'],update:['id']},
 {table:'citizen_report_thread_messages',select:['id','thread_id','sender_kind'],update:[]},
 {table:'citizen_report_status_events',select:['event_id','report_id'],update:[]}
]);
const PARENT_SITE_SPECS=Object.freeze([
 {fn:'guard_citation_review_event_insert',helper:'lock_review_request_parent',original:'PERFORM 1 FROM public.citation_review_requests WHERE id = NEW.review_id FOR UPDATE;',beta:'PERFORM 1 FROM private_beta.lock_review_request_parent(NEW.review_id);'},
 {fn:'guard_citation_review_request_insert',helper:'lock_active_citation_access',original:'PERFORM 1 FROM public.citizen_citation_access WHERE citizen_id = NEW.citizen_id AND citation_id = NEW.citation_id AND active = TRUE FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_active_citation_access(NEW.citizen_id,NEW.citation_id);'},
 {fn:'guard_citizen_report_submission_insert',helper:'lock_owned_citizen_report',original:'SELECT report_number INTO current_report_number FROM public.citizen_reports WHERE id = NEW.report_id AND citizen_user_id = NEW.citizen_id FOR SHARE;',beta:'SELECT p.report_number INTO current_report_number FROM private_beta.lock_owned_citizen_report(NEW.report_id,NEW.citizen_id) p;'},
 {fn:'guard_citizen_report_thread_insert',helper:'lock_owned_citizen_report',original:'PERFORM 1 FROM public.citizen_reports r WHERE r.id=NEW.report_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_owned_citizen_report(NEW.report_id,NEW.citizen_id);'},
 {fn:'guard_citizen_report_thread_message_insert',helper:'lock_owned_citizen_report',original:'PERFORM 1 FROM public.citizen_reports r WHERE r.id=discovered.report_id AND r.citizen_user_id=discovered.citizen_id FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_owned_citizen_report(discovered.report_id,discovered.citizen_id);'},
 {fn:'guard_citizen_report_thread_message_insert',helper:'lock_report_thread_parent',original:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at INTO locked_thread FROM public.citizen_report_threads t WHERE t.id=NEW.thread_id FOR UPDATE;',beta:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at INTO locked_thread FROM private_beta.lock_report_thread_parent(NEW.thread_id) t;'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_message_report',original:"PERFORM 1 FROM public.citizen_report_thread_messages m JOIN public.citizen_report_threads t ON t.id=m.thread_id JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id WHERE m.id=n.report_message_id AND m.sender_kind='ADMIN' AND t.citizen_id=NEW.citizen_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE OF r;",beta:'PERFORM 1 FROM private_beta.lock_seen_message_report(n.report_message_id,NEW.citizen_id);'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_report_event',original:'PERFORM 1 FROM public.citizen_report_status_events e JOIN public.citizen_reports r ON r.id=e.report_id WHERE e.event_id=n.report_event_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE OF r;',beta:'PERFORM 1 FROM private_beta.lock_seen_report_event(n.report_event_id,NEW.citizen_id);'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_review_access',original:'PERFORM 1 FROM public.citation_review_requests r JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id AND a.citation_id=r.citation_id AND a.active=TRUE WHERE r.id=n.review_request_id AND r.citizen_id=NEW.citizen_id FOR SHARE OF a;',beta:'PERFORM 1 FROM private_beta.lock_seen_review_access(n.review_request_id,NEW.citizen_id);'}
]);
function parentCheck(tag,ok){checkpoint('PARENT_SQL_'+tag,ok);}
function parentEscape(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function parentSqlPattern(sql){return new RegExp(sql.trim().split(/\s+/).map(parentEscape).join('\\s+'),'g');}
function parentFunctionMatches(sql){return Array.from(sql.matchAll(/^CREATE(?: OR REPLACE)? FUNCTION public\.([a-z_][a-z0-9_]*)\([\s\S]*?\sAS\s+(\$[a-zA-Z0-9_]*\$)([\s\S]*?)\2;/gm));}
function parentModeBranch(original,beta){return "IF pg_catalog.current_database()='"+PARENT_SOURCE_DATABASE+"' THEN\n"+original+'\nELSE\n'+beta+'\nEND IF;';}
function editParentPublicSql(sql){
 const funcs=parentFunctionMatches(sql),edits=[];parentCheck('FIFTY_PUBLIC_FUNCTION_SOURCE_BLOCKS',funcs.length===50);
 for(const spec of PARENT_SITE_SPECS){const fn=funcs.filter(f=>f[1]===spec.fn);parentCheck('ONE_NATIVE_FUNCTION_'+spec.fn,fn.length===1);const body=fn[0][3],matches=Array.from(body.matchAll(parentSqlPattern(spec.original)));parentCheck('EXACT_ONE_ORIGINAL_LOCK_STATEMENT_'+spec.fn+'_'+spec.helper,matches.length===1);const m=matches[0],localSql=m[0],replacement=parentModeBranch(localSql,spec.beta),bodyAt=fn[0][0].indexOf(body);parentCheck('BODY_LOCATION',bodyAt>=0);edits.push({function:'public.'+spec.fn,helper:'private_beta.'+spec.helper,start:fn[0].index+bodyAt+m.index,end:fn[0].index+bodyAt+m.index+localSql.length,original:localSql,replacement,beta:spec.beta});}
 edits.sort((a,b)=>a.start-b.start);parentCheck('NINE_NONOVERLAPPING_EDITS_SIX_FUNCTIONS',edits.length===9&&new Set(edits.map(e=>e.function)).size===6&&edits.every((e,i)=>i===0||edits[i-1].end<=e.start));let changed=sql;
 for(const e of edits.slice().reverse())changed=changed.slice(0,e.start)+e.replacement+changed.slice(e.end);
 let restored=changed;for(const e of edits.slice().reverse()){parentCheck('UNIQUE_RESTORATION_SITE',restored.split(e.replacement).length===2);restored=restored.replace(e.replacement,e.original);}parentCheck('ALL_OTHER_BYTES_RESTORED',restored===sql);return {sql:changed,edits};
}
function parentColumnType(sql,table,column){
 parentCheck('COLUMN_IDENTIFIER',/^[a-z_][a-z0-9_]*$/.test(table)&&/^[a-z_][a-z0-9_]*$/.test(column));const tablePattern=new RegExp('^CREATE TABLE public\\.'+table+' \\(([\\s\\S]*?)^\\);','gm'),blocks=Array.from(sql.matchAll(tablePattern));parentCheck('ONE_PARENT_TABLE_'+table,blocks.length===1);const type=new RegExp('^    '+column+' (uuid|bigint|integer)\\b','m').exec(blocks[0][1]);parentCheck('NATIVE_INPUT_ID_TYPE_'+table+'_'+column,Boolean(type));return type[1];
}
function makeParentHelper(spec,id,publicSql){
 const types=spec.args.map(a=>parentColumnType(publicSql,a[1],a[2])),name='private_beta.'+spec.fn+'('+types.join(',')+')',params=spec.args.map((a,i)=>a[0]+' '+types[i]).join(','),returns=spec.returns.map(r=>r[0]+' '+(r[1]?'public.'+r[1]+'.'+r[2]+'%TYPE':'integer')).join(','),tag='$parent_'+spec.fn+'$';
 const body='\nBEGIN\n'+
  " IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'\n"+
  '    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(\n'+
  "      d.singleton IS TRUE AND d.deployment_id='"+id+"'::uuid\n"+
  "      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1\n"+
  '      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE\n'+
  '      AND d.photos_enabled IS FALSE\n'+
  '    ),false) FROM private_beta.deployment_context d),false) THEN\n'+
  "   RAISE EXCEPTION 'Reviewed parent lock scope unavailable.' USING ERRCODE='42501';\n"+
  ' END IF;\n RETURN QUERY '+spec.query+';\nEND\n';
 const sql='CREATE FUNCTION private_beta.'+spec.fn+'('+params+')\nRETURNS TABLE('+returns+')\nLANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\nSET search_path=pg_catalog,pg_temp\nAS '+tag+body+tag+';';
 return {name,function:'private_beta.'+spec.fn,inputTypes:types,inputColumnTypeReferences:spec.args.map(a=>'public.'+a[1]+'.'+a[2]),returnColumnTypeReferences:spec.returns.map(r=>r[1]?'public.'+r[1]+'.'+r[2]:'integer'),owner:PARENT_LOCKER,security:'DEFINER',searchPath:['pg_catalog','pg_temp'],lockClause:spec.lock,sql,bodySha256:hash(body),runtimeTableUpdate:false,dynamicSql:false,sqlExecuted:false,privilegesApplied:false};
}
function parentPreviewSelfTests(){
 let count=0;function test(work,expected){const previous=checkpointCheck;let ok=false;try{ok=Boolean(work());}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;}finally{checkpointCheck=previous;}need(ok===expected,'SELF_TEST_FAILED');count++;}
 test(()=>PARENT_SITE_SPECS.length===9&&new Set(PARENT_SITE_SPECS.map(s=>s.fn)).size===6,true);
 test(()=>PARENT_HELPER_SPECS.length===7&&new Set(PARENT_HELPER_SPECS.map(s=>s.fn)).size===7,true);
 test(()=>PARENT_LOCKER_ACCESS.length===6&&PARENT_LOCKER_ACCESS.filter(s=>s.update.length).length===4,true);
 for(const spec of PARENT_SITE_SPECS){test(()=>{const spaced=spec.original.replace(/ /g,'\n  '),matches=Array.from(spaced.matchAll(parentSqlPattern(spec.original)));return matches.length===1&&matches[0][0]===spaced;},true);test(()=>{const local=spec.original,b=parentModeBranch(local,spec.beta);return b.includes(local)&&b.includes(spec.beta)&&b.endsWith('END IF;')&&b.replace(b,local)===local;},true);}
 test(()=>PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_message_report').query.endsWith('FOR SHARE OF r')&&PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_report_event').query.endsWith('FOR SHARE OF r')&&PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_review_access').query.endsWith('FOR SHARE OF a'),true);
 test(()=>PARENT_LOCKER_ACCESS.filter(a=>a.update.length).map(a=>a.table).sort().join(',')==='citation_review_requests,citizen_citation_access,citizen_report_threads,citizen_reports',true);
 test(()=>PARENT_LOCKER_ACCESS.filter(a=>!a.update.length).map(a=>a.table).sort().join(',')==='citizen_report_status_events,citizen_report_thread_messages',true);
 console.log('ParentSqlBoundaryRegressionSelfTests='+count+' PASS');
}
// Revision 2: one explicit, independently exercised installation workflow.
let zeroCatalogCheck=null;
function zeroCatalogAssert(tag,ok){zeroCatalogCheck=tag;zeroCheck(ok,'ZERO_CATALOG_BOUNDARY');zeroCatalogCheck=null;}
async function zeroPrepareCandidate(prepared,override){
 const steps=override||{schema:validateCandidate,definitions:installAccidentHelpers,policies:setupZeroExtraPolicies,cases:runZeroParentCases};
 await steps.schema(prepared);
 await steps.definitions(prepared);
 await steps.policies(prepared);
 await steps.cases(prepared);
}
async function zeroInstallWorkflowSelfTests(){
 let count=0;const keys=['schema','definitions','policies','cases'],marker={},seen=[],okSteps={};
 for(const key of keys)okSteps[key]=async p=>{zeroCheck(p===marker,'ZERO_LOCAL_CONTRACT_FAILED');seen.push(key);};
 await zeroPrepareCandidate(marker,okSteps);zeroCheck(sameData(seen,keys),'ZERO_LOCAL_CONTRACT_FAILED');count++;
 for(let failAt=0;failAt<keys.length;failAt++){
  const trace=[],sentinel=new Error('LOCAL_WORKFLOW_SENTINEL'),steps={};let caught;
  for(let i=0;i<keys.length;i++){const key=keys[i];steps[key]=async p=>{zeroCheck(p===marker,'ZERO_LOCAL_CONTRACT_FAILED');trace.push(key);if(i===failAt)throw sentinel;};}
  try{await zeroPrepareCandidate(marker,steps);}catch(error){caught=error;}
  zeroCheck(caught===sentinel&&sameData(trace,keys.slice(0,failAt+1)),'ZERO_LOCAL_CONTRACT_FAILED');count++;
 }
 console.log('ZeroInstallWorkflowRegressionSelfTests='+count+' PASS');console.log('DefinitionStageRunsAfterSchemaBeforePoliciesAndCases=PASS');console.log('WorkflowStopsWithoutRetryAfterEachFailedStage=PASS');
}
function zeroInstallDefinitionCoverage(p){
 stage='ZERO_LOCAL_INSTALL_DEFINITION_COVERAGE';const definitions=new Map();
 const statements=p.gateDdl.concat(p.roster.sql.lockerDefinition,p.accident.sql.lockerDefinition);
 for(const sql of statements)for(const statement of candidateStatements(sql)){const m=/^CREATE FUNCTION (private_beta\.[a-z_][a-z0-9_]*)\(/.exec(statement);if(m){checkpoint('NO_DUPLICATE_INSTALL_DEFINITION_'+m[1],!definitions.has(m[1]));definitions.set(m[1],statement);}}
 checkpoint('ACTUAL_INSTALL_LISTS_COVER_ALL_SIXTEEN',definitions.size===16&&p.parent.privateDefs.size===16);
 for(const [name,sql]of p.parent.privateDefs)checkpoint('ACTUAL_INSTALL_DEFINITION_MATCHES_'+name,definitions.get(name)===sql);
 console.log('ActualInstallerStatementListsCoverAll16PrivateDefinitions=PASS');console.log('OldPublicRowFixtureExecutorsRestored=false');
}


// Independently pin and reconstruct the SQL-only parent checkpoint.
const PARENT_REVIEW_FOLDER='beta-parent-lock-sql-2026-12-05T23-50-00-448Z-09b33c2c-d340-470f-acf2-eebc6e2699e9';
const PARENT_REVIEW_SHA='0834279f592e0a8fabc278d69b1ab3a0c4de301b043d8fc62f3e6ddc5cd2ea3a';
const ZERO_ISSUES=Object.freeze({
 PARENT_REVIEW_MISMATCH:'The parent checkpoint, exact nine edits, seven helpers or role/column deltas differ. Do not repair hashes.',
 ZERO_LOCAL_CONTRACT_FAILED:'A local zero-row contract test failed. Stop before any connection.',
 ZERO_CATALOG_BOUNDARY:'An owner, ACL, native type, role membership, column grant or RLS boundary differs.',
 ZERO_RESULT_MISMATCH:'A null/unknown helper result or empty PERFORM/INTO assertion differed from the zero-row contract.',
 ZERO_PUBLIC_ROWS_PRESENT:'A public application table is not empty. Stop; do not delete, truncate or repair it.',
 ZERO_DIRECT_DML_FORBIDDEN:'An unapproved direct data-changing statement was blocked before dispatch.',
 ZERO_CHECKPOINT_CHANGED:'A protected input changed during the test.',
 ZERO_EMPTY_ROLE_SCOPE:'A zero-row role/control mutation or restoration check failed.'
});
let checkpointCheck=null,zeroPassed=false,zeroResultCases=0,zeroFoundCases=0,zeroDirectDmlRefusals=0;
function checkpoint(tag,ok){checkpointCheck=tag;check(ok,'PARENT_REVIEW_MISMATCH');}
function zeroCheck(ok,issue='ZERO_CATALOG_BOUNDARY'){check(ok,issue);}
function need(ok,issue){check(ok,issue==='SELF_TEST_FAILED'?'ZERO_LOCAL_CONTRACT_FAILED':issue);}
function readParentCandidate(){
 const p=reviewReferenceCandidate(),prior=p.reference.base;referenceInputsSealed=false;stage='PINNED_PARENT_SQL_ONLY_CHECKPOINT';
 const folder=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',PARENT_REVIEW_FOLDER),record=currentMetadata(path.join(folder,'parent-lock-sql-integration.review.json')),b=record.data,summary=currentMetadata(path.join(folder,'review-summary.json')).data;
 checkpoint('PARENT_HASH_AND_KIND',hash(record.bytes)===PARENT_REVIEW_SHA&&b.kind==='BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&b.readyToApply===false&&b.grantPlanApproved===false&&b.applicationPrivilegePlanComplete===false&&b.priorReferenceReviewFolder===REFERENCE_FOLDER&&b.priorReferenceReviewSha256===REFERENCE_SHA&&b.readDraftReviewSha256===PASSED_READ_DRAFT_SHA&&b.writeDraftReviewSha256==='1b341973e81ac6f0c78953795575d4f85d02f375d2853599ee76c290699b0c9a');
 checkpoint('PARENT_COMPLETION',summary.kind==='BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.file==='parent-lock-sql-integration.review.json'&&summary.bytes===record.bytes.length&&summary.sha256===PARENT_REVIEW_SHA&&summary.installReady===false&&summary.readyToApply===false&&summary.grantPlanApproved===false&&summary.applicationPrivilegePlanComplete===false&&summary.priorReferenceReviewSha256===REFERENCE_SHA&&summary.readDraftReviewSha256===PASSED_READ_DRAFT_SHA&&summary.writeDraftReviewSha256===b.writeDraftReviewSha256&&summary.sourceFilesVerified===108&&summary.typeScriptDraftModulesUnchanged===44&&summary.publicFunctions===50&&summary.publicTables===67&&summary.triggers===79&&summary.changedPublicFunctions===6&&summary.changedStatementSites===9&&summary.newPrivateHelpers===7&&summary.totalPrivateFunctions===16&&summary.newGrantStatementsDrafted===13&&summary.runtimeTableUpdateGrantDelta===0&&summary.sqlExecuted===false&&summary.grantsApplied===false&&summary.applicationSourceModified===false);
 checkpoint('PARENT_LOCAL_PREVIEW_STATUS',b.parentLockPreview&&b.parentLockPreview.helperRevision===1&&b.parentLockPreview.sourceShapeRegressionSelfTests===24&&b.parentLockPreview.unchangedTypeScriptModules===44&&b.parentLockPreview.newTypeScriptModules===0&&b.parentLockPreview.sourceSqlStatementsAdapted===9&&b.parentLockPreview.newPrivateHelpers===7&&b.parentLockPreview.totalPrivateFunctions===16&&b.parentLockPreview.runtimeTableUpdateGrantDelta===0&&b.parentLockPreview.sqlExecuted===false&&b.parentLockPreview.grantSqlApplied===false&&b.parentLockPreview.databaseConnected===false&&b.parentLockPreview.applicationSourceChanged===false);
 checkpoint('ALL_44_MODULES_AND_108_MANIFEST_UNCHANGED',sameData(b.sourceModules,prior.sourceModules)&&sameData(b.sourceFileManifest,prior.sourceFileManifest)&&b.sourceSnapshotSha256===prior.sourceSnapshotSha256&&b.backendPackageSha256===prior.backendPackageSha256&&b.proposedDeploymentId===p.deploymentId);
 for(const field of ['draftPrivateDeploymentGateSql','priorRosterHelper','priorRosterRoleSpecificSqlReviewData','accidentHelpers','additionalLookupHelpers','referenceLookupHelpers','referenceLookupProposedGrantStatements','incidentRoleProposedGrantStatements'])checkpoint('INHERITED_'+field,sameData(b[field],prior[field]));
 stage='INDEPENDENT_NINE_PARENT_SQL_EDITS';const patch=editParentPublicSql(prior.candidatePublicSchemaSql),parsed=candidatePublicSql(patch.sql);
 checkpoint('PARENT_PUBLIC_SQL_AND_EDIT_RECORDS',b.candidatePublicSchemaSql===patch.sql&&b.candidatePublicSchemaSqlSha256===hash(patch.sql)&&sameData(b.parentLockSourceEdits,patch.edits)&&sameData(Array.from(parsed.tables),Array.from(p.tables))&&sameData(parsed.triggers,p.triggers));
 const changed=new Set(patch.edits.map(e=>e.function)),changes=[];
 for(const [name,sql]of p.functions){const next=parsed.functions.get(name);checkpoint('PUBLIC_FUNCTION_PRESERVED_OR_SELECTED_'+name,Boolean(next));if(changed.has('public.'+name))changes.push({name:'public.'+name,beforeBodySha256:hash(candidateBody(sql)),afterBodySha256:hash(candidateBody(next)),editedStatementCount:patch.edits.filter(e=>e.function==='public.'+name).length});else checkpoint('OTHER_PUBLIC_FUNCTION_'+name,sql===next);}
 checkpoint('SIX_FUNCTION_CHANGE_RECORDS',sameData(b.parentLockPublicFunctionChanges,changes)&&changes.length===6);
 stage='INDEPENDENT_SEVEN_PARENT_HELPERS';const expected=PARENT_HELPER_SPECS.map(spec=>makeParentHelper(spec,p.deploymentId,prior.candidatePublicSchemaSql));checkpoint('EXACT_PARENT_HELPERS',sameData(b.parentLockHelpers,expected)&&sameData(b.parentLockerColumnAccess,PARENT_LOCKER_ACCESS));
 const ownerGrants=PARENT_LOCKER_ACCESS.map(e=>'GRANT SELECT('+e.select.join(',')+')'+(e.update.length?',UPDATE('+e.update.join(',')+')':'')+' ON TABLE public.'+e.table+' TO '+PARENT_LOCKER+';');
 const execute=expected.map(h=>'GRANT EXECUTE ON FUNCTION '+h.name+' TO '+PARENT_RUNTIME+';'),definitions=expected.flatMap(h=>[h.sql,'REVOKE ALL ON FUNCTION '+h.name+' FROM PUBLIC;','GRANT EXECUTE ON FUNCTION '+h.name+' TO '+PARENT_RUNTIME+';']);
 const policies=PARENT_LOCKER_ACCESS.map(e=>{const r={table:'public.'+e.table,selectLocker:'CREATE POLICY beta_parent_'+e.table+'_read ON public.'+e.table+' FOR SELECT TO '+PARENT_LOCKER+' USING(true);',meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'};if(e.update.length)r.lockLocker='CREATE POLICY beta_parent_'+e.table+'_lock ON public.'+e.table+' FOR UPDATE TO '+PARENT_LOCKER+' USING(true) WITH CHECK(true);';return r;});
 const roles=b.roleSpecificSqlReviewData,old=prior.roleSpecificSqlReviewData;
 checkpoint('EXACT_PARENT_ROLES_AND_THIRTEEN_DELTAS',sameData(roles.adminSetup,old.adminSetup)&&sameData(roles.ownerSetup,old.ownerSetup.concat(ownerGrants))&&sameData(roles.lockerDefinition,old.lockerDefinition.concat(definitions))&&sameData(roles.ownerFinalize,old.ownerFinalize)&&sameData(roles.conditionalPoliciesWhenTableRlsEnabled,old.conditionalPoliciesWhenTableRlsEnabled.concat(policies))&&sameData(b.parentLockProposedGrantStatements,ownerGrants.concat(execute))&&roles.prerequisites.length===old.prerequisites.length+5&&sameData(roles.prerequisites.slice(0,old.prerequisites.length),old.prerequisites));
 const privateSql=[b.draftPrivateDeploymentGateSql,b.priorRosterHelper.sql].concat(b.accidentHelpers.map(h=>h.sql),b.additionalLookupHelpers.map(h=>h.sql),expected.map(h=>h.sql));const privateDefs=new Map();
 for(const sql of privateSql)for(const statement of candidateStatements(sql)){const m=/^CREATE FUNCTION (private_beta\.[a-z_][a-z0-9_]*)\(/.exec(statement);if(m){checkpoint('UNIQUE_PRIVATE_DEFINITION',!privateDefs.has(m[1]));privateDefs.set(m[1],statement);}}
 checkpoint('SIXTEEN_PRIVATE_FUNCTIONS',privateDefs.size===16&&expected.every(h=>hash(candidateBody(h.sql))===h.bodySha256));
 Object.assign(p,parsed);p.accident.sql=roles;p.parent={base:b,summary,helpers:expected,privateDefs,rlsBefore:new Map()};referenceInputsSealed=true;
 console.log('PinnedParentSqlReviewAndCompletionSummary=PASS');console.log('NineEditsSixFunctionsIndependentlyReconstructed=PASS');console.log('SevenNewHelpersAndThirteenGrantDeltasIndependentlyReconstructed=PASS');console.log('All44TypeScriptDraftModulesAnd108SourceManifest=UNCHANGED');console.log('TotalPrivateDefinitionsReviewed=16');console.log('Read56AndWrite63ApplicationProposals=NOT_APPLIED_BY_THIS_HELPER');console.log('PublicFixtureRowsAllowed=0');console.log('PrivateSyntheticControlRowsAllowed=1');console.log('ProtectedInputsSealedForRecheck='+protectedReferenceInputs.size);return p;
}
const PARENT_LOCK_TARGET=Object.freeze({lock_review_request_parent:['citation_review_requests','id'],lock_active_citation_access:['citizen_citation_access','citizen_id'],lock_owned_citizen_report:['citizen_reports','id'],lock_report_thread_parent:['citizen_report_threads','id'],lock_seen_message_report:['citizen_reports','id'],lock_seen_report_event:['citizen_reports','id'],lock_seen_review_access:['citizen_citation_access','citizen_id']});
function zeroUnknown(type){if(type==='uuid')return 'bbbbbbbb-0000-4000-8000-000000000001';if(type==='bigint')return '9223372036854775806';if(type==='integer')return '2147483646';zeroCheck(false,'ZERO_LOCAL_CONTRACT_FAILED');}
function zeroCall(helper,values,literal=false){
 zeroCheck(PARENT_HELPER_SPECS.some(s=>'private_beta.'+s.fn===helper.function)&&helper.inputTypes.length===values.length,'ZERO_LOCAL_CONTRACT_FAILED');
 const args=values.map((v,i)=>{const type=helper.inputTypes[i];zeroCheck(['uuid','bigint','integer'].includes(type),'ZERO_LOCAL_CONTRACT_FAILED');if(!literal)return '$'+(i+1)+'::'+type;if(v===null)return 'NULL::'+type;zeroCheck(v===zeroUnknown(type),'ZERO_LOCAL_CONTRACT_FAILED');return "'"+v+"'::"+type;});return helper.function+'('+args.join(',')+')';
}
function zeroDoBlock(helper,values){const call=zeroCall(helper,values,true);return 'DO $zero_parent$\nDECLARE empty_row record;\nBEGIN\n PERFORM 1 FROM '+call+";\n IF FOUND THEN RAISE EXCEPTION 'Unexpected nonempty PERFORM.' USING ERRCODE='P0001'; END IF;\n SELECT * INTO empty_row FROM "+call+";\n IF FOUND THEN RAISE EXCEPTION 'Unexpected nonempty INTO.' USING ERRCODE='P0001'; END IF;\nEND\n$zero_parent$ LANGUAGE plpgsql;";}
function directDmlTargetAllowed(sql){const text=candidateLeading(sql),m=/^(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?|MERGE\s+INTO)\s+(?:ONLY\s+)?([a-z_][a-z0-9_.]*)\b/i.exec(text);return !m||m[1]==='private_beta.deployment_context';}
function installZeroDirectDmlGuard(){const send=client.query.bind(client);client.query=function(sql,...args){zeroCheck(typeof sql==='string','ZERO_DIRECT_DML_FORBIDDEN');if(!directDmlTargetAllowed(sql)){zeroDirectDmlRefusals++;zeroCheck(false,'ZERO_DIRECT_DML_FORBIDDEN');}return send(sql,...args);};}
function zeroLocalSelfTests(){
 let count=0;const test=(ok)=>{zeroCheck(ok,'ZERO_LOCAL_CONTRACT_FAILED');count++;};
 test(Object.keys(PARENT_LOCK_TARGET).length===7&&PARENT_HELPER_SPECS.every(s=>PARENT_LOCK_TARGET[s.fn]));
 test(PARENT_LOCKER_ACCESS.filter(x=>x.update.length).length===4&&PARENT_LOCKER_ACCESS.filter(x=>!x.update.length).length===2);
 for(const spec of PARENT_HELPER_SPECS){const types=spec.args.map(a=>a[1]==='citizen_report_thread_messages'||a[1]==='citizen_report_status_events'?'bigint':'uuid'),helper={function:'private_beta.'+spec.fn,inputTypes:types};const values=types.map(zeroUnknown),sql=zeroDoBlock(helper,values);test(candidateStatements(sql).length===1&&!/\b(?:INSERT|UPDATE|DELETE|TRUNCATE|MERGE|EXECUTE)\b/i.test(sql));test(sql.includes('IF FOUND THEN')&&sql.split('IF FOUND THEN').length===3&&sql.includes('SELECT * INTO empty_row')&&!sql.includes('$1'));}
 test(directDmlTargetAllowed('UPDATE private_beta.deployment_context SET enabled=false'));
 test(directDmlTargetAllowed('INSERT INTO private_beta.deployment_context(singleton) VALUES(true)'));
 test(!directDmlTargetAllowed('INSERT INTO public.citizen_reports DEFAULT VALUES'));
 test(!directDmlTargetAllowed('UPDATE public.citizen_reports SET id=id'));
 test(!directDmlTargetAllowed('DELETE FROM public.citizen_reports'));
 test(!directDmlTargetAllowed('TRUNCATE TABLE public.citizen_reports'));
 test(!directDmlTargetAllowed('INSERT INTO citizen_reports DEFAULT VALUES'));
 test(!directDmlTargetAllowed('MERGE INTO public.citizen_reports USING x ON false WHEN MATCHED THEN DELETE'));
 test(directDmlTargetAllowed('SELECT 1 FROM public.citizen_reports'));
 console.log('ZeroPublicRowContractSelfTests='+count+' PASS');
}
async function zeroSetRole(role){zeroCheck([OWNER,RUNTIME,LOCKER].includes(role));await client.query('SET LOCAL ROLE NONE');await client.query('SET LOCAL ROLE '+role);}
async function verifyAllPublicEmpty(p,label){
 stage='ZERO_PUBLIC_COUNTS_'+label;await zeroSetRole(OWNER);for(const name of p.tables.keys()){zeroCheck(/^[a-z_][a-z0-9_]*$/.test(name));const q=await client.query('SELECT count(*)::text AS total FROM public.'+name);zeroCheck(q.rows.length===1&&q.rows[0].total==='0','ZERO_PUBLIC_ROWS_PRESENT');}await zeroSetRole(RUNTIME);console.log('All67PublicTablesEmpty='+label+' PASS');
}
async function setupZeroExtraPolicies(p){
 stage='ZERO_ADDITIONAL_LOCKER_POLICIES';await zeroSetRole(OWNER);const flags=await client.query(`SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname=ANY($1::text[]) ORDER BY c.relname`,[Array.from(p.tables.keys())]);
 zeroCheck(flags.rows.length===67&&flags.rows.every(r=>r.owner===OWNER&&!r.relforcerowsecurity));for(const row of flags.rows)p.parent.rlsBefore.set(row.relname,{enabled:row.relrowsecurity,forced:row.relforcerowsecurity});
 let added=0;const rules=p.parent.base.roleSpecificSqlReviewData.conditionalPoliciesWhenTableRlsEnabled;
 for(const rule of rules.slice(3)){zeroCheck(/^public\.[a-z_][a-z0-9_]*$/.test(rule.table));const before=p.parent.rlsBefore.get(rule.table.slice(7));zeroCheck(Boolean(before));if(before.enabled)for(const field of ['selectLocker','lockLocker'])if(rule[field]){zeroCheck(candidateStatements(rule[field]).length===1);await client.query(rule[field]);added++;}}
 await zeroSetRole(RUNTIME);console.log('AdditionalLockerOnlyPoliciesNeeded='+added);console.log('PublicRlsEnabledAndForcedFlags=UNCHANGED');
}
async function zeroPrivateCatalog(p){
 stage='ZERO_ALL_PRIVATE_CATALOG';const q=await client.query(`SELECT p.proname,p.prosrc,p.prosecdef,p.proconfig,p.provolatile,p.proparallel,p.proisstrict,p.proretset,p.pronargs,p.pronargdefaults,p.provariadic::text AS variadic,p.prokind,l.lanname,
 pg_catalog.pg_get_userbyid(p.proowner) AS owner,pg_catalog.to_json(p.proargnames) AS arg_names,pg_catalog.to_json(p.proargmodes) AS arg_modes,pg_catalog.to_json(p.proallargtypes) AS all_arg_types,
 pg_catalog.has_function_privilege($1,p.oid,'EXECUTE') AS runtime_execute,
 (SELECT count(*)::integer FROM pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE a.grantee=0 OR a.grantee NOT IN(p.proowner,$1::regrole) OR a.privilege_type<>'EXECUTE' OR a.is_grantable) AS unexpected_acl
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang WHERE n.nspname='private_beta' ORDER BY p.proname`,[RUNTIME]);
 console.log('PrivateCatalogObservedDefinitions='+q.rows.length);console.log('PrivateCatalogObservedDefiners='+q.rows.filter(r=>r.prosecdef).length);zeroCatalogAssert('EXPECTED_16_DEFINITIONS_15_DEFINERS',q.rows.length===16&&q.rows.filter(r=>r.prosecdef).length===15);
 for(const row of q.rows){const name='private_beta.'+row.proname,sql=p.parent.privateDefs.get(name),isGate=name==='private_beta.runtime_context_valid';stage='ZERO_PRIVATE_'+row.proname;
  zeroCatalogAssert(row.proname+'_EXPECTED_DEFINITION',Boolean(sql));
  zeroCatalogAssert(row.proname+'_BODY',row.prosrc===candidateBody(sql));
  zeroCatalogAssert(row.proname+'_SECURITY',row.prosecdef===!isGate);
  zeroCatalogAssert(row.proname+'_OWNER',row.owner===(isGate?OWNER:LOCKER));
  zeroCatalogAssert(row.proname+'_RUNTIME_EXECUTE',row.runtime_execute===true);
  zeroCatalogAssert(row.proname+'_NO_EXTRA_ACL',row.unexpected_acl===0);
  zeroCatalogAssert(row.proname+'_SEARCH_PATH',sameData(row.proconfig,['search_path=pg_catalog, pg_temp']));
  zeroCatalogAssert(row.proname+'_VOLATILITY',row.provolatile===(isGate?'s':'v'));
  const helper=p.parent.helpers.find(h=>h.function===name);if(!helper)continue;
  const spec=PARENT_HELPER_SPECS.find(s=>'private_beta.'+s.fn===name),expectedTypes=[];
  for(const arg of spec.args){const c=await client.query('SELECT a.atttypid::text AS type_oid,pg_catalog.format_type(a.atttypid,NULL) AS type_name FROM pg_catalog.pg_attribute a WHERE a.attrelid=$1::regclass AND a.attname=$2 AND a.attnum>0 AND NOT a.attisdropped',['public.'+arg[1],arg[2]]);zeroCatalogAssert(row.proname+'_ARG_'+(expectedTypes.length+1)+'_NATIVE_TYPE',c.rows.length===1&&c.rows[0].type_name===helper.inputTypes[expectedTypes.length]);expectedTypes.push(c.rows[0].type_oid);}
  for(const ret of spec.returns){if(ret[1]===null){const c=await client.query("SELECT 'integer'::regtype::oid::text AS type_oid");expectedTypes.push(c.rows[0].type_oid);}else{const c=await client.query('SELECT a.atttypid::text AS type_oid FROM pg_catalog.pg_attribute a WHERE a.attrelid=$1::regclass AND a.attname=$2 AND a.attnum>0 AND NOT a.attisdropped',['public.'+ret[1],ret[2]]);zeroCatalogAssert(row.proname+'_RETURN_'+ret[0]+'_COLUMN_TYPE',c.rows.length===1);expectedTypes.push(c.rows[0].type_oid);}}
  zeroCatalogAssert(row.proname+'_FLAGS',row.proparallel==='u'&&!row.proisstrict&&row.proretset&&row.pronargs===spec.args.length&&row.pronargdefaults===0&&row.variadic==='0'&&row.prokind==='f'&&row.lanname==='plpgsql');
  zeroCatalogAssert(row.proname+'_ARGUMENT_NAMES',sameData(row.arg_names,spec.args.map(a=>a[0]).concat(spec.returns.map(r=>r[0]))));
  zeroCatalogAssert(row.proname+'_ARGUMENT_MODES',sameData(row.arg_modes,spec.args.map(()=>'i').concat(spec.returns.map(()=>'t'))));
  zeroCatalogAssert(row.proname+'_ARGUMENT_AND_RETURN_TYPE_OIDS',Array.isArray(row.all_arg_types)&&sameData(row.all_arg_types.map(String),expectedTypes));
 }
 console.log('All16PrivateBodiesOwnersSearchPathsAndExecuteAcls=PASS');console.log('SevenParentHelperNativeInputAndOutputCatalogTypes=PASS');
}
// Revision 4: preserve the exact, already-pinned accident setup's column reads.
// This is an assertion correction, NOT a new grant proposal or permission change.
const ZERO_INHERITED_ACCIDENT_READS=Object.freeze({
 accident_weather_lookup:Object.freeze(['code','label','sort_order','active']),
 accident_road_condition_lookup:Object.freeze(['code','label','sort_order','active']),
 accident_lighting_lookup:Object.freeze(['code','label','sort_order','active'])
});
function zeroVerifyInheritedRuntimeGrantContract(p){
 stage='ZERO_LOCAL_INHERITED_ACCIDENT_READ_CONTRACT';
 const expected=Object.keys(ZERO_INHERITED_ACCIDENT_READS).map(t=>'GRANT SELECT('+ZERO_INHERITED_ACCIDENT_READS[t].join(',')+') ON TABLE public.'+t+' TO police_beta_runtime;');
 const actual=p.accident.sql.ownerSetup.filter(sql=>/\bTO\s+police_beta_runtime\s*;\s*$/.test(sql));
 checkpoint('EXACT_THREE_INHERITED_RUNTIME_COLUMN_GRANTS',sameData(actual.slice().sort(),expected.slice().sort()));
 checkpoint('NO_PARENT_TABLE_IN_INHERITED_RUNTIME_READ_SET',PARENT_LOCKER_ACCESS.every(s=>!Object.prototype.hasOwnProperty.call(ZERO_INHERITED_ACCIDENT_READS,s.table)));
 console.log('InheritedRuntimeAccidentReadGrantsIndependentlyMatched=THREE_EXACT_EXISTING_STATEMENTS');
 console.log('InheritedRuntimeReadColumns=code,label,sort_order,active_ONLY');
 console.log('NewRuntimeTableOrColumnGrantStatements=0');
}
function zeroRuntimePublicBoundaryChecks(rows,expectedTables){
 const checks=[],seen=new Set(),allowedNames=Object.keys(ZERO_INHERITED_ACCIDENT_READS),columns=new Map();
 for(const row of rows){
  const table=row.relname,column=row.attname,allowed=Object.prototype.hasOwnProperty.call(ZERO_INHERITED_ACCIDENT_READS,table)?ZERO_INHERITED_ACCIDENT_READS[table]:[];
  checks.push([table+'_EXPECTED_SOURCE_TABLE',expectedTables.includes(table),true]);
  const id=table+'.'+column;checks.push([table+'_'+column+'_UNIQUE_CATALOG_ROW',!seen.has(id),true]);seen.add(id);
  if(!columns.has(table))columns.set(table,new Set());columns.get(table).add(column);
  const read=allowed.includes(column),prefix=table+'_'+column;
  checks.push([prefix+'_RUNTIME_SELECT',row.runtime_select,read]);
  checks.push([prefix+'_DIRECT_RUNTIME_SELECT',row.runtime_direct_select,read]);
  checks.push([prefix+'_RUNTIME_INSERT',row.runtime_insert,false]);
  checks.push([prefix+'_RUNTIME_UPDATE',row.runtime_update,false]);
  checks.push([prefix+'_RUNTIME_REFERENCES',row.runtime_references,false]);
  checks.push([prefix+'_RUNTIME_GRANT_OPTION',row.runtime_grantable,false]);
  checks.push([prefix+'_RUNTIME_TABLE_LEVEL_ACCESS',row.runtime_table_level,false]);
 }
 checks.push(['PUBLIC_SOURCE_TABLE_COVERAGE',columns.size,expectedTables.length]);
 for(const table of expectedTables)checks.push([table+'_CATALOG_PRESENT',columns.has(table),true]);
 for(const table of allowedNames){checks.push([table+'_REVIEWED_TABLE_PRESENT',expectedTables.includes(table),true]);for(const column of ZERO_INHERITED_ACCIDENT_READS[table])checks.push([table+'_'+column+'_REVIEWED_COLUMN_PRESENT',Boolean(columns.get(table)&&columns.get(table).has(column)),true]);}
 const readable=[...new Set(rows.filter(r=>r.runtime_select===true).map(r=>r.relname))].sort();
 checks.push(['RUNTIME_READABLE_PUBLIC_TABLE_IDENTITIES',sameData(readable,allowedNames.slice().sort()),true]);
 return checks;
}
function zeroInheritedAccessRegressionSelfTests(){
 let count=0;const allowed=Object.keys(ZERO_INHERITED_ACCIDENT_READS),tables=allowed.concat(Array.from({length:64},(_,i)=>'other_public_'+i));
 const row=(table,column,read)=>({relname:table,attname:column,runtime_select:read,runtime_direct_select:read,runtime_insert:false,runtime_update:false,runtime_references:false,runtime_grantable:false,runtime_table_level:false});
 const base=tables.flatMap(table=>Object.prototype.hasOwnProperty.call(ZERO_INHERITED_ACCIDENT_READS,table)?ZERO_INHERITED_ACCIDENT_READS[table].map(c=>row(table,c,true)):['id','other_column'].map(c=>row(table,c,false)));
 const pass=rows=>zeroRuntimePublicBoundaryChecks(rows,tables).every(([,a,e])=>a===e),test=ok=>{zeroCheck(ok,'ZERO_LOCAL_CONTRACT_FAILED');count++;};
 test(pass(base));test(tables.length===67&&allowed.length===3&&base.filter(r=>r.runtime_select).length===12);
 for(const [field,value]of [['runtime_select',false],['runtime_direct_select',false],['runtime_insert',true],['runtime_update',true],['runtime_references',true],['runtime_grantable',true],['runtime_table_level',true],['runtime_select',null],['runtime_update',undefined]]){const changed=base.map(r=>({...r}));changed[0][field]=value;test(!pass(changed));}
 const outsider=base.findIndex(r=>!allowed.includes(r.relname));
 for(const field of ['runtime_select','runtime_direct_select','runtime_insert','runtime_update','runtime_references','runtime_grantable','runtime_table_level']){const changed=base.map(r=>({...r}));changed[outsider][field]=true;test(!pass(changed));}
 test(!pass([]));test(!pass(base.filter((r,i)=>i!==0)));test(!pass(base.concat({...base[0]})));
 test(!pass(base.concat(row(allowed[0],'unreviewed_extra_column',true))));
 test(!pass(base.concat(row('unreviewed_public_table','id',false))));
 const moved=base.map(r=>({...r,runtime_select:false,runtime_direct_select:false}));for(const table of tables.slice(3,6)){const r=moved.find(r=>r.relname===table);r.runtime_select=true;r.runtime_direct_select=true;}test(new Set(moved.filter(r=>r.runtime_select).map(r=>r.relname)).size===3&&!pass(moved));
 console.log('InheritedAccidentRuntimeReadRegressionSelfTests='+count+' PASS');
 console.log('CountOfThreeAloneNeverAccepted=PASS');console.log('WrongTablesExtraColumnsWritesTableGrantsAndGrantOptionsStillRefused=PASS');
}
async function zeroVerifyRuntimePublicAccess(p){
 stage='ZERO_PARENT_RUNTIME_PUBLIC_ACCESS';
 const q=await client.query(`SELECT c.relname,a.attname,
  pg_catalog.has_column_privilege($1::name,c.oid,a.attnum,'SELECT') AS runtime_select,
  pg_catalog.has_column_privilege($1::name,c.oid,a.attnum,'INSERT') AS runtime_insert,
  pg_catalog.has_column_privilege($1::name,c.oid,a.attnum,'UPDATE') AS runtime_update,
  pg_catalog.has_column_privilege($1::name,c.oid,a.attnum,'REFERENCES') AS runtime_references,
  pg_catalog.has_column_privilege($1::name,c.oid,a.attnum,'SELECT WITH GRANT OPTION,INSERT WITH GRANT OPTION,UPDATE WITH GRANT OPTION,REFERENCES WITH GRANT OPTION') AS runtime_grantable,
  pg_catalog.has_table_privilege($1::name,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS runtime_table_level,
  EXISTS(SELECT 1 FROM pg_catalog.aclexplode(a.attacl) acl WHERE acl.grantee=(SELECT oid FROM pg_catalog.pg_roles WHERE rolname=$1::name) AND acl.privilege_type='SELECT' AND NOT acl.is_grantable) AS runtime_direct_select
  FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid
  WHERE n.nspname='public' AND c.relname=ANY($2::text[]) AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped
  ORDER BY c.relname,a.attnum`,[RUNTIME,Array.from(p.tables.keys())]);
 zeroPrivilegeAssert(zeroRuntimePublicBoundaryChecks(q.rows,Array.from(p.tables.keys())));
 for(const table of Object.keys(ZERO_INHERITED_ACCIDENT_READS))console.log('InheritedRuntimeAccidentColumnRead=public.'+table+' Columns=code,label,sort_order,active PASS');
 console.log('RuntimeOther64PublicTableAndColumnPrivileges=ABSENT');console.log('RuntimePublicWritesTableLevelAccessAndGrantOptions=ABSENT');console.log('RuntimeAccidentReadSetup=INHERITED_PINNED_NOT_A_NEW_GRANT');
}

// Revision 3: diagnostic-only decomposition of the same fail-closed boundaries.
function zeroColumnBoundaryChecks(spec,rows){
 const checks=[['COLUMN_ROW_COVERAGE',rows.length>=spec.select.length,true]],names=new Set(rows.map(r=>r.attname));
 for(const name of spec.select)checks.push([name+'_EXPECTED_COLUMN_PRESENT',names.has(name),true]);
 for(const r of rows){
  checks.push([r.attname+'_LOCKER_SELECT',r.locker_select,spec.select.includes(r.attname)]);
  checks.push([r.attname+'_LOCKER_UPDATE',r.locker_update,spec.update.includes(r.attname)]);
  checks.push([r.attname+'_LOCKER_OTHER',r.locker_other,false]);
  checks.push([r.attname+'_LOCKER_GRANT_OPTION',r.locker_grantable,false]);
  checks.push([r.attname+'_LOCKER_SELECT_GRANT_OPTION',r.locker_select_grantable,false]);
  checks.push([r.attname+'_LOCKER_UPDATE_GRANT_OPTION',r.locker_update_grantable,false]);
  checks.push([r.attname+'_RUNTIME_ACCESS',r.runtime_access,false]);
 }
 return checks;
}
function zeroTableBoundaryChecks(rows,before){
 const checks=[['TABLE_CATALOG_ONE_ROW',rows.length,1],['RLS_BASELINE_PRESENT',Boolean(before),true]];if(rows.length!==1||!before)return checks;const r=rows[0];
 return checks.concat([['TABLE_OWNER_MATCHES',r.owner===OWNER,true],['RLS_ENABLED_UNCHANGED',r.relrowsecurity,before.enabled],['RLS_FORCED_UNCHANGED',r.relforcerowsecurity,before.forced],['LOCKER_TABLE_LEVEL_ACCESS',r.locker_table_level,false],['RUNTIME_TABLE_LEVEL_ACCESS',r.runtime_table_level,false]]);
}
function zeroPrivilegeAssert(checks){
 for(const [tag,actual,expected]of checks){
  zeroCatalogCheck=tag;
  if(actual!==expected){
   const safe=v=>v===null?'NULL':v===undefined?'MISSING':typeof v==='boolean'?String(v):Number.isSafeInteger(v)&&v>=-1&&v<=100000?String(v):'NON_BOOLEAN_OR_COUNT_VALUE';
   console.error('CatalogExpected='+safe(expected));console.error('CatalogObserved='+safe(actual));zeroCheck(false);
  }
  zeroCatalogCheck=null;
 }
}
function zeroColumnBoundaryRegressionSelfTests(){
 let count=0;const spec={select:['id','citizen_id'],update:['id']},row=(name,read=false,write=false)=>({attname:name,locker_select:read,locker_update:write,locker_other:false,locker_grantable:false,locker_select_grantable:false,locker_update_grantable:false,runtime_access:false}),base=[row('id',true,true),row('citizen_id',true),row('secret')];
 const pass=rows=>zeroColumnBoundaryChecks(spec,rows).every(([,a,e])=>a===e),test=ok=>{zeroCheck(ok,'ZERO_LOCAL_CONTRACT_FAILED');count++;};
 test(pass(base));
 for(const [index,field,value]of [[0,'locker_select',false],[2,'locker_select',true],[0,'locker_update',false],[2,'locker_update',true],[0,'locker_other',true],[0,'locker_grantable',true],[0,'locker_select_grantable',true],[0,'locker_update_grantable',true],[0,'runtime_access',true],[0,'locker_select',null],[0,'locker_update',undefined]]){const changed=base.map(r=>({...r}));changed[index][field]=value;test(!pass(changed));}
 test(!pass([]));test(!pass([row('unreviewed',true,true),row('citizen_id',true),row('secret')]));
 const before={enabled:false,forced:false},table={owner:OWNER,relrowsecurity:false,relforcerowsecurity:false,locker_table_level:false,runtime_table_level:false},tablePass=(rows,b=before)=>zeroTableBoundaryChecks(rows,b).every(([,a,e])=>a===e);
 test(tablePass([table]));for(const patch of [{owner:LOCKER},{relrowsecurity:true},{relforcerowsecurity:true},{locker_table_level:true},{runtime_table_level:true}])test(!tablePass([{...table,...patch}]));test(!tablePass([]));test(!tablePass([table],null));
 console.log('ColumnBoundaryDiagnosticRegressionSelfTests='+count+' PASS');console.log('MissingExtraGrantableAndRuntimeColumnAccessStillRefused=PASS');console.log('OwnerTableLevelAndRlsBoundariesStillRefusedOnMismatch=PASS');
}
async function zeroParentPrivileges(p){
 for(const spec of PARENT_LOCKER_ACCESS){
  stage='ZERO_PARENT_COLUMNS_'+spec.table;
  const q=await client.query(`SELECT a.attname,
   pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT') AS locker_select,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'UPDATE') AS locker_update,
   pg_catalog.has_column_privilege($1,c.oid,a.attnum,'INSERT,REFERENCES') AS locker_other,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT WITH GRANT OPTION,UPDATE WITH GRANT OPTION') AS locker_grantable,
   pg_catalog.has_column_privilege($1,c.oid,a.attnum,'SELECT WITH GRANT OPTION') AS locker_select_grantable,pg_catalog.has_column_privilege($1,c.oid,a.attnum,'UPDATE WITH GRANT OPTION') AS locker_update_grantable,
   pg_catalog.has_column_privilege($2,c.oid,a.attnum,'SELECT,INSERT,UPDATE,REFERENCES') AS runtime_access
   FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_class c ON c.oid=a.attrelid WHERE c.oid=$3::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum`,[LOCKER,RUNTIME,'public.'+spec.table]);
  zeroPrivilegeAssert(zeroColumnBoundaryChecks(spec,q.rows));
  stage='ZERO_PARENT_TABLE_'+spec.table;
  const t=await client.query(`SELECT c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner,
   pg_catalog.has_table_privilege($1,c.oid,'SELECT,UPDATE,INSERT,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS locker_table_level,
   pg_catalog.has_table_privilege($2,c.oid,'SELECT,UPDATE,INSERT,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS runtime_table_level
   FROM pg_catalog.pg_class c WHERE c.oid=$3::regclass`,[LOCKER,RUNTIME,'public.'+spec.table]);
  zeroPrivilegeAssert(zeroTableBoundaryChecks(t.rows,p.parent.rlsBefore.get(spec.table)));
  console.log('ParentSelectedColumnAndTableBoundary=public.'+spec.table+' PASS');
 }
 stage='ZERO_PARENT_LOCKER_ROLE_FLAGS';
 const locker=await client.query(`SELECT rolcanlogin,rolsuper,rolinherit,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls,rolconnlimit,
  pg_catalog.pg_has_role($2,$1,'MEMBER') AS runtime_member,pg_catalog.pg_has_role($2,$1,'SET') AS runtime_set_locker,
  pg_catalog.pg_has_role($1,$2,'MEMBER') AS locker_runtime_member,pg_catalog.pg_has_role($1,$3,'MEMBER') AS locker_owner_member,
  pg_catalog.has_schema_privilege($1,'private_beta','CREATE') AS locker_schema_create
  FROM pg_catalog.pg_roles WHERE rolname=$1`,[LOCKER,RUNTIME,OWNER]);
 zeroPrivilegeAssert([['LOCKER_ROLE_ONE_ROW',locker.rows.length,1]]);const r=locker.rows[0];
 zeroPrivilegeAssert([['LOCKER_CONNECTION_LIMIT',r.rolconnlimit,0]].concat(Object.entries(r).filter(([k])=>k!=='rolconnlimit').map(([k,v])=>[k+'_MUST_BE_FALSE',v,false])));
 await zeroVerifyRuntimePublicAccess(p);
 console.log('SixParentLockerSelectedColumnReadBoundaries=PASS');console.log('FourParentLockerKeyOnlyUpdateBoundaries=PASS');console.log('MessageAndStatusEventLockerUpdatePrivileges=ABSENT');console.log('RuntimePublicPrivilegeBoundary=THREE_INHERITED_ACCIDENT_COLUMN_READS_ONLY');console.log('LockerNonLoginRestrictedAndNoRuntimeSetPath=PASS');
}
async function zeroMutation(label,work,probe){
 stage='ZERO_MUTATION_'+label+'_SAVEPOINT';await client.query('SAVEPOINT zero_parent_mutation');try{await zeroSetRole(OWNER);stage='ZERO_MUTATION_'+label+'_WORK';await work();await zeroSetRole(RUNTIME);await probe();}finally{await client.query('ROLLBACK TO SAVEPOINT zero_parent_mutation');await client.query('RELEASE SAVEPOINT zero_parent_mutation');}
}
async function zeroResult(helper,label,values){stage='ZERO_RESULT_'+helper.function+'_'+label;const q=await client.query('SELECT * FROM '+zeroCall(helper,values),values);zeroCheck(q.rows.length===0&&q.rowCount===0&&sameData(q.fields.map(f=>f.name),PARENT_HELPER_SPECS.find(s=>'private_beta.'+s.fn===helper.function).returns.map(r=>r[0])),'ZERO_RESULT_MISMATCH');zeroResultCases++;console.log('ParentEmptyResultCase='+helper.function+'_'+label+' PASS');}
async function zeroFound(helper,label,values){stage='ZERO_FOUND_'+helper.function+'_'+label;await client.query(zeroDoBlock(helper,values));zeroFoundCases++;console.log('ParentEmptyPerformAndIntoCase='+helper.function+'_'+label+' PASS');}
async function runZeroParentCases(p){
 await zeroSetRole(RUNTIME);await zeroPrivateCatalog(p);await zeroParentPrivileges(p);await verifyAllPublicEmpty(p,'BEFORE_HELPER_CALLS');
 for(const h of p.parent.helpers){const unknown=h.inputTypes.map(zeroUnknown),nulls=h.inputTypes.map(()=>null);await expectDenied('PARENT_DEFAULT_DISABLED_'+h.function,'SELECT * FROM '+zeroCall(h,unknown),unknown);await expectDenied('PARENT_DEFAULT_DISABLED_NULL_'+h.function,'SELECT * FROM '+zeroCall(h,nulls),nulls);}
 await zeroSetRole(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=true');await zeroSetRole(RUNTIME);
 for(const h of p.parent.helpers){
  const unknown=h.inputTypes.map(zeroUnknown),nulls=h.inputTypes.map(()=>null),call='SELECT * FROM '+zeroCall(h,unknown),target=PARENT_LOCK_TARGET[h.function.slice('private_beta.'.length)];
  await zeroResult(h,'UNKNOWN_EMPTY',unknown);await zeroResult(h,'NULL_EMPTY',nulls);await zeroFound(h,'UNKNOWN_EMPTY',unknown);await zeroFound(h,'NULL_EMPTY',nulls);
  await zeroMutation(h.function+'_DISABLED',()=>client.query('UPDATE private_beta.deployment_context SET enabled=false'),()=>expectDenied('PARENT_REDISABLED_'+h.function,call,unknown));
  await zeroMutation(h.function+'_WRONG_BINDING',()=>client.query('UPDATE private_beta.deployment_context SET deployment_id=$1::uuid',[randomUUID()]),()=>expectDenied('PARENT_WRONG_BINDING_'+h.function,call,unknown));
  await zeroMutation(h.function+'_MISSING_CONTROL',()=>client.query('DELETE FROM private_beta.deployment_context'),()=>expectDenied('PARENT_MISSING_CONTROL_'+h.function,call,unknown));
  await zeroMutation(h.function+'_NO_CONTROL_SELECT',()=>client.query('REVOKE SELECT ON TABLE private_beta.deployment_context FROM police_beta_lookup_locker'),()=>expectDenied('PARENT_NO_LOCKER_CONTROL_SELECT_'+h.function,call,unknown));
  await zeroMutation(h.function+'_NO_LOCK_UPDATE',()=>client.query('REVOKE UPDATE('+target[1]+') ON TABLE public.'+target[0]+' FROM police_beta_lookup_locker'),()=>expectDenied('PARENT_WITHOUT_LOCKER_KEY_UPDATE_'+h.function,call,unknown));
  await zeroMutation(h.function+'_NO_LOCK_SELECT',()=>client.query('REVOKE SELECT('+target[1]+') ON TABLE public.'+target[0]+' FROM police_beta_lookup_locker'),()=>expectDenied('PARENT_WITHOUT_LOCKER_KEY_SELECT_'+h.function,call,unknown));
  stage='ZERO_EXECUTE_REVOKE_SAVEPOINT';await client.query('SAVEPOINT zero_parent_execute');try{await zeroSetRole(LOCKER);await client.query('REVOKE EXECUTE ON FUNCTION '+h.name+' FROM police_beta_runtime');await zeroSetRole(RUNTIME);await expectDenied('PARENT_WITHOUT_RUNTIME_EXECUTE_'+h.function,call,unknown);}finally{await client.query('ROLLBACK TO SAVEPOINT zero_parent_execute');await client.query('RELEASE SAVEPOINT zero_parent_execute');}
  await zeroSetRole(OWNER);await expectDenied('PARENT_TABLE_OWNER_NO_EXECUTE_'+h.function,call,unknown);await zeroSetRole(RUNTIME);await zeroResult(h,'AFTER_REVOCATION_RESTORATIONS_EMPTY',unknown);
 }
 const constraints=await currentControlConstraintCatalog();await expectControlConstraintRefusal('SYNTHETIC_FALSE','synthetic_data_only','UPDATE private_beta.deployment_context SET synthetic_data_only=false',constraints);await expectControlConstraintRefusal('PHOTOS_TRUE','photos_enabled','UPDATE private_beta.deployment_context SET photos_enabled=true',constraints);await zeroSetRole(RUNTIME);
 await zeroPrivateCatalog(p);await zeroParentPrivileges(p);await zeroSetRole(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=false');await zeroSetRole(RUNTIME);
 for(const h of p.parent.helpers){const args=h.inputTypes.map(zeroUnknown);await expectDenied('PARENT_FINAL_DISABLED_'+h.function,'SELECT * FROM '+zeroCall(h,args),args);}
 await verifyRoles();await verifyControlPrivileges(true);await controlRecord(p.deploymentId);await verifyAllPublicEmpty(p,'AFTER_ALL_CASES');await zeroSetRole(OWNER);await verifyCandidateDefinitions(p);await zeroSetRole(RUNTIME);
 zeroCheck(zeroResultCases===21&&zeroFoundCases===14&&controlConstraintDenials===2&&zeroDirectDmlRefusals===0,'ZERO_RESULT_MISMATCH');
 console.log('ParentEmptyResultCasesPassed='+zeroResultCases);console.log('ParentStandaloneEmptyPerformAndIntoCasesPassed='+zeroFoundCases);console.log('ParentStandaloneEmptyFoundAssertionsPassed='+(zeroFoundCases*2));console.log('ExpectedPermissionAndScopeDenialsIncludingBase='+denialCount);console.log('ExpectedProtectedControlCheckViolations='+controlConstraintDenials);console.log('PublicRowsCreated=0');console.log('SinglePrivateControlRowRestoredDisabled=PASS');console.log('SuccessfulParentRowsIndividualTupleLocksAndBusinessTriggers=NOT_TESTED');
}
async function main(){
 console.log('SUPABASE PARENT LOCK ZERO-ROW ROLLBACK: pinned SQL, seven new helpers, NO PUBLIC ROWS; never an installer.');console.log('ParentZeroRollbackRevision=4_PINNED_ACCIDENT_LOOKUP_READ_BOUNDARY');
 const local=process.argv.length===3&&process.argv[2]==='--local-review-only';zeroCheck(process.platform==='win32'&&(local||(process.argv.length===5&&process.argv[2]==='--zero-public-row-rollback-only'&&process.argv[3]==='--ca-file'&&path.isAbsolute(process.argv[4]))),'EXPLICIT_MODE_REQUIRED');stage='ZERO_LOCAL_SELF_TESTS';localRehearsalSelfTests();parentPreviewSelfTests();zeroLocalSelfTests();zeroColumnBoundaryRegressionSelfTests();zeroInheritedAccessRegressionSelfTests();await zeroInstallWorkflowSelfTests();const prepared=readParentCandidate();zeroInstallDefinitionCoverage(prepared);zeroVerifyInheritedRuntimeGrantContract(prepared);recheckReferenceInputs(prepared);checkpointCheck=null;
 if(local){console.log('SUPABASE_PARENT_LOCK_ZERO_ROW_LOCAL_REVIEW_PASSED');console.log('PreviousFixtureProgramsOrApplicationModulesExecuted=false');console.log('PostgresDriverLoaded=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('FilesSourceProbeOrReviewModified=false');console.log('SqlOrGrantsApplied=false');console.log('PublicFixtureRowsAllowed=0');console.log('SqlCompilationNativePrivilegesAndEmptyHelperCases=NOT_TESTED');console.log('BetaDeploymentReady=false');return;}
 zeroCheck(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'&&!process.env.PGOPTIONS,'TLS_BYPASS_DETECTED');stage='CA_FILE';const ca=loadCa(process.argv[4]);stage='PASSWORD_INPUT';let password=await readPassword();Client=require('pg').Client;stage='CONNECT';client=new Client({...TARGET,password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,application_name:'police-beta-parent-zero-rollback'});password=undefined;client.on('error',()=>{});client.on('notice',recordNotice);await client.connect();currentIssue(client.connection?.stream?.encrypted===true&&client.connection.stream.authorized===true,'CURRENT_TLS_NOT_CONFIRMED');installZeroDirectDmlGuard();console.log('CertificateVerifyingTlsAndExpectedHostname=PASS');stage='ZERO_TARGET_PREFLIGHT';console.log('TargetPostgreSQL='+await preflight());await candidateDependencies(prepared);await rosterUnusedRole();beforeState=await fingerprint();console.log('ExpectedEmptyTargetExtensionsAndThreeUnusedRoleNames=PASS');
 let operationError,failedStage;try{stage='BEGIN_ZERO_PUBLIC_ROW_ROLLBACK';await client.query('BEGIN');inTransaction=true;await client.query("SET LOCAL lock_timeout='3s'");await client.query("SET LOCAL statement_timeout='20s'");await client.query("SET LOCAL idle_in_transaction_session_timeout='60s'");await client.query('SET LOCAL row_security=on');await performRehearsal();await zeroPrepareCandidate(prepared);}catch(error){operationError=error;failedStage=stage;}
 stage='ZERO_OUTER_ROLLBACK';try{const result=await client.query('ROLLBACK');zeroCheck(result.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;}catch{zeroCheck(false,'ROLLBACK_NOT_CONFIRMED');}console.log('RollbackAcknowledged=true');
 stage='ZERO_POST_ROLLBACK_VERIFICATION';zeroCheck(await fingerprint()===beforeState,'CATALOG_NOT_RESTORED');await preflight();await candidateDependencies(prepared);await rosterUnusedRole();recheckReferenceInputs(prepared);console.log('ReviewedRolesMembershipsAclsCatalogAndExtensionsRestored=PASS');console.log('AllThreeTemporaryBetaRolesAbsentAfterRollback=true');console.log('PrivateBetaSchemaAbsentAfterRollback=true');console.log('PublicApplicationTablesAfterRollback=0');if(operationError){stage=failedStage;throw operationError;}
 console.log('DiagnosticNoticeCount='+noticeCount);printNoticeMetadata();zeroPassed=true;console.log('CurrentPublicSqlAndSixteenPrivateDefinitionsRecreatedThenRolledBack=true');console.log('PublicFixtureRowsCreated=0');console.log('PrivateControlRowsCreatedThenRolledBack=1');console.log('CandidateSchemaRolesPoliciesGrantsAndBtreeGistRetained=false');console.log('Read56AndWrite63ApplicationProposalsApplied=false');console.log('HistoryAccessBindingAndOtherReadAnnotations=STILL_UNRESOLVED');console.log('RealRuntimeLoginAndAuthenticatedSessionIsolation=NOT_TESTED');console.log('SetRoleFromAdministrativeSession=NOT_A_RUNTIME_LOGIN_OR_ESCALATION_PROOF');console.log('ActualTriggerPathsActorChecksSuccessfulOutcomesAndReplay=NOT_TESTED');console.log('SuccessfulParentRowAndCrossSessionContention=NOT_TESTED');console.log('GlobalSecurityDefinerAndPrivilegeAudit=NOT_PERFORMED');console.log('AccountsPasswordsOperationalOrLookupRowsCreated=false');console.log('FilesEnvSourceProbeReviewOrCertificateModified=false');console.log('GitOrRenderActionsPerformed=false');console.log('ServerLogsStatisticsAndOidCounters=NOT_ROLLED_BACK');console.log('BetaDeploymentReady=false');
}
void main().catch(error=>{
 process.exitCode=1;const code=error&&typeof error.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(error.code)?error.code:'NOT_REPORTED';const issue=error&&Object.prototype.hasOwnProperty.call(ZERO_ISSUES,error.safeIssue)?error.safeIssue:(error&&Object.prototype.hasOwnProperty.call(CURRENT_ISSUES,error.safeIssue)?error.safeIssue:(error&&Object.prototype.hasOwnProperty.call(ISSUES,error.safeIssue)?error.safeIssue:'REHEARSAL_FAILED'));
 console.error('SUPABASE_PARENT_LOCK_ZERO_ROW_REHEARSAL_STOPPED');console.error('Stage='+stage);console.error('FailureCode='+code);console.error('SafeIssue='+issue);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(zeroCatalogCheck)console.error('CatalogCheck='+zeroCatalogCheck);if(error instanceof ReferenceError)console.error('HelperImplementationFault=REFERENCE_ERROR');else if(error instanceof TypeError)console.error('HelperImplementationFault=TYPE_ERROR');printNoticeMetadata();console.error(ZERO_ISSUES[issue]||CURRENT_ISSUES[issue]||ISSUES[issue]);console.error('Do not rerun, delete roles/objects, broaden grants, edit hashes, or disable TLS/RLS.');console.error('Share only status lines, not raw database errors or credentials.');
}).finally(async()=>{
 if(client){if(inTransaction){try{const r=await client.query('ROLLBACK');inTransaction=false;console.error('FinalRollbackAcknowledged='+(r.command==='ROLLBACK'));}catch{console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}console.error('FinalCatalogRestoration=NOT_VERIFIED_STOP');}try{await client.end();console.log('StandaloneConnectionClosed=true');if(zeroPassed)console.log('SUPABASE_PARENT_LOCK_ZERO_ROW_ROLLBACK_REHEARSAL_PASSED');}catch{process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}}
});
