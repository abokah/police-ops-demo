// BETA CITIZEN COMMUNICATION SCOPE MOCK CHECK — NO LIVE I/O.
// Save as Backend/src/tests/betaCitizenCommunicationScopeMockCheck.js.
// Run syntax-check first, then --mock-communication-no-io.
// Reads ONLY the pinned twelve-module review and 108 source files to check hashes.
// Loads the installed TypeScript compiler, not application/pg/bcrypt/JWT modules.
// Executes selected trusted declarations in Node VM with fake clients/metadata.
// Node VM is NOT a sandbox for arbitrary hostile code. Only pinned review text
// and selected declarations from the same hashed source checkpoint are accepted.
//
// Report: ONLY exact scope/metadata/timeout statements from inside the existing
// transaction, BEFORE account locks, receipts, or INSERTs. Not its whole creator.
// Message/inbox: transaction wrappers with a no-query work callback, plus selected
// original message actor guards. No send/page/seen/source mutation paths execute.
// Help: original SELECT-only function, returning NO fake owned application rows;
// successful page parsing and actual ownership/visibility are NOT exercised.
// NO files written, .env/certificates read, network/database connections, tokens,
// usable credentials, account/report/message/inbox/seen/status/receipt creation.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-citizen-communication-2026-12-05T10-05-02-757Z-537f0036-62e0-4e0e-90a4-9056f33ad96f';
const SHA='fa043cd263b51ca37809d1bc5fe02f7f2c79b829a032ea6eb27c0df29c1b550d';
const LOCAL='police_app_rebuild_012_test';
const ACTOR='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222';
const REQUEST='33333333-3333-4333-8333-333333333333',VERSION=7;
const ISSUES=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','COMPILER_REVIEW_REQUIRED',
 'DECLARATION_REVIEW_REQUIRED','MOCK_TRANSPILE_FAILED','MOCK_IMPORT_REFUSED','MOCK_ASSERTION_FAILED',
 'MOCK_QUERY_NOT_ALLOWLISTED','MOCK_MUTATION_QUERY_REFUSED','MOCK_UNEXPECTED_PAGE_PARSE']);
let stage='INPUT',currentCase=null;
const hash=value=>createHash('sha256').update(value).digest('hex');
function need(value,issue){if(!value){const e=new Error('MOCK_CHECK_REFUSED');e.safeIssue=issue;throw e;}}
const ok=value=>need(value,'MOCK_ASSERTION_FAILED');
function plain(filename){let p=path.resolve(filename);for(;;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const parent=path.dirname(p);if(parent===p)break;p=parent;}}
function read(filename,max){plain(filename);let fd;try{
 const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
 fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
 const bytes=Buffer.alloc(max+1);let used=0;while(used<bytes.length){const n=fs.readSync(fd,bytes,used,bytes.length-used,null);if(!n)break;used+=n;}
 const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
 return Buffer.from(bytes.subarray(0,used));
}finally{if(fd!==undefined)fs.closeSync(fd);}}
const decode=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes).replace(/^\uFEFF/,'');
function sourcePath(relative){need(typeof relative==='string'&&/^[A-Za-z0-9_./-]+$/.test(relative)&&!relative.split('/').includes('..')&&!path.isAbsolute(relative),'INPUT_PATH_REVIEW_REQUIRED');return path.join(SRC,...relative.split('/'));}
function discover(){const out=[];function walk(dir){plain(dir);for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const p=path.join(dir,e.name);need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');
 if(e.isDirectory()){if(!['tests','__tests__'].includes(e.name.toLowerCase()))walk(p);}
 else if(e.isFile()&&!/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(e.name)){
  need(!/\.[cm]?jsx?$/i.test(e.name),'SOURCE_CHECKPOINT_CHANGED');if(/\.tsx?$/i.test(e.name)&&!/\.d\.ts$/i.test(e.name))out.push(p);
 }
}}walk(SRC);return out;}
function declaration(ts,text,name,kind='function'){
 const sf=ts.createSourceFile('selected.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(!sf.parseDiagnostics.length,'DECLARATION_REVIEW_REQUIRED');let found;
 if(kind==='variable'){
  const values=[];for(const s of sf.statements)if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.name.text===name)values.push(d);
  need(values.length===1&&values[0].initializer,'DECLARATION_REVIEW_REQUIRED');found=values[0];
  return {text:'const '+name+'='+found.initializer.getText(sf)+';',node:found,sf};
 }
 const values=sf.statements.filter(n=>(kind==='class'?ts.isClassDeclaration(n):ts.isFunctionDeclaration(n))&&n.name?.text===name);
 need(values.length===1,'DECLARATION_REVIEW_REQUIRED');return {text:values[0].getText(sf),node:values[0],sf};
}
function literalValue(ts,text,name){const d=declaration(ts,text,name,'variable');need(ts.isStringLiteral(d.node.initializer),'DECLARATION_REVIEW_REQUIRED');return d.node.initializer.text;}
function nodes(ts,root,predicate){const out=[];const walk=n=>{if(predicate(n))out.push(n);ts.forEachChild(n,walk);};walk(root);return out;}
function reportPrefix(ts,text){
 const d=declaration(ts,text,'createCitizenReport'),wr=declaration(ts,text,'requireReviewedReportDeployment');
 const tryBlocks=nodes(ts,d.node,n=>ts.isTryStatement(n));need(tryBlocks.length>=1,'DECLARATION_REVIEW_REQUIRED');
 const body=tryBlocks[0].tryBlock.statements;
 const begin=body.findIndex(s=>s.getText(d.sf).includes("'BEGIN ISOLATION LEVEL READ COMMITTED'"));
 const start=body.findIndex(s=>s.getText(d.sf).includes('const reviewedCommunicationDeployment='));
 const finish=body.findIndex(s=>s.getText(d.sf).includes("SET LOCAL statement_timeout='15s'"));
 need(begin>=0&&start>begin&&finish>start,'DECLARATION_REVIEW_REQUIRED');
 const selected=body.slice(start,finish+1).map(s=>s.getText(d.sf)).join('\n');
 need(selected.includes('SELECT current_database() AS name')&&selected.includes('REPORT_TEST_DATABASE_REQUIRED')
  &&selected.includes("SET LOCAL lock_timeout='3s'")&&!/\b(?:INSERT|DELETE|TRUNCATE|COMMIT|FOR UPDATE)\b/.test(selected),'DECLARATION_REVIEW_REQUIRED');
 return {code:declaration(ts,text,'ReportWriteError','class').text+'\n'+wr.text+
  '\nasync function probe(c:any){'+selected+'\nreturn reviewedCommunicationDeployment;}\nmodule.exports={run:probe};'};
}
function executeSelected(ts,source,bindings){
 const result=ts.transpileModule(source,{fileName:'selected.ts',reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,sourceMap:false,importHelpers:false}});
 need(!(result.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'MOCK_TRANSPILE_FAILED');
 const module={exports:{}};
 const context={...bindings,module,exports:module.exports,require:()=>need(false,'MOCK_IMPORT_REFUSED')};
 new vm.Script(result.outputText,{filename:'pinned-selected-communication.js',displayErrors:false})
  .runInNewContext(context,{timeout:1000,displayErrors:false,contextCodeGeneration:{strings:false,wasm:false}});
 return module.exports;
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--mock-communication-no-io','EXPLICIT_MODE_REQUIRED');
 console.log('BETA CITIZEN COMMUNICATION MOCKS: selected declarations and report scope prefix only.');
 console.log('MockHelperRevision=1_PINNED_TWELVE_MODULE_SCOPE_PATHS');
 stage='PINNED_REVIEW_AND_SOURCE';const root=path.join(process.env.LOCALAPPDATA||'','PoliceAppBetaSchemaReviews');need(path.isAbsolute(root),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewFile=path.join(root,FOLDER,'citizen-communication-integration.review.json'),bytes=read(reviewFile,5*1024*1024);
 need(hash(bytes)===SHA,'CHECKPOINT_MISMATCH');const review=JSON.parse(decode(bytes));
 need(review.kind==='BETA_CITIZEN_COMMUNICATION_INTEGRATION_REVIEW_ONLY'&&review.installReady===false
  &&review.sourceModules.length===12&&review.sourceFileManifest.length===108&&review.testing.overlayTypeCheck==='PASS','CHECKPOINT_MISMATCH');
 const current=new Map();
 for(const e of review.sourceFileManifest){const filename=sourcePath(e.file),b=read(filename,2*1024*1024);
  need(hash(b)===e.sha256&&b.length===e.bytes&&!current.has(e.file),'SOURCE_CHECKPOINT_CHANGED');current.set(e.file,{filename,bytes:b,sha:e.sha256});}
 need(discover().length===108,'SOURCE_CHECKPOINT_CHANGED');const modules=new Map();
 for(const m of review.sourceModules){need(hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');modules.set(m.file,m.text);}
 const compiler=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');plain(compiler);const ts=require(compiler);
 need(ts.version==='5.9.3'&&typeof ts.transpileModule==='function','COMPILER_REVIEW_REQUIRED');
 const draft=file=>{const s=modules.get('Backend/src/'+file);need(typeof s==='string','CHECKPOINT_MISMATCH');return s;};
 const original=file=>{const s=current.get(file);need(s,'CHECKPOINT_MISMATCH');return decode(s.bytes);};
 stage='SELECTED_DECLARATIONS';
 const report=reportPrefix(ts,draft('services/citizenReportService.ts'));
 const messages=draft('services/citizenReportMessagesService.ts'),inbox=draft('services/citizenUpdatesService.ts'),help=draft('services/citizenHelpProgressService.ts');
 const messageCode=[declaration(ts,original('services/citizenReportMessagesContract.ts'),'MessageFailure','class').text,
  declaration(ts,messages,'check','variable').text,declaration(ts,messages,'requireReviewedMessageDeployment').text,
  declaration(ts,messages,'tx').text,declaration(ts,messages,'actor').text,'module.exports={run:tx,actor};'].join('\n');
 const inboxCode=[declaration(ts,original('services/citizenUpdatesContract.ts'),'InboxRefusal','class').text,
  declaration(ts,inbox,'requireValue','variable').text,declaration(ts,inbox,'requireReviewedInboxDeployment').text,
  declaration(ts,inbox,'scope').text,'module.exports={run:scope};'].join('\n');
 const helpMetadata=literalValue(ts,help,'metadataSql'),helpPage=literalValue(ts,help,'pageSql');
 const helpCode=[declaration(ts,original('services/citizenHelpProgressContract.ts'),'HelpProgressFailure','class').text,
  declaration(ts,help,'metadataSql','variable').text,declaration(ts,help,'pageSql','variable').text,
  declaration(ts,help,'requireReviewedHelpProgressDeployment').text,declaration(ts,help,'readCitizenHelpProgress').text,
  'module.exports={run:readCitizenHelpProgress};'].join('\n');
 console.log('PinnedTwelveModuleReviewAnd108SourceHashes=PASS');
 console.log('ReportPrefixStopsBeforeAccountOrReceiptQueries=PASS');
 console.log('SelectedMessageInboxAndReadOnlyHelpDeclarations=PASS');
 stage='CONTROLLED_MOCK_CASES';let passed=0;
 function fixture(family,change={}){
  const events=[],release=[];let workCount=0,connectedCount=0,attestCount=0;
  const options={local:false,attestFailure:false,badDatabase:false,ready:true,captures:'5',guards:'6',installed:true,
   actorPresent:true,adminPresent:true,ownerPresent:true,failCommit:false,failRollback:false,failWork:false,failConnected:false,...change};
  const database=options.local?LOCAL:'postgres';
  const metadata={name:options.badDatabase?'wrong_database':database,database_name:options.badDatabase?'wrong_database':database,
   ready:options.ready,installed:options.installed,captures:options.captures,guards:options.guards};
  const c={query:async(sql,values)=>{
   events.push({kind:'QUERY',sql,values});need(typeof sql==='string','MOCK_QUERY_NOT_ALLOWLISTED');
   // Refuse mutation statements; transaction controls and row-lock SELECTs are
   // allowed, but a work callback is forbidden from dispatching any SQL itself.
   need(!/\b(?:INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+public\.|TRUNCATE|ALTER\s|CREATE\s|DROP\s)\b/i.test(sql),'MOCK_MUTATION_QUERY_REFUSED');
   if(sql.startsWith('BEGIN ISOLATION LEVEL READ COMMITTED')||sql.startsWith('SET LOCAL '))return {rows:[],rowCount:0};
   if(sql==='ROLLBACK'){if(options.failRollback)throw new Error('FIXTURE_ROLLBACK_FAILURE');return {rows:[],rowCount:0};}
   if(sql==='COMMIT'){if(options.failCommit)throw new Error('FIXTURE_COMMIT_FAILURE');return {rows:[],rowCount:0};}
   if((family==='REPORT'&&sql==='SELECT current_database() AS name')||sql.includes('/* MESSAGE_ENV */')
    ||sql.includes('/* REPLY_INBOX_ENV */')||(family==='HELP'&&sql===helpMetadata))return {rows:[metadata],rowCount:1};
   if(sql.includes('/* INBOX_CURRENT_VERSION */')||sql.includes('/* LOCK_CITIZEN */')){
    ok(sql.includes('credential_version=$2')&&Array.isArray(values)&&values[0]===ACTOR);
    const valid=options.actorPresent&&values[1]===VERSION;return {rows:valid?[{id:ACTOR}]:[],rowCount:valid?1:0};
   }
   if(sql.includes('/* LOCK_OWNER */')){ok(values[0]===OTHER);return {rows:options.ownerPresent?[{id:OTHER}]:[],rowCount:options.ownerPresent?1:0};}
   if(sql.includes('/* LOCK_ADMIN */')){ok(values[0]===ACTOR&&sql.includes("role='ADMIN'")&&sql.endsWith('FOR SHARE'));return {rows:options.adminPresent?[{id:ACTOR}]:[],rowCount:options.adminPresent?1:0};}
   if(family==='HELP'&&sql===helpPage){ok(values[0]===ACTOR&&Number.isInteger(values[1])&&values[2]===REQUEST);return {rows:[],rowCount:0};}
   need(false,'MOCK_QUERY_NOT_ALLOWLISTED');
  },release:discard=>{events.push({kind:'RELEASE',discard});release.push(discard);}};
  Object.freeze(c);
  const assertDeploymentScope=async client=>{ok(client===c);attestCount++;events.push({kind:'ATTEST'});
   if(options.attestFailure)throw new Error('FIXTURE_ATTESTATION_UNAVAILABLE');
   return {mode:options.local?'LOCAL_TEST':'PRIVATE_SYNTHETIC_BETA',databaseName:database,backupTestsEnabled:false,photosEnabled:false};};
  const bindings={db:Object.freeze({connect:async()=>{events.push({kind:'CONNECT'});return c;}}),assertDeploymentScope,
   helpProgressPageValue:()=>need(false,'MOCK_UNEXPECTED_PAGE_PARSE')};
  const selected=executeSelected(ts,family==='REPORT'?report.code:family==='MESSAGES'?messageCode:family==='INBOX'?inboxCode:helpCode,bindings);
  const work=async client=>{ok(client===c);workCount++;events.push({kind:'WORK'});if(options.failWork)throw new Error('FIXTURE_WORK_FAILURE');return 'SCOPE_CALLBACK_ONLY';};
  const connected=()=>{connectedCount++;events.push({kind:'CONNECTED_CALLBACK'});if(options.failConnected)throw new Error('FIXTURE_CONNECTED_FAILURE');};
  return {family,options,events,release,c,selected,work,connected,
   workCount:()=>workCount,connectedCount:()=>connectedCount,attestCount:()=>attestCount,
   run:version=>family==='REPORT'?selected.run(c):family==='MESSAGES'?selected.run({role:'citizen',actor:ACTOR,version:VERSION},work,connected)
    :family==='INBOX'?selected.run(ACTOR,version===undefined?VERSION:version,work,connected)
    :selected.run(ACTOR,version===undefined?VERSION:version,REQUEST,null)};
 }
 async function test(name,work){currentCase=name;await work();passed++;console.log('CitizenCommunicationScopeCase='+name+' PASS');currentCase=null;}
 async function refused(f,status,code){let error;try{await f.run();}catch(e){error=e;}ok(error&&error.status===status&&(!code||error.code===code));return error;}
 const queries=f=>f.events.filter(e=>e.kind==='QUERY').map(e=>e.sql);
 const count=(f,text)=>queries(f).filter(sql=>sql===text).length;
 const metadataIndex=f=>f.events.findIndex(e=>e.kind==='QUERY'&&(e.sql.includes('current_database()')||e.sql===helpMetadata));
 const attestIndex=f=>f.events.findIndex(e=>e.kind==='ATTEST');
 for(const family of ['REPORT','MESSAGES','INBOX','HELP']){
  const prefix=family+'_';
  for(const local of [false,true])await test(prefix+(local?'LOCAL':'BETA')+'_METADATA_AND_ORDER',async()=>{
   const f=fixture(family,{local});if(family==='HELP')await refused(f,404,'HELP_PROGRESS_NOT_AVAILABLE');else await f.run();
   ok(f.attestCount()===1&&attestIndex(f)>=0&&metadataIndex(f)>attestIndex(f));
   if(family==='REPORT'){
    ok(queries(f).length===3&&queries(f)[0]==='SELECT current_database() AS name'&&f.release.length===0);
   }else{
    ok(queries(f)[0].startsWith('BEGIN ISOLATION LEVEL READ COMMITTED'));
    const timeout=f.events.findIndex(e=>e.kind==='QUERY'&&e.sql==="SET LOCAL statement_timeout='15s'");ok(timeout>=0&&timeout<attestIndex(f));
    ok(f.release.length===1&&f.release[0]===false);
    if(family==='HELP')ok(queries(f)[0].includes('READ ONLY')&&count(f,'ROLLBACK')===1);
    else ok(f.workCount()===1&&f.connectedCount()===1&&count(f,'COMMIT')===1);
   }
  });
  await test(prefix+'ATTESTATION_FAILURE_IS_EXISTING_503_BEFORE_METADATA',async()=>{
   const f=fixture(family,{attestFailure:true});await refused(f,503);ok(f.attestCount()===1&&metadataIndex(f)<0&&f.workCount()===0&&f.connectedCount()===0);
   if(family!=='REPORT')ok(count(f,'ROLLBACK')===1&&f.release[0]===false);
  });
  await test(prefix+'WRONG_DATABASE_METADATA_REFUSED',async()=>{const f=fixture(family,{badDatabase:true});await refused(f,503);ok(f.workCount()===0);});
  if(family!=='REPORT')await test(prefix+'ORIGINAL_MIGRATION_METADATA_REQUIRED',async()=>{
   const change=family==='MESSAGES'?{ready:false}:{installed:false};const f=fixture(family,change);await refused(f,503);ok(f.workCount()===0&&f.connectedCount()===0);
  });
 }
 for(const family of ['MESSAGES','INBOX']){
  await test(family+'_WORK_FAILURE_ROLLS_BACK_WITHOUT_CALLBACK_OR_COMMIT',async()=>{
   const f=fixture(family,{failWork:true});let error;try{await f.run();}catch(e){error=e;}ok(error&&f.workCount()===1&&f.connectedCount()===0&&count(f,'ROLLBACK')===1&&count(f,'COMMIT')===0&&f.release[0]===false);
  });
  await test(family+'_ROLLBACK_FAILURE_DISCARDS_CLIENT',async()=>{
   const f=fixture(family,{failWork:true,failRollback:true});try{await f.run();}catch{}ok(f.release.length===1&&f.release[0]===true&&count(f,'ROLLBACK')===1);
  });
  await test(family+'_COMMIT_FAILURE_NO_AUTOMATIC_RETRY',async()=>{
   const f=fixture(family,{failCommit:true});let error;try{await f.run();}catch(e){error=e;}
   ok(error&&count(f,'COMMIT')===1&&count(f,'ROLLBACK')===1&&f.workCount()===1&&f.connectedCount()===1&&f.release.length===1);
  });
  await test(family+'_CONNECTED_CALLBACK_FAILURE_NOT_RETRIED',async()=>{
   const f=fixture(family,{failConnected:true});try{await f.run();}catch{}ok(f.connectedCount()===1&&f.workCount()===1&&count(f,'COMMIT')===0&&count(f,'ROLLBACK')===1);
  });
 }
 await test('INBOX_CURRENT_CREDENTIAL_VERSION_QUERY_AND_403',async()=>{
  const f=fixture('INBOX');let error;try{await f.run(VERSION-1);}catch(e){error=e;}
  ok(error?.status===403&&f.workCount()===0&&f.connectedCount()===0&&queries(f).some(q=>q.includes('INBOX_CURRENT_VERSION')));
 });
 await test('INBOX_MISSING_CURRENT_CITIZEN_IS_403',async()=>{const f=fixture('INBOX',{actorPresent:false});await refused(f,403);ok(f.workCount()===0);});
 for(const [name,change]of [['CAPTURE_COUNT',{captures:'4'}],['GUARD_COUNT',{guards:'5'}]])await test('INBOX_'+name+'_STILL_REQUIRED',async()=>{const f=fixture('INBOX',change);await refused(f,503);ok(f.workCount()===0);});
 for(const [name,change]of [['CAPTURE_COUNT',{captures:'4'}],['GUARD_COUNT',{guards:'5'}]])await test('HELP_'+name+'_STILL_REQUIRED',async()=>{const f=fixture('HELP',change);await refused(f,503);ok(!queries(f).includes(helpPage));});
 await test('HELP_READ_ONLY_UNAVAILABLE_PAGE_AND_ROLLBACK_DISCARD',async()=>{
  const f=fixture('HELP',{failRollback:true});await refused(f,404,'HELP_PROGRESS_NOT_AVAILABLE');
  ok(queries(f).includes(helpPage)&&queries(f)[0].includes('READ ONLY')&&f.release[0]===true);
 });
 for(const write of [false,true])await test('MESSAGE_ACTOR_CITIZEN_'+(write?'UPDATE':'SHARE')+'_LOCK_SELECTION',async()=>{
  const f=fixture('MESSAGES');await f.selected.actor(f.c,{role:'citizen',actor:ACTOR,version:VERSION},ACTOR,write);
  ok(queries(f).length===1&&queries(f)[0].endsWith(write?'FOR UPDATE':'FOR SHARE'));
 });
 await test('MESSAGE_ACTOR_WRONG_OWNER_REFUSED_BEFORE_QUERY',async()=>{
  const f=fixture('MESSAGES');let error;try{await f.selected.actor(f.c,{role:'citizen',actor:ACTOR,version:VERSION},OTHER,false);}catch(e){error=e;}
  ok(error?.status===404&&queries(f).length===0);
 });
 await test('MESSAGE_ACTOR_MISSING_OR_STALE_CITIZEN_IS_401',async()=>{
  const f=fixture('MESSAGES');let error;try{await f.selected.actor(f.c,{role:'citizen',actor:ACTOR,version:VERSION-1},ACTOR,false);}catch(e){error=e;}
  ok(error?.status===401&&queries(f).length===1);
 });
 await test('MESSAGE_ADMIN_OWNER_LOCK_PRECEDES_CURRENT_ADMIN_CHECK',async()=>{
  const f=fixture('MESSAGES');await f.selected.actor(f.c,{role:'admin',actor:ACTOR,version:null},OTHER,false);
  ok(queries(f).length===2&&queries(f)[0].includes('LOCK_OWNER')&&queries(f)[1].includes('LOCK_ADMIN'));
 });
 await test('MESSAGE_ADMIN_REVOKED_OWNER_IS_404',async()=>{
  const f=fixture('MESSAGES',{ownerPresent:false});let error;try{await f.selected.actor(f.c,{role:'admin',actor:ACTOR,version:null},OTHER,false);}catch(e){error=e;}
  ok(error?.status===404&&queries(f).length===1);
 });
 await test('MESSAGE_CURRENT_ADMIN_REQUIRED_403',async()=>{
  const f=fixture('MESSAGES',{adminPresent:false});let error;try{await f.selected.actor(f.c,{role:'admin',actor:ACTOR,version:null},OTHER,false);}catch(e){error=e;}
  ok(error?.status===403&&queries(f).length===2);
 });
 stage='FINAL_SOURCE_PRESERVATION';
 for(const saved of current.values())need(hash(read(saved.filename,2*1024*1024))===saved.sha,'SOURCE_CHECKPOINT_CHANGED');
 need(discover().length===108&&hash(read(reviewFile,5*1024*1024))===SHA,'CHECKPOINT_MISMATCH');
 console.log('CitizenCommunicationScopeMockCasesPassed='+passed);
 console.log('All108SourceHashesAndPinnedReviewStillMatch=PASS');
 console.log('BETA_CITIZEN_COMMUNICATION_SCOPE_MOCK_CHECK_PASSED');
 console.log('SelectedPinnedDeclarationsAndReportScopePrefixExecutedWithMocks=true');
 console.log('FullApplicationModulesExecuted=false');
 console.log('DeploymentAttestationDatabaseAndMetadata=MOCKED_NOT_VERIFIED');
 console.log('ActualOwnershipCredentialRevocationAndSqlLocks=NOT_VERIFIED');
 console.log('ReportMessageInboxSeenStatusAndReceiptMutationsExecuted=false');
 console.log('HelpPageSuccessfulOwnershipAndSerialization=NOT_EXECUTED');
 console.log('NoUsableCredentialsTokensOrDatabaseAccountsCreated=true');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('SourceFilesModified=false');console.log('FilesWritten=false');
 console.log('ActualRuntimeLoginPermissionsIsolationConcurrencyAndHttpAuthentication=NOT_TESTED');
 console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{process.exitCode=1;console.error('BETA_CITIZEN_COMMUNICATION_SCOPE_MOCK_CHECK_STOPPED');
 console.error('Stage='+stage);if(currentCase)console.error('MockCaseStopped='+currentCase);
 console.error('SafeIssue='+(e&&ISSUES.has(e.safeIssue)?e.safeIssue:'LOCAL_MOCK_REVIEW_REQUIRED'));
 console.error('No files, permissions or databases were modified. Do not repair hashes or broaden query allowlists to force a pass.');
 console.error('Share only these status lines, not raw errors, .env, source contents or review JSON.');});
