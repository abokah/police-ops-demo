/**
 * BETA APPLICATION PERMISSION EVIDENCE REVIEW -- REVISION 2, NOT AN INSTALLER.
 * Run only: node src/tests/betaApplicationPermissionEvidenceReview.js --review-local-only
 * Windows, installed TypeScript 5.9.3, the exact 44-module checkpoint and original
 * unchanged 108-file source checkpoint are required. No package install.
 *
 * The original 40-module review is validated first as an immutable parent. The
 * current 44-module review then supplies all overlays, unchanged public schema,
 * and all NINE private definitions. Exactly five selector sites get separately
 * hash-bound fixed-mode annotations. Existing static warnings are NOT removed.
 * Runtime query, invoker-body, and separate definer-owner observations remain
 * separate. Row-lock tokens never create UPDATE grants. All 67 table decisions
 * remain UNDECIDED, not an approved or minimum application grant plan.
 *
 * This helper reads source/SQL as DATA and uses TypeScript for parsing/symbols
 * only. It imports no application, pg, dotenv, VM, prior helper, HTTP or SQL.
 * It does not connect, start listeners, ask for passwords, change source or RLS,
 * install SQL, or output new grant proposals. Existing six grant DELTAS are
 * reconstructed only for comparison with the pinned, already reviewed data.
 * The separately reported rollback rehearsal is neither rerun nor inferred.
 *
 * Two NEW schema-version-2 metadata files are created outside the repo under
 * LOCALAPPDATA. Existing review folders are never overwritten. Keep metadata
 * private; inherited Windows ACL privacy is not audited. Do not paste the JSON.
 * Full grammar, query receiver, exact columns, aliases/CTEs/comma joins, enabled
 * branches, trigger principal/path, sequences, FK/cascades, RLS/search paths,
 * real runtime login and complete application behavior remain review items.
 * STOP means stop: no edited hashes, broadened grants, automatic retries or
 * installation. Source and pinned files are rechecked before metadata output.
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
 const facts=schemaFacts(b.candidatePublicSchemaSql);checkpoint('PUBLIC_TABLE_COLUMN_MAP',facts.columns.size===67&&Array.from(definitions.tables).every(t=>facts.columns.has(t)));
 const privateTexts=[b.draftPrivateDeploymentGateSql,b.priorRosterHelper.sql].concat(b.accidentHelpers.map(h=>h.sql),b.additionalLookupHelpers.map(h=>h.sql));
 for(const text of privateTexts){const more=definitionSet(text);checkpoint('PRIVATE_SQL_HAS_FUNCTION_DEFINITIONS_ONLY',more.functions.size===1&&more.tables.size===0&&more.triggers.length===0);for(const pair of more.functions){checkpoint('UNIQUE_PRIVATE_FUNCTION',pair[0].startsWith('private_beta.')&&!definitions.functions.has(pair[0]));definitions.functions.set(pair[0],pair[1]);}}
 checkpoint('NINE_PRIVATE_FUNCTIONS',definitions.functions.size===59);readSchema=facts.columns;readDefinitions=definitions;
 stage='BETA_DEPENDENCY_GRAPH';const dependency=graph(ts,effective),betaSet=new Set(dependency.betaReachableModules);
 stage='TYPE_SYMBOL_PROGRAM';const built=makeProgram(ts,effective),evaluator=makeEvaluator(ts,built.program.getTypeChecker());astEvaluatorTests(ts,evaluator);
 const queries=[],hints=[];
 for(const sf of built.sources){const relative=relativeName(path.relative(SRC,sf.fileName).replace(/\\/g,'/'));sourceUnderReview=relative;const scope=betaSet.has(relative)?'BETA_IMPORT_GRAPH_CANDIDATE':'OUTSIDE_BETA_IMPORT_GRAPH';
  function loc(n){const p=sf.getLineAndCharacterOfPosition(n.getStart(sf));return {file:relative,line:p.line+1,column:p.character+1};}
  function visit(n){
   if(queryMethod(ts,n)){lastQueryLocation=loc(n);const evaluated=evaluator.staticText(n.arguments[0]),observations=combineObservations(evaluated.variants.map(sql=>observeSql(sql,definitions)));recordReadFragments(evaluated.variants,Object.assign({kind:'QUERY',scope,receiverNotProven:true,alternativeBranchesNotSelected:evaluated.variants.length>1},lastQueryLocation),evaluated.flags);
    queries.push(Object.assign({},lastQueryLocation,{kind:'QUERY_METHOD_RECEIVER_NOT_PROVEN',scope,staticAlternativeCount:evaluated.variants.length,alternativeBranchesNotSelected:evaluated.variants.length>1,unresolved:unique(evaluated.flags),observations}));}
   if(ts.isStringLiteralLike(n)&&/\b(?:from|join|insert|update|delete|truncate)\b|private_beta\./i.test(n.text)){const observation=observeSql(n.text,definitions);recordReadFragments([n.text],Object.assign({kind:'SQL_LITERAL_HINT',scope},loc(n)),[]);if(observation.relations.length||observation.calls.length)hints.push(Object.assign({},loc(n),{kind:'SQL_LITERAL_HINT_NOT_PROVEN_EXECUTION',scope,observation}));}
   if(ts.isTemplateExpression(n)){const literalText=n.head.text+' '+n.templateSpans.map(s=>s.literal.text).join(' ');if(/\b(?:from|join|insert|update|delete|truncate)\b|private_beta\./i.test(literalText)){const evaluated=evaluator.staticText(n),observation=combineObservations(evaluated.variants.map(sql=>observeSql(sql,definitions)));recordReadFragments(evaluated.variants,Object.assign({kind:'SQL_TEMPLATE_HINT',scope},loc(n)),evaluated.flags);if(observation.relations.length||observation.calls.length)hints.push(Object.assign({},loc(n),{kind:'SQL_TEMPLATE_HINT_NOT_PROVEN_EXECUTION',scope,unresolved:unique(evaluated.flags),observation}));}}
   ts.forEachChild(n,visit);
  }
  visit(sf);
 }
 sourceUnderReview=null;lastQueryLocation=null;
 stage='FIXED_REFERENCE_SELECTOR_ANNOTATIONS';const referenceSelectorAnnotations=annotateReferenceSelectorSites(ts,prepared,effective,queries);
 stage='FUNCTION_AND_TRIGGER_OBSERVATIONS';const functions=new Map();
 for(const pair of definitions.functions){const fn=pair[1],observation=observeSql(fn.body,definitions);recordReadFragments([fn.body],{kind:'FUNCTION_BODY',function:fn.name,security:fn.security,scope:'FUNCTION_BODY_NOT_EXECUTION_PATH'},[]);functions.set(pair[0],Object.assign({name:fn.name,securityDeclaration:fn.security,principalClass:fn.security==='DEFINER'?'DEFINER_SEPARATE_FROM_RUNTIME':'CALLER_PRIVILEGES_REVIEW_REQUIRED',explicitFunctionSearchPathClauseObserved:fn.explicitSearchPath,bodyNormalizedSha256:hash(fn.body.replace(/\r\n/g,'\n').trim())},observation));}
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
function publishEvidence(prepared,result){
 stage='FINAL_INPUT_RECHECK';recheck(prepared);
 const report={kind:'BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_ONLY',schemaVersion:2,installReady:false,grantPlanApproved:false,minimumPrivilegesProven:false,currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,priorFortyModuleReviewSha256:META_SHA,sourceSnapshotSha256:SOURCE_SHA,sourceFileManifest:prepared.bundle.sourceFileManifest,draftModuleHashes:prepared.bundle.sourceModules.map(m=>({file:m.file,sha256:m.sha256})),
  scope:'All effective candidate modules inspected; beta import-graph subset separated, not function/feature execution reachability',dependencyGraph:result.dependency,fixedReferenceSelectorAnnotations:result.referenceSelectorAnnotations,queryMethodCandidates:result.queries,sqlLiteralHints:result.hints,publicTableDecisionWorksheet:result.tableRows,functionBodyObservations:result.functions,triggerDependencies:result.triggerDependencies,foreignKeyDdlObservations:result.foreignKeys,sequenceDdlNames:result.sequences,unresolvedQuerySites:result.unresolved.map(q=>({file:q.file,line:q.line,column:q.column,scope:q.scope,reasons:q.unresolved,flags:q.observations.flags})),outsideProgramSources:result.outsideProgramSources,
  blockingDecisions:['Import reachability does not mean every function, local fallback, backup-test path, or feature is enabled. Never grant from the union.','Resolve ambiguous/dynamic query sites and reconcile earlier manual source reviews against current hashes.','Review exact SELECT/INSERT/UPDATE columns, predicates, whole-row JSON, RETURNING and UPSERT requirements.','Review trigger/function branch effects, execution principal, sequences, foreign keys/cascades, RLS and search paths.','Trigger attachment alone is not an approval to grant runtime EXECUTE on its function.','Definer-body table observations belong to the separately reviewed function owner, not automatically runtime.','Draft explicit restricted grants only after these decisions; no broad schema/table/function/sequence rights are generated here.'],
  lexicalLimitations:['Not a complete PostgreSQL grammar or whole-program analysis','Comma FROM lists, CTE shadowing, views, aliases, dynamic SQL, builtins and cascades are not fully resolved','Lock tokens are per fragment and do not identify exact locked relations or columns','Query receiver types and computed method aliases are not proven','String alternatives include branches without selecting deployment mode','Unresolved sites remain unresolved even when a prior human review explained their source','Five fixed selector annotations are hash-bound mode-split observations, not suppression of query warnings, privilege approval or reexecution of the separate rollback rehearsal'],
  sqlTextSourceContentsParameterValuesOrRecordsIncluded:false,applicationOrSqlCodeExecuted:false,separateRollbackRehearsalResultsNotImportedOrInferred:true,databaseOrNetworkConnected:false,envOrCertificateFilesRead:false,sourceModified:false,grantSqlGenerated:false,generatedAt:new Date().toISOString()};
 const encoded=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(encoded.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');
 const rel=path.win32.relative(ROOT,prepared.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(prepared.reviewRoot);
 const folder='beta-application-permission-evidence-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(prepared.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;
 fs.writeFileSync(path.join(dest,'application-permission-evidence.review.json'),encoded,{flag:'wx',mode:0o600});
 const summary={kind:'BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_COMPLETE',schemaVersion:2,installReady:false,grantPlanApproved:false,minimumPrivilegesProven:false,file:'application-permission-evidence.review.json',bytes:encoded.length,sha256:hash(encoded),currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,priorFortyModuleReviewSha256:META_SHA,sourceFilesVerified:108,draftModuleCount:44,effectiveModuleCount:result.effective.size,betaGraphModuleCount:result.dependency.betaReachableModules.length,queryMethodCount:result.queries.length,unresolvedQueryCount:result.unresolved.length,publicTables:67,publicFunctions:50,privateFunctions:9,fixedReferenceSelectorAnnotationCount:result.referenceSelectorAnnotations.length,triggerEdges:79,grantSqlGenerated:false};
 fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 const beta=result.queries.filter(q=>q.scope==='BETA_IMPORT_GRAPH_CANDIDATE');
 console.log('EffectiveCandidateModulesInspected='+result.effective.size);console.log('ReviewedOverlayModuleCount=44');console.log('BetaImportGraphModules='+result.dependency.betaReachableModules.length);console.log('BetaPhotoNamedModules='+result.dependency.betaPhotoNamedModules.length);console.log('PolicyGatedLocalPhotoFactories='+result.dependency.policyGatedLocalFactories.length);
 console.log('QueryMethodCandidates='+result.queries.length);console.log('BetaGraphQueryMethodCandidates='+beta.length);console.log('SqlLiteralHintsNotProvenExecution='+result.hints.length);console.log('StaticUnresolvedQuerySites='+result.unresolved.length);console.log('UnresolvedBetaGraphQuerySites='+result.unresolved.filter(q=>q.scope==='BETA_IMPORT_GRAPH_CANDIDATE').length);
 console.log('PublicTableColumnWorksheets=67');console.log('PublicFunctionBodiesInspected=50');console.log('PrivateFunctionBodiesInspected=9');console.log('TriggerEdgesInspected=79');console.log('ForeignKeyDdlEdgesObserved='+result.foreignKeys.length);console.log('SequenceDdlNamesObserved='+result.sequences.length);console.log('OutsideProgramSourcesNotAnalyzed='+result.outsideProgramSources.length);
 for(const row of result.tableRows)console.log('TableEvidence='+row.relation+' Columns='+row.columns.length+' BetaQueryOperations='+(row.observedBetaQueryOperations.join(',')||'NONE_OBSERVED')+' BetaSqlHintOperations='+(row.betaSqlHintOperations.join(',')||'NONE_OBSERVED')+' InvokerBodies='+row.invokerFunctionBodyObservations.length+' DefinerBodies='+row.definerFunctionBodyObservations.length+' Flags='+(row.flags.join(',')||'NONE')+' PrivilegeDecision=UNDECIDED');
 for(const fn of result.functions)console.log('FunctionEvidence='+fn.name+' Security='+fn.securityDeclaration+' Relations='+fn.relations.length+' KnownCalls='+fn.calls.length+' RowLockFragment='+fn.rowLock+' Principal='+fn.principalClass);
 for(const q of result.unresolved)console.log('UnresolvedQuery='+q.file+':'+q.line+':'+q.column+' Scope='+q.scope+' Reasons='+(q.unresolved.join(',')||'LEXICAL_FRAGMENT_REVIEW')+' Flags='+(q.observations.flags.join(',')||'NONE'));
 console.log('UnresolvedLocationsShown='+result.unresolved.length+' of '+result.unresolved.length);console.log('ReviewFolderName='+folder);console.log('ApplicationPermissionEvidenceMetadataSHA256='+summary.sha256);console.log('BETA_APPLICATION_PERMISSION_EVIDENCE_REVIEW_PREPARED');
 console.log('Meaning=Evidence worksheet only, NOT complete/minimum privileges, approved grants or working application access.');
 console.log('ApplicationSqlPgDriverOrPriorHelperCodeExecuted=false');console.log('TypeScriptUsedForParsingAndSymbolsOnly=true');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('NewApplicationCandidateGenerated=false');console.log('GrantSqlGeneratedOrApplied=false');console.log('RuntimeLoginBusinessTriggersAndApplicationAuthorization=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
// Pinned effective-source resolver copied at authoring time; no old helper is imported.
function effectiveWriteSourceMap(p,readSource){
 readSource=readSource||read;const modules=new Map(),originalPaths=new Set(),overlayPaths=new Set(),virtual=VIRTUAL.concat(['services/betaReferenceLocks.ts']);let total=0;
 proof('SOURCE_MANIFEST_ARRAY',p&&p.bundle&&Array.isArray(p.bundle.sourceFileManifest)&&Array.isArray(p.bundle.sourceModules));
 for(const item of p.bundle.sourceFileManifest){const rel=relativeName(item.file),filename=sourcePath(rel),id=key(filename);proof('SOURCE_MANIFEST_ENTRY',!originalPaths.has(id)&&Number.isInteger(item.bytes)&&item.bytes>0&&typeof item.sha256==='string'&&/^[a-f0-9]{64}$/.test(item.sha256));originalPaths.add(id);const bytes=readSource(filename,2*1024*1024);total+=bytes.length;proof('UNCHANGED_ORIGINAL_HASH_AND_SIZE',Buffer.isBuffer(bytes)&&bytes.length===item.bytes&&hash(bytes)===item.sha256&&total<=20*1024*1024);modules.set('Backend/src/'+rel,{file:'Backend/src/'+rel,text:utf8(bytes),sha256:item.sha256,origin:'UNCHANGED_SOURCE'});}
 for(const overlay of p.bundle.sourceModules){proof('SOURCE_OVERLAY_ENTRY',overlay&&typeof overlay.file==='string'&&overlay.file.startsWith('Backend/src/')&&typeof overlay.text==='string'&&hash(overlay.text)===overlay.sha256);const rel=relativeName(overlay.file.slice('Backend/src/'.length)),id=key(sourcePath(rel));proof('SOURCE_OVERLAY_KNOWN_AND_UNIQUE',!overlayPaths.has(id)&&(modules.has(overlay.file)||virtual.includes(rel)));overlayPaths.add(id);modules.set(overlay.file,{file:overlay.file,text:overlay.text,sha256:overlay.sha256,origin:'REVIEW_OVERLAY'});}
 return modules;
}
function effectiveSourceResolverSelfTests(){
 let count=0;const originalA=Buffer.from('export const originalA = 1;\n'),originalB=Buffer.from('export const originalB = 2;\n'),overlayText='export const originalA = 3;\n',virtualText='export const virtualOnly = 4;\n';
 const entry=(file,bytes)=>({file,bytes:bytes.length,sha256:hash(bytes)}),overlay=(file,text)=>({file,text,sha256:hash(text)});
 const fixture=()=>({bundle:{sourceFileManifest:[entry('routes/a.ts',originalA),entry('routes/b.ts',originalB)],sourceModules:[overlay('Backend/src/routes/a.ts',overlayText),overlay('Backend/src/services/betaReferenceLocks.ts',virtualText)]}});
 function mockReader(filename){if(key(filename)===key(sourcePath('routes/a.ts')))return originalA;if(key(filename)===key(sourcePath('routes/b.ts')))return originalB;throw new Error('UNREVIEWED_SELF_TEST_READ');}
 function test(work,expected){const previous=checkpointCheck;let passed=false;try{work();passed=true;}catch(error){if(!['CHECKPOINT_MISMATCH','INPUT_PATH_REVIEW_REQUIRED'].includes(error.safeIssue))throw error;}finally{checkpointCheck=previous;}need(passed===expected,'SELF_TEST_FAILED');count++;}
 test(()=>{const m=effectiveWriteSourceMap(fixture(),mockReader);proof('SELF_UNCHANGED_SOURCE',m.get('Backend/src/routes/b.ts').text===utf8(originalB)&&m.get('Backend/src/routes/b.ts').origin==='UNCHANGED_SOURCE');},true);
 test(()=>{const m=effectiveWriteSourceMap(fixture(),mockReader);proof('SELF_OVERLAY_PRECEDENCE',m.get('Backend/src/routes/a.ts').text===overlayText&&m.get('Backend/src/routes/a.ts').origin==='REVIEW_OVERLAY');},true);
 test(()=>{const m=effectiveWriteSourceMap(fixture(),mockReader);proof('SELF_VIRTUAL_SOURCE',m.size===3&&m.get('Backend/src/services/betaReferenceLocks.ts').text===virtualText);},true);
 test(()=>effectiveWriteSourceMap(fixture(),()=>Buffer.from('tampered source')),false);
 test(()=>{const p=fixture();p.bundle.sourceFileManifest.push(p.bundle.sourceFileManifest[0]);effectiveWriteSourceMap(p,mockReader);},false);
 test(()=>{const p=fixture();p.bundle.sourceModules.push(p.bundle.sourceModules[0]);effectiveWriteSourceMap(p,mockReader);},false);
 test(()=>{const p=fixture();p.bundle.sourceModules.push(overlay('Backend/src/routes/unreviewed.ts','export {};'));effectiveWriteSourceMap(p,mockReader);},false);
 test(()=>{const p=fixture();p.bundle.sourceFileManifest[0].file='../unreviewed.ts';effectiveWriteSourceMap(p,mockReader);},false);
 test(()=>{const p=fixture();p.bundle.sourceFileManifest[0].bytes++;effectiveWriteSourceMap(p,mockReader);},false);
 test(()=>{const p=fixture();p.bundle.sourceModules[0].sha256='0'.repeat(64);effectiveWriteSourceMap(p,mockReader);},false);
 console.log('EffectiveSourceResolverSelfTests='+count+' PASS');
}

// Read-column candidates, not an SQL grammar or an approved SELECT plan.
const PASSED_WRITE_FOLDER='beta-runtime-write-grant-draft-2026-12-05T22-32-08-053Z-7fd564b6-5565-4c9e-87d4-d6c36038f6a0';
const PASSED_WRITE_SHA='1b341973e81ac6f0c78953795575d4f85d02f375d2853599ee76c290699b0c9a';
const CONTEXT_FIELDS=['singleton','deployment_id','deployment_scope','schema_version','synthetic_data_only','enabled','photos_enabled','created_at'];
const READ_ALIAS_STOP=new Set(['where','join','left','right','inner','outer','full','cross','on','using','set','values','returning','order','group','limit','offset','for','union','except','intersect','window','having','as','when','then','end','loop']);
let readSchema=null,readDefinitions=null,readEvents=[],readFailures=[],readBytes=0;
function proof(tag,ok){checkpoint('READ_SOURCE_'+tag,ok);}
function readReviewInputs(){
 const p=reviewCurrentEvidenceInputs();stage='PINNED_PASSED_WRITE_DRAFT';const folder=path.join(p.reviewRoot,PASSED_WRITE_FOLDER),metaPath=path.join(folder,'runtime-write-grant-draft.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(metaPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),m=json(bytes),s=json(summaryBytes);
 checkpoint('PASSED_WRITE_HASH_AND_COMPLETION',hash(bytes)===PASSED_WRITE_SHA&&m.kind==='BETA_RUNTIME_WRITE_GRANT_DRAFT_ONLY'&&m.schemaVersion===1&&m.draftHelperRevision===2&&m.installReady===false&&m.readyToApply===false&&m.grantPlanApproved===false&&m.applicationPrivilegePlanComplete===false&&m.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&m.writeColumnEvidenceSha256==='8883bbb8b53a5d8f79e972d3c46df94ffb0c9f4c8a00bc9b96085eac4a08221a'&&m.writeGrantProposals.length===63&&m.sourceShapeProofs.length===3&&m.noRuntimeWriteProposed.length===20&&m.grantSqlApplied===false&&s.kind==='BETA_RUNTIME_WRITE_GRANT_DRAFT_COMPLETE'&&s.schemaVersion===1&&s.draftHelperRevision===2&&s.file==='runtime-write-grant-draft.review.json'&&s.bytes===bytes.length&&s.sha256===PASSED_WRITE_SHA&&s.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.writeGrantProposals===63&&s.writeTargetTables===47&&s.noRuntimeWriteProposedTables===20&&s.grantSqlApplied===false);
 p.inputs.push({filename:metaPath,sha256:PASSED_WRITE_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});p.passedWrite=m;console.log('PinnedUnappliedWriteDraftAndCompletion=PASS');return p;
}
function readName(t){return !!t&&['word','identifier'].includes(t.kind)&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(t.value);}
function readRelation(tokens,index,schema,columnListAllowed){
 if(tokens[index]&&['only','lateral'].includes(tokens[index].value))index++;if(!readName(tokens[index]))return null;let name=tokens[index].value,namespace=null,end=index+1;
 if(tokens[end]&&tokens[end].value==='.'&&readName(tokens[end+1])){namespace=name;name=tokens[end+1].value;end+=2;}
 if(tokens[end]&&tokens[end].value==='('&&!columnListAllowed)return {functionSource:true,end,namespace,name};
 if((namespace===null||namespace==='public')&&schema.has(name))return {relation:'public.'+name,table:name,end,unqualified:namespace===null,columns:schema.get(name)};
 if(namespace==='private_beta'&&name==='deployment_context')return {relation:'private_beta.deployment_context',table:name,end,unqualified:false,columns:CONTEXT_FIELDS};
 return {unknownSource:true,end};
}
function readStatement(tokens,schema){
 const v=tokens.map(t=>t.value),relations=new Map(),aliases=new Map(),masked=new Set(),flags=new Set(),dml=new Set(),inserted=new Set(),sets=new Map();let unknown=false;
 function alias(name,target){if(!aliases.has(name))aliases.set(name,new Set());aliases.get(name).add(target.relation);}
 function targetAt(i,kind){const target=readRelation(tokens,i,schema,kind==='INSERT');if(!target){unknown=true;flags.add('DERIVED_OR_DYNAMIC_RELATION_REVIEW');return null;}for(let j=i;j<target.end;j++)masked.add(j);
  if(!target.relation){unknown=true;flags.add(target.functionSource?'FUNCTION_ROW_SOURCE_COLUMN_SCOPE_REVIEW':'UNKNOWN_RELATION_OR_CTE_SCOPE_REVIEW');return target;}
  relations.set(target.relation,target);alias(target.table,target);if(target.unqualified)flags.add('UNQUALIFIED_RELATION_SEARCH_PATH_REVIEW');if(kind!=='FROM'){dml.add(target.relation);if(kind==='INSERT')inserted.add(target.relation);}
  let at=target.end;if(v[at]==='as'&&readName(tokens[at+1])){masked.add(at);masked.add(at+1);alias(v[at+1],target);at+=2;}else if(readName(tokens[at])&&!READ_ALIAS_STOP.has(v[at])){masked.add(at);alias(v[at],target);at++;}
  if(kind==='INSERT'&&v[at]==='('){let depth=0;for(let j=at;j<tokens.length;j++){masked.add(j);if(v[j]==='(')depth++;else if(v[j]===')'){depth--;if(depth===0)break;}}}
  return target;
 }
 for(let i=0;i<tokens.length;i++){
  if(tokens[i].kind!=='word')continue;
  if((v[i]==='from'&&v[i-1]!=='delete')||v[i]==='join')targetAt(i+1,'FROM');
  if(v[i]==='insert'&&v[i+1]==='into')targetAt(i+2,'INSERT');
  if(v[i]==='update'&&!['for','key','do','on'].includes(v[i-1]))targetAt(i+1,'UPDATE');
  if(v[i]==='delete'&&v[i+1]==='from')targetAt(i+2,'DELETE');
  if(v[i]==='with')flags.add('CTE_SCOPES_NOT_RESOLVED');if(v[i]==='execute')flags.add('DYNAMIC_SQL_EXECUTE_NOT_ANALYZED');if(v[i]==='conflict')flags.add('CONFLICT_TARGET_AND_EXCLUDED_READ_REVIEW');
 }
 // Omit direct UPDATE left-hand identifiers; an RHS occurrence is still counted.
 for(let i=0;i<tokens.length;i++)if(v[i]==='set'&&tokens[i].kind==='word'){
  let at=i+1,finished=false;while(at<tokens.length&&!finished){let eq=-1,depth=0;const start=at;
   for(;at<tokens.length;at++){const x=v[at];if(x==='('||x==='[')depth++;else if(x===')'||x===']'){if(!depth){finished=true;break;}depth--;}if(!depth&&x==='='){eq=at;break;}if(!depth&&['where','returning','from',';'].includes(x)){finished=true;break;}}
   if(eq<0){flags.add('UPDATE_LHS_OR_BUILDER_INCOMPLETE');break;}for(let k=start;k<eq;k++)masked.add(k);at=eq+1;depth=0;
   for(;at<tokens.length;at++){const x=v[at];if(x==='('||x==='[')depth++;else if(x===')'||x===']'){if(!depth){finished=true;break;}depth--;}if(!depth&&x===','){at++;break;}if(!depth&&['where','returning','from',';'].includes(x)){finished=true;break;}}
  }
 }
 const selectCount=tokens.filter(t=>t.kind==='word'&&t.value==='select').length;if(selectCount>1)flags.add('NESTED_SELECT_SCOPES_NOT_RESOLVED');if(v.includes('__unresolved_sql__'))flags.add('FRAGMENT_HAS_UNRESOLVED_TEXT');
 for(const pair of relations)sets.set(pair[0],{columns:new Set(),wholeRowReasons:new Set(),qualifiedReferenceCount:0,unqualifiedReferenceCount:0});
 function add(relation,column,qualified){const t=relations.get(relation),s=sets.get(relation);if(t&&t.columns.includes(column)){s.columns.add(column);if(qualified)s.qualifiedReferenceCount++;else s.unqualifiedReferenceCount++;}}
 function expand(relation,reason){const t=relations.get(relation),s=sets.get(relation);if(t){t.columns.forEach(c=>s.columns.add(c));s.wholeRowReasons.add(reason);}}
 function aliasRelations(name){if(name==='excluded')return inserted.size===1?Array.from(inserted):[];const names=aliases.get(name);if(!names||names.size!==1){flags.add('UNKNOWN_OR_AMBIGUOUS_QUALIFIER_NOT_EXPANDED');return [];}return Array.from(names);}
 for(let i=0;i<tokens.length;i++){
  if(masked.has(i))continue;
  if(readName(tokens[i])&&v[i+1]==='.'&&(readName(tokens[i+2])||v[i+2]==='*')){
   if(['new','old'].includes(v[i])){masked.add(i+1);masked.add(i+2);continue;}
   if(['public','private_beta'].includes(v[i])&&readName(tokens[i+2])&&v[i+3]==='.'&&readName(tokens[i+4])){const relation=v[i]+'.'+v[i+2];if(relations.has(relation))add(relation,v[i+4],true);else flags.add('QUALIFIED_REFERENCE_OUTSIDE_KNOWN_RELATIONS');for(let k=i+1;k<=i+4;k++)masked.add(k);continue;}
   const names=aliasRelations(v[i]);for(const r of names){if(v[i+2]==='*')expand(r,'QUALIFIED_WHOLE_ROW_STAR');else add(r,v[i+2],true);}masked.add(i+1);masked.add(i+2);continue;
  }
  if(v[i]==='*'){
   if(v[i-1]==='('&&v[i-2]==='count'){flags.add('COUNT_STAR_MINIMUM_SELECT_REVIEW_NOT_WHOLE_ROW');continue;}
   if(v[i-1]==='returning'&&dml.size===1){expand(Array.from(dml)[0],'DML_RETURNING_WHOLE_ROW');continue;}
   if(['select','distinct',','].includes(v[i-1])){if(relations.size===1&&!unknown)expand(Array.from(relations.keys())[0],'SINGLE_RELATION_SELECT_STAR');else flags.add('MULTI_SCOPE_STAR_NOT_EXPANDED');}continue;
  }
  if(['to_jsonb','row_to_json'].includes(v[i])&&v[i+1]==='('&&readName(tokens[i+2])&&v[i+3]===')'){for(const r of aliasRelations(v[i+2]))expand(r,'ROW_JSON_KNOWN_ALIAS');masked.add(i+2);}
  if(!readName(tokens[i])||v[i-1]==='.'||v[i+1]==='.'||v[i-1]==='as'||v[i-1]===':'||v[i+1]==='(')continue;
  if(relations.size===1&&!unknown&&selectCount<=1&&!flags.has('CTE_SCOPES_NOT_RESOLVED'))add(Array.from(relations.keys())[0],v[i],false);
  else if(Array.from(relations.values()).some(t=>t.columns.includes(v[i])))flags.add('UNQUALIFIED_COLUMN_SCOPE_NOT_RESOLVED');
 }
 return Array.from(relations).map(pair=>{const s=sets.get(pair[0]);return {relation:pair[0],columns:Array.from(s.columns).sort(),wholeRowReasons:Array.from(s.wholeRowReasons).sort(),qualifiedReferenceCount:s.qualifiedReferenceCount,unqualifiedReferenceCount:s.unqualifiedReferenceCount,flags:Array.from(flags).sort(),meaning:'LEXICAL_READ_COLUMN_CANDIDATES_NOT_EXECUTION_OR_GRANTED_PRIVILEGES'};});
}
function readFragment(text,schema){const tokens=lex(text),out=[];let start=0;for(let i=0;i<=tokens.length;i++)if(i===tokens.length||(tokens[i].kind==='symbol'&&tokens[i].value===';')){if(i>start)out.push.apply(out,readStatement(tokens.slice(start,i),schema));start=i+1;}return out;}
function recordReadFragments(variants,origin,flags){
 need(readSchema instanceof Map,'SELF_TEST_FAILED');for(const text of variants){readBytes+=Buffer.byteLength(text,'utf8');need(readBytes<=75*1024*1024,'METADATA_LIMIT_EXCEEDED');let events;
  try{events=readFragment(text,readSchema);}catch(error){if(error.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw error;readFailures.push({origin,reason:'INCOMPLETE_SQL_FRAGMENT_NOT_PROVEN_NO_READ'});continue;}
  const observation=observeSql(text,readDefinitions);for(const event of events){need(readEvents.length<20000,'METADATA_LIMIT_EXCEEDED');readEvents.push(Object.assign({},event,{origin,fragmentSha256:hash(text),sourceExpressionFlags:unique((flags||[]).concat(origin.kind==='FUNCTION_BODY'?['PLPGSQL_VARIABLE_AND_BRANCH_SCOPE_NOT_PROVEN']:[])),knownFunctionCalls:observation.calls}));}
  if(!events.length&&observation.calls.length)readEvents.push({relation:'KNOWN_FUNCTION_CALLS_ONLY',columns:[],wholeRowReasons:[],flags:observation.flags,origin,fragmentSha256:hash(text),sourceExpressionFlags:unique((flags||[]).concat(origin.kind==='FUNCTION_BODY'?['PLPGSQL_VARIABLE_AND_BRANCH_SCOPE_NOT_PROVEN']:[])),knownFunctionCalls:observation.calls,meaning:'CALLER_EXECUTE_AND_INVOKER_DEFINER_REVIEW_NOT_TABLE_SELECT_GRANT'});
 }
}
function readColumnSelfTests(){
 const schema=new Map([['alpha',['id','x','y','active']],['beta',['id','n']]]);let count=0;function test(sql,predicate){need(predicate(readFragment(sql,schema)),'SELF_TEST_FAILED');count++;}
 test('SELECT a.x FROM public.alpha a WHERE a.id=$1;',r=>r[0].columns.join(',')==='id,x');
 test('SELECT x FROM public.alpha WHERE id=$1;',r=>r[0].columns.join(',')==='id,x');
 test('INSERT INTO public.alpha(id,x) VALUES($1,$2);',r=>r[0].columns.length===0);
 test('UPDATE public.alpha SET x=$1 WHERE id=$2;',r=>r[0].columns.join(',')==='id');
 test('UPDATE public.alpha SET x=x+1 WHERE id=$1;',r=>r[0].columns.join(',')==='id,x');
 test('INSERT INTO public.alpha(id,x) VALUES($1,$2) RETURNING *;',r=>r[0].columns.length===4&&r[0].wholeRowReasons.includes('DML_RETURNING_WHOLE_ROW'));
 test('SELECT a.* FROM public.alpha a;',r=>r[0].columns.length===4);
 test('SELECT * FROM public.alpha;',r=>r[0].columns.length===4);
 test('SELECT COUNT(*) FROM public.alpha;',r=>r[0].columns.length===0&&r[0].flags.includes('COUNT_STAR_MINIMUM_SELECT_REVIEW_NOT_WHOLE_ROW'));
 test('SELECT to_jsonb(a) FROM public.alpha a;',r=>r[0].columns.length===4&&r[0].wholeRowReasons.includes('ROW_JSON_KNOWN_ALIAS'));
 test('SELECT row_to_json(a) FROM public.alpha a;',r=>r[0].columns.length===4);
 test('DELETE FROM public.alpha WHERE id=$1;',r=>r[0].columns.join(',')==='id');
 test('SELECT a.id,b.n FROM public.alpha a JOIN public.beta b ON b.id=a.id;',r=>r.find(x=>x.relation==='public.alpha').columns.join(',')==='id'&&r.find(x=>x.relation==='public.beta').columns.join(',')==='id,n');
 test('SELECT * FROM public.alpha a JOIN public.beta b ON b.id=a.id;',r=>r.every(x=>x.flags.includes('MULTI_SCOPE_STAR_NOT_EXPANDED')));
 test('SELECT id FROM public.alpha a JOIN public.beta b ON b.id=a.id;',r=>r.every(x=>x.flags.includes('UNQUALIFIED_COLUMN_SCOPE_NOT_RESOLVED')));
 test('INSERT INTO public.alpha(id,x) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET x=EXCLUDED.x;',r=>r[0].columns.includes('x')&&r[0].flags.includes('CONFLICT_TARGET_AND_EXCLUDED_READ_REVIEW'));
 test('SELECT a.x FROM public.alpha a FOR SHARE;',r=>r[0].columns.join(',')==='x');
 test("SELECT 'public.alpha.x'; -- FROM public.alpha\n",r=>r.length===0);
 test('SELECT NEW.x FROM public.alpha;',r=>r[0].columns.length===0);
 test('SELECT public.alpha.x FROM public.alpha;',r=>r[0].columns.join(',')==='x');
 test('SELECT a.x AS y FROM public.alpha a;',r=>r[0].columns.join(',')==='x');
 test('SELECT a.id FROM public.alpha a; SELECT b.n FROM public.beta b;',r=>r.length===2&&r[0].columns.join(',')==='id'&&r[1].columns.join(',')==='n');
 test('WITH alpha AS(SELECT 1) SELECT id FROM alpha;',r=>r[0].flags.includes('CTE_SCOPES_NOT_RESOLVED')&&r[0].columns.length===0);
 test('SELECT a.x FROM public.alpha a JOIN public.beta a ON true;',r=>r.every(x=>x.columns.length===0&&x.flags.includes('UNKNOWN_OR_AMBIGUOUS_QUALIFIER_NOT_EXPANDED')));
 test('SELECT __UNRESOLVED_SQL__ FROM public.alpha;',r=>r[0].columns.length===0&&r[0].flags.includes('FRAGMENT_HAS_UNRESOLVED_TEXT'));
 console.log('ReadColumnLexicalSelfTests='+count+' PASS');sqlBytesInspected=0;
}
function readReviewRows(result){const rows=[];for(const table of result.tableRows){const events=readEvents.filter(e=>e.relation===table.relation),columns=events=>unique(events.reduce((a,e)=>a.concat(e.columns),[])),query=events.filter(e=>e.origin.kind==='QUERY'&&e.origin.scope==='BETA_IMPORT_GRAPH_CANDIDATE'),invoker=events.filter(e=>e.origin.kind==='FUNCTION_BODY'&&e.origin.security!=='DEFINER'),definer=events.filter(e=>e.origin.kind==='FUNCTION_BODY'&&e.origin.security==='DEFINER'),hints=events.filter(e=>e.origin.kind==='SQL_LITERAL_HINT'||e.origin.kind==='SQL_TEMPLATE_HINT');const flags=unique(events.reduce((a,e)=>a.concat(e.flags,e.sourceExpressionFlags),[]));if(PHOTO_TABLES.has(table.relation.slice(7)))flags.push('DEFERRED_PHOTO_NOT_APPROVED');const all=columns(events);if(all.some(c=>/password|credential|secret|token/.test(c)))flags.push('SECURITY_SENSITIVE_READ_NEEDS_EXPLICIT_REVIEW');rows.push({relation:table.relation,schemaColumns:table.columns,queryColumnCandidates:columns(query),invokerColumnCandidates:columns(invoker),separateDefinerOwnerColumnCandidates:columns(definer),literalHintColumnCandidates:columns(hints),eventCount:events.length,eventIndexes:events.map(e=>readEvents.indexOf(e)),wholeRowReasons:unique(events.reduce((a,e)=>a.concat(e.wholeRowReasons),[])),flags:unique(flags),grantDecision:'UNDECIDED_NOT_A_SELECT_GRANT'});}return rows;}
function publishReadReview(p,result){
 stage='READ_POPULATION_RECONCILIATION';checkpoint('READ_CURRENT_44_POPULATION',result.effective.size===114&&result.dependency.betaReachableModules.length===93&&result.queries.length===532&&result.functions.length===59&&result.tableRows.length===67&&result.unresolved.length===26);const rows=readReviewRows(result),functionCalls=unique(readEvents.reduce((a,e)=>a.concat(e.knownFunctionCalls),[]));stage='READ_FINAL_INPUT_RECHECK';recheck(p);
 const report={kind:'BETA_APPLICATION_READ_COLUMN_REVIEW_ONLY',schemaVersion:1,installReady:false,grantPlanApproved:false,minimumPrivilegesProven:false,currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,readColumnCandidateRows:rows,lexicalReadEvents:readEvents,lexicallyIncompleteFragments:readFailures,knownFunctionCallNames:functionCalls,staticUnresolvedQuerySites:result.unresolved.map(q=>({file:q.file,line:q.line,column:q.column,reasons:q.unresolved,flags:q.observations.flags})),triggerDependencies:result.triggerDependencies,lexicalLimitations:['Not a PostgreSQL grammar, alias/CTE/derived-table/subquery scope resolver, authorization proof or complete SELECT plan.','Only simple single-relation bare identifiers are attributed; ambiguous bare identifiers are not expanded.','INSERT target lists and direct UPDATE left-hand fields are masked; RHS/predicate/RETURNING candidates are separate observations.','Qualified stars and recognized row-to-JSON aliases expand only their known schema column lists; ambiguous/multi-scope stars are not expanded.','COUNT(*) is flagged for minimum SELECT review, not expanded to all columns.','PL/pgSQL variables and branch execution, defaults/sequences/constraints/cascades/RLS/search paths and effective privileges remain review items.','Hints, outside-beta sources, deferred photos and definer-owner reads never automatically become runtime privileges.','Known routine calls are separate EXECUTE/invoker/definer review candidates, not approved function grants.','Every candidate still requires source/feature reconciliation; presence or absence is not a permission proof.'],rawSqlSourceParameterValuesRecordsOrCredentialsIncluded:false,applicationOrSqlCodeExecuted:false,databaseOrNetworkConnected:false,envOrCertificateFilesRead:false,sourceModified:false,grantSqlGenerated:false,createdAt:new Date().toISOString()};
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const rel=path.win32.relative(ROOT,p.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-application-read-columns-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'application-read-columns.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_APPLICATION_READ_COLUMN_REVIEW_COMPLETE',schemaVersion:1,installReady:false,grantPlanApproved:false,file:'application-read-columns.review.json',bytes:bytes.length,sha256:hash(bytes),currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,draftModuleCount:44,effectiveModuleCount:114,publicTableRows:67,functionsInspected:59,queryMethodCandidates:532,readEvents:readEvents.length,lexicallyIncompleteFragments:readFailures.length,unresolvedQueriesRetained:26,grantSqlGenerated:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('CurrentQuerySchemaAndFunctionPopulationReconciled=PASS');console.log('LexicalReadEvents='+readEvents.length);console.log('LexicallyIncompleteReadFragments='+readFailures.length);console.log('StaticUnresolvedQuerySitesRetained=26');
 for(const row of rows)console.log('ReadColumns='+row.relation+' Query='+(row.queryColumnCandidates.join(',')||'NONE_IDENTIFIED')+' Invoker='+(row.invokerColumnCandidates.join(',')||'NONE_IDENTIFIED')+' DefinerOwner='+(row.separateDefinerOwnerColumnCandidates.join(',')||'NONE_IDENTIFIED')+' Hints='+(row.literalHintColumnCandidates.join(',')||'NONE_IDENTIFIED')+' WholeRow='+(row.wholeRowReasons.join(',')||'NONE')+' Events='+row.eventCount+' Flags='+(row.flags.join(',')||'NONE')+' Decision=UNDECIDED');
 for(const name of functionCalls)console.log('KnownRoutineReference='+name+' Meaning=NOT_EXECUTE_APPROVAL');for(const e of readFailures){const o=e.origin;console.log('IncompleteReadFragment='+o.kind+' '+(o.function||(o.file+':'+o.line+':'+o.column))+' Meaning='+e.reason);}
 console.log('ReviewFolderName='+folder);console.log('ApplicationReadColumnsMetadataSHA256='+summary.sha256);console.log('BETA_APPLICATION_READ_COLUMN_REVIEW_PREPARED');console.log('Meaning=Read-column candidates only, NOT complete permissions or approved SELECT/function grants.');console.log('InsertAndUpdateTargetColumnsDoNotAutomaticallyBecomeReads=true');console.log('CountStarDoesNotAutomaticallyExpandToEveryColumn=true');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationSqlPgDriverOrPriorHelperProgramsExecuted=false');console.log('GrantSqlGeneratedOrApplied=false');console.log('RealRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
function main(){need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--review-local-only','EXPLICIT_MODE_REQUIRED');console.log('BETA APPLICATION READ COLUMN REVIEW: pinned candidate and unapplied write draft; query, hint, invoker and definer reads remain separate.');console.log('ReadColumnReviewRevision=1_PINNED_44_MODULE_READ_CANDIDATES_ONLY');const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');stage='READ_LEXICAL_SELF_TESTS';readColumnSelfTests();evidenceSelfTests(ts);referenceEvidenceSelfTests();effectiveSourceResolverSelfTests();const p=readReviewInputs();stage='READ_EFFECTIVE_SOURCE_CHECK';const all=effectiveWriteSourceMap(p);checkpoint('SAME_114_EFFECTIVE_SOURCE_FILES',all.size===114);stage='READ_SOURCE_ANALYSIS';const result=analyze(ts,p);publishReadReview(p,result);}
try{main();}catch(e){process.exitCode=1;console.error('BETA_APPLICATION_READ_COLUMN_REVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_READ_COLUMN_REVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(lastQueryLocation)console.error('QueryLocation='+lastQueryLocation.file+':'+lastQueryLocation.line+':'+lastQueryLocation.column);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, credentials, source snippets or review JSON.');}
