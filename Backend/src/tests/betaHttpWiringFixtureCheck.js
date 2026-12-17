// BETA HTTP WIRING FIXTURE — EXISTING TWENTY-SEVEN MODULES, NO SOURCE EDITS.
// Save as Backend/src/tests/betaHttpWiringFixtureCheck.js.
// Syntax-check, then --http-loopback-only. No install or apply mode.
// Unlike earlier no-I/O mocks, this opens two sequential temporary 127.0.0.1
// listeners and sends real HTTP requests FROM THIS COMPUTER ONLY. No internet,
// LAN, Render, Supabase or other remote target is contacted. Dedicated socket
// factory ignores destinations/proxy settings and pins the fixture's loopback port.
// Pins the successful 27-module readiness review, source SQL and 108 file hashes.
// Executes the pinned app.ts WIRING MODULE plus proxy/photo/readiness modules in
// controlled CommonJS contexts. Real installed Express/CORS/Node HTTP are used.
// ALL business-route modules are EXPLICIT empty stubs, NOT actual auth/DB routes.
// In local mode only two accident photo factories return inert stub routers;
// no photo implementation, parser, storage, metadata or upload business code runs.
// Citizen report router is a stub: nested local photo workflow is NOT tested.
// Deployment mode, readiness probe/clock/timers are mocked. No dotenv, actual pool,
// role/scope attestation, bcrypt/JWT or startup/process lifecycle runs.
// Fixture-only transport/404/error responders are NOT changes to the candidate.
// No raw HTTP responses, headers, body values or errors are printed on failure.
// VM organizes trusted pinned source; NOT hostile-code isolation.
// Listeners/agent/monitor are cleaned in finally; source/reviews remain untouched.
// Reads source/review/dependency metadata, no .env/cert reads or output file writes.
// No permission/seed/Git/Render actions. No full photo, auth, business, concurrency,
// deployed TLS/provider-path or lifecycle proof. BetaDeploymentReady stays false.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-readiness-2026-12-05T17-37-05-744Z-03294abc-4867-45ce-be3f-9ca4bedf95aa';
const BASE_SHA='5122e75151622677188e6cb2ae5d35a372de7feec8201b35663d5069eca61242';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','THROTTLE_MOCK_ASSERTION_FAILED','THROTTLE_TRANSPILE_FAILED',
 'THROTTLE_DECLARATION_REVIEW_REQUIRED','STARTUP_SOURCE_REVIEW_REQUIRED','STARTUP_MOCK_ASSERTION_FAILED','STARTUP_TRANSPILE_FAILED','STARTUP_DECLARATION_REVIEW_REQUIRED','PROXY_SOURCE_REVIEW_REQUIRED','PROXY_TRANSPILE_FAILED','PROXY_MOCK_ASSERTION_FAILED','EXPRESS_4_REVIEW_REQUIRED','READINESS_SOURCE_REVIEW_REQUIRED','READINESS_TRANSPILE_FAILED','READINESS_MOCK_ASSERTION_FAILED','HTTP_SOURCE_REVIEW_REQUIRED','HTTP_TRANSPILE_FAILED','HTTP_FIXTURE_ASSERTION_FAILED','HTTP_FIXTURE_TIMEOUT','HTTP_RESPONSE_LIMIT','HTTP_LISTENER_REVIEW_REQUIRED','HTTP_CLEANUP_FAILED','LOOPBACK_HTTP_FAILED','BETA_PHOTO_LOADER_REACHED','HARNESS_MODULE_REFUSED','HTTP_DEPENDENCY_REVIEW_REQUIRED']);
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
// -- LOOPBACK HTTP SPECIFIC FUNCTIONS --
const http=require('node:http'),net=require('node:net');
const EXECUTED=['Backend/src/app.ts','Backend/src/middleware/privateHttpsProxy.ts','Backend/src/services/betaPhotoPolicy.ts','Backend/src/services/betaReadiness.ts'];
const PHOTO_READ='Backend/src/routes/accidentPhotoReadRoutes.ts',PHOTO_UPLOAD='Backend/src/routes/accidentPhotoUploadRoutes.ts';
let listenersOpened=0,listenersClosed=0,httpRequests=0;
function shape(tag,ok){shapeCheck=tag;need(ok,'HTTP_SOURCE_REVIEW_REQUIRED');}
function parse(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function fixture(ts,modules,express,cors,mode){
 const cache=new Map(),timers=new Map();let clock=1000000,probeCalls=0,photoLoads=0,photoHits=0,stubLoads=0,probeFailure=false;
 const appSource=modules.get('Backend/src/app.ts').text,sf=parse(ts,'app.ts',appSource),stubbedRoutes=new Set();
 const resolve=(from,request)=>{
  shape('RELATIVE_REQUIRE_ONLY',typeof request==='string'&&request.startsWith('.')&&!request.includes('\\'));
  const full=path.posix.normalize(path.posix.join(path.posix.dirname(from),request))+'.ts';
  shape('MODULE_STAYS_IN_BACKEND_SOURCE',full.startsWith('Backend/src/')&&!full.includes('/../'));return full;
 };
 for(const n of sf.statements.filter(ts.isImportDeclaration))if(n.moduleSpecifier.text.startsWith('./routes/')){
  const full=resolve('Backend/src/app.ts',n.moduleSpecifier.text);shape('NO_EAGER_PHOTO_IMPORT',!/(photo|evidence)/i.test(full));stubbedRoutes.add(full);
 }
 shape('BUSINESS_ROUTE_STUBS_PRESENT',stubbedRoutes.size>=20);
 function load(name){
  if(cache.has(name))return cache.get(name).exports;
  if([PHOTO_READ,PHOTO_UPLOAD].includes(name)){
   need(mode==='LOCAL_TEST','BETA_PHOTO_LOADER_REACHED');photoLoads++;
   const router=express.Router();router.use((_req,res)=>{photoHits++;res.json({fixtureOnly:true,inertLocalPhotoRouter:true,kind:name===PHOTO_READ?'READ':'UPLOAD'});});
   const module={exports:{__esModule:true,default:router}};cache.set(name,module);return module.exports;
  }
  if(stubbedRoutes.has(name)){
   stubLoads++;const module={exports:{__esModule:true,default:express.Router()}};cache.set(name,module);return module.exports;
  }
  need(EXECUTED.includes(name)&&modules.has(name),'HARNESS_MODULE_REFUSED');
  const text=modules.get(name).text;parse(ts,name,text);
  const output=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true,esModuleInterop:true},reportDiagnostics:true,fileName:name});
  need(!(output.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'HTTP_TRANSPILE_FAILED');
  const module={exports:{}};cache.set(name,module);
  const controlledRequire=request=>{
   if(request==='express')return express;if(request==='cors')return cors;
   if(request.startsWith('.')){
    const full=resolve(name,request);
    if(full==='Backend/src/services/deploymentScope.ts')return{deploymentMode:()=>mode};
    return load(full);
   }
   need(false,'HARNESS_MODULE_REFUSED');
  };
  const context=vm.createContext({module,exports:module.exports,require:controlledRequire,
   Date:{now:()=>clock},setTimeout(fn,delay){const timer={fn,delay,due:clock+delay,unref(){return timer;}};timers.set(timer,timer);return timer;},clearTimeout(timer){timers.delete(timer);}},
   {codeGeneration:{strings:false,wasm:false}});
  new vm.Script(output.outputText,{filename:name+'.fixture.js'}).runInContext(context,{timeout:2000});return module.exports;
 }
 const monitor=load('Backend/src/services/betaReadiness.ts');
 return{mode,load,monitor,timers,get probeCalls(){return probeCalls;},get photoLoads(){return photoLoads;},get photoHits(){return photoHits;},get stubLoads(){return stubLoads;},get clock(){return clock;},setClock(value){clock=value;},setProbeFailure(value){probeFailure=value;},
  async startMonitor(){await monitor.startBetaReadiness(async()=>{probeCalls++;if(probeFailure)throw new Error('INERT_PROBE_FAILURE');});},
  async refresh(){need(timers.size===1,'HTTP_FIXTURE_ASSERTION_FAILED');const timer=[...timers.values()][0];timers.delete(timer);clock=Math.max(clock,timer.due);await timer.fn();},
  app(){
   const app=load('Backend/src/app.ts').default;need(typeof app==='function','HARNESS_MODULE_REFUSED');
   // Fixture-only route, NOT added to candidate source. All real business routers
   // are empty stubs; this observes the unchanged global middleware chain only.
   app.all('/api/v1/__transport_fixture',(req,res)=>res.json({fixtureOnly:true,secure:req.secure===true,forwardedHostPresent:Object.hasOwn(req.headers,'x-forwarded-host'),nativeHostnameMatchesExpected:req.hostname==='native-fixture.invalid',bodyWasParsed:!!req.body&&req.body.fixtureOnly===true}));
   app.use((_req,res)=>{res.status(404).json({fixtureOnly:true,notFound:true});});
   // Fixture-only bounded response. Never log parser errors, request values or stacks.
   app.use((error,_req,res,_next)=>{res.status(error&&error.status===400?400:500).json({fixtureOnly:true,requestRefused:true});});
   return app;
  }};
}
function fixedError(issue){const e=new Error('LOOPBACK_FIXTURE_REFUSED');e.safeIssue=issue;return e;}
async function openServer(app){
 const server=http.createServer(app);let listenerError=false;server.on('error',()=>{listenerError=true;});
 await new Promise((resolve,reject)=>{
  const failed=()=>reject(fixedError('HTTP_LISTENER_REVIEW_REQUIRED'));
  server.once('error',failed);server.listen(0,'127.0.0.1',()=>{server.removeListener('error',failed);resolve();});
 });
 const address=server.address();need(address&&typeof address==='object'&&address.address==='127.0.0.1'&&Number.isInteger(address.port),'HTTP_LISTENER_REVIEW_REQUIRED');listenersOpened++;
 // Dedicated agent: its socket factory is pinned to this loopback server and
 // ignores destination/DNS/proxy configuration. Never use global fetch/agents.
 const agent=new http.Agent({keepAlive:false});agent.createConnection=()=>net.createConnection({host:'127.0.0.1',port:address.port,family:4});
 function request(pathname,options={}){
  need(typeof pathname==='string'&&pathname.startsWith('/')&&!pathname.startsWith('//')&&pathname.length<1000,'HTTP_FIXTURE_ASSERTION_FAILED');
  httpRequests++;
  return new Promise((resolve,reject)=>{
   let done=false,request;const body=options.body;
   const headers={Host:'native-fixture.invalid',Connection:'close',...options.headers};
   if(body!==undefined)headers['Content-Length']=String(Buffer.byteLength(body));
   const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);if(error)reject(fixedError(error));else resolve(result);};
   const timer=setTimeout(()=>{if(request)request.destroy();finish('HTTP_FIXTURE_TIMEOUT');},6000);
   request=http.request({hostname:'127.0.0.1',port:address.port,path:pathname,method:options.method||'GET',headers,agent},response=>{
    const chunks=[];let bytes=0;
    response.on('data',chunk=>{bytes+=chunk.length;if(bytes>65536){response.destroy();request.destroy();finish('HTTP_RESPONSE_LIMIT');return;}chunks.push(chunk);});
    response.on('error',()=>finish('LOOPBACK_HTTP_FAILED'));
    response.on('end',()=>finish(null,{status:response.statusCode,headers:response.headers,text:Buffer.concat(chunks).toString('utf8')}));
   });
   request.on('error',()=>finish('LOOPBACK_HTTP_FAILED'));if(body!==undefined)request.write(body);request.end();
  });
 }
 return{request,get listenerError(){return listenerError;},async close(){agent.destroy();if(server.listening){await new Promise((resolve,reject)=>{server.close(error=>error?reject(fixedError('HTTP_CLEANUP_FAILED')):resolve());if(typeof server.closeAllConnections==='function')server.closeAllConnections();});}need(!server.listening,'HTTP_CLEANUP_FAILED');listenersClosed++;}};
}
async function httpSuite(ts,modules,express,cors){
 let passed=0;
 function ok(value){need(value,'HTTP_FIXTURE_ASSERTION_FAILED');}
 function data(response){let result;try{result=JSON.parse(response.text);}catch{need(false,'HTTP_FIXTURE_ASSERTION_FAILED');}return result;}
 async function run(name,fn){mockCase=name;await fn();passed++;console.log('PASS '+name);}
 const HTTPS={'X-Forwarded-Proto':'https'},PATH='/api/v1/__transport_fixture';
 let f=fixture(ts,modules,express,cors,'PRIVATE_SYNTHETIC_BETA'),server;
 try{
  await f.startMonitor();const app=f.app();ok(f.photoLoads===0&&f.stubLoads>0);server=await openServer(app);
  await run('BETA_HEALTH_WITHOUT_FORWARDING_METADATA_IS_CACHED_200',async()=>{const r=await server.request('/health'),j=data(r);ok(r.status===200&&j.ok===true&&j.service==='police-beta-readiness'&&r.headers['cache-control']==='no-store'&&f.probeCalls===1);});
  await run('BETA_HEALTH_HEAD_HAS_NO_RESPONSE_BODY',async()=>{const r=await server.request('/health',{method:'HEAD'});ok(r.status===200&&r.text===''&&f.probeCalls===1);});
  await run('BETA_HEALTH_QUERY_OVERRIDE_REFUSED',async()=>{const r=await server.request('/health?override=1');ok(r.status===400&&f.probeCalls===1);});
  await run('BETA_HEALTH_DOES_NOT_AUTHORIZE_OTHER_PATHS',async()=>{const r=await server.request('/health/api/v1/__transport_fixture');ok(r.status===403&&f.probeCalls===1);});
  await run('BETA_HEALTH_CASE_AND_TRAILING_SLASH_ARE_NOT_CANONICAL',async()=>{for(const path of ['/HEALTH','/health/'])ok((await server.request(path)).status===404);});
  await run('BETA_HEALTH_STALE_CACHE_IS_IMMEDIATE_503',async()=>{f.setClock(f.clock+8000);const r=await server.request('/health');ok(r.status===503&&data(r).ok===false&&f.probeCalls===1);});
  await run('BETA_HEALTH_RECOVERS_ONLY_AFTER_CONTROLLED_PROBE_SUCCESS',async()=>{await f.refresh();const r=await server.request('/health');ok(r.status===200&&f.probeCalls===2);});
  await run('BETA_API_MISSING_PROTO_REFUSED',async()=>ok((await server.request(PATH)).status===403));
  await run('BETA_API_HTTP_PROTO_REFUSED',async()=>ok((await server.request(PATH,{headers:{'X-Forwarded-Proto':'http'}})).status===403));
  await run('BETA_API_MALFORMED_PROTO_REFUSED',async()=>ok((await server.request(PATH,{headers:{'X-Forwarded-Proto':'probe-not-https'}})).status===400));
  await run('BETA_API_DUPLICATE_PROTO_REFUSED_BY_REAL_NODE_EXPRESS',async()=>ok((await server.request(PATH,{headers:{'X-Forwarded-Proto':['https','http']}})).status===400));
  await run('BETA_API_HTTPS_USES_REAL_SECURE_GETTER',async()=>{const r=await server.request(PATH,{headers:HTTPS}),j=data(r);ok(r.status===200&&j.fixtureOnly===true&&j.secure===true&&j.nativeHostnameMatchesExpected===true);});
  await run('BETA_FORWARDED_HOST_REMOVED_BEFORE_REAL_HOSTNAME_GETTER',async()=>{const r=await server.request(PATH,{headers:{...HTTPS,'X-Forwarded-Host':'probe-client.invalid','X-Forwarded-For':'198.51.100.77'}}),j=data(r);ok(r.status===200&&j.forwardedHostPresent===false&&j.nativeHostnameMatchesExpected===true&&j.secure===true);});
  await run('ORDINARY_HOST_NOT_MISTAKEN_FOR_AUTHENTICATED_ORIGIN',async()=>{const r=await server.request(PATH,{headers:{...HTTPS,Host:'client-host.invalid'}});ok(r.status===200&&data(r).nativeHostnameMatchesExpected===false);});
  await run('BETA_JSON_PARSER_STILL_REJECTS_NONPHOTO_MALFORMED_JSON',async()=>{const r=await server.request(PATH,{method:'POST',headers:{...HTTPS,'Content-Type':'application/json'},body:'{'});ok(r.status===400&&data(r).requestRefused===true);});
  await run('BETA_JSON_PARSER_STILL_HANDLES_NONPHOTO_FIXTURE_BODY',async()=>{const r=await server.request(PATH,{method:'POST',headers:{...HTTPS,'Content-Type':'application/json'},body:'{"fixtureOnly":true}'});ok(r.status===200&&data(r).bodyWasParsed===true);});
  const photos=[['READ','/api/v1/accident-photos/inert-reference'],['UPLOAD','/api/v1/accident-photo-uploads/inert-reference'],['CITIZEN','/api/v1/citizen/reports/inert-reference/photos']];
  for(const [name,path]of photos){
   await run('BETA_'+name+'_PHOTO_GET_IS_GENERIC_503',async()=>{const r=await server.request(path,{headers:HTTPS});ok(r.status===503&&data(r).code==='BETA_PHOTOS_UNAVAILABLE'&&f.photoLoads===0&&f.photoHits===0);});
   await run('BETA_'+name+'_PHOTO_REFUSED_BEFORE_JSON_PARSER',async()=>{const r=await server.request(path,{method:'POST',headers:{...HTTPS,'Content-Type':'application/json'},body:'{'});ok(r.status===503&&data(r).code==='BETA_PHOTOS_UNAVAILABLE'&&f.photoLoads===0);});
  }
  await run('BETA_PHOTO_OPTIONS_REFUSED_BEFORE_CORS',async()=>{const r=await server.request(photos[0][1],{method:'OPTIONS',headers:HTTPS});ok(r.status===503&&data(r).code==='BETA_PHOTOS_UNAVAILABLE'&&r.headers['access-control-allow-origin']===undefined);});
  await run('BETA_NONPHOTO_OPTIONS_STILL_USES_CORS',async()=>{const r=await server.request(PATH,{method:'OPTIONS',headers:HTTPS});ok(r.status===204);});
  await run('BETA_PHOTO_MISSING_PROTO_STILL_REFUSED_BY_INGRESS',async()=>ok((await server.request(photos[0][1])).status===403));
  await run('BETA_MULTIPART_PHOTO_REFUSAL_WITHOUT_PARSER_OR_STORAGE',async()=>{const r=await server.request(photos[1][1],{method:'POST',headers:{...HTTPS,'Content-Type':'multipart/form-data; boundary=INERT'},body:'--INERT--\r\n'});ok(r.status===503&&data(r).code==='BETA_PHOTOS_UNAVAILABLE'&&f.photoLoads===0);});
  await run('BETA_ENCODED_PHOTO_PATHS_NEVER_REACH_LOCAL_LOADERS',async()=>{for(const path of ['/api/v1/citizen/reports/inert%2Fref/photos','/api/v1/citizen/reports/%ZZ/photos','/api/v1/accident-photos%2Finert','/api/v1/%61ccident-photos/inert']){const r=await server.request(path,{headers:HTTPS});ok([400,404,503].includes(r.status));if(r.status===503)ok(data(r).code==='BETA_PHOTOS_UNAVAILABLE');}ok(f.photoLoads===0&&f.photoHits===0);});
  await run('BETA_CACHED_HEALTH_FAILURE_DOES_NOT_BYPASS_API_INGRESS',async()=>{f.setProbeFailure(true);await f.refresh();ok((await server.request('/health')).status===503);ok((await server.request(PATH)).status===403);});
  ok(!server.listenerError&&f.photoLoads===0);console.log('BetaActualPhotoBusinessModulesLoaded=0');
 }finally{f.monitor.stopBetaReadiness();if(server)await server.close();}
 f=fixture(ts,modules,express,cors,'LOCAL_TEST');server=undefined;
 try{
  const app=f.app();ok(f.photoLoads===2&&f.probeCalls===0&&f.timers.size===0);server=await openServer(app);
  await run('LOCAL_ORIGINAL_HEALTH_USES_EXISTING_INGRESS_AND_BODY',async()=>{const r=await server.request('/health'),j=data(r);ok(r.status===200&&j.ok===true&&j.service==='police-app-phase1-backend'&&f.probeCalls===0);});
  await run('LOCAL_HEALTH_MALFORMED_PROTO_STILL_REFUSED',async()=>ok((await server.request('/health',{headers:{'X-Forwarded-Proto':'probe-not-https'}})).status===400));
  await run('LOCAL_HTTP_AND_HTTPS_SECURE_GETTERS_UNCHANGED',async()=>{const a=await server.request(PATH),b=await server.request(PATH,{headers:HTTPS});ok(a.status===200&&data(a).secure===false&&b.status===200&&data(b).secure===true);});
  await run('LOCAL_FIXED_READ_ROUTER_STUB_REACHED',async()=>{const r=await server.request('/api/v1/accident-photos/inert-reference');ok(r.status===200&&data(r).inertLocalPhotoRouter===true&&data(r).kind==='READ');});
  await run('LOCAL_FIXED_UPLOAD_ROUTER_STUB_REACHED_NO_ACTUAL_UPLOAD',async()=>{const r=await server.request('/api/v1/accident-photo-uploads/inert-reference',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:'PUBLIC_INERT_FIXTURE_BYTES'});ok(r.status===200&&data(r).inertLocalPhotoRouter===true&&data(r).kind==='UPLOAD');});
  await run('LOCAL_PHOTO_JSON_ORDER_REMAINS_UNCHANGED',async()=>ok((await server.request('/api/v1/accident-photos/inert-reference',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'})).status===400));
  ok(!server.listenerError&&f.photoLoads===2&&f.probeCalls===0);console.log('LocalPhotoRouterFactories=2_INERT_STUBS_NOT_BUSINESS_IMPLEMENTATIONS');
 }finally{f.monitor.stopBetaReadiness();if(server)await server.close();}
 mockCase=null;shapeCheck=null;return{passed};
}
// -- LOOPBACK HTTP MAIN --
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--http-loopback-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA HTTP WIRING: temporary 127.0.0.1 listeners; stubbed business modules; no database or internet.');console.log('HttpHelperRevision=1_PINNED_TWENTY_SEVEN_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_SEVEN_MODULE_REVIEW';const basePath=path.join(reviewRoot,BASE_FOLDER,'readiness-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json'),sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('READINESS_PRODUCER_FIELDS',base.kind==='BETA_READINESS_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===27
  &&summary.kind==='BETA_READINESS_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false&&summary.file==='readiness-integration.review.json'&&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===27&&summary.noEmitTypeChecksPassed===true&&summary.readinessMockCases===22);
 checkpointCheck=null;stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');const bytes=read(filename,2*1024*1024);total+=bytes.length;need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));}
 const newNames=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts','services/betaStartupConfig.ts','services/betaReadiness.ts'];
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&newNames.every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes);need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');
 const modules=new Map();for(const m of base.sourceModules){need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||newNames.includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});}
 need(modules.size===27&&EXECUTED.every(name=>modules.has(name)),'CHECKPOINT_MISMATCH');
 const expressPath=path.join(BACKEND,'node_modules','express','package.json'),corsPath=path.join(BACKEND,'node_modules','cors','package.json'),expressBytes=read(expressPath,1024*1024),corsBytes=read(corsPath,1024*1024),expressMetadata=json(expressBytes),corsMetadata=json(corsBytes);
 need(expressMetadata.version===base.installedExpressVersion&&/^4\.[0-9]+\.[0-9]+$/.test(expressMetadata.version)&&hash(expressBytes)===base.expressPackageSha256,'EXPRESS_4_REVIEW_REQUIRED');
 need(typeof corsMetadata.version==='string'&&/^2\.[0-9]+\.[0-9]+$/.test(corsMetadata.version),'HTTP_DEPENDENCY_REVIEW_REQUIRED');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');const express=require(path.join(BACKEND,'node_modules','express')),cors=require(path.join(BACKEND,'node_modules','cors'));need(typeof express==='function'&&typeof cors==='function','HTTP_DEPENDENCY_REVIEW_REQUIRED');
 console.log('PinnedTwentySevenModuleReviewAnd108SourceHashes=PASS');console.log('InstalledExpressVersion='+expressMetadata.version);console.log('InstalledCorsVersion='+corsMetadata.version);console.log('BusinessRouteModules=EXPLICIT_EMPTY_STUBS');console.log('CitizenReportRouterAndNestedLocalPhotoWorkflow=STUBBED_NOT_REGRESSION_TESTED');
 stage='TEMPORARY_LOOPBACK_HTTP_FIXTURES';const results=await httpSuite(ts,modules,express,cors);need(listenersOpened===2&&listenersClosed===2,'HTTP_CLEANUP_FAILED');console.log('HttpWiringFixtureCasesPassed='+results.passed);console.log('LoopbackHttpRequestsCompleted='+httpRequests);console.log('TemporaryLoopbackListenersOpened='+listenersOpened);console.log('TemporaryLoopbackListenersClosed='+listenersClosed);
 stage='FINAL_INPUT_RECHECK';for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[expressPath,hash(expressBytes),1024*1024],[corsPath,hash(corsBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('All108SourceHashesAndPinnedReviewStillMatch=PASS');
 console.log('BETA_HTTP_WIRING_FIXTURE_CHECK_PASSED');console.log('PinnedAppWiringProxyPhotoPolicyAndReadinessModulesExecutedInControlledFixture=true');console.log('ActualExpressCorsNodeHttpParsingAndLoopbackDispatchExecuted=true');console.log('ModeMonitorClockTimersAndProbeCallback=MOCKED');console.log('ActualBusinessAuthDatabaseScopeAndPhotoModulesLoaded=false');
 console.log('ActualInternetProviderTlsAndProcessEntrypointLifecycle=NOT_TESTED');console.log('FullLocalPhotoWorkflowRegression=NOT_RUN');console.log('DatabaseConnectionsRequested=false');console.log('InternetLanOrNonLoopbackConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrReviewFilesModified=false');console.log('FilesWritten=false');console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('ActualLoginPermissionsIsolationConcurrencyAndAuthorization=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;console.error('BETA_HTTP_WIRING_FIXTURE_CHECK_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);console.error('TemporaryLoopbackListenersOpened='+listenersOpened);console.error('TemporaryLoopbackListenersClosed='+listenersClosed);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or expose any port.');console.error('Share only status lines; not raw errors, responses, .env, source snippets or review JSON.');});
