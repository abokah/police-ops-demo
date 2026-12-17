// BETA OPERATIONAL SCOPE — FOUR SERVICES / SIXTEEN MODULES, REVIEW ONLY.
// Revision 3: normalize the utility's absolute discovered filenames to exact
// source-relative manifest names before membership checks. Retain the 108-file
// count, complete filename set and every pinned byte hash. Four path-contract
// self-tests reject relative, outside-root and duplicate discovery entries.
// Producer metadata fields match exactly; compiler errors must be absent.
// Save as Backend/src/tests/betaOperationalScopeIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. NO apply, database or network mode.
// Reads the pinned twelve-module communication review, original SQL snapshot,
// all 108 current non-test backend TypeScript files, and the trusted installed
// betaCitizenCommunicationIntegrationPreview.js utility source as DATA.
// Only individually named, hash-pinned utility declarations are evaluated;
// the old helper's main routine and all application code are NEVER executed.
// The only real loaded compiler is the existing local TypeScript 5.9.3 library.
// No pg, dotenv, zod, bcrypt, JWT, app, password, .env or certificate imports.
//
// Adds backup dispatch, citation review, vehicle and demo-receipt scope drafts.
// Exactly FOUR reviewed edits per service: import, failure-mapping wrapper,
// same-client attestation, and one database comparison operand. All existing
// query calls, parameters, actor locks, history/receipt and recovery logic stay.
// Vehicle's original DATABASE constant remains in the LOCAL branch; beta uses
// the database name returned by same-client deployment attestation, not a
// blanket substitution with 'postgres'. No new lookup or permission grants.
//
// Writes ONLY two NEW JSON review files outside the repository. No source,
// migration, previous review, runtime configuration or permissions are changed.
// Source preservation/compilation is NOT runtime authorization/concurrency proof.
// Trusted utility evaluation is not a security sandbox for hostile code.
// Review data contains source/SQL literals. Do NOT paste/share the review files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-citizen-communication-2026-12-05T10-05-02-757Z-537f0036-62e0-4e0e-90a4-9056f33ad96f';
const BASE_SHA='fa043cd263b51ca37809d1bc5fe02f7f2c79b829a032ea6eb27c0df29c1b550d';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const UTILITY_SHA='431149bb2c603ee1d59983ce5adc4c2cf8713bd16899bafe3fb3d4713b0df014';
const LOCAL_DATABASE='police_app_rebuild_012_test';
const SERVICE_SPECS=Object.freeze([
 {file:'services/backupDispatchService.ts',fn:'scope',client:'c',operator:'EQUAL',alias:'s.rows[0].name',
  wrapper:'requireReviewedBackupDispatchDeployment',failure:"new BackupDispatchRefusal(503,'Backup dispatch requires the isolated test database and migration 018.')",transactionOwner:true},
 {file:'services/citationReviewService.ts',fn:'scope',client:'c',operator:'EQUAL',alias:'environment.rows[0]?.name',
  wrapper:'requireReviewedCitationReviewDeployment',failure:"new ReviewRefusal('REVIEW_TEST_DATABASE_AND_MIGRATION_REQUIRED',503)",transactionOwner:true},
 {file:'services/vehicleService.ts',fn:'context',client:'client',operator:'NOT_EQUAL',alias:'identity.rows[0]?.name',constant:'DATABASE',
  wrapper:'requireReviewedVehicleDeployment',failure:"new VehicleServiceError(503,'Vehicle demonstration is restricted to the isolated test database.')",transactionOwner:false},
 {file:'services/demoReceiptService.ts',fn:'scope',client:'c',operator:'EQUAL',alias:'m.rows[0]?.name',
  wrapper:'requireReviewedDemoReceiptDeployment',failure:"new DemoReceiptRefusal('DEMO_RECEIPT_ISOLATED_SCHEMA_REQUIRED',503)",transactionOwner:true}
]);
let stage='INPUT',serviceUnderReview=null,sourceUnderReview=null,sourceShapeCheck=null,checkpointCheck=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','SERVICE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'TRUSTED_UTILITY_REVIEW_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
function bootstrapRead(filename,max){
 let cursor=path.resolve(filename),fd;
 for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
 try{
  const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
  fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
  need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
  const buffer=Buffer.alloc(max+1);let used=0;
  while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}
  const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
  return Buffer.from(buffer.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function utilityLibrary(ts){
 const filename=path.join(BACKEND,'src','tests','betaCitizenCommunicationIntegrationPreview.js');
 const text=utf8(bootstrapRead(filename,1024*1024)).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
 need(hash(text)===UTILITY_SHA,'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const sf=ts.createSourceFile('pinned-preview-utilities.js',text,ts.ScriptTarget.ES2022,true,ts.ScriptKind.JS);
 need(sf.parseDiagnostics.length===0,'TRUSTED_UTILITY_REVIEW_REQUIRED');
 const names=['plain','read','sourcePath','discover','nodes','expressionStatement','variableStatement','typeCheck','diagnostics'];
 const declarations=names.map(name=>{
  const found=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name);
  need(found.length===1,'TRUSTED_UTILITY_REVIEW_REQUIRED');return found[0].getText(sf);
 });
 const context=vm.createContext({fs,path,Buffer,ROOT,BACKEND,SRC,need,hash,key,utf8,console},
  {codeGeneration:{strings:false,wasm:false}});
 new vm.Script(declarations.join('\n')+'\nglobalThis.reviewUtilities=Object.freeze({'+names.join(',')+'});',
  {filename:'pinned-review-utility-declarations.js',displayErrors:false}).runInContext(context,{timeout:1500,displayErrors:false});
 console.log('PinnedPriorUtilityDeclarationsLoadedWithoutOldMain=PASS');
 return context.reviewUtilities;
}
function currentQueries(ts,sf,u){
 return u.nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query')
  .map(n=>n.getText(sf));
}
function makePatch(ts,source,spec,u){
 serviceUnderReview=spec.file;
 const check=(tag,ok)=>{sourceShapeCheck=tag;need(ok,'SERVICE_SOURCE_REVIEW_REQUIRED');};
 const sf=ts.createSourceFile(spec.file,source,ts.ScriptTarget.ES2022,true);
 check('SOURCE_PARSE',sf.parseDiagnostics.length===0&&!source.includes(spec.wrapper)&&!source.includes('reviewedOperationalDeployment'));
 const functions=u.nodes(ts,sf,n=>ts.isFunctionDeclaration(n)&&n.name?.text===spec.fn);
 check('NAMED_ASYNC_SCOPE',functions.length===1&&functions[0].body&&functions[0].modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword));
 const fn=functions[0];
 const currentDbQueries=u.nodes(ts,fn,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)
  &&n.expression.name.text==='query'&&n.expression.expression.getText(sf)===spec.client
  &&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])
  &&/\bSELECT\s+current_database\(\)\s+AS\s+name\b/i.test(n.arguments[0].text));
 check('SINGLE_ORIGINAL_DATABASE_METADATA_QUERY',currentDbQueries.length===1);
 const query=currentDbQueries[0],metadata=u.variableStatement(ts,query);
 check('METADATA_DECLARATION',metadata&&metadata.getStart(sf)>fn.body.getStart(sf));
 const wanted=spec.operator==='EQUAL'?ts.SyntaxKind.EqualsEqualsEqualsToken:ts.SyntaxKind.ExclamationEqualsEqualsToken;
 const comparisons=u.nodes(ts,fn,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===wanted
  &&n.left.getText(sf).replace(/\s/g,'')===spec.alias
  &&(spec.constant?(ts.isIdentifier(n.right)&&n.right.text===spec.constant):(ts.isStringLiteral(n.right)&&n.right.text===LOCAL_DATABASE)));
 check('ONE_LEGACY_DATABASE_COMPARISON',comparisons.length===1);
 if(spec.constant){
  const declarations=u.nodes(ts,sf,n=>ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.name.text===spec.constant);
  check('ORIGINAL_LOCAL_CONSTANT_LITERAL',declarations.length===1&&declarations[0].initializer
   &&ts.isStringLiteral(declarations[0].initializer)&&declarations[0].initializer.text===LOCAL_DATABASE);
  check('LOCAL_CONSTANT_ONLY_DECLARATION_AND_COMPARISON',u.nodes(ts,sf,n=>ts.isIdentifier(n)&&n.text===spec.constant).length===2);
 }
 const metadataPosition=metadata.getStart(sf);
 if(spec.transactionOwner){
  const begin=u.nodes(ts,fn,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)
   &&n.expression.expression.getText(sf)===spec.client&&n.expression.name.text==='query'
   &&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&/^BEGIN\b/i.test(n.arguments[0].text));
  check('ONE_EXISTING_TRANSACTION_BEFORE_ATTESTATION',begin.length===1&&begin[0].end<metadataPosition);
  const timeouts=u.nodes(ts,fn,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)
   &&n.expression.expression.getText(sf)===spec.client&&n.expression.name.text==='query'
   &&n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&/^SET LOCAL (?:statement_timeout|lock_timeout)=/i.test(n.arguments[0].text));
  check('EXISTING_TIMEOUTS_BEFORE_ATTESTATION',timeouts.length>=2&&timeouts.every(n=>n.end<=metadataPosition));
 }
 const imports=sf.statements.filter(ts.isImportDeclaration);
 check('EXISTING_IMPORT_ANCHOR',imports.length>0&&imports.at(-1).end<fn.getStart(sf));
 const importEnd=imports.at(-1).end;
 const edits=[
  {kind:'SCOPE_IMPORT',start:importEnd,end:importEnd,before:'',after:"\nimport { assertDeploymentScope } from './deploymentScope';"},
  {kind:'EXISTING_REFUSAL_WRAPPER',start:fn.getStart(sf),end:fn.getStart(sf),before:'',
   after:'async function '+spec.wrapper+"(c:Parameters<typeof assertDeploymentScope>[0]){try{return await assertDeploymentScope(c);}catch{throw "+spec.failure+';}}\n'},
  {kind:'SAME_CLIENT_ATTESTATION_BEFORE_METADATA',start:metadataPosition,end:metadataPosition,before:'',
   after:'const reviewedOperationalDeployment=await '+spec.wrapper+'('+spec.client+');\n'},
  {kind:'ATTESTED_DATABASE_COMPARISON_ONLY',start:comparisons[0].right.getStart(sf),end:comparisons[0].right.end,
   before:comparisons[0].right.getText(sf),
   after:spec.constant?"(reviewedOperationalDeployment.mode==='LOCAL_TEST'?"+spec.constant+':reviewedOperationalDeployment.databaseName)':'reviewedOperationalDeployment.databaseName'}
 ];
 const sorted=[...edits].sort((a,b)=>a.start-b.start);let candidate='',cursor=0;
 for(const e of sorted){check('NONOVERLAPPING_EDIT_ANCHORS',e.start>=cursor&&source.slice(e.start,e.end)===e.before);
  candidate+=source.slice(cursor,e.start);e.candidateStart=candidate.length;candidate+=e.after;e.candidateEnd=candidate.length;cursor=e.end;}
 candidate+=source.slice(cursor);
 let restored=candidate;
 for(const e of [...sorted].reverse()){
  need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');
  restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);
 }
 need(restored===source,'PATCH_PRESERVATION_FAILED');
 const next=ts.createSourceFile(spec.file,candidate,ts.ScriptTarget.ES2022,true);
 need(next.parseDiagnostics.length===0&&JSON.stringify(currentQueries(ts,sf,u))===JSON.stringify(currentQueries(ts,next,u)),'PATCH_PRESERVATION_FAILED');
 sourceShapeCheck=null;
 return {file:'Backend/src/'+spec.file,text:candidate,sha256:hash(candidate),originalSha256:hash(source),
  existingQueryCallsPreserved:currentQueries(ts,sf,u).length,edits,allBytesOutsideEditsPreserved:true,
  scopeFunction:spec.fn,attestationClient:spec.client,constantPreserved:spec.constant||null,
  timing:spec.transactionOwner?'AFTER_EXISTING_BEGIN_AND_TIMEOUTS_BEFORE_METADATA':'EXISTING_CALLER_TRANSACTION_BEFORE_METADATA'};
}
function sourceRelativeDiscovery(absoluteFiles){
 need(Array.isArray(absoluteFiles),'CHECKPOINT_MISMATCH');
 const ids=new Set(),relativeFiles=[];
 for(const filename of absoluteFiles){
  need(typeof filename==='string'&&path.isAbsolute(filename),'CHECKPOINT_MISMATCH');
  const relative=path.relative(SRC,filename).replace(/\\/g,'/');
  need(relative.length>0&&/^[A-Za-z0-9_./-]+$/.test(relative)
   &&!path.isAbsolute(relative)&&!relative.split('/').includes('..')
   &&key(path.join(SRC,...relative.split('/')))===key(filename)
   &&!ids.has(key(filename)),'CHECKPOINT_MISMATCH');
  ids.add(key(filename));relativeFiles.push(relative);
 }
 return relativeFiles.sort();
}
function sourceDiscoverySelfTests(){
 const relative='services/SourceDiscoveryFixture.ts';
 const absolute=path.join(SRC,...relative.split('/'));let count=0;
 need(JSON.stringify(sourceRelativeDiscovery([absolute]))===JSON.stringify([relative]),'CHECKPOINT_MISMATCH');count++;
 for(const fixture of [[relative],[path.join(BACKEND,'OutsideSourceFixture.ts')],[absolute,absolute]]){
  let refused=false;try{sourceRelativeDiscovery(fixture);}catch(e){refused=Boolean(e&&e.safeIssue==='CHECKPOINT_MISMATCH');}
  need(refused,'CHECKPOINT_MISMATCH');count++;
 }
 return count;
}
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA OPERATIONAL SCOPE: four service drafts and in-memory compilation only.');
 console.log('PreviewHelperRevision=3_ABSOLUTE_DISCOVERY_RELATIVE_MANIFEST');
 stage='SOURCE_DISCOVERY_CONTRACT_SELF_TESTS';
 console.log('SourceDiscoveryPathContractSelfTests='+sourceDiscoverySelfTests()+' PASS');
 stage='PINNED_UTILITY_AND_COMPILER';
 const compiler=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');
 need(fs.existsSync(compiler),'TYPESCRIPT_593_REQUIRED');const ts=require(compiler);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const u=utilityLibrary(ts);
 stage='PINNED_COMMUNICATION_REVIEW';
 need(typeof process.env.LOCALAPPDATA==='string'&&/^[A-Za-z]:[\\/]/.test(process.env.LOCALAPPDATA),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews'),folder=path.join(reviewRoot,BASE_FOLDER);
 const basePath=path.join(folder,'citizen-communication-integration.review.json'),summaryPath=path.join(folder,'review-summary.json');
 const baseBytes=u.read(basePath,14*1024*1024),summaryBytes=u.read(summaryPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 const checkpoint=(name,ok)=>{checkpointCheck=name;need(ok,'CHECKPOINT_MISMATCH');};
 checkpoint('EXACT_COMMUNICATION_BUNDLE_HASH',hash(baseBytes)===BASE_SHA);
 checkpoint('COMMUNICATION_KIND_VERSION_AND_REVIEW_ONLY',base.kind==='BETA_CITIZEN_COMMUNICATION_INTEGRATION_REVIEW_ONLY'
  &&base.schemaVersion===1&&base.installReady===false);
 checkpoint('SOURCE_SQL_CHECKPOINT',base.sourceSnapshotSha256===SOURCE_SHA);
 checkpoint('PRODUCER_ACCOUNT_REVIEW_FIELD',base.accountReviewSha256==='87c9615eef951de60f1b6002753a72a3227519c6f0b3d993b424f964712609fc'
  &&summary.accountReviewSha256===base.accountReviewSha256);
 checkpoint('ACCESS_OBSERVATION_CHECKPOINT',base.accessObservationSha256==='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57');
 checkpoint('TWELVE_MODULE_AND_108_SOURCE_INVENTORIES',Array.isArray(base.sourceModules)&&base.sourceModules.length===12
  &&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108
  &&summary.sourceFilesChecked===108&&summary.sourceModulesTypeChecked===12);
 checkpoint('COMMUNICATION_COMPLETION_SUMMARY',summary.kind==='BETA_CITIZEN_COMMUNICATION_INTEGRATION_REVIEW_COMPLETE'
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.installReady===false
  &&summary.noEmitTypeChecksPassed===true);
 checkpoint('PRODUCER_BASELINE_AND_OVERLAY_RESULTS',base.testing?.baselineTypeCheck==='PASS'&&base.testing?.overlayTypeCheck==='PASS');
 checkpointCheck=null;
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql'),sqlBytes=u.read(sqlPath,1024*1024);
 need(hash(sqlBytes)===SOURCE_SHA,'CHECKPOINT_MISMATCH');
 stage='CURRENT_108_SOURCE_FILES';
 const current=sourceRelativeDiscovery(u.discover()),snapshots=new Map(),names=new Set();
 checkpointCheck='EXACT_108_DISCOVERED_SOURCE_FILES';
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 const currentNames=new Set(current);
 for(const item of base.sourceFileManifest){
  checkpointCheck='MANIFEST_RELATIVE_FILENAME_AND_HASH_FORMAT';
  need(typeof item.file==='string'&&/^[A-Za-z0-9_./-]+$/.test(item.file)
   &&!item.file.split('/').includes('..')&&!names.has(item.file)
   &&currentNames.has(item.file)&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  sourceUnderReview=item.file;
  const filename=u.sourcePath(item.file),bytes=u.read(filename,2*1024*1024);
  checkpointCheck='SOURCE_EXACT_BYTE_LENGTH_AND_SHA256';
  need(bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(key(filename),{filename,text:utf8(bytes),bytes:bytes.length,sha256:hash(bytes)});names.add(item.file);
 }
 need(names.size===108&&current.every(name=>names.has(name)),'SOURCE_CHECKPOINT_CHANGED');
 sourceUnderReview=null;checkpointCheck=null;
 const modules=new Map();
 for(const m of base.sourceModules){
  need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'
   &&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');
  modules.set(m.file,{...m});
 }
 need(modules.has('Backend/src/services/deploymentScope.ts')&&modules.has('Backend/src/services/syntheticBackupGate.ts'),'CHECKPOINT_MISMATCH');
 stage='FOUR_CURRENT_OPERATIONAL_SERVICES';const serviceEdits=[];
 for(const spec of SERVICE_SPECS){
  need(!modules.has('Backend/src/'+spec.file),'CHECKPOINT_MISMATCH');
  const saved=snapshots.get(key(u.sourcePath(spec.file)));need(saved,'SOURCE_CHECKPOINT_CHANGED');
  const draft=makePatch(ts,saved.text,spec,u);
  modules.set(draft.file,{file:draft.file,text:draft.text,sha256:draft.sha256,originalSha256:saved.sha256});
  serviceEdits.push(draft);
 }
 serviceUnderReview=null;sourceShapeCheck=null;
 need(modules.size===16,'PATCH_PRESERVATION_FAILED');
 for(const m of base.sourceModules)need(modules.get(m.file).text===m.text,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedTwelveModuleCommunicationAndSourceReviews=PASS');
 console.log('All108CurrentSourceHashesMatched=PASS');console.log('PreviouslyCompiledModulesReusedUnchanged=12');
 for(const e of serviceEdits)console.log('OperationalServiceDraft='+e.file+' Edits='+e.edits.length+' ExistingQueryCallsPreserved='+e.existingQueryCallsPreserved);
 console.log('AllBytesOutsideSixteenOperationalServiceEditsPreserved=PASS');
 console.log('EveryExistingSqlAndQueryParameterExpressionPreserved=PASS');
 console.log('SameClientAttestationBeforeExistingDatabaseAndActorChecks=PASS');
 console.log('BackupCitationReceiptExistingBeginAndTimeoutOrderingPreserved=PASS');
 console.log('VehicleCallerTransactionAndOriginalLocalDatabaseConstantRetained=PASS');
 console.log('OriginalAuthorizationReplayVersionsStatusAndReceiptLogicOutsideEdits=UNCHANGED');
 console.log('NewDatabaseFunctionsOrLookupGrants=0');
 stage='BASELINE_NO_EMIT_COMPILE';
 const baselineErrors=u.typeCheck(ts,snapshots,new Map());
 u.diagnostics(ts,baselineErrors,'Baseline');need(baselineErrors.length===0,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map();for(const m of modules.values())overlays.set(key(path.join(ROOT,...m.file.split('/'))),m.text);
 stage='SIXTEEN_MODULE_NO_EMIT_COMPILE';
 const overlayErrors=u.typeCheck(ts,snapshots,overlays);
 u.diagnostics(ts,overlayErrors,'DraftOverlay');need(overlayErrors.length===0,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=16');console.log('CompilerOutputWritten=false');
 stage='INPUT_RECHECK';
 need(hash(u.read(basePath,14*1024*1024))===BASE_SHA&&hash(u.read(summaryPath,1024*1024))===hash(summaryBytes)
  &&hash(u.read(sqlPath,1024*1024))===SOURCE_SHA,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const bytes=u.read(s.filename,2*1024*1024);need(bytes.length===s.bytes&&hash(bytes)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(sourceRelativeDiscovery(u.discover()))===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');
 console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';u.plain(reviewRoot);
 const relative=path.win32.relative(ROOT,reviewRoot);
 need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-operational-scope-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  priorTwelveModuleReviewFolder:BASE_FOLDER,priorTwelveModuleReviewSha256:BASE_SHA,
  trustedUtilitySourceNormalizedSha256:UTILITY_SHA,sourceModules:[...modules.values()],operationalServiceEdits:serviceEdits,
  operationalGuardRuntimeAndApplicationTests:'NOT_RUN',newDatabaseFunctions:0,newLookupGrants:0,
  additionalScopeWarnings:['Backup, citation and receipt lock-column needs still require explicit privilege review',
   'Dispatch route wrappers and remaining legacy markers are not all adapted',
   'Hosting listener, reverse-proxy policy, startup readiness and deferred-photo routing remain unmodified',
   'No actual runtime login, mutation, replay, HTTP or concurrency test is implied'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');
 fs.writeFileSync(path.join(destination,'operational-scope-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'operational-scope-integration.review.json',bytes:encoded.length,sha256:hash(encoded),
  priorTwelveModuleReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,
  sourceFilesVerified:108,reusedModuleCount:12,totalDraftModules:16,
  operationalServiceCount:4,operationalServiceEditCount:16,noEmitTypeChecksPassed:true,
  applicationCodeExecuted:false,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,
  aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('OperationalScopeIntegrationMetadataSHA256='+report.sha256);
 console.log('BETA_OPERATIONAL_SCOPE_INTEGRATION_PREVIEW_PREPARED');
 console.log('ActualApplicationModulesSqlBcryptOrJwtExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
 console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');
 console.log('BackupCitationVehiclePaymentReceiptOrTokenRecordsCreated=false');
 console.log('RuntimeAuthenticationAuthorizationReplayAndMutationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_OPERATIONAL_SCOPE_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(serviceUnderReview)console.error('ServiceUnderReview='+serviceUnderReview);
 if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);
 if(sourceShapeCheck)console.error('SourceShapeCheck='+sourceShapeCheck);
 if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);
 console.error('No permissions or source were changed. Do not repair hashes, install drafts, or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');
}
