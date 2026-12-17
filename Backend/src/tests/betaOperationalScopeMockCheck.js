// BETA OPERATIONAL SCOPE MOCKS — TRUSTED SELECTED DECLARATIONS ONLY.
// Revision 2: verified utility API, real scope signatures and vehicle actor branch.
// Save as Backend/src/tests/betaOperationalScopeMockCheck.js.
// Run --mock-operational-no-io only. No apply/network/database/write mode exists.
// Reads the pinned 16-module review, prior SQL checkpoint, all 108 source files,
// the named hash-pinned communication-mock utility source and local TypeScript
// 5.9.3 compiler. Evaluates only named trusted utilities and selected declarations.
// DOES NOT import full app modules, real pg/dotenv/bcrypt/JWT or source helpers'
// old main routines. No .env/certificates, file writes, real tokens or records.
//
// Executes the actual selected backup/citation/receipt scope wrappers with
// READ-ONLY fake work callbacks, and vehicle context (caller owns its transaction).
// Metadata/attestation/officer/citizen rows and cleanup failures are all MOCKED.
// Fake SQL client accepts ONLY the selected metadata query, expected actor SELECT,
// and BEGIN/SET LOCAL/COMMIT/ROLLBACK. All other queries fail before execution.
// No business mutation functions, receipts, payments or query parameters executed
// against a real system. Source preservation is NOT permission/concurrency proof.
// VM is for trusted code organization, NOT a sandbox against hostile code.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-operational-scope-2026-12-05T14-33-26-875Z-51b8f976-a9df-48b2-99b9-c53f1293de03';
const SHA='ff378f394282f5d78b46954010a94b941dba60ae0ec8c2f1f1f6666f0a44ff43';
const UTILITY_SHA='56038db0aa062fef8541567882fc86744ee998491a41b733db9bf9083cd1062c';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const LOCAL='police_app_rebuild_012_test';
const ACTOR='22222222-2222-4222-8222-222222222222';
const SPECS=[
 {name:'BACKUP',file:'services/backupDispatchService.ts',fn:'scope',
  wrapper:'requireReviewedBackupDispatchDeployment',error:'BackupDispatchRefusal',check:'check',transaction:true,actorStatus:401},
 {name:'CITATION',file:'services/citationReviewService.ts',fn:'scope',
  wrapper:'requireReviewedCitationReviewDeployment',error:'ReviewRefusal',check:'requireValue',contract:'services/citationReviewContract.ts',transaction:true,actorStatus:403},
 {name:'VEHICLE',file:'services/vehicleService.ts',fn:'context',
  wrapper:'requireReviewedVehicleDeployment',error:'VehicleServiceError',transaction:false,constant:'DATABASE',actorStatus:401},
 {name:'RECEIPT',file:'services/demoReceiptService.ts',fn:'scope',
  wrapper:'requireReviewedDemoReceiptDeployment',error:'DemoReceiptRefusal',check:'check',contract:'services/demoReceiptContract.ts',transaction:true,actorStatus:403}
];
let stage='INPUT',currentCase=null,passed=0;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','DECLARATION_REVIEW_REQUIRED',
 'MOCK_ASSERTION_FAILED','MOCK_IMPORT_REFUSED','MOCK_TRANSPILE_FAILED','MOCK_QUERY_NOT_ALLOWLISTED',
 'TRUSTED_UTILITY_REVIEW_REQUIRED','TYPESCRIPT_593_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('MOCK_CHECK_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const norm=value=>value.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
function firstRead(filename,max){
 let cursor=path.resolve(filename);
 for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
 const n=fs.lstatSync(filename);need(n.isFile()&&n.size>0&&n.size<=max,'INPUT_LIMIT_EXCEEDED');
 const data=fs.readFileSync(filename);need(data.length===n.size&&data.length<=max,'INPUT_CHANGED_DURING_READ');return data;
}
function utilityLibrary(ts){
 const source=utf8(firstRead(path.join(BACKEND,'src','tests','betaCitizenCommunicationScopeMockCheck.js'),1024*1024));
 need(hash(norm(source))===UTILITY_SHA,'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const sf=ts.createSourceFile('trusted-utility.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 need(!sf.parseDiagnostics.length,'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const wanted=['plain','read','sourcePath','discover','nodes','declaration','executeSelected'];
 const selected=[];
 for(const name of wanted){const found=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);need(found.length===1,'TRUSTED_UTILITY_REVIEW_REQUIRED');selected.push(found[0].getText(sf));}
 const module={exports:{}};
 const globals={module,exports:module.exports,fs,path,vm,ROOT,BACKEND,SRC,need,hash,utf8,
  process:Object.freeze({env:Object.freeze({LOCALAPPDATA:process.env.LOCALAPPDATA})}),Buffer,TextDecoder};
 new vm.Script("'use strict';\n"+selected.join('\n')+'\nmodule.exports={'+wanted.join(',')+'};',
  {filename:'trusted-operational-mock-utility.js',displayErrors:false})
  .runInNewContext(globals,{timeout:1000,displayErrors:false,contextCodeGeneration:{strings:false,wasm:false}});
 return module.exports;
}
function readReview(u){
 const folder=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',FOLDER);
 const bytes=u.read(path.join(folder,'operational-scope-integration.review.json'),8*1024*1024);
 need(hash(bytes)===SHA,'CHECKPOINT_MISMATCH');const b=JSON.parse(utf8(bytes));
 const summary=JSON.parse(utf8(u.read(path.join(folder,'review-summary.json'),1024*1024)));
 need(b.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false
  &&b.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(b.sourceModules)&&b.sourceModules.length===16
  &&Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108
  &&summary.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_COMPLETE'&&summary.sha256===SHA
  &&summary.bytes===bytes.length&&summary.noEmitTypeChecksPassed===true,'CHECKPOINT_MISMATCH');
 const snapshots=new Map(),seen=new Set();
 for(const e of b.sourceFileManifest){
  need(e&&typeof e.file==='string'&&/^[A-Za-z0-9_./-]+$/.test(e.file)&&!e.file.split('/').includes('..')
   &&!path.isAbsolute(e.file)&&!seen.has(e.file)&&/^[0-9a-f]{64}$/.test(e.sha256),'CHECKPOINT_MISMATCH');
  const data=u.read(u.sourcePath(e.file),2*1024*1024);
  need(data.length===e.bytes&&hash(data)===e.sha256,'SOURCE_CHECKPOINT_CHANGED');seen.add(e.file);snapshots.set(e.file,{text:utf8(data),bytes:e.bytes,sha256:e.sha256});
 }
 const discovered=u.discover();need(discovered.length===108,'SOURCE_CHECKPOINT_CHANGED');const found=new Set();
 for(const filename of discovered){const relative=path.relative(SRC,filename).replace(/\\/g,'/');need(seen.has(relative)&&!found.has(relative),'SOURCE_CHECKPOINT_CHANGED');found.add(relative);}
 const modules=new Map();for(const m of b.sourceModules){
  need(m&&typeof m.file==='string'&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');modules.set(m.file,m);
 }
 const sql=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',SOURCE_FOLDER,'local-public-schema-review.sql');
 need(hash(u.read(sql,1024*1024))===SOURCE_SHA,'CHECKPOINT_MISMATCH');
 return {b,snapshots,modules,reviewPath:path.join(folder,'operational-scope-integration.review.json')};
}
function literalNode(ts,n){
 while(n&&(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isNonNullExpression(n)))n=n.expression;
 return n&&(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))?n.text:undefined;
}
function findSupport(ts,u,review,preferred,name,kind){
 if(preferred){try{return u.declaration(ts,preferred,name,kind).text;}catch(e){if(!e||e.safeIssue!=='DECLARATION_REVIEW_REQUIRED')throw e;}}
 const values=[];
 for(const saved of review.snapshots.values()){
  const sf=ts.createSourceFile('contract.ts',saved.text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  need(!sf.parseDiagnostics.length,'DECLARATION_REVIEW_REQUIRED');
  if(kind==='class')for(const s of sf.statements)if(ts.isClassDeclaration(s)&&s.name?.text===name)values.push(s.getText(sf));
 }
 need(values.length===1,'DECLARATION_REVIEW_REQUIRED');return values[0];
}
function findCheck(ts,u,review,text,spec){
 if(!spec.check)return '';
 const choices=[text];if(spec.contract){need(review.snapshots.has(spec.contract),'DECLARATION_REVIEW_REQUIRED');choices.push(review.snapshots.get(spec.contract).text);}
 for(const value of choices)for(const kind of ['function','variable']){
  try{return u.declaration(ts,value,spec.check,kind).text;}catch(e){if(!e||e.safeIssue!=='DECLARATION_REVIEW_REQUIRED')throw e;}
 }
 need(false,'DECLARATION_REVIEW_REQUIRED');
}
function selectedCode(ts,u,review,spec){
 stage='SELECTED_'+spec.name+'_DECLARATIONS';
 const m=review.modules.get('Backend/src/'+spec.file);need(m,'DECLARATION_REVIEW_REQUIRED');
 const fn=u.declaration(ts,m.text,spec.fn),wrapper=u.declaration(ts,m.text,spec.wrapper);
 const errorClass=findSupport(ts,u,review,m.text,spec.error,'class');
 const check=findCheck(ts,u,review,m.text,spec);
 const constants=spec.constant?u.declaration(ts,m.text,spec.constant,'variable').text:'';
 if(spec.constant)need(literalNode(ts,u.declaration(ts,m.text,spec.constant,'variable').node.initializer)===LOCAL,'DECLARATION_REVIEW_REQUIRED');
 const calls=u.nodes(ts,fn.node,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');
 const metadata=calls.map(call=>literalNode(ts,call.arguments[0])).filter(s=>typeof s==='string'&&s.includes('current_database()'));
 need(metadata.length===1&&wrapper.text.includes('assertDeploymentScope'),'DECLARATION_REVIEW_REQUIRED');
 const source=[errorClass,check,constants,wrapper.text,fn.text,'module.exports.run='+spec.fn+';'].filter(Boolean).join('\n');
 return {source,metadata:metadata[0]};
}
const ok=value=>need(value,'MOCK_ASSERTION_FAILED');
async function rejection(work,status){let e;try{await work();}catch(caught){e=caught;}ok(e&&e.status===status);return e;}
async function test(name,work){currentCase=name;stage='MOCK_CASE_'+name;await work();passed++;console.log('OperationalScopeCase='+name+' PASS');currentCase=null;}
function fixture(ts,u,spec,selected,change={}){
 const calls=[],release=[];let connects=0,workCalls=0,connectedCalls=0;
 const mode=change.mode||'PRIVATE_SYNTHETIC_BETA',database=mode==='LOCAL_TEST'?LOCAL:'postgres';
 const sentinel=new Error('MOCK_WORK_FAILURE');
 const client=Object.freeze({
  query:async(sql,values)=>{
   calls.push({type:'query',sql,values});
   if(typeof sql!=='string')need(false,'MOCK_QUERY_NOT_ALLOWLISTED');
   if(/^BEGIN\b/.test(sql)||/^SET LOCAL (?:statement_timeout|lock_timeout)=/.test(sql))return {rows:[],rowCount:0};
   if(sql==='COMMIT'){if(change.commitFailure)throw new Error('MOCK_COMMIT_FAILURE');return {command:'COMMIT',rows:[],rowCount:0};}
   if(sql==='ROLLBACK'){if(change.rollbackFailure)throw new Error('MOCK_ROLLBACK_FAILURE');return {command:'ROLLBACK',rows:[],rowCount:0};}
   if(sql===selected.metadata){
    // Return only fields read by this pinned service. The vehicle guard has
    // a database-name check, NOT invented migration/readiness booleans.
    const defaults=spec.name==='BACKUP'?{ready:true}:spec.name==='CITATION'?{installed:true}:
      spec.name==='RECEIPT'?{shape:'7'}:{};
    const row={name:change.wrongDatabase?'other_database':database,...defaults,...(change.metadata||{})};
    return {rows:[row],rowCount:1};
   }
   if(/^SELECT (?:role|id) FROM public\.(?:officers|citizen_accounts) WHERE id=\$1/.test(sql)){
    ok(Array.isArray(values)&&values[0]===ACTOR);
    if(change.actorMissing)return {rows:[],rowCount:0};
    const role=Object.prototype.hasOwnProperty.call(change,'actorRole')?change.actorRole:'ADMIN';
    return {rows:[{id:ACTOR,role}],rowCount:1};
   }
   need(false,'MOCK_QUERY_NOT_ALLOWLISTED');
  },
  release:value=>{release.push(value);calls.push({type:'release',discard:value});}
 });
 const globals={
  db:Object.freeze({connect:async()=>{connects++;calls.push({type:'connect'});return client;}}),
  deploymentMode:()=>mode,
  assertDeploymentScope:async c=>{
   ok(c===client);calls.push({type:'attest'});
   if(change.attestationFailure)throw new Error('MOCK_ATTESTATION_UNAVAILABLE');
   return {mode,databaseName:database,backupTestsEnabled:false,photosEnabled:false};
  }
 };
 const module=u.executeSelected(ts,selected.source,globals);ok(typeof module.run==='function');
 const work=async(c,admin)=>{
  ok(c===client);workCalls++;calls.push({type:'work',admin});
  if(spec.name==='BACKUP')ok(admin===(change.actorRole===undefined||change.actorRole==='ADMIN'));
  if(change.workFailure)throw sentinel;return 'READ_ONLY_MOCK_RESULT';
 };
 const connected=()=>{connectedCalls++;calls.push({type:'connected'});if(change.connectedFailure)throw new Error('MOCK_CONNECTED_CALLBACK_FAILURE');};
 const run=()=>spec.name==='BACKUP'?module.run(ACTOR,change.adminOnly===true,work):
  spec.name==='CITATION'?module.run(change.citationRole||'citizen',ACTOR,change.writing===true,work,connected):
  spec.name==='VEHICLE'?module.run(client,ACTOR,change.writing===true):module.run(ACTOR,work);
 return {calls,release,client,sentinel,run,get connects(){return connects;},get workCalls(){return workCalls;},get connectedCalls(){return connectedCalls;}};
}
function order(f,spec){
 const attest=f.calls.findIndex(c=>c.type==='attest');
 const metadata=f.calls.findIndex(c=>c.type==='query'&&c.sql.includes('current_database()'));
 const actor=f.calls.findIndex(c=>c.type==='query'&&/^SELECT (?:role|id) FROM public\.(?:officers|citizen_accounts)/.test(c.sql));
 ok(attest>=0&&metadata>attest&&actor>metadata);
 if(spec.transaction){
  const begin=f.calls.findIndex(c=>c.type==='query'&&c.sql.startsWith('BEGIN ISOLATION LEVEL READ COMMITTED'));
  const timeouts=f.calls.map((c,i)=>c.type==='query'&&c.sql.startsWith('SET LOCAL ')?i:-1).filter(i=>i>=0);
  ok(begin>=0&&begin<attest&&timeouts.length===2&&timeouts.every(i=>i>begin&&i<attest));
 }else ok(!f.calls.some(c=>c.type==='query'&&/^(?:BEGIN|COMMIT|ROLLBACK|SET LOCAL)/.test(c.sql))&&f.release.length===0&&f.connects===0);
}
async function cases(ts,u,review){
 for(const spec of SPECS){
  const selected=selectedCode(ts,u,review,spec);
  for(const mode of ['PRIVATE_SYNTHETIC_BETA','LOCAL_TEST'])await test(spec.name+'_'+(mode==='LOCAL_TEST'?'LOCAL':'BETA')+'_METADATA_ACTOR_AND_ORDER',async()=>{
   const f=fixture(ts,u,spec,selected,{mode});const value=await f.run();order(f,spec);
   ok(spec.transaction?value==='READ_ONLY_MOCK_RESULT'&&f.workCalls===1&&f.release.length===1:value===undefined&&f.workCalls===0);
  });
  await test(spec.name+'_ATTESTATION_FAILURE_IS_EXISTING_503_BEFORE_METADATA',async()=>{
   const f=fixture(ts,u,spec,selected,{attestationFailure:true});await rejection(f.run,503);
   ok(!f.calls.some(c=>c.type==='query'&&c.sql.includes('current_database()'))&&f.workCalls===0);
   if(spec.transaction)ok(f.release.length===1&&f.calls.filter(c=>c.sql==='ROLLBACK').length===1);
  });
  await test(spec.name+'_WRONG_DATABASE_METADATA_REFUSED',async()=>{
   const f=fixture(ts,u,spec,selected,{wrongDatabase:true});await rejection(f.run,503);ok(f.workCalls===0&&!f.calls.some(c=>c.type==='query'&&/^SELECT (?:role|id) FROM public\./.test(c.sql)));
  });
  if(spec.name!=='VEHICLE')await test(spec.name+'_ORIGINAL_METADATA_REVIEW_NOT_BYPASSED',async()=>{
   const metadata=spec.name==='BACKUP'?{ready:false}:spec.name==='CITATION'?{installed:false}:{shape:'6'};
   const f=fixture(ts,u,spec,selected,{metadata});await rejection(f.run,503);ok(f.workCalls===0);
  });
  await test(spec.name+'_MISSING_CURRENT_ACTOR_STATUS_RETAINED',async()=>{
   const f=fixture(ts,u,spec,selected,{actorMissing:true});await rejection(f.run,spec.actorStatus);ok(f.workCalls===0);
  });
  if(spec.transaction){
   await test(spec.name+'_WORK_FAILURE_ROLLS_BACK_WITHOUT_COMMIT',async()=>{
    const f=fixture(ts,u,spec,selected,{workFailure:true});let error;try{await f.run();}catch(e){error=e;}
    ok(error===f.sentinel&&f.workCalls===1&&f.connectedCalls===0&&f.calls.filter(c=>c.sql==='ROLLBACK').length===1&&!f.calls.some(c=>c.sql==='COMMIT'));
   });
   await test(spec.name+'_ROLLBACK_FAILURE_DISCARDS_CLIENT',async()=>{
    const f=fixture(ts,u,spec,selected,{workFailure:true,rollbackFailure:true});let error;try{await f.run();}catch(e){error=e;}
    ok(error&&f.release.length===1&&f.release[0]===true&&f.calls.filter(c=>c.sql==='ROLLBACK').length===1);
    if(spec.name==='BACKUP')ok(error.status===503);
   });
   await test(spec.name+'_COMMIT_FAILURE_NO_AUTOMATIC_RETRY',async()=>{
    const f=fixture(ts,u,spec,selected,{commitFailure:true});let error;try{await f.run();}catch(e){error=e;}
    ok(error&&f.connects===1&&f.workCalls===1&&f.calls.filter(c=>c.sql==='COMMIT').length===1&&f.calls.filter(c=>c.sql==='ROLLBACK').length===1&&f.release.length===1);
   });
  }
 }
 const get=name=>{const spec=SPECS.find(s=>s.name===name);return {spec,selected:selectedCode(ts,u,review,spec)};};
 const b=get('BACKUP');
 await test('BACKUP_NON_ADMIN_READ_WORK_RECEIVES_FALSE',async()=>{const f=fixture(ts,u,b.spec,b.selected,{actorRole:'OFFICER'});await f.run();ok(f.workCalls===1);});
 await test('BACKUP_ADMIN_ONLY_CURRENT_NON_ADMIN_IS_403',async()=>{const f=fixture(ts,u,b.spec,b.selected,{actorRole:'OFFICER',adminOnly:true});await rejection(f.run,403);ok(f.workCalls===0);});
 const c=get('CITATION');
 for(const writing of [false,true])await test('CITATION_CITIZEN_'+(writing?'UPDATE':'SHARE')+'_LOCK_SELECTION_WITH_READ_ONLY_WORK',async()=>{
  const f=fixture(ts,u,c.spec,c.selected,{writing});await f.run();
  const q=f.calls.find(e=>e.type==='query'&&e.sql.startsWith('SELECT id FROM public.citizen_accounts'));
  ok(q&&q.sql.endsWith(writing?'FOR UPDATE':'FOR SHARE'));
 });
 await test('CITATION_ADMIN_QUERY_REQUIRES_CURRENT_ADMIN',async()=>{
  const f=fixture(ts,u,c.spec,c.selected,{citationRole:'admin'});await f.run();
  ok(f.calls.some(q=>q.type==='query'&&q.sql.includes("FROM public.officers WHERE id=$1::uuid AND role='ADMIN' FOR SHARE")));
 });
 await test('CITATION_CONNECTED_CALLBACK_FAILURE_NOT_RETRIED',async()=>{
  const f=fixture(ts,u,c.spec,c.selected,{connectedFailure:true});let error;try{await f.run();}catch(e){error=e;}
  ok(error&&f.workCalls===1&&f.connectedCalls===1&&!f.calls.some(q=>q.sql==='COMMIT')&&f.calls.filter(q=>q.sql==='ROLLBACK').length===1);
 });
 const v=get('VEHICLE');
 for(const writing of [false,true])await test('VEHICLE_'+(writing?'WRITE_SHARE_LOCK':'READ_NO_LOCK')+'_CALLER_TRANSACTION_PRESERVED',async()=>{
  const f=fixture(ts,u,v.spec,v.selected,{writing});await f.run();order(f,v.spec);
  const q=f.calls.find(e=>e.type==='query'&&e.sql.startsWith('SELECT role FROM public.officers'));
  ok(q&&q.sql.endsWith('FOR SHARE')===writing);
 });
 for(const [label,actorRole]of [['EMPTY',''],['BLANK','   '],['NON_STRING',123]])await test('VEHICLE_INVALID_'+label+'_CURRENT_ROLE_IS_401',async()=>{
  const f=fixture(ts,u,v.spec,v.selected,{actorRole});await rejection(f.run,401);
 });
 const r=get('RECEIPT');
 await test('RECEIPT_NUMERIC_SHAPE_CANNOT_REPLACE_EXPECTED_TEXT_7',async()=>{
  const f=fixture(ts,u,r.spec,r.selected,{metadata:{shape:7}});await rejection(f.run,503);ok(f.workCalls===0);
 });
 await test('RECEIPT_CURRENT_ACTIVE_CITIZEN_SHARE_LOCK_RETAINED',async()=>{
  const f=fixture(ts,u,r.spec,r.selected);await f.run();ok(f.calls.some(q=>q.type==='query'&&q.sql==='SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE FOR SHARE'));
 });
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--mock-operational-no-io','EXPLICIT_MODE_REQUIRED');
 console.log('BETA OPERATIONAL SCOPE MOCKS: four selected scope/context declarations; read-only mock work.');
 console.log('MockHelperRevision=4_VERIFIED_UTILITY_CONTRACTS');
 stage='TYPESCRIPT_COMPILER';const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 stage='TRUSTED_SELECTED_UTILITIES';const u=utilityLibrary(ts);
 stage='TRUSTED_UTILITY_API_SELF_TESTS';
 need(['plain','read','sourcePath','discover','nodes','declaration','executeSelected'].every(name=>typeof u[name]==='function'),'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const probeDeclaration=u.declaration(ts,"async function fixtureProbe(){return 'FIXTURE_UTILITY_ONLY';}",'fixtureProbe');
 need(ts.isFunctionDeclaration(probeDeclaration.node)&&typeof probeDeclaration.text==='string'
   &&u.nodes(ts,probeDeclaration.node,n=>ts.isStringLiteral(n)).length===1,'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const probeExports=u.executeSelected(ts,probeDeclaration.text+'\nmodule.exports={run:fixtureProbe};',{});
 need(typeof probeExports.run==='function'&&await probeExports.run()==='FIXTURE_UTILITY_ONLY','TRUSTED_UTILITY_REVIEW_REQUIRED');
 console.log('PinnedSelectedUtilityContractSelfTests=2 PASS');
 console.log('PerServiceMetadataFixtures=EXACT_FIELDS_ONLY');
 console.log('VehicleMetadataFixture=DATABASE_NAME_ONLY_NO_INVENTED_READINESS');
 stage='PINNED_SIXTEEN_MODULE_REVIEW';const review=readReview(u);
 console.log('PinnedSixteenModuleReviewAnd108SourceHashes=PASS');
 console.log('TrustedSelectedUtilityApiAndChecksum=PASS');
 stage='SELECTED_OPERATIONAL_SCOPE_MOCKS';await cases(ts,u,review);
 stage='FINAL_SOURCE_CHECK';for(const [file,s]of review.snapshots){const bytes=u.read(u.sourcePath(file),2*1024*1024);need(bytes.length===s.bytes&&hash(bytes)===s.sha256,'SOURCE_CHECKPOINT_CHANGED');}
 need(hash(u.read(review.reviewPath,8*1024*1024))===SHA,'CHECKPOINT_MISMATCH');
 console.log('OperationalScopeMockCasesPassed='+passed);console.log('All108SourceHashesAndPinnedReviewStillMatch=PASS');
 console.log('BETA_OPERATIONAL_SCOPE_MOCK_CHECK_PASSED');
 console.log('SelectedPinnedScopeAndContextDeclarationsExecutedWithMocks=true');
 console.log('FullApplicationModulesExecuted=false');console.log('DeploymentAttestationActorRowsAndMetadata=MOCKED_NOT_VERIFIED');
 console.log('BackupCitationVehiclePaymentReceiptOrHistoryMutationsExecuted=false');
 console.log('OnlyReadOnlyMockWorkCallbacksExecuted=true');
 console.log('NoUsableCredentialsTokensOrDatabaseAccountsCreated=true');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('SourceFilesModified=false');console.log('FilesWritten=false');
 console.log('ActualLoginPermissionsIsolationConcurrencyAndHttpAuthorization=NOT_TESTED');
 console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{process.exitCode=1;console.error('BETA_OPERATIONAL_SCOPE_MOCK_CHECK_STOPPED');
 console.error('Stage='+stage);if(currentCase)console.error('MockCaseStopped='+currentCase);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_MOCK_REVIEW_REQUIRED'));
 console.error('No permissions or source changed. Do not repair hashes or relax guards to force a pass.');
 console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');});
