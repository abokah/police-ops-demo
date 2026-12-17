// BETA ROUTE SCOPE MOCKS — SIX TRUSTED SELECTED DECLARATIONS ONLY.
// Save as Backend/src/tests/betaRouteScopeMockCheck.js.
// Syntax-check, then --mock-routes-no-io. NO apply/install/database/write mode.
// Pins the successful 18-module review and all 108 current source byte hashes.
// Loads local TypeScript 5.9.3 to extract/transpile ONLY the citizen gate arrow
// and five dispatch support declarations. Never imports complete app modules,
// prior helpers, pg, Express, JWT, bcrypt, dotenv or actual deploymentScope code.
// The real reviewed assertDeploymentScope is REPLACED with a controlled stub:
// these tests do NOT validate deployment identity/role/flags or database state.
//
// Fake client accepts ONLY fixed scope/actor SELECTs and transaction-control
// strings. No SQL, network, business writes, real accounts/records/tokens exist.
// Dispatch write() is called ONLY with an in-memory no-SQL work callback.
// Tests local/beta gate branches, current mocked actor, refusal propagation,
// client ownership/release, BEGIN/timeout/guard/actor/work/COMMIT ordering,
// rollback and cleanup failures. Real middleware authentication, route business
// handlers, database permissions/locking/isolation/replay and HTTP NOT tested.
// The VM organizes trusted pinned code; it is NOT a hostile-code sandbox.
// No environment/certificate FILE reads, source writes or new review files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-route-scope-2026-12-05T15-21-58-054Z-772d3d9c-ca06-4486-9133-0a214b99724b';
const SHA='fa3127589c6177809fb8752c469c9bb17d4b333329985a0f736bcff7abc4cb81';
const OP_SHA='ff378f394282f5d78b46954010a94b941dba60ae0ec8c2f1f1f6666f0a44ff43';
const COVERAGE_SHA='f767279a7032b9bd220f7ab1d61b956bab6a1f2b83c5c010531190f78760795f';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const LOCAL='police_app_rebuild_012_test';
// Synthetic IDs below are inert mock labels, not accounts, tokens or passwords.
const ACTOR='22222222-2222-4222-8222-222222222222';
const CITIZEN_SQL='SELECT id,current_database() AS database_name FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE';
const META_SQL='SELECT current_database() AS name';
const ACTOR_SQL='SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE';
const TX=new Map([['BEGIN ISOLATION LEVEL READ COMMITTED','BEGIN'],["SET LOCAL statement_timeout='8s'",'STATEMENT_TIMEOUT'],
 ["SET LOCAL lock_timeout='3s'",'LOCK_TIMEOUT'],['COMMIT','COMMIT'],['ROLLBACK','ROLLBACK']]);
let stage='INPUT',currentCase=null,passed=0,sourceUnderReview=null;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','DECLARATION_REVIEW_REQUIRED',
 'MOCK_ASSERTION_FAILED','MOCK_TRANSPILE_FAILED','MOCK_IMPORT_REFUSED','MOCK_QUERY_NOT_ALLOWLISTED','TYPESCRIPT_593_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('MOCK_CHECK_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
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
  const after=fs.fstatSync(fd);
  need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
  return Buffer.from(data.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function discover(){
 const result=[];
 const walk=dir=>{
  plain(dir);
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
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
function sourceFile(ts,file,text){const sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);need(!sf.parseDiagnostics.length,'DECLARATION_REVIEW_REQUIRED');return sf;}
function selectedSources(ts,modules){
 const citizen=modules.get('Backend/src/routes/citizenReportRoutes.ts');
 const dispatch=modules.get('Backend/src/routes/dispatchOperationsRoutes.ts');
 need(citizen&&dispatch,'DECLARATION_REVIEW_REQUIRED');
 const c=sourceFile(ts,'citizenReportRoutes.ts',citizen.text),d=sourceFile(ts,'dispatchOperationsRoutes.ts',dispatch.text);
 const gates=nodes(ts,c,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText(c)==='router'
  &&n.expression.name.text==='use'&&n.arguments.length===1&&ts.isArrowFunction(n.arguments[0])&&n.arguments[0].modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword));
 need(gates.length===1,'DECLARATION_REVIEW_REQUIRED');
 const arrow=gates[0].arguments[0];
 const citizenQueries=nodes(ts,arrow,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');
 need(citizenQueries.length===1&&ts.isStringLiteral(citizenQueries[0].arguments[0])&&citizenQueries[0].arguments[0].text===CITIZEN_SQL,'DECLARATION_REVIEW_REQUIRED');
 const selected=[];
 const error=d.statements.filter(n=>ts.isClassDeclaration(n)&&n.name?.text==='Refused');need(error.length===1,'DECLARATION_REVIEW_REQUIRED');selected.push(error[0].getText(d));
 for(const name of ['need','testDatabase','write','requireReviewedDispatchRouteDeployment']){
  const found=d.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);need(found.length===1,'DECLARATION_REVIEW_REQUIRED');selected.push(found[0].getText(d));
 }
 const combined=selected.join('\n')+'\nconst selectedCitizenGate='+arrow.getText(c)+';\nglobalThis.selectedRoutes={citizenGate:selectedCitizenGate,testDatabase,write};\n';
 const sf=sourceFile(ts,'selected.ts',combined);
 need(!nodes(ts,sf,n=>ts.isImportDeclaration(n)||ts.isExportDeclaration(n)
  ||(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&['require','eval'].includes(n.expression.text))))).length,'MOCK_IMPORT_REFUSED');
 const output=ts.transpileModule(combined,{fileName:'selected-route-guards.ts',reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,sourceMap:false,inlineSourceMap:false,importHelpers:false}});
 need(!(output.diagnostics||[]).some(e=>e.category===ts.DiagnosticCategory.Error),'MOCK_TRANSPILE_FAILED');
 return output.outputText;
}
function expect(value){need(value,'MOCK_ASSERTION_FAILED');}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fault=()=>new Error('INERT_MOCK_FAILURE');
function fixture(compiled,options={}){
 const o={mode:'LOCAL_TEST',...options},events=[],releases=[],queries=[],scopeClients=[];
 const state={events,releases,queries,scopeClients,connects:0,work:0,next:0,status:200,body:null,headers:{}};
 const dbName=o.mode==='LOCAL_TEST'?LOCAL:'postgres';
 const rows=count=>Array.from({length:count},()=>({id:ACTOR}));
 const c={
  async query(sql,args){
   let kind;
   if(TX.has(sql)){kind=TX.get(sql);expect(args===undefined);}
   else if(sql===CITIZEN_SQL){kind='CITIZEN_METADATA';expect(same(args,[ACTOR]));}
   else if(sql===META_SQL){kind='DISPATCH_METADATA';expect(args===undefined);}
   else if(sql===ACTOR_SQL){kind='ACTOR';expect(same(args,[ACTOR,'ADMIN']));}
   else{state.unexpectedQuery=true;need(false,'MOCK_QUERY_NOT_ALLOWLISTED');}
   events.push(kind);queries.push({kind,args});
   if(o.failAt===kind||(kind==='ROLLBACK'&&o.rollbackFail))throw fault();
   if(kind==='CITIZEN_METADATA'){
    const count=o.metadataRows??1;
    return {rowCount:count,rows:rows(o.emptyCitizenRows?0:count).map(r=>({...r,database_name:o.wrongDatabase?'not_the_reviewed_database':dbName}))};
   }
   if(kind==='DISPATCH_METADATA')return {rowCount:o.metadataRows??1,rows:rows(o.metadataRows??1).map(r=>({name:o.wrongDatabase?'not_the_reviewed_database':dbName}))};
   if(kind==='ACTOR')return {rowCount:o.actorRows??1,rows:rows(o.actorRows??1)};
   return {rowCount:null,rows:[]};
  },
  release(discard){events.push('RELEASE');releases.push(discard);if(o.releaseFail)throw fault();}
 };
 const db={async connect(){events.push('CONNECT');state.connects++;if(o.connectFail)throw fault();return c;},
  query(){state.unexpectedQuery=true;need(false,'MOCK_QUERY_NOT_ALLOWLISTED');}};
 const assertDeploymentScope=async client=>{
  expect(client===c);events.push('SCOPE');scopeClients.push(client);if(o.scopeFail)throw fault();
  return Object.freeze({mode:o.mode,databaseName:dbName,backupTestsEnabled:false,photosEnabled:false});
 };
 const context=vm.createContext({db,assertDeploymentScope},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(compiled,{filename:'trusted-selected-route-mocks.js',displayErrors:false}).runInContext(context,{timeout:1000,displayErrors:false});
 const api=context.selectedRoutes;expect(api&&typeof api.citizenGate==='function'&&typeof api.testDatabase==='function'&&typeof api.write==='function');
 const res={setHeader(name,value){state.headers[name]=value;return res;},status(value){state.status=value;return res;},json(body){state.body=body;return res;}};
 const next=()=>{events.push('NEXT');state.next++;};
 const work=async client=>{expect(client===c);events.push('WORK');state.work++;if(o.workFail)throw fault();return 'INERT_READ_ONLY_CALLBACK_RESULT';};
 return {api,state,c,res,next,work,o};
}
async function rejection(work){let error;try{await work();}catch(e){error=e;}expect(error);if(error&&SAFE.has(error.safeIssue))throw error;return error;}
async function citizenCase(compiled,options,expected){
 const f=fixture(compiled,options),req=options.noCitizen?{}:{citizen:{citizenId:ACTOR}};
 await f.api.citizenGate(req,f.res,f.next);
 const s=f.state;expect(s.status===expected.status&&s.next===(expected.next??0)&&s.connects===(expected.connects??1));
 expect(s.releases.length===(expected.releases??1)&&!s.unexpectedQuery&&s.work===0);
 expect(s.headers['Cache-Control']==='private, no-store'&&s.headers.Vary==='Authorization');
 if(expected.events)expect(same(s.events,expected.events));
 if(expected.message)expect(s.body&&s.body.message===expected.message);
 if(s.scopeClients.length)expect(s.scopeClients.every(client=>client===f.c));
}
async function dispatchCase(compiled,options,expected){
 const f=fixture(compiled,options),call=()=>options.callerOwned?f.api.testDatabase(f.c):f.api.testDatabase();
 if(expected.reject){const e=await rejection(call);if(expected.status!==undefined)expect(e.status===expected.status);}
 else await call();
 const s=f.state;expect(s.connects===(expected.connects??(options.callerOwned?0:1))&&s.releases.length===(expected.releases??(options.callerOwned?0:1)));
 expect(!s.unexpectedQuery&&s.work===0&&s.next===0);if(expected.events)expect(same(s.events,expected.events));
 if(options.callerOwned)expect(!s.events.includes('RELEASE')&&!s.events.includes('CONNECT'));
}
async function writeCase(compiled,options,expected){
 const f=fixture(compiled,options),call=()=>f.api.write(ACTOR,f.work);let result;
 if(expected.reject){const e=await rejection(call);if(expected.status!==undefined)expect(e.status===expected.status);if(expected.message)expect(e.publicMessage===expected.message);}
 else{result=await call();expect(result==='INERT_READ_ONLY_CALLBACK_RESULT');}
 const s=f.state;expect(s.connects===1&&s.work===(expected.work??0)&&s.releases.length===(expected.releases??1)&&!s.unexpectedQuery);
 if(expected.events)expect(same(s.events,expected.events));
 if(s.releases.length&&!options.releaseFail)expect(s.releases[0]===(expected.discard??false));
 expect(s.scopeClients.length<=1&&s.scopeClients.every(client=>client===f.c));
}
async function tests(compiled){
 const cases=[];
 const add=(name,work)=>cases.push({name,work});
 const C=(name,o,e)=>add('CITIZEN_'+name,()=>citizenCase(compiled,o,e));
 const D=(name,o,e)=>add('DISPATCH_GUARD_'+name,()=>dispatchCase(compiled,o,e));
 const W=(name,o,e)=>add('DISPATCH_WRITE_'+name,()=>writeCase(compiled,o,e));
 C('NO_AUTHENTICATED_ACTOR_NO_CONNECT',{noCitizen:true},{status:401,connects:0,releases:0,events:[],message:'Citizen login required.'});
 for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])C(mode+'_SAME_CLIENT_RELEASE_BEFORE_NEXT',{mode},{status:200,next:1,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE','NEXT']});
 C('SCOPE_REFUSED_BEFORE_ACCOUNT_QUERY',{scopeFail:true},{status:503,events:['CONNECT','SCOPE','RELEASE'],message:'Citizen session could not be checked.'});
 C('CONNECT_FAILURE',{connectFail:true},{status:503,releases:0,events:['CONNECT']});
 C('ACCOUNT_QUERY_FAILURE_RELEASED',{failAt:'CITIZEN_METADATA'},{status:503,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE']});
 C('NO_ACTIVE_ACCOUNT',{metadataRows:0},{status:403,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE'],message:'Active citizen login required.'});
 C('MULTIPLE_ACCOUNT_ROWS_REFUSED',{metadataRows:2},{status:403,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE']});
 C('DATABASE_METADATA_MISMATCH',{wrongDatabase:true},{status:503,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE']});
 C('RELEASE_FAILURE_DOES_NOT_CALL_NEXT',{releaseFail:true},{status:503,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE']});
 C('MALFORMED_ACCOUNT_RESULT_REFUSED',{emptyCitizenRows:true},{status:503,events:['CONNECT','SCOPE','CITIZEN_METADATA','RELEASE']});
 for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])D(mode+'_BORROWED_CLIENT_SUCCESS',{mode},{events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 D('CALLER_CLIENT_NOT_ACQUIRED_OR_RELEASED',{callerOwned:true},{events:['SCOPE','DISPATCH_METADATA']});
 D('CONNECT_FAILURE',{connectFail:true},{reject:true,releases:0,events:['CONNECT']});
 D('SCOPE_REFUSAL_BORROWED',{scopeFail:true},{reject:true,status:503,events:['CONNECT','SCOPE','RELEASE']});
 D('SCOPE_REFUSAL_CALLER_OWNED',{scopeFail:true,callerOwned:true},{reject:true,status:503,events:['SCOPE']});
 D('METADATA_FAILURE_BORROWED',{failAt:'DISPATCH_METADATA'},{reject:true,events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 D('METADATA_FAILURE_CALLER_OWNED',{failAt:'DISPATCH_METADATA',callerOwned:true},{reject:true,events:['SCOPE','DISPATCH_METADATA']});
 D('DATABASE_MISMATCH_BORROWED',{wrongDatabase:true},{reject:true,status:503,events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 D('DATABASE_MISMATCH_CALLER_OWNED',{wrongDatabase:true,callerOwned:true},{reject:true,status:503,events:['SCOPE','DISPATCH_METADATA']});
 D('NO_METADATA_ROW',{metadataRows:0},{reject:true,status:503,events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 D('MULTIPLE_METADATA_ROWS',{metadataRows:2},{reject:true,status:503,events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 D('BORROWED_CLIENT_RELEASE_FAILURE',{releaseFail:true},{reject:true,events:['CONNECT','SCOPE','DISPATCH_METADATA','RELEASE']});
 const prefix=['CONNECT','BEGIN','STATEMENT_TIMEOUT','LOCK_TIMEOUT'];
 const checked=[...prefix,'SCOPE','DISPATCH_METADATA','ACTOR'];
 for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])W(mode+'_ORDER_AND_SAME_CLIENT',{mode},{work:1,events:[...checked,'WORK','COMMIT','RELEASE']});
 W('CONNECT_FAILURE',{connectFail:true},{reject:true,releases:0,events:['CONNECT']});
 W('BEGIN_FAILURE_NO_ROLLBACK',{failAt:'BEGIN'},{reject:true,events:['CONNECT','BEGIN','RELEASE']});
 W('STATEMENT_TIMEOUT_FAILURE',{failAt:'STATEMENT_TIMEOUT'},{reject:true,events:['CONNECT','BEGIN','STATEMENT_TIMEOUT','ROLLBACK','RELEASE']});
 W('LOCK_TIMEOUT_FAILURE',{failAt:'LOCK_TIMEOUT'},{reject:true,events:[...prefix,'ROLLBACK','RELEASE']});
 W('SCOPE_REFUSAL_BEFORE_ACTOR_AND_WORK',{scopeFail:true},{reject:true,status:503,events:[...prefix,'SCOPE','ROLLBACK','RELEASE']});
 W('METADATA_QUERY_FAILURE',{failAt:'DISPATCH_METADATA'},{reject:true,events:[...prefix,'SCOPE','DISPATCH_METADATA','ROLLBACK','RELEASE']});
 W('NO_METADATA_ROW',{metadataRows:0},{reject:true,status:503,events:[...prefix,'SCOPE','DISPATCH_METADATA','ROLLBACK','RELEASE']});
 W('MULTIPLE_METADATA_ROWS',{metadataRows:2},{reject:true,status:503,events:[...prefix,'SCOPE','DISPATCH_METADATA','ROLLBACK','RELEASE']});
 W('DATABASE_MISMATCH',{wrongDatabase:true},{reject:true,status:503,events:[...prefix,'SCOPE','DISPATCH_METADATA','ROLLBACK','RELEASE']});
 W('ADMIN_QUERY_FAILURE',{failAt:'ACTOR'},{reject:true,events:[...checked,'ROLLBACK','RELEASE']});
 W('CURRENT_ADMIN_MISSING',{actorRows:0},{reject:true,status:403,events:[...checked,'ROLLBACK','RELEASE']});
 W('MULTIPLE_ADMIN_ROWS_REFUSED',{actorRows:2},{reject:true,status:403,events:[...checked,'ROLLBACK','RELEASE']});
 W('READ_ONLY_WORK_FAILURE',{workFail:true},{reject:true,work:1,events:[...checked,'WORK','ROLLBACK','RELEASE']});
 W('COMMIT_FAILURE_ATTEMPTS_ROLLBACK',{failAt:'COMMIT'},{reject:true,work:1,events:[...checked,'WORK','COMMIT','ROLLBACK','RELEASE']});
 const cleanup='Transaction cleanup could not be confirmed. Do not retry automatically.';
 W('SCOPE_FAILURE_ROLLBACK_FAILURE_DISCARDS',{scopeFail:true,rollbackFail:true},{reject:true,status:503,discard:true,message:cleanup,events:[...prefix,'SCOPE','ROLLBACK','RELEASE']});
 W('WORK_FAILURE_ROLLBACK_FAILURE_DISCARDS',{workFail:true,rollbackFail:true},{reject:true,status:503,discard:true,work:1,message:cleanup,events:[...checked,'WORK','ROLLBACK','RELEASE']});
 W('RELEASE_FAILURE_AFTER_COMMIT_NO_FALSE_SUCCESS',{releaseFail:true},{reject:true,work:1,events:[...checked,'WORK','COMMIT','RELEASE']});
 W('RELEASE_FAILURE_AFTER_SCOPE_REFUSAL',{scopeFail:true,releaseFail:true},{reject:true,events:[...prefix,'SCOPE','ROLLBACK','RELEASE']});
 console.log('PlannedRouteMockCases='+cases.length);
 for(const t of cases){currentCase=t.name;await t.work();passed++;console.log('PASS '+t.name);}
 currentCase=null;
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--mock-routes-no-io','EXPLICIT_MODE_REQUIRED');
 console.log('BETA ROUTE SCOPE MOCKS: selected gates and cleanup with fake clients only.');console.log('MockHelperRevision=1_PINNED_EIGHTEEN_MODULES');
 stage='PINNED_ROUTE_REVIEW';
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 const reviewPath=path.join(root,FOLDER,'route-scope-integration.review.json'),summaryPath=path.join(root,FOLDER,'review-summary.json');
 const reviewBytes=read(reviewPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),b=json(reviewBytes),summary=json(summaryBytes);
 need(hash(reviewBytes)===SHA&&b.kind==='BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
  &&b.operationalReviewSha256===OP_SHA&&b.coverageReviewSha256===COVERAGE_SHA&&b.sourceSnapshotSha256===SOURCE_SHA
  &&Array.isArray(b.sourceModules)&&b.sourceModules.length===18&&Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108
  &&summary.kind==='BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.sha256===SHA
  &&summary.bytes===reviewBytes.length&&summary.installReady===false&&summary.sourceFilesVerified===108&&summary.totalDraftModules===18
  &&summary.noEmitTypeChecksPassed===true,'CHECKPOINT_MISMATCH');
 const sqlPath=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');need(hash(read(sqlPath,1024*1024))===SOURCE_SHA,'CHECKPOINT_MISMATCH');
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map();let total=0;
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of b.sourceFileManifest){
  const name=relativeName(item.file);sourceUnderReview=name;
  need(currentSet.has(name)&&!snapshots.has(name)&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const filename=sourcePath(name),bytes=read(filename,2*1024*1024);total+=bytes.length;
  need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(name,{filename,bytes:bytes.length,sha256:hash(bytes)});
 }
 need(snapshots.size===108&&current.every(n=>snapshots.has(n)),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const modules=new Map();for(const m of b.sourceModules){
  need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');
  const name=relativeName(m.file.slice('Backend/src/'.length));need(snapshots.has(name)||name==='services/deploymentScope.ts','CHECKPOINT_MISMATCH');modules.set(m.file,m);
 }
 console.log('PinnedEighteenModuleReviewAnd108SourceHashes=PASS');
 stage='SELECTED_DECLARATIONS_AND_COMPILER';const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const compiled=selectedSources(ts,modules);
 console.log('TrustedSelectedCitizenGateAndFiveDispatchDeclarations=PASS');console.log('RealScopeAttestationImplementation=NOT_EXECUTED_MOCKED');
 stage='CONTROLLED_ROUTE_MOCKS';await tests(compiled);console.log('RouteScopeMockCasesPassed='+passed);
 stage='FINAL_INPUT_RECHECK';
 need(hash(read(reviewPath,20*1024*1024))===SHA&&hash(read(summaryPath,1024*1024))===hash(summaryBytes)&&hash(read(sqlPath,1024*1024))===SOURCE_SHA,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');
 console.log('All108SourceHashesAndPinnedReviewStillMatch=PASS');console.log('BETA_ROUTE_SCOPE_MOCK_CHECK_PASSED');
 console.log('SelectedCitizenGateDispatchGuardAndTransactionCleanupExecutedWithMocks=true');console.log('FullApplicationModulesExecuted=false');
 console.log('DeploymentIdentityRoleFlagsAndCurrentActorRows=MOCKED_NOT_VERIFIED');console.log('OnlyReadOnlyNoSqlMockWorkCallbacksExecuted=true');
 console.log('OfficerAndCitizenJwtAuthentication=NOT_EXECUTED');console.log('AssignmentsReceiptsPhotosAndOtherBusinessHandlersExecuted=false');
 console.log('NoUsableCredentialsTokensOrDatabaseAccountsCreated=true');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceFilesModified=false');console.log('FilesWritten=false');
 console.log('ActualLoginPermissionsIsolationConcurrencyAndHttpAuthorization=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{
 process.exitCode=1;console.error('BETA_ROUTE_SCOPE_MOCK_CHECK_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_MOCK_REVIEW_REQUIRED'));
 if(currentCase)console.error('MockCase='+currentCase);if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);
 console.error('CasesPassedBeforeStop='+passed);console.error('No permissions, source or prior review files changed. Do not alter hashes or run real writes to force a pass.');
 console.error('Share only status lines; not raw errors, .env, source snippets or review JSON.');
});
