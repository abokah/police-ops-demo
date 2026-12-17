// SHARED CITIZEN THROTTLE INPUT — TWENTY-THREE MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaSharedThrottleIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. NO install/apply/network mode.
// Pins the completed 20-module photo review, original SQL, backend package and
// all 108 current source byte hashes. Reuses all 20 previous modules unchanged.
// Two edits per route: one import and the existing throttle input expression.
// Adds services/betaCitizenThrottleInput.ts. No other active route/service edit.
//
// LOCAL_TEST: retain req.ip ?? 'unknown'. PRIVATE_SYNTHETIC_BETA: fixed shared
// input per process/service; never consult request IP/forwarding headers there.
// Existing login and registration counter implementations/maxima/windows remain
// byte-identical. Their separate maps/namespaces remain separate. This does NOT
// add account-aware, persistent, distributed or production-grade protection.
// A tester/bot can exhaust the allowance for others. Restart resets remain.
//
// Parses/transpiles only new policy and TWO selected existing counter functions
// into controlled mock contexts. The actual deploymentMode implementation is
// NOT executed: fixtures replace it. Existing counters use mock maps and clocks;
// registration uses local SHA-256 over inert labels only. NO bcrypt, JWT signing,
// credentialLogin/createDemoCitizen, DB clients or full app modules executed.
// VM organizes trusted pinned code; NOT a sandbox for hostile code.
//
// Baseline + 23-module overlay compile in memory. Writes ONLY two NEW review
// files outside repo. No .env/cert reads, network/DB, grants, seeds, app/probe
// source edits, Git actions or Render deploy. Old reviews untouched.
// No proxy trust, HTTPS checks, startup, photo/mobile or throttle thresholds changed.
// Review JSON contains source/SQL literals. Do NOT paste/share the review files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-photo-deferral-2026-12-05T15-34-38-159Z-64e8b24b-4a93-4c51-8e45-fc06a25a8a4f';
const BASE_SHA='b1356f2dc432d0fbe9558eb41a20a0798266b7753cc450c49cdb637df35c0959';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const POLICY='services/betaCitizenThrottleInput.ts';
const SHARED='PRIVATE_SYNTHETIC_BETA_SHARED_CITIZEN_ATTEMPTS';
const SPECS=[
 {file:'routes/citizenAuthRoutes.ts',callee:'credentialLogin',count:4,index:2},
 {file:'routes/citizenRegistrationRoutes.ts',callee:'service.registrationThrottle',count:1,index:0}
];
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','THROTTLE_MOCK_ASSERTION_FAILED','THROTTLE_TRANSPILE_FAILED',
 'THROTTLE_DECLARATION_REVIEW_REQUIRED']);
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
function check(tag,ok){shapeCheck=tag;need(ok,'ROUTE_SOURCE_REVIEW_REQUIRED');}
function parsed(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);check('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function edit(source,start,end,after,kind){return {start,end,before:source.slice(start,end),after,kind};}
function patch(source,edits){
 const sorted=[...edits].sort((a,b)=>a.start-b.start);let result='',cursor=0;
 for(const e of sorted){need(e.start>=cursor&&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');
  result+=source.slice(cursor,e.start);e.candidateStart=result.length;result+=e.after;e.candidateEnd=result.length;cursor=e.end;}
 result+=source.slice(cursor);let restored=result;
 for(const e of [...sorted].reverse()){
  need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');
  restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);
 }
 need(restored===source,'PATCH_PRESERVATION_FAILED');return result;
}
const POLICY_TEXT=String.raw`// DRAFT ONLY. Temporary process-local synthetic-beta input, NOT client identity.
import type { Request } from 'express';
import { deploymentMode } from './deploymentScope';
export function reviewedCitizenThrottleInput(req:Pick<Request,'ip'>):string {
 const mode=deploymentMode();
 // Deliberately do not read req.ip or any request header in this beta branch.
 if(mode==='PRIVATE_SYNTHETIC_BETA')return 'PRIVATE_SYNTHETIC_BETA_SHARED_CITIZEN_ATTEMPTS';
 if(mode==='LOCAL_TEST')return req.ip??'unknown';
 throw new Error('Reviewed citizen throttle policy is unavailable.');
}
`;
function routeDraft(ts,spec,original){
 const sf=parsed(ts,spec.file,original),imports=sf.statements.filter(ts.isImportDeclaration);
 check('NO_EXISTING_SHARED_POLICY',imports.length>0&&!original.includes('reviewedCitizenThrottleInput')&&!original.includes('betaCitizenThrottleInput'));
 const calls=nodes(ts,sf,n=>ts.isCallExpression(n)&&n.expression.getText(sf)===spec.callee);
 check('ONE_EXPECTED_THROTTLE_CONSUMER',calls.length===1&&calls[0].arguments.length===spec.count);
 const arg=calls[0].arguments[spec.index];
 check('ORIGINAL_REQUEST_IP_UNKNOWN_EXPRESSION',ts.isBinaryExpression(arg)&&arg.operatorToken.kind===ts.SyntaxKind.QuestionQuestionToken
  &&arg.left.getText(sf)==='req.ip'&&ts.isStringLiteral(arg.right)&&arg.right.text==='unknown');
 const edits=[edit(original,imports.at(-1).end,imports.at(-1).end,"\nimport { reviewedCitizenThrottleInput } from '../services/betaCitizenThrottleInput';",'IMPORT_SHARED_INPUT_POLICY'),
  edit(original,arg.getStart(sf),arg.end,'reviewedCitizenThrottleInput(req)','REPLACE_ONLY_EXISTING_THROTTLE_INPUT_EXPRESSION')];
 const text=patch(original,edits),after=parsed(ts,spec.file,text);
 const afterCalls=nodes(ts,after,n=>ts.isCallExpression(n)&&n.expression.getText(after)===spec.callee);
 need(afterCalls.length===1&&afterCalls[0].arguments.length===spec.count,'PATCH_PRESERVATION_FAILED');
 for(let i=0;i<spec.count;i++)need(afterCalls[0].arguments[i].getText(after)===(i===spec.index?'reviewedCitizenThrottleInput(req)':calls[0].arguments[i].getText(sf)),'PATCH_PRESERVATION_FAILED');
 const sql=sf=>nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query').map(n=>n.getText(sf));
 need(JSON.stringify(sql(sf))===JSON.stringify(sql(after)),'PATCH_PRESERVATION_FAILED');
 shapeCheck=null;
 return {file:'Backend/src/'+spec.file,text,sha256:hash(text),originalSha256:hash(original),edits,
  originalServiceCallAndOtherArgumentsPreserved:true,allBytesOutsideTwoEditsPreserved:true};
}
function transpile(ts,source){
 const sf=parsed(ts,'selected-throttle.ts',source);
 need(!nodes(ts,sf,n=>ts.isImportDeclaration(n)||ts.isExportDeclaration(n)
  ||(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(n.expression)&&['require','eval'].includes(n.expression.text))))).length,'THROTTLE_DECLARATION_REVIEW_REQUIRED');
 const out=ts.transpileModule(source,{fileName:'selected-throttle.ts',reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,importHelpers:false}});
 need(!(out.diagnostics||[]).some(e=>e.category===ts.DiagnosticCategory.Error),'THROTTLE_TRANSPILE_FAILED');return out.outputText;
}
function runSelected(code,globals){
 const module={exports:{}},context=vm.createContext({module,exports:module.exports,...globals},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(code,{filename:'trusted-selected-throttle-mocks.js',displayErrors:false}).runInContext(context,{timeout:1000,displayErrors:false});return module.exports;
}
function mocks(ts,modules){
 let passed=0;
 const assert=value=>need(value,'THROTTLE_MOCK_ASSERTION_FAILED');
 const test=(label,work)=>{mockCase=label;work();passed++;console.log('PASS '+label);};
 const rejects=work=>{let error;try{work();}catch(e){error=e;}assert(error);if(error&&SAFE.has(error.safeIssue))throw error;return error;};
 const sf=parsed(ts,POLICY,POLICY_TEXT);
 const selected=sf.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(sf)).join('\n');
 const policyCode=transpile(ts,selected);
 function policy(mode,fail=false){return runSelected(policyCode,{deploymentMode:()=>{if(fail)throw new Error('INERT_MODE_FAILURE');return mode;}}).reviewedCitizenThrottleInput;}
 const ips=['198.51.100.77','203.0.113.99','10.20.30.40','',undefined,null];
 for(let i=0;i<ips.length;i++)test('LOCAL_ORIGINAL_INPUT_'+i,()=>assert(policy('LOCAL_TEST')({ip:ips[i]})===(ips[i]??'unknown')));
 for(let i=0;i<ips.length;i++)test('BETA_SHARED_INPUT_'+i,()=>assert(policy('PRIVATE_SYNTHETIC_BETA')({ip:ips[i]})===SHARED));
 test('BETA_DOES_NOT_READ_REQUEST_IP',()=>{const req={};Object.defineProperty(req,'ip',{get(){need(false,'THROTTLE_MOCK_ASSERTION_FAILED');}});assert(policy('PRIVATE_SYNTHETIC_BETA')(req)===SHARED);});
 test('BETA_DOES_NOT_READ_FORWARDED_HEADERS',()=>{const req={};Object.defineProperty(req,'headers',{get(){need(false,'THROTTLE_MOCK_ASSERTION_FAILED');}});assert(policy('PRIVATE_SYNTHETIC_BETA')(req)===SHARED);});
 test('LOCAL_IP_GETTER_FAILURE_NOT_MASKED',()=>rejects(()=>policy('LOCAL_TEST')({get ip(){throw new Error('INERT_IP_FAILURE');}})));
 for(const mode of ['UNKNOWN_MODE','',undefined])test('INVALID_MODE_REFUSED_'+String(mode),()=>rejects(()=>policy(mode)({ip:'198.51.100.77'})));
 test('MODE_LOOKUP_FAILURE_NO_LOCAL_FALLBACK',()=>rejects(()=>policy('LOCAL_TEST',true)({ip:'198.51.100.77'})));
 test('DISTINCT_BETA_TESTERS_SHARE_ONE_INPUT',()=>assert(new Set(ips.map(ip=>policy('PRIVATE_SYNTHETIC_BETA')({ip}))).size===1));
 function declaration(file,name){
  const m=modules.get('Backend/src/'+file);need(m,'THROTTLE_DECLARATION_REVIEW_REQUIRED');const source=parsed(ts,file,m.text);
  const found=source.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
  need(found.length===1,'THROTTLE_DECLARATION_REVIEW_REQUIRED');return {sf:source,node:found[0],text:found[0].getText(source)};
 }
 const login=declaration('services/citizenCredentialService.ts','credentialLogin');
 const counter=declaration('services/citizenCredentialService.ts','throttle');
 const registration=declaration('services/citizenRegistrationService.ts','registrationThrottle');
 const loginCalls=nodes(ts,login.node,n=>ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='throttle');
 need(loginCalls.length===1&&loginCalls[0].arguments.length===3&&ts.isNumericLiteral(loginCalls[0].arguments[1])&&ts.isNumericLiteral(loginCalls[0].arguments[2]),'THROTTLE_DECLARATION_REVIEW_REQUIRED');
 const loginMax=Number(loginCalls[0].arguments[1].text),loginWindowMs=Number(loginCalls[0].arguments[2].text);
 const counts=nodes(ts,registration.node,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.LessThanToken&&n.left.getText(registration.sf)==='old.count'&&ts.isNumericLiteral(n.right));
 const windows=nodes(ts,registration.node,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.PlusToken&&n.left.getText(registration.sf)==='now'&&ts.isNumericLiteral(n.right));
 need(counts.length===1&&windows.length===1,'THROTTLE_DECLARATION_REVIEW_REQUIRED');
 const registrationMax=Number(counts[0].right.text),registrationWindowMs=Number(windows[0].right.text);
 need([loginMax,registrationMax].every(n=>Number.isInteger(n)&&n>0&&n<=100)
  &&[loginWindowMs,registrationWindowMs].every(n=>Number.isInteger(n)&&n>=1000&&n<=3600000),'THROTTLE_DECLARATION_REVIEW_REQUIRED');
 const code=transpile(ts,counter.text+'\n'+registration.text+'\nmodule.exports={throttle,registrationThrottle};');
 function counters(){
  // Two contexts deliberately retain separate original service maps. No actual
  // credentialLogin, registration business function, record or SQL is executed.
  const make=()=>{
   let now=1000000;const attempts=new Map();
   const check=(v,_code,status=503)=>{if(!v){const e=new Error('INERT_COUNTER_REFUSAL');e.status=status;throw e;}};
   const api=runSelected(code,{attempts,Date:Object.freeze({now:()=>now}),check,createHash});
   return {api,attempts,advance:ms=>{now+=ms;},now:()=>now};
  };return {login:make(),registration:make()};
 }
 test('EXISTING_LOGIN_LIMIT_FOR_ONE_FIXED_KEY',()=>{const f=counters().login;for(let i=0;i<loginMax;i++)f.api.throttle(SHARED,loginMax,loginWindowMs);assert(rejects(()=>f.api.throttle(SHARED,loginMax,loginWindowMs)).status===429);});
 test('EXISTING_LOGIN_WINDOW_EXPIRES',()=>{const f=counters().login;for(let i=0;i<loginMax;i++)f.api.throttle(SHARED,loginMax,loginWindowMs);f.advance(loginWindowMs);f.api.throttle(SHARED,loginMax,loginWindowMs);assert(f.attempts.get(SHARED).count===1);});
 test('EXISTING_REGISTRATION_LIMIT_FOR_ONE_FIXED_INPUT',()=>{const f=counters().registration;for(let i=0;i<registrationMax;i++)f.api.registrationThrottle(SHARED);assert(rejects(()=>f.api.registrationThrottle(SHARED)).status===429);});
 test('EXISTING_REGISTRATION_WINDOW_EXPIRES',()=>{const f=counters().registration;for(let i=0;i<registrationMax;i++)f.api.registrationThrottle(SHARED);f.advance(registrationWindowMs);f.api.registrationThrottle(SHARED);assert(f.attempts.size===1&&[...f.attempts.values()][0].count===1);});
 for(const kind of ['login','registration'])test('EXISTING_MAP_CAP_'+kind.toUpperCase(),()=>{
  const f=counters()[kind];for(let i=0;i<2048;i++)f.attempts.set('inert-'+i,{count:1,until:f.now()+3600000});
  const call=()=>kind==='login'?f.api.throttle(SHARED,loginMax,loginWindowMs):f.api.registrationThrottle(SHARED);
  assert(rejects(call).status===429);
 });
 test('LOGIN_AND_REGISTRATION_MAPS_REMAIN_SEPARATE',()=>{const f=counters();for(let i=0;i<loginMax;i++)f.login.api.throttle(SHARED,loginMax,loginWindowMs);assert(rejects(()=>f.login.api.throttle(SHARED,loginMax,loginWindowMs)).status===429);f.registration.api.registrationThrottle(SHARED);assert(f.registration.attempts.size===1);});
 mockCase=null;shapeCheck=null;return {passed,loginMax,loginWindowMs,registrationMax,registrationWindowMs,
  scopeMode:'MOCKED',counterMapsAndTime:'MOCKED',checkFailureMapping:'MOCKED',registrationSha256:'LOCAL_INERT_LABELS_ONLY',
  actualCredentialLoginOrRegistrationBusinessFunctionExecuted:false};
}
function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const allowed=new Map(['services/deploymentScope.ts','services/betaPhotoPolicy.ts',POLICY].map(name=>{const f=sourcePath(name).replace(/\\/g,'/');return[key(f),f];}));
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
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA SHARED THROTTLE: two route inputs, unchanged existing limits; review and mocks only.');console.log('PreviewHelperRevision=1_PINNED_TWENTY_THREE_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_MODULE_PHOTO_REVIEW';
 const basePath=path.join(reviewRoot,BASE_FOLDER,'photo-deferral-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json');
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024);
 const base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('PHOTO_PRODUCER_COMPLETION_FIELDS',base.kind==='BETA_PHOTO_DEFERRAL_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false
  &&base.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===20
  &&summary.kind==='BETA_PHOTO_DEFERRAL_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===20
  &&summary.noEmitTypeChecksPassed===true&&summary.newPhotoPolicyMockCases===14&&summary.betaPhotoModulesInAnalyzedGraph===0);
 checkpointCheck=null;
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){
  const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;
  need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const bytes=read(filename,2*1024*1024);total+=bytes.length;
  need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));
 }
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))
  &&['services/deploymentScope.ts','services/betaPhotoPolicy.ts',POLICY].every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');
 sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes);
 const configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);
 need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const modules=new Map();
 for(const m of base.sourceModules){
  need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');
  const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||['services/deploymentScope.ts','services/betaPhotoPolicy.ts'].includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});
 }
 need(modules.size===20&&SPECS.every(s=>!modules.has('Backend/src/'+s.file)),'CHECKPOINT_MISMATCH');
 stage='TWO_ROUTE_INPUT_DRAFTS';const routeEdits=[];
 for(const spec of SPECS){sourceUnderReview=spec.file;
  const draft=routeDraft(ts,spec,snapshots.get(key(sourcePath(spec.file))).text);routeEdits.push(draft);modules.set(draft.file,{file:draft.file,text:draft.text,sha256:draft.sha256,originalSha256:draft.originalSha256});}
 sourceUnderReview=null;shapeCheck=null;
 modules.set('Backend/src/'+POLICY,{file:'Backend/src/'+POLICY,text:POLICY_TEXT,sha256:hash(POLICY_TEXT)});
 need(modules.size===23&&routeEdits.reduce((n,r)=>n+r.edits.length,0)===4,'PATCH_PRESERVATION_FAILED');
 for(const m of base.sourceModules)need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedTwentyModulePhotoAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=20');
 for(const r of routeEdits)console.log('SharedThrottleRouteDraft='+r.file+' Edits='+r.edits.length);
 console.log('AllBytesOutsideFourRouteEditsPreserved=PASS');console.log('ExistingThrottleServiceImplementationsAndLimits=UNCHANGED');
 console.log('ExistingLoginRegistrationAndOtherServiceCallArgumentsExceptThrottleInput=UNCHANGED');
 console.log('AuthenticationHttpsPasswordHashingTokenClaimsAndCancellationCode=UNCHANGED');
 console.log('ProxyTrustForwardedHeadersStartupListenerAndPhotoPolicy=UNCHANGED');
 stage='SELECTED_POLICY_AND_COUNTER_MOCKS';const results=mocks(ts,modules);
 console.log('SharedThrottleMockCasesPassed='+results.passed);
 console.log('UnchangedLoginMaximum='+results.loginMax);console.log('UnchangedLoginWindowMs='+results.loginWindowMs);
 console.log('UnchangedRegistrationMaximum='+results.registrationMax);console.log('UnchangedRegistrationWindowMs='+results.registrationWindowMs);
 console.log('LocalRequestIpFallbackBehavior=PASS');console.log('BetaDoesNotReadRequestIpOrForwardedHeaders=PASS');
 console.log('ExistingSelectedCounterLimitExpiryAndMapCapMocks=PASS');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='TWENTY_THREE_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=23');console.log('CompilerOutputWritten=false');
 stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],
  [packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);
 const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-shared-throttle-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_SHARED_THROTTLE_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  photoDeferralReviewFolder:BASE_FOLDER,photoDeferralReviewSha256:BASE_SHA,sourceModules:[...modules.values()],sharedThrottleRouteEdits:routeEdits,
  newSharedThrottlePolicy:'Backend/src/'+POLICY,sharedThrottleMockResults:results,
  priorTwentyModulePhotoGraph:base.dependencyGraph,
  dependencyGraph:{status:'NOT_RERUN_FOR_23_MODULES',priorTwentyModulePhotoReviewSha256:BASE_SHA},
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:23,sharedThrottleMocks:'PASS',sharedThrottleMockCases:results.passed,
   previousAccountCommunicationOperationalRouteAndPhotoMocks:'REFERENCED_NOT_REEXECUTED',
   actualRuntimeRoleLoginAndHttp:'NOT_RUN',actualCredentialLoginRegistrationOrMutation:'NOT_RUN',securityAuthorizationOrConcurrencyProof:false},
  additionalScopeWarnings:['Temporary conservative synthetic-beta input only, not client identity or production abuse protection',
   'One tester/bot can exhaust the allowance for others; separate original login and registration maps remain',
   'Existing process-local expiry, restart reset and multi-worker limitations remain',
   'Actual deploymentMode and counter failure mapping are mocked; no complete authentication/business handler runs',
   'Existing HTTPS, narrow proxy trust and forwarded-host behavior remain unmodified',
   'Hosting listener, startup secret validation, readiness and forwarded-host hardening remain outstanding',
   'Prior photo graph is historical for the unchanged 20-module base, not a new whole-program graph proof',
   'Actual database role login, privileges, ownership, replay, mutations, concurrency and installed-app testing remain pending'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'shared-throttle-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_SHARED_THROTTLE_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'shared-throttle-integration.review.json',bytes:encoded.length,sha256:hash(encoded),photoDeferralReviewSha256:BASE_SHA,
  sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:20,totalDraftModules:23,routeEditCount:4,
  newSharedThrottleModules:1,sharedThrottleMockCases:results.passed,noEmitTypeChecksPassed:true,
  existingFullApplicationCodeExecuted:false,selectedPolicyAndCountersExecutedWithMocks:true,databaseConnected:false,
  envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('SharedThrottleIntegrationMetadataSHA256='+report.sha256);console.log('BETA_SHARED_THROTTLE_PREVIEW_PREPARED');
 console.log('SelectedPolicyAndTwoExistingCounterDeclarationsExecutedWithMocks=true');console.log('ActualDeploymentModeAndClockMapsFailureMapping=MOCKED');
 console.log('FullApplicationModulesActualLoginBcryptJwtAndRegistrationBusinessCodeExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
 console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');
 console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');
 console.log('ActualLoginPermissionsIsolationConcurrencyAndHttpAuthorization=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_SHARED_THROTTLE_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);
 if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');
}
