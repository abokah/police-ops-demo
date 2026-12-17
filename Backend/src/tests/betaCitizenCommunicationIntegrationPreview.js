// BETA CITIZEN COMMUNICATION SCOPE — FOUR SERVICES, TWELVE-MODULE REVIEW ONLY.
// Save as Backend/src/tests/betaCitizenCommunicationIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. There is NO apply/network mode.
// Reads the operator-pinned eight-module review, access metadata, source SQL and
// 108 unchanged backend TS files. Loads ONLY the trusted local TS 5.9.3 compiler.
// Does NOT import/execute application services, pg, dotenv, bcrypt, JWT or zod.
// No environment/certificate files, database connections, credentials or grants.
// Writes ONLY two NEW local JSON review files outside the repository.
//
// Extends the eight-module citizen-account candidate with report creation,
// report messages, help progress and inbox services. Actual CURRENT source is
// pinned by the 108-file manifest: no older generated service is substituted.
// Exactly FOUR edits per service: import, private failure-mapping wrapper,
// same-client deployment attestation, and one legacy database comparison.
// Every pre-existing .query(...) call (SQL AND argument expressions) must remain
// byte-identical. Existing reply-inbox metadata/ownership and version logic stay.
// Report creation preserves its original ordering: scope check BEFORE its legacy
// metadata query; the existing timeout statements remain in their original place.
// The other three attest AFTER their existing timeouts, BEFORE metadata/actors.
// No citizen-report route, middleware, photo path, status capture or mobile edit.
// No actual authorization, login, message delivery, seen receipt or concurrency
// proof is implied by source preservation and compilation. Not install-ready.
// Review data contains source/SQL literals. Do not paste/share the review files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const ACCOUNT_FOLDER='beta-citizen-account-2026-12-05T09-16-00-874Z-43ce2ce2-0648-4b04-8652-825115d0b4da';
const ACCOUNT_SHA='87c9615eef951de60f1b6002753a72a3227519c6f0b3d993b424f964712609fc';
const ACCESS_FOLDER='beta-backend-access-2026-12-04T20-24-27-952Z-1b8814dd-6348-47a2-9d6e-357044bf1ebb';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const ACCIDENT_SHA='9ea4c05c6c618b100bb873474612a8b968fd00350f91ed100ad4c30143c3fe01';
const LOCAL_DATABASE='police_app_rebuild_012_test';
const PREVIOUS_FILES=new Set(['Backend/src/config/db.ts','Backend/src/services/deploymentScope.ts',
 'Backend/src/services/syntheticBackupGate.ts','Backend/src/controllers/rosterWriteController.ts',
 'Backend/src/routes/accidentSceneRoutes.ts','Backend/src/services/citizenCredentialService.ts',
 'Backend/src/services/citizenProfileService.ts','Backend/src/services/citizenRegistrationService.ts']);
const SERVICES=[
 {file:'services/citizenReportService.ts',fn:'createCitizenReport',operator:'NOT_EQUAL',alias:'scope.rows[0]?.name',
  wrapper:'requireReviewedReportDeployment',failure:"new ReportWriteError(503,'REPORT_TEST_DATABASE_REQUIRED')",placement:'BEFORE_EXISTING_DATABASE_METADATA'},
 {file:'services/citizenReportMessagesService.ts',fn:'tx',operator:'EQUAL',alias:'m.rows[0]?.name',
  wrapper:'requireReviewedMessageDeployment',failure:"new MessageFailure('MESSAGE_APPROVED_026_027_REQUIRED',503)",placement:'AFTER_EXISTING_TIMEOUTS'},
 {file:'services/citizenHelpProgressService.ts',fn:'readCitizenHelpProgress',operator:'NOT_EQUAL',alias:'m0?.database_name',
  wrapper:'requireReviewedHelpProgressDeployment',failure:"new HelpProgressFailure('HELP_PROGRESS_SOURCE_GUARDS_REQUIRED')",placement:'AFTER_EXISTING_TIMEOUTS'},
 {file:'services/citizenUpdatesService.ts',fn:'scope',operator:'EQUAL',alias:'m.rows[0]?.name',
  wrapper:'requireReviewedInboxDeployment',failure:"new InboxRefusal('INBOX_APPROVED_022_027_REQUIRED',503)",placement:'AFTER_EXISTING_TIMEOUTS'}
];
let stage='INPUT',folderCreated=false,serviceUnderReview=null,sourceShapeCheck=null;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','SERVICE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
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
  const bytes=Buffer.alloc(max+1);let used=0;
  while(used<bytes.length){const n=fs.readSync(fd,bytes,used,bytes.length-used,null);if(!n)break;used+=n;}
  const after=fs.fstatSync(fd);
  need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
  return Buffer.from(bytes.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function sourcePath(relative){
 need(typeof relative==='string'&&/^[A-Za-z0-9_./-]+$/.test(relative)&&!relative.split('/').includes('..')&&!path.isAbsolute(relative),'INPUT_PATH_REVIEW_REQUIRED');
 return path.join(SRC,...relative.split('/'));
}
function discover(){
 const files=[];
 const walk=dir=>{
  plain(dir);for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const filename=path.join(dir,entry.name);need(!entry.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');
   if(entry.isDirectory()){if(!['tests','__tests__'].includes(entry.name.toLowerCase()))walk(filename);}
   else if(entry.isFile()){
    const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(entry.name);
    if(!test&&/\.[cm]?jsx?$/i.test(entry.name))need(false,'SOURCE_CHECKPOINT_CHANGED');
    if(!test&&/\.tsx?$/i.test(entry.name)&&!/\.d\.ts$/i.test(entry.name))files.push(filename);
   }
  }
 };walk(SRC);return files;
}
function nodes(ts,root,predicate){const out=[];const walk=n=>{if(predicate(n))out.push(n);ts.forEachChild(n,walk);};walk(root);return out;}
const queryCall=(ts,n)=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query';
function expressionStatement(ts,node){let n=node;while(n&&!ts.isExpressionStatement(n))n=n.parent;need(n,'SERVICE_SOURCE_REVIEW_REQUIRED');return n;}
function variableStatement(ts,node){let n=node;while(n&&!ts.isVariableStatement(n))n=n.parent;need(n,'SERVICE_SOURCE_REVIEW_REQUIRED');return n;}
function patch(original,edits){
 let text='',cursor=0;
 for(const e of [...edits].sort((a,b)=>a.start-b.start)){
  need(Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=cursor&&e.end>=e.start
   &&original.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');
  text+=original.slice(cursor,e.start)+e.after;cursor=e.end;
 }text+=original.slice(cursor);return text;
}
function attestationFits(position,beginEnd,metadataStart,comparisonStart){
 // In minified code, the previous statement's end IS the next statement's
 // start. Inserting at that boundary is valid; inserting inside it is not.
 return position>beginEnd&&position<=metadataStart&&position<comparisonStart;
}
function adjacentBoundarySelfTests(ts){
 let count=0,last;
 for(const whitespace of ['', '\n  ']){
  const text='async function fixture(c:any){await c.query("BEGIN");await c.query("TIMEOUT");'+whitespace+'const m=await c.query("METADATA");}';
  const sf=ts.createSourceFile('boundary-fixture.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const calls=nodes(ts,sf,n=>queryCall(ts,n));need(calls.length===3,'PATCH_PRESERVATION_FAILED');
  const begin=expressionStatement(ts,calls[0]),timeout=expressionStatement(ts,calls[1]),metadata=variableStatement(ts,calls[2]);
  const start=metadata.getStart(sf);
  need(attestationFits(timeout.end,begin.end,start,sf.end)
   &&(whitespace!==''||timeout.end===start),'PATCH_PRESERVATION_FAILED');
  count++;last={beginEnd:begin.end,start,comparisonStart:sf.end};
 }
 need(!attestationFits(last.start+1,last.beginEnd,last.start,last.comparisonStart),'PATCH_PRESERVATION_FAILED');count++;
 need(!attestationFits(last.beginEnd,last.beginEnd,last.start,last.comparisonStart),'PATCH_PRESERVATION_FAILED');count++;
 return count;
}
function serviceDraft(ts,spec,original){
 sourceShapeCheck='PARSE_AND_EXISTING_SCOPE_IMPORTS';
 const sf=ts.createSourceFile(spec.file,original,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(!sf.parseDiagnostics.length&&!original.includes(spec.wrapper)&&!original.includes('reviewedCommunicationDeployment')
  &&!original.includes("from './deploymentScope'"),'SERVICE_SOURCE_REVIEW_REQUIRED');
 sourceShapeCheck='NAMED_ASYNC_TRANSACTION_ENTRY';
 const fn=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===spec.fn);
 need(fn&&fn.body&&fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword),'SERVICE_SOURCE_REVIEW_REQUIRED');
 const imports=sf.statements.filter(ts.isImportDeclaration);need(imports.length>0,'SERVICE_SOURCE_REVIEW_REQUIRED');
 sourceShapeCheck='SINGLE_LOCAL_DATABASE_COMPARISON';
 const literals=nodes(ts,sf,n=>ts.isStringLiteral(n)&&n.text===LOCAL_DATABASE);
 need(literals.length===1,'SERVICE_SOURCE_REVIEW_REQUIRED');const literal=literals[0],comparison=literal.parent;
 sourceShapeCheck='DATABASE_ALIAS_AND_COMPARISON_OPERATOR';
 need(ts.isBinaryExpression(comparison)&&comparison.right===literal
  &&comparison.left.getText(sf).replace(/\s/g,'')===spec.alias
  &&comparison.operatorToken.kind===(spec.operator==='EQUAL'?ts.SyntaxKind.EqualsEqualsEqualsToken:ts.SyntaxKind.ExclamationEqualsEqualsToken)
  &&literal.getStart(sf)>fn.body.getStart(sf)&&literal.end<fn.body.end,'SERVICE_SOURCE_REVIEW_REQUIRED');
 sourceShapeCheck='EXISTING_TRANSACTION_BEGIN';
 const calls=nodes(ts,fn,n=>queryCall(ts,n));
 const begins=calls.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text.startsWith('BEGIN ISOLATION LEVEL READ COMMITTED'));
 need(begins.length===1,'SERVICE_SOURCE_REVIEW_REQUIRED');
 const begin=expressionStatement(ts,begins[0]);
 let position;
 if(spec.placement==='BEFORE_EXISTING_DATABASE_METADATA'){
  const metadata=calls.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==='SELECT current_database() AS name');
  need(metadata.length===1,'SERVICE_SOURCE_REVIEW_REQUIRED');position=variableStatement(ts,metadata[0]).getStart(sf);
  need(position>begin.end&&position<comparison.getStart(sf),'SERVICE_SOURCE_REVIEW_REQUIRED');
 }else{
  sourceShapeCheck='EXISTING_LEADING_TIMEOUTS';
  const timeout=calls.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==="SET LOCAL statement_timeout='15s'");
  const leadingTimeouts=calls.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])
   &&/^SET LOCAL (?:statement_timeout|lock_timeout)=/.test(n.arguments[0].text)
   &&n.getStart(sf)>begin.end&&n.end<comparison.getStart(sf));
  need(timeout.length===1&&leadingTimeouts.length>=1,'SERVICE_SOURCE_REVIEW_REQUIRED');
  position=Math.max(...leadingTimeouts.map(n=>expressionStatement(ts,n).end));
  const metadata=calls.filter(n=>n.arguments.length===1&&(
   (ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text.includes('current_database()'))
   ||(ts.isIdentifier(n.arguments[0])&&n.arguments[0].text==='metadataSql')));
  sourceShapeCheck='METADATA_AFTER_TIMEOUT_INSERTION_BOUNDARY';
  need(metadata.length===1&&attestationFits(position,begin.end,variableStatement(ts,metadata[0]).getStart(sf),comparison.getStart(sf)),
   'SERVICE_SOURCE_REVIEW_REQUIRED');
 }
 sourceShapeCheck='ORIGINAL_SERVICE_METADATA_AND_CREDENTIAL_MARKERS';
 // Verify current service shapes, not an old generated full-module replacement.
 if(spec.file==='services/citizenReportMessagesService.ts')need(original.includes('/* MESSAGE_ENV */')
  &&original.includes('MESSAGE_APPROVED_026_027_REQUIRED')&&original.includes('capture_citizen_report_admin_reply_update')
  &&original.includes('citizen_report_threads_first_message_fk')&&original.includes('LOCK_CITIZEN')&&original.includes('credential_version=$2'),'SERVICE_SOURCE_REVIEW_REQUIRED');
 if(spec.file==='services/citizenUpdatesService.ts')need(original.includes('/* REPLY_INBOX_ENV */')
  &&original.includes('/* INBOX_VISIBLE */')&&original.includes('/* INBOX_CURRENT_VERSION */')
  &&original.includes('/* LOCK_REPLY_SOURCE */')&&original.includes('INBOX_APPROVED_022_027_REQUIRED')
  &&original.includes('credential_version=$2')&&original.includes('REPORT_ADMIN_REPLY'),'SERVICE_SOURCE_REVIEW_REQUIRED');
 if(spec.file==='services/citizenHelpProgressService.ts')need(original.includes('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY')
  &&original.includes('HELP_PROGRESS_SOURCE_GUARDS_REQUIRED')&&original.includes('a.credential_version=$2')
  &&original.includes('WITH owned AS MATERIALIZED'),'SERVICE_SOURCE_REVIEW_REQUIRED');
 if(spec.file==='services/citizenReportService.ts')need(original.includes('REPORT_TEST_DATABASE_REQUIRED')
  &&original.includes('REPORT_ACCOUNT_INACTIVE')&&original.includes('REPORT_REFERENCE_CONFLICT')
  &&original.includes('REPORT_NOT_FOUND')&&original.includes('citizen_report_submissions'),'SERVICE_SOURCE_REVIEW_REQUIRED');
 const make=(start,end,after,kind)=>({start,end,before:original.slice(start,end),after,kind});
 const edits=[
  make(imports.at(-1).end,imports.at(-1).end,"\nimport { assertDeploymentScope } from './deploymentScope';",'IMPORT_SHARED_ATTESTATION'),
  make(position,position,'\nconst reviewedCommunicationDeployment=await '+spec.wrapper+'(c);\n','ATTEST_ON_EXISTING_TRANSACTION_CLIENT'),
  make(literal.getStart(sf),literal.end,'reviewedCommunicationDeployment.databaseName','COMPARE_ACTUAL_DATABASE_TO_ATTESTED_SCOPE'),
  make(original.length,original.length,'\nasync function '+spec.wrapper+"(c:Parameters<typeof assertDeploymentScope>[0]){\n try{return await assertDeploymentScope(c);}\n catch{throw "+spec.failure+";}\n}\n",'MAP_SCOPE_FAILURE_TO_EXISTING_SERVICE_REFUSAL')
 ];
 sourceShapeCheck='EXACT_EDIT_AND_QUERY_PRESERVATION';
 const text=patch(original,edits),after=ts.createSourceFile(spec.file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(!after.parseDiagnostics.length,'PATCH_PRESERVATION_FAILED');
 const fullQueries=file=>nodes(ts,file,n=>queryCall(ts,n)).map(n=>n.getText(file));
 const beforeQueries=fullQueries(sf),afterQueries=fullQueries(after);
 need(JSON.stringify(beforeQueries)===JSON.stringify(afterQueries),'PATCH_PRESERVATION_FAILED');
 need(!nodes(ts,after,n=>ts.isStringLiteral(n)&&n.text===LOCAL_DATABASE).length,'PATCH_PRESERVATION_FAILED');
 // Source-level guarantee ONLY, not a proof of live ownership, migration state,
 // replay/visibility, credential isolation, HTTP transport or row-lock behavior.
 sourceShapeCheck=null;
 return {file:'Backend/src/'+spec.file,text,sha256:hash(text),edits,
  existingQueryCallsPreserved:beforeQueries.length,allOtherBytesPreserved:true,attestationPlacement:spec.placement};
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
 console.log('BETA CITIZEN COMMUNICATION: four service drafts and in-memory compilation only.');
 console.log('PreviewHelperRevision=3_ADJACENT_STATEMENT_BOUNDARIES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_REVIEW_INPUTS';
 const priorFile=path.join(root,ACCOUNT_FOLDER,'citizen-account-integration.review.json');
 const priorBytes=read(priorFile,5*1024*1024);need(hash(priorBytes)===ACCOUNT_SHA,'CHECKPOINT_MISMATCH');const prior=json(priorBytes);
 const accessFile=path.join(root,ACCESS_FOLDER,'backend-access-observations.review.json');
 const accessBytes=read(accessFile,20*1024*1024);need(hash(accessBytes)===ACCESS_SHA,'CHECKPOINT_MISMATCH');const access=json(accessBytes);
 const sourceFile=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
 need(hash(read(sourceFile,1024*1024))===SOURCE_SHA
  &&prior.kind==='BETA_CITIZEN_ACCOUNT_INTEGRATION_REVIEW_ONLY'&&prior.schemaVersion===1&&prior.installReady===false
  &&prior.accessObservationSha256===ACCESS_SHA&&prior.sourceSnapshotSha256===SOURCE_SHA&&prior.accidentReviewSha256===ACCIDENT_SHA
  &&Array.isArray(prior.sourceModules)&&prior.sourceModules.length===8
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
 stage='AST_BOUNDARY_SELF_TESTS';console.log('AdjacentStatementBoundarySelfTests='+adjacentBoundarySelfTests(ts)+' PASS');
 stage='FOUR_CURRENT_SERVICE_PATCHES';const services=[];
 for(const spec of SERVICES){serviceUnderReview=spec.file;
  const old=snapshots.get(key(sourcePath(spec.file)));need(old,'SOURCE_CHECKPOINT_CHANGED');
  const prepared=serviceDraft(ts,spec,old.text);services.push(prepared);modules.set(prepared.file,prepared.text);
 }
 serviceUnderReview=null;
 need(modules.size===12&&services.reduce((n,s)=>n+s.edits.length,0)===16,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedEightModuleAccountAccessAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');
 console.log('PreviouslyCompiledModulesReusedUnchanged=8');
 for(const service of services)console.log('CitizenCommunicationDraft='+service.file+' Edits='+service.edits.length+' ExistingQueryCallsPreserved='+service.existingQueryCallsPreserved);
 console.log('AllBytesOutsideSixteenServiceEditsPreserved=PASS');
 console.log('AllExistingSqlAndQueryParameterExpressionsPreserved=PASS');
 console.log('SameClientSameTransactionAttestationBeforeMetadataAndActorChecks=PASS');
 console.log('ReportOriginalMetadataAndTimeoutOrderingPreserved=PASS');
 console.log('ReplyInbox027MetadataVisibilityAndCredentialChecks=UNCHANGED');
 console.log('ReportMessageOwnershipAdminVersionReplayAndReceiptLogicOutsideEdits=UNCHANGED');
 console.log('HelpProgressReadOnlyTransactionAndSingleSnapshotSql=UNCHANGED');
 console.log('InboxSeenAndSourceLockBehaviorOutsideEdits=UNCHANGED');
 console.log('NewDatabaseFunctionsOrLookupGrants=0');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 stage='TWELVE_MODULE_NO_EMIT_COMPILE';const overlays=new Map([...modules].map(([file,text])=>[key(path.join(ROOT,...file.split('/'))),text]));
 const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=12');console.log('CompilerOutputWritten=false');
 stage='FINAL_SOURCE_PRESERVATION';
 for(const saved of snapshots.values())need(hash(read(saved.filename,2*1024*1024))===saved.sha256,'SOURCE_CHECKPOINT_CHANGED');
 need(discover().length===108&&hash(read(priorFile,5*1024*1024))===ACCOUNT_SHA
  &&hash(read(accessFile,20*1024*1024))===ACCESS_SHA&&hash(read(sourceFile,1024*1024))===SOURCE_SHA,'CHECKPOINT_MISMATCH');
 const bundle={kind:'BETA_CITIZEN_COMMUNICATION_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  accountReviewFolder:ACCOUNT_FOLDER,accountReviewSha256:ACCOUNT_SHA,
  accessObservationSha256:ACCESS_SHA,sourceSnapshotSha256:SOURCE_SHA,
  proposedDeploymentId:prior.proposedDeploymentId,sourceFileManifest:access.sourceFileManifest,
  sourceModules:[...modules].map(([file,text])=>({file,text,sha256:hash(text)})),
  citizenCommunicationEdits:services.map(({file,edits,existingQueryCallsPreserved,attestationPlacement})=>({file,edits,existingQueryCallsPreserved,attestationPlacement})),
  inheritedSqlAndGrantReview:{status:'UNCHANGED_REFERENCED_DATA_NOT_APPLIED',accountReviewFolder:ACCOUNT_FOLDER,
   accountReviewSha256:ACCOUNT_SHA,accidentReviewSha256:ACCIDENT_SHA,additionalPublicFunctionChanges:0,newPrivateFunctions:0,newGrants:0},
  invariants:{outsideSixteenServiceEdits:'UNCHANGED_BYTES',existingQueryCallsAndArguments:'UNCHANGED_BYTES',
   attestation:'SAME_EXISTING_TRANSACTION_CLIENT_BEFORE_METADATA_AND_ACTORS',
   reportOrdering:'ATTEST_BEFORE_ORIGINAL_METADATA; ORIGINAL_TIMEOUT_STATEMENTS_RETAINED_IN_PLACE',
   messageHelpInboxOrdering:'AFTER_EXISTING_TIMEOUTS_BEFORE_EXISTING_METADATA',
   scopeFailure:'EXISTING_SERVICE_FAILURE_CLASS_AND_503_NO_FALLBACK',
   replyInboxMigration027:'ORIGINAL_QUERY_AND_METADATA_PREDICATES_PRESERVED',
   visibilityOwnershipCredentialVersionsAndReplay:'UNCHANGED_PER_SERVICE_NOT_RUNTIME_VERIFIED',
   helpProgress:'READ_ONLY_TRANSACTION_AND_ORIGINAL_SINGLE_SNAPSHOT_QUERY_PRESERVED',
   inboxSeenAndSourceLocks:'UNCHANGED_SOURCE_NOT_EXECUTED',
   routesAuthenticationMiddlewareHttpAndMobile:'UNCHANGED',photosEnabled:false},
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:12,
   earlier37AccountMocks:'OPERATOR_REPORTED_NOT_REEXECUTED_IN_THIS_PREVIEW',
   communicationServiceRuntimeMocks:'NOT_EXECUTED',realDatabasePrivilegesOwnershipAndAuthorization:'NOT_TESTED',
   reportMessageInboxSeenStatusAndReceiptMutations:'NOT_EXECUTED',HTTPAndActualRuntimeRoleSession:'NOT_EXECUTED',
   securityAuthorizationOrConcurrencyProof:false},
  remaining:['controlled mocks for the four new attestation paths before real fixtures',
   'separate approval before synthetic accounts, reports, threads, messages, inbox events or seen receipts',
   'remaining route-level scopes and dispatch/citation/vehicle/receipt consumers',
   'review effective SQL and column privileges including actor/source row-lock requirements',
   'actual restricted-role login cannot be proven by administrator SET ROLE',
   'Render listener, trusted ingress, startup readiness and end-to-end sessions',
   'private photo adapter deferred; no photo routes/files/tables/permissions changed',
   'no permanent installation or release approval is implied'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');need(encoded.length<=5*1024*1024,'INPUT_LIMIT_EXCEEDED');
 stage='NEW_LOCAL_REVIEW_FILES';plain(root);const relative=path.win32.relative(ROOT,root);
 need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-citizen-communication-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(root,name);
 fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'citizen-communication-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const summary={kind:'BETA_CITIZEN_COMMUNICATION_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'citizen-communication-integration.review.json',bytes:encoded.length,sha256:hash(encoded),
  accountReviewSha256:ACCOUNT_SHA,sourceFilesChecked:108,sourceModulesTypeChecked:12,
  reportEdits:4,messageEdits:4,helpProgressEdits:4,inboxEdits:4,noEmitTypeChecksPassed:true,
  existingQueryCallsAndArgumentsPreserved:true,newSqlFunctionsOrGrants:0,sqlExecuted:false,applicationCodeExecuted:false,
  databaseConnected:false,sourceOrEnvModified:false,originalReviewFilesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
 console.log('CitizenCommunicationIntegrationMetadataSHA256='+summary.sha256);
 console.log('BETA_CITIZEN_COMMUNICATION_INTEGRATION_PREVIEW_PREPARED');
 console.log('ActualApplicationModulesSqlBcryptOrJwtExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
 console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');
 console.log('AccountsReportsMessagesInboxEventsSeenReceiptsOrTokensCreated=false');
 console.log('RuntimeAuthenticationOwnershipReplayAndMutationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_CITIZEN_COMMUNICATION_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
 if(serviceUnderReview)console.error('ServiceUnderReview='+serviceUnderReview);
 if(sourceShapeCheck)console.error('SourceShapeCheck='+sourceShapeCheck);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);
 console.error('No permissions or source were changed. Do not repair hashes, install drafts, or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source contents or review JSON.');
}
