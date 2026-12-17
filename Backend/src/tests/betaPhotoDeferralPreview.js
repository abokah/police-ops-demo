// BETA PHOTO DEFERRAL — TWENTY-MODULE CANDIDATE, REVIEW ONLY.
// Save as Backend/src/tests/betaPhotoDeferralPreview.js.
// Syntax-check, then --prepare-review-only. NO install/apply/network mode.
// Pins the successful 18-module review, original SQL and all 108 current files.
// Updates only app.ts and the already-drafted citizenReportRoutes.ts; adds
// services/betaPhotoPolicy.ts. The other 17 prior draft modules remain exact.
//
// Beta: explicit photo refusals BEFORE CORS/JSON parsing (but AFTER the existing
// private ingress guard). No photo loader is called by the new beta policy.
// Local: original router modules/mount paths retained through synchronous lazy
// factories. Their load timing changes; full local HTTP regression NOT tested.
// Citizen/report/officer auth and business handlers are NOT replaced.
// CommonJS backend configuration is explicitly required for these factories.
//
// Parses a conservative first-party dependency graph; excludes only the three
// verified policy-gated photo factories from beta traversal. Requires no photo
// module reachable in that analyzed beta graph. External dependency internals,
// runtime resolution/Express routing and HTTP encoding are NOT proven by it.
// Executes ONLY new photo-policy declarations with mock Router/app/response and
// deploymentMode. Existing application modules/prior helpers/SQL NOT executed.
// VM organizes trusted code, NOT a sandbox against hostile code.
//
// Compiler checks baseline + full 20-module overlay in memory. Two NEW review
// files outside repo only. No .env/cert reads, database, network, grants, seeds,
// credentials, photo processing, source/migration or old-review modification.
// Review bundles contain source/SQL literals. Do NOT paste/share the JSON files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-route-scope-2026-12-05T15-21-58-054Z-772d3d9c-ca06-4486-9133-0a214b99724b';
const BASE_SHA='fa3127589c6177809fb8752c469c9bb17d4b333329985a0f736bcff7abc4cb81';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const POLICY='services/betaPhotoPolicy.ts';
const PREFIXES=['/api/v1/accident-photos','/api/v1/accident-photo-uploads','/api/v1/citizen/reports/:reportId/photos'];
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','PHOTO_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','PHOTO_MOCK_ASSERTION_FAILED','PHOTO_TRANSPILE_FAILED',
 'DEPENDENCY_GRAPH_REVIEW_REQUIRED','PHOTO_MODULE_STILL_REACHABLE']);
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
function check(tag,ok){shapeCheck=tag;need(ok,'PHOTO_SOURCE_REVIEW_REQUIRED');}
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
function queryArguments(ts,sf){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query').map(n=>n.arguments.map(a=>a.getText(sf)));}
const POLICY_TEXT=String.raw`// DRAFT ONLY. Explicit deferral, not a cloud photo-storage implementation.
import { Router } from 'express';
import type { Application, RequestHandler } from 'express';
import { deploymentMode } from './deploymentScope';
function betaPhotosDeferred():boolean {
 const mode=deploymentMode();
 if(mode==='LOCAL_TEST')return false;
 if(mode==='PRIVATE_SYNTHETIC_BETA')return true;
 throw new Error('Reviewed photo deployment mode is unavailable.');
}
const unavailablePhoto:RequestHandler=(_req,res)=>{
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Pragma','no-cache');
 res.setHeader('Vary','Authorization');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.status(503).json({code:'BETA_PHOTOS_UNAVAILABLE',message:'Photos are unavailable in this private beta.'});
};
// Loader must be a fixed local module factory, never request/config input.
export function reviewedPhotoRouter(loadLocal:()=>Router):Router {
 if(!betaPhotosDeferred())return loadLocal();
 const router=Router();router.use(unavailablePhoto);return router;
}
// Deliberately precedes CORS/JSON parsing, after existing ingress restrictions.
// Generic refusal does not inspect a token, account, body, file or storage path.
export function installReviewedBetaPhotoDeferral(app:Application):void {
 if(!betaPhotosDeferred())return;
 app.use('/api/v1/accident-photos',unavailablePhoto);
 app.use('/api/v1/accident-photo-uploads',unavailablePhoto);
 app.use('/api/v1/citizen/reports/:reportId/photos',unavailablePhoto);
}
`;
function prepareSource(ts,file,original){
 const sf=parsed(ts,file,original),imports=sf.statements.filter(ts.isImportDeclaration),edits=[];
 const app=file==='app.ts';
 check('POLICY_NOT_ALREADY_INSTALLED',imports.length>0&&!original.includes('reviewedPhotoRouter')&&!original.includes('installReviewedBetaPhotoDeferral')&&!original.includes('betaPhotoPolicy'));
 const targets=app?[
  {module:'./routes/accidentPhotoReadRoutes',name:'accidentPhotoReadRoutes',mount:'/api/v1/accident-photos'},
  {module:'./routes/accidentPhotoUploadRoutes',name:'accidentPhotoUploadRoutes',mount:'/api/v1/accident-photo-uploads'}
 ]:[{module:'./citizenReportPhotoRoutes',name:'citizenReportPhotoRoutes',mount:'/:reportId/photos'}];
 const calls=nodes(ts,sf,n=>ts.isCallExpression(n));
 for(const t of targets){
  const found=imports.filter(n=>ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text===t.module&&n.importClause?.name?.text===t.name);
  check('EXACT_EXISTING_PHOTO_IMPORT',found.length===1);
  check('PHOTO_IMPORT_HAS_ONLY_DEFAULT_BINDING',!found[0].importClause.namedBindings&&!found[0].importClause.isTypeOnly);
  const mounted=calls.filter(n=>ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText(sf)===(app?'app':'router')&&n.expression.name.text==='use'
   &&n.arguments.length===2&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text===t.mount&&ts.isIdentifier(n.arguments[1])&&n.arguments[1].text===t.name);
  check('EXACT_EXISTING_PHOTO_MOUNT',mounted.length===1);
  check('PHOTO_BINDING_ONLY_IMPORT_AND_MOUNT',nodes(ts,sf,n=>ts.isIdentifier(n)&&n.text===t.name).length===2);
  edits.push(edit(original,found[0].getStart(sf),found[0].end,'','REMOVE_EAGER_PHOTO_IMPORT'));
  const arg=mounted[0].arguments[1];
  edits.push(edit(original,arg.getStart(sf),arg.end,"reviewedPhotoRouter(()=>require('"+t.module+"').default)",'FIXED_POLICY_GATED_LOCAL_PHOTO_FACTORY'));
 }
 edits.push(edit(original,imports.at(-1).end,imports.at(-1).end,app?
  "\nimport { reviewedPhotoRouter, installReviewedBetaPhotoDeferral } from './services/betaPhotoPolicy';":
  "\nimport { reviewedPhotoRouter } from '../services/betaPhotoPolicy';",'IMPORT_SHARED_PHOTO_POLICY'));
 if(app){
  const proxy=calls.filter(n=>ts.isIdentifier(n.expression)&&n.expression.text==='configurePrivateHttpsProxy'&&n.arguments.length===1&&n.arguments[0].getText(sf)==='app');
  const bodyParser=calls.filter(n=>ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText(sf)==='express'&&n.expression.name.text==='json');
  check('ONE_EXISTING_PROXY_AND_BODY_PARSER',proxy.length===1&&bodyParser.length===1&&proxy[0].end<bodyParser[0].getStart(sf));
  const statement=proxy[0].parent;check('EXISTING_PROXY_EXPRESSION_STATEMENT',ts.isExpressionStatement(statement));
  edits.push(edit(original,statement.end,statement.end,'\ninstallReviewedBetaPhotoDeferral(app);','REFUSE_BETA_PHOTO_PREFIXES_BEFORE_BODY_PARSER'));
 }else check('PRIOR_CITIZEN_SCOPE_AND_AUTH_RETAINED',original.includes('router.use(requireCitizenAuth)')&&original.includes('assertDeploymentScope(reviewedReportRouteClient)')&&original.includes('REPORT_RECEIPT_NOT_FOUND'));
 const text=patch(original,edits),after=parsed(ts,file,text);
 need(JSON.stringify(queryArguments(ts,sf))===JSON.stringify(queryArguments(ts,after)),'PATCH_PRESERVATION_FAILED');
 shapeCheck=null;
 return {file:'Backend/src/'+file,text,sha256:hash(text),inputSha256:hash(original),edits,allBytesOutsideEditsPreserved:true,
  existingSqlAndParameterExpressionsPreserved:queryArguments(ts,sf).length,photoMountPathsPreserved:targets.map(t=>t.mount)};
}
function policyMocks(ts){
 const sf=parsed(ts,POLICY,POLICY_TEXT);
 const selected=sf.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(sf)).join('\n');
 const output=ts.transpileModule(selected,{fileName:'selected-photo-policy.ts',reportDiagnostics:true,
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,importHelpers:false}});
 need(!(output.diagnostics||[]).some(e=>e.category===ts.DiagnosticCategory.Error),'PHOTO_TRANSPILE_FAILED');
 let count=0;
 const assert=value=>need(value,'PHOTO_MOCK_ASSERTION_FAILED');
 const fixture=mode=>{
  const state={loads:0,routers:[],mounts:[]},module={exports:{}};
  const Router=()=>{const r={handlers:[],use(handler){r.handlers.push(handler);return r;}};state.routers.push(r);return r;};
  const context=vm.createContext({module,exports:module.exports,Router,deploymentMode:()=>mode,
   require(){need(false,'PHOTO_TRANSPILE_FAILED');}},{codeGeneration:{strings:false,wasm:false}});
  new vm.Script(output.outputText,{filename:'trusted-new-photo-policy-mocks.js',displayErrors:false}).runInContext(context,{timeout:1000,displayErrors:false});
  const local={kind:'INERT_LOCAL_ROUTER'},load=()=>{state.loads++;return local;};
  return {api:module.exports,state,local,load,app:{use(...args){state.mounts.push(args);}}};
 };
 mockCase='LOCAL_FIXED_FACTORY_CALLED_ONCE';let f=fixture('LOCAL_TEST');assert(f.api.reviewedPhotoRouter(f.load)===f.local&&f.state.loads===1&&f.state.routers.length===0);count++;
 mockCase='LOCAL_NO_EARLY_BETA_BLOCKS';f=fixture('LOCAL_TEST');f.api.installReviewedBetaPhotoDeferral(f.app);assert(f.state.mounts.length===0&&f.state.loads===0);count++;
 mockCase='BETA_FIXED_FACTORY_NEVER_CALLED';f=fixture('PRIVATE_SYNTHETIC_BETA');const router=f.api.reviewedPhotoRouter(f.load);assert(f.state.loads===0&&router.handlers.length===1);count++;
 for(const method of ['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS']){
  mockCase='BETA_REFUSAL_'+method;let status,body,next=0;const headers={};
  const res={setHeader(k,v){headers[k]=v;},status(v){status=v;return res;},json(v){body=v;return res;}};
  const req={method};Object.defineProperty(req,'body',{get(){need(false,'PHOTO_MOCK_ASSERTION_FAILED');}});
  router.handlers[0](req,res,()=>next++);
  assert(status===503&&body?.code==='BETA_PHOTOS_UNAVAILABLE'&&next===0&&headers['Cache-Control']==='private, no-store, max-age=0'&&headers.Vary==='Authorization'&&f.state.loads===0);count++;
 }
 mockCase='BETA_THREE_FIXED_EARLY_PREFIXES';f=fixture('PRIVATE_SYNTHETIC_BETA');f.api.installReviewedBetaPhotoDeferral(f.app);
 assert(JSON.stringify(f.state.mounts.map(m=>m[0]))===JSON.stringify(PREFIXES)&&f.state.mounts.every(m=>m.length===2&&typeof m[1]==='function')&&f.state.loads===0);count++;
 for(const mode of ['UNKNOWN_MODE','',undefined]){
  mockCase='INVALID_MODE_NO_LOAD_OR_MOUNT';f=fixture(mode);let a=false,b=false;
  try{f.api.reviewedPhotoRouter(f.load);}catch{a=true;}try{f.api.installReviewedBetaPhotoDeferral(f.app);}catch{b=true;}
  assert(a&&b&&f.state.loads===0&&f.state.mounts.length===0);count++;
 }
 mockCase=null;return count;
}
function graph(ts,effective){
 const edges=new Map(),guarded=[],unresolved=[],externals=new Set();
 const permittedFactories=new Map([
  ['app.ts',new Set(['./routes/accidentPhotoReadRoutes','./routes/accidentPhotoUploadRoutes'])],
  ['routes/citizenReportRoutes.ts',new Set(['./citizenReportPhotoRoutes'])]
 ]);
 function resolve(file,spec){
  if(!spec.startsWith('.')){externals.add(/^[A-Za-z0-9_@/.:+-]+$/.test(spec)?spec:'EXTERNAL_NAME_WITHHELD');return null;}
  const raw=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec));
  const options=[raw,raw+'.ts',raw+'.tsx',raw+'/index.ts',raw+'/index.tsx'];
  if(raw.endsWith('.js'))options.push(raw.slice(0,-3)+'.ts');
  const found=[...new Set(options.filter(name=>effective.has(name)))];
  if(found.length!==1){unresolved.push({file,kind:'UNRESOLVED_RELATIVE_RUNTIME_MODULE'});return null;}return found[0];
 }
 for(const [file,s]of effective){
  sourceUnderReview=file;const sf=parsed(ts,file,s.text),next=[];
  const add=spec=>{const target=resolve(file,spec);if(target)next.push(target);};
  for(const n of sf.statements){
   if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)){
    const c=n.importClause;
    if(c?.isTypeOnly)continue;
    if(c&&!c.name&&c.namedBindings&&ts.isNamedImports(c.namedBindings)&&c.namedBindings.elements.length>0&&c.namedBindings.elements.every(e=>e.isTypeOnly))continue;
    add(n.moduleSpecifier.text);
   }
   if(ts.isExportDeclaration(n)&&!n.isTypeOnly&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))add(n.moduleSpecifier.text);
  }
  for(const n of nodes(ts,sf,n=>ts.isCallExpression(n)&&((ts.isIdentifier(n.expression)&&n.expression.text==='require')||n.expression.kind===ts.SyntaxKind.ImportKeyword))){
   if(n.arguments.length!==1||!ts.isStringLiteral(n.arguments[0])){unresolved.push({file,kind:'NON_LITERAL_RUNTIME_MODULE'});continue;}
   const spec=n.arguments[0].text,property=n.parent,arrow=property?.parent,caller=arrow?.parent;
   const gated=permittedFactories.get(file)?.has(spec)&&ts.isPropertyAccessExpression(property)&&property.name.text==='default'
    &&ts.isArrowFunction(arrow)&&arrow.body===property&&ts.isCallExpression(caller)&&ts.isIdentifier(caller.expression)
    &&caller.expression.text==='reviewedPhotoRouter'&&caller.arguments.length===1&&caller.arguments[0]===arrow;
   if(gated){const target=resolve(file,spec);need(target,'DEPENDENCY_GRAPH_REVIEW_REQUIRED');guarded.push({file,target});}
   else add(spec);
  }
  edges.set(file,[...new Set(next)]);
 }
 sourceUnderReview=null;shapeCheck=null;
 for(const issue of unresolved.slice(0,12))console.log('DependencyReview='+issue.file+' '+issue.kind);
 need(!unresolved.length&&guarded.length===3,'DEPENDENCY_GRAPH_REVIEW_REQUIRED');
 function visit(includeLocal){
  const reached=new Set(),pending=['app.ts','index.ts'];
  while(pending.length){const file=pending.pop();if(reached.has(file))continue;need(edges.has(file),'DEPENDENCY_GRAPH_REVIEW_REQUIRED');reached.add(file);
   pending.push(...edges.get(file));if(includeLocal)pending.push(...guarded.filter(e=>e.file===file).map(e=>e.target));}
  return [...reached].sort();
 }
 const photo=file=>/^(?:routes\/(?:accidentPhoto|citizenReportPhoto)|services\/(?:accidentEvidence|accidentPhoto|citizenReportPhoto))/i.test(file);
 const beta=visit(false),local=visit(true),bad=beta.filter(photo);
 for(const file of bad)console.log('PhotoModuleStillReachable='+file);
 need(!bad.length,'PHOTO_MODULE_STILL_REACHABLE');
 return {kind:'CONSERVATIVE_FIRST_PARTY_GRAPH_NOT_RUNTIME_PROOF',roots:['index.ts','app.ts'],
  effectiveSourceModules:effective.size,betaReachableModules:beta,localReachableModules:local,
  betaPhotoNamedModules:bad,localPhotoNamedModules:local.filter(photo),policyGatedLocalFactories:guarded,
  externalDependenciesNotAudited:[...externals].sort(),unresolvedRuntimeModules:unresolved,
  limitations:['Relative runtime imports/requires conservatively traversed even inside uncalled functions',
   'Only three structurally verified policy-gated local photo factories excluded in beta',
   'External internals and actual Node resolution/startup/Express/HTTP behavior not executed or proven']};
}
function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const allowed=new Map(['services/deploymentScope.ts',POLICY].map(name=>{const f=sourcePath(name).replace(/\\/g,'/');return[key(f),f];}));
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
 console.log('BETA PHOTO DEFERRAL: local/beta policy draft, controlled policy mocks and static graph only.');console.log('PreviewHelperRevision=1_PINNED_TWENTY_MODULES');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_EIGHTEEN_MODULE_REVIEW';
 const basePath=path.join(reviewRoot,BASE_FOLDER,'route-scope-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json');
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024);
 const base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('PRODUCER_ROUTE_COMPLETION_FIELDS',base.kind==='BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false
  &&base.sourceSnapshotSha256===SOURCE_SHA&&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===18
  &&summary.kind==='BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===18&&summary.noEmitTypeChecksPassed===true);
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
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&!fs.existsSync(sourcePath('services/deploymentScope.ts'))&&!fs.existsSync(sourcePath(POLICY)),'SOURCE_CHECKPOINT_CHANGED');
 sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes);
 need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 const modules=new Map();
 for(const m of base.sourceModules){
  need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');
  const relative=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(relative)||relative==='services/deploymentScope.ts','CHECKPOINT_MISMATCH');modules.set(m.file,{...m});
 }
 need(modules.size===18&&!modules.has('Backend/src/app.ts')&&modules.has('Backend/src/routes/citizenReportRoutes.ts'),'CHECKPOINT_MISMATCH');
 stage='TWO_PHOTO_WIRING_DRAFTS';const edits=[];
 for(const file of ['app.ts','routes/citizenReportRoutes.ts']){
  sourceUnderReview=file;const source=file==='app.ts'?snapshots.get(key(sourcePath(file))).text:modules.get('Backend/src/'+file).text;
  const draft=prepareSource(ts,file,source);edits.push(draft);modules.set(draft.file,{file:draft.file,text:draft.text,sha256:draft.sha256,inputSha256:draft.inputSha256});
 }
 sourceUnderReview=null;shapeCheck=null;
 modules.set('Backend/src/'+POLICY,{file:'Backend/src/'+POLICY,text:POLICY_TEXT,sha256:hash(POLICY_TEXT)});
 need(modules.size===20&&edits.reduce((n,e)=>n+e.edits.length,0)===9,'PATCH_PRESERVATION_FAILED');
 for(const m of base.sourceModules)if(m.file!=='Backend/src/routes/citizenReportRoutes.ts')need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedEighteenModuleAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=17');
 for(const e of edits)console.log('PhotoWiringDraft='+e.file+' Edits='+e.edits.length+' ExistingSqlAndParameterExpressionsPreserved='+e.existingSqlAndParameterExpressionsPreserved);
 console.log('AllBytesOutsideNinePhotoWiringEditsPreserved=PASS');console.log('NewSharedPhotoPolicyModules=1');console.log('PhotoSqlStorageMetadataAndBusinessHandlers=UNCHANGED');
 console.log('CoreAuthenticationOwnershipReceiptDispatchVersionAndCleanupLogic=UNCHANGED');console.log('EarlyBetaPhotoRefusalPlacement=AFTER_EXISTING_INGRESS_BEFORE_CORS_AND_JSON');
 stage='CONTROLLED_NEW_POLICY_MOCKS';const mockCount=policyMocks(ts);console.log('NewPhotoPolicyMockCasesPassed='+mockCount);
 console.log('BetaPolicyMockLoaderCalls=0');console.log('LocalPolicyMockOriginalRouterReturned=PASS');console.log('InvalidPolicyMockModes=REFUSED');
 stage='CONSERVATIVE_FIRST_PARTY_DEPENDENCY_GRAPH';
 const effective=new Map([...snapshots.values()].map(s=>[path.relative(SRC,s.filename).replace(/\\/g,'/'),{text:s.text}]));
 for(const m of modules.values())effective.set(m.file.slice('Backend/src/'.length),{text:m.text});
 const graphReport=graph(ts,effective);
 console.log('AnalyzedEffectiveTypeScriptModules='+effective.size);console.log('StructurallyVerifiedPolicyGatedLocalFactories='+graphReport.policyGatedLocalFactories.length);
 console.log('PhotoModulesReachableInAnalyzedBetaGraph='+graphReport.betaPhotoNamedModules.length);
 console.log('PhotoModulesReachableInAnalyzedLocalGraph='+graphReport.localPhotoNamedModules.length);
 console.log('DependencyGraphMeaning=Conservative first-party analysis, NOT actual module loading, external-package or HTTP proof.');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='TWENTY_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=20');console.log('CompilerOutputWritten=false');console.log('BackendModuleFormat=COMMONJS_VERIFIED');
 stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);
 const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-photo-deferral-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_PHOTO_DEFERRAL_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  routeScopeReviewFolder:BASE_FOLDER,routeScopeReviewSha256:BASE_SHA,sourceModules:[...modules.values()],photoDeferralEdits:edits,
  newPhotoPolicyFile:'Backend/src/'+POLICY,photoPolicyMockCases:mockCount,dependencyGraph:graphReport,backendPackageSha256:hash(packageBytes),
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:20,newPhotoPolicyMocks:'PASS',newPhotoPolicyMockCases:mockCount,
   earlierRoute44Mocks:'OPERATOR_REPORTED_NOT_REEXECUTED',actualRuntimeRoleLoginAndHttp:'NOT_RUN',
   localPhotoWorkflowRegression:'NOT_RUN',applicationAuthorizationReplayMutationsAndConcurrency:'NOT_RUN',securityAuthorizationOrConcurrencyProof:false},
  additionalScopeWarnings:['Draft only: no active source or photo route mounting changed',
   'Local photo router load timing changes from eager imports to fixed synchronous factories; local HTTP regression pending',
   'Generic beta photo refusal precedes auth/body parsing; it returns no account/file information',
   'Existing ingress still precedes the early photo refusal and remains local-loopback-only',
   'Hosting listener, provider proxy and startup readiness remain unmodified',
   'First-party graph and controlled policy mocks do not prove actual external dependency behavior or HTTP routing/encoding',
   'Mobile photo controls and retry UX remain unchanged and require review',
   'Runtime authentication, SQL permissions/row locks, actor ownership/replay/isolation and concurrency remain unproven'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'photo-deferral-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_PHOTO_DEFERRAL_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'photo-deferral-integration.review.json',bytes:encoded.length,sha256:hash(encoded),routeScopeReviewSha256:BASE_SHA,
  sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:17,totalDraftModules:20,photoWiringEditCount:9,
  newPhotoPolicyModules:1,newPhotoPolicyMockCases:mockCount,noEmitTypeChecksPassed:true,betaPhotoModulesInAnalyzedGraph:0,
  existingApplicationCodeExecuted:false,newPolicyDeclarationsExecutedWithMocks:true,databaseConnected:false,envReadOrModified:false,
  originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('PhotoDeferralIntegrationMetadataSHA256='+report.sha256);console.log('BETA_PHOTO_DEFERRAL_PREVIEW_PREPARED');
 console.log('NewPhotoPolicyDeclarationsExecutedWithMocks=true');console.log('ExistingApplicationModulesPriorHelpersOrSqlExecuted=false');
 console.log('RealExpressRoutingModuleLoadingAndHttpEncodingTests=NOT_RUN');console.log('LocalPhotoWorkflowRegression=NOT_RUN');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceOrOldReviewFilesModified=false');
 console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');
 console.log('RuntimeAuthenticationAuthorizationReplayAndMutationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_PHOTO_DEFERRAL_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);
 if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('PolicyMockCase='+mockCase);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source were changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');
}
