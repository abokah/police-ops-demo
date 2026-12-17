'use strict';
/**
 * REVIEW / ROLLBACK ONLY. Approval: one restricted NONLOGIN role, its single
 * existing role+database search_path default, one EMPTY temporary table.
 * No application schema, control row, public data, grants, LOGIN/password,
 * app imports, previous helper execution, permanent installation or repair.
 * Approved narrower continuation: ADMINISTRATOR-ONLY SUBSET. No role switch.
 * Restricted-role frames and fresh runtime login remain NOT TESTED.
 * A subset pass does NOT complete the original full session probe.
 *
 * --local-review-only
 * --session-settings-admin-subset-rollback-only --ca-file <absolute authenticated CA file>
 * Password only via UTF-8 stdin from the masked PowerShell wrapper.
 */
const fs=require('node:fs'),path=require('node:path');
const {TextDecoder}=require('node:util');
const {X509Certificate,createHash}=require('node:crypto');
const TARGET=Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const RUNTIME='police_beta_runtime';
const SESSION_FOLDER='beta-runtime-session-contract-2026-12-06T21-12-53-294Z-e5be8460-81b3-4f49-a520-1f29bcffc249';
const SESSION_SHA='549da0ebda939a8d635b8331860ce9d82310a939cd3e0dd9d872a46c759f94f7';
const PARENT_FOLDER='beta-parent-lock-sql-2026-12-05T23-50-00-448Z-09b33c2c-d340-470f-acf2-eebc6e2699e9';
const PARENT_SHA='0834279f592e0a8fabc278d69b1ab3a0c4de301b043d8fc62f3e6ddc5cd2ea3a';
const ACCESS_SHA='2c811cd0cee72d64b2413630d34c18c347d2b26eda805dfe3658e236ad284730';
// Exact user-observed existing baseline, read-only recognition; never modified.
const EXISTING_RLS_BASELINE=Object.freeze({
 schema_name:'public',routine_name:'rls_auto_enable',arguments:'',routine_kind:'f',
 owner_role:'postgres',language:'plpgsql',security_definer:true,return_type:'event_trigger',
 definition_sha256:'b21d88816c445d14cef5032c3cd4abaebc1db2001fcb3435022ab6b496182ca4',
 function_settings:['search_path=pg_catalog'],
 execute_acl:'{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}',
 owning_extension:null,
 event_trigger_attachments:[{event:'ddl_command_end',owner_role:'postgres',command_tags:['CREATE TABLE','CREATE TABLE AS','SELECT INTO'],enabled_mode:'O',trigger_name:'ensure_rls'}]
});
function canonicalBaseline(value){
 if(Array.isArray(value))return '['+value.map(canonicalBaseline).join(',')+']';
 if(value!==null&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalBaseline(value[k])).join(',')+'}';
 return JSON.stringify(value);
}
function validExistingRls(rows){return Array.isArray(rows)&&rows.length===1&&canonicalBaseline(rows[0])===canonicalBaseline(EXISTING_RLS_BASELINE);}
const CANONICAL_PATH='pg_catalog, public, pg_temp';
const ROLE_DEFAULT='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;';
const CREATE_ROLE='CREATE ROLE police_beta_runtime NOLOGIN NOSUPERUSER NOINHERIT NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 0';
const CREATE_TEMP='CREATE TEMPORARY TABLE police_beta_session_probe_v1 (sentinel boolean) ON COMMIT DROP';
const SET_PATH='SET LOCAL search_path TO pg_catalog, public, pg_temp';
const ADMIN_SUBSET_MODE='--session-settings-admin-subset-rollback-only';
const ADMIN_SUBSET_SCOPE=Object.freeze({ProbeScope:'ADMINISTRATOR_ONLY_SUBSET',OriginalFullSessionProbe:'NOT_COMPLETED',RestrictedRoleSessionFrames:'NOT_TESTED',FreshRuntimeLogin:'NOT_TESTED',RoleSwitchAttempted:false});
function scopeStatusLines(){return Object.keys(ADMIN_SUBSET_SCOPE).map(k=>k+'='+ADMIN_SUBSET_SCOPE[k]);}
function adminSubsetMode(argv,platform){
 if(platform!=='win32'||!Array.isArray(argv))return null;
 if(argv.length===3&&argv[2]==='--local-review-only')return 'LOCAL';
 if(argv.length===5&&argv[2]===ADMIN_SUBSET_MODE&&argv[3]==='--ca-file'&&typeof argv[4]==='string'&&path.isAbsolute(argv[4]))return 'ADMIN_SUBSET';
 return null;
}
const ISSUES=Object.freeze({
 EXPLICIT_MODE_REQUIRED:'Use only the exact documented local or approved rollback command on Windows.',
 CHECKPOINT_MISMATCH:'The pinned session/parent review, source manifest, completion summary or exact default differs. Do not repair hashes.',
 SOURCE_CHANGED:'A protected input, original source, virtual-module installation state or source inventory changed. Stop.',
 SELF_TEST_FAILED:'A local probe-contract regression failed. Do not connect or bypass checks.',
 FILE_UNSAFE:'A metadata/source file is missing, replaced, oversized, linked or changed while being read.',
 SQL_SCOPE_REFUSED:'The query is outside the fixed approved session-probe allowlist. It was not dispatched.',
 TLS_BYPASS_DETECTED:'Do not disable TLS verification or supply PGOPTIONS in this terminal.',
 CA_FILE_INVALID:'Use the valid single CA certificate downloaded from the authenticated Supabase dashboard.',
 PASSWORD_INPUT_INVALID:'Enter only the database password at the masked prompt.',
 TLS_NOT_CONFIRMED:'Expected certificate-verifying TLS was not confirmed.',
 TARGET_STATE_CHANGED:'Target/session identity, public objects, private schema or reserved roles differ. No cleanup was attempted.',
 CONCURRENT_REHEARSAL:'A cooperating rehearsal holds the shared test lock. Stop; no automatic retry.',
 ROLE_BOUNDARY:'The temporary role, membership, create permissions or inherited schema access differs. No grants were added.',
 STORED_DEFAULT_MISMATCH:'The native role+database setting differs from the one exact proposal.',
 SESSION_FRAME_MISMATCH:'A session path, effective schema, role or backend identity differs. This is not a fresh-login test.',
 TEMP_BOUNDARY:'The one temporary object, owner, namespace, shape, lifecycle or empty-row count differs.',
 PUBLIC_BOUNDARY:'A public relation/function, application private schema or unrelated object appeared.',
 ROLLBACK_NOT_CONFIRMED:'Rollback was not acknowledged. Stop; do not assume target state or attempt repairs.',
 CATALOG_NOT_RESTORED:'The checked catalogs, role/default state, session settings or object inventories differ after rollback.',
 PROBE_FAILED:'A probe stage failed. Share sanitized status only, never raw errors, credentials or review JSON.'
});
let stage='INPUT',client,inTransaction=false,adminSubsetCompleted=false,beforeState=null,beforeSession=null,backendPid=null;
let sourceCheck=null,catalogCheck=null,noticeCount=0,preflightDetail=null,sessionFrameDetail=null;const notices=[],protectedInputs=new Map();let inputsSealed=false;
const hash=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function check(ok,issue){if(!ok){const e=new Error('SESSION_PROBE_REFUSED');e.safeIssue=issue;throw e;}}
function named(name,ok,issue){catalogCheck=name;check(ok,issue||'SESSION_FRAME_MISMATCH');}
function readBytes(file,max){
 let fd;try{const st=fs.lstatSync(file);check(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max,'FILE_UNSAFE');fd=fs.openSync(file,'r');const opened=fs.fstatSync(fd);check(opened.dev===st.dev&&opened.ino===st.ino&&opened.size===st.size,'FILE_UNSAFE');const data=fs.readFileSync(fd),after=fs.fstatSync(fd);check(data.length===st.size&&after.size===st.size&&after.mtimeMs===opened.mtimeMs,'FILE_UNSAFE');return data;}finally{if(fd!==undefined)fs.closeSync(fd);}
}
function protectedBytes(file,max){const data=readBytes(file,max),key=path.resolve(file).replace(/\\/g,'/').toLowerCase(),old=protectedInputs.get(key);if(old)check(old.bytes===data.length&&old.sha256===hash(data),'SOURCE_CHANGED');else{check(!inputsSealed,'SOURCE_CHANGED');protectedInputs.set(key,{file,max,bytes:data.length,sha256:hash(data)});}return data;}
function readJson(file,expected){const data=protectedBytes(file,24*1024*1024);if(expected)check(hash(data)===expected,'CHECKPOINT_MISMATCH');return {data:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)),bytes:data};}
function safeRelative(value,prefix){return typeof value==='string'&&value.startsWith(prefix)&&value.endsWith('.ts')&&/^[A-Za-z0-9_./-]+$/.test(value)&&value.split('/').every(p=>p&&p!=='.'&&p!=='..');}
function plainDir(file){const st=fs.lstatSync(file);check(st.isDirectory()&&!st.isSymbolicLink(),'FILE_UNSAFE');}
function currentInventory(){const src=path.join(ROOT,'Backend','src'),out=[];function visit(dir){plainDir(dir);for(const d of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,d.name);check(!d.isSymbolicLink(),'FILE_UNSAFE');if(d.isDirectory()){if(!['tests','__tests__'].includes(d.name.toLowerCase()))visit(f);}else if(d.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(d.name);check(test||! /\.[cm]?jsx?$/i.test(d.name),'SOURCE_CHANGED');if(!test&&/\.tsx?$/i.test(d.name)&&! /\.d\.ts$/i.test(d.name))out.push(path.relative(src,f).replace(/\\/g,'/'));}}}visit(src);return out.sort();}
function review(){
 stage='PINNED_SESSION_AND_PARENT_REVIEWS';check(process.env.LOCALAPPDATA,'CHECKPOINT_MISMATCH');const base=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');plainDir(base);const sd=path.join(base,SESSION_FOLDER),pd=path.join(base,PARENT_FOLDER);plainDir(sd);plainDir(pd);
 const s=readJson(path.join(sd,'runtime-session-contract.review.json'),SESSION_SHA),b=s.data,summary=readJson(path.join(sd,'review-summary.json')).data,p=readJson(path.join(pd,'parent-lock-sql-integration.review.json'),PARENT_SHA).data;
 check(b.kind==='BETA_RUNTIME_SESSION_CONTRACT_REVIEW_ONLY'&&b.schemaVersion===1&&b.helperRevision===1&&b.installReady===false&&b.readyToApply===false&&b.grantPlanApproved===false&&b.applicationPrivilegePlanComplete===false&&b.parentSqlReviewSha256===PARENT_SHA&&b.accessReadReconciliationSha256===ACCESS_SHA,'CHECKPOINT_MISMATCH');
 check(summary.kind==='BETA_RUNTIME_SESSION_CONTRACT_REVIEW_COMPLETE'&&summary.file==='runtime-session-contract.review.json'&&summary.bytes===s.bytes.length&&summary.sha256===SESSION_SHA&&summary.installReady===false&&summary.readyToApply===false&&summary.privateDefinitions===16&&summary.typeScriptDraftModules===44&&summary.effectiveModuleCount===114&&summary.selectedScopeMocks===43&&summary.baselineAndBoth44ModuleTypeChecksPassed===true&&summary.newRoleDatabaseDefaultStatementsDrafted===1&&summary.newGrantStatementsDrafted===0&&summary.databaseConnected===false&&summary.sourceModified===false&&summary.roleDefaultApplied===false,'CHECKPOINT_MISMATCH');
 const d=b.runtimeSessionDefaultProposal,c=b.sessionContract;
 check(d&&d.sql===ROLE_DEFAULT&&d.sqlSha256===hash(ROLE_DEFAULT)&&d.role===RUNTIME&&d.database===TARGET.database&&d.loginOrPasswordChanged===false&&d.tableOrFunctionPrivilegeChanged===false&&d.applied===false&&b.newRoleDatabaseDefaultStatementsDrafted===1&&b.newGrantStatementsDrafted===0&&b.settingsOrSqlExecuted===false,'CHECKPOINT_MISMATCH');
 check(c&&c.sourceModule==='Backend/src/services/deploymentScope.ts'&&c.configuredPathExact===CANONICAL_PATH&&same(c.effectiveSchemasWithoutTemp,['pg_catalog','public'])&&c.betaAddedQueries===1&&c.localQueryPathUnchanged===true&&c.poolFactoryTlsCaHostUserAndUriChecksByteIdentical===true&&c.mutatesSessionFromApplication===false&&c.requiresPreviouslyProvisionedRoleDefault===true&&c.providerStartupOptionsAdded===false&&c.rawPathReturnedOrLogged===false,'CHECKPOINT_MISMATCH');
 check(b.testing&&b.testing.selectedScopeMocks===43&&b.testing.baselineTypeCheck==='PASS'&&b.testing.prior44ModuleTypeCheck==='PASS'&&b.testing.new44ModuleTypeCheck==='PASS'&&b.testing.compilerOutputWritten===false&&b.staticUnresolvedQueryWarningsRetained===26&&b.priorReadGrantProposalsUnchanged.length===56&&b.priorWriteGrantProposalsUnchanged.length===63&&same(b.sourceFileManifest,p.sourceFileManifest)&&same(b.roleSpecificSqlReviewData,p.roleSpecificSqlReviewData)&&b.candidatePublicSchemaSql===p.candidatePublicSchemaSql,'CHECKPOINT_MISMATCH');
 check(Array.isArray(b.sourceModules)&&b.sourceModules.length===44&&Array.isArray(p.sourceModules)&&p.sourceModules.length===44,'CHECKPOINT_MISMATCH');const old=new Map(p.sourceModules.map(m=>[m.file,m])),seen=new Set();let changed=0;
 for(const m of b.sourceModules){check(safeRelative(m.file,'Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!seen.has(m.file)&&old.has(m.file),'CHECKPOINT_MISMATCH');seen.add(m.file);if(m.file===c.sourceModule){check(m.text.includes('pg_catalog.current_schemas(false)::pg_catalog.text[] AS session_effective_schemas,'),'CHECKPOINT_MISMATCH');check(m.sha256===c.draftSha256&&old.get(m.file).sha256===c.priorSha256,'CHECKPOINT_MISMATCH');if(m.sha256!==old.get(m.file).sha256)changed++;}else check(m.text===old.get(m.file).text&&m.sha256===old.get(m.file).sha256,'CHECKPOINT_MISMATCH');}check(changed===1,'CHECKPOINT_MISMATCH');
 verifySources(b);inputsSealed=true;console.log('PinnedPassedSessionReviewAndCompletion=PASS');console.log('PinnedParentSqlAndUnchangedApplicationPrivilegeProposals=PASS');console.log('SingleRoleDatabaseDefaultProposal=EXACT_EXISTING_STATEMENT');console.log('All44DraftModuleHashesMatched=PASS');console.log('ProbeTextArrayCastMatchesPinnedApplicationDraftExpression=PASS');console.log('Other43DraftModulesAndCandidateSql=UNCHANGED');console.log('SourceAndVirtualModuleInstallationState=UNCHANGED');console.log('ProtectedInputsSealedForRecheck='+protectedInputs.size);return b;
}
function verifySources(b){
 stage='CURRENT_108_SOURCE_MANIFEST';check(Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108,'CHECKPOINT_MISMATCH');const expected=[],seen=new Set();for(const m of b.sourceFileManifest){check(safeRelative(m.file,'')&&Number.isSafeInteger(m.bytes)&&m.bytes>0&&/^[a-f0-9]{64}$/.test(m.sha256)&&!seen.has(m.file),'CHECKPOINT_MISMATCH');seen.add(m.file);sourceCheck=m.file;const data=protectedBytes(path.join(ROOT,'Backend','src',...m.file.split('/')),4*1024*1024);check(data.length===m.bytes&&hash(data)===m.sha256,'SOURCE_CHANGED');expected.push(m.file);}
 check(same(currentInventory(),expected.sort()),'SOURCE_CHANGED');sourceCheck='BACKEND_PACKAGE';check(hash(protectedBytes(path.join(ROOT,'Backend','package.json'),1024*1024))===b.backendPackageSha256,'SOURCE_CHANGED');let virtual=0;
 for(const m of b.sourceModules){const rel=m.file.slice('Backend/src/'.length);if(!seen.has(rel)){virtual++;check(!fs.existsSync(path.join(ROOT,...m.file.split('/'))),'SOURCE_CHANGED');}}check(virtual===6,'SOURCE_CHANGED');sourceCheck=null;console.log('All108CurrentSourceHashesMatched=PASS');console.log('SixVirtualSourceModulesStillUninstalled=PASS');
}
function recheck(b){stage='PROTECTED_INPUT_RECHECK';for(const p of protectedInputs.values()){const data=readBytes(p.file,p.max);check(data.length===p.bytes&&hash(data)===p.sha256,'SOURCE_CHANGED');}verifySources(b);console.log('AllPinnedInputsAndSourceInventoryRecheckedUnchanged=PASS');}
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
const CORE_FINGERPRINT_SQL=`SELECT jsonb_build_object(
 'roles',(SELECT COALESCE(jsonb_agg(jsonb_build_array(oid::text,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolreplication,rolbypassrls,rolconnlimit,rolvaliduntil) ORDER BY oid),'[]'::jsonb) FROM pg_catalog.pg_roles),
 'memberships',(SELECT COALESCE(jsonb_agg(jsonb_build_array(roleid::text,member::text,grantor::text,admin_option,inherit_option,set_option) ORDER BY roleid,member,grantor),'[]'::jsonb) FROM pg_catalog.pg_auth_members),
 'database',(SELECT jsonb_build_array(oid::text,datname,datdba::text,datacl) FROM pg_catalog.pg_database WHERE datname=current_database()),
 'schemas',(SELECT COALESCE(jsonb_agg(jsonb_build_array(nspname,nspowner::text,nspacl) ORDER BY nspname),'[]'::jsonb) FROM pg_catalog.pg_namespace WHERE nspname IN ('private_beta','public','extensions','auth','storage')),
 'defaults',(SELECT COALESCE(jsonb_agg(jsonb_build_array(defaclrole::text,defaclnamespace::text,defaclobjtype,defaclacl) ORDER BY defaclrole,defaclnamespace,defaclobjtype),'[]'::jsonb) FROM pg_catalog.pg_default_acl),
 'public_relations',(SELECT COALESCE(jsonb_agg(jsonb_build_array(c.relname,c.relkind,c.relowner::text,c.relacl,c.relrowsecurity,c.relforcerowsecurity) ORDER BY c.relname),'[]'::jsonb) FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'),
 'public_routines',(SELECT COALESCE(jsonb_agg(jsonb_build_array(p.oid::text,p.proowner::text,p.proacl,pg_catalog.pg_get_functiondef(p.oid)) ORDER BY p.oid),'[]'::jsonb) FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind IN ('f','p')),
 'event_triggers',(SELECT COALESCE(jsonb_agg(jsonb_build_array(oid::text,evtname,evtevent,evtowner::text,evtfoid::text,evtenabled::text,evttags) ORDER BY oid),'[]'::jsonb) FROM pg_catalog.pg_event_trigger),
 'extensions',(SELECT COALESCE(jsonb_agg(jsonb_build_array(e.extname,e.extversion,n.nspname,e.extowner::text) ORDER BY e.extname),'[]'::jsonb) FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace)
) AS state`;
const SQL=Object.freeze({
 existingRls:`SELECT n.nspname AS schema_name,p.proname AS routine_name,pg_catalog.pg_get_function_identity_arguments(p.oid) AS arguments,p.prokind::text AS routine_kind,
 pg_catalog.pg_get_userbyid(p.proowner) AS owner_role,l.lanname AS language,p.prosecdef AS security_definer,pg_catalog.format_type(p.prorettype,NULL) AS return_type,
 CASE WHEN p.prokind IN ('f','p') THEN pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.pg_get_functiondef(p.oid),'UTF8')),'hex') ELSE NULL END AS definition_sha256,
 p.proconfig AS function_settings,COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))::text AS execute_acl,
 (SELECT e.extname FROM pg_catalog.pg_depend d JOIN pg_catalog.pg_extension e ON e.oid=d.refobjid WHERE d.classid='pg_catalog.pg_proc'::pg_catalog.regclass AND d.objid=p.oid AND d.refclassid='pg_catalog.pg_extension'::pg_catalog.regclass AND d.deptype='e') AS owning_extension,
 (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('event',t.evtevent,'owner_role',pg_catalog.pg_get_userbyid(t.evtowner),'command_tags',t.evttags,'enabled_mode',t.evtenabled::text,'trigger_name',t.evtname) ORDER BY t.evtname) FROM pg_catalog.pg_event_trigger t WHERE t.evtfoid=p.oid) AS event_trigger_attachments
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang WHERE n.nspname='public' ORDER BY p.proname,p.oid`,
 show:'SHOW search_path',
 preflight:`SELECT current_database() AS database_name,current_user::text AS current_role,session_user::text AS session_role,pg_catalog.current_setting('server_version') AS server_version,pg_catalog.current_setting('server_version_num') AS server_version_num,pg_catalog.pg_backend_pid() AS backend_pid,
 (SELECT r.rolcreaterole OR r.rolsuper FROM pg_catalog.pg_roles r WHERE r.rolname=current_user) AS can_create_role,
 (SELECT count(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') AS public_relations,
 (SELECT count(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') AS public_routines,
 (SELECT count(*)::integer FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[])) AS reserved_roles,
 (SELECT count(*)::integer FROM pg_catalog.pg_namespace WHERE nspname='private_beta') AS private_schemas,
 pg_catalog.to_regclass('pg_temp.police_beta_session_probe_v1')::text AS existing_probe`,
 session:`SELECT current_database() AS database_name,current_user::text AS current_role,session_user::text AS session_role,pg_catalog.current_setting('search_path') AS path,pg_catalog.current_setting('role') AS role_setting,
 pg_catalog.current_schemas(false)::pg_catalog.text[] AS schemas,pg_catalog.pg_backend_pid() AS backend_pid,
 COALESCE((SELECT n.nspname FROM pg_catalog.pg_namespace n WHERE n.oid=pg_catalog.pg_my_temp_schema()),'') AS temp_schema,
 pg_catalog.current_setting('statement_timeout') AS statement_timeout,pg_catalog.current_setting('lock_timeout') AS lock_timeout,
 pg_catalog.current_setting('idle_in_transaction_session_timeout') AS idle_timeout,pg_catalog.current_setting('transaction_isolation') AS isolation,pg_catalog.current_setting('transaction_read_only') AS read_only`,
 settingsFingerprint:`SELECT pg_catalog.md5(COALESCE(jsonb_agg(jsonb_build_array(setdatabase::text,setrole::text,setconfig) ORDER BY setdatabase,setrole),'[]'::jsonb)::text) AS state FROM pg_catalog.pg_db_role_setting`,
 namespaceFingerprint:`SELECT COALESCE(jsonb_agg(jsonb_build_array(oid::text,nspname,nspowner::text,nspacl) ORDER BY oid),'[]'::jsonb) AS state FROM pg_catalog.pg_namespace`,
 probeFingerprint:`SELECT COALESCE(jsonb_agg(jsonb_build_array(c.oid::text,n.nspname,c.relname,c.relpersistence,c.relkind,c.relowner::text,c.relacl) ORDER BY c.oid),'[]'::jsonb) AS state FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE c.relname='police_beta_session_probe_v1'`,
 role:`SELECT r.rolcanlogin,r.rolsuper,r.rolinherit,r.rolcreatedb,r.rolcreaterole,r.rolreplication,r.rolbypassrls,r.rolconnlimit,
 (SELECT count(*)::integer FROM pg_catalog.pg_auth_members m WHERE m.member=r.oid) AS parent_memberships,
 (SELECT count(*)::integer FROM pg_catalog.pg_namespace n WHERE n.nspname NOT LIKE 'pg_temp_%' AND n.nspname NOT LIKE 'pg_toast_temp_%' AND pg_catalog.has_schema_privilege(r.oid,n.oid,'CREATE')) AS schema_create_count,
 pg_catalog.has_database_privilege(r.oid,current_database(),'CREATE') AS database_create,
 pg_catalog.has_schema_privilege(r.oid,'public','USAGE') AS public_usage,
 pg_catalog.has_database_privilege(r.oid,current_database(),'TEMP') AS inherited_temp_permission
 FROM pg_catalog.pg_roles r WHERE r.rolname=$1`,
 roleDefault:`SELECT d.datname,r.rolname,s.setconfig FROM pg_catalog.pg_db_role_setting s JOIN pg_catalog.pg_database d ON d.oid=s.setdatabase JOIN pg_catalog.pg_roles r ON r.oid=s.setrole WHERE r.rolname=$1 ORDER BY d.datname`,
 emptyTemp:`SELECT count(*)::text AS total FROM pg_temp.police_beta_session_probe_v1`,
 tempCatalog:`SELECT c.relpersistence,c.relkind,c.relnatts,c.relrowsecurity,c.relforcerowsecurity,pg_catalog.pg_get_userbyid(c.relowner) AS owner,n.nspname,
 (c.relacl IS NULL OR NOT EXISTS(SELECT 1 FROM pg_catalog.aclexplode(c.relacl) a WHERE a.grantee<>c.relowner)) AS no_extra_acl,
 (SELECT count(*)::integer FROM pg_catalog.pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped AND a.attname='sentinel' AND a.atttypid='boolean'::regtype) AS expected_columns,
 (SELECT count(*)::integer FROM pg_catalog.pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal) AS user_triggers
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE c.oid=pg_catalog.to_regclass('pg_temp.police_beta_session_probe_v1')`,
 publicBoundary:`SELECT (SELECT count(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') AS relations,
 (SELECT count(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') AS routines,
 (SELECT count(*)::integer FROM pg_catalog.pg_namespace WHERE nspname='private_beta') AS private_schemas`,
 lock:`SELECT pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('police-beta-permission-rehearsal-v1',0)) AS acquired`
});
const FIXED_SQL=new Set(Object.values(SQL).concat([CORE_FINGERPRINT_SQL,ROLE_DEFAULT,CREATE_ROLE,CREATE_TEMP,SET_PATH,'BEGIN','ROLLBACK',"SET LOCAL lock_timeout='3s'","SET LOCAL statement_timeout='20s'","SET LOCAL idle_in_transaction_session_timeout='60s'"]));
function query(sql,values){check(typeof sql==='string'&&FIXED_SQL.has(sql),'SQL_SCOPE_REFUSED');return client.query(sql,values);}
async function one(sql,values,issue){const q=await query(sql,values);check(q.rows.length===1,issue||'SESSION_FRAME_MISMATCH');return q.rows[0];}
async function fingerprints(){const core=await one(CORE_FINGERPRINT_SQL,undefined,'CATALOG_NOT_RESTORED'),settings=await one(SQL.settingsFingerprint,undefined,'CATALOG_NOT_RESTORED'),namespaces=await one(SQL.namespaceFingerprint,undefined,'CATALOG_NOT_RESTORED'),probe=await one(SQL.probeFingerprint,undefined,'CATALOG_NOT_RESTORED');return {core:hash(JSON.stringify(core.state)),settings:hash(JSON.stringify(settings.state)),namespaces:hash(JSON.stringify(namespaces.state)),probe:hash(JSON.stringify(probe.state))};}
function validFrame(row,tempExpected){return Boolean(row&&row.path===CANONICAL_PATH&&Array.isArray(row.schemas)&&typeof row.temp_schema==='string'&&(!row.temp_schema||/^pg_temp_[0-9]+$/.test(row.temp_schema))&&same(row.schemas,['pg_catalog','public'].concat(row.temp_schema?[row.temp_schema]:[]))&&(tempExpected===undefined||Boolean(row.temp_schema)===tempExpected));}
function validRole(r){return Boolean(r&&r.rolcanlogin===false&&r.rolsuper===false&&r.rolinherit===false&&r.rolcreatedb===false&&r.rolcreaterole===false&&r.rolreplication===false&&r.rolbypassrls===false&&r.rolconnlimit===0&&r.parent_memberships===0&&r.schema_create_count===0&&r.database_create===false&&r.public_usage===true&&typeof r.inherited_temp_permission==='boolean');}
function localSelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const noTemp={path:CANONICAL_PATH,schemas:['pg_catalog','public'],temp_schema:''},withTemp={path:CANONICAL_PATH,schemas:['pg_catalog','public','pg_temp_7'],temp_schema:'pg_temp_7'};
 t(validFrame(noTemp,false));t(validFrame(withTemp,true));t(!validFrame(noTemp,true));t(!validFrame(withTemp,false));
 for(const patch of [{path:'"$user", public'},{path:'public, pg_catalog, pg_temp'},{path:'pg_catalog,pg_temp,public'},{schemas:['pg_temp_7','pg_catalog','public']},{schemas:['pg_catalog','public','extensions']},{schemas:'pg_catalog,public'},{schemas:null},{temp_schema:null},{temp_schema:'other_schema'},{temp_schema:'pg_temp_1'},{schemas:['pg_catalog','public','pg_temp_7']},{path:null}])t(!validFrame(Object.assign({},noTemp,patch)));
 const role={rolcanlogin:false,rolsuper:false,rolinherit:false,rolcreatedb:false,rolcreaterole:false,rolreplication:false,rolbypassrls:false,rolconnlimit:0,parent_memberships:0,schema_create_count:0,database_create:false,public_usage:true,inherited_temp_permission:true};t(validRole(role));t(validRole(Object.assign({},role,{inherited_temp_permission:false})));
 for(const patch of [{rolcanlogin:true},{rolsuper:true},{rolinherit:true},{rolcreatedb:true},{rolcreaterole:true},{rolreplication:true},{rolbypassrls:true},{rolconnlimit:-1},{parent_memberships:1},{schema_create_count:1},{database_create:true},{public_usage:false}])t(!validRole(Object.assign({},role,patch)));
 for(const sql of [CREATE_ROLE,ROLE_DEFAULT,SET_PATH,CREATE_TEMP,'BEGIN','ROLLBACK',SQL.session,SQL.roleDefault,CORE_FINGERPRINT_SQL])t(FIXED_SQL.has(sql));
 for(const sql of ['SET LOCAL ROLE police_beta_runtime','SET LOCAL ROLE NONE','SET ROLE police_beta_runtime','RESET ROLE','SET SESSION AUTHORIZATION police_beta_runtime','COMMIT','GRANT USAGE ON SCHEMA public TO police_beta_runtime','CREATE SCHEMA private_beta','CREATE ROLE police_beta_runtime LOGIN',"ALTER ROLE police_beta_runtime PASSWORD 'unused'",'INSERT INTO public.officers DEFAULT VALUES','DROP ROLE police_beta_runtime','DROP TABLE pg_temp.police_beta_session_probe_v1','CREATE TEMPORARY TABLE unapproved(x boolean)'])t(!FIXED_SQL.has(sql));
 t(!Array.from(FIXED_SQL).some(s=>/^GRANT\b|^REVOKE\b|^COMMIT\b|^DROP\b/i.test(s)));
 t(Array.from(FIXED_SQL).filter(s=>/^CREATE ROLE\b/i.test(s)).length===1);t(Array.from(FIXED_SQL).filter(s=>/^ALTER ROLE\b/i.test(s)).length===1);t(Array.from(FIXED_SQL).filter(s=>/^CREATE TEMPORARY TABLE\b/i.test(s)).length===1);
 t(ROLE_DEFAULT==='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;');
 console.log('SessionProbeBoundaryRegressionSelfTests='+count+' PASS');console.log('UnexpectedStatementsGrantsLoginPasswordsAndCommit=REFUSED_BY_FIXED_ALLOWLIST');console.log('OneEmptyTemporaryTableAndOneNonLoginRoleOnly=LOCAL_CONTRACT');
}
function recordNotice(n){noticeCount++;if(notices.length>=8)return;const safe=(v,r)=>typeof v==='string'&&r.test(v)?v:'NOT_REPORTED';notices.push({stage:safe(stage,/^[A-Z0-9_]+$/),code:safe(n&&n.code,/^[0-9A-Z]{5}$/),severity:safe(n&&n.severity,/^[A-Z]{1,16}$/),routine:safe(n&&n.routine,/^[A-Za-z0-9_]{1,120}$/)});}
function printNotices(){for(const n of notices)console.log('DiagnosticNoticeMetadata=Stage:'+n.stage+' SQLSTATE:'+n.code+' Severity:'+n.severity+' Routine:'+n.routine);if(noticeCount>notices.length)console.log('DiagnosticNoticeMetadataShown='+notices.length+' of '+noticeCount);}
function preflightMismatch(q,previousPid){
 const version=Number(q.server_version_num);
 const checks=[
  ['TARGET_DATABASE_MATCH',q.database_name===TARGET.database,true,q.database_name===TARGET.database],
  ['CURRENT_AND_SESSION_ROLE_MATCH',q.current_role===q.session_role,true,q.current_role===q.session_role],
  ['ADMIN_CAN_CREATE_ROLE',q.can_create_role===true,true,q.can_create_role],
  ['POSTGRESQL_17_FAMILY',version>=170000&&version<180000,'POSTGRESQL_17',version],
  ['PUBLIC_RELATION_COUNT',q.public_relations===0,0,q.public_relations],
  ['PUBLIC_ROUTINE_COUNT',q.public_routines===1,1,q.public_routines],
  ['RESERVED_ROLE_COUNT',q.reserved_roles===0,0,q.reserved_roles],
  ['PRIVATE_SCHEMA_COUNT',q.private_schemas===0,0,q.private_schemas],
  ['PROBE_OBJECT_ABSENT',q.existing_probe===null,true,q.existing_probe===null]
 ];
 if(previousPid!==null)checks.push(['SAME_BACKEND_CONNECTION',q.backend_pid===previousPid,true,q.backend_pid===previousPid]);
 return checks.find(c=>!c[1])||null;
}
function safePreflightValue(value){
 if(typeof value==='boolean')return String(value);
 if(typeof value==='number')return Number.isSafeInteger(value)&&Math.abs(value)<=1000000000?String(value):'NUMBER_OUTSIDE_SAFE_DIAGNOSTIC_RANGE';
 if(value==='POSTGRESQL_17')return value;
 if(value===null)return 'NULL';
 return 'TYPE_'+typeof value;
}
function preflightRefusal(detail){
 catalogCheck=detail[0];preflightDetail=detail;check(false,'TARGET_STATE_CHANGED');
}
function targetPreflightDiagnosticSelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const base={database_name:TARGET.database,current_role:'SYNTHETIC_ADMIN',session_role:'SYNTHETIC_ADMIN',can_create_role:true,server_version_num:'170012',public_relations:0,public_routines:1,reserved_roles:0,private_schemas:0,existing_probe:null,backend_pid:123};
 const rejected=(patch,expected,pid=null)=>{const d=preflightMismatch(Object.assign({},base,patch),pid);return Boolean(d&&d[0]===expected);};
 t(preflightMismatch(base,null)===null);t(preflightMismatch(base,123)===null);
 t(rejected({database_name:'SYNTHETIC_OTHER'},'TARGET_DATABASE_MATCH'));
 t(rejected({current_role:'SYNTHETIC_OTHER'},'CURRENT_AND_SESSION_ROLE_MATCH'));
 t(rejected({can_create_role:false},'ADMIN_CAN_CREATE_ROLE'));
 t(rejected({server_version_num:'160012'},'POSTGRESQL_17_FAMILY'));
 t(rejected({server_version_num:'180000'},'POSTGRESQL_17_FAMILY'));
 t(rejected({public_relations:1},'PUBLIC_RELATION_COUNT'));
 t(rejected({public_routines:0},'PUBLIC_ROUTINE_COUNT'));
 t(rejected({public_routines:2},'PUBLIC_ROUTINE_COUNT'));
 t(rejected({reserved_roles:1},'RESERVED_ROLE_COUNT'));
 t(rejected({private_schemas:1},'PRIVATE_SCHEMA_COUNT'));
 t(rejected({existing_probe:'SYNTHETIC_PROBE'},'PROBE_OBJECT_ABSENT'));
 t(rejected({backend_pid:124},'SAME_BACKEND_CONNECTION',123));
 t(rejected({public_relations:'0'},'PUBLIC_RELATION_COUNT'));
 t(safePreflightValue('DO_NOT_DISCLOSE')==='TYPE_string');
 t(safePreflightValue(3)==='3');
 console.log('TargetPreflightDiagnosticRegressionSelfTests='+count+' PASS');
 console.log('TargetAcceptanceRules=ONE_EXACT_PINNED_EXISTING_RLS_ROUTINE_NOT_ARBITRARY_COUNT');
 console.log('WriteStatementScope=NARROWED_ROLE_SWITCH_STATEMENTS_REMOVED_NO_NEW_SQL');
 console.log('PreflightDiagnostics=FIXED_CHECK_NAMES_COUNTS_OR_MASKED_IDENTITY_FLAGS');
}
function existingRlsBaselineSelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const fresh=()=>JSON.parse(JSON.stringify(EXISTING_RLS_BASELINE));
 t(validExistingRls([fresh()]));
 const reordered={};for(const k of Object.keys(EXISTING_RLS_BASELINE).reverse())reordered[k]=fresh()[k];t(validExistingRls([reordered]));
 for(const rows of [[],[fresh(),fresh()],null,{},[null]])t(!validExistingRls(rows));
 for(const patch of [{schema_name:'other'},{routine_name:'other'},{arguments:'integer'},{routine_kind:'p'},{owner_role:'other'},{language:'sql'},{security_definer:false},{return_type:'void'},{definition_sha256:'0'.repeat(64)},{function_settings:[]},{function_settings:['search_path=public']},{execute_acl:null},{execute_acl:'{=X/postgres}'},{owning_extension:'other'},{event_trigger_attachments:[]},{event_trigger_attachments:null},{extra:'unreviewed'}])t(!validExistingRls([Object.assign(fresh(),patch)]));
 for(const key of Object.keys(EXISTING_RLS_BASELINE)){const b=fresh();delete b[key];t(!validExistingRls([b]));}
 for(const patch of [{event:'ddl_command_start'},{owner_role:'other'},{command_tags:['CREATE TABLE']},{command_tags:['CREATE TABLE AS','CREATE TABLE','SELECT INTO']},{enabled_mode:'D'},{trigger_name:'other'},{extra:true}]){const b=fresh();Object.assign(b.event_trigger_attachments[0],patch);t(!validExistingRls([b]));}
 const duplicate=fresh();duplicate.event_trigger_attachments.push(duplicate.event_trigger_attachments[0]);t(!validExistingRls([duplicate]));
 t(FIXED_SQL.has(SQL.existingRls));
 for(const sql of ['ALTER EVENT TRIGGER ensure_rls DISABLE','DROP EVENT TRIGGER ensure_rls','DROP FUNCTION public.rls_auto_enable()','ALTER FUNCTION public.rls_auto_enable() SECURITY INVOKER'])t(!FIXED_SQL.has(sql));
 t(CORE_FINGERPRINT_SQL.includes("'event_triggers'"));
 console.log('ExactExistingRlsBaselineRegressionSelfTests='+count+' PASS');
 console.log('ExistingRlsDefinitionOwnerSettingsAclExtensionAndTrigger=EXACT_PINNED_READ_ONLY_BASELINE');
 console.log('ExistingRlsObjectsModifiedDisabledOrExecutedDirectly=false');
}
function sessionTextArrayMetadataSelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 t(SQL.session.includes('pg_catalog.current_schemas(false)::pg_catalog.text[] AS schemas'));
 t(SQL.session.split('pg_catalog.current_schemas(false)').length===2);
 t(FIXED_SQL.has(SQL.session));
 t(!FIXED_SQL.has(SQL.session.replace('::pg_catalog.text[] AS schemas',' AS schemas')));
 const row={path:CANONICAL_PATH,schemas:['pg_catalog','public'],temp_schema:''};
 t(validFrame(row,false));
 t(validFrame({path:CANONICAL_PATH,schemas:['pg_catalog','public','pg_temp_7'],temp_schema:'pg_temp_7'},true));
 for(const value of ['{pg_catalog,public}','["pg_catalog","public"]','pg_catalog,public','',null,{},[],['public','pg_catalog'],['pg_catalog'],['pg_catalog','public','extensions'],['pg_catalog','public',null]])t(!validFrame(Object.assign({},row,{schemas:value}),false));
 t(!validFrame({path:CANONICAL_PATH,schemas:['pg_temp_7','pg_catalog','public'],temp_schema:'pg_temp_7'},true));
 t(!validFrame({path:CANONICAL_PATH,schemas:['pg_catalog','public','pg_temp_8'],temp_schema:'pg_temp_7'},true));
 t(!Array.from(FIXED_SQL).some(sql=>/^GRANT\b|^REVOKE\b|^COMMIT\b|^DROP\b/i.test(sql)));
 console.log('SessionTextArrayMetadataRegressionSelfTests='+count+' PASS');
 console.log('ProbeSessionMetadataSchemaList=EXPLICIT_PG_CATALOG_TEXT_ARRAY');
 console.log('SchemaStringsMalformedListsWrongOrderAndForeignTemp=STILL_REFUSED');
 console.log('NativeTextArrayDecodingAndEffectiveSchemas=NOT_PROVEN_BY_LOCAL_MOCKS');
}
async function preflight(){
 stage='SESSION_TARGET_PREFLIGHT';preflightDetail=null;catalogCheck=null;
 const result=await query(SQL.preflight,[['police_beta_owner',RUNTIME,'police_beta_lookup_locker']]);
 if(result.rows.length!==1)preflightRefusal(['PREFLIGHT_ROW_COUNT',false,1,result.rows.length]);
 const q=result.rows[0],mismatch=preflightMismatch(q,backendPid);if(mismatch)preflightRefusal(mismatch);
 await verifyExistingRls('PREFLIGHT');backendPid=q.backend_pid;return q;
}
const SESSION_DIAGNOSTIC_KEYS=Object.freeze([
 'SHOW_PATH_IS_STRING','SHOW_PATH_CANONICAL','SHOW_EQUALS_CURRENT_SETTING',
 'DATABASE_MATCH','CURRENT_ROLE_MATCH','SESSION_ROLE_MATCH','BACKEND_MATCH',
 'CONFIGURED_PATH_IS_STRING','CONFIGURED_PATH_CANONICAL','SCHEMAS_IS_ARRAY','SCHEMAS_IS_STRING',
 'OWN_TEMP_IS_STRING','OWN_TEMP_NAME_VALID','SCHEMA_ORDER_MATCH','EXPECTED_TEMP_PRESENCE_MATCH',
 'EFFECTIVE_CONTAINS_CATALOG','EFFECTIVE_CONTAINS_PUBLIC','EFFECTIVE_CONTAINS_OWN_TEMP'
]);
function frameDiagnostics(shown,row,expectedRole,sessionRole,pid,tempExpected){
 const a=shown||{},r=row||{},isArray=Array.isArray(r.schemas),temp=typeof r.temp_schema==='string'?r.temp_schema:'';
 return Object.freeze({
  SHOW_PATH_IS_STRING:typeof a.search_path==='string',SHOW_PATH_CANONICAL:a.search_path===CANONICAL_PATH,
  SHOW_EQUALS_CURRENT_SETTING:a.search_path===r.path,
  DATABASE_MATCH:r.database_name===TARGET.database,CURRENT_ROLE_MATCH:r.current_role===expectedRole,
  SESSION_ROLE_MATCH:r.session_role===sessionRole,BACKEND_MATCH:r.backend_pid===pid,
  CONFIGURED_PATH_IS_STRING:typeof r.path==='string',CONFIGURED_PATH_CANONICAL:r.path===CANONICAL_PATH,
  SCHEMAS_IS_ARRAY:isArray,SCHEMAS_IS_STRING:typeof r.schemas==='string',
  OWN_TEMP_IS_STRING:typeof r.temp_schema==='string',OWN_TEMP_NAME_VALID:typeof r.temp_schema==='string'&&(!temp||/^pg_temp_[0-9]+$/.test(temp)),
  SCHEMA_ORDER_MATCH:isArray&&same(r.schemas,['pg_catalog','public'].concat(temp?[temp]:[])),
  EXPECTED_TEMP_PRESENCE_MATCH:tempExpected===undefined||Boolean(r.temp_schema)===tempExpected,
  EFFECTIVE_CONTAINS_CATALOG:isArray&&r.schemas.includes('pg_catalog'),
  EFFECTIVE_CONTAINS_PUBLIC:isArray&&r.schemas.includes('public'),
  EFFECTIVE_CONTAINS_OWN_TEMP:isArray&&Boolean(temp)&&r.schemas.includes(temp)
 });
}
function sessionDiagnosticLines(detail){return detail&&typeof detail==='object'?SESSION_DIAGNOSTIC_KEYS.filter(k=>typeof detail[k]==='boolean').map(k=>'SessionFrameDiagnostic_'+k+'='+detail[k]):[];}
function diagnosticSnapshot(){return {stage,catalogCheck,preflightDetail,sessionFrameDetail};}
function restoreDiagnosticSnapshot(snapshot){stage=snapshot.stage;catalogCheck=snapshot.catalogCheck;preflightDetail=snapshot.preflightDetail;sessionFrameDetail=snapshot.sessionFrameDetail;}
function sessionDiagnosticSelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const shown={search_path:CANONICAL_PATH},row={database_name:TARGET.database,current_role:'SYNTHETIC_ADMIN',session_role:'SYNTHETIC_ADMIN',backend_pid:123,path:CANONICAL_PATH,schemas:['pg_catalog','public'],temp_schema:''};
 const make=(a,r,temp)=>frameDiagnostics(a,r,'SYNTHETIC_ADMIN','SYNTHETIC_ADMIN',123,temp);
 const good=make(shown,row,false);t(good.SHOW_PATH_CANONICAL);t(good.SCHEMA_ORDER_MATCH);t(good.SCHEMAS_IS_ARRAY);t(!good.SCHEMAS_IS_STRING);t(!good.EFFECTIVE_CONTAINS_OWN_TEMP);
 for(const pair of [
  [{database_name:'SYNTHETIC_OTHER'},'DATABASE_MATCH'],[{current_role:'SYNTHETIC_OTHER'},'CURRENT_ROLE_MATCH'],
  [{session_role:'SYNTHETIC_OTHER'},'SESSION_ROLE_MATCH'],[{backend_pid:124},'BACKEND_MATCH'],
  [{path:'SYNTHETIC_OTHER'},'CONFIGURED_PATH_CANONICAL'],[{schemas:['public','pg_catalog']},'SCHEMA_ORDER_MATCH'],
  [{schemas:'{pg_catalog,public}'},'SCHEMAS_IS_ARRAY'],[{temp_schema:'SYNTHETIC_OTHER'},'OWN_TEMP_NAME_VALID'],
  [{temp_schema:null},'OWN_TEMP_IS_STRING']
 ])t(make(shown,Object.assign({},row,pair[0]),false)[pair[1]]===false);
 t(make({search_path:'SYNTHETIC_OTHER'},row,false).SHOW_PATH_CANONICAL===false);
 t(make(shown,row,true).EXPECTED_TEMP_PRESENCE_MATCH===false);
 const temp=Object.assign({},row,{schemas:['pg_catalog','public','pg_temp_7'],temp_schema:'pg_temp_7'});
 t(make(shown,temp,true).SCHEMA_ORDER_MATCH);t(make(shown,temp,true).EFFECTIVE_CONTAINS_OWN_TEMP);
 t(make(null,null,false).SHOW_PATH_IS_STRING===false);
 const lines=sessionDiagnosticLines(Object.assign({},good,{UNKNOWN_SECRET:'DO_NOT_PRINT',SHOW_PATH_IS_STRING:'DO_NOT_PRINT'}));
 t(lines.every(line=>/^SessionFrameDiagnostic_[A-Z_]+=(true|false)$/.test(line)));
 t(!lines.join('\n').includes('DO_NOT_PRINT'));t(lines.length===SESSION_DIAGNOSTIC_KEYS.length-1);
 t(sessionDiagnosticLines(null).length===0);
 const saved=diagnosticSnapshot();
 try{
  stage='SYNTHETIC_FAILED_FRAME';catalogCheck='SYNTHETIC_ORIGINAL_CHECK';preflightDetail=null;sessionFrameDetail=good;
  const failure=diagnosticSnapshot();stage='SYNTHETIC_RESTORATION';catalogCheck='SYNTHETIC_LATER_CHECK';sessionFrameDetail=null;
  restoreDiagnosticSnapshot(failure);t(stage==='SYNTHETIC_FAILED_FRAME');t(catalogCheck==='SYNTHETIC_ORIGINAL_CHECK');t(sessionFrameDetail===good);t(preflightDetail===null);
 }finally{restoreDiagnosticSnapshot(saved);}
 t(stage===saved.stage&&catalogCheck===saved.catalogCheck&&sessionFrameDetail===saved.sessionFrameDetail);
 console.log('SessionFailureDiagnosticRegressionSelfTests='+count+' PASS');
 console.log('SessionFailureLabelsAndBooleanDiagnosticsPreservedAcrossSuccessfulRestoration=LOCAL_CONTRACT');
 console.log('SessionAcceptancePredicates=UNCHANGED_STRICT_ARRAY_AND_EXACT_ORDER');console.log('WriteSqlAllowlist=NARROWED_ADMIN_SUBSET_NO_ROLE_SWITCHES_OR_GRANTS');
}
async function observe(label,expectedRole,tempExpected){
 stage='SESSION_FRAME_'+label;sessionFrameDetail=null;catalogCheck=label+'_SHOW_ROW_COUNT';const shown=await one(SQL.show);catalogCheck=label+'_METADATA_ROW_COUNT';const r=await one(SQL.session);sessionFrameDetail=frameDiagnostics(shown,r,expectedRole,beforeSession.session_role,backendPid,tempExpected);named(label+'_SHOW_MATCHES_CURRENT_SETTING',shown.search_path===CANONICAL_PATH&&shown.search_path===r.path);named(label+'_IDENTITY',r.database_name===TARGET.database&&r.current_role===expectedRole&&r.session_role===beforeSession.session_role&&r.backend_pid===backendPid);named(label+'_PATH_AND_SCHEMAS',validFrame(r,tempExpected));console.log('ManualSessionFrame='+label+' PASS');return r;
}
async function verifyTemp(expectedNamespace){
 stage='ONE_EMPTY_TEMP_TABLE_CATALOG';const r=await one(SQL.tempCatalog,undefined,'TEMP_BOUNDARY'),count=await one(SQL.emptyTemp,undefined,'TEMP_BOUNDARY');named('SINGLE_EMPTY_TEMP_OBJECT',r.relpersistence==='t'&&r.relkind==='r'&&r.relnatts===1&&!r.relrowsecurity&&!r.relforcerowsecurity&&r.owner===beforeSession.session_role&&r.nspname===expectedNamespace&&r.no_extra_acl===true&&r.expected_columns===1&&r.user_triggers===0&&count.total==='0','TEMP_BOUNDARY');console.log('SingleTemporaryTableShapeOwnerAndEmptyCount=PASS');
}
async function verifyExistingRls(label){const rows=await query(SQL.existingRls);named(label+'_EXACT_EXISTING_RLS_BASELINE',validExistingRls(rows.rows),'PUBLIC_BOUNDARY');console.log('ExistingRlsRoutineAndTriggerBaseline='+label+' PASS');}
async function verifyPublic(){stage='PUBLIC_BOUNDARY_RECHECK';const b=await one(SQL.publicBoundary,undefined,'PUBLIC_BOUNDARY');named('NO_NEW_PUBLIC_OR_APPLICATION_PRIVATE_OBJECTS',b.relations===0&&b.routines===1&&b.private_schemas===0,'PUBLIC_BOUNDARY');await verifyExistingRls('IN_TRANSACTION');}
async function runProbe(){
 stage='CREATE_SINGLE_NONLOGIN_ROLE';catalogCheck='CREATE_NONLOGIN_ROLE_STATEMENT';sessionFrameDetail=null;
 await query(CREATE_ROLE);const r=await one(SQL.role,[RUNTIME],'ROLE_BOUNDARY');named('RESTRICTED_NONLOGIN_ROLE',validRole(r),'ROLE_BOUNDARY');
 console.log('SingleRoleNonLoginRestrictedAndNoParentMembership=PASS');console.log('RuntimeInheritedTempPermissionObserved='+r.inherited_temp_permission);console.log('NewPrivilegeGrantsOrPublicAclChanges=false');
 stage='APPLY_SINGLE_EXISTING_ROLE_DATABASE_DEFAULT';catalogCheck='STORE_ROLE_DATABASE_DEFAULT';sessionFrameDetail=null;
 await query(ROLE_DEFAULT);const stored=await query(SQL.roleDefault,[RUNTIME]);named('EXACT_STORED_ROLE_DATABASE_DEFAULT',stored.rows.length===1&&stored.rows[0].datname===TARGET.database&&stored.rows[0].rolname===RUNTIME&&same(stored.rows[0].setconfig,['search_path='+CANONICAL_PATH]),'STORED_DEFAULT_MISMATCH');console.log('StoredRoleDatabaseSearchPathDefault=PASS');
 stage='MANUAL_CANONICAL_PATH_ADMIN';catalogCheck='SET_ADMIN_LOCAL_PATH_STATEMENT';sessionFrameDetail=null;
 await query(SET_PATH);const admin=await observe('ADMIN_CANONICAL',beforeSession.session_role);
 console.log('InitialOwnTempNamespaceAlreadyPresent='+Boolean(admin.temp_schema));if(admin.temp_schema)console.log('NoTempNamespaceCase=NOT_EXERCISED_EXISTING_NAMESPACE_PRESERVED');
 stage='CREATE_ONE_EMPTY_TEMP_AS_ORIGINAL_SESSION_ROLE';catalogCheck='CREATE_APPROVED_EMPTY_TEMP_STATEMENT';sessionFrameDetail=null;
 await query(CREATE_TEMP);const own=await observe('ADMIN_WITH_EMPTY_TEMP',beforeSession.session_role,true);await verifyTemp(own.temp_schema);
 const roleAgain=await one(SQL.role,[RUNTIME],'ROLE_BOUNDARY');named('RESTRICTED_NONLOGIN_ROLE_AFTER_ADMIN_TEMP',validRole(roleAgain),'ROLE_BOUNDARY');await verifyPublic();
 console.log('AdministratorCanonicalPathAndOwnTempLastFrames=PASS');console.log('TemporaryTableCreatedByAdministrativeSessionRole=EMPTY_ONLY');
 console.log('RestrictedRoleTempCreationOrTempTableRead=NOT_TESTED_NO_GRANTS_ADDED');console.log('RoleDefaultAppliedAtFreshRuntimeLogin=NOT_TESTED');
 console.log('NewApplicationScopeFunctionExecuted=false');console.log('PublicOrApplicationControlRowsCreated=0');
}
function adminSubsetBoundarySelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const ca=path.resolve('SYNTHETIC_CA.crt'),head=['node','probe.js'];
 t(adminSubsetMode(head.concat(['--local-review-only']),'win32')==='LOCAL');
 t(adminSubsetMode(head.concat([ADMIN_SUBSET_MODE,'--ca-file',ca]),'win32')==='ADMIN_SUBSET');
 for(const args of [head,head.concat(['--session-settings-rollback-only','--ca-file',ca]),head.concat([ADMIN_SUBSET_MODE]),head.concat([ADMIN_SUBSET_MODE,'--ca-file','relative.crt']),head.concat([ADMIN_SUBSET_MODE,'--wrong',ca]),head.concat([ADMIN_SUBSET_MODE,'--ca-file',ca,'extra']),head.concat(['--local-review-only','extra'])])t(adminSubsetMode(args,'win32')===null);
 t(adminSubsetMode(head.concat(['--local-review-only']),'linux')===null);t(adminSubsetMode(null,'win32')===null);
 for(const sql of ['SET LOCAL ROLE police_beta_runtime','SET LOCAL ROLE NONE','SET ROLE police_beta_runtime','RESET ROLE','SET SESSION AUTHORIZATION police_beta_runtime','GRANT police_beta_runtime TO postgres','GRANT TEMPORARY ON DATABASE postgres TO police_beta_runtime'])t(!FIXED_SQL.has(sql));
 t(!Array.from(FIXED_SQL).some(sql=>/^(?:SET\s+(?:(?:LOCAL|SESSION)\s+)?ROLE|RESET\s+ROLE|SET\s+(?:LOCAL\s+|SESSION\s+)?AUTHORIZATION|GRANT|REVOKE)\b/i.test(sql)));
 const body=runProbe.toString();t(!/SET_RUNTIME|RESET_ROLE|RESTRICTED_ROLE_BEFORE_PROBE_TABLE|RESTRICTED_ROLE_TEMP_LAST/.test(body));
 t(body.split('await query(CREATE_ROLE)').length===2);t(body.split('await query(ROLE_DEFAULT)').length===2);t(body.split('await query(CREATE_TEMP)').length===2);
 t(body.includes("observe('ADMIN_CANONICAL',beforeSession.session_role)"));t(body.includes("observe('ADMIN_WITH_EMPTY_TEMP',beforeSession.session_role,true)"));
 t(scopeStatusLines().includes('ProbeScope=ADMINISTRATOR_ONLY_SUBSET'));t(scopeStatusLines().includes('OriginalFullSessionProbe=NOT_COMPLETED'));
 t(scopeStatusLines().includes('RestrictedRoleSessionFrames=NOT_TESTED'));t(scopeStatusLines().includes('FreshRuntimeLogin=NOT_TESTED'));t(scopeStatusLines().includes('RoleSwitchAttempted=false'));
 console.log('AdministratorSubsetBoundaryRegressionSelfTests='+count+' PASS');
 console.log('LegacyFullProbeInvocation=REFUSED');console.log('RoleSwitchAndMembershipGrantStatements=ABSENT_FROM_ALLOWED_SQL');
 console.log('AdminSubsetWorkflowChecks=SOURCE_CONTRACT_ONLY_NOT_NATIVE_DATABASE_EXECUTION');
}
async function main(){
 console.log('SUPABASE RUNTIME SESSION ADMINISTRATOR-ONLY SUBSET: one non-login role/default, one EMPTY temporary table; no role switch or installation.');console.log('RuntimeSessionProbeRevision=6_ADMINISTRATOR_ONLY_SUBSET');for(const line of scopeStatusLines())console.log(line);
 const mode=adminSubsetMode(process.argv,process.platform);check(mode!==null,'EXPLICIT_MODE_REQUIRED');const local=mode==='LOCAL';stage='LOCAL_BOUNDARY_SELF_TESTS';localSelfTests();targetPreflightDiagnosticSelfTests();existingRlsBaselineSelfTests();sessionDiagnosticSelfTests();sessionTextArrayMetadataSelfTests();adminSubsetBoundarySelfTests();const b=review();recheck(b);
 if(local){console.log('SUPABASE_RUNTIME_SESSION_ADMIN_SUBSET_LOCAL_REVIEW_PASSED');console.log('PostgresDriverApplicationOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('FilesSourceProbeOrReviewModified=false');console.log('RolesSettingsGrantsOrTemporaryObjectsApplied=false');console.log('NativeCatalogSessionTempAndFreshLoginBehavior=NOT_TESTED');console.log('BetaDeploymentReady=false');return;}
 check(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'&&!process.env.PGOPTIONS,'TLS_BYPASS_DETECTED');stage='CA_FILE';const ca=loadCa(process.argv[4]);stage='PASSWORD_INPUT';let password=await readPassword();const Client=require('pg').Client;stage='CONNECT';client=new Client(Object.assign({},TARGET,{password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,application_name:'police-beta-session-admin-subset'}));password=undefined;client.on('error',()=>{});client.on('notice',recordNotice);await client.connect();check(client.connection&&client.connection.stream&&client.connection.stream.encrypted===true&&client.connection.stream.authorized===true,'TLS_NOT_CONFIRMED');console.log('CertificateVerifyingTlsAndExpectedHostname=PASS');
 const target=await preflight();console.log('TargetPostgreSQL='+target.server_version);beforeSession=await one(SQL.session);beforeState=await fingerprints();console.log('ExpectedZeroPublicRelationsExactExistingRlsAndAbsentReservedRoles=PASS');
 let error,failedDiagnostics;try{stage='BEGIN_SESSION_PROBE';await query('BEGIN');inTransaction=true;await query("SET LOCAL lock_timeout='3s'");await query("SET LOCAL statement_timeout='20s'");await query("SET LOCAL idle_in_transaction_session_timeout='60s'");stage='COOPERATIVE_REHEARSAL_LOCK';check((await one(SQL.lock)).acquired===true,'CONCURRENT_REHEARSAL');await runProbe();}catch(e){error=e;failedDiagnostics=diagnosticSnapshot();}
 stage='SESSION_PROBE_OUTER_ROLLBACK';const rolled=await query('ROLLBACK');check(rolled.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;console.log('RollbackAcknowledged=true');
 stage='SESSION_PROBE_POST_ROLLBACK';const after=await fingerprints();named('CHECKED_CATALOG_ROLE_DEFAULT_NAMESPACE_RESTORATION',same(after,beforeState),'CATALOG_NOT_RESTORED');const sessionAfter=await one(SQL.session);named('ORIGINAL_SESSION_SETTINGS_AND_BACKEND_RESTORED',same(sessionAfter,beforeSession),'CATALOG_NOT_RESTORED');await preflight();recheck(b);console.log('RoleDefaultNamespaceAndExistingCatalogFingerprintsRestored=PASS');console.log('OriginalSessionRolePathTimeoutsAndBackendRestored=PASS');console.log('TemporaryRuntimeRoleAbsentAfterRollback=true');console.log('TemporaryRoleDatabaseDefaultAbsentAfterRollback=true');console.log('TemporaryProbeObjectAbsentAfterRollback=true');console.log('PublicRelationsAndApplicationPrivateSchemaAfterRollback=0');console.log('ExistingPublicRlsRoutineAndTriggerPreserved=true');
 if(error){restoreDiagnosticSnapshot(failedDiagnostics);throw error;}adminSubsetCompleted=true;console.log('ExactlyOneEmptyTemporaryTableCreatedThenRolledBack=true');console.log('ExactlyOneRestrictedNonLoginRoleAndOneDefaultRolledBack=true');console.log('PublicRowsApplicationSchemaControlsFunctionsAndGrantsCreated=false');console.log('ExistingPublicOrDatabaseAclChanged=false');console.log('NativeStoredDefaultAndAdministratorSessionFrames=PASS');for(const line of scopeStatusLines())console.log(line);console.log('AdministratorSubsetPassedDoesNotCompleteOriginalFullSessionProbe=true');console.log('ActualApplicationScopeProviderFreshLoginAuthAndBusinessPaths=NOT_TESTED');console.log('CompleteApplicationGrantPlan=NOT_COMPLETED');console.log('FilesEnvSourceProbeReviewOrCertificateModified=false');console.log('GitOrRenderActionsPerformed=false');console.log('ServerLogsStatisticsAndOidCounters=NOT_ROLLED_BACK');console.log('DiagnosticNoticeCount='+noticeCount);printNotices();console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{process.exitCode=1;const issue=e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'PROBE_FAILED';const code=e&&typeof e.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(e.code)?e.code:'NOT_REPORTED';console.error('SUPABASE_RUNTIME_SESSION_ADMIN_SUBSET_ROLLBACK_PROBE_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+issue);console.error('FailureCode='+code);if(catalogCheck)console.error('CatalogCheck='+catalogCheck);for(const line of sessionDiagnosticLines(sessionFrameDetail))console.error(line);if(issue==='TARGET_STATE_CHANGED'&&preflightDetail){console.error('PreflightExpected='+safePreflightValue(preflightDetail[2]));console.error('PreflightObserved='+safePreflightValue(preflightDetail[3]));}if(sourceCheck&&/^[A-Za-z0-9_./-]+$/.test(sourceCheck))console.error('SourceCheck='+sourceCheck);if(e instanceof ReferenceError)console.error('HelperImplementationFault=REFERENCE_ERROR');else if(e instanceof TypeError)console.error('HelperImplementationFault=TYPE_ERROR');printNotices();console.error(ISSUES[issue]);console.error('Do not rerun, delete roles/objects, add grants, repair hashes or disable TLS.');console.error('Share only sanitized status, never raw errors, credentials or review JSON.');}).finally(async()=>{
 if(client){if(inTransaction){try{const q=await query('ROLLBACK');inTransaction=false;console.error('FinalRollbackAcknowledged='+(q.command==='ROLLBACK'));}catch{console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}console.error('FinalCatalogAndSessionRestoration=NOT_VERIFIED_STOP');}try{await client.end();console.log('StandaloneConnectionClosed=true');if(adminSubsetCompleted)console.log('SUPABASE_RUNTIME_SESSION_ADMIN_SUBSET_ROLLBACK_PROBE_PASSED');}catch{process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}}
});
