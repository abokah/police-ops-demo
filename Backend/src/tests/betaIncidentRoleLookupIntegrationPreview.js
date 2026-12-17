// BETA INCIDENT PARTY-ROLE LOOKUP INTEGRATION PREVIEW — REVIEW ONLY.
// Save as Backend/src/tests/betaIncidentRoleLookupIntegrationPreview.js.
// Run node betaIncidentRoleLookupIntegrationPreview.js --prepare-review-only.
// This helper does NOT install source, open a listener, load .env/certificates,
// connect to a database/network, execute SQL, or run Git/Render actions.
// It verifies the pinned 39-module checkpoint, current 108 source files and
// existing embedded SQL; builds one additional route draft; proposes one fixed
// non-login-locker helper and two grant statements AS UNEXECUTED REVIEW DATA;
// executes only selected scope/selector/transaction-prefix/log-call mock code;
// runs baseline and 40-module no-emit compilation; writes two new review files
// outside the repository. No existing source, review, SQL or permissions change.
// The only proposed lookup-table UPDATE privilege belongs to the non-login
// locker (code column only), never runtime. Runtime gets EXECUTE on one helper.
// Existing actor, active-role rejection, access, version, status, history,
// relationship deletion and transaction cleanup outside six edits are retained.
// SQL syntax, actual role/RLS/session behavior, trigger paths, real login,
// HTTP authorization, complete transactions, concurrency and lifecycle are NOT
// tested. Selected mocks are not full business or cleanup execution. VM merely
// organizes this trusted generated code; it is not a security sandbox.
// Review files contain source/SQL literals. Do not paste or share those files.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const BASE_FOLDER='beta-extra-shift-lookup-2026-12-05T18-45-23-444Z-97366c30-1a75-45b5-8579-5a6f16c75f5b';
const BASE_SHA='ec8a31301afe2e70e73f659fcf485bf9f5a3eb3c9efe316aaa75762bd9211810';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const FILE='routes/incidentRoutes.ts';
const BETA_SQL='SELECT code FROM private_beta.lock_incident_party_role($1::text)';
const SCOPE_MESSAGE='Incident service requires reviewed deployment scope.';
const NEW_NAMES=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts','services/betaStartupConfig.ts','services/betaReadiness.ts'];
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED','INPUT_CHANGED_DURING_READ',
 'CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','INCIDENT_SOURCE_REVIEW_REQUIRED','SQL_HELPER_REVIEW_REQUIRED',
 'PATCH_PRESERVATION_FAILED','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','SENSITIVE_READ_REFUSED',
 'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','TYPESCRIPT_593_REQUIRED','COMMONJS_BACKEND_REVIEW_REQUIRED',
 'OUTPUT_PATH_REVIEW_REQUIRED','LOOKUP_MOCK_ASSERTION_FAILED','LOOKUP_TRANSPILE_FAILED']);
let stage='INPUT',shapeCheck=null,checkpointCheck=null,mockCase=null,sourceUnderReview=null,folderCreated=false;
function need(ok,issue){if(!ok){const e=new Error('PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function shape(tag,ok){shapeCheck=tag;need(ok,'INCIDENT_SOURCE_REVIEW_REQUIRED');shapeCheck=null;}
function checkpoint(tag,ok){checkpointCheck=tag;need(ok,'CHECKPOINT_MISMATCH');checkpointCheck=null;}
const hash=x=>createHash('sha256').update(x).digest('hex');
const key=x=>path.resolve(x).replace(/\\/g,'/').toLowerCase();
const utf8=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
const json=b=>JSON.parse(utf8(b).replace(/^\uFEFF/,''));
function relativeName(v){need(typeof v==='string'&&/^[A-Za-z0-9_./-]+$/.test(v)&&!v.split('/').some(x=>!x||x==='.'||x==='..')&&!path.isAbsolute(v),'INPUT_PATH_REVIEW_REQUIRED');return v;}
function sourcePath(v){return path.join(SRC,...relativeName(v).split('/'));}
function plain(f){for(let p=path.resolve(f);;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const q=path.dirname(p);if(p===q)break;p=q;}}
function read(f,max){plain(f);let fd;try{const named=fs.lstatSync(f);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');fd=fs.openSync(f,'r');const opened=fs.fstatSync(fd);need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');const b=Buffer.alloc(max+1);let used=0;while(used<b.length){const n=fs.readSync(fd,b,used,b.length-used,null);if(!n)break;used+=n;}const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');return Buffer.from(b.subarray(0,used));}finally{if(fd!==undefined)fs.closeSync(fd);}}
function discover(){const result=[];function walk(dir){plain(dir);for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');if(e.isDirectory()){if(!['tests','__tests__'].includes(e.name.toLowerCase()))walk(f);}else if(e.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(e.name);if(!test&&/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');if(!test&&/\.tsx?$/i.test(e.name)&&!/\.d\.ts$/i.test(e.name))result.push(relativeName(path.relative(SRC,f).replace(/\\/g,'/')));}}}walk(SRC);return result.sort();}
function nodes(ts,root,predicate){const out=[];function walk(n){if(predicate(n))out.push(n);ts.forEachChild(n,walk);}walk(root);return out;}
function parse(ts,file,text){const sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);shape('SOURCE_PARSE',!sf.parseDiagnostics.length);return sf;}
function edit(text,start,end,after,kind){return{start,end,before:text.slice(start,end),after,kind};}
function patch(text,edits){const sorted=[...edits].sort((a,b)=>a.start-b.start);let result='',cursor=0;for(const e of sorted){need(e.start>=cursor&&text.slice(e.start,e.end)===e.before,'PATCH_PRESERVATION_FAILED');result+=text.slice(cursor,e.start);e.candidateStart=result.length;result+=e.after;e.candidateEnd=result.length;cursor=e.end;}result+=text.slice(cursor);let restored=result;for(const e of [...sorted].reverse()){need(restored.slice(e.candidateStart,e.candidateEnd)===e.after,'PATCH_PRESERVATION_FAILED');restored=restored.slice(0,e.candidateStart)+e.before+restored.slice(e.candidateEnd);}need(restored===text,'PATCH_PRESERVATION_FAILED');return result;}
function queryCalls(ts,sf){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');}
function namedFunction(ts,sf,name){const found=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);shape('UNIQUE_FUNCTION_'+name,found.length===1);return found[0];}

function beginStatement(ts,sf,fn,sql){
 const found=nodes(ts,fn,n=>ts.isExpressionStatement(n)&&ts.isAwaitExpression(n.expression)&&
  ts.isCallExpression(n.expression.expression)&&ts.isPropertyAccessExpression(n.expression.expression.expression)&&
  n.expression.expression.expression.expression.getText(sf)==='client'&&
  n.expression.expression.expression.name.text==='query'&&n.expression.expression.arguments.length===1&&
  ts.isStringLiteral(n.expression.expression.arguments[0])&&n.expression.expression.arguments[0].text===sql);
 shape('UNIQUE_ORIGINAL_BEGIN_'+fn.name.text,found.length===1);return found[0];
}
function scopeImportContract(ts,scopeText,consumerText){
 try{
  const scope=ts.createSourceFile('scope-contract.ts',scopeText,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const consumer=ts.createSourceFile('consumer-contract.ts',consumerText,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  if(scope.parseDiagnostics.length||consumer.parseDiagnostics.length)return false;
  const imports=consumer.statements.filter(n=>ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text==='../services/deploymentScope');
  if(imports.length!==1)return false;
  const clause=imports[0].importClause;
  if(!clause||clause.isTypeOnly||clause.name||!clause.namedBindings||!ts.isNamedImports(clause.namedBindings)||clause.namedBindings.elements.length!==1)return false;
  const item=clause.namedBindings.elements[0];
  if(item.isTypeOnly||item.name.text!=='assertDeploymentScope'||(item.propertyName&&item.propertyName.text!=='assertDeploymentScope'))return false;
  const exported=scope.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='assertDeploymentScope'&&n.body&&n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword));
  return exported.length===1;
 }catch{return false;}
}
function scopeImportContractSelfTests(ts){
 const source="export async function assertDeploymentScope(c:any){return {mode:'LOCAL_TEST'};}";
 const good="import { assertDeploymentScope } from '../services/deploymentScope';";
 const cases=[
  ['EXPORTED_FUNCTION',source,good,true],
  ['UNEXPORTED_FUNCTION',source.replace('export ',''),good,false],
  ['MISSING_FUNCTION','export function somethingElse(){}',good,false],
  ['OLD_UNEXPORTED_CLASS_IMPORT',source,"import { assertDeploymentScope, ScopeRefusal } from '../services/deploymentScope';",false],
  ['WRONG_LOCAL_ALIAS',source,"import { assertDeploymentScope as differentName } from '../services/deploymentScope';",false],
  ['NAMESPACE_IMPORT',source,"import * as scope from '../services/deploymentScope';",false],
  ['TYPE_ONLY_CLAUSE',source,"import type { assertDeploymentScope } from '../services/deploymentScope';",false],
  ['TYPE_ONLY_MEMBER',source,"import { type assertDeploymentScope } from '../services/deploymentScope';",false],
  ['DUPLICATE_IMPORT',source,good+'\n'+good,false]
 ];
 for(const [name,scope,consumer,expected]of cases){mockCase='IMPORT_CONTRACT_'+name;need(scopeImportContract(ts,scope,consumer)===expected,'LOOKUP_MOCK_ASSERTION_FAILED');mockCase=null;}
 return cases.length;
}
function routeDraft(ts,text){
 const sf=parse(ts,FILE,text),calls=queryCalls(ts,sf),edits=[];
 shape('NO_PRIOR_INCIDENT_SCOPE_OR_HELPER',!text.includes('requireReviewedIncidentScope')&&!text.includes('reviewedIncidentPartyRoleSql')&&!text.includes('lock_incident_party_role'));
 const checkRole=namedFunction(ts,sf,'checkRole');
 const lookupCalls=queryCalls(ts,checkRole);
 shape('ONE_ROLE_VALIDATION_QUERY',lookupCalls.length===1&&lookupCalls[0].arguments.length===2);
 const lookup=lookupCalls[0],localArg=lookup.arguments[0];
 shape('EXACT_ORIGINAL_ROLE_SQL',ts.isStringLiteral(localArg)&&localArg.text.replace(/\s+/g,' ').trim()==='SELECT code FROM incident_party_roles WHERE code = $1 AND active = TRUE FOR SHARE');
 shape('ORIGINAL_ROLE_VALUES_ARRAY',lookup.arguments[1].getText(sf)==='[role]');
 edits.push(edit(text,localArg.getStart(sf),localArg.end,'await reviewedIncidentPartyRoleSql(client)','MODE_AWARE_ROLE_SQL_EXPRESSION'));
 const begins=[];
 for(const spec of [{fn:'transaction',name:'write',sql:'BEGIN'},{fn:'readIncident',name:'read',sql:'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'}]){
  const fn=namedFunction(ts,sf,spec.fn),begin=beginStatement(ts,sf,fn,spec.sql);
  shape('BEGIN_IS_DIRECT_BLOCK_STATEMENT_'+spec.fn,ts.isBlock(begin.parent));
  edits.push(edit(text,begin.end,begin.end,'\n    await requireReviewedIncidentScope(client);','SAME_CLIENT_SCOPE_AFTER_'+spec.fn));
  begins.push({...spec,statement:begin.getText(sf)});
 }
 const failure=namedFunction(ts,sf,'fail');
 const logCalls=nodes(ts,failure,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.expression.getText(sf)==='console'&&n.expression.name.text==='error');
 shape('ONE_DIRECT_HELPER_RAW_LOG',logCalls.length===1&&logCalls[0].arguments.length===2&&ts.isStringLiteral(logCalls[0].arguments[0])&&logCalls[0].arguments[0].text==='INCIDENT ROUTE ERROR'&&ts.isIdentifier(logCalls[0].arguments[1])&&logCalls[0].arguments[1].text==='error');
 edits.push(edit(text,logCalls[0].arguments[0].getStart(sf),logCalls[0].arguments[1].end,"'INCIDENT_ROUTE_UNAVAILABLE'",'FIXED_HELPER_LOG_ARGUMENT'));
 edits.push(edit(text,0,0,"import { assertDeploymentScope } from '../services/deploymentScope';\n",'SCOPE_IMPORT'));
 const additions=`
// Reviewed deployment-only helpers. They never acquire or release a client.
async function requireReviewedIncidentScope(client: PoolClient) {
  try {
    const scope = await assertDeploymentScope(client);
    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') {
      throw new Error('INVALID_INCIDENT_SCOPE_MODE');
    }
    return scope;
  } catch {
    throw new HttpError(503, ${JSON.stringify(SCOPE_MESSAGE)});
  }
}
async function reviewedIncidentPartyRoleSql(client: PoolClient): Promise<string> {
  const scope = await requireReviewedIncidentScope(client);
  return scope.mode === 'LOCAL_TEST' ? ${localArg.getText(sf)} : ${JSON.stringify(BETA_SQL)};
}
`;
 edits.push(edit(text,text.length,text.length,additions,'APPENDED_FIXED_SCOPE_AND_SQL_SELECTOR'));
 const draft=patch(text,edits),after=parse(ts,FILE,draft),afterCalls=queryCalls(ts,after);
 shape('EXACTLY_SIX_EDITS',edits.length===6);
 shape('ORIGINAL_QUERY_COUNT',afterCalls.length===calls.length);
 let selectedChanges=0;
 for(let i=0;i<calls.length;i++){
  const a=calls[i],b=afterCalls[i];shape('UNCHANGED_QUERY_ARITY_'+i,a.arguments.length===b.arguments.length);
  for(let j=0;j<a.arguments.length;j++){
   if(a===lookup&&j===0){shape('ONE_SQL_SELECTOR_ONLY',b.arguments[j].getText(after)==='await reviewedIncidentPartyRoleSql(client)');selectedChanges++;}
   else shape('ORIGINAL_QUERY_ARGUMENT_'+i+'_'+j,a.arguments[j].getText(sf)===b.arguments[j].getText(after));
  }
 }
 shape('ONE_CHANGED_SQL_EXPRESSION',selectedChanges===1);
 for(const spec of begins){
  const fn=namedFunction(ts,after,spec.fn),begin=beginStatement(ts,after,fn,spec.sql),list=begin.parent.statements;
  const next=list[list.indexOf(begin)+1];shape('SAME_CLIENT_SCOPE_PLACEMENT_'+spec.fn,next?.getText(after)==='await requireReviewedIncidentScope(client);');
 }
 const fixedLog=nodes(ts,namedFunction(ts,after,'fail'),n=>ts.isCallExpression(n)&&n.expression.getText(after)==='console.error');
 shape('FIXED_BOUNDED_LOG_ONLY',fixedLog.length===1&&fixedLog[0].arguments.length===1&&ts.isStringLiteral(fixedLog[0].arguments[0])&&fixedLog[0].arguments[0].text==='INCIDENT_ROUTE_UNAVAILABLE');
 const errors=after.statements.filter(n=>ts.isClassDeclaration(n)&&n.name?.text==='HttpError');shape('ONE_ORIGINAL_HTTP_ERROR_CLASS',errors.length===1);
 const prefixes=begins.map(s=>'async function fixture_'+s.name+'(client: any) { '+s.statement+' await requireReviewedIncidentScope(client); }').join('\n');
 return{file:'Backend/src/'+FILE,text:draft,sha256:hash(draft),originalSha256:hash(text),existingQueryCalls:calls.length,edits,localSql:localArg.text,
  mocksSource:errors[0].getText(after)+'\n'+namedFunction(ts,after,'requireReviewedIncidentScope').getText(after)+'\n'+namedFunction(ts,after,'reviewedIncidentPartyRoleSql').getText(after)+'\n'+prefixes+'\nglobalThis.selected = { scope:requireReviewedIncidentScope, roleSql:reviewedIncidentPartyRoleSql, read:fixture_read, write:fixture_write, log:()=>'+fixedLog[0].getText(after)+' };'};
}
function helperDraft(base){
 const id=base.proposedDeploymentId;
 checkpoint('DEPLOYMENT_BINDING_LABEL',typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id));
 const table=/CREATE TABLE public\.incident_party_roles \(([\s\S]*?)\n\);/g;
 const definitions=[...base.candidatePublicSchemaSql.matchAll(table)];
 checkpoint('PINNED_ROLE_TABLE_COLUMN_TYPES',definitions.length===1&&/\bcode text\b/.test(definitions[0][1])&&/\bactive boolean\b/.test(definitions[0][1]));
 const body=`
BEGIN
 IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'
    OR p_code IS NULL OR char_length(p_code) NOT BETWEEN 1 AND 100
    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(
      d.singleton IS TRUE AND d.deployment_id='${id}'::uuid
      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1
      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE
      AND d.photos_enabled IS FALSE
    ),false) FROM private_beta.deployment_context d),false) THEN
   RAISE EXCEPTION 'Reviewed incident party-role lookup scope unavailable.' USING ERRCODE='42501';
 END IF;
 RETURN QUERY SELECT cfg.code FROM public.incident_party_roles cfg
   WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg;
END
`;
 const sql=`CREATE FUNCTION private_beta.lock_incident_party_role(p_code text)
RETURNS TABLE(code text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT
SET search_path=pg_catalog,pg_temp
AS $incident_party_role_lookup$${body}$incident_party_role_lookup$;`;
 const ownerGrant='GRANT SELECT(code,active),UPDATE(code) ON TABLE public.incident_party_roles TO police_beta_lookup_locker;';
 const executeGrant='GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;';
 const revoke='REVOKE ALL ON FUNCTION private_beta.lock_incident_party_role(text) FROM PUBLIC;';
 const assertions=[
  !/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body),
  body.includes('WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg;'),
  body.includes("current_user<>'police_beta_lookup_locker'")&&body.includes("d.deployment_id='"+id+"'::uuid"),
  body.includes('d.synthetic_data_only IS TRUE AND d.enabled IS TRUE')&&body.includes('d.photos_enabled IS FALSE'),
  sql.includes('SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\nSET search_path=pg_catalog,pg_temp'),
  sql.includes('RETURNS TABLE(code text)')&&body.includes('RETURN QUERY SELECT cfg.code FROM public.incident_party_roles cfg'),
  ownerGrant.endsWith('TO police_beta_lookup_locker;')&&!ownerGrant.includes('police_beta_runtime'),
  executeGrant.startsWith('GRANT EXECUTE ON FUNCTION ')&&!executeGrant.includes('ON TABLE')&&revoke.endsWith('FROM PUBLIC;')
 ];
 need(assertions.every(Boolean),'SQL_HELPER_REVIEW_REQUIRED');
 const prior=base.roleSpecificSqlReviewData;
 checkpoint('PRIOR_ROLE_SQL_COLLECTIONS',prior&&['adminSetup','ownerSetup','lockerDefinition','ownerFinalize','prerequisites','conditionalPoliciesWhenTableRlsEnabled'].every(n=>Array.isArray(prior[n]))&&(!base.additionalLookupHelpers||base.additionalLookupHelpers.length===0));
 const roleSql={...prior,adminSetup:[...prior.adminSetup],ownerSetup:[...prior.ownerSetup,ownerGrant],lockerDefinition:[...prior.lockerDefinition,sql,revoke,executeGrant],ownerFinalize:[...prior.ownerFinalize],
  prerequisites:[...prior.prerequisites,'ONE NEW PROPOSED PARTY-ROLE HELPER: review and rollback-test before installation; no SQL or grants were executed by this producer','Runtime receives helper EXECUTE only; code-column UPDATE belongs only to the non-login locker, which must not be granted to runtime','Conditional policy statements below are data only; preserve existing table RLS enabled/forced flags and do not install them blindly'],
  conditionalPoliciesWhenTableRlsEnabled:[...prior.conditionalPoliciesWhenTableRlsEnabled,{table:'public.incident_party_roles',
   selectLocker:'CREATE POLICY beta_incident_role_locker_read ON public.incident_party_roles FOR SELECT TO police_beta_lookup_locker USING(true);',
   lockLocker:'CREATE POLICY beta_incident_role_locker_lock ON public.incident_party_roles FOR UPDATE TO police_beta_lookup_locker USING(true) WITH CHECK(true);',
   meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'}]};
 return{helper:{name:'private_beta.lock_incident_party_role(text)',owner:'police_beta_lookup_locker',security:'DEFINER',searchPath:['pg_catalog','pg_temp'],returns:['code'],
  sql,bodySha256:hash(body),dynamicSql:false,filters:'exact requested code; active IS TRUE; protected enabled synthetic deployment with photos disabled',lockClause:'FOR SHARE OF cfg',
  changesPublicSql:false,sqlExecuted:false,privilegesApplied:false},roleSql,ownerGrant,executeGrant,revoke,assertionCount:assertions.length};
}
async function selectedMocks(ts,change){
 let state;const transpiled=ts.transpileModule(change.mocksSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS},reportDiagnostics:true});
 need(!(transpiled.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'LOOKUP_TRANSPILE_FAILED');
 const scopeClient={connect(){state.extraClientOperations++;throw new Error('CLIENT_LIFECYCLE_NOT_ALLOWED');},release(){state.extraClientOperations++;throw new Error('CLIENT_LIFECYCLE_NOT_ALLOWED');},
  async query(sql,...args){state.events.push({kind:'query',sql,args,client:this});if(state.beginFails)throw new Error('MOCK_BEGIN_FAILED');return{rows:[],rowCount:0};}};
 const context=vm.createContext({console:{error(...args){state.logs.push(args);}},assertDeploymentScope:async c=>{state.events.push({kind:'scope',client:c});if(state.scopeFails)throw new Error('RAW_MOCK_FAILURE_MUST_NOT_LEAK');return state.result;}},{codeGeneration:{strings:false,wasm:false}});
 new vm.Script(transpiled.outputText,{filename:'selected-incident-declarations.mock.js'}).runInContext(context,{timeout:1000});const selected=context.selected;let passed=0;
 const check=v=>need(v,'LOOKUP_MOCK_ASSERTION_FAILED');
 async function run(name,work){mockCase=name;state={events:[],logs:[],extraClientOperations:0,result:{mode:'LOCAL_TEST'},scopeFails:false,beginFails:false};await work();check(state.extraClientOperations===0);passed++;console.log('PASS '+name);mockCase=null;}
 async function refused(work,status){let caught=false;try{await work();}catch(e){caught=true;if(status!==undefined)check(e?.status===status&&e.message===SCOPE_MESSAGE);}check(caught);}
 for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])await run('SCOPE_'+mode+'_SAME_CLIENT',async()=>{state.result={mode};check((await selected.scope(scopeClient)).mode===mode);check(state.events.length===1&&state.events[0].kind==='scope'&&state.events[0].client===scopeClient);});
 await run('SCOPE_FAILURE_FIXED_503_WITHOUT_RAW_ERROR',async()=>{state.scopeFails=true;await refused(()=>selected.scope(scopeClient),503);check(state.logs.length===0);});
 for(const mode of [undefined,'UNKNOWN',''])await run('INVALID_SCOPE_MODE_'+String(mode),async()=>{state.result={mode};await refused(()=>selected.scope(scopeClient),503);});
 await run('NULL_SCOPE_RESULT_REFUSED',async()=>{state.result=null;await refused(()=>selected.scope(scopeClient),503);});
 await run('LOCAL_ROLE_SQL_EXACT_ORIGINAL_NO_QUERY_EXECUTION',async()=>{check(await selected.roleSql(scopeClient)===change.localSql);check(state.events.length===1&&state.events[0].kind==='scope');});
 await run('BETA_ROLE_SQL_FIXED_HELPER_ONLY',async()=>{state.result={mode:'PRIVATE_SYNTHETIC_BETA'};check(await selected.roleSql(scopeClient)===BETA_SQL);check(state.events.length===1&&state.events[0].kind==='scope');});
 await run('ROLE_SCOPE_FAILURE_RETURNS_NO_SQL',async()=>{state.scopeFails=true;await refused(()=>selected.roleSql(scopeClient),503);check(state.events.length===1);});
 for(const [name,sql]of[['read','BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'],['write','BEGIN']]){
  for(const mode of ['LOCAL_TEST','PRIVATE_SYNTHETIC_BETA'])await run(name.toUpperCase()+'_PREFIX_'+mode+'_ORDER',async()=>{state.result={mode};await selected[name](scopeClient);check(state.events.length===2&&state.events[0].kind==='query'&&state.events[0].sql===sql&&state.events[0].args.length===0&&state.events[1].kind==='scope'&&state.events.every(e=>e.client===scopeClient));});
  await run(name.toUpperCase()+'_BEGIN_FAILURE_NO_SCOPE',async()=>{state.beginFails=true;await refused(()=>selected[name](scopeClient));check(state.events.length===1&&state.events[0].kind==='query');});
  await run(name.toUpperCase()+'_SCOPE_FAILURE_STOPS_PREFIX',async()=>{state.scopeFails=true;await refused(()=>selected[name](scopeClient),503);check(state.events.length===2&&state.events[1].kind==='scope');});
 }
 await run('CALLER_CLIENT_NOT_ACQUIRED_OR_RELEASED_BY_NEW_HELPERS',async()=>{await selected.roleSql(scopeClient);check(state.extraClientOperations===0);});
 await run('HELPER_LOG_CALL_ONE_FIXED_LITERAL_NOT_RAW_ERROR',async()=>{selected.log();check(state.logs.length===1&&state.logs[0].length===1&&state.logs[0][0]==='INCIDENT_ROUTE_UNAVAILABLE'&&state.events.length===0);});
 return{passed,meaning:'SELECTED_SCOPE_SQL_SELECTOR_TWO_STATEMENT_PREFIXES_AND_FIXED_LOG_CALL_NOT_FULL_BUSINESS_OR_SQL_RUNTIME'};
}
function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));const allowed=new Map(NEW_NAMES.map(n=>{const f=sourcePath(n).replace(/\\/g,'/');return[key(f),f];}));
 for(const id of overlays.keys())if(!names.has(id)){need(allowed.has(id),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,allowed.get(id));}const canonical=f=>names.get(key(f))||f;
 const checkedRead=f=>{const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');if(overlays.has(key(f)))return overlays.get(key(f));if(snapshots.has(key(f)))return snapshots.get(key(f)).text;return ts.sys.readFile(f);};
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');const cfg=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);need(!cfg.errors.length&&cfg.fileNames.length>0&&(!cfg.projectReferences||!cfg.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');need(cfg.options.module===ts.ModuleKind.CommonJS,'COMMONJS_BACKEND_REVIEW_REQUIRED');
 const options={...cfg.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host),realpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
 host.readFile=f=>checkedRead(canonical(f));host.fileExists=f=>overlays.has(key(f))||snapshots.has(key(f))||baseExists(f);host.realpath=f=>names.has(key(f))?canonical(f):(realpath?realpath(f):f);host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
 host.getSourceFile=(f,target,onError,fresh)=>{const id=key(f);if(overlays.has(id)||snapshots.has(id)){if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(f),checkedRead(canonical(f)),target,true);cache.set(id,source);return source;}const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');return baseSource(f,target,onError,fresh);};
 const roots=cfg.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));console.log('CompilerCasePreservingRegisteredSources='+names.size);console.log('CompilerCasingChecks=ENABLED');return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).filter(d=>d.category===ts.DiagnosticCategory.Error);
}
function diagnostics(list,label){console.log(label+'ErrorCount='+list.length);for(const d of list.slice(0,30)){let where='configuration';if(d.file){const p=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0),rel=path.relative(BACKEND,d.file.fileName);where=(rel.startsWith('..')?'dependency/'+path.basename(d.file.fileName):rel).replace(/[^A-Za-z0-9_./\\-]/g,'_')+':'+(p.line+1)+':'+(p.character+1);}console.log(label+'Diagnostic=TS'+d.code+' '+where);}if(list.length>30)console.log(label+'DiagnosticsShown=30 of '+list.length);}

async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA INCIDENT ROLE LOOKUP: fixed active-code locker, same-client gates and one helper log; review only.');console.log('PreviewHelperRevision=2_VERIFIED_SCOPE_IMPORT_CONTRACT');
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 const basePath=path.join(root,BASE_FOLDER,'extra-shift-lookup-integration.review.json'),summaryPath=path.join(root,BASE_FOLDER,'review-summary.json'),sourceFile=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
 stage='PINNED_THIRTY_NINE_MODULE_AND_EMBEDDED_SQL_REVIEW';
 const baseBytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),sourceBytes=read(sourceFile,1024*1024);
 checkpoint('REVIEW_AND_EXPORT_HASHES',hash(baseBytes)===BASE_SHA&&hash(sourceBytes)===SOURCE_SHA);const base=json(baseBytes),summary=json(summaryBytes);
 checkpoint('CURRENT_SOURCE_PRODUCER',base.kind==='BETA_EXTRA_SHIFT_LOOKUP_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA&&base.sourceModules?.length===39&&base.sourceFileManifest?.length===108&&summary.kind==='BETA_EXTRA_SHIFT_LOOKUP_INTEGRATION_REVIEW_COMPLETE'&&summary.file==='extra-shift-lookup-integration.review.json'&&summary.sha256===BASE_SHA&&summary.bytes===baseBytes.length&&summary.sourceFilesVerified===108&&summary.totalDraftModules===39&&summary.noEmitTypeChecksPassed===true&&summary.selectedMockCases===19);
 checkpoint('EMBEDDED_CHANGED_PUBLIC_SQL_CONTRACT',base.inheritedSqlAndGrantReview?.status==='CHANGED_PUBLIC_SQL_EMBEDDED_NOT_APPLIED'&&base.inheritedSqlAndGrantReview.additionalPublicFunctionChanges===1&&base.inheritedSqlAndGrantReview.newPrivateFunctions===0&&base.inheritedSqlAndGrantReview.newGrants===0&&typeof base.candidatePublicSchemaSql==='string'&&hash(base.candidatePublicSchemaSql)===base.candidatePublicSchemaSqlSha256&&summary.candidatePublicSchemaSqlSha256===base.candidatePublicSchemaSqlSha256&&typeof base.draftPrivateDeploymentGateSql==='string'&&base.priorRosterHelper?.name==='private_beta.lock_roster_creation_region(uuid)'&&base.accidentHelpers?.length===3);
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=new Map(),seen=new Set();let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const rel=relativeName(item.file),filename=sourcePath(rel);sourceUnderReview=rel;need(currentSet.has(rel)&&!seen.has(key(filename)),'CHECKPOINT_MISMATCH');const data=read(filename,2*1024*1024);total+=data.length;need(total<=20*1024*1024&&data.length===item.bytes&&hash(data)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(data);need(Buffer.from(text,'utf8').equals(data),'SOURCE_CHECKPOINT_CHANGED');snapshots.set(key(filename),{filename,text,bytes:data.length,sha256:item.sha256});seen.add(key(filename));}
 need(seen.size===108&&NEW_NAMES.every(n=>!fs.existsSync(sourcePath(n))),'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);checkpoint('BACKEND_PACKAGE',hash(packageBytes)===base.backendPackageSha256);
 const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');const contractTests=scopeImportContractSelfTests(ts);console.log('ScopeImportContractSelfTests='+contractTests+' PASS');const modules=new Map();
 for(const m of base.sourceModules){checkpoint('DRAFT_MODULE_HASH',typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file));const rel=relativeName(m.file.slice('Backend/src/'.length));checkpoint('DRAFT_MODULE_PATH',currentSet.has(rel)||NEW_NAMES.includes(rel));modules.set(m.file,{...m});}
 checkpoint('INCIDENT_ROUTE_NOT_PREVIOUSLY_OVERLAID',!modules.has('Backend/src/'+FILE));
 stage='SIX_INCIDENT_SOURCE_EDITS';sourceUnderReview=FILE;const change=routeDraft(ts,snapshots.get(key(sourcePath(FILE))).text);checkpoint('REAL_SCOPE_EXPORT_AND_ONLY_EXISTING_IMPORT',scopeImportContract(ts,modules.get('Backend/src/services/deploymentScope.ts')?.text,change.text));console.log('PinnedActualScopeExportAndGeneratedImportContract=PASS');modules.set(change.file,{file:change.file,text:change.text,sha256:change.sha256,originalSha256:change.originalSha256});need(modules.size===40&&change.edits.length===6&&base.sourceModules.every(m=>modules.get(m.file).text===m.text&&modules.get(m.file).sha256===m.sha256),'PATCH_PRESERVATION_FAILED');sourceUnderReview=null;
 stage='FIXED_PRIVATE_ROLE_HELPER_AND_PROPOSED_COLUMN_GRANTS';const sql=helperDraft(base);
 console.log('PinnedThirtyNineModuleAndEmbeddedSqlReview=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('PriorDraftModulesReusedUnchanged=39');console.log('IncidentRoleDraft='+change.file+' Edits='+change.edits.length+' ExistingQueryCalls='+change.existingQueryCalls);
 console.log('AllBytesOutsideSixIncidentEditsPreserved=PASS');console.log('ExistingSqlAndParametersExceptOneModeAwareRoleSqlExpression=BYTE_IDENTICAL');console.log('OriginalLocalActiveRoleLockSqlLiteral=BYTE_IDENTICAL');console.log('ReadWriteSameClientScopeAfterOriginalBeginBeforeExistingWork=PASS');console.log('ExistingActorAccessActiveRoleVersionStatusHistoryLinkDeletionAndCleanupOutsideEdits=UNCHANGED');console.log('AdditionalHelperRawErrorLogReplacedByOneFixedLiteral=PASS');console.log('PublicSqlRelativeToExtraShiftReview=BYTE_IDENTICAL');console.log('ExistingPrivateGateRosterAndAccidentHelpers=REUSED_UNCHANGED');console.log('NewPrivateFunctionsDrafted=1');console.log('NewGrantStatementsDrafted=2');console.log('NewRuntimePrivilegesDrafted=EXECUTE_ONE_FIXED_FUNCTION_ONLY');console.log('LookupColumnSelectAndUpdateDraftRecipient=NONLOGIN_LOCKER_ONLY');console.log('RuntimeLookupTableUpdateGrantsGenerated=0');console.log('ConditionalRlsPolicyStatements=REVIEW_DATA_ONLY_NO_FLAG_CHANGES');console.log('PrivateHelperAndGrantShapeAssertions='+sql.assertionCount+' PASS');
 stage='SELECTED_SCOPE_SELECTOR_PREFIX_AND_LOG_MOCKS';const results=await selectedMocks(ts,change);console.log('IncidentRoleSelectedMockCasesPassed='+results.passed);console.log('MockMeaning='+results.meaning);
 stage='BASELINE_NO_EMIT_COMPILE';let errors=typeCheck(ts,snapshots,new Map());diagnostics(errors,'Baseline');need(!errors.length,'BASELINE_TYPESCRIPT_ERRORS');const overlays=new Map([...modules.values()].map(m=>[key(path.join(ROOT,...m.file.split('/'))),m.text]));stage='FORTY_MODULE_NO_EMIT_COMPILE';errors=typeCheck(ts,snapshots,overlays);diagnostics(errors,'DraftOverlay');need(!errors.length,'DRAFT_TYPESCRIPT_ERRORS');console.log('InMemoryDraftModulesTypeChecked=40');console.log('CompilerOutputWritten=false');
 stage='FINAL_INPUT_RECHECK';for(const [f,digest,max]of[[basePath,BASE_SHA,20*1024*1024],[summaryPath,hash(summaryBytes),1024*1024],[sourceFile,SOURCE_SHA,1024*1024],[packagePath,hash(packageBytes),1024*1024],[configPath,hash(configBytes),1024*1024]])need(hash(read(f,max))===digest,'INPUT_CHANGED_DURING_READ');for(const s of snapshots.values()){const data=read(s.filename,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 stage='NEW_LOCAL_REVIEW_FILES';plain(root);const relative=path.win32.relative(ROOT,root);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');const name='beta-incident-role-lookup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),destination=path.join(root,name);fs.mkdirSync(destination);folderCreated=true;
 const bundle={...base,kind:'BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,extraShiftReviewFolder:BASE_FOLDER,extraShiftReviewSha256:BASE_SHA,sourceModules:[...modules.values()],incidentRoleLookupEdits:{...change,text:undefined,mocksSource:undefined},incidentRoleSelectedMockResults:results,
  inheritedSqlAndGrantReview:{status:'CHANGED_PRIVATE_HELPER_AND_ROLE_SQL_EMBEDDED_NOT_APPLIED',priorExtraShiftReviewFolder:BASE_FOLDER,priorExtraShiftReviewSha256:BASE_SHA,additionalPublicFunctionChanges:1,newPrivateFunctions:1,newGrants:2},
  candidatePublicSchemaSql:base.candidatePublicSchemaSql,candidatePublicSchemaSqlSha256:base.candidatePublicSchemaSqlSha256,additionalLookupHelpers:[sql.helper],roleSpecificSqlReviewData:sql.roleSql,
  incidentRoleProposedGrantStatements:[sql.ownerGrant,sql.executeGrant],
  testing:{baselineTypeCheck:'PASS',overlayTypeCheck:'PASS',sourceModules:40,scopeImportContractSelfTests:contractTests,scopeImportContract:'MATCHED_PINNED_SCOPE_EXPORT_IMPLEMENTATION_NOT_EXECUTED',selectedScopeSelectorPrefixesAndLiteralLogMocks:'PASS',selectedMockCases:results.passed,privateHelperAndGrantShapeAssertions:sql.assertionCount,previousMocksAndHttp:'REFERENCED_NOT_REEXECUTED',publicAndPrivateSqlSyntaxPrivilegesAndRuntime:'NOT_EXECUTED',realModeActorDatabaseAndGrantBehavior:'NOT_TESTED',securityProof:false},
  additionalScopeWarnings:[...(base.additionalScopeWarnings||[]),'CURRENT CHECKPOINT SUPERSEDES earlier pending incident-role/helper-log notes for draft generation only; no installation or runtime validation has occurred','This review embeds unchanged extra-shift public SQL plus one new additionalLookupHelpers entry and merged unexecuted role-specific SQL; downstream readers must consume this current contract','Unknown and inactive party roles remain refused; local query is exact original; beta fixed helper selects only exact active code and holds FOR SHARE on that code','Runtime gets EXECUTE only. Proposed code-column UPDATE is for the non-login locker, not runtime; no role membership or private-control write is granted','Conditional table policies remain data only; do not enable/disable RLS or install policies blindly','Mocks cover selected scope, SQL selector, two-statement prefixes and one fixed log expression, not complete read/write wrappers, cleanup, authentication, business or SQL paths','A separate approved rollback-only actual-schema helper/privilege rehearsal is required before installation','Minimum full-application column/function/trigger privileges, real runtime login and complete feature/lifecycle/concurrency/photo tests remain pending'],createdAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');fs.writeFileSync(path.join(destination,'incident-role-lookup-integration.review.json'),encoded,{flag:'wx',mode:0o600});const report={kind:'BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,file:'incident-role-lookup-integration.review.json',bytes:encoded.length,sha256:hash(encoded),extraShiftReviewSha256:BASE_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFilesVerified:108,reusedModuleCount:39,totalDraftModules:40,sourceEditCount:6,additionalPublicSqlChanges:0,newPrivateFunctions:1,newGrantStatementsDrafted:2,runtimeLookupUpdateGranted:false,selectedMockCases:results.passed,noEmitTypeChecksPassed:true,candidatePublicSchemaSqlSha256:base.candidatePublicSchemaSqlSha256,sqlExecuted:false,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,aclPrivacyAudited:false};fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ReviewFolderName='+name);console.log('IncidentRoleLookupIntegrationMetadataSHA256='+report.sha256);console.log('BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_PREVIEW_PREPARED');console.log('NewSelectedScopeSqlSelectorPrefixesAndFixedLogCallExecutedWithMocks=true');console.log('RealModeAttestationActorsClientQueriesAndScopeFailure=MOCKED');console.log('ActualReadWriteAuthCleanupPartyEditsAndSqlHelpersExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrOldReviewFilesModified=false');console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantStatementsDrafted=2_NOT_EXECUTED');console.log('GrantsOrRlsPoliciesApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('SqlSyntaxPermissionsRuntimeLoginBusinessAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
main().catch(e=>{process.exitCode=1;console.error('BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(shapeCheck)console.error('SourceShapeCheck='+shapeCheck);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(mockCase)console.error('MockCase='+mockCase);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');});
