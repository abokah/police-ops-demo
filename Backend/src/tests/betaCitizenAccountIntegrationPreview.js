// BETA CITIZEN ACCOUNT INTEGRATION — LOCAL REVIEW/NO-EMIT ONLY.
// Save as Backend/src/tests/betaCitizenAccountIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. No install/apply/live mode exists.
// Reuses the pinned FIVE-module roster/accident draft unchanged, adds THREE
// citizen services: credential login/password, profile, synthetic registration.
// The sole new concerns are same-client deployment attestation and database-name
// comparison/parameter binding from that attested result, NOT a blanket postgres
// replacement. Original query text, locks, guards, account predicates, JWT/bcrypt,
// receipt/replay ordering, .test registration contract and HTTP routes stay intact.
//
// Reads source and prior review data; DOES NOT load application modules, dotenv,
// pg, bcrypt or JWT; no database/network/password/certificate or .env access.
// Uses ONLY the existing TypeScript 5.9.3 compiler; no dependencies installed.
// No emit/write hook is permitted. New JSON review files go OUTSIDE the repo.
// Does not apply source, grants, SQL, registration or credential mutations.
// Missing/wrong beta scope becomes the service's existing 503 refusal, not an
// authentication fallback. Actual scopes, account/receipt/intent transactions,
// hashing, secret provisioning, HTTP transport and runtime privileges remain
// UNTESTED here. Type checks and source-byte assertions are NOT runtime tests.
// Existing process-local throttles are preserved, not certified production-wide.
// The eight-module candidate is incomplete: remaining services/lookups, startup,
// Render ingress/listener, live restricted-role login, grants and photos pending.
// Review JSON embeds source/SQL; do not paste it. Windows ACL privacy NOT audited.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const ACCIDENT_FOLDER='beta-accident-lookup-2026-12-04T22-12-48-099Z-bd28d86e-c523-4d6e-8a52-3d03f6b63350';
const ACCIDENT_SHA='9ea4c05c6c618b100bb873474612a8b968fd00350f91ed100ad4c30143c3fe01';
const ACCESS_FOLDER='beta-backend-access-2026-12-04T20-24-27-952Z-1b8814dd-6348-47a2-9d6e-357044bf1ebb';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const PREVIOUS_FILES=new Set(['Backend/src/config/db.ts','Backend/src/services/deploymentScope.ts',
 'Backend/src/services/syntheticBackupGate.ts','Backend/src/controllers/rosterWriteController.ts',
 'Backend/src/routes/accidentSceneRoutes.ts']);
const SERVICES=Object.freeze([
 {file:'services/citizenCredentialService.ts',formatSha:'d88c7515bc954dc84aba306b45a56773a26452a30cb61179ef16238a1b8fef52',
  wrapper:'reviewedCredentialDeployment',errorClass:'CredentialFailure',errorCode:'AUTHENTICATION_UNAVAILABLE'},
 {file:'services/citizenProfileService.ts',formatSha:'da789820d28178d6d163482c6f61fe3dbaa370cdce4287f1eb78ddcf16029308',
  wrapper:'reviewedProfileDeployment',errorClass:'ProfileRefusal',errorCode:'PROFILE_ISOLATED_DATABASE_AND_MIGRATION_REQUIRED'},
 {file:'services/citizenRegistrationService.ts',formatSha:'9f9449c6332fb1f9c96298e693c6428e48e49bd57609b03c8352b7cad733982e',
  wrapper:'reviewedRegistrationDeployment',errorClass:'RegistrationFailure',errorCode:'REGISTRATION_MIGRATION_REQUIRED'}
]);
const OMIT=new Set(['test','tests','__tests__','__mocks__','node_modules','dist','coverage','.git']);
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','SERVICE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'TYPESCRIPT_593_REQUIRED','BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','OUTPUT_PATH_REVIEW_REQUIRED']);
let stage='INPUT',folderCreated=false;
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
const normalized=text=>text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim();
function need(ok,issue){if(!ok){const e=new Error('CITIZEN_SCOPE_PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function plain(filename){let p=path.resolve(filename);for(;;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const q=path.dirname(p);if(p===q)break;p=q;}}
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
  if(/\.[cm]?tsx?$/i.test(e.name))out.push(p);
 }}visit(SRC);return out;
}
function nodes(ts,root,predicate){const out=[];function walk(n){if(predicate(n))out.push(n);ts.forEachChild(n,walk);}walk(root);return out;}
function one(values){need(values.length===1,'SERVICE_SOURCE_REVIEW_REQUIRED');return values[0];}
function queryCall(ts,node){return ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)
 &&node.expression.name.text==='query'&&ts.isIdentifier(node.expression.expression)&&node.expression.expression.text==='c';}
function functionNode(ts,sf,name){return one(sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name&&n.body));}
function timeoutStatement(ts,sf,fn,seconds){
 return one(nodes(ts,fn.body,n=>ts.isExpressionStatement(n)&&ts.isAwaitExpression(n.expression)
  &&queryCall(ts,n.expression.expression)&&n.expression.expression.arguments.length===1
  &&ts.isStringLiteral(n.expression.expression.arguments[0])
  &&n.expression.expression.arguments[0].text==="SET LOCAL statement_timeout='"+seconds+"s'"));
}
function databaseLiteral(ts,fn){return one(nodes(ts,fn.body,n=>ts.isStringLiteral(n)&&n.text==='police_app_rebuild_012_test'));}
function edit(start,end,after,kind){return {start,end,after,kind};}
function applyEdits(original,edits){
 const sorted=[...edits].sort((a,b)=>a.start-b.start||a.end-b.end);let result='',cursor=0;
 for(const e of sorted){need(Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=cursor&&e.end>=e.start,'PATCH_PRESERVATION_FAILED');
  e.before=original.slice(e.start,e.end);e.candidateStart=result.length+e.start-cursor;
  result+=original.slice(cursor,e.start)+e.after;e.candidateEnd=result.length;cursor=e.end;
 }result+=original.slice(cursor);let restored=result;
 for(const e of [...sorted].reverse()){
  need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');
  restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);
 }need(restored===original,'PATCH_PRESERVATION_FAILED');return result;
}
function serviceDraft(ts,spec,original){
 need(hash(normalized(original))===spec.formatSha,'SERVICE_SOURCE_REVIEW_REQUIRED');
 const sf=ts.createSourceFile(spec.file,original,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(!sf.parseDiagnostics.length&&!original.includes('reviewedDeployment')&&!original.includes("from './deploymentScope'"),'SERVICE_SOURCE_REVIEW_REQUIRED');
 const imports=sf.statements.filter(ts.isImportDeclaration),first=sf.statements.find(n=>!ts.isImportDeclaration(n));
 need(imports.length>0&&first,'SERVICE_SOURCE_REVIEW_REQUIRED');
 const wrapper='async function '+spec.wrapper+'(c:PoolClient){try{return await assertDeploymentScope(c);}catch{throw new '+spec.errorClass+"('"+spec.errorCode+"');}}\n";
 const edits=[edit(imports.at(-1).end,imports.at(-1).end,"\nimport { assertDeploymentScope } from './deploymentScope';",'IMPORT_SHARED_DEPLOYMENT_ATTESTATION'),
  edit(first.getStart(sf),first.getStart(sf),wrapper,'MAP_SCOPE_FAILURE_TO_EXISTING_SERVICE_503')];
 const addTimeoutScope=(fn,seconds)=>{const s=timeoutStatement(ts,sf,fn,seconds);
  edits.push(edit(s.end,s.end,'const reviewedDeployment=await '+spec.wrapper+'(c);','ATTEST_ON_SAME_CLIENT_AFTER_EXISTING_TIMEOUTS'));
 };
 const replaceIdentity=(fn)=>{const n=databaseLiteral(ts,fn);
  need(ts.isBinaryExpression(n.parent)&&n.parent.operatorToken.kind===ts.SyntaxKind.EqualsEqualsEqualsToken,'SERVICE_SOURCE_REVIEW_REQUIRED');
  edits.push(edit(n.getStart(sf),n.end,'reviewedDeployment.databaseName','COMPARE_ACTUAL_DATABASE_TO_ATTESTED_SCOPE'));
 };
 let expected;
 if(spec.file==='services/citizenCredentialService.ts'){
  const login=functionNode(ts,sf,'credentialLogin'),scope=functionNode(ts,sf,'scope');
  addTimeoutScope(login,15);addTimeoutScope(scope,20);replaceIdentity(scope);
  const n=databaseLiteral(ts,login),array=n.parent;
  need(ts.isArrayLiteralExpression(array)&&array.elements.length===2&&array.elements[0].getText(sf)==='email'
   &&array.elements[1]===n&&ts.isCallExpression(array.parent)&&queryCall(ts,array.parent)
   &&array.parent.arguments[1]===array
   &&ts.isStringLiteral(array.parent.arguments[0])
   &&array.parent.arguments[0].text==='SELECT id,email,display_name,password_hash,credential_version FROM public.citizen_accounts WHERE email=$1 AND active=TRUE AND current_database()=$2 FOR SHARE',
   'SERVICE_SOURCE_REVIEW_REQUIRED');
  edits.push(edit(n.getStart(sf),n.end,'reviewedDeployment.databaseName','BIND_DATABASE_PARAMETER_FROM_SAME_CLIENT_ATTESTATION'));
  expected=6;
 }else if(spec.file==='services/citizenProfileService.ts'){
  const scope=functionNode(ts,sf,'scope');addTimeoutScope(scope,15);replaceIdentity(scope);expected=4;
 }else{
  const ready=functionNode(ts,sf,'ready');need(ready.body.statements.length===2,'SERVICE_SOURCE_REVIEW_REQUIRED');
  edits.push(edit(ready.body.statements[0].getStart(sf),ready.body.statements[0].getStart(sf),
   'const reviewedDeployment=await '+spec.wrapper+'(c);','ATTEST_READY_ON_ITS_EXISTING_CLIENT'));
  replaceIdentity(ready);expected=4;
 }
 need(edits.length===expected,'PATCH_PRESERVATION_FAILED');
 const text=applyEdits(original,edits),after=ts.createSourceFile(spec.file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(!after.parseDiagnostics.length,'PATCH_PRESERVATION_FAILED');
 const queryArgs=file=>nodes(ts,file,n=>queryCall(ts,n)).map(n=>n.arguments[0].getText(file));
 need(JSON.stringify(queryArgs(sf))===JSON.stringify(queryArgs(after)),'PATCH_PRESERVATION_FAILED');
 // This is a byte/AST source assertion, not a live authentication or replay test.
 const originalQueries=queryArgs(sf).length;
 need(!nodes(ts,after,n=>ts.isStringLiteral(n)&&n.text==='police_app_rebuild_012_test').length,'PATCH_PRESERVATION_FAILED');
 return {file:'Backend/src/'+spec.file,text,sha256:hash(text),edits,originalQueryArgumentsPreserved:originalQueries,
  originalFormattingScreenSha256:spec.formatSha,allOtherBytesPreserved:true};
}
function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const virtual=sourcePath('services/deploymentScope.ts').replace(/\\/g,'/');
 for(const id of overlays.keys())if(!names.has(id)){need(id===key(virtual),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,virtual);}
 const canonical=file=>names.get(key(file))||file;
 const checkedRead=file=>{
  const name=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(name)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(name),'SENSITIVE_READ_REFUSED');
  if(overlays.has(key(file)))return overlays.get(key(file));if(snapshots.has(key(file)))return snapshots.get(key(file)).text;
  return ts.sys.readFile(file);
 };
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);
 need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');
 const parsed=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);
 need(!parsed.errors.length&&parsed.fileNames.length>0&&(!parsed.projectReferences||!parsed.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');
 const options={...parsed.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};
 const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host);
 const realpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
 host.readFile=file=>checkedRead(canonical(file));host.fileExists=file=>overlays.has(key(file))||snapshots.has(key(file))||baseExists(file);
 host.realpath=file=>names.has(key(file))?canonical(file):(realpath?realpath(file):file);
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
 console.log('BETA CITIZEN ACCOUNT SCOPE: local draft and in-memory compilation only.');
 console.log('PreviewHelperRevision=1_THREE_SERVICES_EIGHT_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_REVIEW_INPUTS';
 const priorFile=path.join(root,ACCIDENT_FOLDER,'accident-lookup-integration.review.json');
 const priorBytes=read(priorFile,5*1024*1024);need(hash(priorBytes)===ACCIDENT_SHA,'CHECKPOINT_MISMATCH');const prior=json(priorBytes);
 const accessFile=path.join(root,ACCESS_FOLDER,'backend-access-observations.review.json');
 const accessBytes=read(accessFile,20*1024*1024);need(hash(accessBytes)===ACCESS_SHA,'CHECKPOINT_MISMATCH');const access=json(accessBytes);
 const sourceFile=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
 need(hash(read(sourceFile,1024*1024))===SOURCE_SHA
  &&prior.kind==='BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_ONLY'&&prior.schemaVersion===1&&prior.installReady===false
  &&prior.accessObservationSha256===ACCESS_SHA&&prior.sourceSnapshotSha256===SOURCE_SHA
  &&hash(prior.candidatePublicSchemaSql)===prior.candidatePublicSchemaSqlSha256
  &&Array.isArray(prior.sourceModules)&&prior.sourceModules.length===5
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
 const modules=new Map();
 for(const m of prior.sourceModules){need(PREVIOUS_FILES.has(m.file)&&!modules.has(m.file)&&typeof m.text==='string'&&hash(m.text)===m.sha256,'CHECKPOINT_MISMATCH');modules.set(m.file,m.text);}
 const compiler=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');need(fs.existsSync(compiler),'TYPESCRIPT_593_REQUIRED');
 const ts=require(compiler);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 stage='THREE_EXACT_SERVICE_PATCHES';const services=[];
 for(const spec of SERVICES){const old=snapshots.get(key(sourcePath(spec.file)));need(old,'SOURCE_CHECKPOINT_CHANGED');
  const prepared=serviceDraft(ts,spec,old.text);services.push(prepared);modules.set(prepared.file,prepared.text);
 }
 need(modules.size===8&&services.reduce((n,s)=>n+s.edits.length,0)===14,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedAccidentAccessAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');
 console.log('PreviouslyCompiledModulesReusedUnchanged=5');
 for(const service of services)console.log('CitizenServiceDraft='+service.file+' Edits='+service.edits.length+' ExistingQueryTextsPreserved='+service.originalQueryArgumentsPreserved);
 console.log('AllBytesOutsideFourteenServiceEditsPreserved=PASS');
 console.log('CredentialLoginDatabaseSqlPredicateUnchanged=PASS');
 console.log('LoginDatabaseParameterComesFromSameClientAttestation=PASS');
 console.log('ExistingMetadataTriggerShapeAndIndexChecksPreserved=PASS');
 console.log('OriginalCredentialProfileRegistrationLogicOutsideEdits=UNCHANGED');
 console.log('ExistingPasswordHashingJwtAudienceAndCredentialVersionCode=UNCHANGED');
 console.log('ExistingTestEmailRegistrationContractAndRecoveryRules=UNCHANGED');
 console.log('NewSqlFunctionsOrLookupGrants=0');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 stage='EIGHT_MODULE_NO_EMIT_COMPILE';const overlays=new Map([...modules].map(([file,text])=>[key(path.join(ROOT,...file.split('/'))),text]));
 const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=8');console.log('CompilerOutputWritten=false');
 stage='FINAL_SOURCE_PRESERVATION';
 for(const saved of snapshots.values())need(hash(read(saved.filename,2*1024*1024))===saved.sha256,'SOURCE_CHECKPOINT_CHANGED');
 need(discover().length===108&&hash(read(priorFile,5*1024*1024))===ACCIDENT_SHA
  &&hash(read(accessFile,20*1024*1024))===ACCESS_SHA&&hash(read(sourceFile,1024*1024))===SOURCE_SHA,'CHECKPOINT_MISMATCH');
 const bundle={kind:'BETA_CITIZEN_ACCOUNT_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  accidentReviewFolder:ACCIDENT_FOLDER,accidentReviewSha256:ACCIDENT_SHA,
  accessObservationSha256:ACCESS_SHA,sourceSnapshotSha256:SOURCE_SHA,
  proposedDeploymentId:prior.proposedDeploymentId,sourceFileManifest:access.sourceFileManifest,
  sourceModules:[...modules].map(([file,text])=>({file,text,sha256:hash(text)})),
  citizenServiceEdits:services.map(({file,edits,originalQueryArgumentsPreserved,originalFormattingScreenSha256})=>({file,edits,originalQueryArgumentsPreserved,originalFormattingScreenSha256})),
  inheritedSqlAndGrantReview:{status:'UNCHANGED_REFERENCED_DATA_NOT_APPLIED',reviewFolder:ACCIDENT_FOLDER,reviewSha256:ACCIDENT_SHA,
   candidatePublicSchemaSqlSha256:prior.candidatePublicSchemaSqlSha256,additionalPublicFunctionChanges:0,newPrivateFunctions:0,newGrants:0},
  invariants:{outsideFourteenServiceEdits:'UNCHANGED_BYTES',existingSqlQueryFirstArguments:'UNCHANGED_BYTES',
   credentialLoginSqlDatabasePredicate:'UNCHANGED_CURRENT_DATABASE_EQUALS_PARAMETER_2',
   credentialLoginDatabaseParameter:'ATTESTED_ON_SAME_CLIENT_IN_ORIGINAL_READ_COMMITTED_TRANSACTION',
   credentialAndProfileScope:'AFTER_EXISTING_TIMEOUTS_BEFORE_EXISTING_MIGRATION_AND_ACTOR_CHECKS',
   registrationReady:'ATTEST_SAME_EXISTING_CLIENT_BOTH_OUTSIDE_AND_INSIDE_ORIGINAL_TRANSACTION',
   missingScope:'EXISTING_SERVICE_503_FAILURE_CLASS_NO_FALLBACK',
   hashingJwtSessionVersionAndReplay:'UNCHANGED_SOURCE_NOT_RUNTIME_VERIFIED',
   syntheticRegistrationContract:'UNCHANGED_TEST_EMAIL_RULES',
   middlewareHttpRoutesAndMobile:'UNCHANGED',photosEnabled:false},
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:8,
   realAuthenticationLoginAndPrivilegeVisibility:'NOT_TESTED',bcryptAndJwtRuntime:'NOT_EXECUTED',
   registrationPasswordProfileAndReceiptMutation:'NOT_EXECUTED',HTTPAndActualRuntimeRoleSession:'NOT_EXECUTED',
   securityAuthorizationOrConcurrencyProof:false},
  remaining:['runtime tests with controlled mocks before real-account fixtures',
   'separate approval before any synthetic accounts, passwords, intents or receipts are created',
   'real restricted-role login cannot be proven by administrator SET ROLE',
   'caller metadata queries and account row locks need reviewed grants; no automatic broad permissions',
   'remaining scope/lookup consumers and immutable receipt dependencies still pending',
   'Render listener, trusted ingress, startup readiness and end-to-end sessions',
   'private photo adapter still deferred; no permanent installation or release approval'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');need(encoded.length<=5*1024*1024,'INPUT_LIMIT_EXCEEDED');
 stage='NEW_LOCAL_REVIEW_FILES';plain(root);const relative=path.win32.relative(ROOT,root);
 need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-citizen-account-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(root,name);
 fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'citizen-account-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const summary={kind:'BETA_CITIZEN_ACCOUNT_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'citizen-account-integration.review.json',bytes:encoded.length,sha256:hash(encoded),
  accidentReviewSha256:ACCIDENT_SHA,sourceFilesChecked:108,sourceModulesTypeChecked:8,
  credentialEdits:6,profileEdits:4,registrationEdits:4,noEmitTypeChecksPassed:true,
  newSqlFunctionsOrGrants:0,sqlExecuted:false,applicationCodeExecuted:false,databaseConnected:false,
  sourceOrEnvModified:false,originalReviewFilesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
 console.log('CitizenAccountIntegrationMetadataSHA256='+summary.sha256);
 console.log('BETA_CITIZEN_ACCOUNT_INTEGRATION_PREVIEW_PREPARED');
 console.log('ActualApplicationModulesSqlBcryptOrJwtExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
 console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');
 console.log('AccountsPasswordsIntentsReceiptsOrTokensCreated=false');console.log('RuntimeAuthenticationAndMutationTests=NOT_RUN');
 console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_CITIZEN_ACCOUNT_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);
 console.error('No permissions or source were changed. Do not repair hashes, install drafts, or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');
}
