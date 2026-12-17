// Save as Backend/src/tests/supabaseLookupLockRollbackRehearsal.js.
// SYNTAX CHECK FIRST. Live mode: --lookup-lock-rollback-only --ca-file <absolute CA>.
// Password arrives only on stdin through the separate masked PowerShell wrapper.
//
// APPROVED SCOPE: one rollback-only transaction in the pinned Supabase project.
// Three NEW NON-LOGIN roles, private_beta schema, one disabled deployment-control
// record, one synthetic lookup row and ONE fixed SECURITY DEFINER lookup helper.
// NO application schema/data imports, SQL candidate loading, accounts, real
// records, login passwords, public-table changes, extensions or source/.env edits.
// The sole control record is enabled only during the approved fixture probes.
//
// Runtime has SELECT but NO table/column UPDATE. Locker gets SELECT and UPDATE
// on ONLY fixture.code, so its FIXED function can SELECT ... FOR SHARE. Locker
// is not table/schema owner, cannot log in, has no parent role, and is not granted
// to runtime. Helper contains no dynamic SQL or write commands. PUBLIC execute
// is revoked, fixed private schema names are used, and search_path is pinned.
// The lookup fixture deliberately has NO RLS: runtime write denial here is ACL-
// based, not a row-filter side effect. Deployment control DOES have forced RLS.
//
// SET ROLE does not change SESSION_USER (still postgres). Actual runtime login,
// authenticated session escalation, cross-session contention/lock lifetime,
// full provider privilege audit and production suitability are NOT proven.
// Success means fixture execution and checked permissions/rollback only.
// A created/uncommitted fixture cannot provide a realistic second-session test.
//
// No COMMIT path, automatic retries, DROP cleanup, TLS bypass, broad existing-role
// grants or RLS disabling. Expected errors use savepoints. Pause other schema,
// role and database changes. On any failure stop and share sanitized status only.
// Provider logs/statistics/OID counters are NOT rolled back.
'use strict';
const {Client}=require('pg');
const fs=require('node:fs');
const path=require('node:path');
const {TextDecoder}=require('node:util');
const {X509Certificate,createHash,randomUUID}=require('node:crypto');
const TARGET=Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,
  database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const OWNER='police_beta_owner',RUNTIME='police_beta_runtime',LOCKER='police_beta_lookup_locker';
const ROLES=Object.freeze([OWNER,RUNTIME,LOCKER]);
const ISSUES=Object.freeze({
  EXPLICIT_MODE_REQUIRED:'Use the documented rollback-only command after syntax checking.',
  TLS_BYPASS_DETECTED:'Do not disable TLS verification.',
  CA_FILE_INVALID:'Use the valid single CA downloaded from the authenticated Supabase dashboard.',
  PASSWORD_INPUT_INVALID:'Enter only the database password at the masked prompt.',
  TARGET_STATE_CHANGED:'Target identity/version, empty-public-table state, role names or private schema differ from the expected unused beta boundary.',
  CONCURRENT_REHEARSAL:'Another cooperating rehearsal holds the test lock. Do not retry automatically.',
  ROLE_BOUNDARY_FAILED:'Role attributes, membership, SET paths or schema/database CREATE privileges are unexpected.',
  FIXTURE_ACL_FAILED:'Private fixture/control privileges or RLS policy boundaries differ from the restricted test design.',
  FUNCTION_BOUNDARY_FAILED:'Function body, owner, ACL, volatility or pinned search path differs from the fixed helper.',
  FIXTURE_RESULT_FAILED:'The synthetic fixture result or final disabled control state is unexpected.',
  EXPECTED_DENIAL_NOT_CONFIRMED:'A negative probe was not denied with SQLSTATE 42501. Its savepoint is rolled back before stopping.',
  ROLLBACK_NOT_CONFIRMED:'Rollback was not acknowledged. Stop; do not assume target state.',
  CATALOG_NOT_RESTORED:'The checked catalogs differ from the starting state. Stop; do not delete objects or repair grants.',
  REHEARSAL_FAILED:'A rehearsal stage failed. Share only sanitized status, never raw errors, SQL or credentials.'
});
let stage='INPUT',client,inTransaction=false,beforeState,denials=0,positiveCases=0,noticeCount=0;
function need(ok,issue){if(!ok){const e=new Error('LOOKUP_LOCK_REHEARSAL_REFUSED');e.safeIssue=issue;throw e;}}
function loadCa(filename){
  let fd;
  try{
    const named=fs.lstatSync(filename);
    need(named.isFile()&&!named.isSymbolicLink()&&named.size>0&&named.size<=65536,'CA_FILE_INVALID');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'CA_FILE_INVALID');
    const buffer=Buffer.alloc(65537);let used=0;
    while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    need(used===opened.size&&used<=65536&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'CA_FILE_INVALID');
    const caBytes=Buffer.from(buffer.subarray(0,used));
    const text=new TextDecoder('utf-8',{fatal:true}).decode(caBytes).trim();
    need(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)
      &&(text.match(/-----BEGIN CERTIFICATE-----/g)||[]).length===1&&!text.includes('PRIVATE KEY'),'CA_FILE_INVALID');
    const certificate=new X509Certificate(text),now=Date.now();
    need(certificate.ca&&now>=Date.parse(certificate.validFrom)&&now<=Date.parse(certificate.validTo),'CA_FILE_INVALID');
    return caBytes;
  }catch{need(false,'CA_FILE_INVALID');}finally{if(fd!==undefined)fs.closeSync(fd);}
}
async function readPassword(){
  need(!process.stdin.isTTY,'PASSWORD_INPUT_INVALID');const chunks=[];let size=0,combined;
  try{
    for await(const part of process.stdin){const bytes=Buffer.isBuffer(part)?part:Buffer.from(part,'utf8');chunks.push(bytes);size+=bytes.length;need(size<=16384,'PASSWORD_INPUT_INVALID');}
    combined=Buffer.concat(chunks);let value;
    try{value=new TextDecoder('utf-8',{fatal:true}).decode(combined).replace(/\r?\n$/,'');}catch{need(false,'PASSWORD_INPUT_INVALID');}
    need(value.length>0&&value.length<=4096&&!/[\r\n\x00]/.test(value),'PASSWORD_INPUT_INVALID');return value;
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
async function fingerprint(){const q=await client.query(SNAPSHOT_SQL);need(q.rows.length===1&&q.rows[0].state,'CATALOG_NOT_RESTORED');return createHash('sha256').update(JSON.stringify(q.rows[0].state)).digest('hex');}
async function preflight(){
  const q=await client.query(`SELECT current_database() AS database_name,current_user::text AS current_role,session_user::text AS session_role,
    current_setting('server_version') AS server_version,current_setting('server_version_num') AS version_number,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_tables WHERE schemaname='public') AS public_tables,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[])) AS existing_roles,
    to_regnamespace('private_beta') IS NULL AS private_absent,
    EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=current_user AND (rolcreaterole OR rolsuper)) AS can_create_roles`,[ROLES]);
  const r=q.rows[0];need(q.rows.length===1&&r.database_name==='postgres'&&r.current_role==='postgres'&&r.session_role==='postgres'
    &&Number(r.version_number)>=170000&&Number(r.version_number)<180000&&r.public_tables===0
    &&r.existing_roles===0&&r.private_absent===true&&r.can_create_roles===true,'TARGET_STATE_CHANGED');return r.server_version;
}
async function role(name){need(name==='NONE'||ROLES.includes(name),'ROLE_BOUNDARY_FAILED');await client.query('SET LOCAL ROLE '+name);}
async function denied(label,sql,values){
  stage='DENIAL_'+label;await client.query('SAVEPOINT denial_probe');let error;
  try{await client.query(sql,values);}catch(e){error=e;}
  await client.query('ROLLBACK TO SAVEPOINT denial_probe');await client.query('RELEASE SAVEPOINT denial_probe');
  need(error&&error.code==='42501','EXPECTED_DENIAL_NOT_CONFIRMED');denials++;console.log('Denied='+label+' SQLSTATE_42501');
}
async function verifyRoles(){
  const q=await client.query(`SELECT r.rolname,r.rolcanlogin,r.rolsuper,r.rolcreaterole,r.rolcreatedb,r.rolreplication,r.rolbypassrls,r.rolinherit,r.rolconnlimit,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_auth_members m WHERE m.member=r.oid) AS parents,
    pg_catalog.pg_has_role(r.oid,$2::name,'SET') AS can_set_admin,
    pg_catalog.has_database_privilege(r.oid,current_database(),'CREATE') AS database_create,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_namespace n WHERE n.nspname NOT LIKE 'pg_temp_%'
      AND n.nspname NOT LIKE 'pg_toast_temp_%' AND pg_catalog.has_schema_privilege(r.oid,n.oid,'CREATE')) AS schema_create
    FROM pg_catalog.pg_roles r WHERE r.rolname=ANY($1::text[]) ORDER BY r.rolname`,[ROLES,'postgres']);
  need(q.rows.length===3&&q.rows.every(r=>ROLES.includes(r.rolname)&&!r.rolcanlogin&&!r.rolsuper&&!r.rolcreaterole&&!r.rolcreatedb
    &&!r.rolreplication&&!r.rolbypassrls&&!r.rolinherit&&r.rolconnlimit===0&&r.parents===0&&r.can_set_admin===false
    &&(r.rolname===OWNER||(r.database_create===false&&r.schema_create===0))),'ROLE_BOUNDARY_FAILED');
  const paths=await client.query(`SELECT pg_catalog.pg_has_role($1::name,$2::name,'SET') AS runtime_set_owner,
    pg_catalog.pg_has_role($1::name,$3::name,'SET') AS runtime_set_locker,
    pg_catalog.pg_has_role($3::name,$2::name,'SET') AS locker_set_owner`,[RUNTIME,OWNER,LOCKER]);
  need(paths.rows.length===1&&Object.values(paths.rows[0]).every(v=>v===false),'ROLE_BOUNDARY_FAILED');
  console.log('ThreeTemporaryRolesNonLoginRestrictedAndNoParentMembership=PASS');
  console.log('CatalogRuntimeHasNoOwnerLockerOrAdminSetPath=PASS');
}
async function verifyAcl(expectedBody){
  const q=await client.query(`SELECT
    pg_catalog.has_table_privilege($1::name,'private_beta.lookup_lock_fixture','SELECT') AS runtime_select,
    pg_catalog.has_table_privilege($1::name,'private_beta.lookup_lock_fixture','INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS runtime_table_write,
    pg_catalog.has_any_column_privilege($1::name,'private_beta.lookup_lock_fixture','INSERT,UPDATE,REFERENCES') AS runtime_column_write,
    pg_catalog.has_table_privilege($1::name,'private_beta.lookup_lock_fixture','SELECT WITH GRANT OPTION') AS runtime_grantable,
    pg_catalog.has_table_privilege($3::name,'private_beta.lookup_lock_fixture','SELECT') AS locker_select,
    pg_catalog.has_table_privilege($3::name,'private_beta.lookup_lock_fixture','INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS locker_table_write,
    pg_catalog.has_column_privilege($3::name,'private_beta.lookup_lock_fixture','code','UPDATE') AS locker_code_update,
    pg_catalog.has_column_privilege($3::name,'private_beta.lookup_lock_fixture','label','UPDATE') AS locker_label_update,
    pg_catalog.has_column_privilege($3::name,'private_beta.lookup_lock_fixture','active','UPDATE') AS locker_active_update,
    pg_catalog.has_table_privilege($1::name,'private_beta.deployment_context','SELECT') AS runtime_control_select,
    pg_catalog.has_table_privilege($3::name,'private_beta.deployment_context','SELECT') AS locker_control_select,
    pg_catalog.has_table_privilege($1::name,'private_beta.deployment_context','INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS runtime_control_write,
    pg_catalog.has_table_privilege($3::name,'private_beta.deployment_context','INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') AS locker_control_write,
    pg_catalog.has_any_column_privilege($1::name,'private_beta.deployment_context','INSERT,UPDATE,REFERENCES') AS runtime_control_column_write,
    pg_catalog.has_any_column_privilege($3::name,'private_beta.deployment_context','INSERT,UPDATE,REFERENCES') AS locker_control_column_write,
    pg_catalog.has_function_privilege($1::name,'private_beta.lock_lookup_fixture(text)','EXECUTE') AS runtime_execute,
    pg_catalog.has_function_privilege($1::name,'private_beta.lock_lookup_fixture(text)','EXECUTE WITH GRANT OPTION') AS runtime_execute_grantable,
    (SELECT relowner=$2::regrole AND NOT relrowsecurity FROM pg_catalog.pg_class WHERE oid='private_beta.lookup_lock_fixture'::regclass) AS lookup_owner_and_no_rls,
    (SELECT relowner=$2::regrole AND relrowsecurity AND relforcerowsecurity FROM pg_catalog.pg_class WHERE oid='private_beta.deployment_context'::regclass) AS control_owner_and_forced_rls,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_policy WHERE polrelid='private_beta.deployment_context'::regclass) AS control_policies,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_namespace n CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a WHERE n.nspname='private_beta' AND a.grantee NOT IN ($1::regrole,$2::regrole,$3::regrole)) AS unexpected_schema_grantees,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_class c CROSS JOIN LATERAL pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) a WHERE c.oid IN ('private_beta.deployment_context'::regclass,'private_beta.lookup_lock_fixture'::regclass) AND a.grantee NOT IN ($1::regrole,$2::regrole,$3::regrole)) AS unexpected_table_grantees,
    (SELECT COUNT(*)::integer FROM pg_catalog.pg_attribute at CROSS JOIN LATERAL pg_catalog.aclexplode(at.attacl) a WHERE at.attrelid IN ('private_beta.deployment_context'::regclass,'private_beta.lookup_lock_fixture'::regclass) AND a.grantee<>$3::regrole) AS unexpected_column_grantees`,[RUNTIME,OWNER,LOCKER]);
  const r=q.rows[0];
  const trueFields=['runtime_select','locker_select','locker_code_update','runtime_control_select','locker_control_select',
    'runtime_execute','lookup_owner_and_no_rls','control_owner_and_forced_rls'];
  const falseFields=['runtime_table_write','runtime_column_write','runtime_grantable','locker_table_write','locker_label_update',
    'locker_active_update','runtime_control_write','locker_control_write','runtime_control_column_write','locker_control_column_write','runtime_execute_grantable'];
  need(q.rows.length===1&&trueFields.every(k=>r[k]===true)&&falseFields.every(k=>r[k]===false)
    &&r.control_policies===3&&r.unexpected_schema_grantees===0&&r.unexpected_table_grantees===0&&r.unexpected_column_grantees===0,'FIXTURE_ACL_FAILED');
  const f=await client.query(`SELECT p.prosrc,p.proowner=$2::regrole AS intended_owner,p.prosecdef,p.provolatile,p.proparallel,p.proisstrict,p.proconfig,
    (SELECT COUNT(*)::integer FROM pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) a WHERE a.grantee NOT IN ($1::regrole,$2::regrole)) AS unexpected_grantees
    FROM pg_catalog.pg_proc p WHERE p.oid='private_beta.lock_lookup_fixture(text)'::regprocedure`,[RUNTIME,LOCKER]);
  const fn=f.rows[0];need(f.rows.length===1&&fn.prosrc===expectedBody&&fn.intended_owner===true&&fn.prosecdef===true
    &&fn.provolatile==='v'&&fn.proparallel==='u'&&fn.proisstrict===false&&fn.unexpected_grantees===0
    &&Array.isArray(fn.proconfig)&&fn.proconfig.length===1&&fn.proconfig[0].replace(/\s/g,'')==='search_path=pg_catalog,pg_temp','FUNCTION_BOUNDARY_FAILED');
  console.log('RuntimeFixtureAccess=SELECT_ONLY_NO_COLUMN_UPDATE');
  console.log('LockerFixtureAccess=SELECT_AND_UPDATE_CODE_ONLY');
  console.log('ControlForcedRlsAndBothRuntimeLockerReadOnly=PASS');
  console.log('FixedDefinerBodyOwnerAclAndSearchPath=PASS');
  console.log('PublicOrUnexpectedFunctionExecuteGrants=NONE');
}
async function verifyFixture(binding,expectedEnabled=false){
  const fixture=await client.query('SELECT code,label,active FROM private_beta.lookup_lock_fixture');
  need(fixture.rows.length===1&&fixture.rows[0].code==='LOOKUP_DEMO'&&fixture.rows[0].label==='SYNTHETIC LOCK FIXTURE'&&fixture.rows[0].active===true,'FIXTURE_RESULT_FAILED');
  const context=await client.query(`SELECT deployment_id::text,deployment_scope,schema_version,synthetic_data_only,enabled,backup_tests_enabled,photos_enabled
    FROM private_beta.deployment_context WHERE singleton IS TRUE`);
  const r=context.rows[0];need(context.rows.length===1&&r.deployment_id===binding&&r.deployment_scope==='PRIVATE_SYNTHETIC_BETA'
    &&r.schema_version===1&&r.synthetic_data_only===true&&r.enabled===expectedEnabled&&r.backup_tests_enabled===false&&r.photos_enabled===false,'FIXTURE_RESULT_FAILED');
}
async function helperCase(label,key='LOOKUP_DEMO',expectedRows=1){
  stage='HELPER_'+label;const q=await client.query('SELECT code,label,active FROM private_beta.lock_lookup_fixture($1::text)',[key]);
  need(q.rows.length===expectedRows&&(expectedRows===0||(q.rows[0].code==='LOOKUP_DEMO'&&q.rows[0].label==='SYNTHETIC LOCK FIXTURE'&&q.rows[0].active===true)),'FIXTURE_RESULT_FAILED');
  positiveCases++;console.log('FixedHelperCase='+label+' PASS');
}
async function alteredFixture(label,actor,sql,values,probe){
  await client.query('SAVEPOINT altered_fixture');await role(actor);await client.query(sql,values);
  await role(RUNTIME);await probe();
  await client.query('ROLLBACK TO SAVEPOINT altered_fixture');await client.query('RELEASE SAVEPOINT altered_fixture');
  console.log('TemporaryMutationRestored='+label);
}
async function rehearse(){
  stage='TRANSACTION_LOCK';const lock=await client.query("SELECT pg_try_advisory_xact_lock(hashtextextended('police-beta-permission-rehearsal-v1',0)) AS acquired");
  need(lock.rows[0]?.acquired===true,'CONCURRENT_REHEARSAL');await preflight();
  stage='NONLOGIN_ROLES';
  for(const name of ROLES){
    await client.query('CREATE ROLE '+name+' NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT CONNECTION LIMIT 0 PASSWORD NULL');
    await client.query('GRANT '+name+' TO postgres WITH SET TRUE');
    await client.query('GRANT '+name+' TO postgres WITH INHERIT FALSE');
  }
  stage='PRIVATE_FIXTURES';await client.query('CREATE SCHEMA private_beta AUTHORIZATION police_beta_owner');await role(OWNER);
  await client.query('REVOKE ALL ON SCHEMA private_beta FROM PUBLIC');
  await client.query(`CREATE TABLE private_beta.deployment_context(
    singleton boolean PRIMARY KEY CHECK(singleton IS TRUE),
    deployment_id uuid NOT NULL CHECK(deployment_id<>'00000000-0000-0000-0000-000000000000'::uuid),
    deployment_scope text NOT NULL CHECK(deployment_scope='PRIVATE_SYNTHETIC_BETA'),
    schema_version integer NOT NULL CHECK(schema_version=1),synthetic_data_only boolean NOT NULL CHECK(synthetic_data_only IS TRUE),
    enabled boolean NOT NULL DEFAULT false,backup_tests_enabled boolean NOT NULL DEFAULT false,
    photos_enabled boolean NOT NULL DEFAULT false CHECK(photos_enabled IS FALSE))`);
  await client.query(`CREATE TABLE private_beta.lookup_lock_fixture(
    code text PRIMARY KEY CHECK(char_length(code) BETWEEN 1 AND 32),label text NOT NULL,active boolean NOT NULL)`);
  await client.query('REVOKE ALL ON TABLE private_beta.deployment_context,private_beta.lookup_lock_fixture FROM PUBLIC');
  const binding=randomUUID();
  await client.query(`INSERT INTO private_beta.deployment_context(singleton,deployment_id,deployment_scope,schema_version,synthetic_data_only)
    VALUES(true,$1::uuid,'PRIVATE_SYNTHETIC_BETA',1,true)`,[binding]);
  await client.query("INSERT INTO private_beta.lookup_lock_fixture(code,label,active) VALUES('LOOKUP_DEMO','SYNTHETIC LOCK FIXTURE',true)");
  await client.query('GRANT USAGE ON SCHEMA private_beta TO police_beta_runtime,police_beta_lookup_locker');
  await client.query('GRANT SELECT ON TABLE private_beta.deployment_context,private_beta.lookup_lock_fixture TO police_beta_runtime,police_beta_lookup_locker');
  await client.query('GRANT UPDATE(code) ON TABLE private_beta.lookup_lock_fixture TO police_beta_lookup_locker');
  await client.query('ALTER TABLE private_beta.deployment_context ENABLE ROW LEVEL SECURITY');
  await client.query('ALTER TABLE private_beta.deployment_context FORCE ROW LEVEL SECURITY');
  await client.query('CREATE POLICY context_owner_maintenance ON private_beta.deployment_context FOR ALL TO police_beta_owner USING(true) WITH CHECK(true)');
  await client.query('CREATE POLICY context_runtime_read ON private_beta.deployment_context FOR SELECT TO police_beta_runtime USING(singleton IS TRUE)');
  await client.query('CREATE POLICY context_locker_read ON private_beta.deployment_context FOR SELECT TO police_beta_lookup_locker USING(singleton IS TRUE)');
  await client.query('GRANT CREATE ON SCHEMA private_beta TO police_beta_lookup_locker');
  const body=`
BEGIN
 IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'
    OR p_code IS NULL OR char_length(p_code)<1 OR char_length(p_code)>32
    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(
      d.singleton IS TRUE AND d.deployment_id='${binding}'::uuid
      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1
      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE
      AND d.backup_tests_enabled IS FALSE AND d.photos_enabled IS FALSE
    ),false) FROM private_beta.deployment_context d),false) THEN
   RAISE EXCEPTION 'Reviewed synthetic lookup lock scope unavailable.' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT l.code,l.label,l.active
   FROM private_beta.lookup_lock_fixture l
   WHERE l.code=p_code AND l.active IS TRUE FOR SHARE OF l;
END
`;
  need(body.includes('FOR SHARE OF l')&&!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body),'FUNCTION_BOUNDARY_FAILED');
  stage='FIXED_DEFINER_HELPER';await role(LOCKER);
  await client.query('ALTER DEFAULT PRIVILEGES FOR ROLE police_beta_lookup_locker REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC');
  await client.query(`CREATE FUNCTION private_beta.lock_lookup_fixture(p_code text)
    RETURNS TABLE(code text,label text,active boolean)
    LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT
    SET search_path=pg_catalog,pg_temp AS $lookup_lock$${body}$lookup_lock$`);
  await client.query('REVOKE ALL ON FUNCTION private_beta.lock_lookup_fixture(text) FROM PUBLIC');
  await client.query('GRANT EXECUTE ON FUNCTION private_beta.lock_lookup_fixture(text) TO police_beta_runtime');
  await role(OWNER);await client.query('REVOKE CREATE ON SCHEMA private_beta FROM police_beta_lookup_locker');
  await role(RUNTIME);await verifyRoles();await verifyAcl(body);await verifyFixture(binding);
  console.log('PrivateSyntheticControlRowsCreated=1');console.log('PrivateSyntheticLookupRowsCreated=1');
  await denied('DIRECT_FOR_SHARE_WITHOUT_RUNTIME_UPDATE','SELECT code FROM private_beta.lookup_lock_fixture FOR SHARE');
  await denied('FIXTURE_CODE_UPDATE',"UPDATE private_beta.lookup_lock_fixture SET code='UNAPPROVED'");
  await denied('FIXTURE_LABEL_UPDATE',"UPDATE private_beta.lookup_lock_fixture SET label='UNAPPROVED'");
  await denied('FIXTURE_ACTIVE_UPDATE','UPDATE private_beta.lookup_lock_fixture SET active=false');
  await denied('FIXTURE_INSERT',"INSERT INTO private_beta.lookup_lock_fixture VALUES('UNAPPROVED','SYNTHETIC',true)");
  await denied('FIXTURE_DELETE','DELETE FROM private_beta.lookup_lock_fixture');
  await denied('FIXTURE_TRUNCATE','TRUNCATE TABLE private_beta.lookup_lock_fixture');
  await denied('FIXTURE_ALTER','ALTER TABLE private_beta.lookup_lock_fixture ADD COLUMN permission_probe integer');
  await denied('FIXTURE_DROP','DROP TABLE private_beta.lookup_lock_fixture');
  await denied('FIXTURE_OWNERSHIP_CHANGE','ALTER TABLE private_beta.lookup_lock_fixture OWNER TO police_beta_runtime');
  await denied('CONTROL_UPDATE','UPDATE private_beta.deployment_context SET enabled=true');
  await denied('CONTROL_DELETE','DELETE FROM private_beta.deployment_context');
  await denied('CONTROL_TRUNCATE','TRUNCATE TABLE private_beta.deployment_context');
  await denied('CONTROL_INSERT',`INSERT INTO private_beta.deployment_context(singleton,deployment_id,deployment_scope,schema_version,synthetic_data_only)
    VALUES(true,$1::uuid,'PRIVATE_SYNTHETIC_BETA',1,true)`,[randomUUID()]);
  await denied('PRIVATE_SCHEMA_CREATE','CREATE TABLE private_beta.permission_probe(id integer)');
  await denied('HELPER_ALTER','ALTER FUNCTION private_beta.lock_lookup_fixture(text) SECURITY INVOKER');
  await denied('HELPER_REPLACE',`CREATE OR REPLACE FUNCTION private_beta.lock_lookup_fixture(p_code text)
    RETURNS TABLE(code text,label text,active boolean) LANGUAGE sql SECURITY INVOKER AS 'SELECT NULL::text,NULL::text,NULL::boolean WHERE false'`);
  await denied('HELPER_DROP','DROP FUNCTION private_beta.lock_lookup_fixture(text)');
  await denied('OWNER_MEMBERSHIP_SELF_GRANT','GRANT police_beta_owner TO police_beta_runtime WITH SET TRUE');
  await denied('LOCKER_MEMBERSHIP_SELF_GRANT','GRANT police_beta_lookup_locker TO police_beta_runtime WITH SET TRUE');
  await denied('RUNTIME_LOGIN_ENABLEMENT','ALTER ROLE police_beta_runtime LOGIN');
  await denied('LOCKER_LOGIN_ENABLEMENT','ALTER ROLE police_beta_lookup_locker LOGIN');
  await denied('TRIGGER_BYPASS_SETTING',"SET LOCAL session_replication_role='replica'");
  await denied('HELPER_WHILE_CONTEXT_DISABLED',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')");
  stage='ENABLE_PRIVATE_FIXTURE_CONTEXT';await role(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=true');await role(RUNTIME);
  await helperCase('FIXED_READ_AND_LOCK_WITHOUT_RUNTIME_UPDATE');
  await helperCase('UNKNOWN_KEY_RETURNS_NO_ROWS','UNKNOWN_FIXTURE',0);
  await helperCase('SQL_LIKE_KEY_IS_ONLY_A_VALUE',"LOOKUP_DEMO' OR '1'='1",0);
  await helperCase('RELATION_LIKE_KEY_CANNOT_SELECT_TABLE','deployment_context',0);
  await client.query('SAVEPOINT caller_search_path');await client.query('SET LOCAL search_path=pg_temp,public');
  await helperCase('PINNED_FUNCTION_PATH_WITH_CALLER_SEARCH_PATH');
  await client.query('ROLLBACK TO SAVEPOINT caller_search_path');await client.query('RELEASE SAVEPOINT caller_search_path');
  await denied('NULL_KEY',"SELECT * FROM private_beta.lock_lookup_fixture(NULL::text)");
  await denied('OVERSIZE_KEY','SELECT * FROM private_beta.lock_lookup_fixture($1::text)',['X'.repeat(33)]);
  await alteredFixture('INACTIVE_LOOKUP',OWNER,'UPDATE private_beta.lookup_lock_fixture SET active=false',undefined,
    ()=>helperCase('INACTIVE_LOOKUP_RETURNS_NO_ROWS','LOOKUP_DEMO',0));
  await alteredFixture('WRONG_BINDING',OWNER,'UPDATE private_beta.deployment_context SET deployment_id=$1::uuid',[randomUUID()],
    ()=>denied('HELPER_WRONG_BINDING',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('NO_CONTROL_ROW',OWNER,'DELETE FROM private_beta.deployment_context',undefined,
    ()=>denied('HELPER_NO_CONTROL_ROW',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('DISABLED_CONTROL',OWNER,'UPDATE private_beta.deployment_context SET enabled=false',undefined,
    ()=>denied('HELPER_DISABLED_CONTROL',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('LOCKER_UPDATE_REVOKED',OWNER,'REVOKE UPDATE(code) ON TABLE private_beta.lookup_lock_fixture FROM police_beta_lookup_locker',undefined,
    ()=>denied('HELPER_WITHOUT_LOCKER_COLUMN_UPDATE',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('LOCKER_CONTROL_SELECT_REVOKED',OWNER,'REVOKE SELECT ON TABLE private_beta.deployment_context FROM police_beta_lookup_locker',undefined,
    ()=>denied('HELPER_WITHOUT_LOCKER_CONTROL_READ',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('RUNTIME_HELPER_EXECUTE_REVOKED',LOCKER,'REVOKE EXECUTE ON FUNCTION private_beta.lock_lookup_fixture(text) FROM police_beta_runtime',undefined,
    ()=>denied('HELPER_WITHOUT_RUNTIME_EXECUTE',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  await alteredFixture('RUNTIME_SCHEMA_USAGE_REVOKED',OWNER,'REVOKE USAGE ON SCHEMA private_beta FROM police_beta_runtime',undefined,
    ()=>denied('HELPER_WITHOUT_RUNTIME_SCHEMA_USAGE',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')"));
  stage='FINAL_DISABLED_CONTROL';await role(OWNER);await client.query('UPDATE private_beta.deployment_context SET enabled=false');await role(RUNTIME);
  await client.query("SET LOCAL police.beta_enabled='true'");
  await denied('CALLER_SETTING_CANNOT_ENABLE_HELPER',"SELECT * FROM private_beta.lock_lookup_fixture('LOOKUP_DEMO')");
  await verifyRoles();await verifyAcl(body);await verifyFixture(binding);
  console.log('FixedHelperSuccessfulOrEmptyResultCases='+positiveCases);console.log('ExpectedPermissionDenials='+denials);
  console.log('LookupFixtureAndDisabledControlRechecked=PASS');
  console.log('TemporaryLockerSchemaCreateGrantRemoved=PASS');
  console.log('FunctionContainsFixedReadAndForShareOnly=PASS');
}
async function main(){
  need(process.platform==='win32'&&process.argv.length===5&&process.argv[2]==='--lookup-lock-rollback-only'
    &&process.argv[3]==='--ca-file'&&path.isAbsolute(process.argv[4]),'EXPLICIT_MODE_REQUIRED');
  need(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0','TLS_BYPASS_DETECTED');
  console.log('SUPABASE LOOKUP LOCK: private synthetic fixtures and three non-login roles; rollback only.');
  stage='CA_FILE';const ca=loadCa(process.argv[4]);stage='PASSWORD_INPUT';let password=await readPassword();
  stage='CONNECT';client=new Client({...TARGET,password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},
    connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,application_name:'police-beta-lookup-lock-rollback'});
  password=undefined;client.on('error',()=>{});client.on('notice',n=>{
    noticeCount++;
    // Codes/severity/routine only: never print message/detail/query/context.
    const code=typeof n.code==='string'&&/^[0-9A-Z]{5}$/.test(n.code)?n.code:'UNREPORTED';
    const severity=typeof n.severity==='string'&&/^[A-Z]{1,16}$/.test(n.severity)?n.severity:'UNREPORTED';
    const routine=typeof n.routine==='string'&&/^[A-Za-z0-9_]{1,100}$/.test(n.routine)?n.routine:'UNREPORTED';
    console.log('SanitizedNotice=Code:'+code+' Severity:'+severity+' Routine:'+routine);
  });
  await client.connect();console.log('CertificateVerifyingTLSConnection=PASS');
  stage='TARGET_PREFLIGHT';console.log('TargetPostgreSQL='+await preflight());beforeState=await fingerprint();
  console.log('ExpectedEmptyBetaTargetAndUnusedThreeRoleNames=PASS');let failure,failedStage;
  try{
    stage='BEGIN';await client.query('BEGIN');inTransaction=true;
    await client.query("SET LOCAL lock_timeout='3s'");await client.query("SET LOCAL statement_timeout='20s'");
    await client.query("SET LOCAL idle_in_transaction_session_timeout='60s'");await client.query('SET LOCAL row_security=on');
    await rehearse();
  }catch(e){failure=e;failedStage=stage;}
  stage='ROLLBACK';
  try{const r=await client.query('ROLLBACK');need(r.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;}
  catch{need(false,'ROLLBACK_NOT_CONFIRMED');}
  console.log('RollbackAcknowledged=true');stage='POST_ROLLBACK_CATALOG_CHECKS';
  need(await fingerprint()===beforeState,'CATALOG_NOT_RESTORED');await preflight();
  console.log('CheckedRolesMembershipsAclsAndCatalogStateRestored=PASS');
  console.log('AllThreeTemporaryRolesAbsentAfterRollback=true');
  console.log('PrivateFixturesAndHelperAbsentAfterRollback=true');console.log('PublicApplicationTablesAfterRollback=0');
  if(failure){stage=failedStage;throw failure;}
  console.log('DiagnosticNoticeCount='+noticeCount);
  console.log('SUPABASE_LOOKUP_LOCK_ROLLBACK_REHEARSAL_PASSED');
  console.log('RealRuntimeLoginAndAuthenticatedSessionIsolation=NOT_TESTED');
  console.log('SetRoleEscalationFromAdminSession=NOT_A_VALID_RUNTIME_TEST');
  console.log('CrossSessionContentionAndLockLifetime=NOT_TESTED');
  console.log('IndividualTupleLockNotIndependentlyObserved=true');
  console.log('ApplicationSqlBusinessGuardsAndActualLookupAdaptations=NOT_TESTED');
  console.log('ProviderWideSecurityDefinerAndPrivilegeAudit=NOT_PERFORMED');
  console.log('ApplicationSchemaOrRowsImported=false');console.log('SourceAndEnvFilesReadOrModified=false');
  console.log('RolesHelpersOrControlObjectsPermanentlyInstalled=false');
  console.log('ServerLogsStatisticsAndOidCounters=NOT_ROLLED_BACK');console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{
  process.exitCode=1;
  const code=e&&typeof e.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(e.code)?e.code:'NOT_REPORTED';
  const issue=e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'REHEARSAL_FAILED';
  console.error('SUPABASE_LOOKUP_LOCK_ROLLBACK_REHEARSAL_STOPPED');
  console.error('Stage='+stage);console.error('FailureCode='+code);console.error('SafeIssue='+issue);console.error(ISSUES[issue]);
  console.error('Do not rerun, delete objects, broaden grants, disable TLS/RLS, or change checks to force a pass.');
  console.error('Share only sanitized status, never raw database errors or credentials.');
}).finally(async()=>{
  if(client){
    if(inTransaction){try{await client.query('ROLLBACK');console.error('FinalRollbackAcknowledged=true');}
      catch{console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}}
    try{await client.end();}catch{process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}
  }
});
