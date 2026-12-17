// SUPABASE CURRENT-CANDIDATE PREFLIGHT — READ ONLY, NOT AN INSTALLER.
// Save as Backend/src/tests/supabaseCurrentCandidatePreflight.js.
// First run: node supabaseCurrentCandidatePreflight.js --local-review-only
// Later, ONLY with the accompanying masked-password wrapper:
//   --preflight-only --ca-file <absolute public CA certificate path>
// Local mode validates the pinned 40-module review, all 108 active source
// hashes, unchanged backend package, completion summary and one proposed helper.
// Local mode reads no .env/certificate/password, loads no application/PG-driver
// modules, opens no listener/network connection and writes no files.
// Preflight mode additionally reads the explicitly selected public CA, obtains
// the administrator password from stdin only, verifies TLS and hostname, and
// runs fixed SELECT queries in an explicitly READ ONLY transaction. It then
// ROLLBACKs and closes its single connection. No SQL from the review is executed.
// There is NO DDL/DML, role/helper creation, policy/ACL change, seed/import,
// source installation, Git/Render command or rollback-rehearsal mode here.
// Server connection logs/statistics can change; those are not rolled back.
// This catalog check cannot prove provisioning permissions, helper SQL syntax,
// actual runtime login, complete application privileges/authorization or safety.
// Share only status output; never passwords, raw errors or review JSON.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash,X509Certificate}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-incident-role-lookup-2026-12-05T19-05-49-108Z-b49e1fc6-a063-4ead-9364-c08cf8161d05';
const META_SHA='9d2d369b66db7fd5060c671812cf288e797585dca05800a78f5ba6bc342bfb9e';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const TARGET=Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const ROLE_NAMES=['police_beta_owner','police_beta_runtime','police_beta_lookup_locker'];
const VIRTUAL=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts','services/betaStartupConfig.ts','services/betaReadiness.ts'];
const OWNER_GRANT='GRANT SELECT(code,active),UPDATE(code) ON TABLE public.incident_party_roles TO police_beta_lookup_locker;';
const EXECUTE_GRANT='GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;';
const PUBLIC_REVOKE='REVOKE ALL ON FUNCTION private_beta.lock_incident_party_role(text) FROM PUBLIC;';
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED','INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','CA_FILE_INVALID','CA_VALIDITY_CHECK_FAILED','PASSWORD_PIPE_REQUIRED','PASSWORD_INPUT_INVALID','TLS_BYPASS_DETECTED','UNREVIEWED_PG_STARTUP_OPTIONS','TLS_CONNECTION_NOT_VERIFIED','TLS_HOSTNAME_NOT_VERIFIED','READ_ONLY_TRANSACTION_NOT_CONFIRMED','TARGET_STATE_CHANGED','EXTENSION_STATE_CHANGED','SESSION_FAILED','ROLLBACK_NOT_CONFIRMED','CONNECTION_CLOSE_NOT_CONFIRMED']);
let stage='INPUT',checkpointCheck=null,sourceUnderReview=null,client,inTransaction=false,watchdog,asyncSessionFailure=false,noticeCount=0;
function need(ok,issue){if(!ok){const e=new Error('PREFLIGHT_REFUSED');e.safeIssue=issue;throw e;}}
function checkpoint(tag,ok){checkpointCheck=tag;need(ok,'CHECKPOINT_MISMATCH');checkpointCheck=null;}
const hash=b=>createHash('sha256').update(b).digest('hex');
const key=x=>path.resolve(x).replace(/\\/g,'/').toLowerCase();
const utf8=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
const json=b=>JSON.parse(utf8(b).replace(/^\uFEFF/,''));
function relativeName(v){need(typeof v==='string'&&/^[A-Za-z0-9_./-]+$/.test(v)&&!v.split('/').some(x=>!x||x==='.'||x==='..')&&!path.isAbsolute(v),'INPUT_PATH_REVIEW_REQUIRED');return v;}
function sourcePath(v){return path.join(SRC,...relativeName(v).split('/'));}
function plain(f){for(let p=path.resolve(f);;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const q=path.dirname(p);if(p===q)break;p=q;}}
function read(f,max){plain(f);let fd;try{const named=fs.lstatSync(f);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');fd=fs.openSync(f,'r');const opened=fs.fstatSync(fd);need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');const buffer=Buffer.alloc(max+1);let used=0;while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');return Buffer.from(buffer.subarray(0,used));}finally{if(fd!==undefined)fs.closeSync(fd);}}
function discover(){const result=[];function walk(dir){plain(dir);for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');if(e.isDirectory()){if(!['tests','__tests__'].includes(e.name.toLowerCase()))walk(f);}else if(e.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(e.name);if(!test&&/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');if(!test&&/\.tsx?$/i.test(e.name)&&!/\.d\.ts$/i.test(e.name))result.push(relativeName(path.relative(SRC,f).replace(/\\/g,'/')));}}}walk(SRC);return result.sort();}
function reviewInputs(){
 stage='PINNED_FORTY_MODULE_INPUTS';const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 const metadataPath=path.join(root,FOLDER,'incident-role-lookup-integration.review.json'),summaryPath=path.join(root,FOLDER,'review-summary.json'),schemaPath=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
 const bytes=read(metadataPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),schemaBytes=read(schemaPath,1024*1024);
 checkpoint('CURRENT_REVIEW_AND_SOURCE_SQL_HASHES',hash(bytes)===META_SHA&&hash(schemaBytes)===SOURCE_SHA);const b=json(bytes),s=json(summaryBytes);
 checkpoint('FORTY_MODULE_PRODUCER_AND_COMPLETION',b.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&b.sourceSnapshotSha256===SOURCE_SHA&&b.sourceModules?.length===40&&b.sourceFileManifest?.length===108&&s.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_COMPLETE'&&s.schemaVersion===1&&s.installReady===false&&s.file==='incident-role-lookup-integration.review.json'&&s.bytes===bytes.length&&s.sha256===META_SHA&&s.sourceFilesVerified===108&&s.totalDraftModules===40&&s.noEmitTypeChecksPassed===true&&s.selectedMockCases===20&&s.newPrivateFunctions===1&&s.newGrantStatementsDrafted===2);
 checkpoint('CURRENT_SQL_STORAGE_CONTRACT',b.inheritedSqlAndGrantReview?.status==='CHANGED_PRIVATE_HELPER_AND_ROLE_SQL_EMBEDDED_NOT_APPLIED'&&b.inheritedSqlAndGrantReview.additionalPublicFunctionChanges===1&&b.inheritedSqlAndGrantReview.newPrivateFunctions===1&&b.inheritedSqlAndGrantReview.newGrants===2&&typeof b.candidatePublicSchemaSql==='string'&&hash(b.candidatePublicSchemaSql)===b.candidatePublicSchemaSqlSha256&&s.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&typeof b.draftPrivateDeploymentGateSql==='string'&&b.priorRosterHelper?.name==='private_beta.lock_roster_creation_region(uuid)'&&b.accidentHelpers?.length===3&&b.additionalLookupHelpers?.length===1);
 checkpoint('REAL_SCOPE_IMPORT_REGRESSION_RESULTS',b.testing?.scopeImportContractSelfTests===9&&b.testing.scopeImportContract==='MATCHED_PINNED_SCOPE_EXPORT_IMPLEMENTATION_NOT_EXECUTED'&&b.testing.overlayTypeCheck==='PASS');
 const h=b.additionalLookupHelpers[0];
 const body=typeof h.sql==='string'?h.sql.match(/^CREATE FUNCTION private_beta\.lock_incident_party_role\(p_code text\)\s+RETURNS TABLE\(code text\)\s+LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\s+SET search_path=pg_catalog,pg_temp\s+AS \$incident_party_role_lookup\$([\s\S]*)\$incident_party_role_lookup\$;$/):null;
 checkpoint('NEW_HELPER_BODY_AND_BOUNDARY',h.name==='private_beta.lock_incident_party_role(text)'&&h.owner==='police_beta_lookup_locker'&&h.security==='DEFINER'&&h.dynamicSql===false&&JSON.stringify(h.searchPath)===JSON.stringify(['pg_catalog','pg_temp'])&&JSON.stringify(h.returns)===JSON.stringify(['code'])&&body&&hash(body[1])===h.bodySha256&&body[1].includes('WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg;')&&!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body[1]));
 const roles=b.roleSpecificSqlReviewData;
 checkpoint('PROPOSED_GRANTS_REMAIN_DATA_ONLY',JSON.stringify(b.incidentRoleProposedGrantStatements)===JSON.stringify([OWNER_GRANT,EXECUTE_GRANT])&&roles?.ownerSetup?.filter(x=>x===OWNER_GRANT).length===1&&roles.lockerDefinition?.filter(x=>x===h.sql).length===1&&roles.lockerDefinition.filter(x=>x===EXECUTE_GRANT).length===1&&roles.lockerDefinition.filter(x=>x===PUBLIC_REVOKE).length===1&&s.runtimeLookupUpdateGranted===false);
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),seen=new Set(),inputs=[];let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of b.sourceFileManifest){const rel=relativeName(item.file),filename=sourcePath(rel);sourceUnderReview=rel;need(currentSet.has(rel)&&!seen.has(key(filename)),'CHECKPOINT_MISMATCH');const data=read(filename,2*1024*1024);total+=data.length;need(total<=20*1024*1024&&data.length===item.bytes&&hash(data)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');inputs.push({filename,sha256:item.sha256,max:2*1024*1024,bytes:data.length});seen.add(key(filename));}
 sourceUnderReview=null;need(seen.size===108&&VIRTUAL.every(n=>!fs.existsSync(sourcePath(n))),'SOURCE_CHECKPOINT_CHANGED');const moduleNames=new Set();
 for(const m of b.sourceModules){checkpoint('DRAFT_MODULE_HASH',typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!moduleNames.has(m.file));const rel=relativeName(m.file.slice('Backend/src/'.length));checkpoint('DRAFT_MODULE_PATH',currentSet.has(rel)||VIRTUAL.includes(rel));moduleNames.add(m.file);}
 checkpoint('ALL_FIVE_VIRTUAL_MODULES',VIRTUAL.every(n=>moduleNames.has('Backend/src/'+n)));
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);checkpoint('BACKEND_PACKAGE',hash(packageBytes)===b.backendPackageSha256);
 inputs.push({filename:metadataPath,sha256:META_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length},{filename:schemaPath,sha256:SOURCE_SHA,max:1024*1024,bytes:schemaBytes.length},{filename:packagePath,sha256:hash(packageBytes),max:1024*1024,bytes:packageBytes.length},{filename:configPath,sha256:hash(configBytes),max:1024*1024,bytes:configBytes.length});
 console.log('PinnedFortyModuleReviewAndCompletionSummary=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('All40DraftModuleHashesMatched=PASS');console.log('ChangedPublicSqlAndSixPrivateDefinitions=REVIEW_DATA_NOT_EXECUTED');console.log('NewHelperBodyAndProposedGrantBoundary=PASS');console.log('NoRuntimeLookupUpdateGrantInNewProposal=PASS');
 return{inputs,current};
}
function recheck(prepared){for(const i of prepared.inputs){const bytes=read(i.filename,i.max);need(bytes.length===i.bytes&&hash(bytes)===i.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(prepared.current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPinnedReviewInputsRecheckedUnchanged=PASS');}
function loadCa(filename){
 stage='EXPLICIT_CA_CERTIFICATE';need(path.isAbsolute(filename)&&/\.crt$/i.test(filename),'CA_FILE_INVALID');const bytes=read(filename,65536);let cert;
 try{const text=utf8(bytes).trim();need(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)&&(text.match(/-----BEGIN CERTIFICATE-----/g)||[]).length===1&&!text.includes('PRIVATE KEY'),'CA_FILE_INVALID');cert=new X509Certificate(text);need(cert.ca===true,'CA_FILE_INVALID');}catch(e){if(e?.safeIssue)throw e;need(false,'CA_FILE_INVALID');}
 const now=Date.now(),from=Date.parse(cert.validFrom),to=Date.parse(cert.validTo);need(Number.isFinite(from)&&Number.isFinite(to)&&now>=from&&now<=to,'CA_VALIDITY_CHECK_FAILED');console.log('ExplicitCaParsedAndWithinValidity=PASS');return bytes;
}
async function readPassword(){
 need(!process.stdin.isTTY,'PASSWORD_PIPE_REQUIRED');const chunks=[];let used=0,combined;
 try{for await(const part of process.stdin){const bytes=Buffer.isBuffer(part)?part:Buffer.from(part,'utf8');chunks.push(bytes);used+=bytes.length;need(used<=16384,'PASSWORD_INPUT_INVALID');}combined=Buffer.concat(chunks);let value;try{value=utf8(combined).replace(/\r?\n$/,'');}catch{need(false,'PASSWORD_INPUT_INVALID');}need(value.length>0&&value.length<=4096&&!/[\r\n\x00]/.test(value),'PASSWORD_INPUT_INVALID');return value;}finally{for(const bytes of chunks)bytes.fill(0);if(combined)combined.fill(0);}
}
const IDENTITY_SQL=`SELECT pg_catalog.current_database() AS database_name,
 current_user::text AS current_role,session_user::text AS session_role,
 pg_catalog.current_setting('transaction_read_only') AS read_only,
 pg_catalog.current_setting('server_version_num') AS version_number,
 (SELECT COUNT(*)::integer FROM pg_catalog.pg_tables WHERE schemaname='public') AS public_tables,
 (SELECT COUNT(*)::integer FROM pg_catalog.pg_roles WHERE rolname=ANY($1::text[])) AS existing_beta_roles,
 pg_catalog.to_regnamespace('private_beta') IS NULL AS private_schema_absent,
 EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=current_user AND (rolcreaterole OR rolsuper)) AS can_create_roles,
 pg_catalog.has_schema_privilege(current_user,'public','CREATE') AS public_create`;
const EXTENSIONS_SQL=`SELECT a.name,a.default_version,a.installed_version,n.nspname AS installed_schema
 FROM pg_catalog.pg_available_extensions a
 LEFT JOIN pg_catalog.pg_extension e ON e.extname=a.name
 LEFT JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace
 WHERE a.name=ANY($1::text[]) ORDER BY a.name`;
async function catalogPreflight(ca,caPath,prepared){
 need(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0','TLS_BYPASS_DETECTED');need(!process.env.PGOPTIONS,'UNREVIEWED_PG_STARTUP_OPTIONS');
 stage='PASSWORD_STDIN';let password=await readPassword();
 stage='VERIFIED_TLS_CONNECT';const {Client}=require(path.join(BACKEND,'node_modules','pg'));
 client=new Client({...TARGET,password,ssl:{ca,rejectUnauthorized:true,servername:TARGET.host},connectionTimeoutMillis:15000,query_timeout:15000,statement_timeout:15000,application_name:'police-beta-current-candidate-readonly'});password=undefined;
 client.on('error',()=>{asyncSessionFailure=true;});client.on('notice',()=>{noticeCount++;});await client.connect();
 const socket=client.connection?.stream;need(socket?.encrypted===true&&socket.authorized===true,'TLS_CONNECTION_NOT_VERIFIED');const peer=socket.getPeerCertificate();need(peer?.raw&&Boolean(new X509Certificate(peer.raw).checkHost(TARGET.host)),'TLS_HOSTNAME_NOT_VERIFIED');
 console.log('CertificateVerifyingTlsAndExpectedHostname=PASS');
 stage='READ_ONLY_CATALOG_TRANSACTION';await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');inTransaction=true;
 const identity=await client.query(IDENTITY_SQL,[ROLE_NAMES]);need(!asyncSessionFailure,'SESSION_FAILED');const r=identity.rows[0];
 need(identity.rows.length===1&&r.read_only==='on','READ_ONLY_TRANSACTION_NOT_CONFIRMED');
 need(r.database_name==='postgres'&&r.current_role==='postgres'&&r.session_role==='postgres'&&/^17\d{4}$/.test(r.version_number)&&r.public_tables===0&&r.existing_beta_roles===0&&r.private_schema_absent===true&&r.can_create_roles===true&&r.public_create===true,'TARGET_STATE_CHANGED');
 console.log('ExpectedAdminIdentityAndPostgresMajor17=PASS');console.log('ReadOnlyTransaction=PASS');console.log('PublicApplicationTablesBeforeAnyInstallation='+r.public_tables);console.log('ExistingReservedBetaRoles='+r.existing_beta_roles);console.log('PrivateBetaSchemaAbsent=true');console.log('CatalogIndicatesCreateRoleAndPublicCreate=true');console.log('ProvisioningAndRoleDelegationActuallyAttempted=false');
 stage='EXTENSION_AVAILABILITY_CATALOG_ONLY';const extensions=await client.query(EXTENSIONS_SQL,[['btree_gist','pgcrypto','plpgsql']]);need(!asyncSessionFailure,'SESSION_FAILED');const map=new Map(extensions.rows.map(x=>[x.name,x])),gist=map.get('btree_gist'),crypto=map.get('pgcrypto'),plpgsql=map.get('plpgsql');
 need(extensions.rows.length===3&&gist?.default_version==='1.7'&&gist.installed_version===null&&crypto?.installed_version==='1.3'&&crypto.installed_schema==='extensions'&&plpgsql?.installed_version==='1.0'&&plpgsql.installed_schema==='pg_catalog','EXTENSION_STATE_CHANGED');
 console.log('KnownExtensionCatalogMatchesPriorRehearsal=PASS');console.log('BtreeGistAvailableVersion='+gist.default_version);console.log('BtreeGistInstalled=false');console.log('PgcryptoInstalledVersion='+crypto.installed_version);console.log('PgcryptoSchema=extensions');console.log('NoExtensionsCreatedOrChanged=true');
 stage='READ_ONLY_ROLLBACK_AND_CLOSE';try{await client.query('ROLLBACK');inTransaction=false;}catch{need(false,'ROLLBACK_NOT_CONFIRMED');}need(!asyncSessionFailure,'SESSION_FAILED');
 try{await client.end();client=undefined;}catch{need(false,'CONNECTION_CLOSE_NOT_CONFIRMED');}console.log('ReadOnlyRollbackAcknowledged=true');console.log('StandaloneConnectionClosed=true');
 stage='FINAL_LOCAL_INPUT_RECHECK';need(hash(read(caPath,65536))===hash(ca),'INPUT_CHANGED_DURING_READ');recheck(prepared);
 console.log('DiagnosticNoticeCount='+noticeCount);console.log('SUPABASE_CURRENT_CANDIDATE_READ_ONLY_PREFLIGHT_PASSED');console.log('DatabaseConnectionsRequested=true');console.log('DatabaseWork=FIXED_READ_ONLY_CATALOG_QUERIES');console.log('ExplicitCaCertificateRead=true');console.log('ReviewSqlRolesHelpersPoliciesAndGrantStatementsExecuted=false');console.log('ApplicationAccountsOrRecordsReadOrCreated=false');console.log('DdlDmlGrantsOrRlsChangesRequested=false');console.log('ServerConnectionLogsAndStatistics=NOT_ROLLED_BACK');
}
async function main(){
 need(process.platform==='win32','EXPLICIT_MODE_REQUIRED');const local=process.argv.length===3&&process.argv[2]==='--local-review-only';const network=process.argv.length===5&&process.argv[2]==='--preflight-only'&&process.argv[3]==='--ca-file'&&path.isAbsolute(process.argv[4]);need(local||network,'EXPLICIT_MODE_REQUIRED');
 console.log('SUPABASE CURRENT CANDIDATE: local checkpoint verification or explicitly read-only catalog preflight.');console.log('PreflightHelperRevision=1_PINNED_FORTY_MODULE_READ_ONLY');const prepared=reviewInputs();
 if(local){stage='FINAL_LOCAL_INPUT_RECHECK';recheck(prepared);console.log('SUPABASE_CURRENT_CANDIDATE_LOCAL_REVIEW_PASSED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('PostgresDriverApplicationOrReviewCodeExecuted=false');console.log('EnvOrCertificateFilesRead=false');}
 else{watchdog=setTimeout(()=>{console.error('SUPABASE_CURRENT_CANDIDATE_PREFLIGHT_TIMEOUT');console.error('No DDL/DML requested. Stop; do not retry automatically.');process.exit(1);},90000);const caPath=process.argv[4],ca=loadCa(caPath);await catalogPreflight(ca,caPath,prepared);console.log('EnvFilesRead=false');}
 console.log('SourceProbeReviewOrCertificateFilesModified=false');console.log('FilesWritten=false');console.log('RolesHelpersPoliciesOrGrantsApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('CurrentCandidateSqlSyntaxRoleLoginAndBusinessPermissions=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;const code=typeof e?.code==='string'&&/^(?:[0-9A-Z]{5}|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ECONNRESET|CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN|DEPTH_ZERO_SELF_SIGNED_CERT|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(e.code)?e.code:'NOT_REPORTED';console.error('SUPABASE_CURRENT_CANDIDATE_PREFLIGHT_STOPPED');console.error('Stage='+stage);console.error('FailureCode='+code);console.error('SafeIssue='+(SAFE.has(e?.safeIssue)?e.safeIssue:'LOCAL_OR_CONNECTION_REVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);console.error('No DDL/DML/grants requested. Do not repair hashes, broaden permissions, import SQL, disable TLS or retry unchanged.');console.error('Share only status lines, not raw errors, passwords, .env, source or review JSON.');}).finally(async()=>{if(client){if(inTransaction){try{await client.query('ROLLBACK');inTransaction=false;console.log('CleanupReadOnlyRollbackAcknowledged=true');}catch{console.error('CleanupReadOnlyRollbackAcknowledged=false');}}try{await client.end();}catch{process.exitCode=1;console.error('StandaloneConnectionClose=NOT_CONFIRMED');}}if(watchdog)clearTimeout(watchdog);});
