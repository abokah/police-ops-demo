'use strict';
/** APPROVED TABLE-LOCAL HARDENING ONLY: one empty public table, four fixed RESTRICT revokes, rollback.
 * Only the four approved canary-local REVOKEs are added. No roles, grants, policies,
 * login/passwords, session-role switches, RLS ALTER,
 * application installs, row inserts, explicit cleanup or repairs are permitted.
 * Existing DDL triggers may execute normally because CREATE TABLE is approved.
 * Native RLS/ACL flags are observed, not assumed to be safe or application-ready.
 * --local-review-only
 * --one-empty-table-local-hardening-rollback-only --ca-file <absolute authenticated CA path>
 * Password only through masked PowerShell stdin. Never put it in argv or files.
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
const ROLE_DEFAULT='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;'; // Pinned review DATA ONLY, never an allowed statement.
const ISSUES=Object.freeze({
 EXPLICIT_MODE_REQUIRED:'Use only the exact documented local or approved rollback command on Windows.',
 CHECKPOINT_MISMATCH:'The pinned session/parent review, source manifest, completion summary or exact default differs. Do not repair hashes.',
 SOURCE_CHANGED:'A protected input, original source, virtual-module installation state or source inventory changed. Stop.',
 SELF_TEST_FAILED:'A local probe-contract regression failed. Do not connect or bypass checks.',
 FILE_UNSAFE:'A metadata/source file is missing, replaced, oversized, linked or changed while being read.',
 SQL_SCOPE_REFUSED:'The query is outside the fixed approved one-public-table allowlist. It was not dispatched.',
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
 CANARY_BOUNDARY:'The fixed table, column, owner, ACL or unexpected policy/trigger shape differs. No repair was attempted.',
 EMPTY_VERIFICATION_BOUNDARY:'Forced RLS would make an owner count ambiguous. Stop without changing RLS or policies.',
 HARDENING_BOUNDARY:'The table-local revoke acknowledgement, owner, shape, policies or RLS flags differ. No repair was attempted.',
 EFFECTIVE_ACL_BOUNDARY:'An effective table/column privilege, missing subject, owner right or role-switch-to-owner path differs. No grants were added.',
 CANARY_BASELINE_CHANGED:'The new canary RLS flags or ACL differ from the previously observed baseline. Do not repair hashes or broaden scope.',
 PROBE_FAILED:'A probe stage failed. Share sanitized status only, never raw errors, credentials or review JSON.'
});
let stage='INPUT',client,inTransaction=false,completed=false,restorationVerified=false,beforeState=null,beforeSession=null,backendPid=null,observation=null,hardeningVerified=false;
let sourceCheck=null,catalogCheck=null,noticeCount=0,preflightDetail=null;const notices=[],protectedInputs=new Map();let inputsSealed=false;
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
 verifySources(b);console.log('PinnedPassedSessionReviewAndCompletion=PASS');console.log('PinnedParentSqlAndUnchangedApplicationPrivilegeProposals=PASS');console.log('SessionRoleDefaultProposal=PINNED_REVIEW_DATA_NOT_APPLIED_BY_CANARY');console.log('All44DraftModuleHashesMatched=PASS');console.log('ProbeTextArrayCastMatchesPinnedApplicationDraftExpression=PASS');console.log('Other43DraftModulesAndCandidateSql=UNCHANGED');console.log('SourceAndVirtualModuleInstallationState=UNCHANGED');console.log('ProtectedInputsReadSoFar='+protectedInputs.size);return b;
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
 'public_types',(SELECT COALESCE(jsonb_agg(jsonb_build_array(t.oid::text,t.typname,t.typtype::text,t.typowner::text,t.typrelid::text,t.typelem::text,t.typarray::text,t.typacl) ORDER BY t.oid),'[]'::jsonb) FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public'),
 'public_policies',(SELECT COALESCE(jsonb_agg(jsonb_build_array(p.oid::text,p.polrelid::text,p.polname,p.polcmd::text,p.polpermissive,p.polroles,p.polqual::text,p.polwithcheck::text) ORDER BY p.oid),'[]'::jsonb) FROM pg_catalog.pg_policy p JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'),
 'public_columns',(SELECT COALESCE(jsonb_agg(jsonb_build_array(a.attrelid::text,a.attnum,a.attname,a.atttypid::text,a.atttypmod,a.attnotnull,a.atthasdef,a.attidentity::text,a.attgenerated::text,a.attisdropped,a.attacl) ORDER BY a.attrelid,a.attnum),'[]'::jsonb) FROM pg_catalog.pg_attribute a JOIN pg_catalog.pg_class c ON c.oid=a.attrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND a.attnum>0),
 'public_constraints',(SELECT COALESCE(jsonb_agg(jsonb_build_array(k.oid::text,k.conname,k.contype::text,k.conrelid::text,k.condeferrable,k.condeferred,k.convalidated,k.conbin::text) ORDER BY k.oid),'[]'::jsonb) FROM pg_catalog.pg_constraint k JOIN pg_catalog.pg_namespace n ON n.oid=k.connamespace WHERE n.nspname='public'),
 'public_triggers',(SELECT COALESCE(jsonb_agg(jsonb_build_array(t.oid::text,t.tgrelid::text,t.tgname,t.tgfoid::text,t.tgtype,t.tgenabled::text,t.tgisinternal,t.tgqual::text) ORDER BY t.oid),'[]'::jsonb) FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_class c ON c.oid=t.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'),
 'extensions',(SELECT COALESCE(jsonb_agg(jsonb_build_array(e.extname,e.extversion,n.nspname,e.extowner::text) ORDER BY e.extname),'[]'::jsonb) FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace)
) AS state`;
function recordNotice(n){noticeCount++;if(notices.length>=8)return;const safe=(v,r)=>typeof v==='string'&&r.test(v)?v:'NOT_REPORTED';notices.push({stage:safe(stage,/^[A-Z0-9_]+$/),code:safe(n&&n.code,/^[0-9A-Z]{5}$/),severity:safe(n&&n.severity,/^[A-Z]{1,16}$/),routine:safe(n&&n.routine,/^[A-Za-z0-9_]{1,120}$/)});}
function printNotices(){for(const n of notices)console.log('DiagnosticNoticeMetadata=Stage:'+n.stage+' SQLSTATE:'+n.code+' Severity:'+n.severity+' Routine:'+n.routine);if(noticeCount>notices.length)console.log('DiagnosticNoticeMetadataShown='+notices.length+' of '+noticeCount);}
function safePreflightValue(value){
 if(typeof value==='boolean')return String(value);
 if(typeof value==='number')return Number.isSafeInteger(value)&&Math.abs(value)<=1000000000?String(value):'NUMBER_OUTSIDE_SAFE_DIAGNOSTIC_RANGE';
 if(value==='POSTGRESQL_17')return value;
 if(value===null)return 'NULL';
 return 'TYPE_'+typeof value;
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
const WORKSHEET_FOLDER='beta-consolidated-permission-worksheet-2026-12-07T08-24-30-384Z-b6ab61d0-00e6-49b9-8e25-d0f26fb16f5e';
const WORKSHEET_SHA='d191c3d8da8501a3c23e7586d4f8d4c0fa3e17e2ff821fbe544aa3154dede5c7';
const CANARY_NAME='police_beta_rls_canary_v1';
const CREATE_CANARY='CREATE TABLE public.police_beta_rls_canary_v1 (sentinel boolean)';
const LIVE_MODE='--one-empty-table-local-hardening-rollback-only';
function probeMode(argv,platform){if(platform!=='win32'||!Array.isArray(argv))return null;if(argv.length===3&&argv[2]==='--local-review-only')return 'LOCAL';if(argv.length===5&&argv[2]===LIVE_MODE&&argv[3]==='--ca-file'&&typeof argv[4]==='string'&&path.isAbsolute(argv[4]))return 'CANARY';return null;}
function loadWorksheet(b){
 stage='PINNED_CONSOLIDATED_WORKSHEET';const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',WORKSHEET_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'consolidated-permission-worksheet.review.json'),WORKSHEET_SHA),w=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 check(w.kind==='BETA_CONSOLIDATED_PERMISSION_WORKSHEET_ONLY'&&w.schemaVersion===1&&w.helperRevision===1&&w.installReady===false&&w.readyToApply===false&&w.grantPlanApproved===false&&w.applicationPrivilegePlanComplete===false&&w.sessionReviewSha256===SESSION_SHA&&w.parentSqlReviewSha256===PARENT_SHA&&w.retainedProposalRows.length===139&&w.originalWarningDispositionRows.length===26&&w.originalWarningsCleared===0&&w.namedHeldDecisions.length===3&&w.milestones.length===4&&w.prior48BetaArgumentsWithBoundedSourceTextEvidence===48&&w.remainingBetaArgumentsInPriorInventory===0&&w.sourceModified===false&&w.databaseConnected===false&&w.newGrantMembershipPolicyRevokeOrSettingStatementsDrafted===0,'CHECKPOINT_MISMATCH');
 check(s.kind==='BETA_CONSOLIDATED_PERMISSION_WORKSHEET_COMPLETE'&&s.schemaVersion===1&&s.helperRevision===1&&s.file==='consolidated-permission-worksheet.review.json'&&s.bytes===raw.bytes.length&&s.sha256===WORKSHEET_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.retainedGrantProposals===139&&s.readProposals===56&&s.writeProposals===63&&s.privateExecuteProposals===16&&s.prerequisiteProposals===4&&s.warningRows===26&&s.originalWarningsCleared===0&&s.databaseConnected===false&&s.sourceModified===false,'CHECKPOINT_MISMATCH');
 check(same(w.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(w.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&w.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(w.originalStaticWarningsRetained,b.staticUnresolvedQuerySites),'CHECKPOINT_MISMATCH');
 console.log('PinnedConsolidatedWorksheetAnd139UnapprovedProposals=PASS');console.log('All26WarningsAndD1D2D3=RETAINED_NOT_CLEARED');
}
const PREVIOUS_CANARY_ACL_SHA='350c09f423f5e828cd51311f94f6d8bb3e8dc6a3dd204eb49a2c2289a47d0cdb';
const HARDENING_REVOKES=Object.freeze([
 'REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM PUBLIC RESTRICT',
 'REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM anon RESTRICT',
 'REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM authenticated RESTRICT',
 'REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM service_role RESTRICT'
]);
const TABLE_PRIVILEGES=Object.freeze(['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']);
const COLUMN_PRIVILEGES=Object.freeze(['SELECT','INSERT','UPDATE','REFERENCES']);
const SUBJECTS=Object.freeze(['PUBLIC','anon','authenticated','service_role']);
const CANARY_PUBLIC_CATALOG_KEYS=Object.freeze(['public_relations','public_types','public_policies','public_columns','public_constraints','public_triggers']);

const SQL=Object.freeze({
 existingRls:`SELECT n.nspname AS schema_name,p.proname AS routine_name,pg_catalog.pg_get_function_identity_arguments(p.oid) AS arguments,p.prokind::text AS routine_kind,
 pg_catalog.pg_get_userbyid(p.proowner) AS owner_role,l.lanname AS language,p.prosecdef AS security_definer,pg_catalog.format_type(p.prorettype,NULL) AS return_type,
 CASE WHEN p.prokind IN ('f','p') THEN pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.pg_get_functiondef(p.oid),'UTF8')),'hex') ELSE NULL END AS definition_sha256,
 p.proconfig AS function_settings,COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))::text AS execute_acl,
 (SELECT e.extname FROM pg_catalog.pg_depend d JOIN pg_catalog.pg_extension e ON e.oid=d.refobjid WHERE d.classid='pg_catalog.pg_proc'::pg_catalog.regclass AND d.objid=p.oid AND d.refclassid='pg_catalog.pg_extension'::pg_catalog.regclass AND d.deptype='e') AS owning_extension,
 (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('event',t.evtevent,'owner_role',pg_catalog.pg_get_userbyid(t.evtowner),'command_tags',t.evttags,'enabled_mode',t.evtenabled::text,'trigger_name',t.evtname) ORDER BY t.evtname) FROM pg_catalog.pg_event_trigger t WHERE t.evtfoid=p.oid) AS event_trigger_attachments
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang WHERE n.nspname='public' ORDER BY p.proname,p.oid`,
 session:`SELECT current_database() AS database_name,current_user::text AS current_role,session_user::text AS session_role,pg_catalog.current_setting('search_path') AS path,pg_catalog.current_setting('role') AS role_setting,
 pg_catalog.current_schemas(false)::pg_catalog.text[] AS schemas,pg_catalog.pg_backend_pid() AS backend_pid,
 COALESCE((SELECT n.nspname FROM pg_catalog.pg_namespace n WHERE n.oid=pg_catalog.pg_my_temp_schema()),'') AS temp_schema,
 pg_catalog.current_setting('statement_timeout') AS statement_timeout,pg_catalog.current_setting('lock_timeout') AS lock_timeout,
 pg_catalog.current_setting('idle_in_transaction_session_timeout') AS idle_timeout,pg_catalog.current_setting('transaction_isolation') AS isolation,pg_catalog.current_setting('transaction_read_only') AS read_only`,
 settingsFingerprint:`SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(setdatabase::text,setrole::text,setconfig) ORDER BY setdatabase,setrole),'[]'::jsonb) AS state FROM pg_catalog.pg_db_role_setting`,
 namespaceFingerprint:`SELECT COALESCE(jsonb_agg(jsonb_build_array(oid::text,nspname,nspowner::text,nspacl) ORDER BY oid),'[]'::jsonb) AS state FROM pg_catalog.pg_namespace`,
 lock:`SELECT pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('police-beta-permission-rehearsal-v1',0)) AS acquired`,
 preflight:`SELECT current_database() AS database_name,current_user::text AS current_role,session_user::text AS session_role,pg_catalog.current_setting('server_version') AS server_version,pg_catalog.current_setting('server_version_num') AS server_version_num,pg_catalog.pg_backend_pid() AS backend_pid,
 pg_catalog.has_schema_privilege(current_user,'public','CREATE') AS public_create,
 (SELECT count(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') AS public_relations,
 (SELECT count(*)::integer FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public') AS public_types,
 (SELECT count(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') AS public_routines,
 (SELECT count(*)::integer FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[])) AS reserved_roles,
 (SELECT count(*)::integer FROM pg_catalog.pg_namespace WHERE nspname='private_beta') AS private_schemas,
 pg_catalog.to_regclass('public.police_beta_rls_canary_v1')::text AS existing_probe`,
 canaryCatalog:`SELECT pg_catalog.jsonb_build_object('name',c.relname,'namespace',n.nspname,'owner',pg_catalog.pg_get_userbyid(c.relowner),'kind',c.relkind::text,'persistence',c.relpersistence::text,'column_count',c.relnatts,'rls_enabled',c.relrowsecurity,'rls_forced',c.relforcerowsecurity,'is_partition',c.relispartition,
 'columns',(SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name',a.attname,'type_oid',a.atttypid::text,'not_null',a.attnotnull,'identity',a.attidentity::text,'generated',a.attgenerated::text,'has_default',a.atthasdef,'column_acl_is_null',a.attacl IS NULL) ORDER BY a.attnum) FROM pg_catalog.pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
 'policies',(SELECT count(*)::integer FROM pg_catalog.pg_policy p WHERE p.polrelid=c.oid),
 'user_triggers',(SELECT count(*)::integer FROM pg_catalog.pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal),
 'indexes',(SELECT count(*)::integer FROM pg_catalog.pg_index i WHERE i.indrelid=c.oid),
 'constraints',(SELECT count(*)::integer FROM pg_catalog.pg_constraint k WHERE k.conrelid=c.oid),
 'acl_is_null',c.relacl IS NULL,
 'acl_rows',(SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('grantee_category',CASE WHEN a.grantee=0 THEN 'PUBLIC' WHEN a.grantee=c.relowner THEN 'OWNER' WHEN pg_catalog.pg_get_userbyid(a.grantee) IN ('anon','authenticated','service_role') THEN pg_catalog.pg_get_userbyid(a.grantee) ELSE 'OTHER_ROLE' END,'grantee_fingerprint',pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(a.grantee::text,'UTF8')),'hex'),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.privilege_type,a.is_grantable),'[]'::jsonb) FROM pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) a)) AS state
 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE c.oid=pg_catalog.to_regclass('public.police_beta_rls_canary_v1')`,
 effectiveAcl:`SELECT pg_catalog.jsonb_build_object(
 'subjects',(SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('subject',s.subject,'role_exists',CASE WHEN s.subject='PUBLIC' THEN true ELSE r.oid IS NOT NULL END,'superuser',r.rolsuper,'bypass_rls',r.rolbypassrls,
 'can_set_owner',CASE WHEN s.subject='PUBLIC' THEN NULL ELSE pg_catalog.pg_has_role(r.oid,c.relowner,'SET') END,
 'table_privileges',(SELECT pg_catalog.jsonb_object_agg(p.privilege,pg_catalog.has_table_privilege(s.role_name,c.oid,p.privilege)) FROM pg_catalog.unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']::text[]) p(privilege)),
 'any_column_privileges',(SELECT pg_catalog.jsonb_object_agg(p.privilege,pg_catalog.has_any_column_privilege(s.role_name,c.oid,p.privilege)) FROM pg_catalog.unnest(ARRAY['SELECT','INSERT','UPDATE','REFERENCES']::text[]) p(privilege))) ORDER BY s.subject)
 FROM (VALUES ('PUBLIC','public'),('anon','anon'),('authenticated','authenticated'),('service_role','service_role')) s(subject,role_name) LEFT JOIN pg_catalog.pg_roles r ON r.rolname=s.role_name),
 'owner_table_privileges',(SELECT pg_catalog.jsonb_object_agg(p.privilege,pg_catalog.has_table_privilege(c.relowner,c.oid,p.privilege)) FROM pg_catalog.unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']::text[]) p(privilege))) AS state
 FROM pg_catalog.pg_class c WHERE c.oid=pg_catalog.to_regclass('public.police_beta_rls_canary_v1')`,
 emptyCanary:'SELECT count(*)::text AS total FROM public.police_beta_rls_canary_v1',
 publicBoundary:`SELECT (SELECT count(*)::integer FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') AS relations,
 (SELECT count(*)::integer FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') AS routines,
 (SELECT count(*)::integer FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public') AS types,
 (SELECT count(*)::integer FROM pg_catalog.pg_namespace WHERE nspname='private_beta') AS private_schemas`
});
const TRANSACTION_SQL=Object.freeze(['BEGIN','ROLLBACK',"SET LOCAL lock_timeout='3s'","SET LOCAL statement_timeout='20s'","SET LOCAL idle_in_transaction_session_timeout='60s'"]);
const FIXED_SQL=new Set(Object.values(SQL).concat([CORE_FINGERPRINT_SQL,CREATE_CANARY],TRANSACTION_SQL,HARDENING_REVOKES));
function query(sql,values){check(typeof sql==='string'&&FIXED_SQL.has(sql),'SQL_SCOPE_REFUSED');return client.query(sql,values);}
async function one(sql,values,issue){const q=await query(sql,values);check(q.rows.length===1,issue||'CANARY_BOUNDARY');return q.rows[0];}
async function fingerprints(){const out={};for(const pair of [['core',CORE_FINGERPRINT_SQL],['settings',SQL.settingsFingerprint],['namespaces',SQL.namespaceFingerprint]])out[pair[0]]=hash(canonicalBaseline((await one(pair[1],undefined,'CATALOG_NOT_RESTORED')).state));return out;}
function preflightMismatch(q,previousPid){
 const version=Number(q.server_version_num),checks=[['TARGET_DATABASE_MATCH',q.database_name===TARGET.database,true,q.database_name===TARGET.database],['CURRENT_AND_SESSION_ADMIN_MATCH',q.current_role==='postgres'&&q.session_role==='postgres',true,q.current_role==='postgres'&&q.session_role==='postgres'],['POSTGRESQL_17_FAMILY',version>=170000&&version<180000,'POSTGRESQL_17',version],['PUBLIC_SCHEMA_CREATE_ALLOWED',q.public_create===true,true,q.public_create],['PUBLIC_RELATION_COUNT',q.public_relations===0,0,q.public_relations],['PUBLIC_TYPE_COUNT',q.public_types===0,0,q.public_types],['PUBLIC_ROUTINE_COUNT',q.public_routines===1,1,q.public_routines],['RESERVED_ROLE_COUNT',q.reserved_roles===0,0,q.reserved_roles],['PRIVATE_SCHEMA_COUNT',q.private_schemas===0,0,q.private_schemas],['CANARY_ABSENT',q.existing_probe===null,true,q.existing_probe===null]];
 if(previousPid!==null)checks.push(['SAME_BACKEND_CONNECTION',q.backend_pid===previousPid,true,q.backend_pid===previousPid]);return checks.find(c=>!c[1])||null;
}
async function verifyExistingRls(label){catalogCheck=label+'_EXACT_EXISTING_RLS';check(validExistingRls((await query(SQL.existingRls)).rows),'PUBLIC_BOUNDARY');console.log('ExistingRlsRoutineAndTriggerBaseline='+label+' PASS');}
async function preflight(){stage='TARGET_PREFLIGHT';preflightDetail=null;catalogCheck='TARGET_PREFLIGHT_ROW_COUNT';const r=await query(SQL.preflight,[['police_beta_owner',RUNTIME,'police_beta_lookup_locker']]);if(r.rows.length!==1){preflightDetail=['PREFLIGHT_ROW_COUNT',false,1,r.rows.length];check(false,'TARGET_STATE_CHANGED');}const q=r.rows[0],m=preflightMismatch(q,backendPid);if(m){preflightDetail=m;catalogCheck=m[0];check(false,'TARGET_STATE_CHANGED');}await verifyExistingRls('PREFLIGHT');backendPid=q.backend_pid;return q;}
function validAclRows(rows){return Array.isArray(rows)&&rows.length>0&&rows.length<=256&&rows.every(r=>r&&['PUBLIC','OWNER','anon','authenticated','service_role','OTHER_ROLE'].includes(r.grantee_category)&&typeof r.grantee_fingerprint==='string'&&/^[a-f0-9]{64}$/.test(r.grantee_fingerprint)&&typeof r.privilege==='string'&&/^[A-Z_]{1,32}$/.test(r.privilege)&&typeof r.grantable==='boolean');}
function validCanary(r,owner){return Boolean(r&&r.name===CANARY_NAME&&r.namespace==='public'&&r.owner===owner&&r.kind==='r'&&r.persistence==='p'&&r.column_count===1&&typeof r.rls_enabled==='boolean'&&typeof r.rls_forced==='boolean'&&r.is_partition===false&&r.policies===0&&r.user_triggers===0&&r.indexes===0&&r.constraints===0&&typeof r.acl_is_null==='boolean'&&validAclRows(r.acl_rows)&&canonicalBaseline(r.columns)===canonicalBaseline([{name:'sentinel',type_oid:'16',not_null:false,identity:'',generated:'',has_default:false,column_acl_is_null:true}]));}
function aclDiagnosticLines(rows){check(validAclRows(rows),'CANARY_BOUNDARY');return rows.map(r=>'CanaryObservedAcl=Grantee:'+r.grantee_category+' GranteeFingerprint:'+r.grantee_fingerprint+' Privilege:'+r.privilege+' GrantOption:'+r.grantable);}
function exactPrivilegeMap(value,privileges){return Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&same(Object.keys(value).sort(),privileges.slice().sort())&&privileges.every(p=>typeof value[p]==='boolean'));}
function validEffectiveAcl(r){return Boolean(r&&Array.isArray(r.subjects)&&r.subjects.length===4&&same(r.subjects.map(s=>s.subject).slice().sort(),SUBJECTS.slice().sort())&&r.subjects.every(s=>s.role_exists===true&&exactPrivilegeMap(s.table_privileges,TABLE_PRIVILEGES)&&exactPrivilegeMap(s.any_column_privileges,COLUMN_PRIVILEGES)&&(s.subject==='PUBLIC'?s.superuser===null&&s.bypass_rls===null&&s.can_set_owner===null:typeof s.superuser==='boolean'&&typeof s.bypass_rls==='boolean'&&typeof s.can_set_owner==='boolean'))&&exactPrivilegeMap(r.owner_table_privileges,TABLE_PRIVILEGES));}
function effectiveAclDenied(r){return validEffectiveAcl(r)&&r.subjects.every(s=>TABLE_PRIVILEGES.every(p=>s.table_privileges[p]===false)&&COLUMN_PRIVILEGES.every(p=>s.any_column_privileges[p]===false)&&(s.subject==='PUBLIC'||s.superuser===false&&s.can_set_owner===false))&&TABLE_PRIVILEGES.every(p=>r.owner_table_privileges[p]===true);}
function unchangedExceptAcl(before,after){function stripped(value){const out=Object.assign({},value);delete out.acl_rows;delete out.acl_is_null;return out;}return canonicalBaseline(stripped(before))===canonicalBaseline(stripped(after));}
function effectiveDiagnosticLines(r){check(validEffectiveAcl(r),'EFFECTIVE_ACL_BOUNDARY');return r.subjects.map(s=>'EffectiveCanaryAcl=Subject:'+s.subject+' AnyTablePrivilege:'+TABLE_PRIVILEGES.some(p=>s.table_privileges[p])+' AnyColumnPrivilege:'+COLUMN_PRIVILEGES.some(p=>s.any_column_privileges[p])+' Truncate:'+s.table_privileges.TRUNCATE+' CanSetOwner:'+(s.subject==='PUBLIC'?'NOT_A_LOGIN_ROLE':s.can_set_owner)+' BypassRls:'+(s.subject==='PUBLIC'?'NOT_A_LOGIN_ROLE':s.bypass_rls));}
async function verifyUnrelatedCatalogsInTransaction(){const state=(await one(CORE_FINGERPRINT_SQL,undefined,'CATALOG_NOT_RESTORED')).state;check(state&&typeof state==='object','CATALOG_NOT_RESTORED');const comparison=Object.assign({},state);for(const key of CANARY_PUBLIC_CATALOG_KEYS){check(Array.isArray(comparison[key]),'CATALOG_NOT_RESTORED');comparison[key]=[];}catalogCheck='UNRELATED_CATALOGS_UNCHANGED_WITH_ONLY_VERIFIED_CANARY_EXCLUDED';check(hash(canonicalBaseline(comparison))===beforeState.core,'CATALOG_NOT_RESTORED');console.log('RolesMembershipsDefaultPrivilegesSchemaAclsRoutinesAndExtensionsUnchangedInTransaction=PASS');}
async function hardenAndVerifyCanary(){
 stage='VERIFY_MATCH_TO_PRIOR_CANARY_OBSERVATION';catalogCheck='PREVIOUS_RLS_OWNER_AND_ACL_BASELINE';check(observation.rls_enabled===true&&observation.rls_forced===false&&observation.policies===0&&hash(canonicalBaseline(observation.acl_rows))===PREVIOUS_CANARY_ACL_SHA,'CANARY_BASELINE_CHANGED');console.log('PriorCanaryRlsAndObservedAclFingerprint=PASS');
 const before=(await one(SQL.effectiveAcl,undefined,'EFFECTIVE_ACL_BOUNDARY')).state;catalogCheck='BEFORE_REVOKE_EFFECTIVE_ACL_SHAPE';check(validEffectiveAcl(before),'EFFECTIVE_ACL_BOUNDARY');console.log('BeforeRevokeEffectiveAclSubjects=4_CATALOG_INQUIRY_ONLY');
 stage='FOUR_FIXED_REVOKES_ON_NEW_CANARY_ONLY';for(let i=0;i<HARDENING_REVOKES.length;i++){catalogCheck='CANARY_TABLE_LOCAL_REVOKE_'+(i+1);const result=await query(HARDENING_REVOKES[i]);check(result.command==='REVOKE','HARDENING_BOUNDARY');console.log('TableLocalRevokeAcknowledged='+(i+1)+'_OF_4');}
 stage='VERIFY_HARDENED_CANARY_METADATA';catalogCheck='CANARY_OWNER_SHAPE_POLICIES_AND_RLS_UNCHANGED';const after=(await one(SQL.canaryCatalog)).state;check(validCanary(after,beforeSession.current_role)&&unchangedExceptAcl(observation,after)&&after.acl_rows.every(a=>a.grantee_category==='OWNER'),'HARDENING_BOUNDARY');
 stage='VERIFY_EFFECTIVE_TABLE_AND_COLUMN_PRIVILEGES';catalogCheck='PUBLIC_AND_THREE_API_ROLES_EFFECTIVE_PRIVILEGE_SHAPE';const effective=(await one(SQL.effectiveAcl,undefined,'EFFECTIVE_ACL_BOUNDARY')).state;check(validEffectiveAcl(effective),'EFFECTIVE_ACL_BOUNDARY');for(const line of effectiveDiagnosticLines(effective))console.log(line);catalogCheck='ALL_API_AND_PUBLIC_TABLE_COLUMN_ACCESS_ABSENT_OWNER_RETAINED';check(effectiveAclDenied(effective),'EFFECTIVE_ACL_BOUNDARY');
 console.log('EffectiveTablePrivilegeInquiries=32_ALL_FALSE');console.log('EffectiveAnyColumnPrivilegeInquiries=16_ALL_FALSE');console.log('ApiRoleSuperuserOrSetOwnerPath=ABSENT');console.log('OwnerTablePrivilegesRetained=8_ALL_TRUE');console.log('CanaryRemainingDirectAcl=OWNER_ONLY');
 catalogCheck='CANARY_STILL_EMPTY_AS_UNCHANGED_NONFORCED_OWNER';check((await one(SQL.emptyCanary)).total==='0','HARDENING_BOUNDARY');
 const boundary=await one(SQL.publicBoundary);catalogCheck='EXACT_ONE_PUBLIC_TABLE_AND_TWO_IMPLICIT_TYPES_AFTER_REVOKES';check(boundary.relations===1&&boundary.types===2&&boundary.routines===1&&boundary.private_schemas===0,'PUBLIC_BOUNDARY');await verifyExistingRls('AFTER_TABLE_LOCAL_REVOKES');await verifyUnrelatedCatalogsInTransaction();
 console.log('CanaryRlsEnabledForcedFlagsOwnerAndZeroPolicies=UNCHANGED');console.log('PrivilegedInquiryFunctions=NOT_ACTUAL_API_ROLE_OPERATIONS_OR_FRESH_LOGIN');console.log('NoTruncateInsertOrRowMutationStatementsDispatched=true');hardeningVerified=true;
}
function hardeningBoundarySelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 t(HARDENING_REVOKES.length===4);t(new Set(HARDENING_REVOKES).size===4);
 const recipients=['PUBLIC','anon','authenticated','service_role'];for(let i=0;i<4;i++){t(HARDENING_REVOKES[i]==='REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM '+recipients[i]+' RESTRICT');t(FIXED_SQL.has(HARDENING_REVOKES[i]));}
 t(Array.from(FIXED_SQL).filter(s=>/^REVOKE\b/i.test(s)).length===4);t(Array.from(FIXED_SQL).filter(s=>/^CREATE\b/i.test(s)).length===1);
 for(const sql of ['REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon','REVOKE ALL PRIVILEGES ON SCHEMA public FROM anon','ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon','REVOKE ALL PRIVILEGES ON TABLE public.officers FROM anon','REVOKE ALL PRIVILEGES ON TABLE public.police_beta_rls_canary_v1 FROM postgres RESTRICT',HARDENING_REVOKES[0].replace('RESTRICT','CASCADE'),HARDENING_REVOKES[1]+'; COMMIT','TRUNCATE TABLE public.police_beta_rls_canary_v1'])t(!FIXED_SQL.has(sql));
 t(FIXED_SQL.has(SQL.effectiveAcl));t(SQL.effectiveAcl.includes("('PUBLIC','public')"));t(SQL.effectiveAcl.includes('pg_catalog.has_table_privilege(s.role_name,c.oid,p.privilege)'));t(SQL.effectiveAcl.includes('pg_catalog.has_any_column_privilege(s.role_name,c.oid,p.privilege)'));
 function fixture(){const table=Object.fromEntries(TABLE_PRIVILEGES.map(p=>[p,false])),column=Object.fromEntries(COLUMN_PRIVILEGES.map(p=>[p,false]));return {subjects:SUBJECTS.map(subject=>({subject,role_exists:true,superuser:subject==='PUBLIC'?null:false,bypass_rls:subject==='PUBLIC'?null:subject==='service_role',can_set_owner:subject==='PUBLIC'?null:false,table_privileges:Object.assign({},table),any_column_privileges:Object.assign({},column)})),owner_table_privileges:Object.fromEntries(TABLE_PRIVILEGES.map(p=>[p,true]))};}
 t(validEffectiveAcl(fixture()));t(effectiveAclDenied(fixture()));const reordered=fixture();reordered.subjects.reverse();t(effectiveAclDenied(reordered));
 for(const subject of SUBJECTS){for(const privilege of TABLE_PRIVILEGES){const r=fixture();r.subjects.find(x=>x.subject===subject).table_privileges[privilege]=true;t(!effectiveAclDenied(r));}for(const privilege of COLUMN_PRIVILEGES){const r=fixture();r.subjects.find(x=>x.subject===subject).any_column_privileges[privilege]=true;t(!effectiveAclDenied(r));}}
 for(const patch of [{role_exists:false},{superuser:true},{can_set_owner:true},{table_privileges:{}},{any_column_privileges:{SELECT:false}}]){const r=fixture();Object.assign(r.subjects[1],patch);t(!effectiveAclDenied(r));}
 const duplicate=fixture();duplicate.subjects[0]=duplicate.subjects[1];t(!validEffectiveAcl(duplicate));const missing=fixture();missing.subjects.pop();t(!validEffectiveAcl(missing));const noOwner=fixture();noOwner.owner_table_privileges.SELECT=false;t(!effectiveAclDenied(noOwner));
 const before={rls_enabled:true,rls_forced:false,owner:'SYNTHETIC_ADMIN',policies:0,columns:[],acl_rows:['old'],acl_is_null:false};t(unchangedExceptAcl(before,Object.assign({},before,{acl_rows:['new']})));for(const patch of [{rls_enabled:false},{rls_forced:true},{owner:'other'},{policies:1},{columns:['changed']}])t(!unchangedExceptAcl(before,Object.assign({},before,patch)));
 // Reconstruct only the user's prior nonsecret ACL observation to check the pinned fingerprint.
 const observedGrantees=[['OWNER','ca902d4a8acbdea132ada81a004081f51c5c9279d409cee414de5a39a139fab6'],['anon','8f9c9faa06ff1ee9be5d8938ac8a513900d92bc7f26bd92b76797d72c509da8f'],['authenticated','9819017de361f03164fda21317782802756d89936982a6077c7dc504a522baea'],['service_role','590417dc003b283538d0663b515bbffbde890694fd65ad4698c8e444d0f2edd5']];
 const acl=[];for(const [grantee_category,grantee_fingerprint] of observedGrantees)for(const privilege of TABLE_PRIVILEGES.slice().sort())acl.push({grantee_category,grantee_fingerprint,privilege,grantable:false});t(hash(canonicalBaseline(acl))===PREVIOUS_CANARY_ACL_SHA);
 t(effectiveDiagnosticLines(fixture()).length===4);t(!FIXED_SQL.has('SET ROLE anon'));t(!FIXED_SQL.has('SET SESSION AUTHORIZATION service_role'));t(probeMode(['node','helper','--one-empty-public-table-rollback-only','--ca-file',path.join(ROOT,'cert')],'win32')===null);
 console.log('TableLocalHardeningBoundarySelfTests='+count+' PASS');console.log('ApprovedHardeningWrites=EXACTLY_FOUR_RESTRICT_REVOKES_ON_NEW_CANARY_ONLY');console.log('GlobalDefaultSchemaOtherTableCascadeAndGrantStatements=REFUSED');console.log('PublicPseudoRoleInquiries=LOWERCASE_PUBLIC_NOT_AN_INVENTED_LOGIN');console.log('EffectiveAclFixtures=INHERITED_ACCESS_OWNER_LOSS_AND_MISSING_OR_DUPLICATE_SUBJECTS_REFUSED');console.log('PriorAclFingerprint=RECONSTRUCTED_FROM_USER_OBSERVATION_NOT_LIVE_ATTESTATION');
}

async function runCanary(){
 stage='CREATE_ONE_EMPTY_PUBLIC_TABLE';catalogCheck='EXACT_APPROVED_CREATE_STATEMENT';await query(CREATE_CANARY);
 stage='READ_CANARY_NATIVE_METADATA';catalogCheck='CANARY_CATALOG_ROW';const r=(await one(SQL.canaryCatalog)).state;observation=r;
 check(r&&typeof r.rls_enabled==='boolean'&&typeof r.rls_forced==='boolean','CANARY_BOUNDARY');console.log('ObservedCanaryRlsEnabled='+r.rls_enabled);console.log('ObservedCanaryRlsForced='+r.rls_forced);console.log('ObservedCanaryPolicyCount='+(Number.isInteger(r.policies)?r.policies:'INVALID'));console.log('ObservedCanaryOwnerMatchesAdmin='+(r.owner===beforeSession.current_role));
 catalogCheck='ONE_ORDINARY_TABLE_EXACT_BOOLEAN_COLUMN_NO_POLICIES_OR_TRIGGERS';check(validCanary(r,beforeSession.current_role),'CANARY_BOUNDARY');for(const line of aclDiagnosticLines(r.acl_rows))console.log(line);console.log('CanaryObservedAclFingerprint='+hash(canonicalBaseline(r.acl_rows)));console.log('CanaryAclAndExistingDefaultPrivileges=OBSERVED_NO_EXPLICIT_HELPER_GRANTS');
 // A non-forced owner read avoids presenting an RLS-filtered zero as physical emptiness.
 catalogCheck='OWNER_CAN_VERIFY_EMPTY_WITHOUT_FORCED_RLS';check(r.rls_forced===false,'EMPTY_VERIFICATION_BOUNDARY');
 stage='VERIFY_PHYSICALLY_EMPTY_CANARY_AS_NONFORCED_OWNER';catalogCheck='OWNER_VISIBLE_EMPTY_COUNT';check((await one(SQL.emptyCanary)).total==='0','CANARY_BOUNDARY');console.log('CanaryTableShapeOwnerAndNonForcedOwnerEmptyCount=PASS');
 stage='VERIFY_ONE_PUBLIC_TABLE_BOUNDARY';catalogCheck='ONE_PUBLIC_RELATION_TWO_IMPLICIT_ROW_TYPES_NO_APP_SCHEMA';const boundary=await one(SQL.publicBoundary);check(boundary.relations===1&&boundary.routines===1&&boundary.types===2&&boundary.private_schemas===0,'PUBLIC_BOUNDARY');await verifyExistingRls('IN_TRANSACTION');
 const now=await one(SQL.session);catalogCheck='ADMIN_ROLE_PATH_TIMEOUTS_AND_BACKEND_UNCHANGED_IN_TRANSACTION';check(now.database_name===beforeSession.database_name&&now.current_role===beforeSession.current_role&&now.session_role===beforeSession.session_role&&now.backend_pid===backendPid&&now.path===beforeSession.path&&now.role_setting===beforeSession.role_setting,'SESSION_FRAME_MISMATCH');
 console.log('OneEmptyPublicTableAndItsImplicitRowTypesOnly=PASS');console.log('RlsEnablementResult=OBSERVATION_ONLY_NOT_APPLICATION_POLICY_APPROVAL');
}
function canaryBoundarySelfTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 t(probeMode(['node','helper','--local-review-only'],'win32')==='LOCAL');t(probeMode(['node','helper',LIVE_MODE,'--ca-file',path.join(ROOT,'prod-ca-2021.crt')],'win32')==='CANARY');
 for(const a of [['node','helper'],['node','helper','--session-settings-admin-subset-rollback-only','--ca-file',path.join(ROOT,'cert')],['node','helper','--session-settings-rollback-only','--ca-file',path.join(ROOT,'cert')],['node','helper',LIVE_MODE,'--ca-file','relative.crt'],['node','helper','--local-review-only','extra']])t(probeMode(a,'win32')===null);
 t(probeMode(['node','helper','--local-review-only'],'linux')===null);
 t(FIXED_SQL.has(CREATE_CANARY));t(FIXED_SQL.has('ROLLBACK'));t(FIXED_SQL.has('BEGIN'));t(Array.from(FIXED_SQL).filter(s=>/^CREATE\b/i.test(s)).length===1);
 for(const sql of ['COMMIT','END','GRANT SELECT ON public.police_beta_rls_canary_v1 TO PUBLIC','CREATE ROLE police_beta_runtime NOLOGIN',ROLE_DEFAULT,'SET LOCAL ROLE police_beta_runtime','RESET ROLE','CREATE TEMPORARY TABLE police_beta_session_probe_v1(sentinel boolean)','INSERT INTO public.police_beta_rls_canary_v1 VALUES(true)','DROP TABLE public.police_beta_rls_canary_v1','ALTER TABLE public.police_beta_rls_canary_v1 DISABLE ROW LEVEL SECURITY','ALTER EVENT TRIGGER ensure_rls DISABLE','CREATE POLICY unapproved ON public.police_beta_rls_canary_v1 USING(true)','CREATE TABLE IF NOT EXISTS public.police_beta_rls_canary_v1(sentinel boolean)','CREATE TABLE public.other(sentinel boolean)',CREATE_CANARY+'; COMMIT',CREATE_CANARY+';'])t(!FIXED_SQL.has(sql));
 t(!Array.from(FIXED_SQL).some(s=>/^(?:GRANT|ALTER|DROP|INSERT|UPDATE|DELETE|TRUNCATE|COPY|COMMIT|SAVEPOINT|RELEASE|SET\s+(?:LOCAL\s+)?ROLE)\b/i.test(s)));
 const fixture={name:CANARY_NAME,namespace:'public',owner:'SYNTHETIC_ADMIN',kind:'r',persistence:'p',column_count:1,rls_enabled:false,rls_forced:false,is_partition:false,columns:[{name:'sentinel',type_oid:'16',not_null:false,identity:'',generated:'',has_default:false,column_acl_is_null:true}],policies:0,user_triggers:0,indexes:0,constraints:0,acl_is_null:true,acl_rows:[{grantee_category:'OWNER',grantee_fingerprint:'a'.repeat(64),privilege:'SELECT',grantable:false}]};
 t(validCanary(fixture,'SYNTHETIC_ADMIN'));const reordered={};for(const k of Object.keys(fixture.columns[0]).reverse())reordered[k]=fixture.columns[0][k];t(validCanary(Object.assign({},fixture,{columns:[reordered]}),'SYNTHETIC_ADMIN'));t(validCanary(Object.assign({},fixture,{rls_enabled:true}),'SYNTHETIC_ADMIN'));t(validCanary(Object.assign({},fixture,{rls_forced:true}),'SYNTHETIC_ADMIN')); // Shape observation accepts either flag; native empty verification separately refuses forced-owner ambiguity.
 for(const p of [{name:'other'},{namespace:'pg_temp_7'},{owner:'other'},{kind:'v'},{persistence:'t'},{column_count:2},{rls_enabled:null},{rls_forced:'false'},{is_partition:true},{policies:1},{user_triggers:1},{indexes:1},{constraints:1},{acl_is_null:null},{columns:[]},{acl_rows:[]},{acl_rows:null}])t(!validCanary(Object.assign({},fixture,p),'SYNTHETIC_ADMIN'));
 for(const p of [{grantee_category:'RAW_ROLE\nUNSAFE'},{grantee_fingerprint:'invalid'},{privilege:'SELECT\nUNSAFE'},{grantable:'false'}])t(!validAclRows([Object.assign({},fixture.acl_rows[0],p)]));
 t(aclDiagnosticLines(fixture.acl_rows).length===1);
 const base={database_name:TARGET.database,current_role:'postgres',session_role:'postgres',server_version_num:'170012',public_create:true,public_relations:0,public_types:0,public_routines:1,reserved_roles:0,private_schemas:0,existing_probe:null,backend_pid:123};
 t(preflightMismatch(base,null)===null);t(preflightMismatch(base,123)===null);
 for(const p of [{database_name:'other'},{current_role:'other'},{session_role:'other'},{server_version_num:'180000'},{public_create:false},{public_relations:1},{public_types:1},{public_routines:2},{reserved_roles:1},{private_schemas:1},{existing_probe:CANARY_NAME}])t(preflightMismatch(Object.assign({},base,p),null)!==null);
 t(preflightMismatch(base,124)!==null);
 for(const name of ['roles','memberships','database','schemas','defaults','public_relations','public_routines','event_triggers','extensions','public_types','public_policies','public_columns','public_constraints','public_triggers'])t(CORE_FINGERPRINT_SQL.includes("'"+name+"'"));
 console.log('PublicRlsCanaryBoundarySelfTests='+count+' PASS');console.log('FixedSqlWrites=ONE_CREATE_FOUR_TABLE_LOCAL_REVOKES_TRANSACTION_CONTROLS_AND_LOCAL_TIMEOUTS');console.log('RolesMembershipsGrantsPoliciesRlsChangesAndCommit=REFUSED');console.log('RlsEnabledFalseAndTrue=VALID_OBSERVATIONS_NOT_AUTOMATIC_SECURITY_PASS');console.log('ForcedOwnerCountAmbiguity=REFUSED_BEFORE_EMPTY_COUNT');
}
async function verifyRestoration(b){
 stage='POST_ROLLBACK_CATALOG_AND_SESSION';catalogCheck='CHECKED_CATALOG_FINGERPRINTS_RESTORED';check(same(await fingerprints(),beforeState),'CATALOG_NOT_RESTORED');catalogCheck='ORIGINAL_SESSION_RESTORED';check(same(await one(SQL.session),beforeSession),'CATALOG_NOT_RESTORED');await preflight();recheck(b);
 console.log('CheckedRoleMembershipDefaultAclNamespacePublicCatalogsAndExtensionsRestored=PASS');console.log('OriginalSessionRolePathTimeoutsAndBackendRestored=PASS');console.log('PublicCanaryAndItsImplicitRowTypesAbsentAfterRollback=true');console.log('ExistingRlsFunctionAndTriggerPreserved=true');console.log('PublicRelationsAfterRollback=0');console.log('ApplicationPrivateSchemaAfterRollback=ABSENT');restorationVerified=true;
}
async function main(){
 console.log('SUPABASE TABLE-LOCAL HARDENING: one EMPTY public table, four table-local RESTRICT revokes, rollback; no grants, roles or policies.');console.log('TableLocalHardeningRevision=1_PINNED_CANARY_FOUR_RESTRICT_REVOKES_EFFECTIVE_ACLS');
 const mode=probeMode(process.argv,process.platform);check(mode!==null,'EXPLICIT_MODE_REQUIRED');stage='LOCAL_CANARY_BOUNDARIES';canaryBoundarySelfTests();hardeningBoundarySelfTests();existingRlsBaselineSelfTests();const b=review();loadWorksheet(b);inputsSealed=true;console.log('ProtectedInputsSealedForRecheck='+protectedInputs.size);recheck(b);
 if(mode==='LOCAL'){console.log('SUPABASE_TABLE_LOCAL_HARDENING_LOCAL_REVIEW_PASSED');console.log('PostgresDriverApplicationOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('FilesSourceProbeOrReviewModified=false');console.log('PublicTablesRolesGrantsPoliciesOrRlsChangesApplied=false');console.log('NativeTableLocalRevokesAndEffectiveAclBehavior=NOT_TESTED');console.log('D1D2D3AndBetaDeploymentReady=STILL_HELD');return;}
 check(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0'&&!process.env.PGOPTIONS,'TLS_BYPASS_DETECTED');stage='CA_FILE';const ca=loadCa(process.argv[4]);stage='PASSWORD_INPUT';let password=await readPassword();const Client=require('pg').Client;stage='CONNECT';client=new Client(Object.assign({},TARGET,{password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},connectionTimeoutMillis:15000,statement_timeout:20000,query_timeout:150000,application_name:'police-beta-table-local-hardening'}));password=undefined;client.on('error',()=>{});client.on('notice',recordNotice);await client.connect();check(client.connection&&client.connection.stream&&client.connection.stream.encrypted===true&&client.connection.stream.authorized===true,'TLS_NOT_CONFIRMED');console.log('CertificateVerifyingTlsAndExpectedHostname=PASS');
 const target=await preflight();console.log('TargetPostgreSQL='+target.server_version);beforeSession=await one(SQL.session);beforeState=await fingerprints();console.log('ExpectedEmptyPublicRelationsTypesAndAbsentReservedRoles=PASS');
 let error,failedDiagnostics;
 try{stage='BEGIN_PUBLIC_RLS_CANARY';catalogCheck='BEGIN_TRANSACTION';await query('BEGIN');inTransaction=true;for(const sql of TRANSACTION_SQL.slice(2))await query(sql);stage='COOPERATIVE_REHEARSAL_LOCK';catalogCheck='COOPERATIVE_LOCK';check((await one(SQL.lock)).acquired===true,'CONCURRENT_REHEARSAL');const inside=await preflight();catalogCheck='IN_TRANSACTION_BASELINE_STILL_IDENTICAL';check(same(await fingerprints(),beforeState),'CATALOG_NOT_RESTORED');check(inside.backend_pid===backendPid,'TARGET_STATE_CHANGED');await runCanary();await hardenAndVerifyCanary();}
 catch(e){error=e;failedDiagnostics={stage,catalogCheck,preflightDetail};}
 stage='PUBLIC_RLS_CANARY_OUTER_ROLLBACK';catalogCheck='ROLLBACK_ACKNOWLEDGEMENT';const rolled=await query('ROLLBACK');check(rolled.command==='ROLLBACK','ROLLBACK_NOT_CONFIRMED');inTransaction=false;console.log('RollbackAcknowledged=true');await verifyRestoration(b);
 if(error){stage=failedDiagnostics.stage;catalogCheck=failedDiagnostics.catalogCheck;preflightDetail=failedDiagnostics.preflightDetail;throw error;}
 check(hardeningVerified===true,'HARDENING_BOUNDARY');completed=true;console.log('ExactlyOneEmptyOrdinaryPublicTableAndFourLocalRevokesRolledBack=true');console.log('TableLocalEffectiveAclHardening=PASS_CATALOG_INQUIRIES_NOT_API_SESSION_EXECUTION');console.log('NewRolePasswordMembershipGrantPolicyOrExplicitRlsAlterStatementsDispatchedByHelper=false');console.log('ExistingDefaultPrivilegeAndTriggerEffects=OBSERVED_NO_EXPLICIT_HELPER_GRANTS_OR_REPAIRS');console.log('ExistingRlsRoutineExecutedOnlyByNormalApprovedCreateTableEvent=true');console.log('ObservedRlsEnabled='+observation.rls_enabled);console.log('ObservedRlsForced='+observation.rls_forced);console.log('D2ApplicationOwnerPoliciesAndFullInstallationBehavior=STILL_HELD');console.log('D1LeastPrivilegeEffectiveAccessAndD3FreshRuntimeLogin=STILL_HELD');console.log('ActualApplicationAuthorizationBusinessTriggersReplayAndConcurrency=NOT_TESTED');console.log('FilesEnvSourceProbeReviewOrCertificateModified=false');console.log('GitOrRenderActionsPerformed=false');console.log('ServerLogsStatisticsAndOidCounters=NOT_ROLLED_BACK');console.log('DiagnosticNoticeCount='+noticeCount);printNotices();console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{process.exitCode=1;const issue=e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'PROBE_FAILED';const code=e&&typeof e.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(e.code)?e.code:'NOT_REPORTED';console.error('SUPABASE_TABLE_LOCAL_HARDENING_ROLLBACK_PROBE_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+issue);console.error('FailureCode='+code);if(catalogCheck)console.error('CatalogCheck='+catalogCheck);if(preflightDetail){console.error('PreflightExpected='+safePreflightValue(preflightDetail[2]));console.error('PreflightObserved='+safePreflightValue(preflightDetail[3]));}if(sourceCheck&&/^[A-Za-z0-9_./-]+$/.test(sourceCheck))console.error('SourceCheck='+sourceCheck);if(e instanceof ReferenceError)console.error('HelperImplementationFault=REFERENCE_ERROR');else if(e instanceof TypeError)console.error('HelperImplementationFault=TYPE_ERROR');console.error('PostRollbackRestorationVerified='+restorationVerified);printNotices();console.error(ISSUES[issue]);console.error('Do not rerun, delete objects, broaden grants, repair hashes, or disable TLS/RLS/event triggers.');console.error('Share status only; never raw errors, passwords, routine bodies or private review JSON.');}).finally(async()=>{
 if(client){if(inTransaction){try{const r=await query('ROLLBACK');console.error('FinalRollbackAcknowledged='+(r.command==='ROLLBACK'));inTransaction=false;}catch(e){console.error('FinalRollbackAcknowledged=NOT_CONFIRMED');}console.error('FinalCatalogAndSessionRestoration=NOT_VERIFIED_STOP');}try{await client.end();console.log('StandaloneConnectionClosed=true');if(completed&&restorationVerified)console.log('SUPABASE_TABLE_LOCAL_HARDENING_ROLLBACK_PROBE_PASSED');}catch(e){process.exitCode=1;console.error('ConnectionClose=NOT_CONFIRMED');}}
});
