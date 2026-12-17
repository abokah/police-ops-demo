// BETA ACCIDENT-CONDITION LOOKUPS — LOCAL REVIEW/NO-EMIT ONLY.
// Save as Backend/src/tests/betaAccidentLookupIntegrationPreview.js.
// node --check first; then --prepare-review-only from the project root.
// Reads ONLY the pinned roster/base/access review data and 108 source files.
// Loads the locally installed TypeScript 5.9.3 compiler; NEVER imports/runs the
// backend, pg, dotenv, request values or SQL. No password, network or .env/CA reads.
// Type-checks baseline and FIVE overlaid modules entirely in memory. All compiler
// writes are refused; case-preserving virtual paths retain strict casing checks.
// Writes ONLY TWO NEW JSON review files OUTSIDE the repository; no apply mode.
//
// Extends (does not overwrite) the compiled roster review. Exactly five edits to
// accidentSceneRoutes.ts: imports, fixed selector, safe scope-error response,
// same-client transaction scope check, and beta/local query argument selection.
// Original local SELECT ... FOR SHARE literal stays unchanged in LOCAL_TEST.
// All other actor/access/version/status/replay/location/history/receipt logic is
// unchanged. The new check runs in the existing begin(c,writing) function AFTER
// existing local timeouts, BEFORE mutable parent/role/replay queries.
//
// Three fixed helpers each lock ONE qualified table by code; no identifier/table
// argument, dynamic SQL, DML, active-flag filter, or new public-function edit.
// Existing inactive-code acceptance rules remain in the original caller.
// Only the NON-LOGIN locker is proposed UPDATE(code), never the runtime.
// Grant/policy SQL is REVIEW DATA ONLY; source/RLS/grants are NOT changed.
// Prior roster public SQL and helper definitions remain unchanged review inputs.
// Photos, all other lookup/scope/network/startup changes, real runtime login and
// actual write/concurrency tests remain pending. This is NOT a beta release.
// JSON embeds code/SQL; do not paste it. Windows review-folder ACL is not audited.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const ROSTER_FOLDER='beta-roster-lookup-2026-12-04T21-26-47-657Z-4da4aa64-059d-45e1-91bc-07cf53aca5be';
const ROSTER_SHA='c89ddab251e9eeaeef170072c2549ca5e254859de760f4446871477662dfacb4';
const BASE_FOLDER='beta-guard-candidate-2026-12-03T22-54-08-555Z-712841f1-7808-4f3e-856e-83e39ea86f61';
const BASE_SHA='fe4b40715f0374257cc5a984bc05bb25183bf3cac7e16f1348635dc3bb88e6c2';
const ACCESS_FOLDER='beta-backend-access-2026-12-04T20-24-27-952Z-1b8814dd-6348-47a2-9d6e-357044bf1ebb';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const ROUTE_FORMAT_SHA='f4999960730d0c5e9577cb27c88714e65b8179c2952fd4dc55e11fa62eba2dc5';
const OLD_QUERY='`SELECT active FROM ${selection.table} WHERE code=$1 FOR SHARE`';
const OMIT=new Set(['test','tests','__tests__','__mocks__','node_modules','dist','coverage','.git']);
const TABLES=Object.freeze([
  {table:'accident_weather_lookup',fn:'lock_accident_weather'},
  {table:'accident_road_condition_lookup',fn:'lock_accident_road_condition'},
  {table:'accident_lighting_lookup',fn:'lock_accident_lighting'}]);
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
  'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED',
  'ROUTE_REVIEW_REQUIRED','PATCH_PRESERVATION_FAILED','SQL_REVIEW_REQUIRED',
  'COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
  'TYPESCRIPT_593_REQUIRED','BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','OUTPUT_PATH_REVIEW_REQUIRED']);
let stage='INPUT',folderCreated=false;
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
function need(ok,issue){if(!ok){const e=new Error('ACCIDENT_LOOKUP_PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function plain(filename){let p=path.resolve(filename);for(;;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const parent=path.dirname(p);if(parent===p)break;p=parent;}}
function read(filename,max){
  plain(filename);let fd;
  try{
    const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
    const bytes=Buffer.alloc(max+1);let used=0;
    while(used<bytes.length){const n=fs.readSync(fd,bytes,used,bytes.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
    return Buffer.from(bytes.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function sourcePath(relative){
  need(typeof relative==='string'&&/^[A-Za-z0-9_./-]+$/.test(relative)&&!relative.split('/').includes('..')&&!path.isAbsolute(relative),'INPUT_PATH_REVIEW_REQUIRED');
  return path.join(SRC,...relative.split('/'));
}
function discover(){
  const out=[];
  function visit(folder){plain(folder);for(const e of fs.readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
    need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.join(folder,e.name);
    if(e.isDirectory()){if(!OMIT.has(e.name.toLowerCase()))visit(p);continue;}
    if(!e.isFile()||/\.d\.[cm]?ts$|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(e.name))continue;
    if(/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');
    if(/\.tsx?$/i.test(e.name))out.push(p);need(out.length<=1000,'INPUT_LIMIT_EXCEEDED');
  }}visit(SRC);return out;
}
function patched(source,edits){
  const sorted=[...edits].sort((a,b)=>a.start-b.start);let out='',cursor=0;
  for(const e of sorted){need(Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=cursor&&e.end>=e.start
    &&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');
    out+=source.slice(cursor,e.start);e.candidateStart=out.length;out+=e.after;e.candidateEnd=out.length;cursor=e.end;
  }out+=source.slice(cursor);
  let restored=out;for(const e of [...sorted].reverse()){
    need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');
    restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);
  }need(restored===source,'PATCH_PRESERVATION_FAILED');return out;
}
function routeDraft(ts,source){
  need(hash(source.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim())===ROUTE_FORMAT_SHA,'ROUTE_REVIEW_REQUIRED');
  const sf=ts.createSourceFile('accidentSceneRoutes.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  need(!sf.parseDiagnostics.length,'ROUTE_REVIEW_REQUIRED');const edits=[];
  const imports=sf.statements.filter(ts.isImportDeclaration);need(imports.length>0,'ROUTE_REVIEW_REQUIRED');
  edits.push({kind:'SHARED_SCOPE_IMPORT',start:imports.at(-1).end,end:imports.at(-1).end,before:'',
    after:"\nimport { assertDeploymentScope, deploymentMode, DeploymentScopeFailure } from '../services/deploymentScope';"});
  const router=source.indexOf('const router = Router();');need(router>=0&&source.indexOf('const router = Router();',router+1)<0,'ROUTE_REVIEW_REQUIRED');
  const selector=`function reviewedAccidentConditionSql(table: string): string {
  switch (table) {
${TABLES.map(t=>"    case 'public."+t.table+"': return 'SELECT active FROM private_beta."+t.fn+"($1::text)';").join('\n')}
    default: throw new SceneError(503, 'Reviewed accident lookup unavailable.');
  }
}
`;
  edits.push({kind:'FIXED_THREE_QUERY_SELECTOR',start:router,end:router,before:'',after:selector+'\n'});
  const begin=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='begin');
  const failure=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='failure');
  need(begin?.body&&failure?.body&&begin.body.statements.length===4,'ROUTE_REVIEW_REQUIRED');
  const last=begin.body.statements.at(-1);
  need(last.getText(sf).includes("SET LOCAL idle_in_transaction_session_timeout = '20s'"),'ROUTE_REVIEW_REQUIRED');
  edits.push({kind:'SAME_TRANSACTION_SCOPE_AFTER_EXISTING_TIMEOUTS',start:last.end,end:last.end,before:'',after:'\n  await assertDeploymentScope(c);'});
  const at=failure.body.getStart(sf)+1;
  edits.push({kind:'SAFE_SCOPE_FAILURE_WITH_UNCERTAIN_SAVE_GUIDANCE',start:at,end:at,before:'',after:`
  if (error instanceof DeploymentScopeFailure) {
    res.status(503).json({ message: writing
      ? 'Reviewed deployment is unavailable. Save not confirmed; retain the same submission reference and unchanged body.'
      : 'Reviewed deployment is unavailable.' });
    return;
  }`});
  const conditions=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='validateConditions');
  need(conditions?.body,'ROUTE_REVIEW_REQUIRED');const matches=[];
  function visit(n){
    if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.getText(sf)==='c.query'
      &&n.arguments.length===2&&n.arguments[0].getText(sf)===OLD_QUERY){matches.push(n.arguments[0]);}
    ts.forEachChild(n,visit);
  }visit(conditions.body);need(matches.length===1,'ROUTE_REVIEW_REQUIRED');
  const q=matches[0];edits.push({kind:'BETA_FIXED_HELPER_ORIGINAL_LOCAL_SQL',start:q.getStart(sf),end:q.end,before:q.getText(sf),
    after:"deploymentMode() === 'PRIVATE_SYNTHETIC_BETA'\n      ? reviewedAccidentConditionSql(selection.table)\n      : "+q.getText(sf)});
  const text=patched(source,edits);
  need(edits.length===5&&text.includes(': '+OLD_QUERY)&&text.includes('await assertDeploymentScope(c);')
    &&text.includes("if (!q.rows.length || ((!old || old[selection.field] !== selection.value) && !q.rows[0].active))"),'PATCH_PRESERVATION_FAILED');
  const check=ts.createSourceFile('accidentSceneRoutes.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  need(!check.parseDiagnostics.length,'ROUTE_REVIEW_REQUIRED');return {text,edits};
}
function helperDefinitions(id){
  need(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id),'SQL_REVIEW_REQUIRED');
  return TABLES.map(t=>{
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
   RAISE EXCEPTION 'Reviewed accident lookup scope unavailable.' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT cfg.active FROM public.${t.table} cfg
   WHERE cfg.code=p_code FOR SHARE OF cfg;
END
`;
    need(!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body)
      &&body.includes('WHERE cfg.code=p_code FOR SHARE OF cfg;')&&!/WHERE cfg\.active|AND cfg\.active/.test(body),'SQL_REVIEW_REQUIRED');
    const sql=`CREATE FUNCTION private_beta.${t.fn}(p_code text)
RETURNS TABLE(active boolean)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT
SET search_path=pg_catalog,pg_temp
AS $accident_lookup$${body}$accident_lookup$;`;
    return {...t,name:'private_beta.'+t.fn+'(text)',owner:'police_beta_lookup_locker',sql,bodySha256:hash(body),
      security:'DEFINER',searchPath:['pg_catalog','pg_temp'],returns:['active'],
      filters:'only exact code and protected deployment; inactive flag returned unchanged',
      lockClause:'FOR SHARE OF cfg',dynamicSql:false};
  });
}
function typeCheck(ts,snapshots,overlays){
  const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
  const virtualScope=sourcePath('services/deploymentScope.ts').replace(/\\/g,'/');
  for(const id of overlays.keys())if(!names.has(id)){need(id===key(virtualScope),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,virtualScope);}
  const canonical=file=>names.get(key(file))||file;
  const checkedRead=file=>{
    const base=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(base)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(base),'SENSITIVE_READ_REFUSED');
    if(overlays.has(key(file)))return overlays.get(key(file));if(snapshots.has(key(file)))return snapshots.get(key(file)).text;
    return ts.sys.readFile(file);
  };
  const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);
  need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');
  const parsed=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);
  need(!parsed.errors.length&&parsed.fileNames.length>0&&(!parsed.projectReferences||!parsed.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');
  const options={...parsed.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};
  const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host);
  const baseRealpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
  host.readFile=file=>checkedRead(canonical(file));host.fileExists=file=>overlays.has(key(file))||snapshots.has(key(file))||baseExists(file);
  host.realpath=file=>names.has(key(file))?canonical(file):(baseRealpath?baseRealpath(file):file);
  host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
  host.getSourceFile=(file,target,onError,fresh)=>{
    const id=key(file);if(overlays.has(id)||snapshots.has(id)){
      if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(file),checkedRead(canonical(file)),target,true);
      cache.set(id,source);return source;
    }
    const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
    return baseSource(file,target,onError,fresh);
  };
  const roots=parsed.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));
  console.log('CompilerCasePreservingRegisteredSources='+names.size);console.log('CompilerCasingChecks=ENABLED');
  return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).filter(d=>d.category===ts.DiagnosticCategory.Error);
}
function diagnostics(ts,list,label){
  console.log(label+'ErrorCount='+list.length);
  for(const d of list.slice(0,30)){
    let where='configuration';if(d.file){const p=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0);
      const rel=path.relative(BACKEND,d.file.fileName);where=(rel.startsWith('..')?'dependency/'+path.basename(d.file.fileName):rel).replace(/[^A-Za-z0-9_./\\-]/g,'_')+':'+(p.line+1)+':'+(p.character+1);}
    console.log(label+'Diagnostic=TS'+d.code+' '+where);
  }if(list.length>30)console.log(label+'DiagnosticsShown=30 of '+list.length);
}
function main(){
  need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
  console.log('BETA ACCIDENT LOOKUPS: local draft and in-memory compilation only.');
  console.log('PreviewHelperRevision=1_CANONICAL_PATHS');
  stage='PINNED_REVIEW_INPUTS';const appData=process.env.LOCALAPPDATA;
  need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
  const root=path.join(appData,'PoliceAppBetaSchemaReviews');
  const rosterFile=path.join(root,ROSTER_FOLDER,'roster-lookup-integration.review.json');
  const rosterBytes=read(rosterFile,5*1024*1024);need(hash(rosterBytes)===ROSTER_SHA,'CHECKPOINT_MISMATCH');const roster=json(rosterBytes);
  const baseFile=path.join(root,BASE_FOLDER,'beta-schema-candidate.review.json');
  const baseBytes=read(baseFile,2*1024*1024);need(hash(baseBytes)===BASE_SHA,'CHECKPOINT_MISMATCH');const base=json(baseBytes);
  const accessFile=path.join(root,ACCESS_FOLDER,'backend-access-observations.review.json');
  const accessBytes=read(accessFile,20*1024*1024);need(hash(accessBytes)===ACCESS_SHA,'CHECKPOINT_MISMATCH');const access=json(accessBytes);
  const originalFile=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
  need(hash(read(originalFile,1024*1024))===SOURCE_SHA&&base.sourceSha256===SOURCE_SHA&&base.installReady===false
    &&roster.kind==='BETA_ROSTER_LOOKUP_INTEGRATION_REVIEW_ONLY'&&roster.installReady===false
    &&roster.baseCandidateSha256===BASE_SHA&&roster.accessObservationSha256===ACCESS_SHA&&roster.sourceSnapshotSha256===SOURCE_SHA
    &&roster.proposedDeploymentId===base.proposedDeploymentId&&hash(roster.candidatePublicSchemaSql)===roster.candidatePublicSchemaSqlSha256
    &&access.kind==='BETA_BACKEND_ACCESS_STATIC_REVIEW_ONLY'&&access.analyzerRevision===3
    &&Array.isArray(access.sourceFileManifest)&&access.sourceFileManifest.length===108,'CHECKPOINT_MISMATCH');
  stage='ALL_CURRENT_SOURCE_HASHES';const actualFiles=discover(),snapshots=new Map(),seen=new Set();let total=0;
  need(actualFiles.length===108,'SOURCE_CHECKPOINT_CHANGED');
  for(const s of access.sourceFileManifest){const filename=sourcePath(s.file);
    need(!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(s.sha256),'CHECKPOINT_MISMATCH');seen.add(key(filename));
    const bytes=read(filename,2*1024*1024);total+=bytes.length;need(total<=20*1024*1024&&bytes.length===s.bytes&&hash(bytes)===s.sha256,'SOURCE_CHECKPOINT_CHANGED');
    const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,sha256:s.sha256});
  }
  need(actualFiles.every(f=>seen.has(key(f)))&&!fs.existsSync(sourcePath('services/deploymentScope.ts')),'SOURCE_CHECKPOINT_CHANGED');
  const allowed=new Set(['Backend/src/config/db.ts','Backend/src/services/deploymentScope.ts','Backend/src/services/syntheticBackupGate.ts','Backend/src/controllers/rosterWriteController.ts']);
  const modules=new Map();need(Array.isArray(roster.sourceModules)&&roster.sourceModules.length===4,'CHECKPOINT_MISMATCH');
  for(const m of roster.sourceModules){need(allowed.has(m.file)&&!modules.has(m.file)&&typeof m.text==='string'&&hash(m.text)===m.sha256,'CHECKPOINT_MISMATCH');modules.set(m.file,m.text);}
  const compilerPath=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');need(fs.existsSync(compilerPath),'TYPESCRIPT_593_REQUIRED');
  const ts=require(compilerPath);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
  stage='FIVE_EXACT_ROUTE_EDITS';const routePath=sourcePath('routes/accidentSceneRoutes.ts');need(snapshots.has(key(routePath)),'SOURCE_CHECKPOINT_CHANGED');
  const route=routeDraft(ts,snapshots.get(key(routePath)).text);modules.set('Backend/src/routes/accidentSceneRoutes.ts',route.text);
  const helpers=helperDefinitions(roster.proposedDeploymentId);
  console.log('PinnedRosterBaseAndAccessReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');
  console.log('PreviouslyCompiledRosterModulesReused=4');console.log('AccidentRouteEdits='+route.edits.length);
  console.log('AccidentRouteAllBytesOutsideFiveEditsPreserved=PASS');console.log('OriginalLocalLookupLiteralPreserved=PASS');
  console.log('SameTransactionScopeAfterExistingTimeouts=PASS');console.log('OriginalActorAccessVersionReplayReceiptLogicOutsideEdits=UNCHANGED');
  console.log('NewFixedAccidentConditionHelpers='+helpers.length);console.log('InactiveFlagsReturnedWithoutFiltering=PASS');
  console.log('AdditionalPublicSqlFunctionEdits=0');
  stage='BASELINE_NO_EMIT_COMPILE';let errors=typeCheck(ts,snapshots,new Map());diagnostics(ts,errors,'Baseline');need(!errors.length,'BASELINE_TYPESCRIPT_ERRORS');
  stage='DRAFT_OVERLAY_NO_EMIT_COMPILE';const overlay=new Map([...modules].map(([file,text])=>[key(path.join(ROOT,...file.split('/'))),text]));
  errors=typeCheck(ts,snapshots,overlay);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
  console.log('InMemoryDraftModulesTypeChecked='+modules.size);console.log('CompilerOutputWritten=false');
  stage='FINAL_INPUT_STABILITY';need(JSON.stringify(discover().map(key).sort())===JSON.stringify(actualFiles.map(key).sort()),'SOURCE_CHECKPOINT_CHANGED');
  for(const s of snapshots.values())need(hash(read(s.filename,2*1024*1024))===s.sha256,'SOURCE_CHECKPOINT_CHANGED');
  need(hash(read(rosterFile,5*1024*1024))===ROSTER_SHA&&hash(read(baseFile,2*1024*1024))===BASE_SHA
    &&hash(read(accessFile,20*1024*1024))===ACCESS_SHA&&hash(read(originalFile,1024*1024))===SOURCE_SHA,'CHECKPOINT_MISMATCH');
  const ownerSetup=[
    'GRANT USAGE ON SCHEMA private_beta TO police_beta_lookup_locker;',
    ...TABLES.map(t=>'GRANT SELECT(code,active),UPDATE(code) ON TABLE public.'+t.table+' TO police_beta_lookup_locker;'),
    ...TABLES.map(t=>'GRANT SELECT(code,label,sort_order,active) ON TABLE public.'+t.table+' TO police_beta_runtime;'),
    'GRANT CREATE ON SCHEMA private_beta TO police_beta_lookup_locker;'];
  const lockerDefinition=['ALTER DEFAULT PRIVILEGES FOR ROLE police_beta_lookup_locker REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;'];
  for(const h of helpers)lockerDefinition.push(h.sql,'REVOKE ALL ON FUNCTION '+h.name+' FROM PUBLIC;','GRANT EXECUTE ON FUNCTION '+h.name+' TO police_beta_runtime;');
  const bundle={kind:'BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
    rosterReviewFolder:ROSTER_FOLDER,rosterReviewSha256:ROSTER_SHA,baseCandidateSha256:BASE_SHA,
    accessObservationSha256:ACCESS_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFileManifest:access.sourceFileManifest,
    proposedDeploymentId:roster.proposedDeploymentId,sourceModules:[...modules].map(([file,text])=>({file,text,sha256:hash(text)})),
    accidentRouteEdits:route.edits,accidentRouteOriginalSha256:snapshots.get(key(routePath)).sha256,
    candidatePublicSchemaSql:roster.candidatePublicSchemaSql,candidatePublicSchemaSqlSha256:roster.candidatePublicSchemaSqlSha256,
    publicSqlChangedRelativeToRosterReview:false,draftPrivateDeploymentGateSql:roster.draftPrivateDeploymentGateSql,
    priorRosterHelper:roster.helper,priorRosterRoleSpecificSqlReviewData:roster.roleSpecificSqlReviewData,
    accidentHelpers:helpers,roleSpecificSqlReviewData:{
      adminSetup:['GRANT USAGE ON SCHEMA public TO police_beta_lookup_locker;'],
      ownerSetup,lockerDefinition,ownerFinalize:['REVOKE CREATE ON SCHEMA private_beta FROM police_beta_lookup_locker;'],
      prerequisites:['same owner/runtime/locker roles and RLS-protected control row as the verified roster rehearsal',
        'existing locker control SELECT policy retained; no private control modification permissions',
        'inspect and preserve existing RLS enabled/forced flags; only reviewed conditional policies are allowed'],
      conditionalPoliciesWhenTableRlsEnabled:TABLES.map(t=>({table:'public.'+t.table,
        selectLocker:'CREATE POLICY beta_accident_locker_read ON public.'+t.table+' FOR SELECT TO police_beta_lookup_locker USING(true);',
        lockLocker:'CREATE POLICY beta_accident_locker_lock ON public.'+t.table+' FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true);',
        selectRuntime:'CREATE POLICY beta_accident_runtime_read ON public.'+t.table+' FOR SELECT TO police_beta_runtime USING(true);'}))},
    invariants:{actorAccessVersionReplayAndReceiptOutsideEdits:'UNCHANGED_BYTES',localLookupLiteral:'UNCHANGED',
      activeFlagSemantics:'original caller decides new/changed vs unchanged historical code',
      parameterValues:'same selection.value on same c client; no table/column identifier supplied by a caller',
      runtimeLookupUpdateGranted:false,lockerIsTableOwner:false,lockerGrantedToRuntime:false,
      oldScopeImplementationBodies:'REUSED_UNCHANGED',photosEnabled:false},
    testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',modules:5,
      accidentHelperSqlAndGrants:'NOT_EXECUTED',NodeRuntimeAndAuthentication:'NOT_EXECUTED',
      accidentSaveAndAuditTriggers:'NOT_EXECUTED',actualRuntimeLogin:'NOT_TESTED',rowLockContentionAndLifetime:'NOT_TESTED'},
    remaining:['a separate approved rollback-only actual-schema role/helper test with synthetic lookup rows',
      'test unknown/inactive/null keys, context/ACL failures and no runtime lookup writes',
      'do not claim Node old-code acceptance policy or transaction lifetime proven from SQL helper-only tests',
      'other lookup consumers and remaining deployment-scope gates still pending',
      'Render listener/verified proxy mode/startup readiness, actual login and application privilege plan',
      'no photo access, permanent installation, source application or release approval is implied'],
    createdAt:new Date().toISOString()};
  const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');need(encoded.length<=5*1024*1024,'INPUT_LIMIT_EXCEEDED');
  stage='NEW_LOCAL_REVIEW_FILES';plain(root);const relative=path.win32.relative(ROOT,root);
  need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
  const name='beta-accident-lookup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(root,name);
  fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'accident-lookup-integration.review.json'),encoded,{flag:'wx',mode:0o600});
  const summary={kind:'BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
    file:'accident-lookup-integration.review.json',bytes:encoded.length,sha256:hash(encoded),rosterReviewSha256:ROSTER_SHA,
    sourceFilesChecked:108,sourceModulesTypeChecked:5,accidentRouteEdits:5,newHelpers:3,
    additionalPublicSqlEdits:0,runtimeLookupUpdateGranted:false,noEmitTypeChecksPassed:true,
    sqlExecuted:false,applicationCodeExecuted:false,databaseConnected:false,sourceOrEnvModified:false,
    originalReviewFilesModified:false,aclPrivacyAudited:false};
  fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
  console.log('AccidentLookupIntegrationMetadataSHA256='+summary.sha256);console.log('BETA_ACCIDENT_LOOKUP_INTEGRATION_PREVIEW_PREPARED');
  console.log('ActualApplicationModulesOrSqlExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
  console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGenerated=REVIEW_DATA_ONLY');console.log('GrantsApplied=false');
  console.log('LiveSqlRuntimeLoginConcurrencyAndApplicationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
  process.exitCode=1;console.error('BETA_ACCIDENT_LOOKUP_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
  console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
  console.error('ReviewFolderMayBeIncomplete='+folderCreated);
  console.error('No permissions or source were changed. Do not repair hashes, extract/install SQL, or overwrite old reviews.');
  console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');
}
