// BETA ROSTER LOOKUP INTEGRATION — FIRST REAL LOOKUP SLICE, REVIEW ONLY.
// Revision 3: canonical case-preserving virtual file registration and realpath.
// Windows aliases map to the SAME registered source; casing checks stay enabled.
// Save as Backend/src/tests/betaRosterLookupIntegrationPreview.js.
// Syntax-check; then run --prepare-review-only from the project root.
//
// Reads the pinned 108-file source checkpoint, original SQL review snapshot,
// reviewed beta SQL bundle and previously tested safeguard-helper SOURCE AS DATA.
// Loads ONLY the locally installed TypeScript 5.9.3 compiler, not app/pg/dotenv.
// Overlays four draft modules IN MEMORY; type-checks baseline and overlay without
// emit; compiler writes are refused. No SQL, application modules or query values
// are executed. No password, network, .env or certificate reads. No --apply mode.
// Writes ONLY two NEW JSON review files outside the repository. Never edits the
// original snapshots, app source, old review files, roles, grants or databases.
//
// Scope: ONE region/country lookup used by shift creation AND roster_guard_shift.
// The original controller's local SQL remains the LOCAL_TEST branch. Beta uses a
// fixed schema-qualified helper on the SAME PoolClient/transaction, after a new
// scope check placed before advisory locking, actor lookup and replay access.
// The existing trigger also uses that helper in the BETA COPY ONLY; all its other
// predicates remain byte-for-byte unchanged and SECURITY INVOKER is retained.
// Existing actor/admin, version, timezone, replay/history and receipt logic stays.
// No active flag filter is added: both original consumers inspect returned flags.
//
// Function owner is the NON-LOGIN locker, not application-table owner. Only it is
// proposed column UPDATE rights for FOR SHARE; runtime is not granted lookup writes.
// Definer body has fixed qualified tables, pinned control UUID and no dynamic SQL.
// Database grants/provisioning are REVIEW DATA only, not approved for installation.
// Function definition/row-lock/concurrency/RLS/trigger behavior and actual login
// need a separate approved live rehearsal with synthetic application fixtures.
// This does NOT adapt every lookup, remaining legacy scope gate, listener/proxy,
// seed data, transport, payment or photo path; it is NOT a complete beta release.
// Review JSON embeds source and SQL; do NOT paste/share it. Windows ACL not audited.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const ACCESS_FOLDER='beta-backend-access-2026-12-04T20-24-27-952Z-1b8814dd-6348-47a2-9d6e-357044bf1ebb';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const BASE_FOLDER='beta-guard-candidate-2026-12-03T22-54-08-555Z-712841f1-7808-4f3e-856e-83e39ea86f61';
const BASE_SHA='fe4b40715f0374257cc5a984bc05bb25183bf3cac7e16f1348635dc3bb88e6c2';
const SQL_SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SQL_SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const FOUNDATION_SHA='76ab3587e32fd2dc4bcaaf2de9cbb4ca0e8b906739a2aff627ad0132c5e9f1e9';
const CONTROLLER_FORMAT_SHA='7e7ce902461aaa12918b217f6ac5eafc92f02329f3795b9c7491cd8cfdbfb959';
const FOUNDATION_MODULES=Object.freeze({
  'Backend/src/config/db.ts':'72f565f0221ef19bdd1dca53a8e5a3567412e19d70434da38bf5ec6b7dc2b329',
  'Backend/src/services/deploymentScope.ts':'3399ffc383959eb95fb76dfd7468f42bb0ff2cec7ef5469470404caa8bf0f080',
  'Backend/src/services/syntheticBackupGate.ts':'47ac1397992e9f7d065016b0cd789ca8e4c9da94e085cb085656bb042f2ed912'});
const ORIGINAL_LOOKUP="SELECT r.id, r.region_version, r.timezone_name, r.active, cc.active AS country_active FROM roster_operating_regions r JOIN roster_countries cc ON cc.country_code = r.country_code WHERE r.id = $1 FOR SHARE OF r, cc";
const BETA_LOOKUP='SELECT id, region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)';
const OMIT=new Set(['test','tests','__tests__','__mocks__','node_modules','dist','coverage','.git']);
const SAFE=new Set(['EXPLICIT_REVIEW_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
  'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','FOUNDATION_MODULE_MISMATCH',
  'ROSTER_CONTROLLER_REVIEW_REQUIRED','ROSTER_TRIGGER_REVIEW_REQUIRED','PATCH_PRESERVATION_FAILED',
  'TYPESCRIPT_593_REQUIRED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
  'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','SQL_DEFINITION_REVIEW_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED']);
let stage='INPUT',folderCreated=false;
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
function need(ok,issue){if(!ok){const e=new Error('ROSTER_LOOKUP_PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function plain(filename){let cursor=path.resolve(filename);for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}}
function read(filename,max){
  plain(filename);let fd;
  try{
    const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
    const buf=Buffer.alloc(max+1);let used=0;
    while(used<buf.length){const n=fs.readSync(fd,buf,used,buf.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
    return Buffer.from(buf.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function discover(){
  const result=[];
  function visit(folder){plain(folder);for(const e of fs.readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
    need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.join(folder,e.name);
    if(e.isDirectory()){if(!OMIT.has(e.name.toLowerCase()))visit(p);continue;}
    if(!e.isFile()||/\.d\.[cm]?ts$|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(e.name))continue;
    if(/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');
    if(/\.tsx?$/i.test(e.name))result.push(p);need(result.length<=1000,'INPUT_LIMIT_EXCEEDED');
  }}visit(SRC);return result;
}
function sourcePath(relative){
  need(typeof relative==='string'&&/^[A-Za-z0-9_./-]+$/.test(relative)&&!relative.split('/').includes('..')&&!path.isAbsolute(relative),'INPUT_PATH_REVIEW_REQUIRED');
  const file=path.join(SRC,...relative.split('/'));need(key(file).startsWith(key(SRC)+'/'),'INPUT_PATH_REVIEW_REQUIRED');return file;
}
function patched(source,edits){
  let out='',cursor=0;
  const ordered=[...edits].sort((a,b)=>a.start-b.start);
  for(const e of ordered){need(Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=cursor&&e.end>=e.start
    &&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');
    out+=source.slice(cursor,e.start);e.newStart=out.length;out+=e.after;e.newEnd=out.length;cursor=e.end;
  }
  out+=source.slice(cursor);let restored=out;
  for(const e of [...ordered].reverse()){need(restored.slice(e.newStart,e.newEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.newStart)+e.before+restored.slice(e.newEnd);}
  need(restored===source,'PATCH_PRESERVATION_FAILED');return out;
}
function controllerDraft(ts,source){
  const normalized=source.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
  need(hash(normalized)===CONTROLLER_FORMAT_SHA,'ROSTER_CONTROLLER_REVIEW_REQUIRED');
  const sf=ts.createSourceFile('rosterWriteController.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  need(sf.parseDiagnostics.length===0&&!/\breviewedRosterScope\b/.test(source)&&!source.includes("'../services/deploymentScope'"),'ROSTER_CONTROLLER_REVIEW_REQUIRED');
  const imports=sf.statements.filter(s=>ts.isImportDeclaration(s)&&s.moduleSpecifier.text==='../config/db');
  const create=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='createShiftController');
  const failure=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='fail');
  need(imports.length===1&&create.length===1&&failure.length===1&&failure[0].body.statements.length>0,'ROSTER_CONTROLLER_REVIEW_REQUIRED');
  const starts=[],lookups=[];
  function visit(n){
    if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query'
      &&n.expression.expression.getText(sf)==='c'&&n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0])){
      const text=n.arguments[0].text.replace(/\s+/g,' ').trim();
      if(text==='BEGIN ISOLATION LEVEL READ COMMITTED')starts.push(n);
      if(text===ORIGINAL_LOOKUP)lookups.push(n);
    }ts.forEachChild(n,visit);
  }
  visit(create[0]);need(starts.length===1&&lookups.length===1,'ROSTER_CONTROLLER_REVIEW_REQUIRED');
  const query=lookups[0];need(query.arguments.length===2&&query.arguments[1].getText(sf)==='[normalized.operatingRegionId]','ROSTER_CONTROLLER_REVIEW_REQUIRED');
  let beginStatement=starts[0];while(beginStatement.parent&&!ts.isExpressionStatement(beginStatement))beginStatement=beginStatement.parent;
  need(ts.isExpressionStatement(beginStatement),'ROSTER_CONTROLLER_REVIEW_REQUIRED');
  const nl=source.includes('\r\n')?'\r\n':'\n';
  const literal=source.slice(query.arguments[0].getStart(sf),query.arguments[0].end);
  const insertion=beginStatement.end,firstFailureCase=failure[0].body.statements[0].end;
  const edits=[
    {kind:'IMPORT_DEPLOYMENT_SCOPE',start:imports[0].end,end:imports[0].end,before:'',
      after:nl+"import { assertDeploymentScope, DeploymentScopeFailure } from '../services/deploymentScope';"},
    {kind:'CHECK_SCOPE_BEFORE_LOCK_ACTOR_OR_REPLAY',start:insertion,end:insertion,before:'',
      after:nl+'    const reviewedRosterScope = await assertDeploymentScope(c);'},
    {kind:'MAP_NEW_SCOPE_FAILURE_TO_503',start:firstFailureCase,end:firstFailureCase,before:'',
      after:nl+"  if (error instanceof DeploymentScopeFailure) { res.status(503).json({ message: 'Reviewed deployment scope is unavailable. No shift creation was attempted.' }); return; }"},
    {kind:'BETA_FIXED_LOOKUP_WITH_UNCHANGED_LOCAL_BRANCH',start:query.arguments[0].getStart(sf),end:query.arguments[0].end,before:literal,
      after:"(reviewedRosterScope.mode === 'LOCAL_TEST' ? "+literal+" : '"+BETA_LOOKUP+"')"}
  ];
  const text=patched(source,edits);
  need(text.indexOf('const reviewedRosterScope = await assertDeploymentScope(c);')<text.indexOf("SELECT pg_advisory_xact_lock")
    &&text.includes("[normalized.operatingRegionId]")&&text.includes(literal),'PATCH_PRESERVATION_FAILED');
  return {text,edits};
}
function sqlDraft(base,id){
  need(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id),'SQL_DEFINITION_REVIEW_REQUIRED');
  const fnPattern=/^CREATE FUNCTION public\.roster_guard_shift\(\)[\s\S]*?\bAS\s+(\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$)([\s\S]*?)\1;/gm;
  const matches=[...base.matchAll(fnPattern)];need(matches.length===1&&!/SECURITY\s+DEFINER/i.test(matches[0][0]),'ROSTER_TRIGGER_REVIEW_REQUIRED');
  const fn=matches[0];
  const oldJoin=/SELECT\s+rr\.country_code,\s*rr\.region_name,\s*rr\.timezone_name,\s*rr\.region_version,\s*rr\.active,\s*cc\.country_name\s+AS\s+country_label,\s*cc\.active\s+AS\s+country_active\s+INTO\s+r\s+FROM\s+public\.roster_operating_regions\s+rr\s+JOIN\s+public\.roster_countries\s+cc\s+ON\s+cc\.country_code\s*=\s*rr\.country_code\s+WHERE\s+rr\.id\s*=\s*NEW\.operating_region_id\s+FOR\s+SHARE\s+OF\s+rr,\s*cc\s*;/g;
  const joins=[...fn[0].matchAll(oldJoin)];need(joins.length===1,'ROSTER_TRIGGER_REVIEW_REQUIRED');
  const old=joins[0];
  const replacement=`SELECT reviewed_region.country_code, reviewed_region.region_name,
      reviewed_region.timezone_name, reviewed_region.region_version,
      reviewed_region.active, reviewed_region.country_label, reviewed_region.country_active
      INTO r FROM private_beta.lock_roster_creation_region(NEW.operating_region_id) AS reviewed_region;`;
  const edits=[{kind:'BETA_TRIGGER_LOOKUP_ONLY',start:fn.index+old.index,end:fn.index+old.index+old[0].length,before:old[0],after:replacement}];
  const publicSql=patched(base,edits);
  const helperBody=`
BEGIN
 IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'
    OR p_region_id IS NULL
    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(
      d.singleton IS TRUE AND d.deployment_id='${id}'::uuid
      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1
      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE
      AND d.photos_enabled IS FALSE
    ),false) FROM private_beta.deployment_context d),false) THEN
   RAISE EXCEPTION 'Reviewed roster lookup scope unavailable.' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT r.id,r.country_code,r.region_name,r.timezone_name,r.region_version,
   r.active,cc.country_name AS country_label,cc.active AS country_active
   FROM public.roster_operating_regions r
   JOIN public.roster_countries cc ON cc.country_code=r.country_code
   WHERE r.id=p_region_id FOR SHARE OF r,cc;
END
`;
  need(helperBody.includes('FOR SHARE OF r,cc')&&!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(helperBody)
    &&!helperBody.includes('WHERE r.active')&&!helperBody.includes('AND r.active'),'SQL_DEFINITION_REVIEW_REQUIRED');
  const helperSql=`CREATE FUNCTION private_beta.lock_roster_creation_region(p_region_id uuid)
RETURNS TABLE(id uuid,country_code text,region_name text,timezone_name text,region_version integer,
  active boolean,country_label text,country_active boolean)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT
SET search_path=pg_catalog,pg_temp
AS $roster_lookup$${helperBody}$roster_lookup$;`;
  return {publicSql,edits,helperSql,helperBody,originalTriggerSha256:hash(fn[0]),
    ownerSetupSql:[
      'GRANT USAGE ON SCHEMA public,private_beta TO police_beta_lookup_locker;',
      'GRANT SELECT ON TABLE private_beta.deployment_context TO police_beta_lookup_locker;',
      'CREATE POLICY context_locker_read ON private_beta.deployment_context FOR SELECT TO police_beta_lookup_locker USING(singleton IS TRUE);',
      'GRANT SELECT(id,country_code,region_name,timezone_name,region_version,active), UPDATE(id) ON TABLE public.roster_operating_regions TO police_beta_lookup_locker;',
      'GRANT SELECT(country_code,country_name,active), UPDATE(country_code) ON TABLE public.roster_countries TO police_beta_lookup_locker;',
      'GRANT CREATE ON SCHEMA private_beta TO police_beta_lookup_locker;'],
    lockerSetupSql:[
      'ALTER DEFAULT PRIVILEGES FOR ROLE police_beta_lookup_locker REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;',helperSql,
      'REVOKE ALL ON FUNCTION private_beta.lock_roster_creation_region(uuid) FROM PUBLIC;',
      'GRANT EXECUTE ON FUNCTION private_beta.lock_roster_creation_region(uuid) TO police_beta_runtime;'],
    ownerFinalizeSql:['REVOKE CREATE ON SCHEMA private_beta FROM police_beta_lookup_locker;']};
}
function foundationModules(ts,text){
  const sf=ts.createSourceFile('reviewed-safeguards.js',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  need(sf.parseDiagnostics.length===0,'FOUNDATION_MODULE_MISMATCH');const result=new Map();
  function visit(n){
    if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.getText(sf)==='DRAFTS.set'){
      need(n.arguments.length===2&&ts.isStringLiteral(n.arguments[0]),'FOUNDATION_MODULE_MISMATCH');
      const name=n.arguments[0].text,value=n.arguments[1];
      need(Object.prototype.hasOwnProperty.call(FOUNDATION_MODULES,name)&&!result.has(name)
        &&ts.isTaggedTemplateExpression(value)&&value.tag.getText(sf)==='String.raw'&&ts.isNoSubstitutionTemplateLiteral(value.template),'FOUNDATION_MODULE_MISMATCH');
      const raw=value.template.getText(sf).slice(1,-1);
      need(hash(raw)===FOUNDATION_MODULES[name],'FOUNDATION_MODULE_MISMATCH');result.set(name,raw);
    }ts.forEachChild(n,visit);
  }visit(sf);need(result.size===3,'FOUNDATION_MODULE_MISMATCH');return result;
}
function typeCheck(ts,snapshots,overlays){
  const checkedRead=file=>{
    const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
    if(overlays.has(key(file)))return overlays.get(key(file));
    if(snapshots.has(key(file)))return snapshots.get(key(file)).text;
    return ts.sys.readFile(file);
  };
  const configFile=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configFile,checkedRead);
  need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');
  const parsed=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configFile);
  need(!parsed.errors.length&&parsed.fileNames.length>0&&(!parsed.projectReferences||!parsed.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');
  const options={...parsed.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,
    tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};
  // Keys are case-insensitive lookup IDs ONLY; they must never become fileName
  // values or root names. Give TS one physical spelling for each reviewed file.
  const names=new Map();
  for(const [id,saved]of snapshots)names.set(id,saved.filename.replace(/\\/g,'/'));
  const virtualScopePath=path.join(SRC,'services','deploymentScope.ts').replace(/\\/g,'/');
  for(const id of overlays.keys())if(!names.has(id)){
    need(id===key(virtualScopePath),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,virtualScopePath);
  }
  const canonical=file=>names.get(key(file))||file;
  if(overlays.has(key(virtualScopePath))){
    need(canonical(virtualScopePath.toUpperCase())===virtualScopePath
      &&canonical(virtualScopePath.toLowerCase())===virtualScopePath,'COMPILER_CONFIG_REVIEW_REQUIRED');
  }
  const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host);
  const baseRealpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined;
  const sourceCache=new Map();
  host.readFile=file=>checkedRead(canonical(file));
  host.fileExists=file=>overlays.has(key(file))||snapshots.has(key(file))||baseExists(file);
  host.realpath=file=>names.has(key(file))?canonical(file):(baseRealpath?baseRealpath(file):file);
  host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
  host.getSourceFile=(file,target,onError,fresh)=>{
    const id=key(file);
    if(overlays.has(id)||snapshots.has(id)){
      if(!fresh&&sourceCache.has(id))return sourceCache.get(id);
      const registered=canonical(file);
      const source=ts.createSourceFile(registered,checkedRead(registered),target,true);
      sourceCache.set(id,source);return source;
    }
    const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
    return baseSource(file,target,onError,fresh);
  };
  const roots=parsed.fileNames.map(canonical);
  for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));
  console.log('CompilerCasePreservingRegisteredSources='+names.size);
  console.log('CompilerCasingChecks=ENABLED');
  const program=ts.createProgram(roots,options,host);
  return ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error);
}
function reportDiagnostics(ts,list,label){
  console.log(label+'ErrorCount='+list.length);
  for(const d of list.slice(0,30)){
    let where='configuration';if(d.file){const p=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0);
      const relative=path.relative(BACKEND,d.file.fileName);where=(relative.startsWith('..')?'dependency/'+path.basename(d.file.fileName):relative).replace(/[^A-Za-z0-9_./\\-]/g,'_')+':'+(p.line+1)+':'+(p.character+1);}
    console.log(label+'Diagnostic=TS'+d.code+' '+where);
    if(d.code===1261||d.code===1149){
      // Only file-name operands from casing diagnostics; never raw messages,
      // identifiers, source snippets, connection strings or query parameters.
      const message=ts.flattenDiagnosticMessageText(d.messageText,'\n');
      const paths=[...message.matchAll(/['"]([A-Za-z]:[\\/][^'"\r\n]*\.[cm]?tsx?)['"]/g)];
      const shown=new Set();
      for(const match of paths){
        const relative=path.relative(BACKEND,match[1]);
        const safe=(relative.startsWith('..')?'dependency/'+path.basename(match[1]):relative).replace(/[^A-Za-z0-9_./\\-]/g,'_');
        if(!shown.has(safe)){shown.add(safe);console.log(label+'CasePath='+safe);}
      }
    }
  }if(list.length>30)console.log(label+'DiagnosticsShown=30 of '+list.length);
}
function main(){
  need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_REVIEW_MODE_REQUIRED');
  console.log('BETA ROSTER LOOKUP: local draft and in-memory compilation only.');
  console.log('PreviewHelperRevision=3_CANONICAL_VIRTUAL_PATHS');
  stage='PINNED_REVIEW_INPUTS';const appData=process.env.LOCALAPPDATA;
  need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
  const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
  const accessBytes=read(path.join(reviewRoot,ACCESS_FOLDER,'backend-access-observations.review.json'),20*1024*1024);
  need(hash(accessBytes)===ACCESS_SHA,'CHECKPOINT_MISMATCH');const access=json(accessBytes);
  const baseBytes=read(path.join(reviewRoot,BASE_FOLDER,'beta-schema-candidate.review.json'),2*1024*1024);
  need(hash(baseBytes)===BASE_SHA,'CHECKPOINT_MISMATCH');const base=json(baseBytes);
  const sourceSql=read(path.join(reviewRoot,SQL_SOURCE_FOLDER,'local-public-schema-review.sql'),1024*1024);
  need(hash(sourceSql)===SQL_SOURCE_SHA&&base.sourceSha256===SQL_SOURCE_SHA&&base.installReady===false
    &&base.kind==='BETA_SCHEMA_GUARD_CANDIDATE_REVIEW_ONLY'&&base.changedGuardRoutineCount===13
    &&access.kind==='BETA_BACKEND_ACCESS_STATIC_REVIEW_ONLY'&&access.analyzerRevision===3
    &&access.candidateSha256===BASE_SHA&&Array.isArray(access.sourceFileManifest)&&access.sourceFileManifest.length===108,'CHECKPOINT_MISMATCH');
  stage='ALL_CURRENT_SOURCE_HASHES';const actualFiles=discover(),snapshots=new Map(),seen=new Set();
  need(actualFiles.length===108,'SOURCE_CHECKPOINT_CHANGED');
  for(const item of access.sourceFileManifest){const filename=sourcePath(item.file);
    need(!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');seen.add(key(filename));
    const bytes=read(filename,2*1024*1024);need(bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
    const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,sha256:item.sha256});
  }
  need(actualFiles.every(file=>seen.has(key(file))),'SOURCE_CHECKPOINT_CHANGED');
  const foundationPath=path.join(BACKEND,'src','tests','betaDeploymentSafeguardsPreview.js');
  const foundation=read(foundationPath,1024*1024);need(hash(foundation)===FOUNDATION_SHA,'FOUNDATION_MODULE_MISMATCH');
  const compilerPath=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');
  need(fs.existsSync(compilerPath),'TYPESCRIPT_593_REQUIRED');const ts=require(compilerPath);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
  stage='MATCHED_SOURCE_DRAFTS';const modules=foundationModules(ts,utf8(foundation));
  const controllerPath=sourcePath('controllers/rosterWriteController.ts');
  need(snapshots.has(key(controllerPath))&&!fs.existsSync(sourcePath('services/deploymentScope.ts')),'SOURCE_CHECKPOINT_CHANGED');
  const controller=controllerDraft(ts,snapshots.get(key(controllerPath)).text);
  modules.set('Backend/src/controllers/rosterWriteController.ts',controller.text);
  const sql=sqlDraft(base.candidatePublicSchemaSql,base.proposedDeploymentId);
  console.log('PinnedSourceSqlCandidateAndAccessCheckpoints=PASS');console.log('All108CurrentSourceHashesMatched=PASS');
  console.log('TestedFoundationModuleBodiesReused=3');console.log('ControllerEdits='+controller.edits.length);
  console.log('ControllerAllBytesOutsideFourEditsPreserved=PASS');
  console.log('OriginalLocalLookupLiteralPreserved=PASS');console.log('SameClientScopeCheckBeforeLockActorAndReplay=PASS');
  console.log('ExistingAdminVersionTimezoneReplayAndReceiptLogicPreserved=PASS');
  console.log('BetaTriggerLookupEdits=1');console.log('BetaTriggerAllOtherBytesPreserved=PASS');
  console.log('TriggerSecurityInvokerRetained=true');console.log('HelperLocksBothRegionAndCountryWithoutFilteringActiveFlags=PASS');
  stage='BASELINE_NO_EMIT_COMPILE';let errors=typeCheck(ts,snapshots,new Map());reportDiagnostics(ts,errors,'Baseline');need(errors.length===0,'BASELINE_TYPESCRIPT_ERRORS');
  stage='DRAFT_OVERLAY_NO_EMIT_COMPILE';const overlay=new Map();for(const [name,text]of modules)overlay.set(key(path.join(ROOT,...name.split('/'))),text);
  errors=typeCheck(ts,snapshots,overlay);reportDiagnostics(ts,errors,'DraftOverlay');need(errors.length===0,'DRAFT_TYPESCRIPT_ERRORS');
  console.log('InMemoryDraftModulesTypeChecked='+modules.size);console.log('CompilerOutputWritten=false');
  stage='FINAL_INPUT_STABILITY';
  need(JSON.stringify(discover().map(key).sort())===JSON.stringify(actualFiles.map(key).sort()),'SOURCE_CHECKPOINT_CHANGED');
  for(const s of snapshots.values())need(hash(read(s.filename,2*1024*1024))===s.sha256,'SOURCE_CHECKPOINT_CHANGED');
  need(hash(read(foundationPath,1024*1024))===FOUNDATION_SHA,'FOUNDATION_MODULE_MISMATCH');
  const bundle={kind:'BETA_ROSTER_LOOKUP_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,sqlExecuted:false,
    baseCandidateFolder:BASE_FOLDER,baseCandidateSha256:BASE_SHA,accessObservationSha256:ACCESS_SHA,sourceSnapshotSha256:SQL_SOURCE_SHA,
    proposedDeploymentId:base.proposedDeploymentId,sourceFileManifest:access.sourceFileManifest,
    foundationHelperSha256:FOUNDATION_SHA,scope:'roster creation region/country lookup in Node controller AND roster_guard_shift',
    sourceModules:[...modules].map(([file,text])=>({file,sha256:hash(text),text})),controllerEdits:controller.edits,
    basePublicSchemaSqlSha256:hash(base.candidatePublicSchemaSql),candidatePublicSchemaSql:sql.publicSql,
    candidatePublicSchemaSqlSha256:hash(sql.publicSql),additionalPublicFunctionLookupEdits:sql.edits,
    previousDeploymentPredicateChanges:13,additionalChangedPublicFunctions:1,unchangedPublicFunctionsRelativeToOriginalExport:36,
    originalRosterGuardFunctionSha256:sql.originalTriggerSha256,
    draftPrivateDeploymentGateSql:base.draftPrivateDeploymentGateSql,
    helper:{name:'private_beta.lock_roster_creation_region(uuid)',owner:'police_beta_lookup_locker',
      sql:sql.helperSql,bodySha256:hash(sql.helperBody),security:'DEFINER',searchPath:['pg_catalog','pg_temp'],
      outputs:['id','country_code','region_name','timezone_name','region_version','active','country_label','country_active'],
      filters:'only region UUID and protected deployment identity; active flags returned unchanged',
      lockClause:'FOR SHARE OF r,cc',dynamicSql:false},
    roleSpecificSqlReviewData:{ownerSetup:sql.ownerSetupSql,lockerDefinition:sql.lockerSetupSql,ownerFinalize:sql.ownerFinalizeSql},
    roleContract:{owner:'police_beta_owner',runtime:'police_beta_runtime',locker:'police_beta_lookup_locker',
      lockerNoLogin:true,lockerNotTableOwner:true,lockerNotGrantedToRuntime:true,
      runtimeLookupUpdateGranted:false,runtimeHelperExecute:'only this fixed signature',
      lockerColumnUpdateOnly:['public.roster_operating_regions.id','public.roster_countries.country_code'],
      originalActorAndAdminAuthorization:'retained in existing caller, not replaced by this metadata helper'},
    testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',modules:4,
      sqlFunctionDefinitionAndGrants:'NOT_EXECUTED',businessGuardRuntime:'NOT_EXECUTED',
      actualRuntimeLogin:'NOT_TESTED',rowLockContentionAndLifetime:'NOT_TESTED'},
    remaining:['review actual lookup RLS, private control policies and default/column ACLs before execution',
      'review bounded transaction/statement/lock timeouts without weakening local behavior',
      'new approved rollback-only schema+role+synthetic application fixture tests',
      'prove both controller and trigger paths work with no runtime lookup UPDATE privileges',
      'negative admin, version, context, inactive lookup, timezone, replay/receipt tests',
      'complete other lookup consumers and remaining legacy scope checks; no generic lock replacement',
      'Render listener/verified proxy mode/startup readiness and actual login still pending',
      'no original error text, table definitions, trigger attachments or photo enablement changed',
      'no full application grants or permanent install/release authorization is implied'],
    createdAt:new Date().toISOString()};
  const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');need(encoded.length<=5*1024*1024,'INPUT_LIMIT_EXCEEDED');
  stage='NEW_LOCAL_REVIEW_FILES';plain(reviewRoot);
  const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
  const name='beta-roster-lookup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(reviewRoot,name);
  fs.mkdirSync(dest);folderCreated=true;
  fs.writeFileSync(path.join(dest,'roster-lookup-integration.review.json'),encoded,{flag:'wx',mode:0o600});
  const summary={kind:'BETA_ROSTER_LOOKUP_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
    file:'roster-lookup-integration.review.json',bytes:encoded.length,sha256:hash(encoded),baseCandidateSha256:BASE_SHA,
    accessObservationSha256:ACCESS_SHA,sourceFilesChecked:108,sourceModulesTypeChecked:4,
    controllerEdits:4,additionalDatabaseFunctionLookupEdits:1,runtimeLookupUpdateGranted:false,
    noEmitTypeChecksPassed:true,sqlExecuted:false,applicationCodeExecuted:false,databaseConnected:false,
    sourceOrEnvModified:false,originalReviewFilesModified:false,aclPrivacyAudited:false};
  fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('SourceSnapshotRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
  console.log('RosterLookupIntegrationMetadataSHA256='+summary.sha256);console.log('BETA_ROSTER_LOOKUP_INTEGRATION_PREVIEW_PREPARED');
  console.log('ActualApplicationModulesOrSqlExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
  console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGenerated=REVIEW_DATA_ONLY');console.log('GrantsApplied=false');
  console.log('LiveSqlRuntimeLoginConcurrencyAndApplicationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
  process.exitCode=1;console.error('BETA_ROSTER_LOOKUP_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
  console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
  console.error('ReviewFolderMayBeIncomplete='+folderCreated);
  console.error('No permissions or source were changed. Do not repair hashes, extract/install SQL, or overwrite old reviews.');
  console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');
}
