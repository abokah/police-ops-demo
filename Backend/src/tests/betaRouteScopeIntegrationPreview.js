// BETA ROUTE SCOPE — TWO ROUTES / EIGHTEEN MODULES, REVIEW ONLY.
// Save as Backend/src/tests/betaRouteScopeIntegrationPreview.js.
// Syntax-check, then --prepare-review-only. NO install/apply/network mode.
// Verifies the pinned 16-module review, completed coverage metadata, original
// SQL snapshot and all 108 unchanged current non-test backend TypeScript files.
// Does NOT execute application modules, SQL or prior helpers. Only loads the
// existing local TypeScript 5.9.3 compiler; no eval, VM or application imports.
// Copies all 16 previous draft modules byte-for-byte, then prepares two drafts:
// citizenReportRoutes.ts and dispatchOperationsRoutes.ts. Active files untouched.
//
// Citizen route: attest and run the EXISTING active-account/database query on
// one borrowed client, release in finally, then keep the existing response checks.
// Dispatch route: retain the outer guard, attest its borrowed client, and ALSO
// run that guard on the existing write transaction after its two timeouts and
// BEFORE the current ADMIN row lock. Never release a caller-owned client there.
// All original SQL argument text/parameters, route registrations, middleware,
// assignment/version/receipt/ownership checks and existing write cleanup remain.
// No new transactions are added. Other read handlers keep their original pool
// queries: this is NOT a shared read snapshot or whole-request isolation proof.
// Photo mounts and local hosting/proxy behavior remain unchanged, NOT ready.
//
// Two NEW review files only, outside repository. No .env/cert reads, credentials,
// grants, accounts, seed data, real login, handler/SQL execution or network use.
// Compiler checks and exact source preservation are NOT runtime security proof.
// Review bundles contain source/SQL literals. Do NOT paste/share the JSON files.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-operational-scope-2026-12-05T14-33-26-875Z-51b8f976-a9df-48b2-99b9-c53f1293de03';
const BASE_SHA='ff378f394282f5d78b46954010a94b941dba60ae0ec8c2f1f1f6666f0a44ff43';
const COVERAGE_FOLDER='beta-backend-coverage-2026-12-05T15-12-32-678Z-61f50457-f347-4dca-b70b-1940fc61ca89';
const COVERAGE_SHA='f767279a7032b9bd220f7ab1d61b956bab6a1f2b83c5c010531190f78760795f';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const ACCESS_SHA='0ea71fb03792d8c8de9dc69bf02bc50927a282970c24cbd4329d2a4cfdfa5e57';
const LOCAL_DATABASE='police_app_rebuild_012_test';
const ROUTES=['routes/citizenReportRoutes.ts','routes/dispatchOperationsRoutes.ts'];
const EXPECTED_PRIOR=new Set(['Backend/src/config/db.ts','Backend/src/services/deploymentScope.ts',
 'Backend/src/services/syntheticBackupGate.ts','Backend/src/controllers/rosterWriteController.ts',
 'Backend/src/routes/accidentSceneRoutes.ts','Backend/src/services/citizenCredentialService.ts',
 'Backend/src/services/citizenProfileService.ts','Backend/src/services/citizenRegistrationService.ts',
 'Backend/src/services/citizenReportService.ts','Backend/src/services/citizenReportMessagesService.ts',
 'Backend/src/services/citizenHelpProgressService.ts','Backend/src/services/citizenUpdatesService.ts',
 'Backend/src/services/backupDispatchService.ts','Backend/src/services/citationReviewService.ts',
 'Backend/src/services/vehicleService.ts','Backend/src/services/demoReceiptService.ts']);
let stage='INPUT',routeUnderReview=null,shapeCheck=null,checkpointCheck=null,folderCreated=false;
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','ROUTE_SOURCE_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','OUTPUT_PATH_REVIEW_REQUIRED',
 'STATIC_SELF_TEST_FAILED']);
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
function variableStatement(ts,node){let p=node;while(p&&!ts.isVariableStatement(p))p=p.parent;need(p,'ROUTE_SOURCE_REVIEW_REQUIRED');return p;}
function expressionStatement(ts,node){let p=node;while(p&&!ts.isExpressionStatement(p))p=p.parent;need(p,'ROUTE_SOURCE_REVIEW_REQUIRED');return p;}
function check(tag,ok){shapeCheck=tag;need(ok,'ROUTE_SOURCE_REVIEW_REQUIRED');}
function queryCalls(ts,sf){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');}
function queryArguments(ts,sf){return queryCalls(ts,sf).map(n=>n.arguments.map(a=>a.getText(sf)));}
function registrationText(ts,sf){
 return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)
  &&n.expression.expression.getText(sf)==='router'&&['get','post','patch','put','delete','use'].includes(n.expression.name.text))
  .map(n=>({method:n.expression.name.text,arguments:n.arguments.map(a=>a.getText(sf))}));
}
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
function verifyQueries(ts,before,after){need(JSON.stringify(queryArguments(ts,before))===JSON.stringify(queryArguments(ts,after)),'PATCH_PRESERVATION_FAILED');}
function parsed(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);check('ROUTE_PARSE',!sf.parseDiagnostics.length);return sf;}
function citizenDraft(ts,file,original){
 const sf=parsed(ts,file,original),calls=queryCalls(ts,sf),imports=sf.statements.filter(ts.isImportDeclaration);
 check('CITIZEN_ORIGINAL_IDENTIFIERS',imports.length>0&&!original.includes('reviewedReportRouteClient')&&!original.includes('assertDeploymentScope')&&!original.includes('QueryResult'));
 const metadata=calls.filter(n=>n.expression.expression.getText(sf)==='db'&&n.arguments.length===2&&ts.isStringLiteral(n.arguments[0])
  &&n.arguments[0].text==='SELECT id,current_database() AS database_name FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE');
 check('CITIZEN_ONE_ORIGINAL_ACCOUNT_METADATA_QUERY',metadata.length===1&&metadata[0].arguments[1].getText(sf)==='[req.citizen.citizenId]');
 const call=metadata[0],statement=variableStatement(ts,call);
 check('CITIZEN_ORIGINAL_ACCOUNT_DECLARATION',statement.declarationList.declarations.length===1&&statement.declarationList.declarations[0].name.getText(sf)==='a');
 const comparisons=nodes(ts,sf,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.ExclamationEqualsEqualsToken
  &&n.left.getText(sf)==='a.rows[0].database_name'&&ts.isStringLiteral(n.right)&&n.right.text===LOCAL_DATABASE);
 check('CITIZEN_ONE_DATABASE_COMPARISON',comparisons.length===1);
 check('CITIZEN_ORIGINAL_AUTH_AND_PHOTO_MOUNT',original.includes('const router=Router();router.use(requireCitizenAuth);')
  &&original.includes("router.use('/:reportId/photos',citizenReportPhotoRoutes);")
  &&original.includes('REPORT_RECEIPT_NOT_FOUND')&&original.includes('citizen_report_submissions')&&original.includes('citizen_report_status_events'));
 const replacementQuery='reviewedReportRouteClient'+original.slice(call.expression.expression.end,call.end);
 const replacement="const reviewedReportRouteClient=await db.connect();\nlet reviewedReportRouteDeployment:Awaited<ReturnType<typeof assertDeploymentScope>>;\nlet a:QueryResult;\ntry{\n reviewedReportRouteDeployment=await assertDeploymentScope(reviewedReportRouteClient);\n a=await "+replacementQuery+";\n}finally{reviewedReportRouteClient.release();}\n";
 const edits=[edit(original,imports.at(-1).end,imports.at(-1).end,"\nimport type { QueryResult } from 'pg';\nimport { assertDeploymentScope } from '../services/deploymentScope';",'IMPORT_SHARED_SCOPE_AND_RESULT_TYPE'),
  edit(original,statement.getStart(sf),statement.end,replacement,'SAME_BORROWED_CLIENT_FOR_SCOPE_AND_ORIGINAL_ACCOUNT_METADATA'),
  edit(original,comparisons[0].right.getStart(sf),comparisons[0].right.end,'reviewedReportRouteDeployment.databaseName','COMPARE_TO_ATTESTED_DATABASE_WITHOUT_BETA_LITERAL')];
 const text=patch(original,edits),after=parsed(ts,file,text);verifyQueries(ts,sf,after);
 // The outer middleware body intentionally changes, but every route declaration
 // and handler after the ownerJoin boundary remains byte-identical.
 const boundary=original.indexOf("const ownerJoin=");check('CITIZEN_UNIQUE_ROUTE_TAIL_BOUNDARY',boundary>0&&original.indexOf('const ownerJoin=',boundary+1)===-1);
 const afterBoundary=text.indexOf('const ownerJoin=');
 need(afterBoundary>0&&text.slice(afterBoundary)===original.slice(boundary),'PATCH_PRESERVATION_FAILED');
 check('CITIZEN_AUTH_STILL_FIRST',text.indexOf('router.use(requireCitizenAuth)')<text.indexOf('assertDeploymentScope(reviewedReportRouteClient)'));
 shapeCheck=null;
 return {file:'Backend/src/'+file,text,sha256:hash(text),originalSha256:hash(original),edits,
  existingSqlAndParameterExpressionsPreserved:calls.length,existingRouteTailPreserved:true,
  scopeBoundary:'SAME_BORROWED_CLIENT_FOR_MIDDLEWARE_ATTESTATION_AND_ORIGINAL_ACCOUNT_METADATA',
  limits:'Client released before next(); later read handlers retain original pool queries; not whole-request isolation.'};
}
function dispatchDraft(ts,file,original){
 const sf=parsed(ts,file,original),imports=sf.statements.filter(ts.isImportDeclaration);
 check('DISPATCH_ORIGINAL_IDENTIFIERS',imports.length>0&&!original.includes('assertDeploymentScope')&&!original.includes('reviewedDispatchRoute'));
 const functions=name=>nodes(ts,sf,n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
 const testFns=functions('testDatabase'),writeFns=functions('write');
 check('DISPATCH_ORIGINAL_GUARD_AND_WRITE_FUNCTIONS',testFns.length===1&&writeFns.length===1&&testFns[0].parameters.length===0&&testFns[0].body&&writeFns[0].body);
 const fn=testFns[0],write=writeFns[0],metadata=queryCalls(ts,fn);
 check('DISPATCH_ONE_ORIGINAL_METADATA_QUERY',metadata.length===1&&metadata[0].expression.expression.getText(sf)==='db'
  &&metadata[0].arguments.length===1&&ts.isStringLiteral(metadata[0].arguments[0])&&metadata[0].arguments[0].text==='SELECT current_database() AS name');
 const comparisons=nodes(ts,fn,n=>ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsEqualsEqualsToken
  &&n.left.getText(sf)==='r.rows[0]?.name'&&ts.isStringLiteral(n.right)&&n.right.text===LOCAL_DATABASE);
 check('DISPATCH_ONE_DATABASE_COMPARISON',comparisons.length===1);
 const guardBodyStart=fn.body.getStart(sf)+1,guardBody=original.slice(guardBodyStart,fn.body.end-1);
 const bodyEdits=[edit(guardBody,metadata[0].expression.expression.getStart(sf)-guardBodyStart,metadata[0].expression.expression.end-guardBodyStart,'reviewedDispatchRouteClient','GUARD_QUERY_CLIENT'),
  edit(guardBody,comparisons[0].right.getStart(sf)-guardBodyStart,comparisons[0].right.end-guardBodyStart,'reviewedDispatchRouteDeployment.databaseName','GUARD_ATTESTED_DATABASE')];
 const guardedBody=patch(guardBody,bodyEdits);
 const replacement="async function testDatabase(existingClient?:PoolClient){\n const reviewedDispatchRouteClient=existingClient??await db.connect();\n try{\n  const reviewedDispatchRouteDeployment=await requireReviewedDispatchRouteDeployment(reviewedDispatchRouteClient);\n"+guardedBody+"\n }finally{if(!existingClient)reviewedDispatchRouteClient.release();}\n}";
 const writeQueries=queryCalls(ts,write);
 const begins=writeQueries.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==='BEGIN ISOLATION LEVEL READ COMMITTED');
 const statementTimeout=writeQueries.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==="SET LOCAL statement_timeout='8s'");
 const lockTimeout=writeQueries.filter(n=>n.arguments.length===1&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==="SET LOCAL lock_timeout='3s'");
 const actor=writeQueries.filter(n=>n.arguments.length===2&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==='SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE');
 check('DISPATCH_EXISTING_TRANSACTION_TIMEOUTS_AND_ADMIN_LOCK',begins.length===1&&statementTimeout.length===1&&lockTimeout.length===1&&actor.length===1);
 const insertion=expressionStatement(ts,lockTimeout[0]).end;
 check('DISPATCH_GUARD_BETWEEN_TIMEOUTS_AND_ACTOR',begins[0].end<statementTimeout[0].getStart(sf)&&statementTimeout[0].end<lockTimeout[0].getStart(sf)&&insertion<=variableStatement(ts,actor[0]).getStart(sf));
 const oldCalls=nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='testDatabase');
 check('DISPATCH_TWO_EXISTING_OUTER_CHECKS',oldCalls.length===2&&oldCalls.every(n=>n.arguments.length===0));
 check('DISPATCH_ORIGINAL_PROTECTIONS',original.includes('requireAuth,requireAdmin,admin(')&&original.includes('requireCitizenAuth,')
  &&original.includes('input.expectedVersion')&&original.includes('input.expectedStatus')&&original.includes('ON CONFLICT(alert_id,officer_id) DO NOTHING')
  &&original.includes("if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}c.release(discard);"));
 const wrapper="\nasync function requireReviewedDispatchRouteDeployment(c:PoolClient){\n try{return await assertDeploymentScope(c);}\n catch{throw new Refused(503,'Dispatch showcase is available only in the isolated test database.');}\n}\n";
 const edits=[edit(original,imports.at(-1).end,imports.at(-1).end,"\nimport { assertDeploymentScope } from '../services/deploymentScope';",'IMPORT_SHARED_SCOPE'),
  edit(original,fn.getStart(sf),fn.end,replacement,'BORROW_OR_USE_CALLER_CLIENT_FOR_EXISTING_DATABASE_GUARD'),
  edit(original,insertion,insertion,'\n await testDatabase(c);\n','ATTEST_EXISTING_WRITE_TRANSACTION_BEFORE_ADMIN_LOCK'),
  edit(original,original.length,original.length,wrapper,'MAP_SCOPE_FAILURE_TO_EXISTING_503_REFUSAL')];
 const text=patch(original,edits),after=parsed(ts,file,text);verifyQueries(ts,sf,after);
 need(JSON.stringify(registrationText(ts,sf))===JSON.stringify(registrationText(ts,after)),'PATCH_PRESERVATION_FAILED');
 const afterWrite=nodes(ts,after,n=>ts.isFunctionDeclaration(n)&&n.name?.text==='write')[0];
 const newChecks=nodes(ts,afterWrite,n=>ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='testDatabase');
 need(newChecks.length===1&&newChecks[0].arguments.length===1&&newChecks[0].arguments[0].getText(after)==='c','PATCH_PRESERVATION_FAILED');
 shapeCheck=null;
 return {file:'Backend/src/'+file,text,sha256:hash(text),originalSha256:hash(original),edits,nestedGuardBodyEdits:bodyEdits,
  existingSqlAndParameterExpressionsPreserved:queryCalls(ts,sf).length,existingRouteRegistrationsAndHandlersPreserved:true,
  scopeBoundary:'OUTER_GUARDS_PLUS_EXISTING_WRITE_TRANSACTION_AFTER_TIMEOUTS_BEFORE_ADMIN_ROW_LOCK',
  limits:'Outer guards own/release borrowed clients. Write guard uses caller client without releasing it. Read handlers retain original pool queries.'};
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
 const parsedConfig=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);
 need(!parsedConfig.errors.length&&parsedConfig.fileNames.length>0&&(!parsedConfig.projectReferences||!parsedConfig.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');
 const options={...parsedConfig.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};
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
 const roots=parsedConfig.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));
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
function selfTests(ts){
 let count=0;
 const assert=value=>need(value,'STATIC_SELF_TEST_FAILED');
 const rejects=work=>{let caught;try{work();}catch(e){caught=e;}assert(caught&&SAFE.has(caught.safeIssue));};
 assert(relativeName(path.relative(SRC,sourcePath('routes/example.ts')).replace(/\\/g,'/'))==='routes/example.ts');count++;
 rejects(()=>relativeName('../outside.ts'));count++;
 const source='abcDEFghi',edits=[edit(source,3,6,'1234','FIXTURE')];assert(patch(source,edits)==='abc1234ghi');count++;
 rejects(()=>patch(source,[edit(source,0,4,'a','FIXTURE'),edit(source,2,5,'b','FIXTURE')]));count++;
 const sf=text=>ts.createSourceFile('fixture.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 verifyQueries(ts,sf("db.query('SELECT id WHERE id=$1',[req.citizen.citizenId]);"),sf("c.query('SELECT id WHERE id=$1',[req.citizen.citizenId]);"));count++;
 rejects(()=>verifyQueries(ts,sf("db.query('SELECT id WHERE id=$1',[a]);"),sf("c.query('SELECT id WHERE id=$1',[b]);")));count++;
 assert(key(path.join(SRC,'services','deploymentScope.ts'))===key(path.join(SRC,'services','DEPLOYMENTSCOPE.ts')));count++;
 return count;
}
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA ROUTE SCOPE: two route drafts and in-memory compilation only.');console.log('PreviewHelperRevision=1_PINNED_COVERAGE_EIGHTEEN_MODULES');
 const compiler=path.join(BACKEND,'node_modules','typescript','lib','typescript.js');
 need(fs.existsSync(compiler),'TYPESCRIPT_593_REQUIRED');const ts=require(compiler);need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
 console.log('RoutePathAndPreservationSelfTests='+selfTests(ts)+' PASS');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 stage='PINNED_SIXTEEN_MODULE_AND_COVERAGE_REVIEWS';
 const basePath=path.join(reviewRoot,BASE_FOLDER,'operational-scope-integration.review.json');
 const summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json');
 const coveragePath=path.join(reviewRoot,COVERAGE_FOLDER,'backend-coverage.review.json');
 const coverageSummaryPath=path.join(reviewRoot,COVERAGE_FOLDER,'review-summary.json');
 const sqlPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 const baseBytes=read(basePath,18*1024*1024),summaryBytes=read(summaryPath,1024*1024);
 const coverageBytes=read(coveragePath,5*1024*1024),coverageSummaryBytes=read(coverageSummaryPath,1024*1024);
 const sqlBytes=read(sqlPath,1024*1024);
 const base=json(baseBytes),summary=json(summaryBytes),coverage=json(coverageBytes),coverageSummary=json(coverageSummaryBytes);
 function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');}
 checkpoint('EXACT_REVIEW_AND_SOURCE_HASHES',hash(baseBytes)===BASE_SHA&&hash(coverageBytes)===COVERAGE_SHA&&hash(sqlBytes)===SOURCE_SHA);
 checkpoint('OPERATIONAL_PRODUCER_FIELDS',base.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false
  &&base.sourceSnapshotSha256===SOURCE_SHA&&base.accessObservationSha256===ACCESS_SHA
  &&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===16
  &&summary.kind==='BETA_OPERATIONAL_SCOPE_INTEGRATION_REVIEW_COMPLETE'&&summary.schemaVersion===1&&summary.installReady===false
  &&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===16&&summary.noEmitTypeChecksPassed===true);
 checkpoint('COVERAGE_PRODUCER_FIELDS',coverage.kind==='BETA_BACKEND_COVERAGE_REVIEW_ONLY'&&coverage.schemaVersion===1&&coverage.installReady===false
  &&coverage.operationalReviewSha256===BASE_SHA&&coverage.sourceSnapshotSha256===SOURCE_SHA&&coverage.accessObservationSha256===ACCESS_SHA
  &&coverage.sourceFilesVerified===108&&coverage.reviewedOverlayModules===16
  &&Array.isArray(coverage.unmodifiedNonPhotoLegacyMarkerFiles)
  &&JSON.stringify([...coverage.unmodifiedNonPhotoLegacyMarkerFiles].sort())===JSON.stringify([...ROUTES].sort())
  &&coverageSummary.kind==='BETA_BACKEND_COVERAGE_REVIEW_COMPLETE'&&coverageSummary.sha256===COVERAGE_SHA
  &&coverageSummary.bytes===coverageBytes.length&&coverageSummary.installReady===false&&coverageSummary.originalInputsRecheckedUnchanged===true);
 checkpointCheck=null;
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){
  const relative=relativeName(item.file),filename=sourcePath(relative);routeUnderReview=relative;
  need(currentSet.has(relative)&&!seen.has(key(filename))&&/^[0-9a-f]{64}$/.test(item.sha256),'CHECKPOINT_MISMATCH');
  const bytes=read(filename,2*1024*1024);total+=bytes.length;
  need(total<=20*1024*1024&&bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');
  const text=utf8(bytes);need(Buffer.from(text,'utf8').equals(bytes),'SOURCE_CHECKPOINT_CHANGED');
  snapshots.set(key(filename),{filename,text,bytes:bytes.length,sha256:hash(bytes)});seen.add(key(filename));
 }
 need(seen.size===108&&current.every(name=>seen.has(key(sourcePath(name))))&&!fs.existsSync(sourcePath('services/deploymentScope.ts')),'SOURCE_CHECKPOINT_CHANGED');
 routeUnderReview=null;
 const modules=new Map();
 for(const m of base.sourceModules){
  need(EXPECTED_PRIOR.has(m.file)&&!modules.has(m.file)&&typeof m.text==='string'&&hash(m.text)===m.sha256,'CHECKPOINT_MISMATCH');
  modules.set(m.file,{...m});
 }
 need(modules.size===16,'CHECKPOINT_MISMATCH');
 stage='TWO_ROUTE_DRAFTS';const routeDrafts=[];
 for(const file of ROUTES){
  routeUnderReview=file;const saved=snapshots.get(key(sourcePath(file)));need(saved,'SOURCE_CHECKPOINT_CHANGED');
  const prepared=file==='routes/citizenReportRoutes.ts'?citizenDraft(ts,file,saved.text):dispatchDraft(ts,file,saved.text);
  routeDrafts.push(prepared);modules.set(prepared.file,{file:prepared.file,text:prepared.text,sha256:prepared.sha256,originalSha256:saved.sha256});
 }
 routeUnderReview=null;shapeCheck=null;
 need(modules.size===18&&routeDrafts.reduce((n,r)=>n+r.edits.length,0)===7,'PATCH_PRESERVATION_FAILED');
 for(const m of base.sourceModules)need(modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256,'PATCH_PRESERVATION_FAILED');
 console.log('PinnedSixteenModuleCoverageAndSourceReviews=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PreviouslyCompiledModulesReusedUnchanged=16');
 for(const r of routeDrafts)console.log('RouteDraft='+r.file+' Edits='+r.edits.length+' ExistingSqlAndParameterExpressionsPreserved='+r.existingSqlAndParameterExpressionsPreserved);
 console.log('AllBytesOutsideSevenRouteEditsPreserved=PASS');console.log('EveryExistingSqlAndQueryParameterExpressionPreserved=PASS');
 console.log('CitizenMiddlewareScopeAndAccountMetadataUseSameBorrowedClient=PASS');console.log('CitizenClientReleasedBeforeExistingResponseChecksAndNext=PASS');
 console.log('CitizenExistingOwnerReceiptEventAndPaginationRouteTail=UNCHANGED');console.log('DispatchExistingOuterChecksRetained=PASS');
 console.log('DispatchAdditionalWriteGuardUsesExistingTransactionClientBeforeAdminLock=PASS');console.log('DispatchCallerClientNotReleasedByScopeHelper=PASS');
 console.log('DispatchExistingBeginTimeoutsAdminLockVersionChecksAndCleanup=UNCHANGED');console.log('DispatchOriginalRouteRegistrationsAndHandlers=UNCHANGED');
 console.log('ReadHandlersMovedIntoSharedTransaction=false');console.log('PhotoMountsListenerAndProxy=UNCHANGED_NOT_READY');console.log('NewDatabaseFunctionsOrLookupGrants=0');
 stage='BASELINE_NO_EMIT_COMPILE';const baseline=typeCheck(ts,snapshots,new Map());diagnostics(ts,baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));
 stage='EIGHTEEN_MODULE_NO_EMIT_COMPILE';const errors=typeCheck(ts,snapshots,overlays);diagnostics(ts,errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');
 console.log('InMemoryDraftModulesTypeChecked=18');console.log('CompilerOutputWritten=false');
 stage='FINAL_INPUT_RECHECK';
 for(const [filename,expected,max]of [[basePath,BASE_SHA,18*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],
  [coveragePath,COVERAGE_SHA,5*1024*1024],[coverageSummaryPath,hash(coverageSummaryBytes),1024*1024],[sqlPath,SOURCE_SHA,1024*1024]])
  need(hash(read(filename,max))===expected,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');
 console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FOLDER';plain(reviewRoot);
 const relative=path.win32.relative(ROOT,reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
 const name='beta-route-scope-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,
  operationalReviewFolder:BASE_FOLDER,operationalReviewSha256:BASE_SHA,coverageReviewFolder:COVERAGE_FOLDER,coverageReviewSha256:COVERAGE_SHA,
  sourceModules:[...modules.values()],routeScopeEdits:routeDrafts,
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:18,routeScopeRuntimeMocks:'NOT_RUN',
   previousAccountCommunicationOperationalMocks:'OPERATOR_REPORTED_NOT_REEXECUTED',actualRuntimeRoleLoginAndHttp:'NOT_RUN',
   applicationAuthorizationReplayMutationsAndConcurrency:'NOT_RUN',securityAuthorizationOrConcurrencyProof:false},
  additionalScopeWarnings:['Two selected route guard drafts only, not a whole-request scope or isolation proof',
   'Citizen middleware releases its client before next(); later read handlers retain original pool queries',
   'Dispatch read handlers retain pool queries; write client is separately guarded before current ADMIN row lock',
   'Photo imports/mounts, listener, proxy and startup readiness remain unmodified',
   'Raw diagnostic logging locations and unresolved static query sites remain under review',
   'Table/column/function privileges and lock-only needs still require explicit review',
   'No new grants, installed source or live runtime authorization/mutation test is implied'],
  createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');
 fs.writeFileSync(path.join(destination,'route-scope-integration.review.json'),encoded,{flag:'wx',mode:0o600});
 const report={kind:'BETA_ROUTE_SCOPE_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,
  file:'route-scope-integration.review.json',bytes:encoded.length,sha256:hash(encoded),operationalReviewSha256:BASE_SHA,
  coverageReviewSha256:COVERAGE_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:16,
  totalDraftModules:18,routeModuleCount:2,routeEditCount:7,noEmitTypeChecksPassed:true,
  applicationCodeExecuted:false,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};
 fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('RouteScopeIntegrationMetadataSHA256='+report.sha256);
 console.log('BETA_ROUTE_SCOPE_INTEGRATION_PREVIEW_PREPARED');console.log('ActualApplicationModulesSqlBcryptOrJwtExecuted=false');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('SourceOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');
 console.log('GrantsGeneratedOrApplied=false');console.log('RouteScopeRuntimeMocks=NOT_RUN');
 console.log('RuntimeAuthenticationAuthorizationReplayAndMutationTests=NOT_RUN');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){
 process.exitCode=1;console.error('BETA_ROUTE_SCOPE_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);
 console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
 if(routeUnderReview)console.error('RouteUnderReview='+routeUnderReview);if(shapeCheck)console.error('RouteShapeCheck='+shapeCheck);
 if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);console.error('ReviewFolderMayBeIncomplete='+folderCreated);
 console.error('No permissions or active source were changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');
 console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');
}
