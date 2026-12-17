// BETA STARTUP INTEGRATION PREVIEW — TWENTY-FIVE MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaStartupIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. No install or apply mode.
// Pins the successful 23-module review and all 108 active source byte hashes.
// Adds a pure startup validator and an explicit, reviewed index.ts rewrite.
// Beta: explicit PORT/JWT/database source checks, no TLS bypass, same-client
// read-only deployment-scope attestation before importing app or listening.
// Local: original valid port/loopback and secret-default policy remains local.
// No environment values are loaded, generated or printed by this review helper.
// Mock fixtures are PUBLIC inert labels: NEVER copy them as live settings.
// Executes only pure new config and selected entry-point transaction declaration
// with mock mode, client/query/attestation/release. Main startup is NOT run.
// Does not execute prior helpers, real pool/scope gate, app, dotenv, bcrypt/JWT,
// listener, network, SQL or business handlers. VM is NOT hostile-code isolation.
// Keeps all 23 prior modules unchanged; compiles baseline/25-module overlay
// without emit. Writes two NEW local review JSON files outside repository.
// No .env/cert reads, active source/probe edits, grants, seeds, Git or Render.
// Proxy/forwarded-host hardening, ongoing readiness, complete lifecycle, HTTP,
// local regression and real runtime privilege/auth/business tests remain pending.
// REVIEW FILES CONTAIN SOURCE/SQL LITERALS: do not paste or share them.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-shared-throttle-2026-12-05T16-59-40-626Z-f1933257-7dbf-4d24-bbdf-58ed038519aa';
const BASE_SHA='f85a9277539e3276c2974cc798b4de05674ce46c65afbf942fc9fd6601a1e7e0';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','THROTTLE_MOCK_ASSERTION_FAILED','THROTTLE_TRANSPILE_FAILED',
 'THROTTLE_DECLARATION_REVIEW_REQUIRED','STARTUP_SOURCE_REVIEW_REQUIRED','STARTUP_MOCK_ASSERTION_FAILED','STARTUP_TRANSPILE_FAILED','STARTUP_DECLARATION_REVIEW_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
function relativeName(value){
 need(typeof value==='string'&&value.length>0&&/^[A-Za-z0-9_./-]+$/.test(value)
  &&!value.split('/').some(part=>part==='..'||part==='.'||part==='')&&!path.isAbsolute(value),'INPUT_PATH_REVIEW_REQUIRED');
 return value;
}
function sourcePath(relative){return path.join(SRC,...relativeName(relative).split('/'));}
function plain(filename){
 let cursor=path.resolve(filename);
 for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
}
function read(filename,max){
 plain(filename);let fd;
 try{
  const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
  fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
  need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
  const data=Buffer.alloc(max+1);let used=0;
  while(used<data.length){const n=fs.readSync(fd,data,used,data.length-used,null);if(!n)break;used+=n;}
  const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
  return Buffer.from(data.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function discover(){
 const result=[];
 const walk=dir=>{
  plain(dir);for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const filename=path.join(dir,entry.name);need(!entry.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');
   if(entry.isDirectory()){if(!['tests','__tests__'].includes(entry.name.toLowerCase()))walk(filename);}
   else if(entry.isFile()){
    const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(entry.name);
    if(!test&&/\.[cm]?jsx?$/i.test(entry.name))need(false,'SOURCE_CHECKPOINT_CHANGED');
    if(!test&&/\.tsx?$/i.test(entry.name)&&!/\.d\.ts$/i.test(entry.name))result.push(relativeName(path.relative(SRC,filename).replace(/\\/g,'/')));
   }
  }
 };walk(SRC);return result.sort();
}
function nodes(ts,root,predicate){const out=[];const walk=n=>{if(predicate(n))out.push(n);ts.forEachChild(n,walk);};walk(root);return out;}
// -- STARTUP SPECIFIC FUNCTIONS --
const POLICY='services/betaStartupConfig.ts';
const POLICY_TEXT=String.raw`// Startup validation only; this does not authorize requests or prove entropy.
// Local test defaults remain local. Render beta requires explicit configuration.
export type ReviewedBackendMode='LOCAL_TEST'|'PRIVATE_SYNTHETIC_BETA';
type Settings=Readonly<{PORT:number;DATABASE_URL:string;JWT_SECRET:string}>;
type Variables=Readonly<Record<string,string|undefined>>;
export type ReviewedBackendStartup=Readonly<{mode:ReviewedBackendMode;host:'127.0.0.1'|'0.0.0.0';port:number}>;
function refused():never {throw new Error('BACKEND_STARTUP_CONFIGURATION_REFUSED');}
export function reviewedBackendStartup(e:Settings,v:Variables,mode:ReviewedBackendMode):ReviewedBackendStartup {
 if(mode!=='LOCAL_TEST'&&mode!=='PRIVATE_SYNTHETIC_BETA')refused();
 if(!Number.isInteger(e.PORT)||e.PORT<1||e.PORT>65535)refused();
 if(mode==='LOCAL_TEST') {
  // Never silently run the local-default profile on the chosen hosted platform.
  if(v.RENDER==='true')refused();
  return Object.freeze({mode,host:'127.0.0.1',port:e.PORT});
 }
 // Provider marker is an accidental-launch check, NOT proxy authentication.
 if(v.RENDER!=='true'||v.NODE_TLS_REJECT_UNAUTHORIZED==='0')refused();
 const rawPort=v.PORT;
 if(typeof rawPort!=='string'||!/^[1-9][0-9]{0,4}$/.test(rawPort)||Number(rawPort)!==e.PORT)refused();
 const secret=v.JWT_SECRET;
 if(typeof secret!=='string'||secret!==e.JWT_SECRET||secret==='change-me-in-production'
  ||Buffer.byteLength(secret,'utf8')<32||Buffer.byteLength(secret,'utf8')>4096
  ||/\s/.test(secret)||/^(.)\1+$/u.test(secret))refused();
 // Length/placeholder checks cannot establish randomness or safe secret custody.
 const database=v.DATABASE_URL;
 if(typeof database!=='string'||!database||database!==e.DATABASE_URL||database!==database.trim())refused();
 // The existing deployment pool validates exact role, endpoint, URI and CA/TLS.
 return Object.freeze({mode,host:'0.0.0.0',port:e.PORT});
}
`;
const ENTRY_TEXT=String.raw`// REVIEWED_STARTUP_V1. Entry-point draft, not an installation command.
import type { PoolClient } from 'pg';
import { env } from './config/env';
import { deploymentMode, assertDeploymentScope } from './services/deploymentScope';
import { reviewedBackendStartup } from './services/betaStartupConfig';

async function assertReviewedStartupClient(database:{connect:()=>Promise<PoolClient>}):Promise<void> {
 const c=await database.connect();let open=false,discard=false;
 try {
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');open=true;
  await c.query("SET LOCAL statement_timeout='3s'");
  await c.query("SET LOCAL lock_timeout='1s'");
  await assertDeploymentScope(c);
  await c.query('COMMIT');open=false;
 } finally {
  if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}
  c.release(discard);
  if(discard)throw new Error('BACKEND_STARTUP_READINESS_UNCONFIRMED');
 }
}
async function startReviewedBackend():Promise<void> {
 // Validate before importing the pool, app, routers or authentication handlers.
 const startup=reviewedBackendStartup(env,process.env,deploymentMode());
 let closePool:(()=>Promise<void>)|undefined;
 try {
  const {db}=await import('./config/db');closePool=()=>db.end();
  if(startup.mode==='PRIVATE_SYNTHETIC_BETA')await assertReviewedStartupClient(db);
  const {default:app}=await import('./app');
  const server=app.listen(startup.port,startup.host,()=>{
   console.log('BackendDeploymentMode='+startup.mode);
   console.log('BackendLoopbackOnly='+(startup.host==='127.0.0.1'));
   console.log('BackendPort='+startup.port);
   console.log('PrivateHttpsProxyHandling=ENABLED');
  });
  server.on('error',()=>{
   console.error('BackendListenerFailed=True');process.exitCode=1;
   void db.end().catch(()=>{});
  });
 } catch {
  if(closePool){try{await closePool();}catch{}}
  throw new Error('BACKEND_STARTUP_UNCONFIRMED');
 }
}
void startReviewedBackend().catch(()=>{
 console.error('BackendStartupFailed=True');process.exitCode=1;
});
`;
function shape(tag,ok){shapeCheck=tag;need(ok,'STARTUP_SOURCE_REVIEW_REQUIRED');}
function parse(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function validateOriginalEntry(ts,text){
 const sf=parse(ts,'index.ts',text);
 const imports=sf.statements.filter(ts.isImportDeclaration).map(n=>({name:n.moduleSpecifier.text,type:n.importClause&&n.importClause.isTypeOnly}));
 shape('CURRENT_ENTRY_IMPORTS',imports.length===2&&imports.some(n=>n.name==='./app')&&imports.some(n=>n.name==='./config/env'));
 const calls=nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='listen');
 shape('CURRENT_LOOPBACK_LISTENER',calls.length===1&&calls[0].expression.expression.getText(sf)==='app'&&calls[0].arguments.length===3&&ts.isStringLiteral(calls[0].arguments[1])&&calls[0].arguments[1].text==='127.0.0.1');
 shape('CURRENT_PORT_GUARD',text.includes('Number.isInteger(port)')&&text.includes('port < 1')&&text.includes('port > 65535'));
 shape('NO_OTHER_EXISTING_STARTUP_FUNCTIONS',!sf.statements.some(ts.isFunctionDeclaration));
 const draft=parse(ts,'index.ts',ENTRY_TEXT),entry=draft.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text==='startReviewedBackend');
 shape('NEW_ENTRY_FUNCTION',!!entry);
 const staticImports=draft.statements.filter(ts.isImportDeclaration);
 shape('NO_STATIC_APP_OR_POOL_IMPORT',!staticImports.some(n=>['./app','./config/db'].includes(n.moduleSpecifier.text)));
 const statements=entry.body.statements;
 shape('VALIDATION_IS_FIRST_ENTRY_STATEMENT',ts.isVariableStatement(statements[0])&&statements[0].getText(draft).includes('reviewedBackendStartup(env,process.env,deploymentMode())'));
 const source=entry.getText(draft),validation=source.indexOf('reviewedBackendStartup('),pool=source.indexOf("import('./config/db')"),attest=source.indexOf('await assertReviewedStartupClient(db)'),application=source.indexOf("import('./app')"),listen=source.indexOf('app.listen(');
 shape('VALIDATE_POOL_ATTEST_APP_LISTEN_ORDER',validation>=0&&pool>validation&&attest>pool&&application>attest&&listen>application);
 shape('BETA_ONLY_PRELISTEN_ATTESTATION',source.includes("if(startup.mode==='PRIVATE_SYNTHETIC_BETA')await assertReviewedStartupClient(db)"));
 shape('CLOSE_POOL_AND_FIXED_FAILURES',source.includes('closePool=()=>db.end()')&&source.includes('await closePool()')&&source.includes("throw new Error('BACKEND_STARTUP_UNCONFIRMED')"));
 shapeCheck=null;
 return {file:'Backend/src/index.ts',text:ENTRY_TEXT,sha256:hash(ENTRY_TEXT),originalSha256:hash(text),kind:'EXPLICIT_ENTRYPOINT_REWRITE_REVIEW_ONLY'};
}
function executable(ts,text,label,extra={}){
 const sf=parse(ts,label,text);
 shape('MOCK_INPUT_HAS_NO_IMPORTS',!nodes(ts,sf,n=>ts.isImportDeclaration(n)||ts.isExportDeclaration(n)||ts.isImportEqualsDeclaration(n)).length);
 shape('MOCK_INPUT_HAS_NO_REQUIRE',!nodes(ts,sf,n=>ts.isCallExpression(n)&&n.expression.getText(sf)==='require').length);
 const out=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},reportDiagnostics:true,fileName:label});
 need(!(out.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'STARTUP_TRANSPILE_FAILED');
 const module={exports:{}},context=vm.createContext({module,exports:module.exports,Buffer,...extra},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(out.outputText,{filename:label}).runInContext(context,{timeout:1500});return module.exports;
}
async function startupMocks(ts){
 let passed=0;
 function run(name,fn){mockCase=name;fn();passed++;console.log('PASS '+name);}
 async function runAsync(name,fn){mockCase=name;await fn();passed++;console.log('PASS '+name);}
 function ok(value){need(value,'STARTUP_MOCK_ASSERTION_FAILED');}
 function denied(fn){let error;try{fn();}catch(e){error=e;}ok(error&&error.message==='BACKEND_STARTUP_CONFIGURATION_REFUSED');}
 const api=executable(ts,POLICY_TEXT,'betaStartupConfig.selected.ts'),validate=api.reviewedBackendStartup;
 need(typeof validate==='function','STARTUP_DECLARATION_REVIEW_REQUIRED');
 const BETA='PRIVATE_SYNTHETIC_BETA',LOCAL='LOCAL_TEST';
 // Public inert fixture strings, NEVER real credentials or deployment settings.
 const fixtureSecret='PUBLIC_MOCK_ONLY_NOT_A_DEPLOYMENT_SIGNING_SECRET_123';
 const fixtureDatabase='postgresql://PUBLIC_MOCK_ONLY/NOT_A_REAL_DATABASE';
 const beta=()=>({e:{PORT:10000,DATABASE_URL:fixtureDatabase,JWT_SECRET:fixtureSecret},v:{PORT:'10000',DATABASE_URL:fixtureDatabase,JWT_SECRET:fixtureSecret,RENDER:'true'},mode:BETA});
 const local=()=>({e:{PORT:4000,DATABASE_URL:'',JWT_SECRET:'change-me-in-production'},v:{},mode:LOCAL});
 const call=f=>validate(f.e,f.v,f.mode);
 run('LOCAL_PORT_AND_LOOPBACK_PRESERVED',()=>{const r=call(local());ok(r.mode===LOCAL&&r.host==='127.0.0.1'&&r.port===4000);});
 run('LOCAL_EXISTING_SECRET_FALLBACK_NOT_MADE_A_BETA_DEFAULT',()=>ok(call(local()).mode===LOCAL));
 for(const port of [0,65536,1.5,NaN])run('LOCAL_INVALID_PORT_'+String(port).replace('.','_'),()=>{const f=local();f.e.PORT=port;denied(()=>call(f));});
 run('LOCAL_PROFILE_REFUSED_ON_RENDER',()=>{const f=local();f.v.RENDER='true';denied(()=>call(f));});
 run('BETA_EXPLICIT_CONFIGURATION_BINDS_ALL_INTERFACES',()=>{const r=call(beta());ok(r.mode===BETA&&r.host==='0.0.0.0'&&r.port===10000);});
 run('BETA_RESULT_CONTAINS_NO_SECRET_OR_DATABASE_CONFIGURATION',()=>{const r=call(beta()),encoded=JSON.stringify(r);ok(Object.isFrozen(r)&&Object.keys(r).sort().join(',')==='host,mode,port'&&!encoded.includes(fixtureSecret)&&!encoded.includes(fixtureDatabase));});
 for(const [name,mutate]of [
  ['MISSING_RENDER_MARKER',f=>{delete f.v.RENDER;}],['WRONG_RENDER_MARKER',f=>{f.v.RENDER='false';}],
  ['TLS_BYPASS',f=>{f.v.NODE_TLS_REJECT_UNAUTHORIZED='0';}],['MISSING_PORT',f=>{delete f.v.PORT;}],
  ['PORT_FALLBACK',f=>{f.v.PORT='';}],['PORT_FLOAT',f=>{f.v.PORT='10000.0';}],['PORT_MISMATCH',f=>{f.v.PORT='10001';}],
  ['PORT_SURROUNDING_WHITESPACE',f=>{f.v.PORT=' 10000 ';}],['MISSING_SIGNING_SECRET',f=>{delete f.v.JWT_SECRET;}],
  ['SIGNING_SECRET_FALLBACK',f=>{delete f.v.JWT_SECRET;f.e.JWT_SECRET='change-me-in-production';}],
  ['KNOWN_PLACEHOLDER',f=>{f.v.JWT_SECRET=f.e.JWT_SECRET='change-me-in-production';}],
  ['SHORT_SIGNING_SECRET',f=>{f.v.JWT_SECRET=f.e.JWT_SECRET='PUBLIC_MOCK_SHORT';}],
  ['REPEATED_CHARACTER_SECRET',f=>{f.v.JWT_SECRET=f.e.JWT_SECRET='X'.repeat(64);}],
  ['WHITESPACE_SECRET',f=>{f.v.JWT_SECRET=f.e.JWT_SECRET=fixtureSecret+' ';}],
  ['OVERLONG_SECRET',f=>{f.v.JWT_SECRET=f.e.JWT_SECRET='PUBLIC_MOCK_ONLY_'.repeat(300);}],
  ['MISMATCHED_EFFECTIVE_SECRET',f=>{f.e.JWT_SECRET='DIFFERENT_PUBLIC_MOCK_ONLY_SIGNING_SECRET_456';}],
  ['MISSING_DATABASE_URL',f=>{delete f.v.DATABASE_URL;}],['EMPTY_DATABASE_URL',f=>{f.e.DATABASE_URL=f.v.DATABASE_URL='';}],
  ['MISMATCHED_DATABASE_URL',f=>{f.e.DATABASE_URL='PUBLIC_MOCK_DIFFERENT';}],
  ['DATABASE_URL_WHITESPACE',f=>{f.e.DATABASE_URL=f.v.DATABASE_URL=fixtureDatabase+' ';}]
 ])run('BETA_REFUSES_'+name,()=>{const f=beta();mutate(f);denied(()=>call(f));});
 for(const mode of ['UNKNOWN','',undefined])run('INVALID_MODE_'+String(mode),()=>{const f=beta();f.mode=mode;denied(()=>call(f));});
 const sf=parse(ts,'index.ts',ENTRY_TEXT),decls=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text==='assertReviewedStartupClient');
 need(decls.length===1,'STARTUP_DECLARATION_REVIEW_REQUIRED');
 const selected=decls[0].getText(sf)+'\nmodule.exports={assertReviewedStartupClient};';
 const BEGIN='BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY',STMT="SET LOCAL statement_timeout='3s'",LOCK="SET LOCAL lock_timeout='1s'";
 function clientFixture(fail){
  const events=[];let attestClient=null;
  const client={async query(sql){events.push(sql);if(fail===sql||(Array.isArray(fail)&&fail.includes(sql)))throw new Error('MOCK_QUERY_FAILURE');return{rows:[],rowCount:0};},release(discard){events.push('RELEASE:'+discard);if(fail==='RELEASE')throw new Error('MOCK_RELEASE_FAILURE');}};
  const database={async connect(){events.push('CONNECT');if(fail==='CONNECT')throw new Error('MOCK_CONNECT_FAILURE');return client;}};
  const scope=async c=>{events.push('ATTEST');attestClient=c;if(fail==='ATTEST'||(Array.isArray(fail)&&fail.includes('ATTEST')))throw new Error('MOCK_SCOPE_FAILURE');};
  const operation=executable(ts,selected,'startup-client.selected.ts',{assertDeploymentScope:scope}).assertReviewedStartupClient;
  return {events,client,database,operation,get attestClient(){return attestClient;}};
 }
 async function checkClient(name,fail,expected,shouldFail){await runAsync(name,async()=>{const f=clientFixture(fail);let error;try{await f.operation(f.database);}catch(e){error=e;}ok(!!error===shouldFail&&JSON.stringify(f.events)===JSON.stringify(expected));if(f.events.includes('ATTEST'))ok(f.attestClient===f.client);});}
 await checkClient('STARTUP_READ_ONLY_ORDER_AND_SAME_CLIENT',null,['CONNECT',BEGIN,STMT,LOCK,'ATTEST','COMMIT','RELEASE:false'],false);
 await checkClient('STARTUP_CONNECT_FAILURE_NO_RELEASE','CONNECT',['CONNECT'],true);
 await checkClient('STARTUP_BEGIN_FAILURE_RELEASE',''+BEGIN,['CONNECT',BEGIN,'RELEASE:false'],true);
 await checkClient('STARTUP_STATEMENT_TIMEOUT_FAILURE_ROLLBACK',STMT,['CONNECT',BEGIN,STMT,'ROLLBACK','RELEASE:false'],true);
 await checkClient('STARTUP_LOCK_TIMEOUT_FAILURE_ROLLBACK',LOCK,['CONNECT',BEGIN,STMT,LOCK,'ROLLBACK','RELEASE:false'],true);
 await checkClient('STARTUP_SCOPE_FAILURE_ROLLBACK','ATTEST',['CONNECT',BEGIN,STMT,LOCK,'ATTEST','ROLLBACK','RELEASE:false'],true);
 await checkClient('STARTUP_COMMIT_FAILURE_ROLLBACK','COMMIT',['CONNECT',BEGIN,STMT,LOCK,'ATTEST','COMMIT','ROLLBACK','RELEASE:false'],true);
 await checkClient('STARTUP_ROLLBACK_FAILURE_DISCARDS',['ATTEST','ROLLBACK'],['CONNECT',BEGIN,STMT,LOCK,'ATTEST','ROLLBACK','RELEASE:true'],true);
 await checkClient('STARTUP_RELEASE_FAILURE_NO_FALSE_SUCCESS','RELEASE',['CONNECT',BEGIN,STMT,LOCK,'ATTEST','COMMIT','RELEASE:false'],true);
 mockCase=null;shapeCheck=null;return {passed,configurationAndSelectedReadOnlyClientMocks:true,realDeploymentModeRoleGateOrPool:false};
}

function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const allowed=new Map(['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY].map(name=>{const f=sourcePath(name).replace(/\\/g,'/');return[key(f),f];}));
 for(const id of overlays.keys())if(!names.has(id)){need(allowed.has(id),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,allowed.get(id));}
 const canonical=file=>names.get(key(file))||file;
 const checkedRead=file=>{
  const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
  if(overlays.has(key(file)))return overlays.get(key(file));if(snapshots.has(key(file)))return snapshots.get(key(file)).text;
  return ts.sys.readFile(file);
 };
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');
 const cfg=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);
 need(!cfg.errors.length&&cfg.fileNames.length>0&&(!cfg.projectReferences||!cfg.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');
 need(cfg.options.module===ts.ModuleKind.CommonJS,'COMMONJS_BACKEND_REVIEW_REQUIRED');
 const options={...cfg.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};
 const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host);
 const realpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
 host.readFile=file=>checkedRead(canonical(file));host.fileExists=file=>overlays.has(key(file))||snapshots.has(key(file))||baseExists(file);
 host.realpath=file=>names.has(key(file))?canonical(file):(realpath?realpath(file):file);
 host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
 host.getSourceFile=(file,target,onError,fresh)=>{
  const id=key(file);if(overlays.has(id)||snapshots.has(id)){
   if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(file),checkedRead(canonical(file)),target,true);cache.set(id,source);return source;}
  const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
  return baseSource(file,target,onError,fresh);
 };
 const roots=cfg.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));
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

// -- STARTUP MAIN --
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA STARTUP: explicit beta configuration and pre-listener scope draft; mocks and compile only.');console.log('PreviewHelperRevision=1_PINNED_TWENTY_FIVE_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_THREE_MODULE_REVIEW';
 const basePath=path.join(reviewRoot,BASE_FOLDER,'shared-throttle-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json');
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('SHARED_THROTTLE_PRODUCER_FIELDS',base.kind==='BETA_SHARED_THROTTLE_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false
  &&base.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===23
  &&summary.kind==='BETA_SHARED_THROTTLE_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false
  &&summary.file==='shared-throttle-integration.review.json'&&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108
  &&summary.totalDraftModules===23&&summary.noEmitTypeChecksPassed===true&&summary.sharedThrottleMockCases===27);
 checkpointCheck=null;
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){
  const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;
  need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const bytes=read(filename,2*1024*1024);total+=bytes.length;
  need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));
 }
 const previousNew=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts'];
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&[...previousNew,POLICY].every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes);
 const configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);
 need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const modules=new Map();
 for(const m of base.sourceModules){
  need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');
  const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||previousNew.includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});
 }
 need(modules.size===23&&!modules.has('Backend/src/index.ts')&&!modules.has('Backend/src/'+POLICY),'CHECKPOINT_MISMATCH');
 stage='EXPLICIT_STARTUP_DRAFT';sourceUnderReview='index.ts';const entry=validateOriginalEntry(ts,snapshots.get(key(sourcePath('index.ts'))).text);
 modules.set(entry.file,{file:entry.file,text:entry.text,sha256:entry.sha256,originalSha256:entry.originalSha256});modules.set('Backend/src/'+POLICY,{file:'Backend/src/'+POLICY,text:POLICY_TEXT,sha256:hash(POLICY_TEXT)});
 need(modules.size===25,'PATCH_PRESERVATION_FAILED');for(const m of base.sourceModules)need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');
 sourceUnderReview=null;shapeCheck=null;
 console.log('PinnedTwentyThreeModuleAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=23');
 console.log('EntrypointDraft=Backend/src/index.ts ExplicitReviewedRewrite=true');console.log('NewStartupValidationModules=1');
 console.log('ValidationBeforePoolAndApplicationImports=PASS');console.log('BetaReadOnlyScopeAttestationBeforeApplicationImportAndListen=PASS');
 console.log('StartupFailureMessagesContainNoRawConfiguration=PASS');console.log('LocalValidPortAndLoopbackPolicyPreserved=PASS');
 console.log('BetaHostSelection=0.0.0.0_AFTER_VALIDATION_AND_SCOPE_ATTESTATION');console.log('BetaProviderMarkerMeaning=ACCIDENTAL_LAUNCH_CHECK_NOT_PROXY_AUTHENTICATION');
 console.log('BetaSecretValidation=EXPLICIT_SOURCE_LENGTH_PLACEHOLDER_AND_FORMAT_NOT_ENTROPY_PROOF');
 console.log('PoolRoleTargetAndCertificateValidation=REUSED_UNCHANGED');console.log('ProxyTrustHealthHandlersPhotoPolicyAndSharedLimits=UNCHANGED');
 stage='PURE_CONFIGURATION_AND_SELECTED_CLIENT_MOCKS';const results=await startupMocks(ts);console.log('StartupMockCasesPassed='+results.passed);
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='TWENTY_FIVE_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=25');console.log('CompilerOutputWritten=false');
 stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-startup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_STARTUP_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  sharedThrottleReviewFolder:BASE_FOLDER,sharedThrottleReviewSha256:BASE_SHA,sourceModules:[...modules.values()],startupEntrypointEdit:{...entry,text:undefined},
  newStartupValidationModule:'Backend/src/'+POLICY,startupMockResults:results,
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:25,startupMocks:'PASS',startupMockCases:results.passed,
   previousMocks:'REFERENCED_NOT_REEXECUTED',actualNodeEntrypointApplicationImportsModeRoleAttestationOrListener:'NOT_RUN',actualLoginMutationsAuthorizationOrConcurrency:'NOT_RUN',securityProof:false},
  additionalScopeWarnings:['Provider marker is not a trusted-proxy guarantee; secret length/format cannot establish entropy',
   'Actual dotenv load, mode implementation, pool, scope gate, TLS/database and runtime deployment were not executed',
   'Existing 15-second pool connection timeout remains; startup query/lock bounds are new read-only transaction statements',
   'Selected entry-point transaction is mocked; main startup import/listen/failure lifecycle is statically reviewed only',
   'Proxy HTTPS and forwarded-host hardening plus ongoing readiness and lifecycle testing remain pending',
   'Existing process-local shared throttle, photo regression, privileges, actor ownership/replay, HTTP and real runtime tests remain pending'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'startup-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_STARTUP_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'startup-integration.review.json',bytes:encoded.length,sha256:hash(encoded),
  sharedThrottleReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:23,totalDraftModules:25,newStartupValidationModules:1,
  startupMockCases:results.passed,noEmitTypeChecksPassed:true,actualNodeEntrypointExecuted:false,selectedStartupDeclarationsExecutedWithMocks:true,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('StartupIntegrationMetadataSHA256='+report.sha256);console.log('BETA_STARTUP_INTEGRATION_PREVIEW_PREPARED');
 console.log('PureConfigAndSelectedReadOnlyStartupTransactionExecutedWithMocks=true');console.log('ActualModeRoleAttestationClientQueriesAndFailureMapping=MOCKED');
 console.log('ActualEntrypointApplicationImportsListenerAndPoolLifecycle=NOT_EXECUTED');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');
 console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('RuntimeAuthenticationAuthorizationReplayAndMutations=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;console.error('BETA_STARTUP_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');});
