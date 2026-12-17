// BETA PROXY HARDENING — TWENTY-SIX MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaProxyHardeningIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. No install or apply mode.
// Pins the successful 25-module startup review and all 108 active source hashes.
// Reuses every prior draft unchanged. Two source insertions in the existing
// middleware/privateHttpsProxy.ts: mode import and a beta-only pre-next guard.
// Exact loopback forms, hop-zero trust, existing malformed scheme/peer refusals,
// configurePrivateHttpsProxy and its diagnostic handler remain byte-identical.
// Beta: require exact HTTPS, remove forwarded-host before downstream getters.
// Do NOT force req.secure, trust all proxies, guess hop counts or infer client IP.
// Ordinary Host remains client input, NOT an authenticated or authorized origin.
// The prior Free transport probe is evidence only for that service/tested path.
// No promise is made about changed topology or provider-wide header handling.
// Executes only four selected middleware declarations with MOCK deploymentMode,
// real installed Express 4 settings/getters and SYNTHETIC request objects.
// Does not open HTTP listeners or execute the app, actual mode, scope, auth, SQL,
// prior helpers, certificates, dotenv, bcrypt, JWT, business/storage handlers.
// VM organizes trusted pinned code; it is NOT hostile-code isolation.
// Baseline and 26-module overlay compile in memory; no compiler/source output.
// Writes ONLY two NEW local review JSON files outside repo. No .env/cert reads,
// DB/network, grants, seeds, app/probe edits, Git actions or Render deploy.
// Ongoing readiness/health placement, lifecycle, actual HTTP, real permissions,
// authorization/replay/mutations, photo regression and logging remain pending.
// REVIEW FILES CONTAIN SOURCE/SQL LITERALS: do not paste/share the files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-startup-2026-12-05T17-08-56-981Z-a5b7df5d-6ddd-47a2-ab21-7ede72dfef3b';
const BASE_SHA='d7c5825c45183f880f64b3fbc73d34e58d873a8653b7dc3b0c5612cfd32a1fd7';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
let stage='INPUT',sourceUnderReview=null,shapeCheck=null,checkpointCheck=null,mockCase=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'COMMONJS_BACKEND_REVIEW_REQUIRED','THROTTLE_MOCK_ASSERTION_FAILED','THROTTLE_TRANSPILE_FAILED',
 'THROTTLE_DECLARATION_REVIEW_REQUIRED','STARTUP_SOURCE_REVIEW_REQUIRED','STARTUP_MOCK_ASSERTION_FAILED','STARTUP_TRANSPILE_FAILED','STARTUP_DECLARATION_REVIEW_REQUIRED','PROXY_SOURCE_REVIEW_REQUIRED','PROXY_TRANSPILE_FAILED','PROXY_MOCK_ASSERTION_FAILED','EXPRESS_4_REVIEW_REQUIRED']);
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
// -- PROXY SPECIFIC FUNCTIONS --
// POLICY below is only the existing virtual-file compiler registry entry.
const POLICY='services/betaStartupConfig.ts';
const TARGET='middleware/privateHttpsProxy.ts';
const GUARD_INSERT=String.raw`// REVIEWED_BETA_PROXY_V1: no widened trust, forced req.secure or client identity.
  try {
    const mode=deploymentMode();
    if(mode!=='LOCAL_TEST'&&mode!=='PRIVATE_SYNTHETIC_BETA')throw new Error('TRANSPORT_PROFILE_REFUSED');
    if(mode==='PRIVATE_SYNTHETIC_BETA') {
      // Do not let client-supplied forwarded host control Express hostname.
      // This does not authenticate the ordinary Host header; do not use it as identity.
      delete req.headers['x-forwarded-host'];
      if(scheme!=='https') {
        res.setHeader('Cache-Control','no-store');
        res.status(403).json({message:'Use the configured HTTPS entry point.'});
        return;
      }
    }
  } catch {
    res.setHeader('Cache-Control','no-store');
    res.status(503).json({message:'Transport configuration unavailable.'});
    return;
  }
  `;
const DECLARATIONS=['isPrivateLoopback','trustPrivateHttpsHop','guardPrivateHttpsIngress','configurePrivateHttpsProxy'];
function shape(tag,ok){shapeCheck=tag;need(ok,'PROXY_SOURCE_REVIEW_REQUIRED');}
function parse(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function declaration(ts,sf,name){const found=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===name);shape('EXACT_DECLARATION_'+name,found.length===1);return found[0];}
function edit(source,start,end,after,kind){return{start,end,before:source.slice(start,end),after,kind};}
function patch(source,edits){
 const sorted=[...edits].sort((a,b)=>a.start-b.start);let result='',cursor=0;
 for(const e of sorted){need(e.start>=cursor&&source.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');result+=source.slice(cursor,e.start);e.candidateStart=result.length;result+=e.after;e.candidateEnd=result.length;cursor=e.end;}
 result+=source.slice(cursor);let restored=result;
 for(const e of [...sorted].reverse()){need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);}
 need(restored===source,'PATCH_PRESERVATION_FAILED');return result;
}
function secureWriteCount(ts,sf){
 // Comparisons (===, !==, etc.) are reads, not assignments.
 const unwrap=node=>{let n=node;while(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isTypeAssertionExpression(n)||ts.isNonNullExpression(n)||ts.isSatisfiesExpression(n))n=n.expression;return n;};
 const target=node=>{
  const n=unwrap(node);
  if(ts.isPropertyAccessExpression(n))return ts.isIdentifier(unwrap(n.expression))&&unwrap(n.expression).text==='req'&&n.name.text==='secure';
  if(ts.isElementAccessExpression(n)){const arg=n.argumentExpression;return ts.isIdentifier(unwrap(n.expression))&&unwrap(n.expression).text==='req'&&!!arg&&(ts.isStringLiteral(arg)||ts.isNoSubstitutionTemplateLiteral(arg))&&arg.text==='secure';}
  if(ts.isArrayLiteralExpression(n))return n.elements.some(target);
  if(ts.isObjectLiteralExpression(n))return n.properties.some(p=>ts.isPropertyAssignment(p)?target(p.initializer):ts.isSpreadAssignment(p)&&target(p.expression));
  if(ts.isSpreadElement(n))return target(n.expression);
  return false;
 };
 shape('ASSIGNMENT_TOKEN_RANGE_AVAILABLE',Number.isInteger(ts.SyntaxKind.FirstAssignment)&&Number.isInteger(ts.SyntaxKind.LastAssignment)&&ts.SyntaxKind.FirstAssignment<=ts.SyntaxKind.LastAssignment);
 return nodes(ts,sf,n=>{
  if(ts.isBinaryExpression(n))return n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&n.operatorToken.kind<=ts.SyntaxKind.LastAssignment&&target(n.left);
  if(ts.isPrefixUnaryExpression(n)||ts.isPostfixUnaryExpression(n))return [ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(n.operator)&&target(n.operand);
  return ts.isDeleteExpression(n)&&target(n.expression);
 }).length;
}
function secureAstSelfTests(ts){
 const cases=[
  ['EXISTING_DIAGNOSTIC_COMPARISON',"res.json({https:req.secure === true});",0],
  ['INEQUALITY_IS_A_READ',"if(req.secure !== true) refuse();",0],
  ['PLAIN_READ',"inspect(req.secure);",0],
  ['BRACKET_READ',"inspect(req['secure']);",0],
  ['DIRECT_ASSIGNMENT',"req.secure = true;",1],
  ['LOGICAL_ASSIGNMENT',"req.secure ||= true;",1],
  ['NULLISH_ASSIGNMENT',"req.secure ??= true;",1],
  ['BRACKET_ASSIGNMENT',"req['secure'] = true;",1],
  ['CAST_ASSIGNMENT',"(req as any).secure = true;",1],
  ['INCREMENT',"req.secure++;",1],
  ['DELETE',"delete req.secure;",1],
  ['ARRAY_DESTRUCTURING',"[req.secure] = [true];",1],
  ['OBJECT_DESTRUCTURING',"({value:req.secure} = source);",1],
  ['UNRELATED_OBJECT_WRITE',"other.secure = true;",0]
 ];
 for(const [name,text,count]of cases){mockCase='AST_'+name;const sf=parse(ts,'secure-read-write-fixture.ts',text);need(secureWriteCount(ts,sf)===count,'PROXY_MOCK_ASSERTION_FAILED');}
 mockCase=null;shapeCheck=null;return cases.length;
}
function draftProxy(ts,text){
 const sf=parse(ts,TARGET,text),original=new Map(DECLARATIONS.map(name=>[name,declaration(ts,sf,name).getText(sf)]));
 shape('FOUR_ORIGINAL_FUNCTIONS',sf.statements.filter(ts.isFunctionDeclaration).length===4);
 const imports=sf.statements.filter(ts.isImportDeclaration);
 shape('ORIGINAL_TYPE_ONLY_EXPRESS_IMPORT',imports.length===1&&imports[0].moduleSpecifier.text==='express'&&imports[0].importClause.isTypeOnly===true);
 const guard=declaration(ts,sf,'guardPrivateHttpsIngress');
 const next=guard.body.statements.filter(n=>ts.isExpressionStatement(n)&&ts.isCallExpression(n.expression)&&n.expression.expression.getText(sf)==='next'&&n.expression.arguments.length===0);
 shape('ONE_FINAL_NEXT',next.length===1&&guard.body.statements[guard.body.statements.length-1]===next[0]);
 const scheme=guard.body.statements.filter(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.length===1&&n.declarationList.declarations[0].name.getText(sf)==='scheme');
 shape('EXISTING_SCHEME_SOURCE',scheme.length===1&&scheme[0].declarationList.declarations[0].initializer.getText(sf)==="req.headers['x-forwarded-proto']");
 const edits=[edit(text,imports[0].end,imports[0].end,"\nimport { deploymentMode } from '../services/deploymentScope';",'IMPORT_MODE_LOOKUP'),edit(text,next[0].getStart(sf),next[0].getStart(sf),GUARD_INSERT,'BETA_ONLY_PRE_NEXT_GUARD')];
 const candidate=patch(text,edits),after=parse(ts,TARGET,candidate);
 for(const name of ['isPrivateLoopback','trustPrivateHttpsHop','configurePrivateHttpsProxy'])shape('EXACT_ORIGINAL_'+name,declaration(ts,after,name).getText(after)===original.get(name));
 const nextGuard=declaration(ts,after,'guardPrivateHttpsIngress'),source=nextGuard.getText(after);
 shape('EXISTING_PEER_AND_SCHEME_CHECKS_FIRST',source.indexOf('isPrivateLoopback(req.socket.remoteAddress)')<source.indexOf('const mode=deploymentMode()')&&source.indexOf("scheme !== 'https'")<source.indexOf('const mode=deploymentMode()'));
 shape('NO_FORCED_SECURE_OR_NEW_TRUST_PATH',secureWriteCount(ts,after)===0);
 shape('NO_SQL_CALLS_ADDED',!nodes(ts,after,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&['query','connect'].includes(n.expression.name.text)).length);
 shapeCheck=null;return{file:'Backend/src/'+TARGET,text:candidate,sha256:hash(candidate),originalSha256:hash(text),edits};
}
function selectedApi(ts,text,lookup){
 const sf=parse(ts,TARGET,text),selected=DECLARATIONS.map(name=>declaration(ts,sf,name).getText(sf)).join('\n')+'\nmodule.exports={'+DECLARATIONS.join(',')+'};';
 shape('SELECTED_DECLARATIONS_NO_IMPORT_OR_REQUIRE',!nodes(ts,parse(ts,'selected-proxy.ts',selected),n=>ts.isImportDeclaration(n)||(ts.isCallExpression(n)&&n.expression.getText()==='require')).length);
 const compiled=ts.transpileModule(selected,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},reportDiagnostics:true,fileName:'selected-proxy.ts'});
 need(!(compiled.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'PROXY_TRANSPILE_FAILED');
 const module={exports:{}},context=vm.createContext({module,exports:module.exports,deploymentMode:lookup},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(compiled.outputText,{filename:'selected-proxy.js'}).runInContext(context,{timeout:1500});return module.exports;
}
function proxyMocks(ts,text,express){
 let passed=0;
 function ok(value){need(value,'PROXY_MOCK_ASSERTION_FAILED');}
 function run(name,fn){mockCase=name;fn();passed++;console.log('PASS '+name);}
 function fixture(mode,peer,scheme,extra={},failure=false){
  let lookups=0,next=0,status=null,body=null;
  const api=selectedApi(ts,text,()=>{lookups++;if(failure)throw new Error('MOCK_MODE_FAILURE');return mode;});
  const app=express();api.configurePrivateHttpsProxy(app);
  const req=Object.create(app.request),socket={remoteAddress:peer,encrypted:false};
  const headers={host:'inert-backend-fixture.invalid',...extra};if(scheme!==undefined)headers['x-forwarded-proto']=scheme;
  Object.defineProperties(req,{app:{value:app},socket:{value:socket},connection:{value:socket},headers:{value:headers,writable:true},method:{value:'GET',writable:true},url:{value:'/',writable:true},body:{get(){throw new Error('REQUEST_BODY_MUST_NOT_BE_READ');}}});
  const responseHeaders={},res={setHeader(name,value){responseHeaders[name.toLowerCase()]=value;return res;},status(value){status=value;return res;},json(value){body=value;return res;}};
  api.guardPrivateHttpsIngress(req,res,()=>{next++;});
  return{api,app,req,responseHeaders,get lookups(){return lookups;},get next(){return next;},get status(){return status;},get body(){return body;}};
 }
 const LOCAL='LOCAL_TEST',BETA='PRIVATE_SYNTHETIC_BETA',sentinel='probe-client.invalid';
 run('EXACT_LOOPBACK_FORMS_RETAINED',()=>{const f=fixture(LOCAL,'127.0.0.1','http');for(const peer of ['127.0.0.1','::1','::ffff:127.0.0.1'])ok(f.api.isPrivateLoopback(peer)===true);for(const peer of ['127.0.0.2','10.44.0.9','198.51.100.77',undefined])ok(f.api.isPrivateLoopback(peer)===false);});
 run('TRUST_ONLY_HOP_ZERO_AND_EXACT_PEER',()=>{const f=fixture(LOCAL,'127.0.0.1','http');ok(f.app.get('trust proxy')===f.api.trustPrivateHttpsHop);for(const peer of ['127.0.0.1','::1','::ffff:127.0.0.1']){ok(f.api.trustPrivateHttpsHop(peer,0)===true);ok(f.api.trustPrivateHttpsHop(peer,1)===false);}ok(f.api.trustPrivateHttpsHop('10.44.0.9',0)===false);});
 for(const peer of ['127.0.0.2','10.44.0.9','198.51.100.77'])run('UNTRUSTED_SOCKET_REFUSED_'+peer.replace(/[^A-Za-z0-9]/g,'_'),()=>{const f=fixture(BETA,peer,'https');ok(f.status===403&&f.next===0&&f.lookups===0);});
 for(const [label,proto,secure]of [['ABSENT',undefined,false],['HTTP','http',false],['HTTPS','https',true]])run('LOCAL_ORIGINAL_'+label+'_BEHAVIOR',()=>{const f=fixture(LOCAL,'127.0.0.1',proto,{'x-forwarded-host':sentinel});ok(f.next===1&&f.status===null&&f.req.secure===secure&&f.req.headers['x-forwarded-host']===sentinel&&f.req.hostname===sentinel);});
 for(const [label,proto]of [['MARKER','probe-not-https'],['CHAIN','https,http'],['ARRAY',['https']]])run('LOCAL_ORIGINAL_MALFORMED_'+label+'_REFUSED',()=>{const f=fixture(LOCAL,'127.0.0.1',proto);ok(f.status===400&&f.next===0&&f.lookups===0);});
 for(const [label,proto]of [['HTTP','http'],['ABSENT',undefined]])run('BETA_'+label+'_REFUSED_BEFORE_NEXT',()=>{const f=fixture(BETA,'127.0.0.1',proto,{'x-forwarded-host':sentinel});ok(f.status===403&&f.next===0&&f.lookups===1&&f.req.headers['x-forwarded-host']===undefined&&f.responseHeaders['cache-control']==='no-store');});
 for(const [label,peer]of [['IPV4','127.0.0.1'],['IPV6','::1'],['MAPPED','::ffff:127.0.0.1']])run('BETA_HTTPS_'+label+'_REAL_EXPRESS_SECURE_GETTER',()=>{const f=fixture(BETA,peer,'https');ok(f.next===1&&f.req.secure===true&&f.req.protocol==='https');});
 run('BETA_REMOVES_FORGED_FORWARDED_HOST',()=>{const f=fixture(BETA,'127.0.0.1','https',{'x-forwarded-host':sentinel});ok(f.next===1&&!Object.hasOwn(f.req.headers,'x-forwarded-host')&&f.req.hostname==='inert-backend-fixture.invalid');});
 run('BETA_REMOVES_FORWARDED_HOST_CHAIN',()=>{const f=fixture(BETA,'127.0.0.1','https',{'x-forwarded-host':sentinel+', other.invalid'});ok(f.next===1&&f.req.hostname==='inert-backend-fixture.invalid');});
 run('BETA_REMOVES_ARRAY_FORWARDED_HOST',()=>{const f=fixture(BETA,'127.0.0.1','https',{'x-forwarded-host':[sentinel,'other.invalid']});ok(f.next===1&&!Object.hasOwn(f.req.headers,'x-forwarded-host')&&f.req.hostname==='inert-backend-fixture.invalid');});
 run('ORDINARY_HOST_IS_NOT_REPLACED_OR_AUTHENTICATED',()=>{const f=fixture(BETA,'127.0.0.1','https',{host:'client-supplied.invalid','x-forwarded-host':sentinel});ok(f.next===1&&f.req.hostname==='client-supplied.invalid');});
 run('REAL_EXPRESS_IP_GETTER_STILL_STOPS_AT_HOP_ONE',()=>{const f=fixture(BETA,'127.0.0.1','https',{'x-forwarded-for':'198.51.100.77, 203.0.113.99, 10.44.0.9'});ok(f.next===1&&f.req.ip==='10.44.0.9'&&f.api.trustPrivateHttpsHop('10.44.0.9',1)===false);});
 run('NO_FORWARDED_FOR_REWRITING_OR_CLIENT_IDENTITY_CLAIM',()=>{const value='198.51.100.77, 10.44.0.9',f=fixture(BETA,'127.0.0.1','https',{'x-forwarded-for':value});ok(f.next===1&&f.req.headers['x-forwarded-for']===value);});
 for(const [label,proto]of [['MARKER','probe-not-https'],['CHAIN','https, http'],['ARRAY',['https']]])run('BETA_MALFORMED_'+label+'_REFUSED',()=>{const f=fixture(BETA,'127.0.0.1',proto);ok(f.status===400&&f.next===0&&f.lookups===0);});
 for(const [label,mode]of [['UNKNOWN','UNKNOWN'],['EMPTY',''],['ABSENT',undefined]])run('INVALID_MODE_'+label+'_REFUSED',()=>{const f=fixture(mode,'127.0.0.1','https');ok(f.status===503&&f.next===0&&f.responseHeaders['cache-control']==='no-store');});
 run('MODE_LOOKUP_FAILURE_NO_LOCAL_FALLBACK',()=>{const f=fixture(BETA,'127.0.0.1','https',{},true);ok(f.status===503&&f.next===0);});
 run('BETA_GUARD_DOES_NOT_READ_REQUEST_BODY',()=>ok(fixture(BETA,'127.0.0.1','https').next===1));
 mockCase=null;shapeCheck=null;return{passed,realExpressGettersWithSyntheticRequestObjects:true,actualDeploymentMode:false,realHttpOrProviderRouting:false};
}

function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));
 const allowed=new Map(['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY].map(name=>{const f=sourcePath(name).replace(/\\/g,'/');return[key(f),f];}));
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


// -- PROXY MAIN --
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA PROXY HARDENING: selected guard, mocked mode and real Express getter fixtures only.');console.log('PreviewHelperRevision=2_ASSIGNMENT_AWARE_SECURE_AST');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_TWENTY_FIVE_MODULE_REVIEW';
 const basePath=path.join(reviewRoot,BASE_FOLDER,'startup-integration.review.json'),summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json'),sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sqlBytes=read(sqlPath,1024*1024),base=json(baseBytes),summary=json(summaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SQL_HASHES',hash(baseBytes)===BASE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('STARTUP_PRODUCER_FIELDS',base.kind==='BETA_STARTUP_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA
  &&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===25
  &&summary.kind==='BETA_STARTUP_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false&&summary.file==='startup-integration.review.json'
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===25&&summary.noEmitTypeChecksPassed===true&&summary.startupMockCases===41);
 checkpointCheck=null;
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const relative=relativeName(item.file),filename=sourcePath(relative);sourceUnderReview=relative;
  need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');const bytes=read(filename,2*1024*1024);total+=bytes.length;
  need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));}
 const previousNew=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts',POLICY];
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&previousNew.every(name=>!fs.existsSync(sourcePath(name))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),pkg=json(packageBytes),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);
 need(hash(packageBytes)===base.backendPackageSha256,'CHECKPOINT_MISMATCH');need(pkg.type===undefined||pkg.type==='commonjs','COMMONJS_BACKEND_REVIEW_REQUIRED');
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');const modules=new Map();
 for(const m of base.sourceModules){need(typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file),'CHECKPOINT_MISMATCH');const name=relativeName(m.file.slice('Backend/src/'.length));need(currentSet.has(name)||previousNew.includes(name),'CHECKPOINT_MISMATCH');modules.set(m.file,{...m});}
 need(modules.size===25&&!modules.has('Backend/src/'+TARGET),'CHECKPOINT_MISMATCH');
 stage='SECURE_READ_WRITE_AST_SELF_TESTS';const secureAstCases=secureAstSelfTests(ts);console.log('SecureReadWriteAstSelfTests='+secureAstCases+' PASS');
 stage='TWO_PROXY_SOURCE_INSERTIONS';sourceUnderReview=TARGET;const draft=draftProxy(ts,snapshots.get(key(sourcePath(TARGET))).text);modules.set(draft.file,{file:draft.file,text:draft.text,sha256:draft.sha256,originalSha256:draft.originalSha256});
 need(modules.size===26&&draft.edits.length===2,'PATCH_PRESERVATION_FAILED');for(const m of base.sourceModules)need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');sourceUnderReview=null;shapeCheck=null;
 console.log('PinnedTwentyFiveModuleAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=25');console.log('ProxyDraft=Backend/src/'+TARGET+' Edits=2');
 console.log('AllBytesOutsideTwoProxyInsertionsPreserved=PASS');console.log('ExactLoopbackAndHopZeroTrustFunctions=BYTE_IDENTICAL');console.log('ProxyConfigurationAndDiagnosticHandler=BYTE_IDENTICAL');
 console.log('ExistingUntrustedPeerAndMalformedSchemeRefusals=UNCHANGED');console.log('BetaOnlyExactHttpsAndForwardedHostRemoval=ADDED');console.log('NoManualSecurePropertyOrIpRewrite=true');
 console.log('AuthenticationBusinessSqlPhotosSharedLimitsAndStartupDrafts=UNCHANGED');
 stage='SELECTED_GUARD_AND_REAL_EXPRESS_GETTER_FIXTURES';
 const expressPackagePath=path.join(BACKEND,'node_modules','express','package.json'),expressPackageBytes=read(expressPackagePath,1024*1024),expressMetadata=json(expressPackageBytes);
 need(typeof expressMetadata.version==='string'&&/^4\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?$/.test(expressMetadata.version),'EXPRESS_4_REVIEW_REQUIRED');
 const express=require(path.join(BACKEND,'node_modules','express'));need(typeof express==='function','EXPRESS_4_REVIEW_REQUIRED');
 const results=proxyMocks(ts,draft.text,express);console.log('InstalledExpressVersion='+expressMetadata.version);console.log('ProxyHardeningMockCasesPassed='+results.passed);
 console.log('ActualExpressSecureHostnameAndIpGetters=SYNTHETIC_REQUEST_OBJECTS_NO_HTTP');console.log('ActualDeploymentModeImplementation=MOCKED');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));stage='TWENTY_SIX_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=26');console.log('CompilerOutputWritten=false');stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024],[expressPackagePath,hash(expressPackageBytes),1024*1024]])need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-proxy-hardening-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_PROXY_HARDENING_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,startupReviewFolder:BASE_FOLDER,startupReviewSha256:BASE_SHA,
  sourceModules:[...modules.values()],proxyGuardEdit:{...draft,text:undefined},proxyHardeningMockResults:results,secureReadWriteAstSelfTests:secureAstCases,installedExpressVersion:expressMetadata.version,expressPackageSha256:hash(expressPackageBytes),
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:26,proxyHardeningMocks:'PASS',proxyHardeningMockCases:results.passed,realExpressGetters:'SYNTHETIC_REQUEST_FIXTURES',previousMocks:'REFERENCED_NOT_REEXECUTED',actualRuntimeHttpTlsProviderRoutingModeRoleOrAuthorization:'NOT_RUN',securityProof:false},
  additionalScopeWarnings:['The observed Free probe transport is evidence for that tested service/path only, not a provider-wide proxy guarantee',
   'Exact loopback trust remains an assumption about the immediate local upstream; other or changed deployment topology is not approved',
   'Ordinary Host is still client input, not identity or an authorized URL; forwarded-for is retained as untrusted data',
   'Shared beta throttles intentionally do not use request IP; this does not add account-aware, persistent or distributed protection',
   'Beta APIs now require exact forwarded HTTPS; health/readiness must be designed separately without weakening API checks',
   'Real Express getters are used with synthetic request objects, not actual HTTP or app routing',
   'Ongoing readiness, process startup/shutdown, real runtime role, grants, actor/ownership/replay and mutations remain untested',
   'Photo graph and local photo workflow still require regression checks; raw error logging sites remain outstanding'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'proxy-hardening-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_PROXY_HARDENING_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'proxy-hardening-integration.review.json',bytes:encoded.length,sha256:hash(encoded),startupReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,
  sourceFilesVerified:108,reusedModuleCount:25,totalDraftModules:26,proxyEditCount:2,proxyHardeningMockCases:results.passed,secureReadWriteAstSelfTests:secureAstCases,installedExpressVersion:expressMetadata.version,noEmitTypeChecksPassed:true,
  actualApplicationCodeExecuted:false,selectedGuardAndExpressFixturesExecuted:true,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('ProxyHardeningIntegrationMetadataSHA256='+report.sha256);console.log('BETA_PROXY_HARDENING_INTEGRATION_PREVIEW_PREPARED');
 console.log('SelectedProxyDeclarationsAndActualExpressGettersExecutedWithFixtures=true');console.log('FullApplicationModulesActualDeploymentModeAuthAndBusinessHandlersExecuted=false');console.log('ActualHttpListenerProviderRoutingOrTlsTermination=NOT_EXECUTED');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');
 console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('RuntimeAuthenticationAuthorizationReplayAndMutations=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){process.exitCode=1;console.error('BETA_PROXY_HARDENING_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);
 console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');}
