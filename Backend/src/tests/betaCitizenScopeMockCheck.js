// BETA CITIZEN SCOPE MOCK CHECK — LOCAL, NO DATABASE/REAL CREDENTIALS.
// Save as Backend/src/tests/betaCitizenScopeMockCheck.js.
// Syntax-check, then --mock-scope-no-io from project root.
// Reads ONLY the pinned eight-module review, its current source manifest,
// selected contract source declarations and TypeScript 5.9.3 compiler.
// Executes selected TRUSTED/PINNED declarations: credentialLogin + scope,
// profile scope, registration ready, failure classes/checks/constants/wrappers.
// No full application/service modules are loaded. NO imports are executed.
// Selected code receives a fake PoolClient/db, fake deployment attestation,
// fake bcrypt/JWT/throttle/crypto helpers and wholly synthetic in-memory rows.
// Actual deployment attestation, password hashing, JWT cryptography, throttling,
// PostgreSQL locks/isolation/privileges, HTTP/auth middleware, registration,
// password/profile mutations, receipts and intents are NOT tested here.
// The only token returned is MOCK_TOKEN_NOT_SIGNED, not a usable JWT.
// Node VM is NOT a security sandbox for hostile code. Only pinned review code
// is accepted; no user-supplied scripts or remote code are evaluated.
// No .env/certificate/password prompt/network/write/install/apply/live mode.
// SQL calls are simulated; unexpected non-read/transaction statements REFUSE.
// All current source hashes are checked again after the mock tests.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-citizen-account-2026-12-05T09-16-00-874Z-43ce2ce2-0648-4b04-8652-825115d0b4da';
const BUNDLE_SHA='87c9615eef951de60f1b6002753a72a3227519c6f0b3d993b424f964712609fc';
const LOCAL='police_app_rebuild_012_test';
const ACTOR='44444444-4444-4444-8444-444444444444';
const EMAIL='scope-fixture@example.test';
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_REVIEW_REQUIRED','SOURCE_CHANGED',
 'TYPESCRIPT_593_REQUIRED','DECLARATION_REVIEW_REQUIRED','TRANSPILATION_FAILED',
 'MOCK_ASSERTION_FAILED','MOCK_QUERY_NOT_ALLOWLISTED','MOCK_QUERY_BUDGET_EXCEEDED']);
const SPECS=[
 {name:'CREDENTIAL',file:'services/citizenCredentialService.ts',contract:'services/citizenCredentialContract.ts',
  errorClass:'CredentialFailure',wrapper:'reviewedCredentialDeployment',refusal:'AUTHENTICATION_UNAVAILABLE'},
 {name:'PROFILE',file:'services/citizenProfileService.ts',contract:'services/citizenProfileContract.ts',
  errorClass:'ProfileRefusal',wrapper:'reviewedProfileDeployment',refusal:'PROFILE_ISOLATED_DATABASE_AND_MIGRATION_REQUIRED'},
 {name:'REGISTRATION_READY',file:'services/citizenRegistrationService.ts',contract:'services/citizenRegistrationContract.ts',
  errorClass:'RegistrationFailure',wrapper:'reviewedRegistrationDeployment',refusal:'REGISTRATION_MIGRATION_REQUIRED'}
];
let stage='INPUT',currentCase=null;
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const decode=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
function need(ok,issue){if(!ok){const e=new Error('MOCK_REFUSED');e.safeIssue=issue;throw e;}}
const ok=value=>need(value,'MOCK_ASSERTION_FAILED');
function read(filename,max){
 let cursor=path.resolve(filename),fd;
 for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
 try{
  const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_REVIEW_REQUIRED');
  fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
  need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_REVIEW_REQUIRED');
  const buffer=Buffer.alloc(max+1);let used=0;
  while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}
  const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'SOURCE_CHANGED');
  return Buffer.from(buffer.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function one(values){need(values.length===1,'DECLARATION_REVIEW_REQUIRED');return values[0];}
function ast(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);need(!sf.parseDiagnostics.length,'DECLARATION_REVIEW_REQUIRED');return sf;}
function fn(ts,sf,name){return one(sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name&&n.body)).getText(sf);}
function variable(ts,sf,name){
 const found=[];for(const s of sf.statements)if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)
  if(ts.isIdentifier(d.name)&&d.name.text===name)found.push(d);
 return 'const '+one(found).getText(sf)+';';
}
function selectedCode(ts,spec,text,contract){
 const sf=ast(ts,spec.file,text),cf=ast(ts,spec.contract,contract);
 const failure=one(cf.statements.filter(n=>ts.isClassDeclaration(n)&&n.name?.text===spec.errorClass)).getText(cf);
 const parts=[failure,variable(ts,sf,'check'),fn(ts,sf,spec.wrapper)];
 if(spec.name==='CREDENTIAL'){
  parts.push(fn(ts,sf,'costSafe'),fn(ts,sf,'credentialLogin'),fn(ts,sf,'scope'));
  parts.push('module.exports.selected={credentialLogin,scope};');
 }else if(spec.name==='PROFILE'){
  parts.push(variable(ts,sf,'accountColumns'),fn(ts,sf,'scope'));
  parts.push('module.exports.selected={scope};');
 }else{
  parts.push(variable(ts,sf,'READY_SQL'),fn(ts,sf,'ready'));
  parts.push('module.exports.selected={ready};');
 }
 const selected=parts.join('\n');
 const result=ts.transpileModule(selected,{fileName:spec.file,reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,importHelpers:false,
   sourceMap:false,inlineSourceMap:false,esModuleInterop:true}});
 need(!(result.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error)
  &&! /\brequire\s*\(/.test(result.outputText),'TRANSPILATION_FAILED');
 return result.outputText;
}
async function rejection(work,status,code){
 let caught;try{await work();}catch(e){caught=e;}
 ok(caught&&caught.status===status&&(code===undefined||caught.code===code));return caught;
}
function fixture(spec,compiled,change={}){
 const events=[],queries=[];
 const f={events,queries,workCalls:0,connectedCalls:0,connects:0,releases:[],compareCalls:0,signCalls:[],...change};
 const database=f.local?LOCAL:'postgres';
 const account={id:ACTOR,email:EMAIL,display_name:'Synthetic memory fixture',credential_version:7,
  password_hash:'MOCK_HASH_NOT_REAL',profile_version:3,created_utc:'2026-01-01T00:00:00.000000Z',
  updated_utc:'2026-01-01T00:00:00.000000Z',...(f.account||{})};
 const baseMeta=spec.name==='PROFILE'?{name:database,installed:true,guards:'4',shape:'3',bounds:'1'}:
  spec.name==='CREDENTIAL'?{name:database,guards:'5'}:{database_name:database,registration_ready:true};
 const metadata={...baseMeta,...(f.metadata||{})};
 const client={
  query:async(sql,values)=>{
   ok(typeof sql==='string');queries.push({sql,values});need(queries.length<=32,'MOCK_QUERY_BUDGET_EXCEEDED');
   if(sql==='BEGIN ISOLATION LEVEL READ COMMITTED'){events.push('BEGIN');return {rows:[],rowCount:0};}
   if(sql.startsWith('SET LOCAL ')){events.push(sql.includes('lock_timeout')?'LOCK_TIMEOUT':'STATEMENT_TIMEOUT');return {rows:[],rowCount:0};}
   if(sql==='COMMIT'){events.push('COMMIT');if(f.commitFailure)throw new Error('MOCK_COMMIT_FAILURE');return {rows:[],rowCount:0};}
   if(sql==='ROLLBACK'){events.push('ROLLBACK');if(f.rollbackFailure)throw new Error('MOCK_ROLLBACK_FAILURE');return {rows:[],rowCount:0};}
   if(sql.startsWith('SELECT current_database() AS ')){
    events.push('METADATA');if(f.metadataFailure)throw new Error('MOCK_METADATA_FAILURE');return {rows:[metadata],rowCount:1};
   }
   if(sql.startsWith('SELECT ')&&sql.includes(' FROM public.citizen_accounts WHERE email=$1')){
    events.push('LOGIN_ACCOUNT');ok(values?.length===2&&values[0]===EMAIL&&values[1]===database);
    ok(sql==='SELECT id,email,display_name,password_hash,credential_version FROM public.citizen_accounts WHERE email=$1 AND active=TRUE AND current_database()=$2 FOR SHARE');
    const rows=f.accountMissing?[]:[account];return {rows,rowCount:rows.length};
   }
   if(sql.startsWith('SELECT ')&&sql.includes(' FROM public.citizen_accounts WHERE id=$1::uuid')){
    events.push('ACTOR');ok(values?.[0]===ACTOR&&sql.includes('active=TRUE'));
    if(spec.name==='CREDENTIAL')ok(values.length===2&&values[1]===7&&sql.includes('credential_version=$2'));
    const rows=f.accountMissing?[]:[account];return {rows,rowCount:rows.length};
   }
   need(false,'MOCK_QUERY_NOT_ALLOWLISTED');
  },release:discard=>{events.push('RELEASE');f.releases.push(discard===true);}
 };
 f.client=client;
 const module={exports:{}};
 const context={module,exports:module.exports,
  db:Object.freeze({connect:async()=>{events.push('CONNECT');f.connects++;return client;}}),
  env:Object.freeze({JWT_SECRET:'SYNTHETIC_MOCK_SECRET_NOT_AN_INSTALLED_SIGNING_KEY'}),
  assertDeploymentScope:async c=>{
   ok(c===client);events.push('ATTEST');if(f.scopeFailure)throw new Error('MOCK_SCOPE_FAILURE');
   return {mode:f.local?'LOCAL_TEST':'PRIVATE_SYNTHETIC_BETA',databaseName:database,backupTestsEnabled:false,photosEnabled:false};
  },
  createHash:()=>{const h={update:()=>h,digest:()=> 'f'.repeat(64)};return h;},
  throttle:()=>{events.push('MOCK_THROTTLE');},
  dummyHash:async()=> 'MOCK_DUMMY_NOT_REAL',
  bcrypt:Object.freeze({getRounds:()=>f.badHashCost?99:12,compare:async()=>{events.push('MOCK_COMPARE');f.compareCalls++;return f.passwordMatches!==false;}}),
  jwt:Object.freeze({sign:(claims,secret,options)=>{events.push('MOCK_SIGN');f.signCalls.push({claims,secret,options});return 'MOCK_TOKEN_NOT_SIGNED';}})
 };
 new vm.Script(compiled,{filename:'pinned-selected-citizen-scope.js',displayErrors:false})
  .runInNewContext(context,{timeout:1000,displayErrors:false,contextCodeGeneration:{strings:false,wasm:false}});
 f.selected=module.exports.selected;ok(f.selected);
 f.work=async(c,a)=>{events.push('WORK');f.workCalls++;ok(c===client&&a.id===ACTOR);if(f.workFailure)throw new Error('MOCK_WORK_FAILURE');return 'MOCK_SCOPE_RESULT';};
 f.connected=()=>{events.push('CONNECTED');f.connectedCalls++;if(f.connectedFailure)throw new Error('MOCK_CONNECTION_CLOSED');};
 f.runScope=(write=false)=>spec.name==='CREDENTIAL'?f.selected.scope(ACTOR,7,write,f.work,f.connected):
  spec.name==='PROFILE'?f.selected.scope(ACTOR,write,f.work,f.connected):f.selected.ready(client);
 f.login=()=>f.selected.credentialLogin(EMAIL,'SYNTHETIC_MOCK_PASSWORD_ONLY','198.51.100.1',f.connected);
 return f;
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--mock-scope-no-io','EXPLICIT_MODE_REQUIRED');
 console.log('BETA CITIZEN SCOPE MOCKS: selected pinned guard paths; no live I/O.');
 console.log('MockHelperRevision=1_PINNED_SCOPE_DECLARATIONS');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_REVIEW_REQUIRED');
 const filename=path.join(appData,'PoliceAppBetaSchemaReviews',FOLDER,'citizen-account-integration.review.json');
 const bytes=read(filename,5*1024*1024);need(hash(bytes)===BUNDLE_SHA,'INPUT_REVIEW_REQUIRED');
 const b=JSON.parse(decode(bytes).replace(/^\uFEFF/,''));
 need(b.kind==='BETA_CITIZEN_ACCOUNT_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
  &&Array.isArray(b.sourceModules)&&b.sourceModules.length===8
  &&Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108,'INPUT_REVIEW_REQUIRED');
 const sources=new Map();let total=0;
 for(const entry of b.sourceFileManifest){
  need(typeof entry.file==='string'&&/^[A-Za-z0-9_./-]+$/.test(entry.file)&&!entry.file.split('/').includes('..')
   &&!path.isAbsolute(entry.file)&&/^[0-9a-f]{64}$/.test(entry.sha256),'INPUT_REVIEW_REQUIRED');
  const file=path.join(SRC,...entry.file.split('/')),data=read(file,2*1024*1024);total+=data.length;
  need(!sources.has(key(file))&&total<=20*1024*1024&&data.length===entry.bytes&&hash(data)===entry.sha256,'SOURCE_CHANGED');
  sources.set(key(file),{filename:file,text:decode(data),sha256:entry.sha256});
 }
 const compiler=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');
 need(fs.existsSync(compiler),'TYPESCRIPT_593_REQUIRED');const ts=require(compiler);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const modules=new Map();for(const m of b.sourceModules){need(typeof m.file==='string'&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'INPUT_REVIEW_REQUIRED');modules.set(m.file,m.text);}
 const compiled=new Map();for(const spec of SPECS){
  const text=modules.get('Backend/src/'+spec.file),contract=sources.get(key(path.join(SRC,...spec.contract.split('/'))));
  need(text&&contract,'DECLARATION_REVIEW_REQUIRED');compiled.set(spec.name,selectedCode(ts,spec,text,contract.text));
 }
 console.log('PinnedEightModuleReviewAnd108SourceHashes=PASS');
 console.log('SelectedCredentialProfileAndReadinessDeclarations=PASS');
 console.log('RealDatabaseBcryptJwtAndApplicationModuleImports=NONE');
 let passed=0;
 async function test(name,work){currentCase=name;stage='MOCK_CASE';await work();passed++;console.log('CitizenScopeMockCase='+name+' PASS');currentCase=null;}
 for(const spec of SPECS){const make=change=>fixture(spec,compiled.get(spec.name),change);
  for(const local of [false,true])await test(spec.name+(local?'_LOCAL':'_BETA')+'_METADATA_MATCH',async()=>{
   const f=make({local});await f.runScope();ok(f.events.indexOf('ATTEST')<f.events.indexOf('METADATA'));
   if(spec.name!=='REGISTRATION_READY')ok(f.workCalls===1&&f.connectedCalls===1&&f.releases.length===1&&!f.releases[0]
    &&f.events.indexOf('METADATA')<f.events.indexOf('ACTOR')&&f.events.indexOf('ACTOR')<f.events.indexOf('WORK')
    &&f.events.indexOf('WORK')<f.events.indexOf('COMMIT')&&f.events.at(-1)==='RELEASE');
   else ok(f.connects===0&&f.workCalls===0&&f.queries.length===1);
  });
  await test(spec.name+'_ATTESTATION_FAILURE_IS_EXISTING_503',async()=>{
   const f=make({scopeFailure:true});await rejection(()=>f.runScope(),503,spec.refusal);
   ok(!f.events.includes('METADATA')&&!f.events.includes('ACTOR')&&!f.events.includes('WORK')&&!f.events.includes('COMMIT'));
   if(spec.name!=='REGISTRATION_READY')ok(f.events.includes('ROLLBACK')&&f.releases.length===1&&!f.releases[0]);
  });
  await test(spec.name+'_WRONG_DATABASE_METADATA_REFUSED',async()=>{
   const meta=spec.name==='REGISTRATION_READY'?{database_name:'unreviewed'}:{name:'unreviewed'};
   const f=make({metadata:meta});await rejection(()=>f.runScope(),503);ok(!f.events.includes('ACTOR')&&!f.events.includes('WORK'));
  });
  await test(spec.name+'_MIGRATION_METADATA_NOT_BYPASSED',async()=>{
   const f=make({metadata:spec.name==='REGISTRATION_READY'?{registration_ready:false}:{guards:'0'}});
   await rejection(()=>f.runScope(),503);ok(!f.events.includes('ACTOR')&&!f.events.includes('WORK'));
  });
  if(spec.name==='REGISTRATION_READY'){
   await test('REGISTRATION_READY_INSIDE_EXISTING_TRANSACTION',async()=>{
    const f=make();await f.client.query('BEGIN ISOLATION LEVEL READ COMMITTED');await f.runScope();await f.client.query('COMMIT');
    ok(f.events.join(',')==='BEGIN,ATTEST,METADATA,COMMIT'&&f.connects===0);
   });continue;
  }
  await test(spec.name+'_WRITE_LOCK_SELECTION_WITH_READ_ONLY_WORK_CALLBACK',async()=>{
   const f=make();await f.runScope(true);ok(f.queries.some(q=>q.sql.endsWith('FOR UPDATE'))&&f.workCalls===1);
  });
  await test(spec.name+'_READ_LOCK_SELECTION',async()=>{const f=make();await f.runScope(false);ok(f.queries.some(q=>q.sql.endsWith('FOR SHARE')));});
  await test(spec.name+'_MISSING_ACTOR_STATUS_RETAINED',async()=>{
   const f=make({accountMissing:true});await rejection(()=>f.runScope(),spec.name==='CREDENTIAL'?401:403);
   ok(f.workCalls===0&&f.events.includes('ROLLBACK')&&!f.events.includes('COMMIT')&&f.releases.length===1);
  });
  await test(spec.name+'_ROLLBACK_FAILURE_DISCARDS_CLIENT',async()=>{
   const f=make({scopeFailure:true,rollbackFailure:true});await rejection(()=>f.runScope(),503,spec.refusal);
   ok(f.releases.length===1&&f.releases[0]===true&&f.workCalls===0);
  });
  await test(spec.name+'_COMMIT_FAILURE_NO_AUTOMATIC_RETRY',async()=>{
   const f=make({commitFailure:true});let error;try{await f.runScope();}catch(e){error=e;}
   ok(error?.message==='MOCK_COMMIT_FAILURE'&&f.connects===1&&f.workCalls===1&&f.events.includes('ROLLBACK')&&f.releases.length===1);
  });
 }
 const profile=SPECS[1];
 for(const [name,metadata]of [['RECEIPT_TABLE',{installed:false}],['COLUMN_SHAPE',{shape:'2'}],['VERSION_BOUNDS',{bounds:'0'}]]){
  await test('PROFILE_'+name+'_REVIEW_STILL_REQUIRED',async()=>{
   const f=fixture(profile,compiled.get(profile.name),{metadata});await rejection(()=>f.runScope(),503,profile.refusal);
   ok(!f.events.includes('ACTOR')&&f.workCalls===0);
  });
 }
 const credential=SPECS[0],makeLogin=change=>fixture(credential,compiled.get(credential.name),change);
 for(const local of [false,true])await test('LOGIN_'+(local?'LOCAL':'BETA')+'_PARAMETER_AND_MOCK_CLAIMS',async()=>{
  const f=makeLogin({local}),r=await f.login();
  ok(r.token==='MOCK_TOKEN_NOT_SIGNED'&&f.events.indexOf('ATTEST')<f.events.indexOf('LOGIN_ACCOUNT')
   &&f.signCalls.length===1&&f.compareCalls===1&&f.connectedCalls===1&&f.releases.length===1&&!f.releases[0]);
  const s=f.signCalls[0];ok(s.claims.userId===ACTOR&&s.claims.tokenType==='CITIZEN'&&s.claims.credentialVersion===7
   &&s.options.algorithm==='HS256'&&s.options.issuer==='police-operations-api'&&s.options.audience==='police-citizen-app');
 });
 await test('LOGIN_ATTESTATION_FAILURE_BEFORE_ACCOUNT_COMPARE_OR_SIGN',async()=>{
  const f=makeLogin({scopeFailure:true});await rejection(()=>f.login(),503,credential.refusal);
  ok(!f.events.includes('LOGIN_ACCOUNT')&&f.compareCalls===0&&f.signCalls.length===0&&f.events.includes('ROLLBACK')&&f.releases.length===1);
 });
 await test('LOGIN_MISSING_ACCOUNT_USES_MOCK_COMPARE_AND_401',async()=>{
  const f=makeLogin({accountMissing:true});await rejection(()=>f.login(),401);ok(f.compareCalls===1&&f.signCalls.length===0);
 });
 await test('LOGIN_WRONG_MOCK_PASSWORD_REMAINS_401',async()=>{
  const f=makeLogin({passwordMatches:false});await rejection(()=>f.login(),401);ok(f.signCalls.length===0&&f.events.includes('ROLLBACK'));
 });
 await test('LOGIN_INVALID_MOCK_HASH_COST_REMAINS_UNAVAILABLE',async()=>{
  const f=makeLogin({badHashCost:true});await rejection(()=>f.login(),503);ok(f.compareCalls===0&&f.signCalls.length===0);
 });
 await test('LOGIN_INVALID_CREDENTIAL_VERSION_NOT_SIGNED',async()=>{
  const f=makeLogin({account:{credential_version:0}});await rejection(()=>f.login(),503);ok(f.signCalls.length===0);
 });
 await test('LOGIN_ROLLBACK_FAILURE_DISCARDS_CLIENT',async()=>{
  const f=makeLogin({scopeFailure:true,rollbackFailure:true});await rejection(()=>f.login(),503,credential.refusal);ok(f.releases[0]===true);
 });
 stage='FINAL_SOURCE_PRESERVATION';for(const s of sources.values())need(hash(read(s.filename,2*1024*1024))===s.sha256,'SOURCE_CHANGED');
 need(hash(read(filename,5*1024*1024))===BUNDLE_SHA,'SOURCE_CHANGED');
 console.log('CitizenScopeMockCasesPassed='+passed);console.log('All108SourceHashesAndPinnedReviewStillMatch=PASS');
 console.log('BETA_CITIZEN_SCOPE_MOCK_CHECK_PASSED');
 console.log('SelectedPinnedDraftDeclarationsExecutedWithMocks=true');
 console.log('FullApplicationModulesExecuted=false');console.log('DeploymentAttestationDatabaseAndMetadata=MOCKED_NOT_VERIFIED');
 console.log('PasswordComparisonJwtSigningAndThrottle=MOCKED_NOT_VERIFIED');
 console.log('NoUsablePasswordsHashesJwtTokensOrDatabaseAccountsCreated=true');
 console.log('RegistrationPasswordProfileIntentAndReceiptMutationsExecuted=false');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('SourceFilesModified=false');console.log('FilesWritten=false');
 console.log('ActualLoginPermissionsIsolationConcurrencyAndHttpAuthentication=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{
 process.exitCode=1;console.error('BETA_CITIZEN_SCOPE_MOCK_CHECK_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_MOCK_REVIEW_REQUIRED'));
 if(currentCase)console.error('MockCaseStopped='+currentCase);
 console.error('No files, permissions or database records were changed. Do not repair checks or install drafts.');
 console.error('Share only these status lines, not raw errors, .env, source or review contents.');
});
