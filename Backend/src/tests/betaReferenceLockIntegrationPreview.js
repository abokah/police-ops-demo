/**
 * BETA REFERENCE LOCK INTEGRATION PREVIEW -- REVIEW ONLY, NOT AN INSTALLER.
 * Save as Backend/src/tests/betaReferenceLockIntegrationPreview.js.
 * Run only: node src/tests/betaReferenceLockIntegrationPreview.js --prepare-review-only
 * Windows, the installed TypeScript 5.9.3, the exact 40-module checkpoint and
 * pinned application-permission evidence, and unchanged 108 sources are required.
 * No package installation, database password or provider credentials are needed.
 *
 * Proposed overlay: 44 modules (38 prior unchanged, 2 prior amended, 3 original
 * modules newly overlaid, 1 new shared selector module). Five SQL argument
 * expressions change; all their values and other existing query arguments are
 * preserved. Four exact original local SQL literals are retained in a fixed map.
 * The THREE private fixed-table helpers and SIX additional GRANT statements are
 * UNEXECUTED REVIEW DATA, not a complete or approved application privilege plan.
 * Locker alone gets selected-column reads and code/id UPDATE for row locking;
 * runtime gets three fixed helper EXECUTE proposals, no lookup UPDATE or locker
 * membership. All public SQL and the preceding six private functions are reused.
 * Output column %TYPE references retain the reviewed native column types;
 * violation fine retains its original numeric-to-text conversion.
 *
 * NEW: backup and traffic-stop deployment attestations run immediately after
 * their original BEGIN on the same client, BEFORE replay/claim or other work.
 * Existing replay remains ahead of current mutable severity/violation settings.
 * Traffic's claim remains ahead of violation lookup, in the same transaction.
 * The existing unguarded rollback/finally-release implementation is PRESERVED,
 * not repaired or certified safe for network failures. No receipt ordering,
 * business validation, actor check, isolation or existing cleanup is rewritten.
 * Two lookup-controller logs and generic failure messages become fixed literals
 * in BOTH modes; success queries/responses stay unchanged. Not a full audit.
 *
 * Selected trusted declarations are transpiled and run with scripted database,
 * scope, UUID and response stubs, including original/draft trace comparison.
 * No application modules or earlier helper programs are imported. VM organizes
 * trusted snippets; it is NOT a security sandbox. No SQL, pg driver, network,
 * listener, .env, certificate, Git or Render execution is included. TypeScript
 * baseline and complete-overlay checks use noEmit and refuse compiler output.
 *
 * Two NEW source/SQL-containing review files are created outside the repository
 * under LOCALAPPDATA, summary last. Inherited Windows ACL privacy is NOT audited.
 * Do not paste, publish or commit those review files. No active source or older
 * review is modified; no grant, role, RLS policy, table or SQL is installed.
 * STOP requires review, not hash edits, broader grants, auto-repair or rerun.
 *
 * SQL compilation/types, real role login, privileges/RLS, actual row locks,
 * authentication, business triggers, concurrency, provider/process lifecycle,
 * real synthetic-backup path, complete photo and logging regression are untested.
 * The historical 40-module permission worksheet is NOT refreshed for 44 modules.
 * Previous tests/rehearsals are referenced, not reexecuted by this helper.
 * Separately approved bounded actual SQL rehearsal is required before installing.
 * BetaDeploymentReady=false. No complete/minimum application grants are produced.
 *
 * Primary PostgreSQL 17 references for later SQL/security review:
 * https://www.postgresql.org/docs/17/sql-createfunction.html
 * https://www.postgresql.org/docs/17/ddl-priv.html
 * Existing verified reader/compiler fragments are embedded at authoring time;
 * no external helper code is dynamically read or executed by this program.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-incident-role-lookup-2026-12-05T19-05-49-108Z-b49e1fc6-a063-4ead-9364-c08cf8161d05';
const META_SHA='9d2d369b66db7fd5060c671812cf288e797585dca05800a78f5ba6bc342bfb9e';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const VIRTUAL=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts','services/betaStartupConfig.ts','services/betaReadiness.ts'];
const OWNER_GRANT='GRANT SELECT(code,active),UPDATE(code) ON TABLE public.incident_party_roles TO police_beta_lookup_locker;';
const EXECUTE_GRANT='GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;';
const PUBLIC_REVOKE='REVOKE ALL ON FUNCTION private_beta.lock_incident_party_role(text) FROM PUBLIC;';
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED','INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','CA_FILE_INVALID','CA_VALIDITY_CHECK_FAILED','PASSWORD_PIPE_REQUIRED','PASSWORD_INPUT_INVALID','TLS_BYPASS_DETECTED','UNREVIEWED_PG_STARTUP_OPTIONS','TLS_CONNECTION_NOT_VERIFIED','TLS_HOSTNAME_NOT_VERIFIED','READ_ONLY_TRANSACTION_NOT_CONFIRMED','TARGET_STATE_CHANGED','EXTENSION_STATE_CHANGED','SESSION_FAILED','ROLLBACK_NOT_CONFIRMED','CONNECTION_CLOSE_NOT_CONFIRMED']);
let stage='INPUT',checkpointCheck=null,sourceUnderReview=null,folderCreated=false,shapeCheck=null;
function need(ok,issue){if(!ok){const e=new Error('REFERENCE_PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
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
 return{inputs,current,bundle:b,originalSql:utf8(schemaBytes),reviewRoot:root};
}
function recheck(prepared){for(const i of prepared.inputs){const bytes=read(i.filename,i.max);need(bytes.length===i.bytes&&hash(bytes)===i.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(prepared.current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPinnedReviewInputsRecheckedUnchanged=PASS');}

for(const name of ['REFERENCE_SOURCE_REVIEW_REQUIRED','PATCH_PRESERVATION_FAILED','REFERENCE_MOCK_TRANSPILE_FAILED','REFERENCE_MOCK_ASSERTION_FAILED','BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED','COMMONJS_BACKEND_REVIEW_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED','METADATA_LIMIT_EXCEEDED'])SAFE.add(name);

function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));const allowed=new Map(NEW_NAMES.map(n=>{const f=sourcePath(n).replace(/\\/g,'/');return[key(f),f];}));
 for(const id of overlays.keys())if(!names.has(id)){need(allowed.has(id),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,allowed.get(id));}const canonical=f=>names.get(key(f))||f;
 const checkedRead=f=>{const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');if(overlays.has(key(f)))return overlays.get(key(f));if(snapshots.has(key(f)))return snapshots.get(key(f)).text;return ts.sys.readFile(f);};
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');const cfg=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);need(!cfg.errors.length&&cfg.fileNames.length>0&&(!cfg.projectReferences||!cfg.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');need(cfg.options.module===ts.ModuleKind.CommonJS,'COMMONJS_BACKEND_REVIEW_REQUIRED');need(cfg.options.strict===true&&cfg.options.noCheck!==true,'COMPILER_CONFIG_REVIEW_REQUIRED');
 const options={...cfg.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host),realpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
 host.readFile=f=>checkedRead(canonical(f));host.fileExists=f=>overlays.has(key(f))||snapshots.has(key(f))||baseExists(f);host.realpath=f=>names.has(key(f))?canonical(f):(realpath?realpath(f):f);host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
 host.getSourceFile=(f,target,onError,fresh)=>{const id=key(f);if(overlays.has(id)||snapshots.has(id)){if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(f),checkedRead(canonical(f)),target,true);cache.set(id,source);return source;}const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');return baseSource(f,target,onError,fresh);};
 const roots=cfg.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));console.log('CompilerCasePreservingRegisteredSources='+names.size);console.log('CompilerCasingChecks=ENABLED');return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).filter(d=>d.category===ts.DiagnosticCategory.Error);
}
function diagnostics(list,label){console.log(label+'ErrorCount='+list.length);for(const d of list.slice(0,30)){let where='configuration';if(d.file){const p=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0),rel=path.relative(BACKEND,d.file.fileName);where=(rel.startsWith('..')?'dependency/'+path.basename(d.file.fileName):rel).replace(/[^A-Za-z0-9_./\\-]/g,'_')+':'+(p.line+1)+':'+(p.character+1);}console.log(label+'Diagnostic=TS'+d.code+' '+where);}if(list.length>30)console.log(label+'DiagnosticsShown=30 of '+list.length);}

const REFERENCE_FILE='services/betaReferenceLocks.ts';
const NEW_NAMES=VIRTUAL.concat([REFERENCE_FILE]);
const EVIDENCE_FOLDER='beta-application-permission-evidence-2026-12-05T20-36-27-526Z-0ab9e05a-7b87-4638-89c5-17d7032b7152';
const EVIDENCE_SHA='fab5d361b01fe7b2d50b4e238271c0826c0e1da52130a310f9d76880b60abfa3';
const SCOPE_MESSAGE='Reference lookup requires reviewed deployment scope.';
const BETA_REFERENCE_SQL=Object.freeze({
 BACKUP_SEVERITY:'SELECT code FROM private_beta.lock_backup_severity($1::text)',
 VIOLATION:'SELECT code,fine_amount,currency FROM private_beta.lock_violation_settings($1::text)',
 UNIT_ID:'SELECT id FROM private_beta.lock_dispatch_unit($1::uuid)',
 UNIT_NAME:'SELECT unit_name FROM private_beta.lock_dispatch_unit($1::uuid)'
});
const EXPECTED_LOCAL_SQL=Object.freeze({
 BACKUP_SEVERITY:'SELECT code FROM backup_severity_lookup WHERE code = $1 AND active = TRUE FOR SHARE',
 VIOLATION:'SELECT code, default_fine_amount::text AS fine_amount, currency FROM violation_codes WHERE code = $1 AND active = TRUE FOR SHARE',
 UNIT_ID:'SELECT id FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE',
 UNIT_NAME:'SELECT unit_name FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE'
});
const SITE_SPECS=[
 {file:'services/backupService.ts',kinds:['BACKUP_SEVERITY'],client:'client',values:['[input.severity]'],transaction:'createBackupRequest',fresh:true},
 {file:'services/trafficStopService.ts',kinds:['VIOLATION'],client:'client',values:['[input.violationCode]'],transaction:'createTrafficStop',fresh:true},
 {file:'routes/dispatchOperationsRoutes.ts',kinds:['UNIT_ID'],client:'c',values:['[input.unitId]'],fresh:false},
 {file:'services/backupDispatchService.ts',kinds:['UNIT_NAME','UNIT_ID'],client:'c',values:['[input.unitId]','[old.assigned_unit_id]'],fresh:false}
];
let mockCase=null,mockRuns=0;
function shape(tag,ok){shapeCheck=tag;need(ok,'REFERENCE_SOURCE_REVIEW_REQUIRED');shapeCheck=null;}
function nodes(ts,root,predicate){const out=[];function walk(n){if(predicate(n))out.push(n);ts.forEachChild(n,walk);}walk(root);return out;}
function parse(ts,file,text){const sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',sf.parseDiagnostics.length===0);return sf;}
function edit(text,start,end,after,kind){return {start,end,before:text.slice(start,end),after,kind};}
function patch(text,edits){const sorted=edits.slice().sort((a,b)=>a.start-b.start);let out='',cursor=0;for(const e of sorted){need(e.start>=cursor&&text.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');out+=text.slice(cursor,e.start);e.candidateStart=out.length;out+=e.after;e.candidateEnd=out.length;cursor=e.end;}out+=text.slice(cursor);let restored=out;for(const e of sorted.slice().reverse()){need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);}need(restored===text,'PATCH_PRESERVATION_FAILED');return out;}
function queryCalls(ts,sf){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');}
function namedFunction(ts,sf,name){const list=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===name);shape('UNIQUE_FUNCTION_'+name,list.length===1);return list[0];}
function compact(s){return s.replace(/\s+/g,' ').trim();}
function literalSql(ts,n){return ts.isStringLiteralLike(n)?n.text:null;}
function evidenceInput(prepared){
 stage='PINNED_PERMISSION_EVIDENCE';const filename=path.join(prepared.reviewRoot,EVIDENCE_FOLDER,'application-permission-evidence.review.json'),summaryPath=path.join(prepared.reviewRoot,EVIDENCE_FOLDER,'review-summary.json');
 const bytes=read(filename,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),b=json(bytes),s=json(summaryBytes);
 checkpoint('EVIDENCE_HASH_AND_COMPLETION',hash(bytes)===EVIDENCE_SHA&&b.kind==='BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&b.grantPlanApproved===false&&b.minimumPrivilegesProven===false&&b.currentFortyModuleReviewSha256===META_SHA&&s.kind==='BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_COMPLETE'&&s.file==='application-permission-evidence.review.json'&&s.bytes===bytes.length&&s.sha256===EVIDENCE_SHA&&s.currentFortyModuleReviewSha256===META_SHA&&s.draftModuleCount===40&&s.sourceFilesVerified===108&&s.effectiveModuleCount===113&&s.queryMethodCount===532&&s.unresolvedQueryCount===21&&s.publicTables===67&&s.publicFunctions===50&&s.privateFunctions===6&&s.triggerEdges===79&&s.grantSqlGenerated===false);
 checkpoint('EVIDENCE_SOURCE_AND_DRAFT_HASHES',JSON.stringify(b.sourceFileManifest)===JSON.stringify(prepared.bundle.sourceFileManifest)&&JSON.stringify(b.draftModuleHashes)===JSON.stringify(prepared.bundle.sourceModules.map(m=>({file:m.file,sha256:m.sha256}))));
 prepared.inputs.push({filename,sha256:EVIDENCE_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});console.log('PinnedPermissionEvidenceAndSourceModuleBindings=PASS');
}
function snapshotsFor(prepared){
 const result=new Map();for(const item of prepared.bundle.sourceFileManifest){const filename=sourcePath(item.file),bytes=read(filename,2*1024*1024),text=utf8(bytes);need(bytes.length===item.bytes&&hash(bytes)===item.sha256&&Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');result.set(key(filename),{filename,text,bytes:bytes.length,sha256:item.sha256});}
 checkpoint('NEW_SHARED_MODULE_NOT_INSTALLED',!fs.existsSync(sourcePath(REFERENCE_FILE)));return result;
}
function beginStatement(ts,sf,fn){
 const list=nodes(ts,fn,n=>ts.isExpressionStatement(n)&&ts.isAwaitExpression(n.expression)&&ts.isCallExpression(n.expression.expression)&&ts.isPropertyAccessExpression(n.expression.expression.expression)&&n.expression.expression.expression.expression.getText(sf)==='client'&&n.expression.expression.expression.name.text==='query'&&n.expression.expression.arguments.length===1&&ts.isStringLiteral(n.expression.expression.arguments[0])&&n.expression.expression.arguments[0].text==='BEGIN');
 shape('ONE_DIRECT_ORIGINAL_BEGIN_'+fn.name.text,list.length===1&&ts.isBlock(list[0].parent));return list[0];
}
function existingQueriesPreserved(ts,before,after,selected){
 const a=queryCalls(ts,before),b=queryCalls(ts,after);shape('ORIGINAL_QUERY_COUNT',a.length===b.length);
 for(let i=0;i<a.length;i++){shape('QUERY_ARITY_'+i,a[i].arguments.length===b[i].arguments.length);for(let j=0;j<a[i].arguments.length;j++){if(j===0&&selected.has(i)){shape('FIXED_SELECTOR_EXPRESSION_'+i,b[i].arguments[j].getText(after)===selected.get(i));}else shape('ORIGINAL_QUERY_ARGUMENT_'+i+'_'+j,a[i].arguments[j].getText(before)===b[i].arguments[j].getText(after));}}
 return a.length;
}
function sourceDraft(ts,spec,text,locals){
 const sf=parse(ts,spec.file,text),calls=queryCalls(ts,sf),edits=[],sites=[],selected=new Map();shape('NO_PREVIOUS_REFERENCE_HELPER_IMPORT',!text.includes('reviewedReferenceLockSql')&&!text.includes('requireReferenceLookupScope')&&!text.includes('betaReferenceLocks'));
 for(let i=0;i<spec.kinds.length;i++){
  const kind=spec.kinds[i],found=calls.filter(c=>c.arguments.length===2&&literalSql(ts,c.arguments[0])!==null&&compact(literalSql(ts,c.arguments[0]))===EXPECTED_LOCAL_SQL[kind]&&c.arguments[1].getText(sf)===spec.values[i]);
  shape('ONE_EXPECTED_REFERENCE_SITE_'+kind,found.length===1);const call=found[0],arg=call.arguments[0],index=calls.indexOf(call);shape('ORIGINAL_CALLER_CLIENT_'+kind,call.expression.expression.getText(sf)===spec.client);
  if(locals[kind])shape('REUSED_UNIT_ID_SQL_LITERAL_EXACT',locals[kind].literal===arg.getText(sf)&&locals[kind].sql===arg.text);else locals[kind]={literal:arg.getText(sf),sql:arg.text};
  const expression='await reviewedReferenceLockSql('+spec.client+', '+JSON.stringify(kind)+')';selected.set(index,expression);edits.push(edit(text,arg.getStart(sf),arg.end,expression,'REFERENCE_SQL_EXPRESSION_ONLY_'+kind));sites.push({kind,index,client:spec.client,values:call.arguments[1].getText(sf)});
 }
 const imported=spec.transaction?'requireReferenceLookupScope, reviewedReferenceLockSql':'reviewedReferenceLockSql';const modulePath=spec.file.startsWith('routes/')?'../services/betaReferenceLocks':'./betaReferenceLocks';
 edits.push(edit(text,0,0,'import { '+imported+' } from '+JSON.stringify(modulePath)+';\n','EXPLICIT_NEW_HELPER_IMPORT'));
 if(spec.transaction){const fn=namedFunction(ts,sf,spec.transaction),begin=beginStatement(ts,sf,fn);edits.push(edit(text,begin.end,begin.end,'\n    await requireReferenceLookupScope(client);','DEPLOYMENT_SCOPE_AFTER_ORIGINAL_BEGIN_BEFORE_WORK'));
  const fnText=fn.getText(sf);shape('ORIGINAL_TRANSACTION_CLEANUP_PRESENT',/catch\s*\(error\)\s*\{\s*await client\.query\('ROLLBACK'\);\s*throw error;\s*\}\s*finally\s*\{\s*client\.release\(\);\s*\}/.test(fnText));
 }
 const candidate=patch(text,edits),after=parse(ts,spec.file,candidate),count=existingQueriesPreserved(ts,sf,after,selected);
 if(spec.transaction){const fn=namedFunction(ts,after,spec.transaction),begin=beginStatement(ts,after,fn),statements=begin.parent.statements;shape('SCOPE_BEFORE_NEW_WORK_AND_REPLAY_'+spec.transaction,statements[statements.indexOf(begin)+1].getText(after)==='await requireReferenceLookupScope(client);');}
 const siteFunctions=sites.map((site,i)=>'async function selected_site_'+i+'(client:any,c:any,input:any,old:any){return '+queryCalls(ts,after)[site.index].getText(after)+';}');
 return {file:'Backend/src/'+spec.file,text:candidate,sha256:hash(candidate),originalSha256:hash(text),edits,sites,existingQueryCalls:count,siteFunctions};
}
// Only these two fixed operations are permitted in a drafted lookup catch.
// A property named console.error is not a read of the caught error binding.
function fixedLookupCatchShape(ts,clause,diagnostic,message){
 if(!clause||!clause.block||clause.block.statements.length!==2)return false;
 const statements=clause.block.statements;
 if(!ts.isExpressionStatement(statements[0]))return false;
 const log=statements[0].expression;
 if(!ts.isCallExpression(log)||log.questionDotToken||!ts.isPropertyAccessExpression(log.expression)||log.expression.questionDotToken||!ts.isIdentifier(log.expression.expression)||log.expression.expression.text!=='console'||log.expression.name.text!=='error'||log.arguments.length!==1||!ts.isStringLiteral(log.arguments[0])||log.arguments[0].text!==diagnostic)return false;
 const last=statements[1];
 if(!ts.isExpressionStatement(last)&&!ts.isReturnStatement(last))return false;
 const response=last.expression;
 if(!response||!ts.isCallExpression(response)||response.questionDotToken||!ts.isPropertyAccessExpression(response.expression)||response.expression.questionDotToken||response.expression.name.text!=='json'||response.arguments.length!==1||!ts.isObjectLiteralExpression(response.arguments[0]))return false;
 const status=response.expression.expression;
 if(!ts.isCallExpression(status)||status.questionDotToken||!ts.isPropertyAccessExpression(status.expression)||status.expression.questionDotToken||!ts.isIdentifier(status.expression.expression)||status.expression.expression.text!=='res'||status.expression.name.text!=='status'||status.arguments.length!==1||!ts.isNumericLiteral(status.arguments[0])||status.arguments[0].text!=='500')return false;
 const properties=response.arguments[0].properties;
 return properties.length===1&&ts.isPropertyAssignment(properties[0])&&ts.isIdentifier(properties[0].name)&&properties[0].name.text==='message'&&ts.isStringLiteral(properties[0].initializer)&&properties[0].initializer.text===message;
}
function lookupPrivacyAstSelfTests(ts){
 const diagnostic='FIXED_LOOKUP_DIAGNOSTIC',message='Fixed lookup failure';
 const fixed="console.error('FIXED_LOOKUP_DIAGNOSTIC'); res.status(500).json({message:'Fixed lookup failure'});";
 const cases=[
  {name:'CONSOLE_ERROR_METHOD_NAME_IS_NOT_CAUGHT_ERROR_DATA',body:fixed,expected:true,oldFalsePositive:true},
  {name:'FIXED_RETURN_RESPONSE',body:fixed.replace('res.status','return res.status'),expected:true},
  {name:'NO_CATCH_BINDING_NEEDED',body:fixed,binding:'',expected:true},
  {name:'RAW_ERROR_LOG',body:fixed.replace("'FIXED_LOOKUP_DIAGNOSTIC'",'error'),expected:false},
  {name:'EXTRA_RAW_LOG_ARGUMENT',body:fixed.replace("'FIXED_LOOKUP_DIAGNOSTIC'","'FIXED_LOOKUP_DIAGNOSTIC',error"),expected:false},
  {name:'RAW_ERROR_PROPERTY_LOG',body:fixed.replace("'FIXED_LOOKUP_DIAGNOSTIC'",'error.message'),expected:false},
  {name:'RAW_RESPONSE_MESSAGE',body:fixed.replace("'Fixed lookup failure'",'error.message'),expected:false},
  {name:'RAW_RESPONSE_FALLBACK',body:fixed.replace("'Fixed lookup failure'","error.message || 'Fixed lookup failure'"),expected:false},
  {name:'EXTRA_RESPONSE_DATA',body:fixed.replace("message:'Fixed lookup failure'","message:'Fixed lookup failure',details:error"),expected:false},
  {name:'EXTRA_CAUGHT_ERROR_STATEMENT',body:fixed+' consume(error);',expected:false},
  {name:'HIDDEN_RESPONSE_EXPRESSION',body:fixed.replace("'Fixed lookup failure'","(consume(error),'Fixed lookup failure')"),expected:false},
  {name:'WRONG_FIXED_DIAGNOSTIC',body:fixed.replace('FIXED_LOOKUP_DIAGNOSTIC','DIFFERENT_DIAGNOSTIC'),expected:false},
  {name:'WRONG_FIXED_RESPONSE',body:fixed.replace('Fixed lookup failure','Different lookup failure'),expected:false},
  {name:'DIFFERENT_STATUS_CODE',body:fixed.replace('status(500)','status(200)'),expected:false},
  {name:'DIFFERENT_LOG_RECEIVER',body:fixed.replace('console.error','error.error'),expected:false},
  {name:'DIFFERENT_RESPONSE_RECEIVER',body:fixed.replace('res.status','error.status'),expected:false}
 ];
 for(const c of cases){
  mockCase='LOOKUP_PRIVACY_AST_'+c.name;
  const binding=c.binding===undefined?'(error)':c.binding;
  const sf=parse(ts,'lookup-privacy-regression.ts','try {} catch'+binding+' { '+c.body+' }'),clauses=nodes(ts,sf,n=>ts.isCatchClause(n));
  need(clauses.length===1&&fixedLookupCatchShape(ts,clauses[0],diagnostic,message)===c.expected,'REFERENCE_MOCK_ASSERTION_FAILED');
  if(c.oldFalsePositive){
   const named=nodes(ts,clauses[0].block,n=>ts.isIdentifier(n)&&n.text==='error');
   need(named.length===1&&ts.isPropertyAccessExpression(named[0].parent)&&named[0].parent.name===named[0]&&ts.isIdentifier(named[0].parent.expression)&&named[0].parent.expression.text==='console','REFERENCE_MOCK_ASSERTION_FAILED');
  }
  mockCase=null;
 }
 return cases.length;
}

function controllerDraft(ts,text){
 const file='controllers/lookupController.ts',sf=parse(ts,file,text),edits=[],handlers=[];
 for(const spec of [{table:'backup_severity_lookup',diagnostic:'BACKUP_SEVERITIES_UNAVAILABLE',message:'Failed to load backup severities'},{table:'violation_codes',diagnostic:'VIOLATION_CODES_UNAVAILABLE',message:'Failed to load violation codes'}]){
  const statements=sf.statements.filter(s=>queryCalls(ts,s).some(q=>q.arguments[0]&&literalSql(ts,q.arguments[0])!==null&&new RegExp('\\bFROM\\s+'+spec.table+'\\b','i').test(q.arguments[0].text)));
  shape('ONE_LOOKUP_HANDLER_'+spec.table,statements.length===1);const statement=statements[0];let name;
  if(ts.isFunctionDeclaration(statement)&&statement.name)name=statement.name.text;else if(ts.isVariableStatement(statement)&&statement.declarationList.declarations.length===1){const declaration=statement.declarationList.declarations[0];shape('NAMED_ARROW_LOOKUP_HANDLER',ts.isIdentifier(declaration.name)&&declaration.initializer&&(ts.isArrowFunction(declaration.initializer)||ts.isFunctionExpression(declaration.initializer)));name=declaration.name.text;}else shape('SUPPORTED_LOOKUP_HANDLER_DECLARATION',false);
  const catches=nodes(ts,statement,n=>ts.isCatchClause(n));shape('ONE_ORIGINAL_CATCH_'+name,catches.length===1);const caught=catches[0],logs=nodes(ts,caught,n=>ts.isCallExpression(n)&&n.expression.getText(sf)==='console.error');
  shape('ONE_RAW_ERROR_LOG_'+name,logs.length===1&&logs[0].arguments.length===1&&logs[0].arguments[0].getText(sf)==='error');
  edits.push(edit(text,logs[0].arguments[0].getStart(sf),logs[0].arguments[0].end,JSON.stringify(spec.diagnostic),'FIXED_LOOKUP_LOG_ARGUMENT'));
  const jsonCalls=nodes(ts,caught,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='json');shape('ONE_FAILURE_RESPONSE_'+name,jsonCalls.length===1&&jsonCalls[0].arguments.length===1&&ts.isObjectLiteralExpression(jsonCalls[0].arguments[0]));
  const object=jsonCalls[0].arguments[0],properties=object.properties;shape('ONLY_ORIGINAL_MESSAGE_PROPERTY_'+name,properties.length===1&&ts.isPropertyAssignment(properties[0])&&properties[0].name.getText(sf)==='message');const value=properties[0].initializer;
  shape('RAW_ERROR_MESSAGE_FALLBACK_'+name,ts.isBinaryExpression(value)&&value.operatorToken.kind===ts.SyntaxKind.BarBarToken&&value.left.getText(sf)==='error.message'&&ts.isStringLiteral(value.right)&&value.right.text===spec.message);
  shape('EXISTING_500_RESPONSE_CHAIN_'+name,jsonCalls[0].expression.expression.getText(sf)==='res.status(500)');edits.push(edit(text,value.getStart(sf),value.end,JSON.stringify(spec.message),'FIXED_LOOKUP_FAILURE_MESSAGE'));
  handlers.push({name,table:spec.table,diagnostic:spec.diagnostic,message:spec.message,original:statement.getText(sf)});
 }
 shape('FOUR_LOOKUP_PRIVACY_EDITS',edits.length===4);const candidate=patch(text,edits),after=parse(ts,file,candidate);existingQueriesPreserved(ts,sf,after,new Map());
 for(const h of handlers){const candidates=after.statements.filter(s=>ts.isFunctionDeclaration(s)?s.name&&s.name.text===h.name:ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text===h.name));shape('DRAFT_HANDLER_PRESENT_'+h.name,candidates.length===1);h.candidate=candidates[0].getText(after);const catchBody=nodes(ts,candidates[0],n=>ts.isCatchClause(n))[0];shape('FIXED_LOOKUP_FAILURE_BLOCK_'+h.name,fixedLookupCatchShape(ts,catchBody,h.diagnostic,h.message));}
 return {file:'Backend/src/'+file,text:candidate,sha256:hash(candidate),originalSha256:hash(text),edits,handlers};
}
function sharedModule(ts,locals,scopeText){
 const sf=parse(ts,'deploymentScope.ts',scopeText),exports=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&s.name&&s.name.text==='assertDeploymentScope'&&s.body&&s.modifiers&&s.modifiers.some(m=>m.kind===ts.SyntaxKind.ExportKeyword));shape('PINNED_SCOPE_EXPORT_EXISTS',exports.length===1);
 shape('EXACT_FOUR_FIXED_LOCAL_SQL_VARIANTS',Object.keys(locals).sort().join(',')===Object.keys(BETA_REFERENCE_SQL).sort().join(','));
 const entries=Object.keys(BETA_REFERENCE_SQL).map(k=>'  '+k+': Object.freeze({ local: '+locals[k].literal+', beta: '+JSON.stringify(BETA_REFERENCE_SQL[k])+' })').join(',\n');
 const text="import type { PoolClient } from 'pg';\nimport { assertDeploymentScope } from './deploymentScope';\n\n"+
  '// Fixed reference-only SQL. Caller owns the existing transaction and client.\n'+
  "type ReferenceLockKind = 'BACKUP_SEVERITY' | 'VIOLATION' | 'UNIT_ID' | 'UNIT_NAME';\n"+
  'const referenceSql = Object.freeze({\n'+entries+'\n});\n\n'+
  'export async function requireReferenceLookupScope(client: PoolClient) {\n'+
  '  try {\n    const scope = await assertDeploymentScope(client);\n'+
  "    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') throw new Error('INVALID_REFERENCE_SCOPE');\n"+
  '    return scope;\n  } catch {\n    const failure = new Error('+JSON.stringify(SCOPE_MESSAGE)+');\n'+
  '    Object.assign(failure, { status: 503 });\n    throw failure;\n  }\n}\n\n'+
  'export async function reviewedReferenceLockSql(client: PoolClient, kind: ReferenceLockKind): Promise<string> {\n'+
  "  if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(referenceSql, kind)) {\n"+
  '    throw new Error('+JSON.stringify(SCOPE_MESSAGE)+');\n  }\n'+
  '  const scope = await requireReferenceLookupScope(client);\n'+
  "  return scope.mode === 'LOCAL_TEST' ? referenceSql[kind].local : referenceSql[kind].beta;\n}\n";
 const parsed=parse(ts,REFERENCE_FILE,text);shape('SHARED_MODULE_NO_CLIENT_LIFECYCLE_OR_DIRECT_QUERY',queryCalls(ts,parsed).length===0&&nodes(ts,parsed,n=>ts.isPropertyAccessExpression(n)&&['connect','release'].includes(n.name.text)).length===0);
 for(const kind of Object.keys(locals))shape('LOCAL_LITERAL_BYTE_IDENTICAL_'+kind,nodes(ts,parsed,n=>ts.isStringLiteralLike(n)&&n.getText(parsed)===locals[kind].literal).length>=1);
 return {file:'Backend/src/'+REFERENCE_FILE,text,sha256:hash(text),originalSha256:null,generated:true};
}
function privateReferenceDraft(base){
 const specs=[
  {fn:'lock_backup_severity',arg:'p_code text',signature:'text',table:'backup_severity_lookup',selectColumns:['code','active'],lockColumn:'code',returns:['code public.backup_severity_lookup.code%TYPE'],select:'cfg.code',where:'cfg.code=p_code'},
  {fn:'lock_violation_settings',arg:'p_code text',signature:'text',table:'violation_codes',selectColumns:['code','active','default_fine_amount','currency'],lockColumn:'code',returns:['code public.violation_codes.code%TYPE','fine_amount text','currency public.violation_codes.currency%TYPE'],select:'cfg.code,cfg.default_fine_amount::text,cfg.currency',where:'cfg.code=p_code'},
  {fn:'lock_dispatch_unit',arg:'p_id uuid',signature:'uuid',table:'dispatch_units',selectColumns:['id','unit_name','active'],lockColumn:'id',returns:['id public.dispatch_units.id%TYPE','unit_name public.dispatch_units.unit_name%TYPE'],select:'cfg.id,cfg.unit_name',where:'cfg.id=p_id'}
 ];
 const id=base.proposedDeploymentId;checkpoint('PINNED_DEPLOYMENT_BINDING_LABEL',typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id));
 const prior=base.roleSpecificSqlReviewData;checkpoint('PRIOR_ROLE_COLLECTIONS',prior&&['adminSetup','ownerSetup','lockerDefinition','ownerFinalize','prerequisites','conditionalPoliciesWhenTableRlsEnabled'].every(n=>Array.isArray(prior[n])));
 const helpers=[],grants=[],ownerSetup=prior.ownerSetup.slice(),lockerDefinition=prior.lockerDefinition.slice(),policies=prior.conditionalPoliciesWhenTableRlsEnabled.slice();
 for(const s of specs){
  const tables=Array.from(base.candidatePublicSchemaSql.matchAll(new RegExp('CREATE TABLE public\\.'+s.table+' \\(([\\s\\S]*?)\\n\\);','g')));checkpoint('ONE_REFERENCE_TABLE_'+s.table,tables.length===1);const columns=tables[0][1];
  for(const column of s.selectColumns)checkpoint('REFERENCE_COLUMN_'+s.table+'_'+column,new RegExp('(?:^|\\n)\\s*'+column+'\\s+').test(columns));
  checkpoint('BOOLEAN_ACTIVE_'+s.table,/(?:^|\n)\s*active boolean\b/.test(columns));
  if(s.signature==='text')checkpoint('TEXT_REFERENCE_CODE_'+s.table,/(?:^|\n)\s*code (?:text|character varying(?:\(\d+\))?)\b/.test(columns));
  if(s.signature==='uuid')checkpoint('UUID_UNIT_ID',/(?:^|\n)\s*id uuid\b/.test(columns));
  const body='\nBEGIN\n'+
   " IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'\n"+
   '    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(\n'+
   "      d.singleton IS TRUE AND d.deployment_id='"+id+"'::uuid\n"+
   "      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1\n"+
   '      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE\n'+
   '      AND d.photos_enabled IS FALSE\n'+
   '    ),false) FROM private_beta.deployment_context d),false) THEN\n'+
   "   RAISE EXCEPTION 'Reviewed reference lookup scope unavailable.' USING ERRCODE='42501';\n"+
   ' END IF;\n RETURN QUERY SELECT '+s.select+' FROM public.'+s.table+' cfg\n'+
   '   WHERE '+s.where+' AND cfg.active IS TRUE FOR SHARE OF cfg;\nEND\n';
  const qualified='private_beta.'+s.fn,signature=qualified+'('+s.signature+')',tag='$'+s.fn+'$',sql='CREATE FUNCTION '+qualified+'('+s.arg+')\nRETURNS TABLE('+s.returns.join(',')+')\nLANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\nSET search_path=pg_catalog,pg_temp\nAS '+tag+body+tag+';';
  const ownerGrant='GRANT SELECT('+s.selectColumns.join(',')+'),UPDATE('+s.lockColumn+') ON TABLE public.'+s.table+' TO police_beta_lookup_locker;',executeGrant='GRANT EXECUTE ON FUNCTION '+signature+' TO police_beta_runtime;',revoke='REVOKE ALL ON FUNCTION '+signature+' FROM PUBLIC;';
  checkpoint('NO_EXISTING_HELPER_NAME_'+s.fn,base.additionalLookupHelpers.every(h=>h.name!==signature)&&!prior.lockerDefinition.some(q=>q.includes('CREATE FUNCTION '+qualified+'(')));
  checkpoint('FIXED_READ_LOCK_BODY_'+s.fn,!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body)&&body.includes('d.synthetic_data_only IS TRUE AND d.enabled IS TRUE')&&body.includes('d.photos_enabled IS FALSE')&&body.includes('FOR SHARE OF cfg;')&&!/p_code IS NULL|char_length\(p_code\)/.test(body));
  ownerSetup.push(ownerGrant);lockerDefinition.push(sql,revoke,executeGrant);grants.push(ownerGrant,executeGrant);
  policies.push({table:'public.'+s.table,selectLocker:'CREATE POLICY beta_'+s.fn+'_read ON public.'+s.table+' FOR SELECT TO police_beta_lookup_locker USING(true);',lockLocker:'CREATE POLICY beta_'+s.fn+'_lock ON public.'+s.table+' FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true);',meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'});
  helpers.push({name:signature,owner:'police_beta_lookup_locker',security:'DEFINER',searchPath:['pg_catalog','pg_temp'],returns:s.returns,sql,bodySha256:hash(body),dynamicSql:false,lookupTable:'public.'+s.table,lockerSelectColumns:s.selectColumns,lockerUpdateColumns:[s.lockColumn],runtimeTableUpdate:false,lockClause:'FOR SHARE OF cfg',parameterBehavior:'No new trimming, uppercasing or length/null input rejection; exact equality retains lookup semantics. Deployment scope still checked on null input.',changesPublicSql:false,sqlExecuted:false,privilegesApplied:false});
 }
 checkpoint('SIX_COLUMN_AND_EXECUTE_PROPOSALS_ONLY',helpers.length===3&&grants.length===6&&grants.filter(g=>g.includes(' TO police_beta_runtime;')).every(g=>g.startsWith('GRANT EXECUTE ON FUNCTION ')));
 return {helpers,grants,roleSql:Object.assign({},prior,{adminSetup:prior.adminSetup.slice(),ownerSetup,lockerDefinition,ownerFinalize:prior.ownerFinalize.slice(),conditionalPoliciesWhenTableRlsEnabled:policies,prerequisites:prior.prerequisites.concat(['THREE NEW FIXED REFERENCE HELPERS: unexecuted proposals, not full application privileges. Review and separately approve a bounded actual SQL rehearsal before installation.','Runtime gets three helper EXECUTE proposals only. Minimal locking-column UPDATE belongs only to the non-login locker, which must not be granted to runtime.','Preserve table RLS enabled/forced flags. Conditional policy strings are review data, not automatic installation.','Output column types refer to the exact reviewed table columns with %TYPE; violation fine remains original numeric-to-text conversion. SQL syntax/types/ACL/locks have not been executed by this producer.'])})};
}
function vmSelected(ts,source,globals){
 const transpiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},reportDiagnostics:true});need(!(transpiled.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'REFERENCE_MOCK_TRANSPILE_FAILED');
 const context=vm.createContext(Object.assign({exports:{}},globals),{codeGeneration:{strings:false,wasm:false}});new vm.Script(transpiled.outputText,{filename:'selected-reference-declarations.mock.js'}).runInContext(context,{timeout:1000});return context;
}
function withoutImports(ts,text){const sf=parse(ts,'selected.ts',text);return sf.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(sf)).join('\n');}
function serviceDeclarations(ts,text,functionName){const sf=parse(ts,'selected-service.ts',text);return sf.statements.filter(n=>(ts.isClassDeclaration(n)&&n.name)||(ts.isFunctionDeclaration(n)&&n.name&&n.name.text===functionName)).map(n=>n.getText(sf)).join('\n')+'\nglobalThis.selectedService = '+functionName+';';}
async function mockTest(name,work){mockCase=name;await work();mockRuns++;console.log('PASS '+name);mockCase=null;}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mockNeed(ok){need(ok,'REFERENCE_MOCK_ASSERTION_FAILED');}
function sourceQueryKey(sql,locals){for(const kind of Object.keys(locals))if(sql===locals[kind].sql||sql===BETA_REFERENCE_SQL[kind])return 'REFERENCE_'+kind;return sql;}
const MOCK_IDS=Object.freeze({officer:'11111111-1111-4111-8111-111111111111',submission:'22222222-2222-4222-8222-222222222222',request:'33333333-3333-4333-8333-333333333333',stop:'44444444-4444-4444-8444-444444444444',person:'55555555-5555-4555-8555-555555555555'});
function qstep(match,rows,fail){return {match,rows:rows||[],fail:fail||null};}
function basicInputs(){return {backup:{submissionId:MOCK_IDS.submission,clientCreatedAt:'2026-01-01T00:00:00.000Z',severity:'SYNTHETIC_CODE',latitude:0,longitude:0,notes:'SYNTHETIC MOCK ONLY'},traffic:{submissionId:MOCK_IDS.submission,stopReason:'SYNTHETIC MOCK',locationText:'SYNTHETIC LOCATION',latitude:null,longitude:null,driverName:'SYNTHETIC PERSON',vehiclePlate:'SYNTHETIC PLATE',violationCode:'SYNTHETIC_CODE',issueType:'CITATION'}};}
function serviceScenarios(kind){
 const begin=()=>qstep('=BEGIN'),commit=()=>qstep('=COMMIT'),rollback=()=>qstep('=ROLLBACK');
 if(kind==='backup'){
  const advisory=()=>qstep('~pg_advisory_xact_lock'),prior=rows=>qstep('~FROM backup_request_submissions',rows),lookup=rows=>qstep('=REFERENCE_BACKUP_SEVERITY',rows),request=()=>qstep('~INSERT INTO backup_requests',[{id:MOCK_IDS.request}]),receipt=()=>qstep('~INSERT INTO backup_request_submissions');
  const head=()=>[begin(),advisory(),prior([])],newHead=()=>head().concat([lookup([{code:'SYNTHETIC_CODE'}])]);
  return [
   {name:'NEW_REQUEST_RECEIPT_ATOMIC_TRACE',steps:newHead().concat([request(),receipt(),commit()])},
   {name:'REPLAY_BEFORE_LOOKUP',steps:[begin(),advisory(),prior([{officer_id:MOCK_IDS.officer,same_payload:true,backup_request_id:MOCK_IDS.request}]),qstep('~FROM backup_requests',[{id:MOCK_IDS.request}]),commit()]},
   {name:'REPLAY_ACTOR_CONFLICT',steps:[begin(),advisory(),prior([{officer_id:'DIFFERENT_SYNTHETIC_ACTOR',same_payload:true}]),rollback()]},
   {name:'REPLAY_PAYLOAD_CONFLICT',steps:[begin(),advisory(),prior([{officer_id:MOCK_IDS.officer,same_payload:false}]),rollback()]},
   {name:'MISSING_RECORDED_REQUEST',steps:[begin(),advisory(),prior([{officer_id:MOCK_IDS.officer,same_payload:true,backup_request_id:MOCK_IDS.request}]),qstep('~FROM backup_requests',[]),rollback()]},
   {name:'UNKNOWN_OR_INACTIVE_SEVERITY',steps:head().concat([lookup([]),rollback()])},
   {name:'REQUEST_INSERT_FAILURE',steps:newHead().concat([qstep('~INSERT INTO backup_requests',[],'INERT_INSERT_FAILURE'),rollback()])},
   {name:'RECEIPT_INSERT_FAILURE',steps:newHead().concat([request(),qstep('~INSERT INTO backup_request_submissions',[],'INERT_RECEIPT_FAILURE'),rollback()])},
   {name:'COMMIT_FAILURE_ORIGINAL_ROLLBACK',steps:newHead().concat([request(),receipt(),qstep('=COMMIT',[],'INERT_COMMIT_FAILURE'),rollback()])},
   {name:'BEGIN_FAILURE_ORIGINAL_CLEANUP',steps:[qstep('=BEGIN',[],'INERT_BEGIN_FAILURE'),rollback()]},
   {name:'ROLLBACK_FAILURE_ORIGINAL_RELEASE',steps:head().concat([lookup([]),qstep('=ROLLBACK',[],'INERT_ROLLBACK_FAILURE')])}
  ];
 }
 const claim=rows=>qstep('~INSERT INTO traffic_stop_submissions',rows),lookup=rows=>qstep('=REFERENCE_VIOLATION',rows),good=()=>[{code:'SYNTHETIC_CODE',fine_amount:'200.25',currency:'GMD'}],stop=()=>qstep('~INSERT INTO traffic_stops',[{id:MOCK_IDS.stop}]),citation=()=>qstep('~INSERT INTO citations',[{id:'SYNTHETIC_CITATION'}]),receipt=()=>qstep('~UPDATE traffic_stop_submissions'),head=()=>[begin(),claim([{submission_id:MOCK_IDS.submission}])],goodHead=()=>head().concat([lookup(good())]),tail=()=>[stop(),citation(),receipt(),commit()];
 const cases=[
  {name:'NEW_CITATION_RECEIPT_ATOMIC_TRACE',steps:goodHead().concat(tail())},
  {name:'WARNING_ORIGINAL_ZERO_AMOUNT',input:{issueType:'WARNING'},steps:goodHead().concat(tail()),warning:true},
  {name:'REPLAY_BEFORE_CURRENT_SETTINGS',steps:[begin(),claim([]),qstep('~FROM traffic_stop_submissions',[{officer_id:MOCK_IDS.officer,same_payload:true,result_payload:{saved:'SYNTHETIC_SAVED_RESULT'}}]),commit()]},
  {name:'REPLAY_ACTOR_CONFLICT',steps:[begin(),claim([]),qstep('~FROM traffic_stop_submissions',[{officer_id:'DIFFERENT_SYNTHETIC_ACTOR',same_payload:true}]),rollback()]},
  {name:'REPLAY_PAYLOAD_CONFLICT',steps:[begin(),claim([]),qstep('~FROM traffic_stop_submissions',[{officer_id:MOCK_IDS.officer,same_payload:false}]),rollback()]},
  {name:'REPLAY_ROW_MISSING',steps:[begin(),claim([]),qstep('~FROM traffic_stop_submissions',[]),rollback()]},
  {name:'SAVED_RESULT_MISSING',steps:[begin(),claim([]),qstep('~FROM traffic_stop_submissions',[{officer_id:MOCK_IDS.officer,same_payload:true,result_payload:null}]),rollback()]},
  {name:'UNKNOWN_OR_INACTIVE_VIOLATION',steps:head().concat([lookup([]),rollback()])},
  {name:'PERSON_EXISTS',input:{driverPersonId:MOCK_IDS.person},steps:goodHead().concat([qstep('~FROM persons',[{id:MOCK_IDS.person}])],tail())},
  {name:'PERSON_MISSING',input:{driverPersonId:MOCK_IDS.person},steps:goodHead().concat([qstep('~FROM persons',[]),rollback()])},
  {name:'INVALID_COORDINATES_NO_CONNECTION',input:{latitude:0,longitude:null},steps:[],noConnection:true},
  {name:'BEGIN_FAILURE_ORIGINAL_CLEANUP',steps:[qstep('=BEGIN',[],'INERT_BEGIN_FAILURE'),rollback()]},
  {name:'STOP_INSERT_FAILURE',steps:goodHead().concat([qstep('~INSERT INTO traffic_stops',[],'INERT_STOP_FAILURE'),rollback()])},
  {name:'CITATION_INSERT_FAILURE',steps:goodHead().concat([stop(),qstep('~INSERT INTO citations',[],'INERT_CITATION_FAILURE'),rollback()])},
  {name:'RECEIPT_UPDATE_FAILURE',steps:goodHead().concat([stop(),citation(),qstep('~UPDATE traffic_stop_submissions',[],'INERT_RECEIPT_FAILURE'),rollback()])},
  {name:'COMMIT_FAILURE_ORIGINAL_ROLLBACK',steps:goodHead().concat([stop(),citation(),receipt(),qstep('=COMMIT',[],'INERT_COMMIT_FAILURE'),rollback()])},
  {name:'ROLLBACK_FAILURE_ORIGINAL_RELEASE',steps:head().concat([lookup([]),qstep('=ROLLBACK',[],'INERT_ROLLBACK_FAILURE')])}
 ];
 for(const bad of [{label:'MISSING_FINE',fine_amount:null,currency:'GMD'},{label:'NONNUMERIC_FINE',fine_amount:'not-a-number',currency:'GMD'},{label:'NEGATIVE_FINE',fine_amount:'-1.00',currency:'GMD'},{label:'EMPTY_CURRENCY',fine_amount:'0.00',currency:' '}])cases.push({name:bad.label,steps:head().concat([lookup([{code:'SYNTHETIC_CODE',fine_amount:bad.fine_amount,currency:bad.currency}]),rollback()])});
 return cases;
}
async function runServiceMock(ts,source,fn,shared,locals,scenario,mode,isDraft,options){
 options=options||{};let position=0,uuidCounter=0,scopeCalls=0,acquired=0,released=0;const events=[];
 const client={async query(sql,values){mockNeed(typeof sql==='string'&&position<scenario.steps.length);const step=scenario.steps[position++],queryKey=sourceQueryKey(sql,locals);events.push({kind:'query',sql,queryKey,values:values===undefined?null:JSON.parse(JSON.stringify(values))});mockNeed(step.match[0]==='='?queryKey===step.match.slice(1):sql.includes(step.match.slice(1)));if(step.fail)throw new Error(step.fail);const rows=JSON.parse(JSON.stringify(step.rows));return {rows,rowCount:rows.length};},release(){released++;events.push({kind:'release'});}};
 const globals={db:{async connect(){acquired++;events.push({kind:'connect'});return client;}},randomUUID:()=>String(++uuidCounter),assertSyntheticBackupScope:async()=>{throw new Error('SYNTHETIC_GATE_NOT_IN_THIS_MOCK_SUITE');},assertDeploymentScope:async c=>{mockNeed(c===client);scopeCalls++;events.push({kind:'scope'});if(scopeCalls===options.scopeFailAt)throw new Error('RAW_INERT_SCOPE_FAILURE');return {mode};}};
 const sharedSource=isDraft?withoutImports(ts,shared.text)+'\n':'';const context=vmSelected(ts,sharedSource+serviceDeclarations(ts,source,fn),globals);let value=null,error=null;
 const input=Object.assign({},fn==='createBackupRequest'?basicInputs().backup:basicInputs().traffic,scenario.input||{});
 try{value=await context.selectedService(MOCK_IDS.officer,input);}catch(e){error={name:e.name,message:e.message,status:e.status===undefined?null:e.status};}
 mockNeed(position===scenario.steps.length&&acquired===(scenario.noConnection?0:1)&&released===(scenario.noConnection?0:1));
 return {value,error,events,scopeCalls,acquired,released};
}
async function selectedChecks(ts,changes,controller,shared,locals,originals){
 for(const spec of SITE_SPECS.filter(s=>s.transaction)){
  const change=changes.find(c=>c.file==='Backend/src/'+spec.file),kind=spec.transaction==='createBackupRequest'?'backup':'traffic';
  for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])for(const scenario of serviceScenarios(kind))await mockTest(kind.toUpperCase()+'_'+mode+'_'+scenario.name,async()=>{
   const before=await runServiceMock(ts,originals.get(spec.file),spec.transaction,shared,locals,scenario,mode,false),after=await runServiceMock(ts,change.text,spec.transaction,shared,locals,scenario,mode,true);
   mockNeed(same(before.value,after.value)&&same(before.error,after.error));
   const trace=x=>x.events.filter(e=>e.kind!=='scope').map(e=>e.kind==='query'?{kind:e.kind,sql:mode==='LOCAL_TEST'?e.sql:e.queryKey,values:e.values}:e);mockNeed(same(trace(before),trace(after)));
   if(scenario.name.includes('REPLAY_')||scenario.name==='SAVED_RESULT_MISSING'||scenario.name==='MISSING_RECORDED_REQUEST')mockNeed(after.scopeCalls===1);
   if(scenario.noConnection||scenario.name==='BEGIN_FAILURE_ORIGINAL_CLEANUP')mockNeed(after.scopeCalls===0);
   if(scenario.warning){const citation=after.events.find(e=>e.kind==='query'&&e.sql.includes('INSERT INTO citations'));mockNeed(citation&&citation.values[4]==='0.00'&&citation.values[5]==='GMD');}
  });
  for(const failAt of [1,2])await mockTest(kind.toUpperCase()+'_DEPLOYMENT_SCOPE_FAILURE_'+failAt+'_ROLLBACK_RELEASE',async()=>{
   let steps;if(failAt===1)steps=[qstep('=BEGIN'),qstep('=ROLLBACK')];else if(kind==='backup')steps=[qstep('=BEGIN'),qstep('~pg_advisory_xact_lock'),qstep('~FROM backup_request_submissions',[]),qstep('=ROLLBACK')];else steps=[qstep('=BEGIN'),qstep('~INSERT INTO traffic_stop_submissions',[{submission_id:MOCK_IDS.submission}]),qstep('=ROLLBACK')];
   const after=await runServiceMock(ts,change.text,spec.transaction,shared,locals,{steps},'PRIVATE_SYNTHETIC_BETA',true,{scopeFailAt:failAt});mockNeed(after.error&&after.error.message===SCOPE_MESSAGE&&after.error.status===503&&after.scopeCalls===failAt);const queries=after.events.filter(e=>e.kind==='query');mockNeed(queries[queries.length-1].sql==='ROLLBACK');
  });
 }
 let selectedState;
 function fixture(mode,invalid){const events=[],client={query:async(sql,values)=>{events.push({kind:'query',sql,values});return {rows:[{id:'SYNTHETIC_UNIT',unit_name:'SYNTHETIC UNIT'}]};},connect(){throw new Error('UNEXPECTED_CLIENT_ACQUISITION');},release(){throw new Error('UNEXPECTED_CLIENT_RELEASE');}};
  const body=withoutImports(ts,shared.text)+'\nglobalThis.selected={scope:requireReferenceLookupScope,sql:reviewedReferenceLockSql};';const context=vmSelected(ts,body,{assertDeploymentScope:async c=>{mockNeed(c===client);events.push({kind:'scope'});if(invalid==='throws')throw new Error('RAW_INERT_SCOPE_FAILURE');return invalid==='null'?null:{mode};}});return {events,client,selected:context.selected,context};}
 for(const kind of Object.keys(BETA_REFERENCE_SQL))for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])await mockTest('FIXED_SELECTOR_'+kind+'_'+mode,async()=>{const f=fixture(mode);mockNeed(await f.selected.sql(f.client,kind)===(mode==='LOCAL_TEST'?locals[kind].sql:BETA_REFERENCE_SQL[kind])&&f.events.length===1&&f.events[0].kind==='scope');});
 for(const item of [{name:'UNKNOWN_MODE',mode:'UNKNOWN'},{name:'MISSING_MODE'},{name:'NULL_SCOPE',invalid:'null'},{name:'RAW_SCOPE_FAILURE',invalid:'throws'}])await mockTest('SELECTOR_REFUSES_'+item.name,async()=>{const f=fixture(item.mode,item.invalid);let caught;try{await f.selected.sql(f.client,'UNIT_ID');}catch(e){caught=e;}mockNeed(caught&&caught.message===SCOPE_MESSAGE&&caught.status===503&&f.events.length===1);});
 for(const kind of ['toString','__proto__','UNREVIEWED_KIND',null])await mockTest('SELECTOR_REFUSES_INVALID_KIND_'+String(kind),async()=>{const f=fixture('LOCAL_TEST');let caught;try{await f.selected.sql(f.client,kind);}catch(e){caught=e;}mockNeed(caught&&caught.message===SCOPE_MESSAGE&&f.events.length===0);});
 for(const change of changes)for(let i=0;i<change.sites.length;i++)for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])await mockTest('ACTUAL_SELECTED_CALL_'+change.file.replace(/[^A-Za-z0-9]/g,'_')+'_'+i+'_'+mode,async()=>{
  const f=fixture(mode),context=vmSelected(ts,withoutImports(ts,shared.text)+'\n'+change.siteFunctions[i]+'\nglobalThis.site=selected_site_'+i+';',{assertDeploymentScope:async c=>{mockNeed(c===f.client);f.events.push({kind:'scope'});return {mode};}}),input={unitId:MOCK_IDS.request,severity:'SYNTHETIC_CODE',violationCode:'SYNTHETIC_CODE'},old={assigned_unit_id:MOCK_IDS.stop};
  await context.site(f.client,f.client,input,old);mockNeed(f.events.length===2&&f.events[0].kind==='scope'&&f.events[1].kind==='query');const site=change.sites[i],expected=site.kind==='BACKUP_SEVERITY'||site.kind==='VIOLATION'?['SYNTHETIC_CODE']:[site.values==='[old.assigned_unit_id]'?MOCK_IDS.stop:MOCK_IDS.request];mockNeed(same(f.events[1].values,expected)&&f.events[1].sql===(mode==='LOCAL_TEST'?locals[site.kind].sql:BETA_REFERENCE_SQL[site.kind]));
 });
 for(const handler of controller.handlers){
  async function run(source,problem){const events=[],logs=[];const rows=[{synthetic:'LOOKUP_MOCK_ONLY'}];const context=vmSelected(ts,source+'\nglobalThis.handler='+handler.name+';',{console:{error(...args){logs.push(args);}},db:{async query(sql){events.push({kind:'query',sql});if(problem)throw problem;return {rows};}}});const response={status(code){events.push({kind:'status',code});return this;},json(body){events.push({kind:'json',body});return this;}};await context.handler({},response);return {events,logs};}
  await mockTest('LOOKUP_SUCCESS_UNCHANGED_'+handler.table,async()=>{const a=await run(handler.original),b=await run(handler.candidate);mockNeed(same(a,b)&&b.logs.length===0);});
  for(const hostile of [false,true])await mockTest('LOOKUP_FIXED_FAILURE_'+handler.table+'_'+(hostile?'THROWING_MESSAGE_GETTER':'RAW_MESSAGE'),async()=>{let problem=new Error('RAW_INERT_LOOKUP_MESSAGE');if(hostile){problem={};Object.defineProperty(problem,'message',{get(){throw new Error('RAW_MESSAGE_WAS_READ');}});}const result=await run(handler.candidate,problem);mockNeed(same(result.logs,[[handler.diagnostic]]));const status=result.events.filter(e=>e.kind==='status'),json=result.events.filter(e=>e.kind==='json');mockNeed(same(status,[{kind:'status',code:500}])&&same(json,[{kind:'json',body:{message:handler.message}}]));});
 }
 return {passed:mockRuns,meaning:'Selected extracted original/draft service functions with scripted DB and scope stubs; exact trace/outcome comparison, selected call expressions, and lookup handler declarations. No application import, SQL execution, HTTP, real auth, driver, control-table, trigger or concurrency proof.',syntheticDemoPathExecuted:false,realLifecycleBehavior:'NOT_TESTED_MOCK_CONNECT_RELEASE_ONLY'};
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');console.log('BETA REFERENCE LOCK PREVIEW: three fixed helpers, five SQL selectors, two service scope prefixes and two lookup privacy corrections; review only.');console.log('ReferenceLockPreviewRevision=2_FIXED_LOOKUP_PRIVACY_AST_WITH_REGRESSION_TESTS');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');stage='LOOKUP_PRIVACY_AST_SELF_TESTS';const privacyAstTests=lookupPrivacyAstSelfTests(ts);console.log('LookupPrivacyAstSelfTests='+privacyAstTests+' PASS');console.log('ConsoleErrorMethodNameIsNotCaughtErrorData=PASS');const prepared=reviewInputs();evidenceInput(prepared);const base=prepared.bundle,snapshots=snapshotsFor(prepared),modules=new Map(base.sourceModules.map(m=>[m.file,Object.assign({},m)])),originals=new Map(),locals={},changes=[];
 stage='REFERENCE_SOURCE_AND_CALL_SITE_DRAFTS';
 for(const spec of SITE_SPECS){sourceUnderReview=spec.file;const full='Backend/src/'+spec.file,existing=modules.get(full);checkpoint('REVIEWED_MODULE_PLACEMENT_'+spec.file,spec.fresh?!existing:!!existing);const text=existing?existing.text:snapshots.get(key(sourcePath(spec.file))).text;originals.set(spec.file,text);const change=sourceDraft(ts,spec,text,locals);changes.push(change);modules.set(full,{file:full,text:change.text,sha256:change.sha256,originalSha256:hash(snapshots.get(key(sourcePath(spec.file))).text)});}
 sourceUnderReview='controllers/lookupController.ts';checkpoint('LOOKUP_CONTROLLER_NOT_ALREADY_OVERLAID',!modules.has('Backend/src/controllers/lookupController.ts'));const controller=controllerDraft(ts,snapshots.get(key(sourcePath(sourceUnderReview))).text);modules.set(controller.file,{file:controller.file,text:controller.text,sha256:controller.sha256,originalSha256:controller.originalSha256});sourceUnderReview=null;
 stage='NEW_FIXED_SHARED_SELECTOR_MODULE';const shared=sharedModule(ts,locals,modules.get('Backend/src/services/deploymentScope.ts').text);modules.set(shared.file,shared);checkpoint('FORTY_FOUR_MODULE_CANDIDATE',modules.size===44);const replaced=new Set(SITE_SPECS.filter(s=>!s.fresh).map(s=>'Backend/src/'+s.file));checkpoint('OTHER_THIRTY_EIGHT_PRIOR_MODULES_BYTE_IDENTICAL',base.sourceModules.filter(m=>!replaced.has(m.file)).length===38&&base.sourceModules.filter(m=>!replaced.has(m.file)).every(m=>modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256));
 stage='THREE_PRIVATE_HELPERS_AND_SIX_UNEXECUTED_GRANT_PROPOSALS';const sql=privateReferenceDraft(base);
 console.log('OriginalLocalSqlLiteralsRetained=4_VARIANTS_FIVE_SITES');console.log('ExistingQueryArgumentsOtherThanFiveSqlExpressions=BYTE_IDENTICAL');console.log('AllBytesOutsideExplicitSourceEdits=RESTORATION_CHECK_PASSED');console.log('PriorUnchangedDraftModules=38');console.log('PriorDraftModulesWithReferenceSelectorEdits=2');console.log('ExistingSourceModulesNewlyOverlaid=3');console.log('NewSharedSourceModules=1');console.log('DraftOverlayModuleCount=44');console.log('ServiceScopeChecks=AFTER_BEGIN_BEFORE_REPLAY_AND_CLAIM_WORK');console.log('BackupReplayStillBeforeCurrentSeverityLookup=true');console.log('TrafficReplayStillBeforeCurrentViolationLookup=true');console.log('TrafficClaimStillBeforeViolationLookup=true');console.log('OriginalCatchRollbackFinallyReleaseSource=UNCHANGED');console.log('OriginalPublicSqlAndSixPrivateDefinitions=REUSED_UNCHANGED');console.log('NewPrivateReferenceHelpersDrafted=3');console.log('NewGrantStatementsDrafted=6_NOT_EXECUTED');console.log('NewRuntimeTableUpdateGrantStatements=0');console.log('TwoLookupRawLogsAndErrorMessageFallbacks=REPLACED_BY_FIXED_LITERALS');
 stage='SELECTED_DECLARATION_AND_TRACE_MOCKS';const results=await selectedChecks(ts,changes,controller,shared,locals,originals);console.log('ReferenceSelectedMockCasesPassed='+results.passed);console.log('MockMeaning=SELECTED_DECLARATIONS_SCRIPTED_DATABASE_AND_SCOPE_NOT_SQL_OR_REAL_AUTH');
 stage='BASELINE_NO_EMIT_COMPILE';let errors=typeCheck(ts,snapshots,new Map());diagnostics(errors,'Baseline');need(errors.length===0,'BASELINE_TYPESCRIPT_ERRORS');stage='FORTY_FOUR_MODULE_NO_EMIT_COMPILE';const overlays=new Map(Array.from(modules.values()).map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));errors=typeCheck(ts,snapshots,overlays);diagnostics(errors,'DraftOverlay');need(errors.length===0,'DRAFT_TYPESCRIPT_ERRORS');console.log('InMemoryDraftModulesTypeChecked=44');console.log('CompilerOutputWritten=false');
 stage='FINAL_INPUT_RECHECK';recheck(prepared);const relative=path.win32.relative(ROOT,prepared.reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');plain(prepared.reviewRoot);
 const bundle=Object.assign({},base,{kind:'BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,priorIncidentRoleReviewFolder:FOLDER,priorIncidentRoleReviewSha256:META_SHA,permissionEvidenceReviewFolder:EVIDENCE_FOLDER,permissionEvidenceReviewSha256:EVIDENCE_SHA,sourceModules:Array.from(modules.values()),referenceLookupSourceEdits:changes.map(c=>({file:c.file,originalCandidateSha256:c.originalSha256,sha256:c.sha256,edits:c.edits,sites:c.sites,existingQueryCalls:c.existingQueryCalls})),lookupControllerPrivacyEdits:{file:controller.file,sha256:controller.sha256,originalSha256:controller.originalSha256,edits:controller.edits,handlers:controller.handlers.map(h=>({name:h.name,diagnostic:h.diagnostic,message:h.message}))},referenceLookupHelpers:sql.helpers,additionalLookupHelpers:base.additionalLookupHelpers.concat(sql.helpers),referenceLookupProposedGrantStatements:sql.grants,roleSpecificSqlReviewData:sql.roleSql,candidatePublicSchemaSql:base.candidatePublicSchemaSql,candidatePublicSchemaSqlSha256:base.candidatePublicSchemaSqlSha256,inheritedSqlAndGrantReview:{status:'CHANGED_PRIVATE_HELPER_AND_ROLE_SQL_EMBEDDED_NOT_APPLIED',priorIncidentRoleReviewSha256:META_SHA,newPublicFunctionChanges:0,newPrivateFunctions:3,newGrants:6,totalPrivateFunctions:9},referenceSelectedMockResults:results,testing:{previewHelperRevision:2,lookupPrivacyAstSelfTests:privacyAstTests,fixedCatchShape:'TWO_FIXED_OPERATIONS_NO_RAW_DATA',baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:44,selectedMockCases:results.passed,selectedChecks:'EXTRACTED_DECLARATIONS_WITH_SCRIPTED_DATABASE_AND_SCOPE_STUBS_ONLY',previousMocksHttpAndSqlRehearsal:'REFERENCED_NOT_REEXECUTED_ON_44_MODULE_CANDIDATE',sqlSyntaxTypesActualLocksRlsPrivilegesAndRuntime:'NOT_EXECUTED',realModeActorDatabaseAndGrantBehavior:'NOT_TESTED',syntheticDemoPath:'NOT_EXECUTED_BY_NEW_MOCK_SUITE',fullLoggingResponseAudit:'NOT_PERFORMED',securityProof:false},additionalScopeWarnings:(base.additionalScopeWarnings||[]).concat(['Current 44-module checkpoint supersedes 40-module candidate for DRAFT REVIEW ONLY; no installation or permissions changed.','Service deployment checks are newly inserted immediately after BEGIN, including replay paths. Replay remains before mutable current lookup settings. Traffic submission claim remains before violation lookup and is rolled back on later refusal.','Existing rollback/release code is preserved, including behavior when rollback itself fails. Mock comparison is not proof of safe pool recovery or network/process lifecycle.','Three fixed SQL helper proposals retain exact active reference equality, same transaction row locks, original violation fine-as-text, native currency/code/unit output types, and dispatch unit_name compatibility mirror.','Existing six private function definitions and all public SQL are unchanged. Column %TYPE references, actual function compilation, privileges, RLS behavior, denial cases and locks still require separately approved bounded actual SQL rehearsal.','Six new GRANT proposal statements are not the application grant plan. Three grants belong only to non-login locker; runtime receives EXECUTE proposals only. No locker membership or control-table write is proposed.','Two lookup controller catches use fixed diagnostics and generic messages in BOTH modes; success queries/responses are unchanged. This is not a full logging or response audit.','The preceding permission evidence is a pinned historical 40-module worksheet, not refreshed evidence or an approved grant matrix for 44 modules.','No automatic schema/RLS/grant installation. Full least privilege, real login, business trigger/auth/replay/concurrency/lifecycle/photo and mobile release tests remain pending.']),createdAt:new Date().toISOString()});
 const name='beta-reference-lock-lookup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(prepared.reviewRoot,name),encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');need(encoded.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'reference-lock-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'reference-lock-integration.review.json',bytes:encoded.length,sha256:hash(encoded),priorIncidentRoleReviewSha256:META_SHA,permissionEvidenceReviewSha256:EVIDENCE_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:38,modifiedPriorModuleCount:2,newlyOverlaidExistingModules:3,newSourceModules:1,totalDraftModules:44,previewHelperRevision:2,lookupPrivacyAstSelfTests:privacyAstTests,noEmitTypeChecksPassed:true,selectedMockCases:results.passed,referenceQuerySitesChanged:5,newServiceScopePrefixes:2,lookupLogCallsSanitized:2,lookupErrorMessageFallbacksSanitized:2,additionalPublicSqlChanges:0,newPrivateFunctions:3,totalPrivateFunctions:9,newGrantStatementsDrafted:6,runtimeLookupUpdateGranted:false,candidatePublicSchemaSqlSha256:base.candidatePublicSchemaSqlSha256,sqlExecuted:false,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('ReferenceLockIntegrationMetadataSHA256='+report.sha256);console.log('BETA_REFERENCE_LOCK_INTEGRATION_PREVIEW_PREPARED');console.log('SelectedExtractedServiceSelectorAndLookupDeclarationsExecutedWithMocks=true');console.log('ApplicationModulesOrPriorHelperProgramsImported=false');console.log('ApplicationDatabaseQueriesAndSqlHelpersExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsOrRlsPoliciesApplied=false');console.log('RealRuntimeLoginBusinessTriggersConcurrencyLifecycleAndPhotos=NOT_TESTED');console.log('CompleteApplicationGrantPlan=NOT_CREATED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;console.error('BETA_REFERENCE_LOCK_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REFERENCE_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts, overwrite checkpoints or rerun unchanged after STOPPED.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');});
