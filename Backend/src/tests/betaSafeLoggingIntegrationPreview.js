// BETA SAFE LOGGING — THIRTY-EIGHT MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaSafeLoggingIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. No install or apply mode.
// Pins the successful 27-module readiness review, source SQL and 108 file hashes.
// Matches exactly the 14 prior direct console.error caught-binding observations
// across 11 previously unmodified files. Replaces only their argument lists with
// one fixed bounded diagnostic code; no raw exception/request/stack arguments.
// Reuses all 27 previous draft modules unchanged. No new runtime module is added.
// Restores patches to prove all bytes outside the 14 arguments are unchanged;
// compares every existing query SQL/parameter expression in each changed file.
// Refuses obvious calls/await/assignments/updates in removed log arguments.
// Executes only each NEW fixed-literal console.error call into an inert mock sink,
// NOT a controller, middleware, auth, catch block, status mapping or actual stderr.
// No raw exception object, source .env, certificate, pool, SQL, bcrypt/JWT, photo,
// business handler, prior helper, real timer, HTTP listener or network execution.
// VM organizes trusted pinned source, NOT hostile-code isolation.
// This closes only the prior narrowly defined logging finding; not all logging,
// response sanitization, arbitrary getter effects or privacy/security correctness.
// Baseline and 38-module overlay compile in memory; no compiler/source output.
// Writes ONLY two NEW local review JSON files outside repo. No permissions,
// seeds, app/probe edits, Git actions or Render deploy. Old reviews unchanged.
// Prior mock/34-case HTTP fixtures are references, NOT re-executed by this helper.
// Real runtime permissions/auth/business/lifecycle and photo tests remain pending.
// REVIEW FILES CONTAIN SOURCE/SQL LITERALS: do not paste/share the files.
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
 'THROTTLE_DECLARATION_REVIEW_REQUIRED','STARTUP_SOURCE_REVIEW_REQUIRED','STARTUP_MOCK_ASSERTION_FAILED','STARTUP_TRANSPILE_FAILED','STARTUP_DECLARATION_REVIEW_REQUIRED','PROXY_SOURCE_REVIEW_REQUIRED','PROXY_TRANSPILE_FAILED','PROXY_MOCK_ASSERTION_FAILED','EXPRESS_4_REVIEW_REQUIRED','READINESS_SOURCE_REVIEW_REQUIRED','READINESS_TRANSPILE_FAILED','READINESS_MOCK_ASSERTION_FAILED','LOGGING_SOURCE_REVIEW_REQUIRED','LOGGING_MOCK_ASSERTION_FAILED']);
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
// -- SAFE LOGGING SPECIFIC FUNCTIONS --
const POLICY='services/betaStartupConfig.ts',MONITOR='services/betaReadiness.ts';
const SITES=[
 {file:'controllers/backupController.ts',lines:[62]},
 {file:'controllers/citizenCitationController.ts',lines:[47]},
 {file:'controllers/citizenPaymentController.ts',lines:[191]},
 {file:'controllers/incidentController.ts',lines:[91]},
 {file:'controllers/incidentUpdateController.ts',lines:[205]},
 {file:'controllers/trafficStopController.ts',lines:[68]},
 {file:'middleware/auth.ts',lines:[88]},
 {file:'routes/backupRoutes.ts',lines:[60]},
 {file:'routes/citizenHelpRoutes.ts',lines:[58,102]},
 {file:'routes/citizenPaymentRoutes.ts',lines:[60,108]},
 {file:'routes/sessionRoutes.ts',lines:[50,98]}
];
function shape(tag,ok){shapeCheck=tag;need(ok,'LOGGING_SOURCE_REVIEW_REQUIRED');}
function parse(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function directRawCalls(ts,sf){
 // Deliberately the SAME narrow definition as the original coverage review:
 // console.error with >1 argument and the nearest catch binding passed directly
 // in arguments after the first. NOT a complete logging/response/privacy audit.
 return nodes(ts,sf,n=>ts.isCallExpression(n)).filter(call=>{
  const e=call.expression;if(!ts.isPropertyAccessExpression(e)||!ts.isIdentifier(e.expression)||e.expression.text!=='console'||e.name.text!=='error'||call.arguments.length<=1)return false;
  let p=call.parent,catchName=null;
  while(p){if(ts.isCatchClause(p)&&p.variableDeclaration&&ts.isIdentifier(p.variableDeclaration.name)){catchName=p.variableDeclaration.name.text;break;}p=p.parent;}
  return !!catchName&&call.arguments.slice(1).some(arg=>ts.isIdentifier(arg)&&arg.text===catchName);
 });
}
function queryArguments(ts,sf){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query').map(call=>call.arguments.map(arg=>arg.getText(sf)));}
function edit(source,start,end,after,kind){return{start,end,before:source.slice(start,end),after,kind};}
function patch(source,edits){
 const sorted=[...edits].sort((a,b)=>a.start-b.start);let result='',cursor=0;
 for(const e of sorted){need(e.start>=cursor&&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');result+=source.slice(cursor,e.start);e.candidateStart=result.length;result+=e.after;e.candidateEnd=result.length;cursor=e.end;}
 result+=source.slice(cursor);let restored=result;
 for(const e of [...sorted].reverse()){need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);}
 need(restored===source,'PATCH_PRESERVATION_FAILED');return result;
}
function obviousSideEffects(ts,node){return nodes(ts,node,n=>ts.isCallExpression(n)||ts.isNewExpression(n)||ts.isAwaitExpression(n)||ts.isDeleteExpression(n)
 ||(ts.isBinaryExpression(n)&&n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&n.operatorToken.kind<=ts.SyntaxKind.LastAssignment)
 ||((ts.isPrefixUnaryExpression(n)||ts.isPostfixUnaryExpression(n))&&[ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(n.operator))).length>0;}
function loggingDraft(ts,spec,text){
 const sf=parse(ts,spec.file,text),calls=directRawCalls(ts,sf),lines=calls.map(call=>sf.getLineAndCharacterOfPosition(call.getStart(sf)).line+1);
 shape('EXACT_PREVIOUSLY_AUDITED_LOG_LOCATIONS',JSON.stringify(lines)===JSON.stringify(spec.lines));
 const labels=[],edits=[],mocks=[];
 for(let i=0;i<calls.length;i++){
  const call=calls[i];shape('NO_OBVIOUS_SIDE_EFFECTS_IN_REMOVED_LOG_ARGUMENTS',call.arguments.every(arg=>!obviousSideEffects(ts,arg)));
  const basename=path.posix.basename(spec.file,'.ts').replace(/([a-z0-9])([A-Z])/g,'$1_$2').toUpperCase();
  const label='BACKEND_'+basename+'_UNAVAILABLE_'+(i+1);shape('FIXED_BOUNDED_DIAGNOSTIC_LABEL',/^[A-Z0-9_]{1,120}$/.test(label));labels.push(label);
  edits.push(edit(text,call.arguments[0].getStart(sf),call.arguments.at(-1).end,JSON.stringify(label),'FIXED_CODE_ONLY_NO_CAUGHT_ERROR_OR_OTHER_LOG_ARGUMENTS'));
 }
 const candidate=patch(text,edits),after=parse(ts,spec.file,candidate);
 shape('NO_TARGET_DEFINITION_REMAINS_IN_REVIEWED_FILE',directRawCalls(ts,after).length===0);
 const logs=nodes(ts,after,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText(after)==='console'&&n.expression.name.text==='error');
 for(const label of labels){const found=logs.filter(call=>call.arguments.length===1&&ts.isStringLiteral(call.arguments[0])&&call.arguments[0].text===label);shape('ONE_FIXED_LABEL_ONLY_CALL',found.length===1);mocks.push({label,call:found[0].getText(after)});}
 const beforeQueries=queryArguments(ts,sf),afterQueries=queryArguments(ts,after);shape('EXISTING_QUERY_SQL_AND_PARAMETER_EXPRESSIONS_IDENTICAL',JSON.stringify(beforeQueries)===JSON.stringify(afterQueries));
 shapeCheck=null;return{file:'Backend/src/'+spec.file,text:candidate,sha256:hash(candidate),originalSha256:hash(text),edits,labels,mocks,existingQueryCallsPreserved:beforeQueries.length};
}
function logCallMocks(changes){
 let passed=0;
 for(const change of changes)for(const test of change.mocks){
  mockCase='FIXED_LOG_CALL_'+String(passed+1).padStart(2,'0');const recorded=[];
  const context=vm.createContext({console:{error(...args){recorded.push(args);}}},{codeGeneration:{strings:false,wasm:false}});
  // Only the new fixed-literal call executes. No caught-error object, request,
  // database, auth/controller/catch block, response mapping or actual stderr.
  new vm.Script(test.call+';',{filename:'fixed-log-call.mock.js'}).runInContext(context,{timeout:1000});
  need(recorded.length===1&&recorded[0].length===1&&recorded[0][0]===test.label,'LOGGING_MOCK_ASSERTION_FAILED');passed++;console.log('PASS '+mockCase);
 }
 mockCase=null;return{passed,newFixedCallExpressionsOnly:true,actualControllersCatchBranchesAuthenticationOrStderr:false};
}
function effectiveSources(snapshots,modules){
 const effective=new Map([...snapshots.values()].map(s=>[path.relative(SRC,s.filename).replace(/\\/g,'/'),s.text]));
 for(const m of modules.values())effective.set(m.file.slice('Backend/src/'.length),m.text);return effective;
}
function auditDirectDefinition(ts,effective){const results=[];for(const [file,text]of effective){const sf=parse(ts,file,text);for(const call of directRawCalls(ts,sf))results.push({file,line:sf.getLineAndCharacterOfPosition(call.getStart(sf)).line+1});}return results.sort((a,b)=>a.file.localeCompare(b.file)||a.line-b.line);}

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




// -- SAFE LOGGING MAIN --
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA SAFE LOGGING: fourteen fixed diagnostic argument drafts, selected call mocks and compilation only.');console.log('PreviewHelperRevision=1_PINNED_THIRTY_EIGHT_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_SEVEN_MODULE_REVIEW';const basePath=path.join(reviewRoot,BASE_FOLDER,'readiness-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json'),sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('READINESS_PRODUCER_FIELDS',base.kind==='BETA_READINESS_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===27
  &&summary.kind==='BETA_READINESS_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false&&summary.file==='readiness-integration.review.json'&&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===27&&summary.noEmitTypeChecksPassed===true&&summary.readinessMockCases===22);
 checkpointCheck=null;stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');const bytes=read(filename,2*1024*1024);total+=bytes.length;need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));}
 const newNames=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY,MONITOR];
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&newNames.every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);
 need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');const modules=new Map();
 for(const m of base.sourceModules){need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||newNames.includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});}
 need(modules.size===27&&SITES.length===11&&SITES.reduce((n,s)=>n+s.lines.length,0)===14&&SITES.every(s=>!modules.has('Backend/src/'+s.file)),'CHECKPOINT_MISMATCH');
 stage='EXACT_PRIOR_DIRECT_LOGGING_DEFINITION';const before=auditDirectDefinition(ts,effectiveSources(snapshots,modules));const expected=SITES.flatMap(s=>s.lines.map(line=>({file:s.file,line}))).sort((a,b)=>a.file.localeCompare(b.file)||a.line-b.line);
 need(JSON.stringify(before)===JSON.stringify(expected),'LOGGING_SOURCE_REVIEW_REQUIRED');
 stage='FOURTEEN_LOG_ARGUMENT_DRAFTS';const changes=[];
 for(const spec of SITES){sourceUnderReview=spec.file;const change=loggingDraft(ts,spec,snapshots.get(key(sourcePath(spec.file))).text);changes.push(change);modules.set(change.file,{file:change.file,text:change.text,sha256:change.sha256,originalSha256:change.originalSha256});}
 need(modules.size===38&&changes.reduce((n,r)=>n+r.edits.length,0)===14,'PATCH_PRESERVATION_FAILED');for(const m of base.sourceModules)need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');
 sourceUnderReview=null;shapeCheck=null;const remaining=auditDirectDefinition(ts,effectiveSources(snapshots,modules));need(remaining.length===0,'LOGGING_SOURCE_REVIEW_REQUIRED');shapeCheck=null;
 console.log('PinnedTwentySevenModuleReviewAnd108SourceHashes=PASS');console.log('PriorDraftModulesReusedUnchanged=27');console.log('PriorDirectRawCaughtErrorDefinitionMatched=14');
 for(const r of changes)console.log('SafeLoggingDraft='+r.file+' ArgumentEdits='+r.edits.length+' ExistingQueryCallsPreserved='+r.existingQueryCallsPreserved);
 console.log('AllBytesOutsideFourteenLoggingArgumentEditsPreserved=PASS');console.log('ExistingSqlAndQueryParameterExpressions=BYTE_IDENTICAL');console.log('ExistingCatchResponseAuthorizationAndBusinessCodeOutsideLogArguments=BYTE_IDENTICAL');
 console.log('NoObviousCallsAwaitAssignmentsOrUpdatesInRemovedArguments=PASS');console.log('AllReplacementCallsUseOneFixedBoundedStringLiteral=PASS');console.log('PriorDirectCaughtErrorDefinitionRemaining=0');
 console.log('LoggingAuditMeaning=ONLY_PRIOR_DIRECT_CONSOLE_ERROR_DEFINITION_NOT_ALL_LOGGING_RESPONSES_OR_PRIVACY');
 stage='SELECTED_NEW_FIXED_LOG_CALL_MOCKS';const results=logCallMocks(changes);console.log('FixedLoggingCallMockCasesPassed='+results.passed);
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='THIRTY_EIGHT_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');console.log('InMemoryDraftModulesTypeChecked=38');console.log('CompilerOutputWritten=false');stage='FINAL_INPUT_RECHECK';
 for(const [filename,expectedHash,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024]])need(hash(read(filename,max))===expectedHash,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');const name='beta-safe-logging-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_SAFE_LOGGING_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,readinessReviewFolder:BASE_FOLDER,readinessReviewSha256:BASE_SHA,sourceModules:[...modules.values()],fixedLoggingEdits:changes.map(r=>({...r,text:undefined})),fixedLogCallMockResults:results,
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:38,fixedLoggingMocks:'PASS',fixedLoggingMockCases:results.passed,previousMocks:'REFERENCED_NOT_REEXECUTED',priorLoopbackHttpFixtures:'USER_REPORTED_PASS_NOT_REEXECUTED',actualCatchPathsAuthResponsesRoleOrBusinessRuntime:'NOT_RUN',securityProof:false},
  additionalScopeWarnings:['Only the earlier narrowly defined 14 direct console.error caught-binding sites were replaced; this is not a complete log/response/privacy audit',
   'Fixed labels intentionally replace previous diagnostic text and arguments; full caught-error objects, stack/detail/request data are not logged at those sites',
   'Argument expressions were not executed; obvious call/await/assignment/update effects were refused, but arbitrary getter semantics are not proved',
   'Mocks execute only each new fixed-literal console.error call into an inert sink, not the controller/catch block, response mapping, stderr or authentication',
   'The 34 loopback HTTP fixture cases are user-reported prior results, not re-executed by this helper; real business/auth/DB/photo modules were stubbed there',
   'Real runtime login/roles/grants, feature checks, replay/mutations, concurrency, process lifecycle and full local-photo regression remain pending',
   'Existing Free-probe transport evidence does not authorize other topology or provider-wide proxy assumptions; cached readiness is not request authorization'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'safe-logging-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_SAFE_LOGGING_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'safe-logging-integration.review.json',bytes:encoded.length,sha256:hash(encoded),readinessReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,
  sourceFilesVerified:108,reusedModuleCount:27,totalDraftModules:38,changedLoggingFiles:11,loggingArgumentEditCount:14,fixedLoggingMockCases:results.passed,remainingPriorDirectCaughtErrorDefinition:0,noEmitTypeChecksPassed:true,actualApplicationCodeExecuted:false,selectedFixedLogCallsExecutedWithMockSink:true,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('SafeLoggingIntegrationMetadataSHA256='+report.sha256);console.log('BETA_SAFE_LOGGING_INTEGRATION_PREVIEW_PREPARED');console.log('NewFixedLiteralLogCallExpressionsExecutedWithMockSink=true');console.log('ActualApplicationModulesCatchBranchesAuthBusinessAndStderrExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('ActualAuthorizationStatusMappingPermissionsAndBusinessRuntime=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){process.exitCode=1;console.error('BETA_SAFE_LOGGING_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');}
