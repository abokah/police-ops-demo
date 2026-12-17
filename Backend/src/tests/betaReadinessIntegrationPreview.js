// BETA READINESS INTEGRATION PREVIEW — TWENTY-SEVEN MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaReadinessIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. No install or apply mode.
// Pins the successful 26-module proxy review and all 108 active source hashes.
// Changes only existing index/app draft wiring (six edits), adds one pure
// readiness-monitor module, and reuses the other 24 draft modules unchanged.
// Initial read-only deployment-scope check still precedes app import/listen.
// Monitor uses the existing unchanged pool/transaction, not another pool.
// A health request never starts or waits for a check. It returns cached generic
// readiness, never identity, authorization, roles, secrets or feature readiness.
// Checks schedule 3s after completion, with no overlap in a running monitor.
// Success is usable for less than 8s after completion; failure/staleness is 503.
// Beta GET/HEAD /health is before ingress/CORS/body parsing; API HTTPS and narrow
// trust remain unchanged. Local keeps original health handler/ingress.
// Stop prevents future checks; already-running read-only work can still finish.
// Real startup, SIGTERM/shutdown, HTTP dispatch/provider health and DB privileges
// are NOT tested here. A saturated/hung existing pool can make readiness stale.
// Executes only new pure monitor/selected health handler with MOCK clocks,
// timers, probe callback, app registration and request objects. No real timer,
// pool, actual mode/scope gate, app, dotenv, bcrypt/JWT, SQL, listener or network.
// VM organizes trusted pinned code; it is NOT hostile-code isolation.
// Baseline and 27-module overlay compile in memory with no compiler/source output.
// Writes ONLY two NEW review JSON files outside repo. No .env/cert reads,
// app/probe edits, grants, seeds, Git actions or Render deploy.
// REVIEW FILES CONTAIN SOURCE/SQL LITERALS: do not paste/share the files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-proxy-hardening-2026-12-05T17-25-39-218Z-9e978eba-2e25-4bed-b939-4ad58b2d649d';
const BASE_SHA='a27b2c4b7e5ed446e41446f51ecd211a1ef67b10e2a70b597dd19d9852280a7b';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','THROTTLE_MOCK_ASSERTION_FAILED','THROTTLE_TRANSPILE_FAILED',
 'THROTTLE_DECLARATION_REVIEW_REQUIRED','STARTUP_SOURCE_REVIEW_REQUIRED','STARTUP_MOCK_ASSERTION_FAILED','STARTUP_TRANSPILE_FAILED','STARTUP_DECLARATION_REVIEW_REQUIRED','PROXY_SOURCE_REVIEW_REQUIRED','PROXY_TRANSPILE_FAILED','PROXY_MOCK_ASSERTION_FAILED','EXPRESS_4_REVIEW_REQUIRED','READINESS_SOURCE_REVIEW_REQUIRED','READINESS_TRANSPILE_FAILED','READINESS_MOCK_ASSERTION_FAILED']);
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
// -- READINESS SPECIFIC FUNCTIONS --
const POLICY='services/betaStartupConfig.ts';
const MONITOR='services/betaReadiness.ts';
const MONITOR_TEXT=String.raw`// Read-only cached readiness, never request authorization or client identity.
// A health request never starts or waits for a database check.
import type { Application } from 'express';
const REFRESH_MS=3000,MAX_AGE_MS=8000;
type Monitor={check:()=>Promise<void>;healthy:boolean;lastSuccess:number|undefined;inFlight:boolean;stopped:boolean;timer:NodeJS.Timeout|undefined};
let current:Monitor|undefined;
async function refresh(m:Monitor):Promise<void> {
 if(current!==m||m.stopped||m.inFlight)return;
 m.inFlight=true;
 try {
  await m.check();
  if(current===m&&!m.stopped){m.healthy=true;m.lastSuccess=Date.now();}
 } catch {m.healthy=false;}
 finally {m.inFlight=false;}
}
function schedule(m:Monitor):void {
 if(current!==m||m.stopped)return;
 m.timer=setTimeout(async()=>{
  m.timer=undefined;await refresh(m);schedule(m);
 },REFRESH_MS);
 m.timer.unref();
}
export function betaReadinessAvailable():boolean {
 const m=current;
 if(!m||m.stopped||!m.healthy||m.lastSuccess===undefined)return false;
 const age=Date.now()-m.lastSuccess;
 return age>=0&&age<MAX_AGE_MS;
}
export function stopBetaReadiness():void {
 const m=current;if(!m)return;
 m.stopped=true;m.healthy=false;
 if(m.timer)clearTimeout(m.timer);
 m.timer=undefined;current=undefined;
 // A previously started read-only check can finish; it cannot re-enable this state.
}
export async function startBetaReadiness(check:()=>Promise<void>):Promise<void> {
 if(current||typeof check!=='function')throw new Error('BETA_READINESS_START_REFUSED');
 const m:Monitor={check,healthy:false,lastSuccess:undefined,inFlight:false,stopped:false,timer:undefined};
 current=m;await refresh(m);
 if(current!==m||!betaReadinessAvailable()) {
  if(current===m)stopBetaReadiness();
  throw new Error('BETA_READINESS_INITIAL_CHECK_FAILED');
 }
 schedule(m);
}
export function installBetaReadiness(app:Application,mode:'LOCAL_TEST'|'PRIVATE_SYNTHETIC_BETA'):void {
 if(mode==='LOCAL_TEST')return;
 if(mode!=='PRIVATE_SYNTHETIC_BETA')throw new Error('BETA_READINESS_MODE_REQUIRED');
 // This exact, read-only health handler is deliberately before ingress/JSON.
 // Local mode keeps the original health handler and ingress path unchanged.
 app.get('/health',(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Pragma','no-cache');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','HEAD'].includes(req.method)||req.path!=='/health') {
   res.status(404).json({ok:false});return;
  }
  if(typeof req.originalUrl!=='string'||req.originalUrl.includes('?')) {
   res.status(400).json({ok:false});return;
  }
  const ok=betaReadinessAvailable();
  res.status(ok?200:503).json({ok,service:'police-beta-readiness'});
 });
}
`;
function shape(tag,ok){shapeCheck=tag;need(ok,'READINESS_SOURCE_REVIEW_REQUIRED');}
function parse(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function edit(source,start,end,after,kind){return{start,end,before:source.slice(start,end),after,kind};}
function patch(source,edits){
 const sorted=[...edits].sort((a,b)=>a.start-b.start);let result='',cursor=0;
 for(const e of sorted){need(e.start>=cursor&&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');result+=source.slice(cursor,e.start);e.candidateStart=result.length;result+=e.after;e.candidateEnd=result.length;cursor=e.end;}
 result+=source.slice(cursor);let restored=result;
 for(const e of [...sorted].reverse()){need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);}
 need(restored===source,'PATCH_PRESERVATION_FAILED');return result;
}
function declaration(ts,sf,name){const found=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===name);shape('EXACT_DECLARATION_'+name,found.length===1);return found[0];}
function draftEntry(ts,text){
 const sf=parse(ts,'index.ts',text),imports=sf.statements.filter(ts.isImportDeclaration),edits=[];
 shape('READINESS_NOT_ALREADY_REFERENCED',!text.includes('betaReadiness')&&!text.includes('startBetaReadiness')&&imports.length>0);
 const startupClient=declaration(ts,sf,'assertReviewedStartupClient').getText(sf),entry=declaration(ts,sf,'startReviewedBackend');
 const attest=nodes(ts,entry,n=>ts.isAwaitExpression(n)&&ts.isCallExpression(n.expression)&&n.expression.expression.getText(sf)==='assertReviewedStartupClient');
 shape('ONE_PRIOR_BETA_STARTUP_ATTESTATION',attest.length===1&&attest[0].expression.arguments.length===1&&attest[0].expression.arguments[0].getText(sf)==='db');
 const setters=nodes(ts,entry,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&n.left.getText(sf)==='closePool');
 shape('ONE_PRIOR_POOL_CLEANUP_CALLBACK',setters.length===1&&ts.isArrowFunction(setters[0].right)&&setters[0].right.getText(sf)==='()=>db.end()');
 const errorHooks=nodes(ts,entry,n=>ts.isCallExpression(n)&&n.expression.getText(sf)==='server.on'&&n.arguments.length===2&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==='error');
 shape('ONE_LISTENER_ERROR_HOOK',errorHooks.length===1&&ts.isArrowFunction(errorHooks[0].arguments[1])&&ts.isBlock(errorHooks[0].arguments[1].body));
 edits.push(edit(text,imports.at(-1).end,imports.at(-1).end,"\nimport { startBetaReadiness, stopBetaReadiness } from './services/betaReadiness';",'IMPORT_PURE_READINESS_MONITOR'));
 edits.push(edit(text,attest[0].getStart(sf),attest[0].end,'await startBetaReadiness(()=>assertReviewedStartupClient(db))','INITIAL_ATTEST_AND_BACKGROUND_READ_ONLY_MONITOR'));
 edits.push(edit(text,setters[0].right.getStart(sf),setters[0].right.end,'()=>{stopBetaReadiness();return db.end();}','STOP_MONITOR_BEFORE_EXISTING_POOL_CLEANUP'));
 const body=errorHooks[0].arguments[1].body;
 edits.push(edit(text,body.getStart(sf)+1,body.getStart(sf)+1,'\n   stopBetaReadiness();','STOP_MONITOR_ON_LISTENER_ERROR'));
 const candidate=patch(text,edits),after=parse(ts,'index.ts',candidate),afterEntry=declaration(ts,after,'startReviewedBackend').getText(after);
 shape('READ_ONLY_TRANSACTION_BYTE_IDENTICAL',declaration(ts,after,'assertReviewedStartupClient').getText(after)===startupClient);
 shape('BETA_ONLY_MONITOR_START_BEFORE_APP_AND_LISTEN',afterEntry.includes("if(startup.mode==='PRIVATE_SYNTHETIC_BETA')await startBetaReadiness(()=>assertReviewedStartupClient(db))")&&afterEntry.indexOf('reviewedBackendStartup(')<afterEntry.indexOf('startBetaReadiness(')&&afterEntry.indexOf('startBetaReadiness(')<afterEntry.indexOf("import('./app')")&&afterEntry.indexOf("import('./app')")<afterEntry.indexOf('app.listen('));
 shape('NO_STATIC_POOL_OR_APPLICATION_IMPORT',!after.statements.filter(ts.isImportDeclaration).some(n=>['./config/db','./app'].includes(n.moduleSpecifier.text)));
 shapeCheck=null;return{file:'Backend/src/index.ts',text:candidate,sha256:hash(candidate),priorDraftSha256:hash(text),edits};
}
function draftApp(ts,text){
 const sf=parse(ts,'app.ts',text),imports=sf.statements.filter(ts.isImportDeclaration),edits=[];
 shape('NO_PREVIOUS_READINESS_OR_MODE_BINDING',imports.length>0&&!text.includes('betaReadiness')&&!nodes(ts,sf,n=>ts.isIdentifier(n)&&n.text==='deploymentMode').length);
 const appStatements=sf.statements.filter(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text==='app'&&d.initializer&&ts.isCallExpression(d.initializer)&&d.initializer.expression.getText(sf)==='express'));
 shape('ONE_APP_INITIALIZATION',appStatements.length===1);
 const ingress=nodes(ts,sf,n=>ts.isCallExpression(n)&&n.expression.getText(sf)==='configurePrivateHttpsProxy');shape('ONE_ORIGINAL_INGRESS_SETUP',ingress.length===1&&ingress[0].getStart(sf)>appStatements[0].end);
 edits.push(edit(text,imports.at(-1).end,imports.at(-1).end,"\nimport { deploymentMode } from './services/deploymentScope';\nimport { installBetaReadiness } from './services/betaReadiness';",'IMPORT_READINESS_INSTALLER_AND_EXISTING_MODE'));
 edits.push(edit(text,appStatements[0].end,appStatements[0].end,'\ninstallBetaReadiness(app,deploymentMode());','BETA_ONLY_CACHED_HEALTH_BEFORE_INGRESS'));
 const candidate=patch(text,edits);parse(ts,'app.ts',candidate);
 shape('READINESS_SETUP_PRECEDES_INGRESS',candidate.indexOf('installBetaReadiness(app,deploymentMode());')<candidate.indexOf('configurePrivateHttpsProxy(app);'));
 shape('INGRESS_STILL_PRECEDES_PHOTO_DEFERRAL_AND_BODY_PARSER',candidate.indexOf('configurePrivateHttpsProxy(app);')<candidate.indexOf('installReviewedBetaPhotoDeferral(app);')&&candidate.indexOf('installReviewedBetaPhotoDeferral(app);')<candidate.indexOf('app.use(express.json());'));
 shapeCheck=null;return{file:'Backend/src/app.ts',text:candidate,sha256:hash(candidate),priorDraftSha256:hash(text),edits};
}
function monitorApi(ts,extra){
 const sf=parse(ts,MONITOR,MONITOR_TEXT);
 shape('MONITOR_HAS_ONLY_TYPE_IMPORTS',sf.statements.filter(ts.isImportDeclaration).every(n=>n.importClause&&n.importClause.isTypeOnly));
 const output=ts.transpileModule(MONITOR_TEXT,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},reportDiagnostics:true,fileName:'betaReadiness.ts'});
 need(!(output.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'READINESS_TRANSPILE_FAILED');
 shape('COMPILED_MONITOR_NO_REQUIRE',!nodes(ts,parse(ts,'monitor-selected.js',output.outputText),n=>ts.isCallExpression(n)&&n.expression.getText()==='require').length);
 const module={exports:{}},context=vm.createContext({module,exports:module.exports,...extra},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(output.outputText,{filename:'readiness-mocked.js'}).runInContext(context,{timeout:1500});return module.exports;
}
async function readinessMocks(ts){
 let passed=0;
 function ok(value){need(value,'READINESS_MOCK_ASSERTION_FAILED');}
 async function run(name,fn){mockCase=name;await fn();passed++;console.log('PASS '+name);}
 function fixture(){
  let now=1000000,probes=0,unrefs=0,nextProbe=async()=>{},maxTimers=0;const timers=new Map(),routes=[];
  const api=monitorApi(ts,{Date:{now:()=>now},setTimeout(fn,delay){const timer={fn,delay,due:now+delay,unref(){unrefs++;return timer;}};timers.set(timer,timer);maxTimers=Math.max(maxTimers,timers.size);return timer;},clearTimeout(timer){timers.delete(timer);}});
  const check=async()=>{probes++;return nextProbe();},app={get(path,handler){routes.push({path,handler});return app;}};
  function request(options={}){
   ok(routes.length===1&&routes[0].path==='/health');let status=null,body=null;const headers={};
   const req={method:'GET',path:'/health',originalUrl:'/health',...options};
   for(const name of ['body','headers','secure','ip','citizen','user','socket'])Object.defineProperty(req,name,{get(){throw new Error('HEALTH_MUST_NOT_READ_REQUEST_SECURITY_OR_BODY');}});
   const res={setHeader(k,v){headers[k.toLowerCase()]=v;return res;},status(value){status=value;return res;},json(value){body=value;return res;}};
   const result=routes[0].handler(req,res);ok(result===undefined);return{status,body,headers};
  }
  return{api,app,timers,routes,check,request,setTime(value){now=value;},setProbe(fn){nextProbe=fn;},get now(){return now;},get probes(){return probes;},get unrefs(){return unrefs;},get maxTimers(){return maxTimers;},async start(){return api.startBetaReadiness(check);},fire(){ok(timers.size===1);const t=[...timers.values()][0];timers.delete(t);now=Math.max(now,t.due);return t.fn();}};
 }
 const BETA='PRIVATE_SYNTHETIC_BETA';
 await run('NOT_READY_BEFORE_INITIAL_CHECK',async()=>{const f=fixture();ok(f.api.betaReadinessAvailable()===false&&f.probes===0&&f.timers.size===0);});
 await run('LOCAL_INSTALLER_LEAVES_EXISTING_HEALTH_PATH_UNCHANGED',async()=>{const f=fixture();f.api.installBetaReadiness(f.app,'LOCAL_TEST');ok(f.routes.length===0&&f.probes===0&&f.timers.size===0);});
 await run('INVALID_MODE_INSTALLER_REFUSED',async()=>{const f=fixture();let error;try{f.api.installBetaReadiness(f.app,'UNKNOWN');}catch(e){error=e;}ok(error&&error.message==='BETA_READINESS_MODE_REQUIRED'&&f.routes.length===0);});
 await run('BETA_INSTALLS_ONLY_GET_HEALTH_WITHOUT_STARTING_WORK',async()=>{const f=fixture();f.api.installBetaReadiness(f.app,BETA);ok(f.routes.length===1&&f.routes[0].path==='/health'&&f.probes===0&&f.timers.size===0&&f.request().status===503);});
 await run('INITIAL_SUCCESS_REQUIRED_AND_UNREF_TIMER_CREATED',async()=>{const f=fixture();await f.start();ok(f.probes===1&&f.api.betaReadinessAvailable()===true&&f.timers.size===1&&f.unrefs===1&&[...f.timers.values()][0].delay===3000);f.api.stopBetaReadiness();});
 await run('INITIAL_FAILURE_REFUSES_START_AND_CLEARS_STATE',async()=>{const f=fixture();f.setProbe(async()=>{throw new Error('MOCK_CHECK_FAILURE');});let error;try{await f.start();}catch(e){error=e;}ok(error&&error.message==='BETA_READINESS_INITIAL_CHECK_FAILED'&&f.api.betaReadinessAvailable()===false&&f.timers.size===0&&f.probes===1);});
 await run('DUPLICATE_START_REFUSED_WITHOUT_NEW_CHECK',async()=>{const f=fixture();await f.start();let error;try{await f.start();}catch(e){error=e;}ok(error&&error.message==='BETA_READINESS_START_REFUSED'&&f.probes===1&&f.timers.size===1);f.api.stopBetaReadiness();});
 await run('HEALTH_RESPONSES_NEVER_TRIGGER_OR_AWAIT_CHECKS',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);for(let i=0;i<30;i++){const r=f.request();ok(r.status===200&&r.body.ok===true&&r.body.service==='police-beta-readiness'&&r.headers['cache-control']==='no-store'&&r.headers.pragma==='no-cache'&&r.headers['x-content-type-options']==='nosniff'&&Object.keys(r.body).sort().join(',')==='ok,service');}ok(f.probes===1&&f.timers.size===1);f.api.stopBetaReadiness();});
 await run('HEAD_HANDLER_STATUS_USES_CACHE_NOT_DATABASE',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);ok(f.request({method:'HEAD'}).status===200&&f.probes===1);f.api.stopBetaReadiness();});
 await run('HEALTH_DOES_NOT_READ_HTTPS_AUTH_IP_HEADERS_BODY_OR_SOCKET',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);ok(f.request().status===200&&f.probes===1);f.api.stopBetaReadiness();});
 await run('OTHER_PATH_REFUSED_WITHOUT_CHECK',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);ok(f.request({path:'/api/v1/citizen/security',originalUrl:'/api/v1/citizen/security'}).status===404&&f.probes===1);f.api.stopBetaReadiness();});
 await run('QUERY_OVERRIDE_REFUSED_WITHOUT_CHECK',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);ok(f.request({originalUrl:'/health?override=1'}).status===400&&f.probes===1);f.api.stopBetaReadiness();});
 await run('NON_READ_METHOD_REFUSED_IN_SELECTED_HANDLER',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);ok(f.request({method:'POST'}).status===404&&f.probes===1);f.api.stopBetaReadiness();});
 await run('FRESHNESS_BEFORE_BOUNDARY_ACCEPTED',async()=>{const f=fixture();await f.start();f.setTime(f.now+7999);ok(f.api.betaReadinessAvailable()===true);f.api.stopBetaReadiness();});
 await run('STALE_AT_BOUNDARY_FAILS_WITHOUT_NEW_QUERY',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);f.setTime(f.now+8000);ok(f.api.betaReadinessAvailable()===false&&f.request().status===503&&f.probes===1);f.api.stopBetaReadiness();});
 await run('BACKWARDS_CLOCK_REFUSES_CACHED_SUCCESS',async()=>{const f=fixture();await f.start();f.setTime(f.now-1);ok(f.api.betaReadinessAvailable()===false);f.api.stopBetaReadiness();});
 await run('PERIODIC_SUCCESS_REFRESHES_ONE_TIMER',async()=>{const f=fixture();await f.start();await f.fire();ok(f.probes===2&&f.api.betaReadinessAvailable()===true&&f.timers.size===1&&f.maxTimers===1);f.api.stopBetaReadiness();});
 await run('PERIODIC_FAILURE_FAILS_CLOSED_WITH_RECOVERY_AFTER_SUCCESS',async()=>{const f=fixture();await f.start();f.setProbe(async()=>{throw new Error('MOCK_CHECK_FAILURE');});await f.fire();ok(f.probes===2&&f.api.betaReadinessAvailable()===false&&f.timers.size===1);f.setProbe(async()=>{});await f.fire();ok(f.probes===3&&f.api.betaReadinessAvailable()===true&&f.timers.size===1);f.api.stopBetaReadiness();});
 await run('PENDING_CHECK_NO_OVERLAP_AND_STALE_HEALTH_IS_IMMEDIATE',async()=>{const f=fixture();await f.start();f.api.installBetaReadiness(f.app,BETA);let resolve;f.setProbe(()=>new Promise(r=>{resolve=r;}));const pending=f.fire();ok(typeof resolve==='function'&&f.probes===2&&f.timers.size===0);f.setTime(f.now+8000);ok(f.request().status===503&&f.probes===2&&f.timers.size===0);resolve();await pending;ok(f.api.betaReadinessAvailable()===true&&f.timers.size===1&&f.maxTimers===1);f.api.stopBetaReadiness();});
 await run('STOP_CLEARS_TIMER_AND_READINESS_IDEMPOTENTLY',async()=>{const f=fixture();await f.start();f.api.stopBetaReadiness();f.api.stopBetaReadiness();ok(f.api.betaReadinessAvailable()===false&&f.timers.size===0&&f.probes===1);});
 await run('STOP_DURING_PENDING_CHECK_CANNOT_REENABLE_OR_RESCHEDULE',async()=>{const f=fixture();await f.start();let resolve;f.setProbe(()=>new Promise(r=>{resolve=r;}));const pending=f.fire();ok(typeof resolve==='function');f.api.stopBetaReadiness();resolve();await pending;ok(f.api.betaReadinessAvailable()===false&&f.timers.size===0);});
 await run('STOP_DURING_INITIAL_CHECK_REFUSES_START',async()=>{const f=fixture();let resolve;f.setProbe(()=>new Promise(r=>{resolve=r;}));const started=f.start();ok(typeof resolve==='function');f.api.stopBetaReadiness();resolve();let error;try{await started;}catch(e){error=e;}ok(error&&error.message==='BETA_READINESS_INITIAL_CHECK_FAILED'&&f.api.betaReadinessAvailable()===false&&f.timers.size===0);});
 mockCase=null;shapeCheck=null;return{passed,clockTimersProbeAndAppRegistration:'MOCKED',actualHttpDatabaseOrScopeGate:false};
}

function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const allowed=new Map(['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY,MONITOR].map(name=>{const f=sourcePath(name).replace(/\\/g,'/');return[key(f),f];}));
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



// -- READINESS MAIN --
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA READINESS: mocked monitor and cached health-handler draft, no application or database execution.');console.log('PreviewHelperRevision=1_PINNED_TWENTY_SEVEN_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_SIX_MODULE_REVIEW';const basePath=path.join(reviewRoot,BASE_FOLDER,'proxy-hardening-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json'),sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('PROXY_PRODUCER_FIELDS',base.kind==='BETA_PROXY_HARDENING_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA
  &&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===26
  &&summary.kind==='BETA_PROXY_HARDENING_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false&&summary.file==='proxy-hardening-integration.review.json'
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===26&&summary.noEmitTypeChecksPassed===true&&summary.proxyHardeningMockCases===30&&summary.secureReadWriteAstSelfTests===14);
 checkpointCheck=null;stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const bytes=read(filename,2*1024*1024);total+=bytes.length;need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));}
 const previousNew=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY];
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&[...previousNew,MONITOR].every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);
 need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');const modules=new Map();
 for(const m of base.sourceModules){need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||previousNew.includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});}
 need(modules.size===26&&modules.has('Backend/src/index.ts')&&modules.has('Backend/src/app.ts')&&!modules.has('Backend/src/'+MONITOR),'CHECKPOINT_MISMATCH');
 stage='TWO_EXISTING_DRAFT_WIRING_CHANGES';const changes=[];
 for(const [name,draft]of [['index.ts',draftEntry],['app.ts',draftApp]]){sourceUnderReview=name;const file='Backend/src/'+name,prior=modules.get(file),result=draft(ts,prior.text);changes.push(result);modules.set(file,{...prior,text:result.text,sha256:result.sha256});}
 modules.set('Backend/src/'+MONITOR,{file:'Backend/src/'+MONITOR,text:MONITOR_TEXT,sha256:hash(MONITOR_TEXT)});need(modules.size===27&&changes.reduce((n,r)=>n+r.edits.length,0)===6,'PATCH_PRESERVATION_FAILED');
 for(const m of base.sourceModules)if(!['Backend/src/index.ts','Backend/src/app.ts'].includes(m.file))need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');sourceUnderReview=null;shapeCheck=null;
 console.log('PinnedTwentySixModuleAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=24');for(const r of changes)console.log('ReadinessWiringDraft='+r.file+' Edits='+r.edits.length);
 console.log('AllBytesOutsideSixReadinessWiringEditsPreserved=PASS');console.log('OriginalStartupReadOnlyTransaction=BYTE_IDENTICAL');console.log('ExistingPoolCountLimitsAndTlsOptions=UNCHANGED');console.log('NoNewDatabasePool=true');
 console.log('InitialSuccessfulCheckBeforeAppImportAndListen=PASS');console.log('BetaOnlyCachedHealthBeforeIngressCorsAndJson=PASS');console.log('ApplicationApiHttpsAndNarrowTrustRules=UNCHANGED');
 console.log('LocalOriginalHealthHandlerAndIngress=UNCHANGED');console.log('HealthResponseDatabaseWork=NONE');console.log('MonitorRefreshDelayMs=3000_AFTER_PREVIOUS_CHECK_COMPLETES');console.log('PositiveCacheMaximumAgeMs=8000_AFTER_LAST_SUCCESS_COMPLETES');
 stage='MOCK_CLOCK_TIMERS_PROBE_AND_HEALTH_HANDLER';const results=await readinessMocks(ts);console.log('ReadinessMockCasesPassed='+results.passed);
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='TWENTY_SEVEN_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');console.log('InMemoryDraftModulesTypeChecked=27');console.log('CompilerOutputWritten=false');stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');const name='beta-readiness-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_READINESS_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,proxyHardeningReviewFolder:BASE_FOLDER,proxyHardeningReviewSha256:BASE_SHA,sourceModules:[...modules.values()],readinessWiringEdits:changes.map(r=>({...r,text:undefined})),newReadinessModule:'Backend/src/'+MONITOR,readinessMockResults:results,
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:27,readinessMocks:'PASS',readinessMockCases:results.passed,previousMocks:'REFERENCED_NOT_REEXECUTED',actualAppStartupDbScopeGateProcessLifecycleOrHttp:'NOT_RUN',securityProof:false},
  additionalScopeWarnings:['Readiness is a cached deployment-scope signal, never request authorization or complete business/privilege readiness',
   'A successful result can remain positive for less than 8 seconds after check completion; a failed check invalidates it immediately',
   'Checks share the unchanged existing pool and read-only startup transaction; pool saturation or hanging work can make readiness stale/503',
   'Checks schedule 3 seconds after completion, with no overlapping checks in a running monitor; HTTP requests never start checks',
   'Stop cancels future scheduling, not an already running read-only query; late work cannot re-enable the stopped state',
   'Listener/import cleanup stops the monitor; complete real SIGTERM/shutdown and in-flight transaction behavior remain untested',
   'Exact beta GET/HEAD health is deliberately before ingress; all API paths keep the hardened HTTPS/peer checks',
   'Clock, timer, pool callback, app registration and health requests are mocked, not real HTTP/Express dispatch or provider health checks',
   'Real runtime login/roles/grants, feature checks, ownership/replay, mutations, concurrency, raw logging and photo regressions remain pending'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'readiness-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_READINESS_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'readiness-integration.review.json',bytes:encoded.length,sha256:hash(encoded),proxyHardeningReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,
  sourceFilesVerified:108,reusedModuleCount:24,totalDraftModules:27,wiringEditCount:6,newReadinessModules:1,readinessMockCases:results.passed,noEmitTypeChecksPassed:true,actualApplicationCodeExecuted:false,selectedMonitorAndHealthDeclarationsExecutedWithMocks:true,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('ReadinessIntegrationMetadataSHA256='+report.sha256);console.log('BETA_READINESS_INTEGRATION_PREVIEW_PREPARED');console.log('NewMonitorAndSelectedHealthHandlerExecutedWithMocks=true');console.log('ActualClockTimersProbeCallbackAppDispatchAndScopeAttestation=MOCKED');
 console.log('ActualAppStartupHttpListenerPoolAndProcessLifecycle=NOT_EXECUTED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('RuntimeAuthenticationAuthorizationReplayAndMutations=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;console.error('BETA_READINESS_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');});
