/**
 * BETA APPLICATION WRITE COLUMN REVIEW -- REVIEW ONLY, NOT A GRANT PLAN.
 * Run: node src/tests/betaApplicationWriteColumnReview.js --review-local-only
 * Windows + installed TypeScript 5.9.3 + exact 44-module and permission-evidence
 * checkpoints required. The underlying 108 source files must remain unchanged.
 *
 * Reads source and reviewed SQL as DATA. Reuses the pinned read-only readers,
 * dependency graph, TypeScript symbols and bounded static string evaluator.
 * Query/literal/template/function observations gain a separate lexical INSERT,
 * UPDATE/UPSERT, DELETE, TRUNCATE/MERGE target-column pass. Existing unresolved
 * warnings remain present. A column candidate is NOT SQL execution, a grammar,
 * proof of a selected branch, complete privilege analysis or access approval.
 *
 * The parser never substitutes all schema columns for unresolved fields.
 * Queries, hints, invoker-function bodies, and separate definer-owner bodies are
 * kept in separate evidence categories. A literal column array is neither an
 * immutable whitelist nor proof that a query uses it. No trigger or history
 * permission is approved automatically. No UPDATE grant is inferred from a row
 * lock. SELECT/WHERE/RETURNING, defaults, sequences, cascades, RLS/search paths,
 * actual login and business authorization remain separate review requirements.
 *
 * No application, pg, dotenv, VM, prior helper program, HTTP, SQL or listeners
 * execute. No credentials/env/certificates are read. No new SQL/grants, provider,
 * source, probe or existing reviews are changed. Two new metadata-only files go
 * under LOCALAPPDATA outside the repo; inherited ACL privacy is not audited.
 * Output contains identifiers, locations and hashes, NOT raw source/SQL, bound
 * values, records or secrets. Do not publish/paste the complete metadata JSON.
 * STOP requires review, never hash repair, broader access or automatic retry.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1',BACKEND=path.join(ROOT,'Backend'),SRC=path.join(BACKEND,'src');
const FOLDER='beta-incident-role-lookup-2026-12-05T19-05-49-108Z-b49e1fc6-a063-4ead-9364-c08cf8161d05';
const META_SHA='9d2d369b66db7fd5060c671812cf288e797585dca05800a78f5ba6bc342bfb9e';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const VIRTUAL=['services/deploymentScope.ts','services/betaPhotoPolicy.ts','services/betaCitizenThrottleInput.ts','services/betaStartupConfig.ts','services/betaReadiness.ts'];
const OWNER_GRANT='GRANT SELECT(code,active),UPDATE(code) ON TABLE public.incident_party_roles TO police_beta_lookup_locker;';
const EXECUTE_GRANT='GRANT EXECUTE ON FUNCTION private_beta.lock_incident_party_role(text) TO police_beta_runtime;';
const PUBLIC_REVOKE='REVOKE ALL ON FUNCTION private_beta.lock_incident_party_role(text) FROM PUBLIC;';
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED','INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','CA_FILE_INVALID','CA_VALIDITY_CHECK_FAILED','PASSWORD_PIPE_REQUIRED','PASSWORD_INPUT_INVALID','TLS_BYPASS_DETECTED','UNREVIEWED_PG_STARTUP_OPTIONS','TLS_CONNECTION_NOT_VERIFIED','TLS_HOSTNAME_NOT_VERIFIED','READ_ONLY_TRANSACTION_NOT_CONFIRMED','TARGET_STATE_CHANGED','EXTENSION_STATE_CHANGED','SESSION_FAILED','ROLLBACK_NOT_CONFIRMED','CONNECTION_CLOSE_NOT_CONFIRMED']);
let stage='INPUT',checkpointCheck=null,sourceUnderReview=null,folderCreated=false,shapeCheck=null;
function need(ok,issue){if(!ok){const e=new Error('PREFLIGHT_REFUSED');e.safeIssue=issue;throw e;}}
function checkpoint(tag,ok){checkpointCheck=tag;need(ok,'CHECKPOINT_MISMATCH');checkpointCheck=null;}
const hash=b=>createHash('sha256').update(b).digest('hex');
const key=x=>path.resolve(x).replace(/\\/g,'/').toLowerCase();
const utf8=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
const json=b=>JSON.parse(utf8(b).replace(/^\uFEFF/,''));
function relativeName(v){need(typeof v==='string'&&/^[A-Za-z0-9_./-]+$/.test(v)&&!v.split('/').some(x=>!x||x==='.'||x==='..')&&!path.isAbsolute(v),'INPUT_PATH_REVIEW_REQUIRED');return v;}
function sourcePath(v){return path.join(SRC,...relativeName(v).split('/'));}
function plain(f){for(let p=path.resolve(f);;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const q=path.dirname(p);if(p===q)break;p=q;}}
function read(f,max){plain(f);let fd;try{const named=fs.lstatSync(f);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');fd=fs.openSync(f,'r');const opened=fs.fstatSync(fd);need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');const buffer=Buffer.alloc(max+1);let used=0;while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');return Buffer.from(buffer.subarray(0,used));}finally{if(fd!==undefined)fs.closeSync(fd);}}
function discover(){const result=[];function walk(dir){plain(dir);for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');if(e.isDirectory()){if(!['tests','__tests__'].includes(e.name.toLowerCase()))walk(f);}else if(e.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(e.name);if(!test&&/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');if(!test&&/\.tsx?$/i.test(e.name)&&!/\.d\.ts$/i.test(e.name))result.push(relativeName(path.relative(SRC,f).replace(/\\/g,'/')));}}}walk(SRC);return result.sort();}
function reviewInputs(){
 stage='PINNED_FORTY_MODULE_INPUTS';const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');const root=path.join(appData,'PoliceAppBetaSchemaReviews');
 const metadataPath=path.join(root,FOLDER,'incident-role-lookup-integration.review.json'),summaryPath=path.join(root,FOLDER,'review-summary.json'),schemaPath=path.join(root,SOURCE_FOLDER,'local-public-schema-review.sql');
 const bytes=read(metadataPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),schemaBytes=read(schemaPath,1024*1024);
 checkpoint('CURRENT_REVIEW_AND_SOURCE_SQL_HASHES',hash(bytes)===META_SHA&&hash(schemaBytes)===SOURCE_SHA);const b=json(bytes),s=json(summaryBytes);
 checkpoint('FORTY_MODULE_PRODUCER_AND_COMPLETION',b.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&b.sourceSnapshotSha256===SOURCE_SHA&&b.sourceModules?.length===40&&b.sourceFileManifest?.length===108&&s.kind==='BETA_INCIDENT_ROLE_LOOKUP_INTEGRATION_REVIEW_COMPLETE'&&s.schemaVersion===1&&s.installReady===false&&s.file==='incident-role-lookup-integration.review.json'&&s.bytes===bytes.length&&s.sha256===META_SHA&&s.sourceFilesVerified===108&&s.totalDraftModules===40&&s.noEmitTypeChecksPassed===true&&s.selectedMockCases===20&&s.newPrivateFunctions===1&&s.newGrantStatementsDrafted===2);
 checkpoint('CURRENT_SQL_STORAGE_CONTRACT',b.inheritedSqlAndGrantReview?.status==='CHANGED_PRIVATE_HELPER_AND_ROLE_SQL_EMBEDDED_NOT_APPLIED'&&b.inheritedSqlAndGrantReview.additionalPublicFunctionChanges===1&&b.inheritedSqlAndGrantReview.newPrivateFunctions===1&&b.inheritedSqlAndGrantReview.newGrants===2&&typeof b.candidatePublicSchemaSql==='string'&&hash(b.candidatePublicSchemaSql)===b.candidatePublicSchemaSqlSha256&&s.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&typeof b.draftPrivateDeploymentGateSql==='string'&&b.priorRosterHelper?.name==='private_beta.lock_roster_creation_region(uuid)'&&b.accidentHelpers?.length===3&&b.additionalLookupHelpers?.length===1);
 checkpoint('REAL_SCOPE_IMPORT_REGRESSION_RESULTS',b.testing?.scopeImportContractSelfTests===9&&b.testing.scopeImportContract==='MATCHED_PINNED_SCOPE_EXPORT_IMPLEMENTATION_NOT_EXECUTED'&&b.testing.overlayTypeCheck==='PASS');
 const h=b.additionalLookupHelpers[0];
 const body=typeof h.sql==='string'?h.sql.match(/^CREATE FUNCTION private_beta\.lock_incident_party_role\(p_code text\)\s+RETURNS TABLE\(code text\)\s+LANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\s+SET search_path=pg_catalog,pg_temp\s+AS \$incident_party_role_lookup\$([\s\S]*)\$incident_party_role_lookup\$;$/):null;
 checkpoint('NEW_HELPER_BODY_AND_BOUNDARY',h.name==='private_beta.lock_incident_party_role(text)'&&h.owner==='police_beta_lookup_locker'&&h.security==='DEFINER'&&h.dynamicSql===false&&JSON.stringify(h.searchPath)===JSON.stringify(['pg_catalog','pg_temp'])&&JSON.stringify(h.returns)===JSON.stringify(['code'])&&body&&hash(body[1])===h.bodySha256&&body[1].includes('WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg;')&&!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(body[1]));
 const roles=b.roleSpecificSqlReviewData;
 checkpoint('PROPOSED_GRANTS_REMAIN_DATA_ONLY',JSON.stringify(b.incidentRoleProposedGrantStatements)===JSON.stringify([OWNER_GRANT,EXECUTE_GRANT])&&roles?.ownerSetup?.filter(x=>x===OWNER_GRANT).length===1&&roles.lockerDefinition?.filter(x=>x===h.sql).length===1&&roles.lockerDefinition.filter(x=>x===EXECUTE_GRANT).length===1&&roles.lockerDefinition.filter(x=>x===PUBLIC_REVOKE).length===1&&s.runtimeLookupUpdateGranted===false);
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),seen=new Set(),inputs=[];let total=0;need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of b.sourceFileManifest){const rel=relativeName(item.file),filename=sourcePath(rel);sourceUnderReview=rel;need(currentSet.has(rel)&&!seen.has(key(filename)),'CHECKPOINT_MISMATCH');const data=read(filename,2*1024*1024);total+=data.length;need(total<=20*1024*1024&&data.length===item.bytes&&hash(data)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');inputs.push({filename,sha256:item.sha256,max:2*1024*1024,bytes:data.length});seen.add(key(filename));}
 sourceUnderReview=null;need(seen.size===108&&VIRTUAL.every(n=>!fs.existsSync(sourcePath(n))),'SOURCE_CHECKPOINT_CHANGED');const moduleNames=new Set();
 for(const m of b.sourceModules){checkpoint('DRAFT_MODULE_HASH',typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!moduleNames.has(m.file));const rel=relativeName(m.file.slice('Backend/src/'.length));checkpoint('DRAFT_MODULE_PATH',currentSet.has(rel)||VIRTUAL.includes(rel));moduleNames.add(m.file);}
 checkpoint('ALL_FIVE_VIRTUAL_MODULES',VIRTUAL.every(n=>moduleNames.has('Backend/src/'+n)));
 const packagePath=path.join(BACKEND,'package.json'),packageBytes=read(packagePath,1024*1024),configPath=path.join(BACKEND,'tsconfig.json'),configBytes=read(configPath,1024*1024);checkpoint('BACKEND_PACKAGE',hash(packageBytes)===b.backendPackageSha256);
 inputs.push({filename:metadataPath,sha256:META_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length},{filename:schemaPath,sha256:SOURCE_SHA,max:1024*1024,bytes:schemaBytes.length},{filename:packagePath,sha256:hash(packageBytes),max:1024*1024,bytes:packageBytes.length},{filename:configPath,sha256:hash(configBytes),max:1024*1024,bytes:configBytes.length});
 console.log('PinnedFortyModuleReviewAndCompletionSummary=PASS');console.log('All108CurrentSourceHashesMatched=PASS');console.log('All40DraftModuleHashesMatched=PASS');console.log('ChangedPublicSqlAndSixPrivateDefinitions=REVIEW_DATA_NOT_EXECUTED');console.log('NewHelperBodyAndProposedGrantBoundary=PASS');console.log('NoRuntimeLookupUpdateGrantInNewProposal=PASS');
 return{inputs,current,bundle:b,originalSql:utf8(schemaBytes),reviewRoot:root};
}
function recheck(prepared){for(const i of prepared.inputs){const bytes=read(i.filename,i.max);need(bytes.length===i.bytes&&hash(bytes)===i.sha256,'INPUT_CHANGED_DURING_READ');}need(JSON.stringify(discover())===JSON.stringify(prepared.current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPinnedReviewInputsRecheckedUnchanged=PASS');}

function lex(sql){const out=[];let i=0;const push=(kind,start,end,value,extra={})=>out.push({kind,start,end,value,...extra});
 while(i<sql.length){const c=sql[i],n=sql[i+1];
  if(/\s/.test(c)){i++;continue;}
  if(c==='-'&&n==='-'){const end=sql.indexOf('\n',i+2);i=end<0?sql.length:end+1;continue;}
  if(c==='/'&&n==='*'){let depth=1;i+=2;while(i<sql.length&&depth){if(sql.slice(i,i+2)==='/*'){depth++;i+=2;}else if(sql.slice(i,i+2)==='*/'){depth--;i+=2;}else i++;}need(!depth,'SQL_LEXICAL_REVIEW_REQUIRED');continue;}
  if(c==="'"||c==='"'){const start=i,quote=c,escaped=c==="'"&&/[Ee]/.test(sql[i-1]||'')&&!/[A-Za-z0-9_$]/.test(sql[i-2]||'');let closed=false;i++;
   while(i<sql.length){if(escaped&&sql[i]==='\\'){i+=2;continue;}if(sql[i]===quote&&sql[i+1]===quote){i+=2;continue;}if(sql[i]===quote){i++;closed=true;break;}i++;}
   need(closed,'SQL_LEXICAL_REVIEW_REQUIRED');push(quote==='"'?'identifier':'literal',start,i,quote==='"'?sql.slice(start+1,i-1).replace(/""/g,'"'):'');continue;}
  if(c==='$'){const m=/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));if(m){const start=i,innerStart=i+m[0].length,innerEnd=sql.indexOf(m[0],innerStart);need(innerEnd>=0,'SQL_LEXICAL_REVIEW_REQUIRED');i=innerEnd+m[0].length;push('dollar',start,i,'',{innerStart,innerEnd});continue;}}
  if(/[A-Za-z_]/.test(c)){const start=i++;while(i<sql.length&&/[A-Za-z0-9_$]/.test(sql[i]))i++;push('word',start,i,sql.slice(start,i).toLowerCase());continue;}
  push('symbol',i,i+1,c);i++;
 }return out;
}
function definitionSet(sql){
 const masked=sql.replace(/^\\(?:unrestrict|restrict)[ \t]+[A-Za-z0-9]+[ \t]*\r?$/gm,'');
 const all=lex(masked),functions=new Map(),tables=new Set(),triggers=[];let begin=0;
 for(let i=0;i<all.length;i++)if(all[i].kind==='symbol'&&all[i].value===';'){
  const part=all.slice(begin,i+1),v=part.map(t=>t.value);begin=i+1;if(v[0]!=='create')continue;
  const k=v[1]==='or'&&v[2]==='replace'?3:1;
  if(v[k]==='table'&&v[k+1]==='public'&&v[k+2]==='.')tables.add(v[k+3]);
  if(v[k]==='function'&&['public','private_beta'].includes(v[k+1])&&v[k+2]==='.'){
   const name=v[k+1]+'.'+v[k+3],body=part.find((t,j)=>t.kind==='dollar'&&part[j-1]?.value==='as');
   need(/^(public|private_beta)\.[a-z_][a-z0-9_]*$/.test(name)&&body&&!functions.has(name),'SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');
   const header=part.filter(t=>t.start<body.start).map(t=>t.value).join(' ');
   functions.set(name,{name,body:masked.slice(body.innerStart,body.innerEnd),
    security:/\bsecurity definer\b/.test(header)?'DEFINER':/\bsecurity invoker\b/.test(header)?'EXPLICIT_INVOKER':'DEFAULT_INVOKER',explicitSearchPath:/\bset search_path\b/.test(header)});
  }
  if(v[k]==='trigger'||(v[k]==='constraint'&&v[k+1]==='trigger')){
   const on=v.indexOf('on'),execute=v.indexOf('execute');
   need(on>=0&&execute>=0&&v[on+1]==='public'&&v[on+2]==='.'&&v[execute+1]==='function'
    &&['public','private_beta'].includes(v[execute+2])&&v[execute+3]==='.','SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');
   const table=v[on+3],fn=v[execute+2]+'.'+v[execute+4];need(/^[a-z_][a-z0-9_]*$/.test(table),'SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');
   triggers.push({table,function:fn,events:[...new Set(v.slice(0,on).filter(w=>['insert','update','delete','truncate'].includes(w)))].sort()});
  }
 }
 need(begin===all.length,'SQL_LEXICAL_REVIEW_REQUIRED');return{functions,tables,triggers};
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

function makeEvaluator(ts,checker){
  const atom=(text,flags=[])=>({variants:[text],flags});
  const unknown=reason=>atom(HOLE,[reason]);
  const merge=(a,b,between='')=>{
    need(a.variants.length*b.variants.length<=32,'EXPRESSION_LIMIT_REACHED');
    const variants=[];
    for(const left of a.variants)for(const right of b.variants){
      need(left.length+right.length+between.length<=250000,'EXPRESSION_LIMIT_REACHED');
      variants.push(left+between+right);
    }
    return {variants:[...new Set(variants)],flags:[...new Set([...a.flags,...b.flags])]};
  };
  function staticText(node,depth=0,seen=new Set()){
    if(!node||depth>25)return unknown('EXPRESSION_UNRESOLVED_OR_DEPTH_LIMIT');
    if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))return atom(node.text);
    if(ts.isParenthesizedExpression(node)||ts.isAsExpression(node)||ts.isTypeAssertionExpression(node)||ts.isNonNullExpression(node))return staticText(node.expression,depth+1,seen);
    if(ts.isTemplateExpression(node)){
      let out=atom(node.head.text);
      for(const span of node.templateSpans)out=merge(merge(out,staticText(span.expression,depth+1,seen)),atom(span.literal.text));
      return out;
    }
    if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.PlusToken)return merge(staticText(node.left,depth+1,seen),staticText(node.right,depth+1,seen));
    if(ts.isConditionalExpression(node)){
      const yes=staticText(node.whenTrue,depth+1,seen),no=staticText(node.whenFalse,depth+1,seen);
      const variants=[...new Set([...yes.variants,...no.variants])];
      need(variants.length<=32,'EXPRESSION_LIMIT_REACHED');
      return {variants,flags:[...new Set([...yes.flags,...no.flags])]};
    }
    if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)
      &&node.expression.name.text==='join'&&node.arguments.length<=1){
      let receiver=node.expression.expression;
      while(ts.isParenthesizedExpression(receiver)||ts.isAsExpression(receiver)||ts.isTypeAssertionExpression(receiver))receiver=receiver.expression;
      // Only a freshly constructed literal array is accepted. A const reference
      // is NOT proof that its array was not pushed to, aliased or mutated.
      if(ts.isArrayLiteralExpression(receiver)){
        if(receiver.elements.some(e=>ts.isSpreadElement(e)||ts.isOmittedExpression(e)))return unknown('ARRAY_SPREAD_OR_HOLE_UNRESOLVED');
        const separator=node.arguments.length?staticText(node.arguments[0],depth+1,seen):atom(',');
        let result=atom('');
        for(let i=0;i<receiver.elements.length;i++){
          if(i)result=merge(result,separator);
          result=merge(result,staticText(receiver.elements[i],depth+1,seen));
        }
        return result;
      }
      return unknown('ARRAY_REFERENCE_OR_TRANSFORM_MUTABILITY_UNRESOLVED');
    }
    if(ts.isObjectLiteralExpression(node)){
      const text=node.properties.find(p=>ts.isPropertyAssignment(p)&&p.name&&((ts.isIdentifier(p.name)||ts.isStringLiteral(p.name))&&p.name.text==='text'));
      return text?staticText(text.initializer,depth+1,seen):unknown('QUERY_OBJECT_TEXT_UNRESOLVED');
    }
    if(ts.isIdentifier(node)||ts.isPropertyAccessExpression(node)){
      let symbol;try{symbol=checker.getSymbolAtLocation(ts.isPropertyAccessExpression(node)?node.name:node);if(symbol&&(symbol.flags&ts.SymbolFlags.Alias))symbol=checker.getAliasedSymbol(symbol);}catch{return unknown('SYMBOL_RESOLUTION_UNAVAILABLE');}
      if(!symbol||seen.has(symbol))return unknown('IDENTIFIER_PARAMETER_OR_CYCLE_UNRESOLVED');
      const declarations=symbol.declarations||[],next=new Set(seen);next.add(symbol);
      const declaration=declarations.find(d=>ts.isVariableDeclaration(d)&&d.initializer&&withinSrc(d.getSourceFile().fileName));
      if(declaration){
        const result=staticText(declaration.initializer,depth+1,next);
        if(!(declaration.parent.flags&ts.NodeFlags.Const))result.flags.push('MUTABLE_BINDING_ONLY_INITIALIZER_OBSERVED');
        return result;
      }
      const property=declarations.find(d=>ts.isPropertyAssignment(d)&&withinSrc(d.getSourceFile().fileName));
      if(property){const result=staticText(property.initializer,depth+1,next);result.flags.push('PROPERTY_MUTABILITY_NOT_PROVEN');return result;}
      return unknown('IDENTIFIER_OR_PROPERTY_VALUE_UNRESOLVED');
    }
    return unknown('DYNAMIC_EXPRESSION_OR_CALL_NOT_EXECUTED');
  }

 return {staticText};
}



// Revision 2: current 44-module evidence only. No proposal is executed or exported as grant SQL.
const CURRENT_CANDIDATE_FOLDER='beta-reference-lock-lookup-2026-12-05T21-14-47-163Z-53d9162e-504a-4d37-820f-b26d1381b5c0';
const CURRENT_CANDIDATE_SHA='332af047cf94deab5b9ac4a8021965e55e37892a5a3534b5e87ef2cfd0ea29c2';
const REFERENCE_KIND_EVIDENCE=Object.freeze({
 BACKUP_SEVERITY:Object.freeze({localRelation:'public.backup_severity_lookup',betaFunction:'private_beta.lock_backup_severity',signature:'text',ownerColumns:['code','active'],lockColumn:'code'}),
 VIOLATION:Object.freeze({localRelation:'public.violation_codes',betaFunction:'private_beta.lock_violation_settings',signature:'text',ownerColumns:['code','active','default_fine_amount','currency'],lockColumn:'code'}),
 UNIT_ID:Object.freeze({localRelation:'public.dispatch_units',betaFunction:'private_beta.lock_dispatch_unit',signature:'uuid',ownerColumns:['id','unit_name','active'],lockColumn:'id'}),
 UNIT_NAME:Object.freeze({localRelation:'public.dispatch_units',betaFunction:'private_beta.lock_dispatch_unit',signature:'uuid',ownerColumns:['id','unit_name','active'],lockColumn:'id'})
});
function evidenceReferenceKind(kind){return typeof kind==='string'&&Object.prototype.hasOwnProperty.call(REFERENCE_KIND_EVIDENCE,kind)?REFERENCE_KIND_EVIDENCE[kind]:null;}
function sameData(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function reviewCurrentEvidenceInputs(){
 const prior=reviewInputs();stage='PINNED_FORTY_FOUR_MODULE_INPUTS';const metadataPath=path.join(prior.reviewRoot,CURRENT_CANDIDATE_FOLDER,'reference-lock-integration.review.json'),summaryPath=path.join(prior.reviewRoot,CURRENT_CANDIDATE_FOLDER,'review-summary.json');
 const bytes=read(metadataPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),b=json(bytes),s=json(summaryBytes),old=prior.bundle;
 checkpoint('CURRENT_44_HASH_AND_COMPLETION',hash(bytes)===CURRENT_CANDIDATE_SHA&&b.kind==='BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&s.kind==='BETA_REFERENCE_LOCK_INTEGRATION_REVIEW_COMPLETE'&&s.schemaVersion===1&&s.installReady===false&&s.file==='reference-lock-integration.review.json'&&s.bytes===bytes.length&&s.sha256===CURRENT_CANDIDATE_SHA);
 checkpoint('CURRENT_44_PARENT_AND_MOCK_RESULTS',b.priorIncidentRoleReviewFolder===FOLDER&&b.priorIncidentRoleReviewSha256===META_SHA&&s.priorIncidentRoleReviewSha256===META_SHA&&s.permissionEvidenceReviewSha256==='fab5d361b01fe7b2d50b4e238271c0826c0e1da52130a310f9d76880b60abfa3'&&b.permissionEvidenceReviewSha256===s.permissionEvidenceReviewSha256&&s.previewHelperRevision===2&&s.lookupPrivacyAstSelfTests===16&&s.sourceFilesVerified===108&&s.totalDraftModules===44&&s.reusedModuleCount===38&&s.modifiedPriorModuleCount===2&&s.newlyOverlaidExistingModules===3&&s.newSourceModules===1&&s.noEmitTypeChecksPassed===true&&s.selectedMockCases===100&&s.referenceQuerySitesChanged===5&&s.newServiceScopePrefixes===2&&s.lookupLogCallsSanitized===2&&s.lookupErrorMessageFallbacksSanitized===2&&s.newPrivateFunctions===3&&s.totalPrivateFunctions===9&&s.newGrantStatementsDrafted===6&&s.runtimeLookupUpdateGranted===false&&s.sqlExecuted===false&&s.databaseConnected===false&&s.originalSourcesModified===false);
 checkpoint('CURRENT_44_TYPE_AND_PRIVACY_RESULTS',b.testing&&b.testing.previewHelperRevision===2&&b.testing.lookupPrivacyAstSelfTests===16&&b.testing.fixedCatchShape==='TWO_FIXED_OPERATIONS_NO_RAW_DATA'&&b.testing.baselineTypeCheck==='PASS'&&b.testing.overlayTypeCheck==='PASS'&&b.testing.sourceModules===44&&b.testing.selectedMockCases===100);
 checkpoint('CURRENT_44_UNCHANGED_PUBLIC_AND_SOURCE_INPUTS',b.sourceSnapshotSha256===SOURCE_SHA&&b.proposedDeploymentId===old.proposedDeploymentId&&sameData(b.sourceFileManifest,old.sourceFileManifest)&&b.backendPackageSha256===old.backendPackageSha256&&b.candidatePublicSchemaSql===old.candidatePublicSchemaSql&&b.candidatePublicSchemaSqlSha256===old.candidatePublicSchemaSqlSha256&&s.candidatePublicSchemaSqlSha256===old.candidatePublicSchemaSqlSha256);
 for(const field of ['draftPrivateDeploymentGateSql','priorRosterHelper','priorRosterRoleSpecificSqlReviewData','accidentHelpers','incidentRoleProposedGrantStatements'])checkpoint('CURRENT_44_UNCHANGED_PRIVATE_'+field,sameData(b[field],old[field]));
 checkpoint('CURRENT_44_PRIVATE_HELPER_COLLECTIONS',Array.isArray(b.referenceLookupHelpers)&&b.referenceLookupHelpers.length===3&&Array.isArray(b.additionalLookupHelpers)&&b.additionalLookupHelpers.length===4&&sameData(b.additionalLookupHelpers[0],old.additionalLookupHelpers[0])&&sameData(b.additionalLookupHelpers.slice(1),b.referenceLookupHelpers));
 const specs=['BACKUP_SEVERITY','VIOLATION','UNIT_ID'].map(evidenceReferenceKind),expectedOwner=[],expectedDefinition=[],expectedGrants=[];
 for(let i=0;i<specs.length;i++){
  const spec=specs[i],h=b.referenceLookupHelpers[i],signature=spec.betaFunction+'('+spec.signature+')';
  checkpoint('CURRENT_44_FIXED_HELPER_'+i,h&&h.name===signature&&typeof h.sql==='string'&&h.owner==='police_beta_lookup_locker'&&h.security==='DEFINER'&&sameData(h.searchPath,['pg_catalog','pg_temp'])&&h.lookupTable===spec.localRelation&&sameData(h.lockerSelectColumns,spec.ownerColumns)&&sameData(h.lockerUpdateColumns,[spec.lockColumn])&&h.runtimeTableUpdate===false&&h.dynamicSql===false&&h.lockClause==='FOR SHARE OF cfg'&&h.sqlExecuted===false&&h.privilegesApplied===false);
  const parsedHelper=definitionSet(h.sql),fn=parsedHelper.functions.get(spec.betaFunction);checkpoint('CURRENT_44_HELPER_BODY_HASH_'+i,parsedHelper.functions.size===1&&parsedHelper.tables.size===0&&parsedHelper.triggers.length===0&&fn&&fn.security==='DEFINER'&&fn.explicitSearchPath&&hash(fn.body)===h.bodySha256&&!/\b(?:EXECUTE|INSERT|UPDATE|DELETE|TRUNCATE)\b/i.test(fn.body));
  const owner='GRANT SELECT('+spec.ownerColumns.join(',')+'),UPDATE('+spec.lockColumn+') ON TABLE '+spec.localRelation+' TO police_beta_lookup_locker;',execute='GRANT EXECUTE ON FUNCTION '+signature+' TO police_beta_runtime;',revoke='REVOKE ALL ON FUNCTION '+signature+' FROM PUBLIC;';expectedOwner.push(owner);expectedDefinition.push(h.sql,revoke,execute);expectedGrants.push(owner,execute);
 }
 const roles=b.roleSpecificSqlReviewData,oldRoles=old.roleSpecificSqlReviewData;
 checkpoint('CURRENT_44_EXACT_REVIEWED_GRANT_DELTAS',roles&&sameData(roles.adminSetup,oldRoles.adminSetup)&&sameData(roles.ownerSetup,oldRoles.ownerSetup.concat(expectedOwner))&&sameData(roles.lockerDefinition,oldRoles.lockerDefinition.concat(expectedDefinition))&&sameData(roles.ownerFinalize,oldRoles.ownerFinalize)&&sameData(b.referenceLookupProposedGrantStatements,expectedGrants));
 const virtual=VIRTUAL.concat(['services/betaReferenceLocks.ts']),currentSet=new Set(prior.current),modules=new Map(),amended=new Set(['Backend/src/routes/dispatchOperationsRoutes.ts','Backend/src/services/backupDispatchService.ts']),added=['Backend/src/services/backupService.ts','Backend/src/services/trafficStopService.ts','Backend/src/controllers/lookupController.ts','Backend/src/services/betaReferenceLocks.ts'];
 checkpoint('CURRENT_44_MODULE_ARRAY',Array.isArray(b.sourceModules)&&b.sourceModules.length===44);
 for(const m of b.sourceModules){checkpoint('CURRENT_44_MODULE_HASH',m&&typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!modules.has(m.file));const rel=relativeName(m.file.slice('Backend/src/'.length));checkpoint('CURRENT_44_MODULE_PATH',currentSet.has(rel)||virtual.includes(rel));modules.set(m.file,m);}
 for(const m of old.sourceModules){checkpoint('CURRENT_44_PRIOR_MODULE_PRESERVATION',modules.has(m.file));if(!amended.has(m.file))checkpoint('CURRENT_44_38_MODULES_UNCHANGED',modules.get(m.file).sha256===m.sha256&&modules.get(m.file).text===m.text);}
 const oldNames=new Set(old.sourceModules.map(m=>m.file));checkpoint('CURRENT_44_FOUR_ADDITIONS',added.every(n=>modules.has(n)&&!oldNames.has(n))&&Array.from(modules.keys()).every(n=>oldNames.has(n)||added.includes(n))&&virtual.every(n=>modules.has('Backend/src/'+n)&&!fs.existsSync(sourcePath(n))));
 checkpoint('CURRENT_44_FIVE_SELECTOR_REVIEW_SITES',Array.isArray(b.referenceLookupSourceEdits)&&b.referenceLookupSourceEdits.length===4&&b.referenceLookupSourceEdits.reduce((n,x)=>n+(Array.isArray(x.sites)?x.sites.length:0),0)===5&&b.referenceLookupSourceEdits.every(x=>modules.has(x.file)&&modules.get(x.file).sha256===x.sha256));
 prior.inputs.push({filename:metadataPath,sha256:CURRENT_CANDIDATE_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});prior.bundle=b;prior.priorFortyModuleBundle=old;
 console.log('PinnedFortyFourModuleReviewAndCompletionSummary=PASS');console.log('All44DraftModuleHashesMatched=PASS');console.log('CurrentPublicSqlAndNinePrivateDefinitions=REVIEW_DATA_ONLY');console.log('ReferenceGrantDeltas=EXACT_EXISTING_PROPOSALS_NOT_NEW_GRANTS');console.log('SixVirtualSourceModulesStillUninstalled=PASS');return prior;
}
function referenceEvidenceSelfTests(){
 let count=0;function test(ok){need(ok,'SELF_TEST_FAILED');count++;}
 for(const kind of ['BACKUP_SEVERITY','VIOLATION','UNIT_ID','UNIT_NAME'])test(evidenceReferenceKind(kind)!==null);
 for(const kind of ['toString','__proto__','UNREVIEWED_KIND','',null])test(evidenceReferenceKind(kind)===null);
 for(const name of ['backup_severity_lookup','violation_codes','dispatch_units'])test(LOOKUP_BOUNDARIES.has(name));test(!LOOKUP_BOUNDARIES.has('officers'));
 const sql='CREATE FUNCTION private_beta.inert_native_type(p_code text) RETURNS TABLE(code public.violation_codes.code%TYPE,fine_amount text,currency public.violation_codes.currency%TYPE) LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$ BEGIN RETURN QUERY SELECT cfg.code,cfg.default_fine_amount::text,cfg.currency FROM public.violation_codes cfg WHERE cfg.code=p_code AND cfg.active IS TRUE FOR SHARE OF cfg; END $$;';
 const defs=definitionSet(sql),fn=defs.functions.get('private_beta.inert_native_type');test(defs.functions.size===1&&defs.tables.size===0&&defs.triggers.length===0);test(fn.security==='DEFINER'&&fn.explicitSearchPath&&fn.body.includes('FOR SHARE OF cfg;'));
 const facts=definitionSet('CREATE TABLE public.violation_codes(code text);'),ob=observeSql(fn.body,facts);test(ob.rowLock&&ob.relations.some(r=>r.relation==='public.violation_codes'&&r.operation==='SELECT')&&!ob.relations.some(r=>r.operation==='UPDATE'));
 console.log('Current44ReferenceEvidenceSelfTests='+count+' PASS');sqlBytesInspected=0;
}
function annotateReferenceSelectorSites(ts,prepared,effective,queries){
 const annotations=[];for(const change of prepared.bundle.referenceLookupSourceEdits){
  const file=change.file.slice('Backend/src/'.length),m=effective.get(file);checkpoint('REFERENCE_SELECTOR_ANNOTATION_MODULE',m&&m.sha256===change.sha256);const sf=parsed(ts,file,m.text),calls=nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');
  for(const site of change.sites){const spec=evidenceReferenceKind(site.kind);checkpoint('REFERENCE_SELECTOR_KIND_AND_INDEX',spec&&Number.isInteger(site.index)&&site.index>=0&&site.index<calls.length&&['client','c'].includes(site.client)&&typeof site.values==='string');const call=calls[site.index];checkpoint('REFERENCE_SELECTOR_ACTUAL_CALL',call.arguments.length===2&&call.expression.expression.getText(sf)===site.client&&call.arguments[0].getText(sf)==='await reviewedReferenceLockSql('+site.client+', '+JSON.stringify(site.kind)+')'&&call.arguments[1].getText(sf)===site.values);const pos=sf.getLineAndCharacterOfPosition(call.getStart(sf)),matches=queries.filter(q=>q.file===file&&q.line===pos.line+1&&q.column===pos.character+1);checkpoint('REFERENCE_SELECTOR_MATCHED_QUERY_OBSERVATION',matches.length===1);
   const entry={file,line:pos.line+1,column:pos.character+1,sourceModuleSha256:m.sha256,selectorKind:site.kind,localRelation:spec.localRelation,betaFunction:spec.betaFunction,boundValuesExpressionSha256:hash(site.values),meaning:'HASH_BOUND_FIXED_MODE_SPLIT_SITE_NOT_AUTOMATIC_SQL_RESOLUTION_OR_GRANT_APPROVAL',staticQueryStillUnresolved:matches[0].unresolved.length>0};matches[0].fixedReferenceSelectorAnnotation=entry;annotations.push(entry);
  }
 }
 checkpoint('EXACTLY_FIVE_REFERENCE_SELECTOR_ANNOTATIONS',annotations.length===5&&new Set(annotations.map(x=>x.file+':'+x.line+':'+x.column)).size===5);console.log('FixedReferenceSelectorSitesAnnotatedWithoutSuppressingWarnings=5');return annotations;
}

// New static-analysis code. No application, SQL, driver, subprocess, or network execution.
const HOLE=' __UNRESOLVED_SQL__ ';
const PHOTO_TABLES=new Set(['accident_evidence_storage_namespace','incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions','citizen_report_attachments','citizen_report_attachment_bytes']);
const LOOKUP_BOUNDARIES=new Set(['accident_weather_lookup','accident_road_condition_lookup','accident_lighting_lookup','roster_countries','roster_operating_regions','incident_party_roles','backup_severity_lookup','violation_codes','dispatch_units']);
const EXTRA_SAFE=['SQL_LEXICAL_REVIEW_REQUIRED','SQL_DEFINITION_SHAPE_REVIEW_REQUIRED','SQL_SCHEMA_SHAPE_REVIEW_REQUIRED','SELF_TEST_FAILED','DEPENDENCY_GRAPH_REVIEW_REQUIRED','PHOTO_MODULE_STILL_REACHABLE','TYPESCRIPT_593_REQUIRED','TYPESCRIPT_CONFIG_REVIEW_REQUIRED','TYPESCRIPT_SOURCE_PARSE_FAILED','SENSITIVE_READ_REFUSED','COMPILER_WRITE_REFUSED','EXPRESSION_LIMIT_REACHED','OUTPUT_PATH_REVIEW_REQUIRED','METADATA_LIMIT_EXCEEDED'];
for(const name of EXTRA_SAFE)SAFE.add(name);
let sqlBytesInspected=0,lastQueryLocation=null;
const withinSrc=value=>key(value).startsWith(key(SRC)+'/');
function nodes(ts,root,predicate){const out=[];function visit(n){if(predicate(n))out.push(n);ts.forEachChild(n,visit);}visit(root);return out;}
function parsed(ts,name,text){const sf=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);need(sf.parseDiagnostics.length===0,'TYPESCRIPT_SOURCE_PARSE_FAILED');return sf;}
function unique(values){return Array.from(new Set(values)).sort();}
function schemaEntity(tokens,index){
 if(tokens[index]&&['only','lateral'].includes(tokens[index].value))index++;
 const first=tokens[index];if(!first||!['word','identifier'].includes(first.kind))return null;
 if(tokens[index+1]&&tokens[index+1].value==='.'&&tokens[index+2]&&['word','identifier'].includes(tokens[index+2].kind))return {schema:first.value,name:tokens[index+2].value,end:index+3};
 return {schema:null,name:first.value,end:index+1};
}
function schemaFacts(sql){
 const clean=sql.replace(/^\\(?:unrestrict|restrict)[ \t]+[A-Za-z0-9]+[ \t]*\r?$/gm,''),all=lex(clean),columns=new Map(),foreignKeys=[],sequences=new Set(),rlsCommands=new Map(),policyNames=new Map();let begin=0;
 function columnList(tokens,index){const names=[];if(!tokens[index]||tokens[index].value!=='(')return names;for(let i=index+1;i<tokens.length&&tokens[i].value!==')';i++)if(['word','identifier'].includes(tokens[i].kind))names.push(tokens[i].value);return names;}
 for(let k=0;k<all.length;k++)if(all[k].value===';'&&all[k].kind==='symbol'){
  const part=all.slice(begin,k+1),v=part.map(t=>t.value);begin=k+1;
  if(v[0]==='create'&&v[1]==='table'&&v[2]==='public'&&v[3]==='.'){
   const table=v[4],open=5;need(v[open]==='('&&!columns.has(table),'SQL_SCHEMA_SHAPE_REVIEW_REQUIRED');const names=[];let depth=1,start=open+1;
   function record(end){const item=part.slice(start,end);if(!item.length)return;const first=item[0];if(first.kind==='word'&&['constraint','primary','foreign','unique','check','exclude','like'].includes(first.value))return;need(['word','identifier'].includes(first.kind)&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(first.value),'SQL_SCHEMA_SHAPE_REVIEW_REQUIRED');names.push(first.value);}
   for(let j=open+1;j<part.length;j++){if(v[j]==='(')depth++;else if(v[j]===')'){depth--;if(depth===0){record(j);break;}}else if(v[j]===','&&depth===1){record(j);start=j+1;}}
   need(depth===0&&names.length>0&&new Set(names).size===names.length,'SQL_SCHEMA_SHAPE_REVIEW_REQUIRED');columns.set(table,names);
  }
  for(let i=0;i<part.length;i++)if(v[i]==='sequence'){
   let j=i+1;if(v[j]==='name')j++;if(v[j]==='if'&&v[j+1]==='not'&&v[j+2]==='exists')j+=3;const e=schemaEntity(part,j);if(e&&e.schema==='public')sequences.add('public.'+e.name);
  }
  if(v[0]==='create'&&v[1]==='policy'){const on=v.indexOf('on'),target=schemaEntity(part,on+1);if(on>=0&&target&&target.schema==='public'){const prior=policyNames.get(target.name)||[];prior.push(v[2]);policyNames.set(target.name,prior);}}
  if(v[0]==='alter'&&v[1]==='table'){
   const target=schemaEntity(part,2);for(let z=0;z<v.length;z++)if(['enable','disable','force'].includes(v[z])&&!(v[z]==='force'&&v[z-1]==='no')&&v[z+1]==='row'&&v[z+2]==='level'&&v[z+3]==='security'&&target&&target.schema==='public'){const prior=rlsCommands.get(target.name)||[];prior.push(v.slice(z,z+4).join(' ').toUpperCase());rlsCommands.set(target.name,prior);}if(v.includes('no')&&v.includes('force')&&v.includes('security')&&target&&target.schema==='public'){const prior=rlsCommands.get(target.name)||[];prior.push('NO FORCE ROW LEVEL SECURITY');rlsCommands.set(target.name,prior);}
   const from=schemaEntity(part,2),fk=v.findIndex((x,i)=>x==='foreign'&&v[i+1]==='key'),reference=v.indexOf('references');
   if(from&&fk>=0&&reference>fk){const to=schemaEntity(part,reference+1);need(to,'SQL_SCHEMA_SHAPE_REVIEW_REQUIRED');const actions=[];for(let j=reference+1;j<v.length;j++)if(v[j]==='on'&&['delete','update'].includes(v[j+1]))actions.push(v.slice(j,j+5).filter(x=>x!==';').join(' ').toUpperCase());foreignKeys.push({from:(from.schema||'UNQUALIFIED')+'.'+from.name,fromColumns:columnList(part,fk+2),to:(to.schema||'UNQUALIFIED')+'.'+to.name,toColumns:columnList(part,to.end),actionTokenHints:actions,meaning:'DDL_RELATIONSHIP_NOT_RUNTIME_PRIVILEGE_PROOF'});}
  }
 }
 return {columns,foreignKeys,sequences:Array.from(sequences).sort(),rlsCommands,policyNames};
}
function observeSql(sql,definitions){
 sqlBytesInspected+=Buffer.byteLength(sql,'utf8');need(sqlBytesInspected<=50*1024*1024,'METADATA_LIMIT_EXCEEDED');
 let tokens;try{tokens=lex(sql);}catch(e){if(e.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw e;return {relations:[],calls:[],flags:['SQL_FRAGMENT_LEXICALLY_INCOMPLETE'],rowLock:false,knownPublicIdentifierMentions:[]};}
 const v=tokens.map(t=>t.value),relations=new Map(),calls=new Set(),flags=new Set(),mentions=new Set();let rowLock=false;
 function add(e,operation){if(!e)return;const at=tokens[e.end];if(operation==='SELECT'&&at&&at.value==='(')return;
  const schema=e.schema||'public';if(schema==='public'&&definitions.tables.has(e.name)){const id='public.'+e.name+'|'+operation;relations.set(id,{relation:'public.'+e.name,operation,unqualified:e.schema===null});}
  else if(schema==='private_beta'&&e.name==='deployment_context'){relations.set('private_beta.deployment_context|'+operation,{relation:'private_beta.deployment_context',operation,unqualified:false});}
  else if(e.name==='__unresolved_sql__')flags.add('UNRESOLVED_DYNAMIC_RELATION');
  else if(e.schema==='public')flags.add('UNKNOWN_PUBLIC_RELATION');
  else if(!e.schema&&!e.name.startsWith('pg_'))flags.add('UNKNOWN_UNQUALIFIED_RELATION_OR_CTE');
  else if(e.schema&&!['pg_catalog','information_schema'].includes(e.schema))flags.add('OTHER_SCHEMA_RELATION_REVIEW');
 }
 for(let i=0;i<tokens.length;i++){
  if(['word','identifier'].includes(tokens[i].kind)&&definitions.tables.has(v[i]))mentions.add('public.'+v[i]);
  if(v[i]==='from'&&v[i-1]!=='delete'||v[i]==='join')add(schemaEntity(tokens,i+1),'SELECT');
  if(v[i]==='insert'&&v[i+1]==='into')add(schemaEntity(tokens,i+2),'INSERT');
  if(v[i]==='update'&&!['for','key','do','on'].includes(v[i-1])&&v[i+1]!=='set')add(schemaEntity(tokens,i+1),'UPDATE');
  if(v[i]==='delete'&&v[i+1]==='from')add(schemaEntity(tokens,i+2),'DELETE');
  if(v[i]==='truncate'){add(schemaEntity(tokens,v[i+1]==='table'?i+2:i+1),'TRUNCATE');flags.add('TRUNCATE_NOT_APPROVED');}
  if(v[i]==='for'&&['update','share','key','no'].includes(v[i+1]))rowLock=true;
  if(v[i]==='returning')flags.add('RETURNING_COLUMN_REVIEW');
  if(v[i]==='to_jsonb'||v[i]==='row_to_json')flags.add('ROW_JSON_ARGUMENT_AND_COLUMN_REVIEW');
  if(v[i]==='*')flags.add('STAR_TOKEN_NOT_EXACT_COLUMN_REFERENCE');
  if(v[i]==='execute')flags.add('DYNAMIC_SQL_EXECUTE_NOT_ANALYZED');
  if(v[i]==='with')flags.add('CTE_SCOPE_AND_SHADOWING_NOT_RESOLVED');
  if(v[i]==='conflict')flags.add('UPSERT_TARGET_UPDATE_AND_COLUMN_REVIEW');
  if(['create','alter','drop','grant','revoke','copy','merge','call'].includes(v[i]))flags.add('ADMIN_OR_NON_SIMPLE_SQL_REVIEW');
  if(['nextval','currval','setval'].includes(v[i]))flags.add('SEQUENCE_REFERENCE_REVIEW');
  const e=schemaEntity(tokens,i);if(e&&tokens[e.end]&&tokens[e.end].value==='('){const name=(e.schema||'public')+'.'+e.name;if(definitions.functions.has(name))calls.add(name);}
 }
 if(rowLock)flags.add('ROW_LOCK_COLUMNS_AND_ALIASES_REVIEW_NOT_AUTOMATIC_UPDATE_GRANT');
 return {relations:Array.from(relations.values()).sort((a,b)=>(a.relation+a.operation).localeCompare(b.relation+b.operation)),calls:Array.from(calls).sort(),flags:Array.from(flags).sort(),rowLock,knownPublicIdentifierMentions:Array.from(mentions).sort()};
}
function combineObservations(analyses){const relations=new Map(),calls=[],flags=[],mentions=[];let lock=false;for(const a of analyses){for(const r of a.relations){const id=r.relation+'|'+r.operation,previous=relations.get(id);relations.set(id,Object.assign({},r,{unqualified:r.unqualified||Boolean(previous&&previous.unqualified)}));}calls.push.apply(calls,a.calls);flags.push.apply(flags,a.flags);mentions.push.apply(mentions,a.knownPublicIdentifierMentions);lock=lock||a.rowLock;}return {relations:Array.from(relations.values()).sort((a,b)=>(a.relation+a.operation).localeCompare(b.relation+b.operation)),calls:unique(calls),flags:unique(flags),rowLock:lock,knownPublicIdentifierMentions:unique(mentions)};}
function makeProgram(ts,effective){
 const names=new Map();for(const pair of effective){const absolute=sourcePath(pair[0]).replace(/\\/g,'/');names.set(key(absolute),absolute);}
 const byKey=new Map();for(const pair of effective)byKey.set(key(sourcePath(pair[0])),pair[1]);
 const canonical=file=>names.get(key(file))||file;
 function checkedRead(file){const base=path.basename(file).toLowerCase();need(!/^\.env(?:\.|$)/.test(base)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(base),'SENSITIVE_READ_REFUSED');const saved=byKey.get(key(file));return saved?saved.text:ts.sys.readFile(file);}
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);need(!config.error,'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
 const cfg=ts.parseJsonConfigFileContent(config.config,Object.assign({},ts.sys,{readFile:checkedRead}),BACKEND,{},configPath);need(!cfg.errors.length&&(!cfg.projectReferences||!cfg.projectReferences.length),'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
 const options=Object.assign({},cfg.options,{noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true});
 const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host),realpath=typeof host.realpath==='function'?host.realpath.bind(host):null,cache=new Map();
 host.readFile=file=>checkedRead(canonical(file));host.fileExists=file=>byKey.has(key(file))||baseExists(file);host.realpath=file=>names.has(key(file))?canonical(file):(realpath?realpath(file):file);host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
 host.getSourceFile=(file,target,onError,fresh)=>{const id=key(file);if(byKey.has(id)){if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(file),byKey.get(id).text,target,true);cache.set(id,source);return source;}checkedRead(file);return baseSource(file,target,onError,fresh);};
 const roots=Array.from(names.values()),program=ts.createProgram(roots,options,host),sources=roots.map(file=>program.getSourceFile(file));need(sources.every(Boolean),'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
 const outside=program.getSourceFiles().filter(sf=>!sf.isDeclarationFile&&!withinSrc(sf.fileName)&&!key(sf.fileName).includes('/node_modules/')).map(sf=>path.basename(sf.fileName).replace(/[^A-Za-z0-9_.-]/g,'_'));
 return {program,sources,outside};
}
function queryMethod(ts,n){if(!ts.isCallExpression(n))return false;if(ts.isPropertyAccessExpression(n.expression))return n.expression.name.text==='query';if(ts.isElementAccessExpression(n.expression))return ts.isStringLiteralLike(n.expression.argumentExpression)&&n.expression.argumentExpression.text==='query';return false;}
function astEvaluatorTests(ts,evaluator){let count=0;function test(expression,predicate){const sf=parsed(ts,'inert-expression.ts','const probe = ('+expression+');'),n=sf.statements[0].declarationList.declarations[0].initializer;need(predicate(evaluator.staticText(n)),'SELF_TEST_FAILED');count++;}
 test('true ? " FOR UPDATE" : ""',r=>!r.flags.length&&r.variants.length===2);
 test('"SELECT id FROM public.officers" + (true ? " FOR SHARE" : "")',r=>!r.flags.length&&r.variants.length===2);
 test('["id","title"].join(", ")',r=>!r.flags.length&&r.variants[0]==='id, title');
 test('["id","title"].join()',r=>!r.flags.length&&r.variants[0]==='id,title');
 test('[] .join(",")',r=>!r.flags.length&&r.variants[0]==='');
 test('mutableColumns.join(",")',r=>r.flags.length>0);
 test('buildQueryAtRuntime()',r=>r.flags.length>0);
 console.log('StaticExpressionSelfTests='+count+' PASS');return count;
}
function evidenceSelfTests(ts){let passed=0;function test(ok){need(ok,'SELF_TEST_FAILED');passed++;}
 const sql='CREATE TABLE public.alpha (id uuid NOT NULL, label text DEFAULT \'a,b\', n integer, CHECK (n>=0)); CREATE TABLE public.beta (id uuid); ALTER TABLE ONLY public.beta ADD CONSTRAINT fk FOREIGN KEY (id) REFERENCES public.alpha(id) ON DELETE CASCADE; CREATE SEQUENCE public.alpha_seq;';
 const facts=schemaFacts(sql),d=definitionSet(sql);d.functions.set('private_beta.lock_example',{name:'private_beta.lock_example',body:'SELECT 1;',security:'DEFINER'});
 test(facts.columns.get('alpha').join(',')==='id,label,n');test(facts.columns.get('beta').length===1);test(facts.foreignKeys.length===1&&facts.foreignKeys[0].from==='public.beta'&&facts.foreignKeys[0].to==='public.alpha');test(facts.sequences[0]==='public.alpha_seq');
 const flags=schemaFacts(sql+' ALTER TABLE public.alpha ENABLE ROW LEVEL SECURITY; ALTER TABLE public.alpha NO FORCE ROW LEVEL SECURITY; CREATE POLICY alpha_read ON public.alpha FOR SELECT TO public USING(true);');
 test(flags.rlsCommands.get('alpha').includes('ENABLE ROW LEVEL SECURITY'));
 test(flags.rlsCommands.get('alpha').includes('NO FORCE ROW LEVEL SECURITY')&&!flags.rlsCommands.get('alpha').includes('FORCE ROW LEVEL SECURITY'));
 test(flags.policyNames.get('alpha')[0]==='alpha_read');
 let a=observeSql('-- FROM public.alpha FOR SHARE\nSELECT 1;',d);test(a.relations.length===0&&!a.rowLock);
 a=observeSql("SELECT 'FROM public.alpha FOR SHARE';",d);test(a.relations.length===0&&!a.rowLock);
 a=observeSql('/* outer /* nested */ UPDATE public.alpha */ SELECT 1;',d);test(a.relations.length===0);
 a=observeSql('SELECT id FROM public.alpha FOR SHARE;',d);test(a.relations.length===1&&a.relations[0].operation==='SELECT'&&a.rowLock&&!a.relations.some(x=>x.operation==='UPDATE'));
 a=observeSql('UPDATE public.alpha SET n=$1 WHERE id=$2;',d);test(a.relations.length===1&&a.relations[0].operation==='UPDATE');
 a=observeSql('DELETE FROM public.alpha WHERE id=$1;',d);test(a.relations.length===1&&a.relations[0].operation==='DELETE');
 a=observeSql('INSERT INTO public.alpha(id) VALUES($1) RETURNING id;',d);test(a.relations[0].operation==='INSERT'&&a.flags.includes('RETURNING_COLUMN_REVIEW'));
 a=observeSql('INSERT INTO public.alpha(id) VALUES($1) ON CONFLICT(id) DO UPDATE SET n=1;',d);test(a.flags.includes('UPSERT_TARGET_UPDATE_AND_COLUMN_REVIEW')&&!a.relations.some(x=>x.operation==='UPDATE'));
 a=observeSql("EXECUTE 'UPDATE public.alpha SET n=1';",d);test(a.relations.length===0&&a.flags.includes('DYNAMIC_SQL_EXECUTE_NOT_ANALYZED'));
 a=observeSql('SELECT private_beta.lock_example($1);',d);test(a.calls[0]==='private_beta.lock_example'&&a.relations.length===0);
 a=observeSql('SELECT enabled FROM private_beta.deployment_context;',d);test(a.relations[0].relation==='private_beta.deployment_context');
 a=observeSql('WITH alpha AS (SELECT 1) SELECT * FROM alpha;',d);test(a.flags.includes('CTE_SCOPE_AND_SHADOWING_NOT_RESOLVED'));
 a=observeSql('SELECT id FROM "public"."alpha";',d);test(a.relations[0].relation==='public.alpha');
 const p=definitionSet('CREATE FUNCTION private_beta.lock_example() RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$SELECT true;$$;');test(p.functions.get('private_beta.lock_example').security==='DEFINER');
 test(PHOTO_TABLES.has('citizen_report_attachment_bytes')&&!PHOTO_TABLES.has('citizen_reports'));
 test(LOOKUP_BOUNDARIES.has('incident_party_roles')&&!LOOKUP_BOUNDARIES.has('incident_parties'));
 const fixture=new Map([
  ['index.ts',{text:"import './app';"}],
  ['app.ts',{text:"import './routes/citizenReportRoutes'; import './services/betaPhotoPolicy'; reviewedPhotoRouter(()=>require('./routes/accidentPhotoReadRoutes').default); reviewedPhotoRouter(()=>require('./routes/accidentPhotoUploadRoutes').default);"}],
  ['routes/citizenReportRoutes.ts',{text:"reviewedPhotoRouter(()=>require('./citizenReportPhotoRoutes').default);"}],
  ['routes/accidentPhotoReadRoutes.ts',{text:'// inert'}],['routes/accidentPhotoUploadRoutes.ts',{text:'// inert'}],['routes/citizenReportPhotoRoutes.ts',{text:'// inert'}],['services/betaPhotoPolicy.ts',{text:'// inert'}]
 ]);
 const g=graph(ts,fixture);test(g.policyGatedLocalFactories.length===3);test(g.betaPhotoNamedModules.length===0);test(g.localPhotoNamedModules.length===3);
 console.log('SqlSchemaBoundaryAndGraphSelfTests='+passed+' PASS');sqlBytesInspected=0;return passed;
}
function functionClosure(start,observations){const seen=new Set(),todo=[start];while(todo.length){const n=todo.pop();if(seen.has(n))continue;seen.add(n);const found=observations.get(n);if(found)todo.push.apply(todo,found.calls);}return Array.from(seen).sort();}
function analyze(ts,prepared){
 const b=prepared.bundle,effective=new Map();for(const item of b.sourceFileManifest){const bytes=read(sourcePath(item.file),2*1024*1024);need(bytes.length===item.bytes&&hash(bytes)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');const text=utf8(bytes);effective.set(item.file,{text,sha256:item.sha256,origin:'UNCHANGED_SOURCE'});}
 for(const m of b.sourceModules)effective.set(m.file.slice('Backend/src/'.length),{text:m.text,sha256:m.sha256,origin:'REVIEW_OVERLAY'});
 checkpoint('EFFECTIVE_114_MODULES',effective.size===114);
 stage='SQL_DEFINITIONS';const definitions=definitionSet(b.candidatePublicSchemaSql);checkpoint('PUBLIC_SCHEMA_OBJECT_COUNTS',definitions.tables.size===67&&definitions.functions.size===50&&definitions.triggers.length===79);
 const facts=schemaFacts(b.candidatePublicSchemaSql);checkpoint('PUBLIC_TABLE_COLUMN_MAP',facts.columns.size===67&&Array.from(definitions.tables).every(t=>facts.columns.has(t)));writeSchema=facts.columns;
 const privateTexts=[b.draftPrivateDeploymentGateSql,b.priorRosterHelper.sql].concat(b.accidentHelpers.map(h=>h.sql),b.additionalLookupHelpers.map(h=>h.sql));
 for(const text of privateTexts){const more=definitionSet(text);checkpoint('PRIVATE_SQL_HAS_FUNCTION_DEFINITIONS_ONLY',more.functions.size===1&&more.tables.size===0&&more.triggers.length===0);for(const pair of more.functions){checkpoint('UNIQUE_PRIVATE_FUNCTION',pair[0].startsWith('private_beta.')&&!definitions.functions.has(pair[0]));definitions.functions.set(pair[0],pair[1]);}}
 checkpoint('NINE_PRIVATE_FUNCTIONS',definitions.functions.size===59);
 stage='BETA_DEPENDENCY_GRAPH';const dependency=graph(ts,effective),betaSet=new Set(dependency.betaReachableModules);
 stage='TYPE_SYMBOL_PROGRAM';const built=makeProgram(ts,effective),evaluator=makeEvaluator(ts,built.program.getTypeChecker());astEvaluatorTests(ts,evaluator);
 const queries=[],hints=[];
 for(const sf of built.sources){const relative=relativeName(path.relative(SRC,sf.fileName).replace(/\\/g,'/'));sourceUnderReview=relative;const scope=betaSet.has(relative)?'BETA_IMPORT_GRAPH_CANDIDATE':'OUTSIDE_BETA_IMPORT_GRAPH';
  function loc(n){const p=sf.getLineAndCharacterOfPosition(n.getStart(sf));return {file:relative,line:p.line+1,column:p.character+1};}
  function visit(n){
   if(queryMethod(ts,n)){lastQueryLocation=loc(n);const evaluated=evaluator.staticText(n.arguments[0]),observations=combineObservations(evaluated.variants.map(sql=>observeSql(sql,definitions)));recordWriteFragments(evaluated.variants,Object.assign({},lastQueryLocation,{kind:'QUERY',scope,sourceModuleSha256:effective.get(relative).sha256}),evaluated.flags.concat(evaluated.variants.length>1?['ALTERNATIVE_BRANCHES_NOT_SELECTED']:[]));
    queries.push(Object.assign({},lastQueryLocation,{kind:'QUERY_METHOD_RECEIVER_NOT_PROVEN',scope,staticAlternativeCount:evaluated.variants.length,alternativeBranchesNotSelected:evaluated.variants.length>1,unresolved:unique(evaluated.flags),observations}));}
   if(ts.isStringLiteralLike(n)&&/\b(?:from|join|insert|update|delete|truncate)\b|private_beta\./i.test(n.text)){const observation=observeSql(n.text,definitions);if(observation.relations.length||observation.calls.length){hints.push(Object.assign({},loc(n),{kind:'SQL_LITERAL_HINT_NOT_PROVEN_EXECUTION',scope,observation}));recordWriteFragments([n.text],Object.assign({},loc(n),{kind:'SQL_LITERAL_HINT',scope,sourceModuleSha256:effective.get(relative).sha256}),['LITERAL_HINT_NOT_EXECUTION_PROOF']);}}
   if(ts.isTemplateExpression(n)){const literalText=n.head.text+' '+n.templateSpans.map(s=>s.literal.text).join(' ');if(/\b(?:from|join|insert|update|delete|truncate)\b|private_beta\./i.test(literalText)){const evaluated=evaluator.staticText(n),observation=combineObservations(evaluated.variants.map(sql=>observeSql(sql,definitions)));if(observation.relations.length||observation.calls.length){hints.push(Object.assign({},loc(n),{kind:'SQL_TEMPLATE_HINT_NOT_PROVEN_EXECUTION',scope,unresolved:unique(evaluated.flags),observation}));recordWriteFragments(evaluated.variants,Object.assign({},loc(n),{kind:'SQL_TEMPLATE_HINT',scope,sourceModuleSha256:effective.get(relative).sha256}),evaluated.flags.concat(['TEMPLATE_HINT_NOT_EXECUTION_PROOF']));}}}
   ts.forEachChild(n,visit);
  }
  visit(sf);
 }
 sourceUnderReview=null;lastQueryLocation=null;
 stage='FIXED_REFERENCE_SELECTOR_ANNOTATIONS';const referenceSelectorAnnotations=annotateReferenceSelectorSites(ts,prepared,effective,queries);
 stage='FUNCTION_AND_TRIGGER_OBSERVATIONS';const functions=new Map();
 for(const pair of definitions.functions){const fn=pair[1],observation=observeSql(fn.body,definitions);recordWriteFragments([fn.body],{kind:'FUNCTION_BODY',function:fn.name,security:fn.security,bodySha256:hash(fn.body),scope:'FUNCTION_BRANCH_EXECUTION_NOT_PROVEN'},['INVOKER_OR_DEFINER_PRINCIPAL_AND_TRIGGER_BRANCH_REVIEW']);functions.set(pair[0],Object.assign({name:fn.name,securityDeclaration:fn.security,principalClass:fn.security==='DEFINER'?'DEFINER_SEPARATE_FROM_RUNTIME':'CALLER_PRIVILEGES_REVIEW_REQUIRED',explicitFunctionSearchPathClauseObserved:fn.explicitSearchPath,bodyNormalizedSha256:hash(fn.body.replace(/\r\n/g,'\n').trim())},observation));}
 const triggerDependencies=definitions.triggers.map(edge=>{const closure=functionClosure(edge.function,functions);return Object.assign({},edge,{lexicalKnownFunctionClosure:closure,missingDefinitions:closure.filter(n=>!functions.has(n)),meaning:'POSSIBLE_KNOWN_CALL_CLOSURE_NOT_TRIGGER_BRANCH_EXECUTION_OR_GRANTED_PRIVILEGES'});});
 const tableRows=[];
 for(const table of Array.from(definitions.tables).sort()){
  const relation='public.'+table,node=queries.filter(q=>q.scope==='BETA_IMPORT_GRAPH_CANDIDATE'&&q.observations.relations.some(r=>r.relation===relation)),excluded=queries.filter(q=>q.scope!=='BETA_IMPORT_GRAPH_CANDIDATE'&&q.observations.relations.some(r=>r.relation===relation)),invoker=[],definer=[];
  for(const fn of functions.values())if(fn.relations.some(r=>r.relation===relation)){const entry={function:fn.name,operations:unique(fn.relations.filter(r=>r.relation===relation).map(r=>r.operation)),rowLockFragment:fn.rowLock};(fn.securityDeclaration==='DEFINER'?definer:invoker).push(entry);}
  const flags=[];if(PHOTO_TABLES.has(table))flags.push('DEFERRED_PHOTO_TABLE_NOT_APPROVED');if(LOOKUP_BOUNDARIES.has(table))flags.push('KEEP_DRAFTED_LOOKUP_WRITES_OFF_RUNTIME');
  if(node.some(q=>q.observations.rowLock))flags.push('ROW_LOCK_ALIAS_AND_COLUMN_REVIEW');if(node.some(q=>q.unresolved.length))flags.push('PARTIAL_QUERY_TEXT');if(node.some(q=>q.alternativeBranchesNotSelected))flags.push('LOCAL_OR_DISABLED_BRANCH_MAY_BE_INCLUDED');
  if(node.some(q=>q.observations.flags.some(f=>['RETURNING_COLUMN_REVIEW','ROW_JSON_ARGUMENT_AND_COLUMN_REVIEW','STAR_TOKEN_NOT_EXACT_COLUMN_REFERENCE'].includes(f))))flags.push('EXACT_COLUMN_REVIEW');
  const tableHints=hints.filter(h=>h.scope==='BETA_IMPORT_GRAPH_CANDIDATE'&&h.observation.relations.some(r=>r.relation===relation));if(tableHints.length)flags.push('SQL_HINTS_REQUIRE_EXECUTION_PATH_RECONCILIATION');
  const columns=facts.columns.get(table);if(columns.some(c=>/password|credential|token|secret|role/i.test(c)))flags.push('SECURITY_SENSITIVE_COLUMN_SELECTION_REVIEW');
  tableRows.push({relation,columns,rlsDdlCommands:facts.rlsCommands.get(table)||[],policyDdlNames:facts.policyNames.get(table)||[],rlsMeaning:'DDL_OBSERVATIONS_NOT_LIVE_CATALOG_PROOF',observedBetaQueryOperations:unique(node.reduce((a,q)=>a.concat(q.observations.relations.filter(r=>r.relation===relation).map(r=>r.operation)),[])),betaQuerySites:node.map(q=>({file:q.file,line:q.line})),betaSqlHintOperations:unique(tableHints.reduce((a,h)=>a.concat(h.observation.relations.filter(r=>r.relation===relation).map(r=>r.operation)),[])),betaSqlHintSites:tableHints.map(h=>({file:h.file,line:h.line,kind:h.kind})),excludedModuleQueryOperations:unique(excluded.reduce((a,q)=>a.concat(q.observations.relations.filter(r=>r.relation===relation).map(r=>r.operation)),[])),invokerFunctionBodyObservations:invoker,definerFunctionBodyObservations:definer,flags:unique(flags),runtimePrivilegeDecision:'UNDECIDED_NOT_A_GRANT_PLAN'});
 }
 const unresolved=queries.filter(q=>q.unresolved.length||q.observations.flags.some(f=>['SQL_FRAGMENT_LEXICALLY_INCOMPLETE','UNRESOLVED_DYNAMIC_RELATION','UNKNOWN_PUBLIC_RELATION'].includes(f)));
 return {effective,dependency,queries,hints,referenceSelectorAnnotations,functions:Array.from(functions.values()),triggerDependencies,tableRows,foreignKeys:facts.foreignKeys,sequences:facts.sequences,unresolved,outsideProgramSources:built.outside};
}


// Write-column candidates only: bounded lexical analysis, never permission approval.
const WRITE_EVIDENCE_FOLDER='beta-application-permission-evidence-2026-12-05T21-52-46-192Z-ffd04ebb-8001-48d8-a5d8-0c5316b7ca92';
const WRITE_EVIDENCE_SHA='8970c1543ed9a01b1696e0570a0f9da861c1f5d12c4570c3f27d99dde1d7c76b';
let writeSchema=null,writeEvents=[],writeLexicalFailures=[],writeBytes=0;
function pinnedWriteInputs(){
 const p=reviewCurrentEvidenceInputs();stage='PINNED_CURRENT_PERMISSION_WORKSHEET';const folder=path.join(p.reviewRoot,WRITE_EVIDENCE_FOLDER),metaPath=path.join(folder,'application-permission-evidence.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(metaPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),m=json(bytes),s=json(summaryBytes);
 checkpoint('CURRENT_PERMISSION_WORKSHEET_HASH',hash(bytes)===WRITE_EVIDENCE_SHA&&m.kind==='BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_ONLY'&&m.schemaVersion===2&&m.installReady===false&&m.grantPlanApproved===false&&m.minimumPrivilegesProven===false&&m.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.kind==='BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_COMPLETE'&&s.schemaVersion===2&&s.file==='application-permission-evidence.review.json'&&s.bytes===bytes.length&&s.sha256===WRITE_EVIDENCE_SHA&&s.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.draftModuleCount===44&&s.effectiveModuleCount===114&&s.privateFunctions===9&&s.fixedReferenceSelectorAnnotationCount===5&&s.grantSqlGenerated===false);
 checkpoint('CURRENT_PERMISSION_WORKSHEET_SOURCE_BINDING',sameData(m.sourceFileManifest,p.bundle.sourceFileManifest)&&sameData(m.draftModuleHashes,p.bundle.sourceModules.map(x=>({file:x.file,sha256:x.sha256})))&&Array.isArray(m.publicTableDecisionWorksheet)&&m.publicTableDecisionWorksheet.length===67&&m.publicTableDecisionWorksheet.every(x=>x.runtimePrivilegeDecision==='UNDECIDED_NOT_A_GRANT_PLAN')&&m.queryMethodCandidates.length===532&&m.unresolvedQuerySites.length===26&&m.outsideProgramSources.length===0);
 p.inputs.push({filename:metaPath,sha256:WRITE_EVIDENCE_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});p.writeEvidence=m;console.log('PinnedCurrent44ModulePermissionWorksheet=PASS');return p;
}
function writeIdentifier(token){return !!token&&['word','identifier'].includes(token.kind)&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(token.value);}
function writeTarget(tokens,index,schema){
 if(tokens[index]&&tokens[index].value==='only')index++;const first=tokens[index];if(!writeIdentifier(first))return null;
 let namespace=null,name=first.value,end=index+1;if(tokens[end]&&tokens[end].value==='.'&&writeIdentifier(tokens[end+1])){namespace=name;name=tokens[end+1].value;end+=2;}
 if((namespace===null||namespace==='public')&&schema.has(name))return {relation:'public.'+name,table:name,end,unqualified:namespace===null};
 if(namespace==='private_beta'&&name==='deployment_context')return {relation:'private_beta.deployment_context',table:null,end,unqualified:false};
 return {relation:'UNRESOLVED_TARGET',table:null,end,unqualified:namespace===null};
}
function writeColumnList(tokens,start,end){
 const columns=[];let wantName=true;if(start===end)return null;
 for(let i=start;i<end;i++){if(wantName){if(!writeIdentifier(tokens[i]))return null;columns.push(tokens[i].value);}else if(tokens[i].value!==',')return null;wantName=!wantName;}
 return wantName?null:columns;
}
function writeAssignments(tokens,start){
 const columns=[],flags=new Set();let i=start,finished=false;
 while(i<tokens.length&&!finished){
  const lhsStart=i;let depth=0,eq=-1;
  for(;i<tokens.length;i++){const value=tokens[i].value;if(value==='('||value==='[')depth++;else if(value===')'||value===']'){if(depth===0){finished=true;break;}depth--;}if(depth===0&&value==='='){eq=i;break;}if(depth===0&&[',',';','where','returning','from'].includes(value)){finished=true;break;}}
  if(eq<0){flags.add('UPDATE_ASSIGNMENT_LEFT_SIDE_INCOMPLETE');break;}
  const lhs=tokens.slice(lhsStart,eq);
  if(lhs.length===1&&writeIdentifier(lhs[0]))columns.push(lhs[0].value);
  else if(lhs[0]&&lhs[0].value==='('&&lhs[lhs.length-1]&&lhs[lhs.length-1].value===')'){
   const names=writeColumnList(lhs,1,lhs.length-1);if(names)columns.push.apply(columns,names);else flags.add('UPDATE_TUPLE_LEFT_SIDE_UNRESOLVED');flags.add('UPDATE_TUPLE_RHS_AND_COLUMN_REVIEW');
  }else if(lhs.length>1&&writeIdentifier(lhs[0])&&['[','.'].includes(lhs[1].value)){columns.push(lhs[0].value);flags.add('UPDATE_SUBFIELD_OR_SUBSCRIPT_REVIEW');}
  else flags.add('UPDATE_ASSIGNMENT_LEFT_SIDE_UNRESOLVED');
  i=eq+1;depth=0;let sawRhs=false;
  for(;i<tokens.length;i++){const value=tokens[i].value;if(value==='('||value==='[')depth++;else if(value===')'||value===']'){if(depth===0){finished=true;break;}depth--;}
   if(depth===0&&value===','){i++;break;}if(depth===0&&[';','where','returning','from'].includes(value)){finished=true;break;}sawRhs=true;
  }
  if(!sawRhs)flags.add('UPDATE_ASSIGNMENT_RIGHT_SIDE_MISSING');if(depth!==0)flags.add('UPDATE_ASSIGNMENT_NESTING_INCOMPLETE');
 }
 return {columns:unique(columns),flags:Array.from(flags)};
}
function lexicalWriteEvents(text,schema){
 const tokens=lex(text),values=tokens.map(t=>t.value),out=[];let latestInsert=null;
 function add(target,operation,columns,extra,index){
  const flags=new Set(extra);if(!target||target.relation==='UNRESOLVED_TARGET')flags.add('WRITE_TARGET_UNRESOLVED');
  if(target&&target.unqualified)flags.add('UNQUALIFIED_TARGET_SEARCH_PATH_REVIEW');if(target&&target.relation==='private_beta.deployment_context')flags.add('PRIVATE_CONTROL_WRITE_NOT_APPROVED');
  const known=target&&target.table?schema.get(target.table):null,valid=[];for(const c of columns){if(known&&known.includes(c))valid.push(c);else flags.add('WRITE_COLUMN_NOT_IN_TARGET_SCHEMA');}
  if(tokens.some(t=>t.kind==='word'&&t.value==='__unresolved_sql__'))flags.add('FRAGMENT_HAS_UNRESOLVED_TEXT');
  if(tokens.some((t,k)=>t.value==='with'&&(k===0||values[k-1]===';')))flags.add('CTE_SCOPE_AND_TARGET_SHADOWING_REVIEW');
  out.push({relation:target?target.relation:'UNRESOLVED_TARGET',operation,columns:unique(valid),flags:Array.from(flags).sort(),tokenIndex:index,columnListIsCandidateNotGrant:true});
 }
 for(let i=0;i<tokens.length;i++){
  const v=values[i],previous=values[i-1];if(v===';'){latestInsert=null;continue;}if(tokens[i].kind!=='word'||previous==='.')continue;
  if(v==='insert'&&values[i+1]==='into'){
   const target=writeTarget(tokens,i+2,schema);let at=target?target.end:i+2;if(values[at]==='as'&&writeIdentifier(tokens[at+1]))at+=2;
   const flags=[],columns=[];if(values[at]==='('){let depth=1,j=at+1;for(;j<tokens.length&&depth;j++){if(values[j]==='(')depth++;else if(values[j]===')')depth--;}
    if(depth!==0)flags.push('INSERT_COLUMN_LIST_INCOMPLETE');else{const list=writeColumnList(tokens,at+1,j-1);if(list)columns.push.apply(columns,list);else flags.push('INSERT_COLUMN_LIST_UNRESOLVED');}
   }else flags.push('INSERT_IMPLICIT_OR_DEFAULT_COLUMN_LIST_REVIEW');
   add(target,'INSERT',columns,flags,i);latestInsert=target;
  }
  if(v==='update'&&previous==='do'&&values[i+1]==='set'){
   const a=writeAssignments(tokens,i+2);add(latestInsert,'UPDATE',a.columns,a.flags.concat(['UPSERT_UPDATE_TARGET_AND_SELECT_REVIEW']),i);continue;
  }
  if(v==='update'&&!['for','key','do','on'].includes(previous)){
   const target=writeTarget(tokens,i+1,schema);let at=target?target.end:i+1;if(values[at]==='as'&&writeIdentifier(tokens[at+1]))at+=2;else if(writeIdentifier(tokens[at])&&values[at]!=='set')at++;
   if(values[at]==='set'){const a=writeAssignments(tokens,at+1);add(target,'UPDATE',a.columns,a.flags,i);}else if(target&&target.relation!=='UNRESOLVED_TARGET')add(target,'UPDATE',[],['UPDATE_SET_CLAUSE_UNRESOLVED'],i);
  }
  if(v==='delete'&&values[i+1]==='from')add(writeTarget(tokens,i+2,schema),'DELETE',[],['TABLE_LEVEL_DELETE_NOT_COLUMN_GRANT'],i);
  if(v==='truncate'){let at=i+1;if(values[at]==='table')at++;const target=writeTarget(tokens,at,schema);if(target&&target.relation!=='UNRESOLVED_TARGET')add(target,'TRUNCATE',[],['TRUNCATE_NOT_APPROVED','MULTI_TARGET_TRUNCATE_NOT_RESOLVED'],i);}
  if(v==='merge'&&values[i+1]==='into')add(writeTarget(tokens,i+2,schema),'MERGE',[],['MERGE_NOT_ANALYZED_OR_APPROVED'],i);
 }
 return out;
}
function recordWriteFragments(variants,origin,flags){
 need(writeSchema instanceof Map,'SELF_TEST_FAILED');for(const text of variants){writeBytes+=Buffer.byteLength(text,'utf8');need(writeBytes<=75*1024*1024,'METADATA_LIMIT_EXCEEDED');let events;
  try{events=lexicalWriteEvents(text,writeSchema);}catch(error){if(error.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw error;writeLexicalFailures.push({origin,reason:'INCOMPLETE_SQL_FRAGMENT_NOT_PROVEN_READ_ONLY'});continue;}
  for(const event of events){need(writeEvents.length<15000,'METADATA_LIMIT_EXCEEDED');writeEvents.push(Object.assign({},event,{origin,fragmentSha256:hash(text),sourceExpressionFlags:unique(flags||[]),meaning:'LEXICAL_WRITE_COLUMN_CANDIDATE_NOT_EXECUTION_OR_GRANTED_PRIVILEGES'}));}
 }
}
function writeColumnSelfTests(){
 let count=0;const schema=new Map([['alpha',['id','x','y','active']],['beta',['id','n']]]);function test(ok){need(ok,'SELF_TEST_FAILED');count++;}function scan(sql){return lexicalWriteEvents(sql,schema);}
 let r=scan('INSERT INTO public.alpha(id,x) VALUES($1,$2) RETURNING *;');test(r.length===1&&r[0].operation==='INSERT'&&r[0].columns.join(',')==='id,x');
 r=scan('UPDATE public.alpha SET x=$1,y=COALESCE($2,y) WHERE id=$3 RETURNING *;');test(r.length===1&&r[0].columns.join(',')==='x,y');
 r=scan('UPDATE public.alpha AS a SET x=ARRAY[1,2],y=(SELECT n FROM public.beta LIMIT 1) WHERE a.id=$1;');test(r.length===1&&r[0].columns.join(',')==='x,y');
 r=scan('UPDATE public.alpha a SET x=CASE WHEN active THEN 1 ELSE 2 END,y=3;');test(r.length===1&&r[0].columns.join(',')==='x,y');
 r=scan('SELECT id FROM public.alpha FOR UPDATE;');test(r.length===0);
 r=scan('SELECT id FROM public.alpha FOR NO KEY UPDATE;');test(r.length===0);
 r=scan('SELECT id FROM public.alpha FOR SHARE;');test(r.length===0);
 r=scan("SELECT 'UPDATE public.alpha SET active=false'; -- INSERT INTO public.alpha(id) VALUES(1)\n");test(r.length===0);
 r=scan('/* UPDATE public.alpha SET active=false */ SELECT 1;');test(r.length===0);
 r=scan('INSERT INTO public.alpha(id,x) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET x=EXCLUDED.x;');test(r.length===2&&r[1].operation==='UPDATE'&&r[1].columns.join(',')==='x');
 r=scan('DELETE FROM public.alpha WHERE id=$1;');test(r.length===1&&r[0].operation==='DELETE'&&r[0].columns.length===0&&r[0].flags.includes('TABLE_LEVEL_DELETE_NOT_COLUMN_GRANT'));
 r=scan('INSERT INTO public.alpha DEFAULT VALUES;');test(r[0].columns.length===0&&r[0].flags.includes('INSERT_IMPLICIT_OR_DEFAULT_COLUMN_LIST_REVIEW'));
 r=scan('INSERT INTO public.alpha(__UNRESOLVED_SQL__) VALUES($1);');test(r[0].columns.length===0&&r[0].flags.includes('WRITE_COLUMN_NOT_IN_TARGET_SCHEMA')&&r[0].flags.includes('FRAGMENT_HAS_UNRESOLVED_TEXT'));
 r=scan('UPDATE public.alpha SET __UNRESOLVED_SQL__;');test(r[0].columns.length===0&&r[0].flags.includes('UPDATE_ASSIGNMENT_LEFT_SIDE_INCOMPLETE'));
 r=scan('UPDATE public.alpha SET x=1; UPDATE public.beta SET n=2;');test(r.length===2&&r[0].relation==='public.alpha'&&r[1].relation==='public.beta');
 r=scan('UPDATE public.alpha SET (x,y)=(1,2);');test(r[0].columns.join(',')==='x,y'&&r[0].flags.includes('UPDATE_TUPLE_RHS_AND_COLUMN_REVIEW'));
 r=scan('UPDATE public.alpha SET x[1]=2;');test(r[0].columns.join(',')==='x'&&r[0].flags.includes('UPDATE_SUBFIELD_OR_SUBSCRIPT_REVIEW'));
 r=scan('UPDATE alpha SET x=1;');test(r[0].flags.includes('UNQUALIFIED_TARGET_SEARCH_PATH_REVIEW'));
 r=scan('UPDATE public.unknown_table SET secret=1;');test(r[0].relation==='UNRESOLVED_TARGET'&&r[0].columns.length===0);
 r=scan('UPDATE private_beta.deployment_context SET enabled=true;');test(r[0].flags.includes('PRIVATE_CONTROL_WRITE_NOT_APPROVED'));
 r=scan('MERGE INTO public.alpha USING public.beta ON true WHEN MATCHED THEN DO NOTHING;');test(r[0].operation==='MERGE'&&r[0].flags.includes('MERGE_NOT_ANALYZED_OR_APPROVED'));
 r=scan('WITH z AS (SELECT 1) UPDATE public.alpha SET x=1;');test(r[0].flags.includes('CTE_SCOPE_AND_TARGET_SHADOWING_REVIEW'));
 r=scan('TRUNCATE TABLE public.alpha;');test(r[0].operation==='TRUNCATE'&&r[0].flags.includes('TRUNCATE_NOT_APPROVED'));
 r=scan('INSERT INTO public.alpha(id) VALUES(1); SELECT 1 ON CONFLICT DO UPDATE SET x=2;');test(r[1].relation==='UNRESOLVED_TARGET');
 r=scan('INSERT INTO public.alpha AS a(id,x) VALUES(1,2);');test(r[0].columns.join(',')==='id,x');
 console.log('WriteColumnLexicalSelfTests='+count+' PASS');
}
function literalColumnLists(ts,effective,events,schema){
 const out=[];for(const pair of effective){const file=pair[0],written=new Set(events.filter(e=>e.origin.file===file&&e.relation.startsWith('public.')&&e.origin.kind!=='FUNCTION_BODY').map(e=>e.relation.slice(7)));if(!written.size)continue;const sf=parsed(ts,file,pair[1].text);
  for(const array of nodes(ts,sf,n=>ts.isArrayLiteralExpression(n)&&n.elements.length>=3&&n.elements.length<=40)){
   if(!array.elements.every(n=>ts.isStringLiteralLike(n)))continue;const values=array.elements.map(n=>n.text);if(new Set(values).size!==values.length||!values.every(v=>/^[a-z_][a-z0-9_]*$/.test(v)))continue;
   const matches=Array.from(written).filter(t=>schema.has(t)&&values.every(v=>schema.get(t).includes(v)));if(!matches.length)continue;const pos=sf.getLineAndCharacterOfPosition(array.getStart(sf));let binding='UNBOUND_LITERAL_ARRAY';if(ts.isVariableDeclaration(array.parent)&&ts.isIdentifier(array.parent.name))binding=array.parent.name.text;
   out.push({file,line:pos.line+1,column:pos.character+1,sourceModuleSha256:pair[1].sha256,bindingName:binding,columnNames:values,possibleWrittenRelations:matches.map(t=>'public.'+t),meaning:'LITERAL_ARRAY_CANDIDATE_NOT_IMMUTABILITY_QUERY_USAGE_OR_PRIVILEGE_PROOF'});
  }
 }
 need(out.length<=500,'METADATA_LIMIT_EXCEEDED');return out;
}
function writeReviewRows(result){
 const rows=[];for(const table of result.tableRows)for(const operation of ['INSERT','UPDATE','DELETE','TRUNCATE','MERGE']){
  const events=writeEvents.filter(e=>e.relation===table.relation&&e.operation===operation);if(!events.length)continue;
  const query=events.filter(e=>e.origin.kind==='QUERY'&&e.origin.scope==='BETA_IMPORT_GRAPH_CANDIDATE'),invoker=events.filter(e=>e.origin.kind==='FUNCTION_BODY'&&e.origin.security!=='DEFINER'),definer=events.filter(e=>e.origin.kind==='FUNCTION_BODY'&&e.origin.security==='DEFINER'),hints=events.filter(e=>e.origin.kind==='SQL_LITERAL_HINT'||e.origin.kind==='SQL_TEMPLATE_HINT'),excluded=events.filter(e=>e.origin.scope==='OUTSIDE_BETA_IMPORT_GRAPH');
  const cols=values=>unique(values.reduce((a,e)=>a.concat(e.columns),[])),flags=unique(events.reduce((a,e)=>a.concat(e.flags,e.sourceExpressionFlags),[]));
  if(PHOTO_TABLES.has(table.relation.slice(7)))flags.push('DEFERRED_PHOTO_TABLE_NOT_APPROVED');if(LOOKUP_BOUNDARIES.has(table.relation.slice(7)))flags.push('REFERENCE_LOOKUP_WRITE_NOT_RUNTIME_APPROVAL');
  const all=cols(events);if(all.some(c=>/password|credential|secret|token|role|active|registration_reference/.test(c)))flags.push('SECURITY_SENSITIVE_WRITE_NEEDS_EXPLICIT_REVIEW');
  rows.push({relation:table.relation,operation,queryColumnCandidates:cols(query),invokerBodyColumnCandidates:cols(invoker),separateDefinerOwnerColumnCandidates:cols(definer),literalHintColumnCandidates:cols(hints),outsideBetaColumnCandidates:cols(excluded),evidenceEventCount:events.length,eventIndexes:events.map(e=>writeEvents.indexOf(e)),flags:unique(flags),grantDecision:'UNDECIDED_NO_SQL_GENERATED',caution:'SELECT predicates, RETURNING, UPSERT, row locks, defaults, trigger branch execution and RLS are not resolved by target-column lists.'});
 }
 return rows;
}
function publishWriteReview(ts,prepared,result){
 stage='WRITE_COLUMN_RECONCILIATION';checkpoint('SAME_CURRENT_QUERY_AND_SCHEMA_POPULATION',result.queries.length===prepared.writeEvidence.queryMethodCandidates.length&&result.functions.length===59&&result.tableRows.length===67&&result.effective.size===114&&result.dependency.betaReachableModules.length===93&&result.unresolved.length===26);
 checkpoint('PINNED_SCHEMA_COLUMN_LISTS_MATCH',result.tableRows.every(row=>{const before=prepared.writeEvidence.publicTableDecisionWorksheet.find(t=>t.relation===row.relation);return before&&sameData(row.columns,before.columns);}));
 const lists=literalColumnLists(ts,result.effective,writeEvents,writeSchema),rows=writeReviewRows(result),unknowns=writeEvents.filter(e=>e.relation==='UNRESOLVED_TARGET'||e.flags.some(f=>/UNRESOLVED|INCOMPLETE|NOT_IN_TARGET_SCHEMA|IMPLICIT_OR_DEFAULT/.test(f)));
 stage='WRITE_FINAL_INPUT_RECHECK';recheck(prepared);
 const report={kind:'BETA_APPLICATION_WRITE_COLUMN_REVIEW_ONLY',schemaVersion:1,installReady:false,grantPlanApproved:false,minimumPrivilegesProven:false,currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,permissionEvidenceSha256:WRITE_EVIDENCE_SHA,sourceSnapshotSha256:SOURCE_SHA,draftModuleHashes:prepared.bundle.sourceModules.map(m=>({file:m.file,sha256:m.sha256})),writeColumnCandidateRows:rows,lexicalWriteEvents:writeEvents,literalColumnListCandidates:lists,lexicallyIncompleteFragments:writeLexicalFailures,unclassifiedOrIncompleteWriteEventIndexes:unknowns.map(e=>writeEvents.indexOf(e)),staticUnresolvedQuerySites:result.unresolved.map(q=>({file:q.file,line:q.line,column:q.column,reasons:q.unresolved,flags:q.observations.flags})),triggerDependencies:result.triggerDependencies,limitations:['Target columns are lexical candidates, not an SQL grammar or complete privileges.','Import reachability and function attachment are not selected feature or trigger-branch execution.','Function-body writes are separated by invoker/definer declaration, not automatically assigned to runtime.','Literal hints and literal column arrays are not proof of actual query usage or immutable builders.','Unresolved sites remain present; column candidates are never widened to all schema columns.','SELECT/predicates/RETURNING/UPSERT read requirements, row locks, defaults, sequences, cascades, RLS and search paths need separate review.','No automatic runtime grants for histories, protected identity/auth fields, private control, reference lookups or deferred photos.'],rawSqlSourceParameterValuesRecordsOrCredentialsIncluded:false,applicationOrSqlCodeExecuted:false,databaseOrNetworkConnected:false,envOrCertificateFilesRead:false,sourceModified:false,grantSqlGenerated:false,generatedAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(encoded.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const rel=path.win32.relative(ROOT,prepared.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(prepared.reviewRoot);const folder='beta-application-write-columns-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(prepared.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'application-write-columns.review.json'),encoded,{flag:'wx',mode:0o600});
 const summary={kind:'BETA_APPLICATION_WRITE_COLUMN_REVIEW_COMPLETE',schemaVersion:1,installReady:false,grantPlanApproved:false,file:'application-write-columns.review.json',bytes:encoded.length,sha256:hash(encoded),currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,permissionEvidenceSha256:WRITE_EVIDENCE_SHA,draftModuleCount:44,effectiveModuleCount:114,publicTables:67,functionsInspected:59,queryMethodCandidates:532,writeEvents:writeEvents.length,writeCandidateRows:rows.length,incompleteWriteEvents:unknowns.length,lexicallyIncompleteFragments:writeLexicalFailures.length,literalColumnListCandidates:lists.length,unresolvedQuerySitesRetained:26,grantSqlGenerated:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('CurrentQueryAndSchemaPopulationReconciled=PASS');console.log('SourceQueriesAndFunctionBodiesUsedAsDataOnly=true');console.log('LexicalWriteEvents='+writeEvents.length);console.log('TableOperationCandidateRows='+rows.length);console.log('IncompleteOrUnclassifiedWriteEvents='+unknowns.length);console.log('LexicallyIncompleteWriteFragments='+writeLexicalFailures.length);console.log('LiteralColumnListCandidatesNotUsageProof='+lists.length);console.log('StaticUnresolvedQuerySitesRetained=26');
 for(const row of rows)console.log('WriteColumns='+row.relation+' Operation='+row.operation+' Query='+(row.queryColumnCandidates.join(',')||'NONE_IDENTIFIED')+' Invoker='+(row.invokerBodyColumnCandidates.join(',')||'NONE_IDENTIFIED')+' DefinerOwner='+(row.separateDefinerOwnerColumnCandidates.join(',')||'NONE_IDENTIFIED')+' Hints='+(row.literalHintColumnCandidates.join(',')||'NONE_IDENTIFIED')+' Events='+row.evidenceEventCount+' Flags='+(row.flags.join(',')||'NONE')+' Decision=UNDECIDED');
 for(const entry of lists)console.log('LiteralColumnList='+entry.file+':'+entry.line+':'+entry.column+' Binding='+entry.bindingName+' PossibleRelations='+entry.possibleWrittenRelations.join(',')+' Columns='+entry.columnNames.join(',')+' Meaning=NOT_USAGE_PROOF');
 for(const e of unknowns){const o=e.origin,where=o.kind==='FUNCTION_BODY'?o.function:(o.file+':'+o.line+':'+o.column);console.log('IncompleteWrite='+o.kind+' '+where+' Relation='+e.relation+' Operation='+e.operation+' Flags='+e.flags.join(','));}
 for(const e of writeLexicalFailures){const o=e.origin;console.log('IncompleteFragment='+o.kind+' '+(o.function||(o.file+':'+o.line+':'+o.column))+' Meaning='+e.reason);}
 console.log('ReviewFolderName='+folder);console.log('ApplicationWriteColumnsMetadataSHA256='+summary.sha256);console.log('BETA_APPLICATION_WRITE_COLUMN_REVIEW_PREPARED');console.log('Meaning=Target-column candidates only, NOT complete permissions or an approved grant plan.');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationOrSqlOrPriorHelperProgramsExecuted=false');console.log('GrantSqlGeneratedOrApplied=false');console.log('RuntimeLoginBusinessTriggersAndApplicationAuthorization=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--review-local-only','EXPLICIT_MODE_REQUIRED');console.log('BETA APPLICATION WRITE COLUMN REVIEW: pinned candidate and worksheet, write targets and principals; no grants.');console.log('WriteColumnReviewRevision=1_PINNED_44_MODULE_TARGET_COLUMNS_ONLY');const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');stage='WRITE_LEXICAL_SELF_TESTS';writeColumnSelfTests();evidenceSelfTests(ts);referenceEvidenceSelfTests();const prepared=pinnedWriteInputs();stage='WRITE_SOURCE_ANALYSIS';const result=analyze(ts,prepared);publishWriteReview(ts,prepared,result);
}
try{main();}catch(e){process.exitCode=1;console.error('BETA_APPLICATION_WRITE_COLUMN_REVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_WRITE_COLUMN_REVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(lastQueryLocation)console.error('QueryLocation='+lastQueryLocation.file+':'+lastQueryLocation.line+':'+lastQueryLocation.column);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');}
