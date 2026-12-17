// BETA BACKEND COVERAGE REVIEW — LOCAL METADATA ONLY, NOT AN INSTALLER.
// Save as Backend/src/tests/betaBackendCoverageReview.js.
// Syntax-check, then --review-local-only from the project root.
// Reads the pinned 16-module review, access observations, original schema export,
// and 108 current non-test TypeScript files. Parses source as DATA with the local
// TypeScript compiler. NO VM, eval, application imports, prior-helper execution,
// database client, password prompt, certificates, .env, source writes or grants.
// Writes ONLY two NEW metadata review files under LOCALAPPDATA, outside repo.
//
// IMPORTANT: legacy strings inside a reviewed module are NOT automatically
// covered. Imported/called attestation names and retained database text are
// observations, NOT call-path, authorization, readiness or grant-minimum proof.
// Photo classification is a FILE-NAME signal, NOT proof endpoints are disabled.
// This review does not compile, execute handlers/SQL, audit provider privileges,
// classify server warnings or declare the backend beta-ready.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const OP_FOLDER='beta-operational-scope-2026-12-05T14-33-26-875Z-51b8f976-a9df-48b2-99b9-c53f1293de03';
const OP_SHA='ff378f394282f5d78b46954010a94b941dba60ae0ec8c2f1f1f6666f0a44ff43';
const ACCESS_FOLDER='beta-backend-access-2026-12-04T20-24-27-952Z-1b8814dd-6348-47a2-9d6e-357044bf1ebb';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
let stage='INPUT',checkName=null,fileUnderReview=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED',
 'TYPESCRIPT_593_REQUIRED','SOURCE_PARSE_REVIEW_REQUIRED','COVERAGE_SELF_TEST_FAILED',
 'BASELINE_MARKER_INVENTORY_MISMATCH','OUTPUT_PATH_REVIEW_REQUIRED']);
function need(ok,issue){if(!ok){const e=new Error('COVERAGE_REFUSED');e.safeIssue=issue;throw e;}}
const hash=value=>createHash('sha256').update(value).digest('hex');
const utf8=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
const json=bytes=>JSON.parse(utf8(bytes).replace(/^\uFEFF/,''));
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
function relativeName(value){
 need(typeof value==='string'&&value.length>0&&/^[A-Za-z0-9_./-]+$/.test(value)
  &&!value.split('/').some(part=>part==='..'||part==='.'||part==='')&&!path.isAbsolute(value),'INPUT_PATH_REVIEW_REQUIRED');
 return value;
}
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
function parse(ts,file,text){
 const sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 need(sf.parseDiagnostics.length===0,'SOURCE_PARSE_REVIEW_REQUIRED');return sf;
}
function lineOf(sf,node){return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line+1;}
const deferredPhoto=file=>/^(?:routes\/(?:accidentPhoto)|services\/(?:accidentEvidence|citizenReportPhoto))/i.test(file);
function category(file,modified){
 if(modified.has(file))return 'REVIEWED_MODULE_WITH_RETAINED_TEXT_NOT_WHOLE_PATH_PROOF';
 if(deferredPhoto(file))return 'DEFERRED_PHOTO_BY_NAME_ENDPOINT_BLOCKING_NOT_PROVEN';
 return 'UNMODIFIED_NONPHOTO_MODULE_REQUIRES_REVIEW';
}
function markerRows(file,text,modified){
 const out=[];let line=0;
 for(const source of text.split('\n')){
  line++;
  if(/police_app_rebuild_012_test|ISOLATED_TEST|current_database\s*\(/i.test(source))
   out.push({file,line,category:category(file,modified),
    mentionsLocalDatabase:/police_app_rebuild_012_test/i.test(source),
    mentionsIsolatedScope:/ISOLATED_TEST/i.test(source),
    mentionsDatabaseCall:/current_database\s*\(/i.test(source)});
 }
 return out;
}
function safeRoute(value){return typeof value==='string'&&/^\/[A-Za-z0-9_/:.{}-]{0,159}$/.test(value)?value:'PATH_WITHHELD';}
function importedBindings(ts,sf){
 const out=new Map();
 for(const s of sf.statements){
  if(!ts.isImportDeclaration(s)||!ts.isStringLiteral(s.moduleSpecifier))continue;
  const module=s.moduleSpecifier.text;if(!/^[A-Za-z0-9_./-]+$/.test(module))continue;
  const clause=s.importClause;if(!clause)continue;
  if(clause.name)out.set(clause.name.text,module);
  const named=clause.namedBindings;
  if(named&&ts.isNamedImports(named))for(const element of named.elements)out.set(element.name.text,module);
 }
 return out;
}
function sourceObservations(ts,file,sf){
 const imports=importedBindings(ts,sf),markers=[],listeners=[],proxySettings=[],mounts=[],rawErrorLogs=[],poolConstructors=[];
 const calls=nodes(ts,sf,n=>ts.isCallExpression(n));
 for(const call of calls){
  const e=call.expression;
  if(ts.isIdentifier(e)&&/^(?:assertDeploymentScope|requireReviewed[A-Za-z0-9_]*Deployment)$/.test(e.text))
   markers.push({line:lineOf(sf,call),identifier:e.text,kind:'DIRECT_IDENTIFIER_REFERENCE_NOT_CALL_PATH_PROOF'});
  if(!ts.isPropertyAccessExpression(e))continue;
  const method=e.name.text;
  if(method==='listen'){
   const value=call.arguments[1];
   const host=value&&ts.isStringLiteral(value)?value.text:null;
   listeners.push({file,line:lineOf(sf,call),hostKind:host===null?'NON_LITERAL_NOT_EVALUATED':
     ['127.0.0.1','::1','localhost'].includes(host)?'LITERAL_LOOPBACK':host==='0.0.0.0'?'LITERAL_ALL_IPV4_INTERFACES':'OTHER_LITERAL_WITHHELD',
    hostLiteral:['127.0.0.1','::1','localhost','0.0.0.0'].includes(host)?host:undefined,
    portKind:call.arguments[0]&&ts.isIdentifier(call.arguments[0])?'IDENTIFIER_NOT_EVALUATED':'OTHER_EXPRESSION_NOT_EVALUATED'});
  }
  if(method==='set'&&call.arguments[0]&&ts.isStringLiteral(call.arguments[0])&&call.arguments[0].text==='trust proxy'){
   const value=call.arguments[1];
   proxySettings.push({file,line:lineOf(sf,call),valueKind:!value?'MISSING':ts.isIdentifier(value)?'IDENTIFIER_OR_BOOLEAN':ts.isNumericLiteral(value)?'HOP_COUNT_LITERAL':'OTHER_NOT_EVALUATED',
    identifier:value&&ts.isIdentifier(value)&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(value.text)?value.text:undefined,
    proof:'EXPRESSION_OBSERVATION_NOT_PROVIDER_TRUST_PROOF'});
  }
  if(method==='use'&&call.arguments[0]&&ts.isStringLiteral(call.arguments[0])){
   const mount=safeRoute(call.arguments[0].text);
   for(const arg of call.arguments.slice(1))if(ts.isIdentifier(arg)&&imports.has(arg.text)){
    const module=imports.get(arg.text);
    const moduleName=module.replace(/^\.\//,'')+'.ts';
    mounts.push({file,line:lineOf(sf,call),path:mount,module,
     photoNamed:deferredPhoto(moduleName)||/photo|attachment/i.test(module)});
   }
  }
  if(e.expression&&ts.isIdentifier(e.expression)&&e.expression.text==='console'&&method==='error'&&call.arguments.length>1){
   let p=call.parent,catchName=null;
   while(p){if(ts.isCatchClause(p)&&p.variableDeclaration&&ts.isIdentifier(p.variableDeclaration.name)){catchName=p.variableDeclaration.name.text;break;}p=p.parent;}
   if(catchName&&call.arguments.slice(1).some(arg=>ts.isIdentifier(arg)&&arg.text===catchName))
    rawErrorLogs.push({file,line:lineOf(sf,call),kind:'CAUGHT_ERROR_IDENTIFIER_PASSED_DIRECTLY_NOT_CONTENT_AUDITED'});
  }
 }
 for(const expression of nodes(ts,sf,n=>ts.isNewExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='Pool')){
  const argument=expression.arguments&&expression.arguments[0];
  poolConstructors.push({file,line:lineOf(sf,expression),optionsKind:argument&&ts.isObjectLiteralExpression(argument)?'OBJECT_LITERAL':
    argument&&ts.isCallExpression(argument)?'FACTORY_CALL_NOT_EXECUTED':'OTHER_NOT_EVALUATED',
   explicitSslOptionInObjectLiteral:!!(argument&&ts.isObjectLiteralExpression(argument)&&argument.properties.some(p=>p.name&&p.name.getText(sf)==='ssl'))});
 }
 const photoImports=[...new Set([...imports.values()].filter(module=>/photo|accidentEvidence/i.test(module)))].sort();
 return {file,directAttestationReferences:markers,listeners,proxySettings,mounts,rawErrorLogs,poolConstructors,photoImports,
  entryPointDirectAttestationReference:markers.length>0,
  loopbackSocketCheckTextObserved:/isPrivateLoopback\(req\.socket\.remoteAddress\)/.test(sf.text)};
}
function selfTests(ts){
 let passed=0;
 const test=work=>{work();passed++;};
 const assert=value=>need(value,'COVERAGE_SELF_TEST_FAILED');
 const refuses=work=>{let caught;try{work();}catch(e){caught=e;}assert(caught&&SAFE.has(caught.safeIssue));};
 test(()=>assert(relativeName(path.relative(SRC,path.join(SRC,'services','example.ts')).replace(/\\/g,'/'))==='services/example.ts'));
 test(()=>refuses(()=>relativeName('../outside.ts')));
 test(()=>assert(key(path.join(SRC,'services','deploymentScope.ts'))===key(path.join(SRC,'services','DEPLOYMENTSCOPE.TS'))));
 test(()=>assert(deferredPhoto('services/accidentEvidenceStorageConfig.ts')&&!deferredPhoto('routes/accidentSceneRoutes.ts')));
 test(()=>assert(category('routes/citizenReportRoutes.ts',new Set())==='UNMODIFIED_NONPHOTO_MODULE_REQUIRES_REVIEW'));
 test(()=>{const sf=parse(ts,'fixture.ts',"import r from './routes/accidentPhotoReadRoutes'; app.use('/photos',r); app.listen(port,'127.0.0.1');");
  const o=sourceObservations(ts,'fixture.ts',sf);assert(o.listeners[0].hostKind==='LITERAL_LOOPBACK'&&o.mounts[0].photoNamed===true);});
 test(()=>refuses(()=>parse(ts,'bad.ts','const = ;')));
 test(()=>assert(markerRows('a.ts',"const x='ISOLATED_TEST_ONLY'; // current_database()",new Set()).length===1));
 return passed;
}
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--review-local-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA BACKEND COVERAGE: static metadata only; no source or permission changes.');
 console.log('CoverageHelperRevision=1_PINNED_SIXTEEN_MODULE_REVIEW');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));
 need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 console.log('CoveragePathAndAstSelfTests='+selfTests(ts)+' PASS');
 const appData=process.env.LOCALAPPDATA;
 need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 const opPath=path.join(reviewRoot,OP_FOLDER,'operational-scope-integration.review.json');
 const summaryPath=path.join(reviewRoot,OP_FOLDER,'review-summary.json');
 const accessPath=path.join(reviewRoot,ACCESS_FOLDER,'backend-access-observations.review.json');
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 stage='PINNED_SIXTEEN_MODULE_REVIEW';
 const opBytes=read(opPath,18*1024*1024),summaryBytes=read(summaryPath,1024*1024);
 const accessBytes=read(accessPath,18*1024*1024),sqlBytes=read(sqlPath,1024*1024);
 const b=json(opBytes),summary=json(summaryBytes),access=json(accessBytes);
 function checkpoint(name,value){checkName=name;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('OPERATIONAL_BUNDLE_SHA256',hash(opBytes)===OP_SHA);
 checkpoint('ACCESS_OBSERVATION_SHA256',hash(accessBytes)===ACCESS_SHA);
 checkpoint('ORIGINAL_SQL_SHA256',hash(sqlBytes)===SOURCE_SHA);
 checkpoint('PRODUCER_OPERATIONAL_COMPLETION_FIELDS',b.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_ONLY'
  &&b.schemaVersion===1&&b.installReady===false&&b.sourceSnapshotSha256===SOURCE_SHA
  &&b.accessObservationSha256===ACCESS_SHA
  &&summary.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1
  &&summary.sha256===OP_SHA&&summary.bytes===opBytes.length&&summary.installReady===false
  &&summary.sourceFilesVerified===108&&summary.totalDraftModules===16&&summary.noEmitTypeChecksPassed===true);
 checkpoint('SOURCE_AND_OVERLAY_INVENTORIES',Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108
  &&Array.isArray(b.sourceModules)&&b.sourceModules.length===16);
 checkpoint('ACCESS_UNRESOLVED_ARRAY',Array.isArray(access.unresolvedQueryCandidateLocations)&&access.unresolvedQueryCandidateLocations.length===19);
 checkName=null;
 stage='CURRENT_108_SOURCE_FILES';
 const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of b.sourceFileManifest){
  const name=relativeName(item.file);fileUnderReview=name;
  need(!seen.has(name)&&currentSet.has(name)&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const filename=path.join(SRC,...name.split('/')),bytes=read(filename,2*1024*1024);
  need(bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(name,{file:name,filename,text:utf8(bytes),bytes:bytes.length,sha256:hash(bytes)});seen.add(name);
 }
 need(seen.size===108&&current.every(name=>seen.has(name)),'SOURCE_CHECKPOINT_CHANGED');fileUnderReview=null;
 const modules=new Map();
 for(const m of b.sourceModules){
  checkpoint('DRAFT_MODULE_PATH_AND_BYTE_HASH',typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256);
  const name=relativeName(m.file.slice('Backend/src/'.length));
  need(!modules.has(name)&&(snapshots.has(name)||name==='services/deploymentScope.ts'),'CHECKPOINT_MISMATCH');
  modules.set(name,{file:name,text:m.text,sha256:m.sha256});
 }
 need(modules.size===16&&modules.has('services/deploymentScope.ts'),'CHECKPOINT_MISMATCH');checkName=null;
 const effective=new Map(snapshots);for(const [name,m]of modules)effective.set(name,m);
 stage='BASELINE_AND_CANDIDATE_COVERAGE';
 const modified=new Set(modules.keys());
 const baselineMarkers=[...snapshots.values()].flatMap(s=>markerRows(s.file,s.text,new Set()));
 const baselineMarkerFiles=new Set(baselineMarkers.map(m=>m.file));
 need(baselineMarkers.length===49&&baselineMarkerFiles.size===22,'BASELINE_MARKER_INVENTORY_MISMATCH');
 const candidateMarkers=[...effective.values()].flatMap(s=>markerRows(s.file,s.text,modified));
 const candidateMarkerFiles=[...new Set(candidateMarkers.map(m=>m.file))].sort();
 const remaining=candidateMarkerFiles.filter(name=>!modified.has(name)&&!deferredPhoto(name));
 const deferredMarkers=candidateMarkerFiles.filter(name=>!modified.has(name)&&deferredPhoto(name));
 const reviewedMarkerModules=candidateMarkerFiles.filter(name=>modified.has(name));
 const observations=[];
 for(const [name,item]of effective){fileUnderReview=name;observations.push(sourceObservations(ts,name,parse(ts,name,item.text)));}
 fileUnderReview=null;
 const listeners=observations.flatMap(o=>o.listeners),proxySettings=observations.flatMap(o=>o.proxySettings);
 const mounts=observations.flatMap(o=>o.mounts),photoMounts=mounts.filter(m=>m.photoNamed);
 const rawErrors=observations.flatMap(o=>o.rawErrorLogs),poolConstructors=observations.flatMap(o=>o.poolConstructors);
 const entry=observations.find(o=>o.file==='index.ts');
 const proxy=observations.find(o=>o.file==='middleware/privateHttpsProxy.ts');
 const mixedPhotoImportModules=observations.filter(o=>o.photoImports.length>0&&!deferredPhoto(o.file)).map(o=>({file:o.file,imports:o.photoImports}));
 const unresolved=access.unresolvedQueryCandidateLocations.map(q=>{
  const name=relativeName(q.file);need(snapshots.has(name)&&Number.isInteger(q.line)&&q.line>0,'CHECKPOINT_MISMATCH');
  return {file:name,line:q.line,column:Number.isInteger(q.column)?q.column:undefined,
   reasons:Array.isArray(q.reasons)?q.reasons.filter(v=>typeof v==='string'&&/^[A-Z0-9_]+$/.test(v)):[],
   flags:Array.isArray(q.flags)?q.flags.filter(v=>typeof v==='string'&&/^[A-Z0-9_]+$/.test(v)):[],
   moduleReviewStatus:modified.has(name)?'QUERY_RETAINED_IN_REVIEWED_MODULE_NOT_RESOLVED_BY_THIS_AUDIT':
    deferredPhoto(name)?'PHOTO_NAMED_MODULE_REACHABILITY_REVIEW_REQUIRED':'CURRENT_UNMODIFIED_QUERY_STILL_REQUIRES_REVIEW'};
 });
 const findings=[];
 for(const file of remaining)findings.push({kind:'UNMODIFIED_CORE_LEGACY_MARKERS',file,action:'Review route/helper scope explicitly; no automatic replacement or exemption.'});
 if(listeners.some(l=>l.hostKind==='LITERAL_LOOPBACK'))findings.push({kind:'HOSTING_LISTENER_LITERAL_LOOPBACK',action:'Prepare and test explicit hosting mode while preserving local restrictions.'});
 if(proxy&&proxy.loopbackSocketCheckTextObserved)findings.push({kind:'CURRENT_INGRESS_LOOPBACK_SOCKET_RESTRICTION',file:proxy.file,action:'Provider-specific ingress/proxy policy remains unreviewed and unchanged.'});
 if(entry&&!entry.entryPointDirectAttestationReference)findings.push({kind:'NO_DIRECT_ENTRY_ATTESTATION_REFERENCE_OBSERVED',file:'index.ts',action:'Trace and design startup readiness; this is not a whole-import-graph proof.'});
 if(photoMounts.length||mixedPhotoImportModules.length)findings.push({kind:'PHOTO_MOUNTS_OR_IMPORTS_STILL_PRESENT',action:'Explicit beta endpoint deferral is not proven by a disabled metadata flag or file naming.'});
 if(rawErrors.length)findings.push({kind:'DIRECT_RAW_CAUGHT_ERROR_LOGGING_OBSERVED',count:rawErrors.length,action:'Review fixed diagnostic replacements without changing authorization or response semantics.'});
 findings.push({kind:'APPLICATION_PERMISSION_PLAN_NOT_APPROVED',action:'Review exact table/column/function grants, lock-only requirements and trigger dependencies; no blanket grants.'});
 findings.push({kind:'REAL_LOGIN_AND_END_TO_END_TESTS_NOT_RUN',action:'No runtime principal, actor ownership, HTTP, replay, mutations or concurrency proof is implied.'});
 console.log('PinnedSixteenModuleReviewAccessAndSourceSql=PASS');console.log('All108CurrentSourceHashesMatched=PASS');
 console.log('ParsedEffectiveCandidateModules='+effective.size);
 console.log('ReviewedOverlayModuleCount='+modules.size);
 console.log('BaselineLegacyMarkerLines=49');console.log('BaselineLegacyMarkerFiles=22');
 console.log('CandidateLegacyMarkerLines='+candidateMarkers.length);console.log('CandidateLegacyMarkerFiles='+candidateMarkerFiles.length);
 console.log('ReviewedModulesRetainingLegacyTextNotWholePathProof='+reviewedMarkerModules.length);
 for(const file of reviewedMarkerModules)console.log('ReviewedMarkerModule='+file);
 console.log('UnmodifiedNonPhotoLegacyMarkerFiles='+remaining.length);
 for(const file of remaining)console.log('NeedsCoreScopeReview='+file);
 console.log('UnmodifiedPhotoNamedLegacyMarkerFiles='+deferredMarkers.length);
 for(const file of deferredMarkers)console.log('DeferredPhotoMarkerModule='+file);
 console.log('DirectAttestationIdentifierReferencesNotReachabilityProof='+observations.reduce((n,o)=>n+o.directAttestationReferences.length,0));
 for(const l of listeners)console.log('ListenerObservation='+l.file+':'+l.line+' '+l.hostKind);
 for(const p of proxySettings)console.log('ProxyObservation='+p.file+':'+p.line+' '+p.valueKind+' '+(p.identifier||''));
 console.log('StaticPhotoNamedMounts='+photoMounts.length);
 for(const mount of photoMounts)console.log('PhotoMountObservation='+mount.file+':'+mount.line+' '+mount.path+' '+mount.module);
 console.log('NonPhotoNamedModulesImportingPhotoOrEvidenceCode='+mixedPhotoImportModules.length);
 for(const m of mixedPhotoImportModules)console.log('MixedPhotoImportModule='+m.file);
 console.log('DirectRawCaughtErrorLoggingLocations='+rawErrors.length);
 for(const r of rawErrors.slice(0,20))console.log('RawErrorLogReview='+r.file+':'+r.line);
 if(rawErrors.length>20)console.log('RawErrorLogLocationsShown=20 of '+rawErrors.length+'; complete metadata retained.');
 console.log('PriorUnresolvedQuerySitesStillNotResolvedByThisAudit='+unresolved.length);
 for(const q of unresolved)console.log('RetainedQueryReview='+q.file+':'+q.line+' '+q.moduleReviewStatus);
 stage='INPUT_RECHECK';
 need(hash(read(opPath,18*1024*1024))===OP_SHA&&hash(read(summaryPath,1024*1024))===hash(summaryBytes)
  &&hash(read(accessPath,18*1024*1024))===ACCESS_SHA&&hash(read(sqlPath,1024*1024))===SOURCE_SHA,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');
 stage='NEW_METADATA_REVIEW_FOLDER';plain(reviewRoot);
 const relative=path.win32.relative(ROOT,reviewRoot);
 need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-backend-coverage-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const report={kind:'BETA_BACKEND_COVERAGE_REVIEW_ONLY',schemaVersion:1,installReady:false,
  operationalReviewSha256:OP_SHA,accessObservationSha256:ACCESS_SHA,sourceSnapshotSha256:SOURCE_SHA,
  sourceFilesVerified:108,reviewedOverlayModules:16,effectiveModuleCount:effective.size,
  sourceFileManifest:b.sourceFileManifest,baselineMarkers,candidateMarkers,
  reviewedModulesRetainingLocalText:reviewedMarkerModules,unmodifiedNonPhotoLegacyMarkerFiles:remaining,
  photoNamedLegacyMarkerFiles:deferredMarkers,sourceObservations:observations,unresolvedQueriesRetained:unresolved,
  listenerObservations:listeners,proxyObservations:proxySettings,poolConstructorObservations:poolConstructors,
  staticPhotoNamedMounts:photoMounts,mixedPhotoImportModules,directRawCaughtErrorLogs:rawErrors,findings,
  limitations:['Static AST/text observations, not a call-path or complete scope-coverage proof',
   'Reviewed module and photo file-name categories do not prove every handler is safe or disabled',
   'Prior SQL references and inferred operations are not approved minimum grants',
   'Compiler/application/SQL execution, actual role login, ownership, replay and concurrency not tested here',
   'Provider warning classification and provider-wide privilege/SECURITY DEFINER audit not performed',
   'Hosting listener, proxy trust, startup readiness and deferred-photo routing are NOT modified',
   'Metadata report contains no copied SQL, source snippets, credentials or application records',
   'Local review ACL privacy is not audited'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');
 fs.writeFileSync(path.join(destination,'backend-coverage.review.json'),encoded,{flag:'wx',mode:0o600});
 const summaryOut={kind:'BETA_BACKEND_COVERAGE_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'backend-coverage.review.json',bytes:encoded.length,sha256:hash(encoded),operationalReviewSha256:OP_SHA,
  sourceFilesVerified:108,reviewedOverlayModules:16,effectiveModules:effective.size,
  unmodifiedNonPhotoLegacyMarkerFiles:remaining.length,photoNamedMarkerFiles:deferredMarkers.length,
  photoNamedMounts:photoMounts.length,directRawCaughtErrorLogs:rawErrors.length,priorUnresolvedQuerySites:unresolved.length,
  originalInputsRecheckedUnchanged:true,sourceModified:false,databaseConnected:false,grantsGeneratedOrApplied:false,
  applicationCodeExecuted:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(summaryOut,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
 console.log('BackendCoverageMetadataSHA256='+summaryOut.sha256);console.log('BETA_BACKEND_COVERAGE_REVIEW_PREPARED');
 console.log('Meaning=Static coverage observations, NOT complete scope coverage, approved grants or deployment readiness.');
 console.log('ApplicationPriorHelperOrSqlCodeExecuted=false');console.log('CompilerUsedForParsingOnly=true');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');
 console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');
 console.log('RuntimeAuthenticationAuthorizationReplayAndMutationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_BACKEND_COVERAGE_REVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(checkName)console.error('CheckpointCheck='+checkName);if(fileUnderReview)console.error('SourceUnderReview='+fileUnderReview);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);
 console.error('No permissions or source were changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');
}
