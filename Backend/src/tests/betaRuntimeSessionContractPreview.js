/**
 * Beta Runtime Session Contract Preview -- LOCAL REVIEW ONLY.
 * Windows: node betaRuntimeSessionContractPreview.js --prepare-review-only
 * Reads pinned review/source data and writes two new private metadata files.
 * No PostgreSQL/network mode, environment-file/certificate access or SQL execution.
 * Selected deployment-scope source is executed ONLY with mocked imports/query rows.
 * Local branch, pool/TLS factory, old SQL and 119 prior proposals remain unchanged.
 * New scope attestation and one role/database default are DRAFTS, NOT INSTALLED.
 * Fresh real login, native defaults, provider sessions and business auth remain untested.
 * Inherited helper utilities are copied at AUTHORING TIME, not imported at runtime.
 * Stop on mismatch. Never edit expected hashes or widen privileges to force a pass.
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

const EXPLICIT_WRITE_POLICY_TEXT="backup_request_dispatch|INSERT|assigned_at,assigned_officer_id,assigned_unit_id,change_reason,eta_minutes,eta_recorded_at,recorded_at,request_id,updated_by_officer_id,version\nbackup_request_dispatch|UPDATE|assigned_at,assigned_officer_id,assigned_unit_id,change_reason,eta_minutes,eta_recorded_at,recorded_at,updated_by_officer_id,version\nbackup_request_messages|INSERT|backup_request_id,message_text,sender_officer_id,sent_at\nbackup_request_submissions|INSERT|backup_request_id,officer_id,request_payload,submission_id\nbackup_requests|INSERT|assigned_unit,client_created_at,eta_minutes,latitude,longitude,notes,officer_id,received_at,requested_at,severity,status\nbackup_requests|UPDATE|assigned_unit,eta_minutes,responder_latitude,responder_longitude,status,updated_at\ncitation_review_events|INSERT|command_id,expected_version,officer_id,previous_status,public_response,review_id,status,version\ncitation_review_requests|INSERT|citation_id,citizen_id,id,reason,submission_id\ncitations|INSERT|amount_assessed,amount_outstanding,citation_number,created_at,currency,issue_type,issued_at,notes,status,traffic_stop_id,updated_at,violation_code\ncitations|UPDATE|amount_outstanding,status,updated_at\ncitizen_accounts|INSERT|active,created_at,credential_version,display_name,email,id,password_hash,profile_version,registration_reference,updated_at\ncitizen_accounts|UPDATE|display_name,password_hash\ncitizen_password_change_intents|INSERT|citizen_id,expected_credential_version,expires_at,intent_id\ncitizen_password_change_intents|UPDATE|state\ncitizen_profile_change_receipts|INSERT|citizen_id,command_id,expected_version,outcome,profile_updated_at,requested_display_name,resulting_version\ncitizen_report_status_events|INSERT|event_kind,previous_status,recorded_status,report_id\ncitizen_report_submissions|INSERT|citizen_id,report_id,request_payload,response_body,response_status,submission_id\ncitizen_report_thread_messages|INSERT|client_command_id,message_text,sender_citizen_id,sender_kind,sender_officer_id,thread_id\ncitizen_report_threads|INSERT|citizen_id,id,report_id,starter_command_id\ncitizen_reports|INSERT|category,citizen_user_id,created_at,description,latitude,location_text,longitude,report_number,status,updated_at\ncitizen_update_events|INSERT|citizen_id,help_dispatch_version,help_request_id,kind,previous_status,recorded_status,report_event_id,report_message_id,review_request_id,review_version\ncitizen_update_seen|INSERT|citizen_id,update_id\ndispatch_alert_acknowledgements|INSERT|alert_id,officer_id\ndispatch_request_alerts|INSERT|request_id,request_kind\nhelp_request_dispatch|INSERT|assigned_officer_id,assigned_unit_id,assignment_reason,eta_minutes,eta_recorded_at,recorded_at,request_id,updated_by_officer_id,version\nhelp_request_dispatch|UPDATE|assigned_officer_id,assigned_unit_id,assignment_reason,eta_minutes,eta_recorded_at,recorded_at,updated_by_officer_id,version\nhelp_requests|INSERT|assigned_unit_id,citizen_user_id,created_at,description,latitude,location_text,longitude,request_number,request_type,status,updated_at,urgency_level\nhelp_requests|UPDATE|status,updated_at\nincident_accident_history|INSERT|after_data,before_data,change_reason,edited_by_officer_id,event_type,incident_id,new_version,previous_version\nincident_accident_scenes|INSERT|incident_id,road_name,weather_code,road_condition_code,lighting_code,vehicle_count,injured_count,fatality_count,circumstances,scene_notes,location_source,scene_location_text,scene_latitude,scene_longitude,scene_accuracy_meters,device_reported_at,previous_incident_version,created_by_officer_id,updated_by_officer_id,last_change_reason\nincident_accident_scenes|UPDATE|road_name,weather_code,road_condition_code,lighting_code,vehicle_count,injured_count,fatality_count,circumstances,scene_notes,location_source,scene_location_text,scene_latitude,scene_longitude,scene_accuracy_meters,device_reported_at,previous_incident_version,updated_by_officer_id,last_change_reason\nincident_accident_submissions|INSERT|incident_id,normalized_payload,officer_id,operation,response_payload,response_status,submission_id\nincident_assignments|INSERT|assigned_by_officer_id,assignment_reason,incident_id,officer_id\nincident_assignments|UPDATE|revocation_reason,revoked_at,revoked_by_officer_id\nincident_edit_history|INSERT|after_data,before_data,change_reason,change_type,edited_by_officer_id,incident_id,linked_party_id,new_version,previous_version\nincident_parties|INSERT|created_at,id,incident_id,notes,person_id,role\nincident_parties|UPDATE|notes,role\nincident_parties|DELETE|\nincident_status_history|INSERT|created_at,incident_id,rejection_reason,review_notes,status,updated_by_officer_id\nincident_submissions|INSERT|incident_id,officer_id,request_payload,result_payload,submission_id\nincidents|INSERT|created_at,description,incident_number,incident_type,latitude,location_text,longitude,occurred_at,reported_by_officer_id,status,title,updated_at\nincidents|UPDATE|description,location_text,rejection_reason,review_notes,row_version,status,title,updated_at,updated_by_officer_id\nofficer_profile_history|INSERT|after_data,before_data,change_reason,edited_by_officer_id,new_version,officer_id,previous_version\nofficers|UPDATE|badge_number,division,first_name,last_name,profile_version,rank,updated_at\npayment_transactions|INSERT|amount,citation_id,citizen_user_id,created_at,currency,is_simulated,paid_at,payment_method,provider_reference,status,submission_id,updated_at\nperson_submissions|INSERT|officer_id,person_id,request_payload,result_payload,submission_id\npersons|INSERT|address_line,city,country,created_at,date_of_birth,driver_license_number,first_name,gender,last_name,middle_name,national_id_number,primary_phone,region,tin,updated_at\nstaff_extra_shift_history|INSERT|acted_by_officer_id,after_data,before_data,event_type,new_version,previous_version,reason,request_id\nstaff_extra_shift_requests|INSERT|available_from,available_until,officer_id,operating_region_id,region_version,request_reason\nstaff_extra_shift_requests|UPDATE|allocated_assignment_id,allocated_shift_id,decided_by_officer_id,decision_reason,row_version,status,withdrawal_reason,withdrawn_by_officer_id\nstaff_extra_shift_submissions|INSERT|operation,request_id,request_payload,result_payload,submission_id,submitted_by_officer_id\nstaff_shift_assignments|INSERT|assigned_by_officer_id,assignment_reason,officer_id,shift_id\nstaff_shift_assignments|UPDATE|revocation_reason,revoked_at,revoked_by_officer_id\nstaff_shift_history|INSERT|acted_by_officer_id,after_data,assignment_id,before_data,event_type,new_version,officer_id,previous_version,reason,shift_id\nstaff_shift_submissions|INSERT|officer_id,request_payload,result_payload,shift_id,submission_id\nstaff_shifts|INSERT|created_by_officer_id,division,ends_at,location_text,notes,operating_region_id,region_version,starts_at,title,updated_by_officer_id\nstaff_shifts|UPDATE|cancellation_reason,cancelled_at,cancelled_by_officer_id,row_version,status,updated_at,updated_by_officer_id\ntraffic_stop_submissions|INSERT|officer_id,request_payload,submission_id\ntraffic_stop_submissions|UPDATE|result_payload\ntraffic_stops|INSERT|created_at,driver_person_id,latitude,location_text,longitude,officer_id,status,stop_completed_at,stop_number,stop_reason,stop_started_at,updated_at\nvehicle_create_submissions|INSERT|officer_id,operation,request_payload,response_status,result_payload,submission_id,vehicle_id\nvehicle_record_history|INSERT|actor_officer_id,after_data,before_data,change_reason,vehicle_id\nvehicle_records|INSERT|color,created_by_officer_id,creation_reason,make,model,model_year,registration_country_code,registration_jurisdiction,registration_plate,vin_or_chassis_number\n";
const INERT_SCENE_FIXTURE="const sceneColumns = ['road_name','weather_code','road_condition_code','lighting_code',\n  'vehicle_count','injured_count','fatality_count','circumstances','scene_notes',\n  'location_source','scene_location_text','scene_latitude','scene_longitude',\n  'scene_accuracy_meters','device_reported_at'];\n\nasync function inertScene(c:any,old:any,b:any,incidentId:any,actorId:any){\n    const values = sceneValues(b.scene);\n    let savedScene: Row;\n    if (old) {\n      const assignments = sceneColumns.map((name, i) => `${name}=$${i + 2}`).join(',');\n      const saved = await c.query(`UPDATE public.incident_accident_scenes SET ${assignments},\n        previous_incident_version=$17,updated_by_officer_id=$18,last_change_reason=$19\n        WHERE incident_id=$1 RETURNING *`, [incidentId,...values,b.expectedVersion,actorId,b.changeReason]);\n      savedScene = saved.rows[0];\n    } else {\n      const fields = ['incident_id',...sceneColumns,'previous_incident_version',\n        'created_by_officer_id','updated_by_officer_id','last_change_reason'];\n      const args = [incidentId,...values,b.expectedVersion,actorId,actorId,b.changeReason];\n      const saved = await c.query(`INSERT INTO public.incident_accident_scenes (${fields.join(',')})\n        VALUES (${args.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING *`, args);\n      savedScene = saved.rows[0];\n    }\n\n}\n";
const INERT_STAFF_FIXTURE="function columns(alias: string) {\n  // Alias is an internal constant, never user input.\n  return ['id', 'police_id', 'role', 'first_name', 'last_name', 'badge_number',\n    'rank', 'division', 'profile_version', 'created_at', 'updated_at']\n    .map(column => `${alias}.${column}`).join(', ');\n}\n\nasync function inertStaff(client:any,input:any,officerId:any,nextValue:any){\n    const updated = await client.query(\n      `UPDATE officers o SET first_name = $1, last_name = $2, badge_number = $3,\n       rank = $4, division = $5, updated_at = NOW(), profile_version = profile_version + 1\n       WHERE o.id = $6 AND o.profile_version = $7 RETURNING ${columns('o')}`,\n      [nextValue('first_name'), nextValue('last_name'), nextValue('badge_number'),\n        nextValue('rank'), nextValue('division'), officerId, input.expectedVersion]);\n\n}\n";

// Explicit WRITE-side proposal only. No driver, execution mode or installer exists.
const WRITE_COLUMN_FOLDER='beta-application-write-columns-2026-12-05T22-11-44-448Z-f9e6f6dd-5217-4af3-9315-67e1b4d6399c';
const WRITE_COLUMN_SHA='8883bbb8b53a5d8f79e972d3c46df94ffb0c9f4c8a00bc9b96085eac4a08221a';
const SCENE_FIELD_NAMES=Object.freeze(['road_name','weather_code','road_condition_code','lighting_code','vehicle_count','injured_count','fatality_count','circumstances','scene_notes','location_source','scene_location_text','scene_latitude','scene_longitude','scene_accuracy_meters','device_reported_at']);
const STAFF_UPDATE_FIELDS=Object.freeze(['first_name','last_name','badge_number','rank','division','updated_at','profile_version']);
const STAFF_RETURN_FIELDS=Object.freeze(['id','police_id','role','first_name','last_name','badge_number','rank','division','profile_version','created_at','updated_at']);
const CORE_FUNCTION_WRITE_TARGETS=Object.freeze({
 'public.seed_citation_review_submission_event':'public.citation_review_events|INSERT',
 'public.capture_citizen_report_status_event':'public.citizen_report_status_events|INSERT',
 'public.capture_citizen_help_update':'public.citizen_update_events|INSERT',
 'public.capture_citizen_dispatch_update':'public.citizen_update_events|INSERT',
 'public.capture_citizen_report_update':'public.citizen_update_events|INSERT',
 'public.capture_citizen_review_update':'public.citizen_update_events|INSERT',
 'public.capture_citizen_report_admin_reply_update':'public.citizen_update_events|INSERT',
 'public.capture_dispatch_request_alert':'public.dispatch_request_alerts|INSERT',
 'public.guard_incident_accident_scene':'public.incidents|UPDATE',
 'public.audit_incident_accident_scene':'public.incident_accident_history|INSERT',
 'public.audit_vehicle_demo_insert':'public.vehicle_record_history|INSERT'
});
const DEFERRED_PHOTO_WRITERS=new Set(['public.guard_accident_photo_attachment','public.audit_accident_photo_attachment']);
function compactSource(s){return s.replace(/\s+/g,'');}
function compactSql(s){return s.replace(/\s+/g,' ').trim();}
function proof(tag,ok){checkpoint('WRITE_BUILDER_'+tag,ok);}
function oneVariable(ts,sf,name){const all=nodes(ts,sf,n=>ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.name.text===name);proof('ONE_VARIABLE_'+name,all.length===1&&all[0].initializer&&ts.isVariableDeclarationList(all[0].parent)&&(all[0].parent.flags&ts.NodeFlags.Const)!==0);return all[0];}
function identifierUses(ts,sf,name,count){proof('BOUNDED_IDENTIFIER_USES_'+name,nodes(ts,sf,n=>ts.isIdentifier(n)&&n.text===name).length===count);}
function stringArray(ts,n,values){return ts.isArrayLiteralExpression(n)&&n.elements.length===values.length&&n.elements.every((v,i)=>ts.isStringLiteralLike(v)&&v.text===values[i]);}
function queryTemplates(ts,sf,head){return nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query'&&n.arguments.length===2&&ts.isTemplateExpression(n.arguments[0])&&compactSql(n.arguments[0].head.text)===head);}
function templateLayout(ts,sf,n,head,expressions,tails){return ts.isTemplateExpression(n)&&compactSql(n.head.text)===head&&n.templateSpans.length===expressions.length&&n.templateSpans.every((s,i)=>compactSource(s.expression.getText(sf))===compactSource(expressions[i])&&compactSql(s.literal.text)===tails[i]);}
function siteLocation(sf,n,file){const pos=sf.getLineAndCharacterOfPosition(n.getStart(sf));return {file,line:pos.line+1,column:pos.character+1};}
function sceneBuilderProof(ts,text){
 const file='routes/accidentSceneRoutes.ts',sf=parsed(ts,file,text),scene=oneVariable(ts,sf,'sceneColumns'),assignments=oneVariable(ts,sf,'assignments'),fields=oneVariable(ts,sf,'fields'),args=oneVariable(ts,sf,'args');
 proof('SCENE_FIXED_FIFTEEN_COLUMNS',stringArray(ts,scene.initializer,SCENE_FIELD_NAMES));identifierUses(ts,sf,'sceneColumns',3);identifierUses(ts,sf,'assignments',2);identifierUses(ts,sf,'fields',2);identifierUses(ts,sf,'args',3);
 proof('SCENE_BOUND_ASSIGNMENT_BUILDER',compactSource(assignments.initializer.getText(sf))===compactSource("sceneColumns.map((name, i) => `${name}=$${i + 2}`).join(',')"));
 proof('SCENE_BOUND_INSERT_FIELD_LIST',compactSource(fields.initializer.getText(sf))===compactSource("['incident_id',...sceneColumns,'previous_incident_version','created_by_officer_id','updated_by_officer_id','last_change_reason']"));
 proof('SCENE_BOUND_ARGUMENT_LIST',compactSource(args.initializer.getText(sf))===compactSource('[incidentId,...values,b.expectedVersion,actorId,actorId,b.changeReason]'));
 const updates=queryTemplates(ts,sf,'UPDATE public.incident_accident_scenes SET'),inserts=queryTemplates(ts,sf,'INSERT INTO public.incident_accident_scenes (');proof('ONE_SCENE_INSERT_AND_UPDATE',updates.length===1&&inserts.length===1);
 const update=updates[0],insert=inserts[0];proof('SCENE_UPDATE_TEMPLATE',templateLayout(ts,sf,update.arguments[0],'UPDATE public.incident_accident_scenes SET',['assignments'],[', previous_incident_version=$17,updated_by_officer_id=$18,last_change_reason=$19 WHERE incident_id=$1 RETURNING *']));
 proof('SCENE_UPDATE_BINDINGS',update.expression.expression.getText(sf)==='c'&&compactSource(update.arguments[1].getText(sf))===compactSource('[incidentId,...values,b.expectedVersion,actorId,b.changeReason]'));
 proof('SCENE_INSERT_TEMPLATE',templateLayout(ts,sf,insert.arguments[0],'INSERT INTO public.incident_accident_scenes (',["fields.join(',')","args.map((_, i) => '$' + (i + 1)).join(',')"],[') VALUES (',') RETURNING *']));proof('SCENE_INSERT_BINDINGS',insert.expression.expression.getText(sf)==='c'&&insert.arguments[1].getText(sf)==='args');
 return [{relation:'public.incident_accident_scenes',operation:'UPDATE',columns:SCENE_FIELD_NAMES.concat(['previous_incident_version','updated_by_officer_id','last_change_reason']),site:siteLocation(sf,update,file),scope:'EXACT_BOUNDED_COLUMN_BUILDER_AND_FIXED_SUFFIX_NOT_RUNTIME_AUTH_PROOF'},{relation:'public.incident_accident_scenes',operation:'INSERT',columns:['incident_id'].concat(SCENE_FIELD_NAMES,['previous_incident_version','created_by_officer_id','updated_by_officer_id','last_change_reason']),site:siteLocation(sf,insert,file),scope:'EXACT_BOUNDED_COLUMN_BUILDER_AND_FIXED_SUFFIX_NOT_RUNTIME_AUTH_PROOF'}];
}
function staffBuilderProof(ts,text,schema){
 const file='routes/staffRoutes.ts',sf=parsed(ts,file,text),fn=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text==='columns'&&n.body);proof('ONE_STAFF_PROJECTION_FUNCTION',fn.length===1);const f=fn[0];
 const declarations=nodes(ts,sf,n=>(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isFunctionDeclaration(n))&&n.name&&ts.isIdentifier(n.name)&&n.name.text==='columns');proof('NO_STAFF_PROJECTION_SHADOW_BINDINGS',declarations.length===1);
 proof('STAFF_PROJECTION_FUNCTION_BOUNDARY',f.parameters.length===1&&ts.isIdentifier(f.parameters[0].name)&&f.parameters[0].name.text==='alias'&&f.body.statements.length===1&&ts.isReturnStatement(f.body.statements[0]));
 const ret=f.body.statements[0].expression;proof('STAFF_FIXED_RETURN_PROJECTION',ret&&compactSource(ret.getText(sf))===compactSource("['id', 'police_id', 'role', 'first_name', 'last_name', 'badge_number','rank', 'division', 'profile_version', 'created_at', 'updated_at'].map(column => `${alias}.${column}`).join(', ')"));
 const expected='UPDATE officers o SET first_name = $1, last_name = $2, badge_number = $3, rank = $4, division = $5, updated_at = NOW(), profile_version = profile_version + 1 WHERE o.id = $6 AND o.profile_version = $7 RETURNING';
 const list=queryTemplates(ts,sf,expected);proof('ONE_STAFF_UPDATE_TEMPLATE',list.length===1);const call=list[0];proof('STAFF_ONLY_RETURNING_IS_DYNAMIC',templateLayout(ts,sf,call.arguments[0],expected,["columns('o')"],['']));
 proof('STAFF_PARAMETER_EXPRESSIONS_UNCHANGED',call.expression.expression.getText(sf)==='client'&&compactSource(call.arguments[1].getText(sf))===compactSource("[nextValue('first_name'), nextValue('last_name'), nextValue('badge_number'),nextValue('rank'), nextValue('division'), officerId, input.expectedVersion]"));
 const events=lexicalWriteEvents(call.arguments[0].head.text,schema);proof('STAFF_TARGET_COLUMNS_IN_FIXED_HEAD',events.length===1&&events[0].relation==='public.officers'&&events[0].operation==='UPDATE'&&sameData(events[0].columns,unique(STAFF_UPDATE_FIELDS))&&!events[0].flags.some(x=>/UNRESOLVED|INCOMPLETE|NOT_IN_TARGET/.test(x)));
 proof('STAFF_NO_PROTECTED_IDENTITY_UPDATE',!events[0].columns.some(c=>['id','police_id','role','password_hash','created_at'].includes(c)));
 return {relation:'public.officers',operation:'UPDATE',columns:STAFF_UPDATE_FIELDS.slice(),returnProjection:STAFF_RETURN_FIELDS.slice(),site:siteLocation(sf,call,file),scope:'FIXED_SET_LIST_DYNAMIC_FIXED_RETURN_PROJECTION_ONLY_NOT_GRANT_APPROVAL'};
}
function builderProofSelfTests(ts){
 let count=0;function test(work,expected){const previous=checkpointCheck;let passed=false;try{work();passed=true;}catch(error){if(error.safeIssue!=='CHECKPOINT_MISMATCH')throw error;}finally{checkpointCheck=previous;}need(passed===expected,'SELF_TEST_FAILED');count++;}
 const schema=new Map([['officers',STAFF_RETURN_FIELDS.concat(['password_hash'])]]);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE),true);test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE,schema),true);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE.replace("'road_name'","'role'")),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE+'\nsceneColumns.push("role");'),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE.replace(".join(',')",".join(';')")),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE.replace('i + 2','i + 3')),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE.replace("'created_by_officer_id'","'password_hash'")),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE+'\nfields.sort();'),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE+'\nargs.push(1);'),false);
 test(()=>sceneBuilderProof(ts,INERT_SCENE_FIXTURE.replace('previous_incident_version=$17','incident_version=$17')),false);
 test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE.replace('first_name = $1','role = $1'),schema),false);
 test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE.replace('WHERE o.id = $6','WHERE TRUE OR o.id = $6'),schema),false);
 test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE.replace("columns('o')","columns(input.alias)"),schema),false);
 test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE+'\nfunction unreviewed(columns:any){}',schema),false);
 test(()=>staffBuilderProof(ts,INERT_STAFF_FIXTURE.replace("'profile_version', 'created_at'","'password_hash', 'created_at'"),schema),false);
 console.log('BoundedWriteBuilderAstRegressionSelfTests='+count+' PASS');
}
function pinnedWriteColumnInputs(){
 const p=reviewCurrentEvidenceInputs();stage='PINNED_WRITE_COLUMN_EVIDENCE';const folder=path.join(p.reviewRoot,WRITE_COLUMN_FOLDER),metaPath=path.join(folder,'application-write-columns.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(metaPath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),m=json(bytes),s=json(summaryBytes);
 checkpoint('WRITE_COLUMN_HASH_AND_COMPLETION',hash(bytes)===WRITE_COLUMN_SHA&&m.kind==='BETA_APPLICATION_WRITE_COLUMN_REVIEW_ONLY'&&m.schemaVersion===1&&m.installReady===false&&m.grantPlanApproved===false&&m.minimumPrivilegesProven===false&&m.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&m.permissionEvidenceSha256==='8970c1543ed9a01b1696e0570a0f9da861c1f5d12c4570c3f27d99dde1d7c76b'&&s.kind==='BETA_APPLICATION_WRITE_COLUMN_REVIEW_COMPLETE'&&s.schemaVersion===1&&s.file==='application-write-columns.review.json'&&s.bytes===bytes.length&&s.sha256===WRITE_COLUMN_SHA&&s.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.permissionEvidenceSha256===m.permissionEvidenceSha256&&s.draftModuleCount===44&&s.effectiveModuleCount===114&&s.publicTables===67&&s.functionsInspected===59&&s.queryMethodCandidates===532&&s.writeEvents===185&&s.writeCandidateRows===69&&s.incompleteWriteEvents===6&&s.lexicallyIncompleteFragments===0&&s.literalColumnListCandidates===4&&s.unresolvedQuerySitesRetained===26&&s.grantSqlGenerated===false);
 checkpoint('WRITE_COLUMN_SOURCE_BINDING',sameData(m.draftModuleHashes,p.bundle.sourceModules.map(x=>({file:x.file,sha256:x.sha256})))&&m.lexicalWriteEvents.length===185&&m.writeColumnCandidateRows.length===69&&m.unclassifiedOrIncompleteWriteEventIndexes.length===6&&m.lexicallyIncompleteFragments.length===0&&m.staticUnresolvedQuerySites.length===26&&m.grantSqlGenerated===false&&m.applicationOrSqlCodeExecuted===false);
 p.inputs.push({filename:metaPath,sha256:WRITE_COLUMN_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});p.writeColumns=m;console.log('PinnedWriteColumnEvidenceAndCompletion=PASS');return p;
}
function explicitWritePolicy(schema){
 const rows=[],seen=new Set();for(const line of EXPLICIT_WRITE_POLICY_TEXT.trim().split('\n')){const parts=line.split('|'),table=parts[0],operation=parts[1],columns=parts[2]?parts[2].split(','):[],id='public.'+table+'|'+operation;proof('EXPLICIT_POLICY_ROW',parts.length===3&&schema.has(table)&&['INSERT','UPDATE','DELETE'].includes(operation)&&!seen.has(id)&&!PHOTO_TABLES.has(table)&&!LOOKUP_BOUNDARIES.has(table));proof('EXPLICIT_POLICY_COLUMNS',new Set(columns).size===columns.length&&columns.every(c=>schema.get(table).includes(c)&&/^[a-z_][a-z0-9_]*$/.test(c))&&(operation==='DELETE'?columns.length===0:columns.length>0));seen.add(id);rows.push({relation:'public.'+table,operation,columns:unique(columns),status:'DRAFT_UNAPPROVED_WRITE_SIDE_ONLY'});}
 proof('SIXTY_THREE_EXPLICIT_ROWS_FORTY_SEVEN_TABLES',rows.length===63&&new Set(rows.map(r=>r.relation)).size===47);return rows;
}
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
function materializeWriteDraft(ts,p){
 stage='CURRENT_SCHEMA_AND_SOURCE_PROOFS';const schema=schemaFacts(p.bundle.candidatePublicSchemaSql).columns,defs=definitionSet(p.bundle.candidatePublicSchemaSql),modules=effectiveWriteSourceMap(p);proof('SCHEMA_AND_FUNCTION_COUNTS',schema.size===67&&defs.functions.size===50);proof('EFFECTIVE_114_SOURCE_MODULES',modules.size===114);const scene=modules.get('Backend/src/routes/accidentSceneRoutes.ts'),staff=modules.get('Backend/src/routes/staffRoutes.ts');proof('SOURCE_MODULES_PRESENT',scene&&staff);console.log('EffectiveSourceModulesForProofs='+modules.size);for(const source of [scene,staff])console.log('SourceProofInput='+source.file.slice('Backend/src/'.length)+' Origin='+source.origin+' HashVerified=true');
 const proofs=sceneBuilderProof(ts,scene.text).concat([staffBuilderProof(ts,staff.text,schema)]),policies=explicitWritePolicy(schema),policyMap=new Map(policies.map(x=>[x.relation+'|'+x.operation,x])),e=p.writeColumns;
 for(const source of proofs){source.sourceModuleSha256=source.site.file==='routes/staffRoutes.ts'?staff.sha256:scene.sha256;const query=e.lexicalWriteEvents.filter(w=>w.origin.kind==='QUERY'&&w.origin.file===source.site.file&&w.origin.line===source.site.line&&w.origin.column===source.site.column&&w.relation===source.relation&&w.operation===source.operation);proof('EACH_SOURCE_PROOF_BINDS_ONE_RECORDED_QUERY',query.length===1&&query[0].origin.sourceModuleSha256===source.sourceModuleSha256);}
 console.log('SceneFixedColumnBuilderInsert20Update18=PASS');console.log('StaffUpdateSevenFixedColumnsReturningProjectionOnly=PASS');console.log('NoSourceOrQueryParametersChanged=true');
 const incomplete=e.unclassifiedOrIncompleteWriteEventIndexes.map(i=>e.lexicalWriteEvents[i]);proof('EXACT_THREE_QUERY_PLUS_THREE_HINT_INCOMPLETE_EVENTS',incomplete.length===6&&incomplete.filter(w=>w.origin.kind==='QUERY').length===3&&incomplete.filter(w=>w.origin.kind==='SQL_TEMPLATE_HINT').length===3&&incomplete.every(w=>proofs.some(r=>r.relation===w.relation&&r.operation===w.operation&&r.site.file===w.origin.file)));
 const excluded=[],eligible=[];for(let i=0;i<e.lexicalWriteEvents.length;i++){
  const w=e.lexicalWriteEvents[i],o=w.origin;if(o.kind==='QUERY'&&o.scope==='BETA_IMPORT_GRAPH_CANDIDATE'){
   proof('NO_DEFERRED_OR_PRIVATE_QUERY_WRITE',w.relation.startsWith('public.')&&!PHOTO_TABLES.has(w.relation.slice(7))&&!LOOKUP_BOUNDARIES.has(w.relation.slice(7)));eligible.push({index:i,event:w});
  }else if(o.kind==='FUNCTION_BODY'){
   const fn=defs.functions.get(o.function);proof('FUNCTION_BODY_PROVENANCE_HASH',fn&&hash(fn.body)===o.bodySha256&&fn.security===o.security);
   if(Object.prototype.hasOwnProperty.call(CORE_FUNCTION_WRITE_TARGETS,o.function)){proof('EXPLICIT_CORE_FUNCTION_TARGET',o.security!=='DEFINER'&&CORE_FUNCTION_WRITE_TARGETS[o.function]===w.relation+'|'+w.operation);eligible.push({index:i,event:w});}
   else{proof('ONLY_KNOWN_PHOTO_FUNCTION_WRITERS_EXCLUDED',DEFERRED_PHOTO_WRITERS.has(o.function));excluded.push({index:i,reason:'DEFERRED_PHOTO_FUNCTION_NOT_RUNTIME_GRANT_EVIDENCE'});}
  }else excluded.push({index:i,reason:o.scope==='OUTSIDE_BETA_IMPORT_GRAPH'?'OUTSIDE_BETA_IMPORT_GRAPH_NOT_A_RUNTIME_PROOF':'SQL_HINT_NOT_USED_TO_INFER_GRANTS'});
 }
 const proposed=[];for(const policy of policies){
  const keyName=policy.relation+'|'+policy.operation,events=eligible.filter(x=>x.event.relation+'|'+x.event.operation===keyName),matchedProofs=proofs.filter(x=>x.relation+'|'+x.operation===keyName);proof('EXPLICIT_POLICY_HAS_QUERY_OR_NAMED_CORE_FUNCTION_EVIDENCE',events.length>0);
  const observed=unique(events.reduce((a,x)=>a.concat(x.event.columns),[]).concat(matchedProofs.reduce((a,x)=>a.concat(x.columns),[])));proof('EXPLICIT_POLICY_EXACT_COLUMN_SET_'+policy.relation+'_'+policy.operation,sameData(observed,policy.columns));
  const sql='GRANT '+policy.operation+(policy.operation==='DELETE'?'':'('+policy.columns.join(',')+')')+' ON TABLE '+policy.relation+' TO police_beta_runtime;';
  proposed.push(Object.assign({},policy,{sql,recipient:'police_beta_runtime',evidenceEventIndexes:events.map(x=>x.index),sourceProofSites:matchedProofs.map(x=>x.site),requiredReview:['Selected beta feature and route/actor authorization review','SELECT, WHERE, RETURNING, UPSERT, row-lock and default/sequence requirements','Trigger invocation/branches, immutability, RLS/search paths and actual restricted-login behavior'],readyToApply:false}));
 }
 proof('EVERY_ELIGIBLE_EVENT_HAS_AN_EXPLICIT_POLICY',eligible.every(x=>policyMap.has(x.event.relation+'|'+x.event.operation)));
 const officer=proposed.find(x=>x.relation==='public.officers'&&x.operation==='UPDATE'),citizen=proposed.find(x=>x.relation==='public.citizen_accounts'&&x.operation==='UPDATE');proof('OFFICER_SECURITY_FIELDS_NOT_GRANTED',sameData(officer.columns,unique(STAFF_UPDATE_FIELDS))&&!officer.columns.some(c=>['id','police_id','role','password_hash','created_at'].includes(c)));proof('CITIZEN_DIRECT_UPDATE_LIMIT',sameData(citizen.columns,['display_name','password_hash']));proof('ONLY_PARTY_LINK_DELETE',proposed.filter(x=>x.operation==='DELETE').length===1&&proposed.find(x=>x.operation==='DELETE').relation==='public.incident_parties');
 const noWrite=Array.from(schema.keys()).filter(t=>!proposed.some(x=>x.relation==='public.'+t)).sort().map(t=>({relation:'public.'+t,status:'NO_RUNTIME_WRITE_GRANT_PROPOSED',reason:PHOTO_TABLES.has(t)?'DEFERRED_PHOTO':LOOKUP_BOUNDARIES.has(t)?'REFERENCE_WRITES_REMAIN_OFF_RUNTIME':'NO_EXPLICIT_WRITE_POLICY'}));proof('ALL_TABLES_ACCOUNTED_FOR',noWrite.length===20&&noWrite.length+new Set(proposed.map(x=>x.relation)).size===67);
 return {proposed,noWrite,proofs,excluded,eligibleEvents:eligible.length,schema};
}
function publishWriteGrantDraft(p,result){
 stage='FINAL_WRITE_DRAFT_INPUT_RECHECK';recheck(p);const report={kind:'BETA_RUNTIME_WRITE_GRANT_DRAFT_ONLY',schemaVersion:1,draftHelperRevision:2,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeColumnEvidenceSha256:WRITE_COLUMN_SHA,proposedRole:'police_beta_runtime',writeGrantProposals:result.proposed,noRuntimeWriteProposed:result.noWrite,sourceShapeProofs:result.proofs,excludedEvidenceEvents:result.excluded,scope:'Explicit write-side proposal only. Not a complete or minimum application grant plan, authorization proof or deployment approval.',unresolvedQuerySitesRetained:p.writeColumns.staticUnresolvedQuerySites,readPrivilegePlan:'NOT_DRAFTED_HERE',schemaSequenceFunctionAndControlPrivileges:'NOT_DRAFTED_OR_CHANGED_HERE',roleSetupAndInheritedPrivilegeState:'NO_ROLES_CHANGED_OR_LIVE_EFFECTIVE_PRIVILEGES_PROVEN',sourceAndApplicationSqlNotExecuted:true,sourceModified:false,databaseOrNetworkConnected:false,envOrCertificatesRead:false,grantSqlIncludedAsReviewData:true,grantSqlApplied:false,applicationSqlSourceParametersOrRecordsIncluded:false,requiredBeforeAnyInstallation:['Manual selected-feature/branch and actor/route authorization reconciliation; module import reachability is not execution proof.','Complete explicit SELECT/WHERE/RETURNING/UPSERT/lock/default/sequence/private-helper and RLS/search-path plan.','Separate scoped approval and actual rollback fixture tests under the restricted role; real login and application isolation remain untested.','Review citizen demo registration and password/profile workflows, simulated-payment boundary, trigger-created history/inbox writes and immutable outcomes.'],createdAt:new Date().toISOString()};
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const rel=path.win32.relative(ROOT,p.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-runtime-write-grant-draft-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'runtime-write-grant-draft.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_RUNTIME_WRITE_GRANT_DRAFT_COMPLETE',schemaVersion:1,draftHelperRevision:2,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,file:'runtime-write-grant-draft.review.json',bytes:bytes.length,sha256:hash(bytes),currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeColumnEvidenceSha256:WRITE_COLUMN_SHA,writeGrantProposals:63,writeTargetTables:47,noRuntimeWriteProposedTables:20,boundedSourceQuerySites:3,previousIncompleteEventsExplained:6,unresolvedQueriesRetained:26,eligibleEvidenceEvents:result.eligibleEvents,excludedEvidenceEvents:result.excluded.length,grantSqlApplied:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ExplicitWritePolicyRows=63');console.log('WriteTargetTables=47');console.log('TablesWithNoRuntimeWriteProposed=20');console.log('PreviousSixIncompleteEventsBoundToThreeSourceShapes=PASS');console.log('EveryEligibleQueryAndNamedCoreFunctionWriteCoveredByExplicitPolicy=PASS');console.log('LiteralHintsOutsideBetaAndPhotoWriters=NOT_USED_TO_EXPAND_GRANTS');console.log('OfficerIdentityRoleAndPasswordHashUpdateProposals=NONE');console.log('CitizenAccountUpdateProposal=DISPLAY_NAME_AND_PASSWORD_HASH_ONLY');console.log('OnlyDeleteProposal=INCIDENT_PARTY_LINK_NOT_PERSON_RECORD');console.log('RuntimeDirectLookupAndDeferredPhotoWriteProposals=NONE');
 for(const row of result.proposed)console.log('WriteGrantDraft='+row.relation+' Operation='+row.operation+' Columns='+(row.columns.join(',')||'TABLE_LEVEL_DELETE')+' ReadyToApply=false');
 console.log('ReviewFolderName='+folder);console.log('RuntimeWriteGrantDraftMetadataSHA256='+summary.sha256);console.log('BETA_RUNTIME_WRITE_GRANT_DRAFT_PREPARED');console.log('GrantSqlDrafted=63_REVIEW_DATA_NOT_EXECUTED');console.log('ReadSchemaSequencePrivateHelperAndCompleteApplicationPermissions=NOT_COMPLETED');console.log('StaticUnresolvedQuerySitesRetained=26');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('ApplicationSqlPgDriverOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('GrantsRolesOrRlsApplied=false');console.log('RealRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
// Explicit, UNAPPROVED read-side policy. No runtime database mode exists.
const PASSED_READ_FOLDER='beta-application-read-columns-2026-12-05T23-03-11-017Z-24a085c2-3f52-49b8-a53f-553d491e7c1b';
const PASSED_READ_SHA='8fcfe1f01cbd31477029fb8c437be7a87dfc0ced0b7bb87b5754b7c03ac546b0';
const PASSED_WRITE_FOLDER='beta-runtime-write-grant-draft-2026-12-05T22-32-08-053Z-7fd564b6-5565-4c9e-87d4-d6c36038f6a0';
const PASSED_WRITE_SHA='1b341973e81ac6f0c78953795575d4f85d02f375d2853599ee76c290699b0c9a';
const PROVISIONAL_HISTORY_READS=new Set(['public.incident_edit_history','public.incident_status_history']);
const EXPLICIT_READ_POLICY_TEXT=`accident_lighting_lookup|active,code,label,sort_order
accident_road_condition_lookup|active,code,label,sort_order
accident_weather_lookup|active,code,label,sort_order
backup_request_dispatch|assigned_at,assigned_officer_id,assigned_unit_id,change_reason,eta_minutes,eta_recorded_at,recorded_at,request_id,updated_by_officer_id,version
backup_request_messages|backup_request_id,id,message_text,sender_officer_id,sent_at
backup_request_submissions|backup_request_id,officer_id,request_payload,submission_id
backup_requests|assigned_unit,client_created_at,eta_minutes,id,latitude,longitude,notes,officer_id,received_at,requested_at,responder_latitude,responder_longitude,severity,status,updated_at
backup_severity_lookup|active,code,label,sort_order
citation_review_events|command_id,expected_version,officer_id,previous_status,public_response,recorded_at,review_id,status,version
citation_review_requests|citation_id,citation_number_snapshot,citizen_id,id,reason,submission_id,submitted_at
citations|amount_assessed,amount_outstanding,citation_number,created_at,currency,due_at,id,issue_type,issued_at,notes,status,traffic_stop_id,updated_at,violation_code
citizen_accounts|active,created_at,credential_version,display_name,email,id,password_hash,profile_version,registration_reference,updated_at
citizen_citation_access|active,citation_id,citizen_id
citizen_password_change_intents|citizen_id,expected_credential_version,expires_at,intent_id,prepared_at,resulting_credential_version,settled_at,state
citizen_profile_change_receipts|citizen_id,command_id,expected_version,outcome,profile_updated_at,recorded_at,requested_display_name,resulting_version
citizen_report_status_events|event_id,event_kind,previous_status,recorded_at,recorded_status,report_id
citizen_report_submissions|citizen_id,report_id,request_payload,response_body,submission_id
citizen_report_thread_messages|client_command_id,id,message_text,recorded_at,sender_citizen_id,sender_kind,sender_officer_id,thread_id
citizen_report_threads|citizen_id,created_at,id,report_id,starter_command_id
citizen_reports|category,citizen_user_id,created_at,description,id,latitude,location_text,longitude,report_number,status,updated_at
citizen_update_events|citizen_id,help_dispatch_version,help_request_id,id,kind,previous_status,recorded_at,recorded_status,report_event_id,report_message_id,review_request_id,review_version
citizen_update_seen|citizen_id,seen_at,update_id
dispatch_alert_acknowledgements|alert_id,officer_id
dispatch_request_alerts|id,recorded_at,request_id,request_kind
dispatch_units|active,id,is_demo,unit_code,unit_name
help_request_dispatch|assigned_officer_id,assigned_unit_id,assignment_reason,eta_minutes,eta_recorded_at,recorded_at,request_id,updated_by_officer_id,version
help_requests|assigned_unit_id,citizen_user_id,created_at,description,id,latitude,location_text,longitude,request_number,request_type,status,updated_at,urgency_level
incident_accident_history|after_data,before_data,change_reason,created_at,edited_by_officer_id,event_type,id,incident_id,new_version,previous_version
incident_accident_scenes|circumstances,created_at,created_by_officer_id,device_reported_at,fatality_count,incident_id,incident_version,injured_count,last_change_reason,lighting_code,location_recorded_at,location_source,previous_incident_version,road_condition_code,road_name,scene_accuracy_meters,scene_latitude,scene_location_text,scene_longitude,scene_notes,updated_at,updated_by_officer_id,vehicle_count,weather_code
incident_accident_submissions|incident_id,normalized_payload,officer_id,operation,response_payload,response_status,submission_id
incident_assignments|assigned_at,assigned_by_officer_id,assignment_reason,id,incident_id,officer_id,revocation_reason,revoked_at,revoked_by_officer_id
incident_edit_history|after_data,before_data,change_reason,change_type,created_at,edited_by_officer_id,id,incident_id,linked_party_id,new_version,previous_version
incident_parties|created_at,id,incident_id,notes,person_id,role
incident_status_history|created_at,id,incident_id,rejection_reason,review_notes,status,updated_by_officer_id
incident_submissions|officer_id,request_payload,result_payload,submission_id
incidents|created_at,description,id,incident_number,incident_type,latitude,location_text,longitude,occurred_at,rejection_reason,reported_by_officer_id,review_notes,row_version,status,title,updated_at,updated_by_officer_id
officer_profile_history|after_data,before_data,change_reason,created_at,edited_by_officer_id,id,new_version,officer_id,previous_version
officers|badge_number,created_at,division,first_name,id,last_name,password_hash,police_id,profile_version,rank,role,updated_at
payment_transactions|amount,citation_id,citizen_user_id,created_at,currency,id,is_simulated,paid_at,payment_method,provider_reference,status,submission_id
person_submissions|officer_id,request_payload,result_payload,submission_id
persons|address_line,city,country,created_at,date_of_birth,driver_license_number,first_name,gender,id,last_name,middle_name,national_id_number,primary_phone,region,tin,updated_at
roster_countries|active,country_code,country_name
roster_operating_regions|active,country_code,id,region_code,region_name,region_version,timezone_name
roster_settings|default_region_id,singleton
staff_extra_shift_history|acted_by_officer_id,after_data,before_data,created_at,event_type,id,new_version,previous_version,reason,request_id
staff_extra_shift_requests|allocated_assignment_id,allocated_shift_id,available_from,available_until,country_code,country_name,decided_at,decided_by_officer_id,decision_reason,id,officer_id,operating_region_id,region_name,region_version,request_reason,requested_at,row_version,status,timezone_name,updated_at,withdrawal_reason,withdrawn_at,withdrawn_by_officer_id
staff_extra_shift_submissions|operation,request_payload,result_payload,submission_id,submitted_by_officer_id
staff_shift_assignments|assigned_at,assigned_by_officer_id,assignment_reason,ends_at,id,officer_id,revocation_reason,revoked_at,revoked_by_officer_id,shift_id,shift_title_snapshot,starts_at,timezone_name
staff_shift_history|acted_by_officer_id,after_data,assignment_id,before_data,created_at,event_type,id,new_version,officer_id,previous_version,reason,shift_id
staff_shift_submissions|officer_id,request_payload,result_payload,submission_id
staff_shifts|cancellation_reason,cancelled_at,cancelled_by_officer_id,country_code,country_name,created_at,created_by_officer_id,division,ends_at,id,location_text,notes,operating_region_id,region_name,region_version,row_version,starts_at,status,timezone_name,title,updated_at,updated_by_officer_id
traffic_stop_submissions|officer_id,request_payload,result_payload,submission_id
traffic_stops|created_at,driver_person_id,id,latitude,location_text,longitude,officer_id,status,stop_completed_at,stop_number,stop_reason,stop_started_at,updated_at
vehicle_create_submissions|officer_id,operation,request_payload,result_payload,submission_id
vehicle_records|color,created_at,created_by_officer_id,creation_reason,id,jurisdiction_key,make,model,model_year,plate_key,record_scope,registration_country_code,registration_jurisdiction,registration_plate,vin_or_chassis_number
violation_codes|active,code,currency,default_fine_amount,description,label,points,sort_order`;
function readDraftCheckpoint(tag,condition){checkpoint('READ_DRAFT_'+tag,condition);}
function loadReadDraftInputs(){
 const p=pinnedWriteColumnInputs();stage='PASSED_WRITE_AND_READ_CHECKPOINTS';
 function load(folder,file,expected){const filename=path.join(p.reviewRoot,folder,file),summaryPath=path.join(p.reviewRoot,folder,'review-summary.json'),bytes=read(filename,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),m=json(bytes),s=json(summaryBytes);readDraftCheckpoint('HASH_AND_FILE_'+file,hash(bytes)===expected&&s.file===file&&s.bytes===bytes.length&&s.sha256===expected&&m.installReady===false&&s.installReady===false&&m.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA);p.inputs.push({filename,sha256:expected,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});return {m,s};}
 const write=load(PASSED_WRITE_FOLDER,'runtime-write-grant-draft.review.json',PASSED_WRITE_SHA),r=load(PASSED_READ_FOLDER,'application-read-columns.review.json',PASSED_READ_SHA);
 readDraftCheckpoint('PASSED_WRITE_CONTRACT',write.m.kind==='BETA_RUNTIME_WRITE_GRANT_DRAFT_ONLY'&&write.s.kind==='BETA_RUNTIME_WRITE_GRANT_DRAFT_COMPLETE'&&write.m.schemaVersion===1&&write.m.draftHelperRevision===2&&write.m.grantPlanApproved===false&&write.m.readyToApply===false&&write.m.applicationPrivilegePlanComplete===false&&write.m.grantSqlApplied===false&&write.m.writeColumnEvidenceSha256===WRITE_COLUMN_SHA&&write.m.writeGrantProposals.length===63&&write.m.sourceShapeProofs.length===3&&write.s.writeGrantProposals===63);
 readDraftCheckpoint('PASSED_READ_CONTRACT',r.m.kind==='BETA_APPLICATION_READ_COLUMN_REVIEW_ONLY'&&r.s.kind==='BETA_APPLICATION_READ_COLUMN_REVIEW_COMPLETE'&&r.m.schemaVersion===1&&r.m.grantPlanApproved===false&&r.m.minimumPrivilegesProven===false&&r.m.writeDraftReviewSha256===PASSED_WRITE_SHA&&r.s.writeDraftReviewSha256===PASSED_WRITE_SHA&&r.m.readColumnCandidateRows.length===67&&r.m.lexicalReadEvents.length===1004&&r.m.lexicallyIncompleteFragments.length===0&&r.m.staticUnresolvedQuerySites.length===26&&r.m.grantSqlGenerated===false&&r.m.databaseOrNetworkConnected===false&&r.s.draftModuleCount===44&&r.s.effectiveModuleCount===114&&r.s.publicTableRows===67&&r.s.functionsInspected===59&&r.s.queryMethodCandidates===532&&r.s.readEvents===1004&&r.s.unresolvedQueriesRetained===26);
 p.passedWrite=write.m;p.readColumns=r.m;console.log('PinnedUnappliedWriteDraftAndReadEvidence=PASS');return p;
}
function readPolicyRows(schema,text){
 const rows=[],seen=new Set();for(const line of text.trim().split('\n')){const parts=line.split('|'),table=parts[0],columns=parts[1]?parts[1].split(','):[];readDraftCheckpoint('EXPLICIT_ROW',parts.length===2&&/^[a-z_][a-z0-9_]*$/.test(table)&&schema.has(table)&&!seen.has(table)&&!PHOTO_TABLES.has(table)&&table!=='incident_party_roles'&&columns.length>0&&new Set(columns).size===columns.length&&columns.every(c=>/^[a-z_][a-z0-9_]*$/.test(c)&&schema.get(table).includes(c)));seen.add(table);rows.push({relation:'public.'+table,operation:'SELECT',columns:unique(columns),readyToApply:false,grantPlanApproved:false,recipient:'police_beta_runtime'});}return rows;
}
function readPolicySelfTests(){
 let count=0;const schema=new Map([['alpha',['id','x']],['incident_party_roles',['code']],['citizen_report_attachments',['id']]]);
 function test(text,expected){const prev=checkpointCheck;let ok=false;try{const rows=readPolicyRows(schema,text);ok=rows.length>0;}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;}finally{checkpointCheck=prev;}need(ok===expected,'SELF_TEST_FAILED');count++;}
 test('alpha|id,x',true);test('alpha|id,password_hash',false);test('alpha|id,id',false);test('alpha|id\nalpha|x',false);test('incident_party_roles|code',false);test('citizen_report_attachments|id',false);test('alpha|*',false);test('alpha|id);GRANT ALL',false);
 readDraftCheckpoint('FIXED_POLICY_LENGTH',EXPLICIT_READ_POLICY_TEXT.trim().split('\n').length===56);count++;console.log('ExplicitReadPolicyRegressionSelfTests='+count+' PASS');
}
function materializeReadDraft(ts,p){
 const rebuilt=materializeWriteDraft(ts,p),schema=rebuilt.schema,modules=effectiveWriteSourceMap(p);stage='EXPLICIT_READ_POLICY_AND_EVIDENCE_BINDING';readDraftCheckpoint('WRITE_PROPOSALS_AND_PROOFS_REPRODUCED',sameData(rebuilt.proposed,p.passedWrite.writeGrantProposals)&&sameData(rebuilt.proofs,p.passedWrite.sourceShapeProofs));
 const policies=readPolicyRows(schema,EXPLICIT_READ_POLICY_TEXT),rows=p.readColumns.readColumnCandidateRows,map=new Map(policies.map(x=>[x.relation,x]));readDraftCheckpoint('SIXTY_SEVEN_SCHEMA_ROWS',rows.length===67&&new Set(rows.map(r=>r.relation)).size===67&&rows.every(r=>schema.has(r.relation.slice(7))&&sameData(r.schemaColumns,schema.get(r.relation.slice(7)))));
 const staffProof=rebuilt.proofs.find(x=>x.relation==='public.officers');readDraftCheckpoint('STAFF_RETURN_PROJECTION_REVERIFIED',staffProof&&sameData(staffProof.returnProjection,STAFF_RETURN_FIELDS)&&staffProof.sourceModuleSha256===modules.get('Backend/src/routes/staffRoutes.ts').sha256);
 let positive=0;const proposals=[];
 for(const row of rows){const policy=map.get(row.relation);if(row.queryColumnCandidates.length){positive++;readDraftCheckpoint('QUERY_COLUMN_CANDIDATES_COVERED_'+row.relation,policy&&row.queryColumnCandidates.every(c=>policy.columns.includes(c)));}}
 readDraftCheckpoint('FIFTY_FOUR_QUERY_CANDIDATE_TABLES',positive===54);
 for(const policy of policies){
  const evidence=rows.find(r=>r.relation===policy.relation),history=PROVISIONAL_HISTORY_READS.has(policy.relation),additions=policy.columns.filter(c=>!evidence.queryColumnCandidates.includes(c));readDraftCheckpoint('READ_ROW_HAS_RECORDED_EVIDENCE',evidence&&(evidence.queryColumnCandidates.length>0||history));
  if(history)readDraftCheckpoint('HISTORY_HINT_NOT_EXECUTION_PROOF',evidence.queryColumnCandidates.length===0&&policy.columns.every(c=>evidence.literalHintColumnCandidates.includes(c)));
  else if(policy.relation==='public.officers')readDraftCheckpoint('OFFICER_ADDITIONS_ARE_FIXED_PROJECTION',additions.length===2&&sameData(additions,['created_at','updated_at'])&&additions.every(c=>staffProof.returnProjection.includes(c)));
  else if(policy.relation==='public.citizen_report_threads')readDraftCheckpoint('THREAD_INVOKER_CANDIDATES',sameData(additions,['created_at','starter_command_id'])&&additions.every(c=>evidence.invokerColumnCandidates.includes(c)));
  else if(policy.relation==='public.citizen_update_events')readDraftCheckpoint('UPDATE_EVENT_INVOKER_CANDIDATE',sameData(additions,['review_version'])&&evidence.invokerColumnCandidates.includes('review_version'));
  else readDraftCheckpoint('NO_OTHER_UNEXPLAINED_ADDITIONS_'+policy.relation,additions.length===0);
  const reasons=[];if(history)reasons.push('MANUAL_FIXED_ROUTE_SELECTOR_RECONCILIATION_REQUIRED_HINTS_ARE_NOT_EXECUTION_PROOF');if(['public.citizen_report_threads','public.citizen_update_events'].includes(policy.relation))reasons.push('INVOKER_TRIGGER_BRANCH_AND_VARIABLE_RECONCILIATION_REQUIRED');if(policy.relation==='public.officers')reasons.push('FIXED_STAFF_RETURN_PROJECTION_REVERIFIED_AGAINST_UNCHANGED_SOURCE');
  proposals.push(Object.assign({},policy,{sql:'GRANT SELECT('+policy.columns.join(',')+') ON TABLE '+policy.relation+' TO police_beta_runtime;',queryCandidateColumns:evidence.queryColumnCandidates,additionalColumnCandidates:additions,existingWarningsRetained:evidence.flags,wholeRowReasons:evidence.wholeRowReasons,reviewReasons:reasons,executionPathAndMinimumPrivilegesProven:false,requiredBeforeApplication:['Manual selected-feature, route/actor, alias/CTE/RETURNING/whole-row and invoker-branch reconciliation','Schema, sequence/default, private-helper, control, RLS/search-path and actual restricted-session testing']}));
 }
 const noRead=Array.from(schema.keys()).filter(t=>!map.has('public.'+t)).sort().map(t=>({relation:'public.'+t,status:'NO_RUNTIME_SELECT_PROPOSED',reason:PHOTO_TABLES.has(t)?'DEFERRED_PHOTO':t==='incident_party_roles'?'BETA_PRIVATE_ROLE_HELPER_NOT_LOCAL_FALLBACK':'NO_EXPLICIT_READ_POLICY_NOT_A_PROOF_OF_NO_NEED'}));
 readDraftCheckpoint('ALL_TABLES_ACCOUNTED_FOR',proposals.length===56&&noRead.length===11&&proposals.length+noRead.length===67);readDraftCheckpoint('NO_DIRECT_ROLE_TABLE_READ',noRead.some(r=>r.relation==='public.incident_party_roles'));readDraftCheckpoint('NO_PHOTO_SELECT',Array.from(PHOTO_TABLES).every(t=>noRead.some(r=>r.relation==='public.'+t)));
 readDraftCheckpoint('CREDENTIAL_READS_EXPLICIT_SERVER_SIDE',proposals.find(r=>r.relation==='public.officers').columns.includes('password_hash')&&proposals.find(r=>r.relation==='public.citizen_accounts').columns.includes('password_hash'));
 return {proposals,noRead,staffProof,queryCandidateTableCount:positive,manualHistory:proposals.filter(r=>PROVISIONAL_HISTORY_READS.has(r.relation)).map(r=>r.relation)};
}
function publishReadDraft(p,result){
 stage='FINAL_READ_DRAFT_INPUT_RECHECK';recheck(p);const report={kind:'BETA_RUNTIME_READ_GRANT_DRAFT_ONLY',schemaVersion:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,readColumnEvidenceSha256:PASSED_READ_SHA,proposedRole:'police_beta_runtime',readGrantProposals:result.proposals,noRuntimeSelectProposed:result.noRead,fixedStaffProjectionProof:result.staffProof,manualFixedSelectorHistoryReviewRequired:result.manualHistory,invokerBranchReadReviewRequired:['public.citizen_report_threads','public.citizen_update_events'],staticUnresolvedQuerySitesRetained:p.readColumns.staticUnresolvedQuerySites,knownRoutineReferencesNotExecuteApproval:p.readColumns.knownFunctionCallNames,scope:'Explicit partial READ-side proposal. Query-column coverage is not execution proof; two history proposals and two invoker additions need explicit path reconciliation.',schemaSequenceFunctionControlAndCompletePermissions:'NOT_COMPLETED',credentialReadBoundary:'Server-side password verification only; not permission to expose hashes or credentials through API responses, logs, artifacts or mobile configuration.',sourceAndApplicationSqlNotExecuted:true,sourceModified:false,databaseOrNetworkConnected:false,envOrCertificatesRead:false,grantSqlIncludedAsReviewData:true,grantSqlApplied:false,applicationSqlSourceParametersOrRecordsIncluded:false,createdAt:new Date().toISOString()};
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const rel=path.win32.relative(ROOT,p.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-runtime-read-grant-draft-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'runtime-read-grant-draft.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_RUNTIME_READ_GRANT_DRAFT_COMPLETE',schemaVersion:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,file:'runtime-read-grant-draft.review.json',bytes:bytes.length,sha256:hash(bytes),currentCandidateReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,readColumnEvidenceSha256:PASSED_READ_SHA,readProposals:56,noSelectProposed:11,queryCandidateTables:54,manualHistoryReconciliationRows:2,invokerBranchAdditionRows:2,staffProjectionReverified:true,unresolvedQueriesRetained:26,grantSqlApplied:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('PassedWriteProposals63ReconstructedUnchanged=PASS');console.log('ExplicitReadPolicyRows=56');console.log('QueryColumnCandidateTablesCovered=54_NOT_EXECUTION_PROOF');console.log('StaffFixedElevenColumnReturnProjection=REVERIFIED');console.log('AdditionalHistoryProposalsRequiringFixedSelectorReconciliation=2');console.log('AdditionalInvokerReadRowsRequiringBranchReconciliation=2');console.log('TablesWithNoRuntimeSelectProposed=11');console.log('DirectIncidentRoleAndDeferredPhotoSelectProposals=NONE');console.log('CredentialHashSelectProposals=SERVER_SIDE_AUTH_ONLY_NOT_RESPONSE_OR_LOG_AUTHORIZATION');console.log('HintsAndDefinerOwnerReadsAutomaticallyUnionedIntoRuntimeGrants=false');
 for(const row of result.proposals)console.log('ReadGrantDraft='+row.relation+' Columns='+row.columns.join(',')+' AdditionalReview='+(row.reviewReasons.join(',')||'EXISTING_PATH_AND_PRIVILEGE_WARNINGS_RETAINED')+' ReadyToApply=false');
 console.log('ReviewFolderName='+folder);console.log('RuntimeReadGrantDraftMetadataSHA256='+summary.sha256);console.log('BETA_RUNTIME_READ_GRANT_DRAFT_PREPARED');console.log('GrantSqlDrafted=56_REVIEW_DATA_NOT_EXECUTED');console.log('SchemaSequencePrivateHelperAndCompleteApplicationPermissions=NOT_COMPLETED');console.log('StaticUnresolvedQuerySitesRetained=26');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('ApplicationSqlPgDriverOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('GrantsRolesOrRlsApplied=false');console.log('RealRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
// SQL-only parent-lock boundary draft. Never executes SQL or application modules.
const PASSED_READ_DRAFT_FOLDER='beta-runtime-read-grant-draft-2026-12-05T23-10-06-832Z-d8099b5d-994c-48c7-9efa-d06e5b8dc9ca';
const PASSED_READ_DRAFT_SHA='a912f0ee67878ac7cca671355b7839864a108f1f65b08deaa7acb2aec528ee7d';
const PARENT_SOURCE_DATABASE='police_app_rebuild_012_test';
const PARENT_LOCKER='police_beta_lookup_locker';
const PARENT_RUNTIME='police_beta_runtime';
const PARENT_HELPER_SPECS=Object.freeze([
 {fn:'lock_review_request_parent',args:[['p_review_id','citation_review_requests','id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citation_review_requests r WHERE r.id=p_review_id FOR UPDATE OF r',lock:'FOR UPDATE OF r'},
 {fn:'lock_active_citation_access',args:[['p_citizen_id','citizen_citation_access','citizen_id'],['p_citation_id','citizen_citation_access','citation_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citizen_citation_access a WHERE a.citizen_id=p_citizen_id AND a.citation_id=p_citation_id AND a.active=TRUE FOR SHARE OF a',lock:'FOR SHARE OF a'},
 {fn:'lock_owned_citizen_report',args:[['p_report_id','citizen_reports','id'],['p_citizen_id','citizen_reports','citizen_user_id']],returns:[['report_number','citizen_reports','report_number']],query:'SELECT r.report_number FROM public.citizen_reports r WHERE r.id=p_report_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r',lock:'FOR SHARE OF r'},
 {fn:'lock_report_thread_parent',args:[['p_thread_id','citizen_report_threads','id']],returns:[['report_id','citizen_report_threads','report_id'],['citizen_id','citizen_report_threads','citizen_id'],['starter_command_id','citizen_report_threads','starter_command_id'],['created_at','citizen_report_threads','created_at']],query:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at FROM public.citizen_report_threads t WHERE t.id=p_thread_id FOR UPDATE OF t',lock:'FOR UPDATE OF t'},
 {fn:'lock_seen_message_report',args:[['p_message_id','citizen_report_thread_messages','id'],['p_citizen_id','citizen_report_threads','citizen_id']],returns:[['lock_found',null,null]],query:"SELECT 1 FROM public.citizen_report_thread_messages m JOIN public.citizen_report_threads t ON t.id=m.thread_id JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id WHERE m.id=p_message_id AND m.sender_kind='ADMIN' AND t.citizen_id=p_citizen_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r",lock:'FOR SHARE OF r'},
 {fn:'lock_seen_report_event',args:[['p_report_event_id','citizen_report_status_events','event_id'],['p_citizen_id','citizen_reports','citizen_user_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citizen_report_status_events e JOIN public.citizen_reports r ON r.id=e.report_id WHERE e.event_id=p_report_event_id AND r.citizen_user_id=p_citizen_id FOR SHARE OF r',lock:'FOR SHARE OF r'},
 {fn:'lock_seen_review_access',args:[['p_review_request_id','citation_review_requests','id'],['p_citizen_id','citation_review_requests','citizen_id']],returns:[['lock_found',null,null]],query:'SELECT 1 FROM public.citation_review_requests r JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id AND a.citation_id=r.citation_id AND a.active=TRUE WHERE r.id=p_review_request_id AND r.citizen_id=p_citizen_id FOR SHARE OF a',lock:'FOR SHARE OF a'}
]);
const PARENT_LOCKER_ACCESS=Object.freeze([
 {table:'citation_review_requests',select:['id','citizen_id','citation_id'],update:['id']},
 {table:'citizen_citation_access',select:['citizen_id','citation_id','active'],update:['citizen_id']},
 {table:'citizen_reports',select:['id','citizen_user_id','report_number'],update:['id']},
 {table:'citizen_report_threads',select:['id','report_id','citizen_id','starter_command_id','created_at'],update:['id']},
 {table:'citizen_report_thread_messages',select:['id','thread_id','sender_kind'],update:[]},
 {table:'citizen_report_status_events',select:['event_id','report_id'],update:[]}
]);
const PARENT_SITE_SPECS=Object.freeze([
 {fn:'guard_citation_review_event_insert',helper:'lock_review_request_parent',original:'PERFORM 1 FROM public.citation_review_requests WHERE id = NEW.review_id FOR UPDATE;',beta:'PERFORM 1 FROM private_beta.lock_review_request_parent(NEW.review_id);'},
 {fn:'guard_citation_review_request_insert',helper:'lock_active_citation_access',original:'PERFORM 1 FROM public.citizen_citation_access WHERE citizen_id = NEW.citizen_id AND citation_id = NEW.citation_id AND active = TRUE FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_active_citation_access(NEW.citizen_id,NEW.citation_id);'},
 {fn:'guard_citizen_report_submission_insert',helper:'lock_owned_citizen_report',original:'SELECT report_number INTO current_report_number FROM public.citizen_reports WHERE id = NEW.report_id AND citizen_user_id = NEW.citizen_id FOR SHARE;',beta:'SELECT p.report_number INTO current_report_number FROM private_beta.lock_owned_citizen_report(NEW.report_id,NEW.citizen_id) p;'},
 {fn:'guard_citizen_report_thread_insert',helper:'lock_owned_citizen_report',original:'PERFORM 1 FROM public.citizen_reports r WHERE r.id=NEW.report_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_owned_citizen_report(NEW.report_id,NEW.citizen_id);'},
 {fn:'guard_citizen_report_thread_message_insert',helper:'lock_owned_citizen_report',original:'PERFORM 1 FROM public.citizen_reports r WHERE r.id=discovered.report_id AND r.citizen_user_id=discovered.citizen_id FOR SHARE;',beta:'PERFORM 1 FROM private_beta.lock_owned_citizen_report(discovered.report_id,discovered.citizen_id);'},
 {fn:'guard_citizen_report_thread_message_insert',helper:'lock_report_thread_parent',original:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at INTO locked_thread FROM public.citizen_report_threads t WHERE t.id=NEW.thread_id FOR UPDATE;',beta:'SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at INTO locked_thread FROM private_beta.lock_report_thread_parent(NEW.thread_id) t;'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_message_report',original:"PERFORM 1 FROM public.citizen_report_thread_messages m JOIN public.citizen_report_threads t ON t.id=m.thread_id JOIN public.citizen_reports r ON r.id=t.report_id AND r.citizen_user_id=t.citizen_id WHERE m.id=n.report_message_id AND m.sender_kind='ADMIN' AND t.citizen_id=NEW.citizen_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE OF r;",beta:'PERFORM 1 FROM private_beta.lock_seen_message_report(n.report_message_id,NEW.citizen_id);'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_report_event',original:'PERFORM 1 FROM public.citizen_report_status_events e JOIN public.citizen_reports r ON r.id=e.report_id WHERE e.event_id=n.report_event_id AND r.citizen_user_id=NEW.citizen_id FOR SHARE OF r;',beta:'PERFORM 1 FROM private_beta.lock_seen_report_event(n.report_event_id,NEW.citizen_id);'},
 {fn:'guard_citizen_update_seen_insert',helper:'lock_seen_review_access',original:'PERFORM 1 FROM public.citation_review_requests r JOIN public.citizen_citation_access a ON a.citizen_id=r.citizen_id AND a.citation_id=r.citation_id AND a.active=TRUE WHERE r.id=n.review_request_id AND r.citizen_id=NEW.citizen_id FOR SHARE OF a;',beta:'PERFORM 1 FROM private_beta.lock_seen_review_access(n.review_request_id,NEW.citizen_id);'}
]);
function parentCheck(tag,ok){checkpoint('PARENT_SQL_'+tag,ok);}
function parentEscape(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function parentSqlPattern(sql){return new RegExp(sql.trim().split(/\s+/).map(parentEscape).join('\\s+'),'g');}
function parentFunctionMatches(sql){return Array.from(sql.matchAll(/^CREATE(?: OR REPLACE)? FUNCTION public\.([a-z_][a-z0-9_]*)\([\s\S]*?\sAS\s+(\$[a-zA-Z0-9_]*\$)([\s\S]*?)\2;/gm));}
function parentModeBranch(original,beta){return "IF pg_catalog.current_database()='"+PARENT_SOURCE_DATABASE+"' THEN\n"+original+'\nELSE\n'+beta+'\nEND IF;';}
function editParentPublicSql(sql){
 const funcs=parentFunctionMatches(sql),edits=[];parentCheck('FIFTY_PUBLIC_FUNCTION_SOURCE_BLOCKS',funcs.length===50);
 for(const spec of PARENT_SITE_SPECS){const fn=funcs.filter(f=>f[1]===spec.fn);parentCheck('ONE_NATIVE_FUNCTION_'+spec.fn,fn.length===1);const body=fn[0][3],matches=Array.from(body.matchAll(parentSqlPattern(spec.original)));parentCheck('EXACT_ONE_ORIGINAL_LOCK_STATEMENT_'+spec.fn+'_'+spec.helper,matches.length===1);const m=matches[0],localSql=m[0],replacement=parentModeBranch(localSql,spec.beta),bodyAt=fn[0][0].indexOf(body);parentCheck('BODY_LOCATION',bodyAt>=0);edits.push({function:'public.'+spec.fn,helper:'private_beta.'+spec.helper,start:fn[0].index+bodyAt+m.index,end:fn[0].index+bodyAt+m.index+localSql.length,original:localSql,replacement,beta:spec.beta});}
 edits.sort((a,b)=>a.start-b.start);parentCheck('NINE_NONOVERLAPPING_EDITS_SIX_FUNCTIONS',edits.length===9&&new Set(edits.map(e=>e.function)).size===6&&edits.every((e,i)=>i===0||edits[i-1].end<=e.start));let changed=sql;
 for(const e of edits.slice().reverse())changed=changed.slice(0,e.start)+e.replacement+changed.slice(e.end);
 let restored=changed;for(const e of edits.slice().reverse()){parentCheck('UNIQUE_RESTORATION_SITE',restored.split(e.replacement).length===2);restored=restored.replace(e.replacement,e.original);}parentCheck('ALL_OTHER_BYTES_RESTORED',restored===sql);return {sql:changed,edits};
}
function parentColumnType(sql,table,column){
 parentCheck('COLUMN_IDENTIFIER',/^[a-z_][a-z0-9_]*$/.test(table)&&/^[a-z_][a-z0-9_]*$/.test(column));const tablePattern=new RegExp('^CREATE TABLE public\\.'+table+' \\(([\\s\\S]*?)^\\);','gm'),blocks=Array.from(sql.matchAll(tablePattern));parentCheck('ONE_PARENT_TABLE_'+table,blocks.length===1);const type=new RegExp('^    '+column+' (uuid|bigint|integer)\\b','m').exec(blocks[0][1]);parentCheck('NATIVE_INPUT_ID_TYPE_'+table+'_'+column,Boolean(type));return type[1];
}
function makeParentHelper(spec,id,publicSql){
 const types=spec.args.map(a=>parentColumnType(publicSql,a[1],a[2])),name='private_beta.'+spec.fn+'('+types.join(',')+')',params=spec.args.map((a,i)=>a[0]+' '+types[i]).join(','),returns=spec.returns.map(r=>r[0]+' '+(r[1]?'public.'+r[1]+'.'+r[2]+'%TYPE':'integer')).join(','),tag='$parent_'+spec.fn+'$';
 const body='\nBEGIN\n'+
  " IF current_database()<>'postgres' OR current_user<>'police_beta_lookup_locker'\n"+
  '    OR NOT COALESCE((SELECT count(*)=1 AND COALESCE(bool_and(\n'+
  "      d.singleton IS TRUE AND d.deployment_id='"+id+"'::uuid\n"+
  "      AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA' AND d.schema_version=1\n"+
  '      AND d.synthetic_data_only IS TRUE AND d.enabled IS TRUE\n'+
  '      AND d.photos_enabled IS FALSE\n'+
  '    ),false) FROM private_beta.deployment_context d),false) THEN\n'+
  "   RAISE EXCEPTION 'Reviewed parent lock scope unavailable.' USING ERRCODE='42501';\n"+
  ' END IF;\n RETURN QUERY '+spec.query+';\nEND\n';
 const sql='CREATE FUNCTION private_beta.'+spec.fn+'('+params+')\nRETURNS TABLE('+returns+')\nLANGUAGE plpgsql VOLATILE SECURITY DEFINER PARALLEL UNSAFE CALLED ON NULL INPUT\nSET search_path=pg_catalog,pg_temp\nAS '+tag+body+tag+';';
 return {name,function:'private_beta.'+spec.fn,inputTypes:types,inputColumnTypeReferences:spec.args.map(a=>'public.'+a[1]+'.'+a[2]),returnColumnTypeReferences:spec.returns.map(r=>r[1]?'public.'+r[1]+'.'+r[2]:'integer'),owner:PARENT_LOCKER,security:'DEFINER',searchPath:['pg_catalog','pg_temp'],lockClause:spec.lock,sql,bodySha256:hash(body),runtimeTableUpdate:false,dynamicSql:false,sqlExecuted:false,privilegesApplied:false};
}
function parentPreviewInputs(){
 const p=loadReadDraftInputs();stage='PASSED_READ_GRANT_DRAFT';const folder=path.join(p.reviewRoot,PASSED_READ_DRAFT_FOLDER),filename=path.join(folder,'runtime-read-grant-draft.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(filename,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),m=json(bytes),s=json(summaryBytes);
 parentCheck('READ_DRAFT_HASH_AND_COMPLETION',hash(bytes)===PASSED_READ_DRAFT_SHA&&m.kind==='BETA_RUNTIME_READ_GRANT_DRAFT_ONLY'&&m.schemaVersion===1&&m.installReady===false&&m.readyToApply===false&&m.grantPlanApproved===false&&m.applicationPrivilegePlanComplete===false&&m.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&m.writeDraftReviewSha256===PASSED_WRITE_SHA&&m.readColumnEvidenceSha256===PASSED_READ_SHA&&m.readGrantProposals.length===56&&m.noRuntimeSelectProposed.length===11&&m.grantSqlApplied===false&&s.kind==='BETA_RUNTIME_READ_GRANT_DRAFT_COMPLETE'&&s.file==='runtime-read-grant-draft.review.json'&&s.bytes===bytes.length&&s.sha256===PASSED_READ_DRAFT_SHA&&s.currentCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&s.readProposals===56&&s.noSelectProposed===11&&s.grantSqlApplied===false);
 p.inputs.push({filename,sha256:PASSED_READ_DRAFT_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});p.passedRead=m;console.log('PinnedUnappliedReadAndWriteGrantDrafts=PASS');return p;
}
function parentPreviewSelfTests(){
 let count=0;function test(work,expected){const previous=checkpointCheck;let ok=false;try{ok=Boolean(work());}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;}finally{checkpointCheck=previous;}need(ok===expected,'SELF_TEST_FAILED');count++;}
 test(()=>PARENT_SITE_SPECS.length===9&&new Set(PARENT_SITE_SPECS.map(s=>s.fn)).size===6,true);
 test(()=>PARENT_HELPER_SPECS.length===7&&new Set(PARENT_HELPER_SPECS.map(s=>s.fn)).size===7,true);
 test(()=>PARENT_LOCKER_ACCESS.length===6&&PARENT_LOCKER_ACCESS.filter(s=>s.update.length).length===4,true);
 for(const spec of PARENT_SITE_SPECS){test(()=>{const spaced=spec.original.replace(/ /g,'\n  '),matches=Array.from(spaced.matchAll(parentSqlPattern(spec.original)));return matches.length===1&&matches[0][0]===spaced;},true);test(()=>{const local=spec.original,b=parentModeBranch(local,spec.beta);return b.includes(local)&&b.includes(spec.beta)&&b.endsWith('END IF;')&&b.replace(b,local)===local;},true);}
 test(()=>PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_message_report').query.endsWith('FOR SHARE OF r')&&PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_report_event').query.endsWith('FOR SHARE OF r')&&PARENT_HELPER_SPECS.find(s=>s.fn==='lock_seen_review_access').query.endsWith('FOR SHARE OF a'),true);
 test(()=>PARENT_LOCKER_ACCESS.filter(a=>a.update.length).map(a=>a.table).sort().join(',')==='citation_review_requests,citizen_citation_access,citizen_report_threads,citizen_reports',true);
 test(()=>PARENT_LOCKER_ACCESS.filter(a=>!a.update.length).map(a=>a.table).sort().join(',')==='citizen_report_status_events,citizen_report_thread_messages',true);
 console.log('ParentSqlBoundaryRegressionSelfTests='+count+' PASS');
}
function materializeParentPreview(ts,p){
 const oldReads=materializeReadDraft(ts,p);stage='PARENT_NINE_SQL_SOURCE_EDITS';parentCheck('PASSED_READ_PROPOSALS_REPRODUCED',sameData(oldReads.proposals,p.passedRead.readGrantProposals));const b=p.bundle,oldSql=b.candidatePublicSchemaSql,before=definitionSet(oldSql),patched=editParentPublicSql(oldSql),after=definitionSet(patched.sql),schema=schemaFacts(oldSql).columns;
 parentCheck('PUBLIC_OBJECT_COUNTS_UNCHANGED',before.functions.size===50&&after.functions.size===50&&sameData(Array.from(before.tables),Array.from(after.tables))&&before.tables.size===67&&sameData(before.triggers,after.triggers)&&before.triggers.length===79&&sameData(Array.from(schema),Array.from(schemaFacts(patched.sql).columns)));
 const modified=new Set(patched.edits.map(e=>e.function)),changes=[];for(const [name,fn]of before.functions){const next=after.functions.get(name);parentCheck('PUBLIC_FUNCTION_HEADER_AND_SECURITY_'+name,next&&fn.security===next.security);if(modified.has(name))changes.push({name,beforeBodySha256:hash(fn.body),afterBodySha256:hash(next.body),editedStatementCount:patched.edits.filter(e=>e.function===name).length});else parentCheck('OTHER_FUNCTION_BODY_UNCHANGED_'+name,fn.body===next.body);}
 const helpers=PARENT_HELPER_SPECS.map(s=>makeParentHelper(s,b.proposedDeploymentId,oldSql)),knownPrivate=[b.draftPrivateDeploymentGateSql,b.priorRosterHelper.sql].concat(b.accidentHelpers.map(h=>h.sql),b.additionalLookupHelpers.map(h=>h.sql)),names=new Set();for(const sql of knownPrivate)for(const name of definitionSet(sql).functions.keys())names.add(name);parentCheck('EXISTING_NINE_PRIVATE_DEFINITIONS',names.size===9);
 for(const helper of helpers){const parsed=definitionSet(helper.sql),fn=parsed.functions.get(helper.function);parentCheck('NEW_FIXED_PRIVATE_HELPER_'+helper.function,parsed.functions.size===1&&parsed.tables.size===0&&parsed.triggers.length===0&&!names.has(helper.function)&&fn&&fn.security==='DEFINER'&&fn.explicitSearchPath&&hash(fn.body)===helper.bodySha256&&lexicalWriteEvents(fn.body,schema).length===0&&!/\b(?:EXECUTE|INSERT|DELETE|TRUNCATE|ALTER|DROP|GRANT|REVOKE)\b/i.test(fn.body));names.add(helper.function);}
 parentCheck('SIXTEEN_TOTAL_PRIVATE_DEFINITIONS',names.size===16);const ownerGrants=[],conditional=[];
 for(const entry of PARENT_LOCKER_ACCESS){parentCheck('LOCKER_SELECTED_COLUMNS',schema.has(entry.table)&&entry.select.every(c=>schema.get(entry.table).includes(c))&&entry.update.every(c=>entry.select.includes(c)));ownerGrants.push('GRANT SELECT('+entry.select.join(',')+')'+(entry.update.length?',UPDATE('+entry.update.join(',')+')':'')+' ON TABLE public.'+entry.table+' TO '+PARENT_LOCKER+';');const rule={table:'public.'+entry.table,selectLocker:'CREATE POLICY beta_parent_'+entry.table+'_read ON public.'+entry.table+' FOR SELECT TO '+PARENT_LOCKER+' USING(true);',meaning:'REVIEW_ONLY_IF_TABLE_RLS_ALREADY_ENABLED_NO_AUTOMATIC_FLAG_CHANGE'};if(entry.update.length)rule.lockLocker='CREATE POLICY beta_parent_'+entry.table+'_lock ON public.'+entry.table+' FOR UPDATE TO '+PARENT_LOCKER+' USING(true) WITH CHECK(true);';conditional.push(rule);}
 const definitions=helpers.flatMap(h=>[h.sql,'REVOKE ALL ON FUNCTION '+h.name+' FROM PUBLIC;','GRANT EXECUTE ON FUNCTION '+h.name+' TO '+PARENT_RUNTIME+';']),execute=helpers.map(h=>'GRANT EXECUTE ON FUNCTION '+h.name+' TO '+PARENT_RUNTIME+';'),oldRoles=b.roleSpecificSqlReviewData,roles=Object.assign({},oldRoles,{ownerSetup:oldRoles.ownerSetup.concat(ownerGrants),lockerDefinition:oldRoles.lockerDefinition.concat(definitions),conditionalPoliciesWhenTableRlsEnabled:oldRoles.conditionalPoliciesWhenTableRlsEnabled.concat(conditional),prerequisites:oldRoles.prerequisites.concat(['Parent lock helpers and 13 grant deltas are SQL review data, not installed or tested.','Local native statements retained verbatim; original caller checks/lock order/outcome statements outside nine edits unchanged.','No runtime parent-table UPDATE is proposed; six fixed table-read grants and four key-lock UPDATE grants target only the non-login locker.','Joined helpers retain the original eligibility joins and exact OF r/OF a targets; no generalized table/SQL selector.','Native scope refusals, FOUND/INTO/error/lock/concurrency semantics and caller business paths need separately approved PostgreSQL tests.'])});
 parentCheck('EXACT_SIX_OWNER_SEVEN_EXECUTE_GRANT_DELTA',ownerGrants.length===6&&execute.length===7&&ownerGrants.every(s=>s.endsWith('TO '+PARENT_LOCKER+';'))&&execute.every(s=>s.startsWith('GRANT EXECUTE ON FUNCTION private_beta.')&&s.endsWith('TO '+PARENT_RUNTIME+';'))&&!ownerGrants.some(s=>s.includes(PARENT_RUNTIME)));
 parentCheck('ORIGINAL_ROLE_COLLECTIONS_UNCHANGED',sameData(roles.adminSetup,oldRoles.adminSetup)&&sameData(roles.ownerFinalize,oldRoles.ownerFinalize)&&sameData(roles.ownerSetup.slice(0,oldRoles.ownerSetup.length),oldRoles.ownerSetup)&&sameData(roles.lockerDefinition.slice(0,oldRoles.lockerDefinition.length),oldRoles.lockerDefinition));
 return {sql:patched.sql,edits:patched.edits,changes,helpers,roles,newGrants:ownerGrants.concat(execute),lockerAccess:PARENT_LOCKER_ACCESS,sourceModules:b.sourceModules};
}
function publishParentPreview(p,result){
 stage='FINAL_PARENT_PREVIEW_INPUT_RECHECK';recheck(p);const b=p.bundle,report=Object.assign({},b,{kind:'BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,priorReferenceReviewFolder:CURRENT_CANDIDATE_FOLDER,priorReferenceReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,readDraftReviewSha256:PASSED_READ_DRAFT_SHA,candidatePublicSchemaSql:result.sql,candidatePublicSchemaSqlSha256:hash(result.sql),parentLockHelpers:result.helpers,parentLockSourceEdits:result.edits,parentLockPublicFunctionChanges:result.changes,parentLockerColumnAccess:result.lockerAccess,parentLockProposedGrantStatements:result.newGrants,roleSpecificSqlReviewData:result.roles,parentLockPreview:{helperRevision:1,unchangedTypeScriptModules:44,newTypeScriptModules:0,publicFunctionsChangedRelativeToPrior:6,sourceSqlStatementsAdapted:9,newPrivateHelpers:7,totalPrivateFunctions:16,newGrantStatements:13,runtimeTableUpdateGrantDelta:0,sourceShapeRegressionSelfTests:24,applicationSourceChanged:false,sqlExecuted:false,grantSqlApplied:false,databaseConnected:false,inheritedTypeScriptResultsReusedNotRerun:true,historyAccessBinding:'UNRESOLVED_SOURCE_BINDING_NOT_DECLARED_UNDER_READINCIDENT',historyAndOtherReadAnnotations:'NOT_CLEARED_BY_PARENT_LOCK_PREVIEW',nativeSqlSemanticsRuntimeLoginBusinessAndConcurrency:'NOT_TESTED',businessFixtureApproval:'NOT_REQUESTED_OR_GRANTED_BY_THIS_LOCAL_PREVIEW',existingEightRowRehearsalScope:'DOES_NOT_AUTHORIZE_NEW_OPERATIONAL_FIXTURES'},createdAt:new Date().toISOString()});
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const rel=path.win32.relative(ROOT,p.reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-parent-lock-sql-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'parent-lock-sql-integration.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_COMPLETE',schemaVersion:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,file:'parent-lock-sql-integration.review.json',bytes:bytes.length,sha256:hash(bytes),priorReferenceReviewSha256:CURRENT_CANDIDATE_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,readDraftReviewSha256:PASSED_READ_DRAFT_SHA,sourceFilesVerified:108,typeScriptDraftModulesUnchanged:44,publicFunctions:50,publicTables:67,triggers:79,changedPublicFunctions:6,changedStatementSites:9,newPrivateHelpers:7,totalPrivateFunctions:16,newGrantStatementsDrafted:13,runtimeTableUpdateGrantDelta:0,sqlExecuted:false,grantsApplied:false,applicationSourceModified:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('PriorUnapprovedRead56AndWrite63Proposals=REPRODUCED_UNCHANGED_NOT_APPLIED');console.log('TypeScriptDraftModules=44_BYTE_IDENTICAL_NO_NEW_MODULES');console.log('InheritedTypeScriptResults=REUSED_NOT_REEXECUTED');console.log('PublicSqlAdaptedStatements=9_IN_SIX_FUNCTIONS');console.log('AllBytesOutsideNineStatementEdits=RESTORATION_CHECK_PASSED');console.log('OriginalLocalSqlStatements=VERBATIM_IN_LOCAL_BRANCHES');console.log('Other44PublicFunctionBodiesTablesAndTriggers=UNCHANGED');console.log('ExistingActorChecksOutcomesAndCallerOrderOutsideEdits=BYTE_IDENTICAL');console.log('CallerPerformAndSelectIntoShapes=RETAINED_NOT_A_SQL_FOUND_SEMANTICS_TEST');console.log('JoinedMessageAndStatusPaths=FOR_SHARE_OF_REPORT_ALIAS_ONLY');console.log('JoinedReviewAccessPath=FOR_SHARE_OF_ACCESS_ALIAS_ONLY');console.log('NewPrivateParentHelpersDrafted=7');console.log('TotalPrivateDefinitions=16');console.log('NewLockerTableReadGrants=6');console.log('NewLockerKeyUpdateGrants=4_COMBINED_WITH_SELECTED_READS');console.log('NewRuntimeFunctionExecuteGrants=7');console.log('NewGrantStatementsDrafted=13_NOT_EXECUTED');console.log('NewRuntimeParentTableUpdateGrants=0');console.log('NewLockerMessageOrStatusEventUpdateGrants=0');console.log('RlsAndConstraintFlagsChanged=false');console.log('HistoryAccessBindingAndOtherReadAnnotations=STILL_UNRESOLVED');
 for(const h of result.helpers)console.log('ParentHelperDraft='+h.function+' Lock='+h.lockClause+' ReadyToApply=false');console.log('ReviewFolderName='+folder);console.log('ParentLockSqlIntegrationMetadataSHA256='+summary.sha256);console.log('BETA_PARENT_LOCK_SQL_INTEGRATION_PREVIEW_PREPARED');console.log('SqlCompilationNativePrivilegesFoundSemanticsAndBusinessPaths=NOT_TESTED');console.log('RealRuntimeLoginAndConcurrency=NOT_TESTED');console.log('ApplicationSqlPgDriverOrPriorHelperProgramsExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsRolesOrRlsApplied=false');console.log('NewOperationalFixtureApproval=NOT_REQUESTED');console.log('BetaDeploymentReady=false');
}


// New source-only reconciliation; old producers are copied utilities, never imported.
const ACCESS_PARENT_FOLDER='beta-parent-lock-sql-2026-12-05T23-50-00-448Z-09b33c2c-d340-470f-acf2-eebc6e2699e9';
const ACCESS_PARENT_SHA='0834279f592e0a8fabc278d69b1ab3a0c4de301b043d8fc62f3e6ddc5cd2ea3a';
const ACCESS_SCOPE_TEMPLATE_SHA='3399ffc383959eb95fb76dfd7468f42bb0ff2cec7ef5469470404caa8bf0f080';
const ACCESS_PREDICATE='(i.reported_by_officer_id = $2 OR $3::boolean OR EXISTS ( SELECT 1 FROM incident_assignments a WHERE a.incident_id = i.id AND a.officer_id = $2 AND a.revoked_at IS NULL))';
const ACCESS_PINNED_MULTILINE_PREDICATE="(i.reported_by_officer_id = $2 OR $3::boolean OR EXISTS (\n  SELECT 1 FROM incident_assignments a WHERE a.incident_id = i.id\n  AND a.officer_id = $2 AND a.revoked_at IS NULL))";
const ACCESS_SECTIONS=['detail','history','parties','assignments','edit-history'];
const ACCESS_MAP_KEYS=['history','parties','assignments','edit-history'];
const ACCESS_TEMPLATE_MARKER='__PINNED_INCIDENT_ACCESS__';
const ACCESS_DETAIL_SQL='SELECT i.*, o.police_id AS updated_by_police_id, o.first_name AS updated_by_first_name, o.last_name AS updated_by_last_name FROM incidents i LEFT JOIN officers o ON o.id = i.updated_by_officer_id WHERE i.id = $1 AND '+ACCESS_TEMPLATE_MARKER;
const ACCESS_HISTORY_SQL=Object.freeze({
 history:'SELECT h.*, o.police_id AS updated_by_police_id, o.first_name AS updated_by_first_name, o.last_name AS updated_by_last_name FROM incident_status_history h JOIN incidents i ON i.id = h.incident_id LEFT JOIN officers o ON o.id = h.updated_by_officer_id WHERE i.id = $1 AND '+ACCESS_TEMPLATE_MARKER+' ORDER BY h.created_at, h.id',
 'edit-history':'SELECT h.*, o.police_id AS edited_by_police_id, o.first_name AS edited_by_first_name, o.last_name AS edited_by_last_name FROM incident_edit_history h JOIN incidents i ON i.id = h.incident_id JOIN officers o ON o.id = h.edited_by_officer_id WHERE i.id = $1 AND '+ACCESS_TEMPLATE_MARKER+' ORDER BY h.created_at, h.id'
});
function accessCheck(tag,ok){checkpoint('ACCESS_READ_'+tag,ok);}
function accessVariable(ts,sf,name,root){const candidates=nodes(ts,root||sf,n=>ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.name.text===name);accessCheck('ONE_CONST_'+name,candidates.length===1&&candidates[0].initializer&&ts.isVariableDeclarationList(candidates[0].parent)&&(candidates[0].parent.flags&ts.NodeFlags.Const)!==0);return candidates[0];}
function accessSqlTemplate(ts,sf,node){accessCheck('ONE_FIXED_ACCESS_INTERPOLATION',ts.isTemplateExpression(node)&&node.templateSpans.length===1&&ts.isIdentifier(node.templateSpans[0].expression)&&node.templateSpans[0].expression.text==='access');return compactSql(node.head.text+ACCESS_TEMPLATE_MARKER+node.templateSpans[0].literal.text);}
function proveIncidentAccessSource(ts,text){
 const file='routes/incidentRoutes.ts',sf=parsed(ts,file,text),binding=accessVariable(ts,sf,'access');
 accessCheck('MODULE_CONST_VISIBILITY_LITERAL',ts.isVariableStatement(binding.parent.parent)&&binding.parent.parent.parent===sf&&ts.isNoSubstitutionTemplateLiteral(binding.initializer)&&compactSql(binding.initializer.text)===compactSql(ACCESS_PREDICATE));
 const uses=nodes(ts,sf,n=>ts.isIdentifier(n)&&n.text==='access');accessCheck('NO_ACCESS_SHADOW_OR_NON_TEMPLATE_USE',uses.length>=6&&uses.every(n=>n===binding.name||(ts.isTemplateSpan(n.parent)&&n.parent.expression===n)));
 const declarations=nodes(ts,sf,n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text==='readIncident');accessCheck('ONE_READ_INCIDENT',declarations.length===1&&declarations[0].body);const fn=declarations[0];
 accessCheck('THREE_NAMED_READ_PARAMETERS',fn.parameters.length===3&&fn.parameters.every((p,i)=>ts.isIdentifier(p.name)&&p.name.text===['req','res','section'][i]));
 const actor=accessVariable(ts,sf,'user',fn);accessCheck('ACTOR_FROM_AUTHENTICATED_REQUEST',compactSource(actor.initializer.getText(sf))==='userOf(req)');
 const values=accessVariable(ts,sf,'values',fn);accessCheck('THREE_FIXED_PARAMETER_EXPRESSIONS',ts.isArrayLiteralExpression(values.initializer)&&values.initializer.elements.length===3&&values.initializer.elements.every((n,i)=>compactSource(n.getText(sf))===compactSource(['idOf(req.params.incidentId)','user.userId',"user.role === 'ADMIN'"][i])));
 const queries=accessVariable(ts,sf,'queries',fn),object=queries.initializer;accessCheck('FOUR_FIXED_QUERY_KEYS',ts.isObjectLiteralExpression(object)&&object.properties.length===4&&object.properties.every((p,i)=>ts.isPropertyAssignment(p)&&(ts.isIdentifier(p.name)||ts.isStringLiteral(p.name))&&p.name.text===ACCESS_MAP_KEYS[i]));
 const templates=new Map();for(const prop of object.properties)templates.set(prop.name.text,accessSqlTemplate(ts,sf,prop.initializer));
 for(const name of ['history','edit-history'])accessCheck('EXACT_'+name+'_SQL_WITH_SHARED_VISIBILITY',templates.get(name)===compactSql(ACCESS_HISTORY_SQL[name]));
 const mapUses=nodes(ts,fn,n=>ts.isIdentifier(n)&&n.text==='queries');accessCheck('QUERY_MAP_NOT_ESCAPED_OR_MUTATED',mapUses.length===2&&mapUses[0]===queries.name);
 const calls=nodes(ts,fn,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');
 const selected=calls.filter(n=>n.arguments.length===2&&ts.isElementAccessExpression(n.arguments[0])&&ts.isIdentifier(n.arguments[0].expression)&&n.arguments[0].expression.text==='queries');accessCheck('ONE_BOUND_MAP_QUERY',selected.length===1&&selected[0].expression.expression.getText(sf)==='client'&&ts.isIdentifier(selected[0].arguments[0].argumentExpression)&&selected[0].arguments[0].argumentExpression.text==='section'&&selected[0].arguments[1].getText(sf)==='values');
 const detail=calls.filter(n=>n.arguments.length===2&&ts.isTemplateExpression(n.arguments[0]));accessCheck('ONE_BOUND_INITIAL_INCIDENT_READ',detail.length===1&&detail[0].expression.expression.getText(sf)==='client'&&detail[0].arguments[1].getText(sf)==='values'&&accessSqlTemplate(ts,sf,detail[0].arguments[0])===compactSql(ACCESS_DETAIL_SQL));
 const literal=(word)=>calls.filter(n=>n.arguments.length===1&&ts.isStringLiteralLike(n.arguments[0])&&n.arguments[0].text===word),begin=literal('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'),commit=literal('COMMIT'),scope=nodes(ts,fn,n=>ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='requireReviewedIncidentScope');
 accessCheck('SAME_CLIENT_READ_SCOPE_ORDER',begin.length===1&&commit.length===1&&scope.length===1&&scope[0].arguments.length===1&&scope[0].arguments[0].getText(sf)==='client'&&begin[0].getStart(sf)<scope[0].getStart(sf)&&scope[0].getStart(sf)<detail[0].getStart(sf)&&detail[0].getStart(sf)<selected[0].getStart(sf)&&selected[0].getStart(sf)<commit[0].getStart(sf));
 const routeCalls=nodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==='readIncident');accessCheck('FIVE_FIXED_ROUTE_SECTION_CALLS',routeCalls.length===5&&routeCalls.every(n=>n.arguments.length===3&&n.arguments[0].getText(sf)==='req'&&n.arguments[1].getText(sf)==='res'&&ts.isStringLiteral(n.arguments[2]))&&sameData(routeCalls.map(n=>n.arguments[2].text).sort(),ACCESS_SECTIONS.slice().sort()));
 return {file,sourceModuleSha256:hash(text),bindingSite:siteLocation(sf,binding,file),bindingKind:'MODULE_CONST_NO_SUBSTITUTION_TEMPLATE',predicateNormalizedSha256:hash(compactSql(binding.initializer.text)),visibilityCases:['BOUND_REPORTING_OFFICER','BOUND_ADMIN_BOOLEAN','BOUND_NON_REVOKED_INCIDENT_ASSIGNMENT'],parameterExpressions:['idOf(req.params.incidentId)','user.userId',"user.role === 'ADMIN'"],fixedRouteSections:ACCESS_SECTIONS.slice(),routeCallSites:routeCalls.map(n=>siteLocation(sf,n,file)),sharedFilterQueryCount:5,initialIncidentReadSite:siteLocation(sf,detail[0],file),selectedQuerySite:siteLocation(sf,selected[0],file),transaction:'REPEATABLE_READ_READ_ONLY',scopeBeforeFirstRecordRead:true,runtimeOrMiddlewareAuthorizationTested:false,proofMeaning:'BOUND_SOURCE_SHAPE_ONLY_NOT_AUTHENTICATED_RUNTIME_OR_CONCURRENCY_PROOF'};
}
function proveInvokerExtraReads(sql,schema,readProposals){
 const definitions=definitionSet(sql),thread=definitions.functions.get('public.guard_citizen_report_thread_message_insert'),seen=definitions.functions.get('public.guard_citizen_update_seen_insert');
 accessCheck('CURRENT_INVOKER_FUNCTIONS',thread&&seen&&thread.security!=='DEFINER'&&seen.security!=='DEFINER');
 const discovery='SELECT t.report_id,t.citizen_id,t.starter_command_id,t.created_at INTO discovered FROM public.citizen_report_threads t WHERE t.id=NEW.thread_id;',star='SELECT * INTO n FROM public.citizen_update_events WHERE id=NEW.update_id AND citizen_id=NEW.citizen_id;';
 const threadBody=compactSql(thread.body),seenBody=compactSql(seen.body),local="IF pg_catalog.current_database()='police_app_rebuild_012_test' THEN";
 accessCheck('UNCONDITIONAL_THREAD_DISCOVERY_BEFORE_MODE_BRANCH',threadBody.split(discovery).length===2&&threadBody.indexOf(discovery)<threadBody.indexOf(local)&&threadBody.includes("IF NOT private_beta.runtime_context_valid('CORE') THEN")&&threadBody.indexOf(discovery)>threadBody.indexOf('END IF;'));
 accessCheck('PARENT_THREAD_HELPER_IS_NOT_A_SUBSTITUTE_FOR_EARLY_READ',threadBody.includes('FROM private_beta.lock_report_thread_parent(NEW.thread_id) t;')&&threadBody.includes('discovered.starter_command_id')&&threadBody.includes('locked_thread.created_at'));
 accessCheck('SEEN_ROWTYPE_AND_STAR_BEFORE_MODE_BRANCH',seenBody.includes('DECLARE n public.citizen_update_events%ROWTYPE;')&&seenBody.split(star).length===2&&seenBody.indexOf(star)<seenBody.indexOf(local)&&seenBody.includes("NOT private_beta.runtime_context_valid('CORE')")&&seenBody.includes("current_setting('transaction_isolation')<>'read committed'"));
 const t=readProposals.find(r=>r.relation==='public.citizen_report_threads'),e=readProposals.find(r=>r.relation==='public.citizen_update_events');
 accessCheck('THREAD_FIVE_READ_COLUMNS_ALREADY_PROPOSED',t&&sameData(t.columns,unique(['id','report_id','citizen_id','starter_command_id','created_at']))&&t.columns.every(c=>schema.get('citizen_report_threads').includes(c)));
 accessCheck('SEEN_TWELVE_COLUMNS_ALREADY_PROPOSED',e&&schema.get('citizen_update_events').length===12&&sameData(e.columns,unique(schema.get('citizen_update_events')))&&e.columns.includes('review_version'));
 return [{relation:t.relation,sourceFunction:thread.name||'public.guard_citizen_report_thread_message_insert',sourceFunctionBodySha256:hash(thread.body),proof:'UNCONDITIONAL_BOUND_DISCOVERY_SELECT_PRECEDES_LOCAL_BETA_BRANCH',columns:t.columns,retainedAdditionalColumns:['created_at','starter_command_id'],actorAndBusinessTriggerExecutionTested:false},{relation:e.relation,sourceFunction:seen.name||'public.guard_citizen_update_seen_insert',sourceFunctionBodySha256:hash(seen.body),proof:'SELECT_STAR_INTO_TYPED_RECORD_IN_INVOKER_FUNCTION_BEFORE_MODE_BRANCH',columns:e.columns,retainedAdditionalColumns:['review_version'],actorAndBusinessTriggerExecutionTested:false}];
}
function accessPredicateLayoutSelfTests(){
 let count=0;const actual=ACCESS_PINNED_MULTILINE_PREDICATE,expected=compactSql(ACCESS_PREDICATE);function test(ok){need(ok,'SELF_TEST_FAILED');count++;}
 test(compactSql(actual)===expected);
 test(actual.includes('EXISTS (\n  SELECT')&&actual.includes('i.id\n  AND'));
 test(compactSql(actual.replace(/\n  /g,'\r\n\t'))===expected);
 test(compactSql(actual).includes('EXISTS ( SELECT'));
 for(const changed of [
  actual.replace('a.revoked_at IS NULL','TRUE'),
  actual.replace('OR $3::boolean','OR TRUE'),
  actual.replace('i.reported_by_officer_id = $2','i.reported_by_officer_id = $1'),
  actual.replace('a.incident_id = i.id','a.incident_id = $2'),
  actual.replace('a.officer_id = $2','a.officer_id = $1'),
  actual.replace('incident_assignments','incident_parties'),
  actual.replace('$3::boolean','$3'),
  actual+' OR TRUE',
  actual.slice(0,-1),
  actual.replace('a.revoked_at IS NULL','a.revoked_at IS NOT NULL')
 ])test(changed!==actual&&compactSql(changed)!==expected);
 console.log('AccessPredicateLayoutRegressionSelfTests='+count+' PASS');
 console.log('PinnedMultilineVisibilityPredicateLayout=REGRESSION_COVERED');
 console.log('ReporterAdminAssignmentBindingAndRevocationChangesStillRefused=PASS');
}
function accessFixtureSource(){
 const qt=String.fromCharCode(96),interpolation='${access}',template=sql=>qt+sql.replace(ACCESS_TEMPLATE_MARKER,interpolation)+qt;
 const map=ACCESS_MAP_KEYS.map(name=>JSON.stringify(name)+':'+template(ACCESS_HISTORY_SQL[name]||'SELECT 1 WHERE '+ACCESS_TEMPLATE_MARKER)).join(',');
 return 'const access='+qt+ACCESS_PINNED_MULTILINE_PREDICATE+qt+';\nasync function readIncident(req:any,res:any,section:any){\nconst user=userOf(req);const values=[idOf(req.params.incidentId),user.userId,user.role===\'ADMIN\'];\nawait client.query(\'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY\');await requireReviewedIncidentScope(client);const incident=await client.query('+template(ACCESS_DETAIL_SQL)+',values);const queries={'+map+'};const data=await client.query(queries[section],values);await client.query(\'COMMIT\');}\n'+ACCESS_SECTIONS.map(s=>'readIncident(req,res,'+JSON.stringify(s)+');').join('\n');
}
function accessSourceRegressionSelfTests(ts){
 let count=0;const good=accessFixtureSource();function test(text,expected){const previous=checkpointCheck;let result=false;try{result=Boolean(proveIncidentAccessSource(ts,text));}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;}finally{checkpointCheck=previous;}need(result===expected,'SELF_TEST_FAILED');count++;}
 test(good,true);test(good.replace('const access=','let access='),false);test(good.replace('a.revoked_at IS NULL','TRUE'),false);test(good.replace('OR $3::boolean','OR TRUE'),false);test(good.replace('i.reported_by_officer_id = $2','i.reported_by_officer_id = $1'),false);test(good.replace('const values=','let values='),false);test(good.replace("user.role==='ADMIN'","user.role==='OFFICER'"),false);test(good.replace('idOf(req.params.incidentId)','req.params.incidentId'),false);test(good.replace('incident_status_history h','incident_edit_history h'),false);test(good.replace('incident_edit_history h','incident_status_history h'),false);test(good.replace('ORDER BY h.created_at, h.id','ORDER BY h.id'),false);test(good.replace('queries[section],values','queries[section],req.query'),false);test(good.replace('const queries=','let queries='),false);test(good.replace('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY','BEGIN'),false);test(good.replace('await requireReviewedIncidentScope(client);',''),false);test(good.replace('await requireReviewedIncidentScope(client);','await requireReviewedIncidentScope(otherClient);'),false);test(good+'\naccess="TRUE";',false);test(good+'\nconst leaked=queries;',true);
 test(good.replace('const data=await client.query','queries.history="SELECT 1";const data=await client.query'),false);test(good.replace('readIncident(req,res,"history");','readIncident(req,res,req.params.section);'),false);test(good+'\nreadIncident(req,res,"history");',false);test(good.replace('"history":','["history"]:'),false);test(good.replace('${access}','${req.query.filter}'),false);
 console.log('HistoryAccessSourceRegressionSelfTests='+count+' PASS');console.log('ConstPredicateBoundParametersFixedRoutesAndSameClientOrder=CHECKED_BY_SOURCE_PROOFS_NOT_APP_EXECUTION');
}
function loadAccessParentCheckpoint(p,result){
 stage='PINNED_PARENT_ACCESS_CHECKPOINT';const folder=path.join(p.reviewRoot,ACCESS_PARENT_FOLDER),filename=path.join(folder,'parent-lock-sql-integration.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(filename,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),b=json(bytes),s=json(summaryBytes);
 accessCheck('PARENT_HASH_AND_COMPLETION',hash(bytes)===ACCESS_PARENT_SHA&&b.kind==='BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_ONLY'&&b.schemaVersion===1&&b.installReady===false&&b.readyToApply===false&&b.grantPlanApproved===false&&b.applicationPrivilegePlanComplete===false&&s.kind==='BETA_PARENT_LOCK_SQL_INTEGRATION_REVIEW_COMPLETE'&&s.file==='parent-lock-sql-integration.review.json'&&s.sha256===ACCESS_PARENT_SHA&&s.bytes===bytes.length&&s.typeScriptDraftModulesUnchanged===44&&s.totalPrivateFunctions===16);
 accessCheck('PARENT_RECONSTRUCTED_PUBLIC_SQL_HELPERS_AND_DELTAS',b.priorReferenceReviewSha256===CURRENT_CANDIDATE_SHA&&b.writeDraftReviewSha256===PASSED_WRITE_SHA&&b.readDraftReviewSha256===PASSED_READ_DRAFT_SHA&&b.candidatePublicSchemaSql===result.sql&&b.candidatePublicSchemaSqlSha256===hash(result.sql)&&sameData(b.parentLockSourceEdits,result.edits)&&sameData(b.parentLockPublicFunctionChanges,result.changes)&&sameData(b.parentLockHelpers,result.helpers)&&sameData(b.parentLockerColumnAccess,result.lockerAccess)&&sameData(b.parentLockProposedGrantStatements,result.newGrants)&&sameData(b.roleSpecificSqlReviewData,result.roles)&&sameData(b.sourceModules,p.bundle.sourceModules)&&sameData(b.sourceFileManifest,p.bundle.sourceFileManifest));
 p.inputs.push({filename,sha256:ACCESS_PARENT_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});console.log('PinnedCurrentParentSqlAndSixteenPrivateDefinitions=PASS');return b;
}
function accessConnectionNote(p,parent){
 const m=parent.sourceModules.find(x=>x.file==='Backend/src/services/deploymentScope.ts');accessCheck('PINNED_AUTHORED_POOL_SCOPE_TEMPLATE',m&&hash(m.text)===m.sha256&&m.sha256===ACCESS_SCOPE_TEMPLATE_SHA);
 return {sourceModuleSha256:m.sha256,authoredTemplateVerified:true,explicitDatabaseHostRuntimeUserTlsAndNoUriQueryOrHash:'INHERITED_DRAFT_SOURCE_NOT_CONNECTION_TESTED_HERE',explicitSearchPathSettingInPoolTemplate:false,evidence:!/search_path|pg_temp/.test(m.text),roleDefaultsTempAndSearchPath:'NOT_RESOLVED_BY_THIS_RECONCILIATION',actualFreshLogin:'NOT_TESTED',meaning:'A missing explicit pool search-path setting is a remaining session/default review item, not proof of an exploitable live configuration. Do not modify environment, source or roles automatically.'};
}
function publishAccessReconciliation(p,parent,history,invoker,connection){
 stage='ACCESS_FINAL_INPUT_RECHECK';recheck(p);const schema=schemaFacts(parent.candidatePublicSchemaSql).columns;
 const historical=[['history','public.incident_status_history'],['edit-history','public.incident_edit_history']].map(([section,relation])=>{const row=p.passedRead.readGrantProposals.find(r=>r.relation===relation);accessCheck('HISTORY_PROPOSAL_IS_EXACT_EXISTING_WHOLE_ROW_'+section,row&&sameData(row.columns,unique(schema.get(relation.slice(7)))));return {relation,section,sourceModuleSha256:history.sourceModuleSha256,predicateNormalizedSha256:history.predicateNormalizedSha256,proof:'FIXED_TEMPLATE_ALIAS_H_STAR_WITH_INITIAL_AUTHORIZED_INCIDENT_READ_AND_SAME_BOUND_ACCESS_PREDICATE',columns:row.columns,authenticatedRuntimeTested:false};});
 const report={kind:'BETA_ACCESS_READ_RECONCILIATION_ONLY',schemaVersion:1,helperRevision:2,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,parentSqlReviewSha256:ACCESS_PARENT_SHA,currentTypeScriptCandidateReviewSha256:CURRENT_CANDIDATE_SHA,readDraftReviewSha256:PASSED_READ_DRAFT_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,unchangedTypeScriptModules:44,effectiveModuleCount:114,privateDefinitions:16,historySourceProof:history,historyReadAnnotations:historical,invokerReadAnnotations:invoker,priorReadGrantProposalsUnchanged:p.passedRead.readGrantProposals,priorWriteGrantProposalsUnchanged:p.passedWrite.writeGrantProposals,priorNoRuntimeSelectProposed:p.passedRead.noRuntimeSelectProposed,priorWarningLabelsPreserved:true,annotationOverlayOnly:true,targetedReadAnnotationsSourceReconciled:4,connectionContractNote:connection,staticUnresolvedQuerySitesRetained:p.readColumns.staticUnresolvedQuerySites,staticWarningCount:26,newGrantStatementsDrafted:0,grantSqlApplied:false,databaseOrNetworkConnected:false,envOrCertificatesRead:false,applicationOrSqlCodeExecuted:false,sourceModified:false,sourceSqlOrRecordsIncluded:false,scope:'Four source-shape annotations only. Old proposals and original warning labels are unchanged; this overlay is not a full grant plan, authorization proof, fresh-login test, global definer audit or successful business/lock/concurrency test.',remaining:['Session/search-path/default/temporary-schema and actual runtime-login contract','Schema/database/sequence/function and complete application permission reconciliation','Retained 26 static query warnings and feature/actor/branch/alias/RETURNING/whole-row review beyond the four named source annotations','Separately approved successful synthetic parent/business fixture tests and concurrent sessions','Local photo regression and later deployment/mobile validation'],createdAt:new Date().toISOString()};
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const relative=path.win32.relative(ROOT,p.reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-access-read-reconciliation-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'access-read-reconciliation.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_ACCESS_READ_RECONCILIATION_COMPLETE',schemaVersion:1,helperRevision:2,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,file:'access-read-reconciliation.review.json',bytes:bytes.length,sha256:hash(bytes),parentSqlReviewSha256:ACCESS_PARENT_SHA,currentTypeScriptCandidateReviewSha256:CURRENT_CANDIDATE_SHA,readDraftReviewSha256:PASSED_READ_DRAFT_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,unchangedTypeScriptModules:44,effectiveModuleCount:114,privateDefinitions:16,readProposalsUnchanged:56,writeProposalsUnchanged:63,targetedReadAnnotationsSourceReconciled:4,staticWarningsRetained:26,newGrantStatementsDrafted:0,grantSqlApplied:false,databaseConnected:false,sourceModified:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('HistoryAccessModuleConstAndFixedSqlPredicate=PASS');console.log('ReadIncidentThreeParameterExpressionsAndFiveFixedRouteCalls=PASS');console.log('HistoryQueriesSameVisibilityAndReadOnlySnapshotSourceOrder=PASS');console.log('TwoHistoryReadProposals=SOURCE_RECONCILED_NOT_RUNTIME_TESTED');console.log('ThreadCreatedAtAndStarterCommandRead=STILL_DIRECT_BEFORE_PARENT_HELPER_BRANCH');console.log('SeenUpdateEventWholeRowRead=TWELVE_COLUMNS_IN_INVOKER');console.log('TwoInvokerReadAdditions=SOURCE_RECONCILED_NOT_TRIGGER_TESTED');console.log('Read56AndWrite63ProposalsAndOriginalWarningLabels=BYTE_EQUIVALENT_DATA_UNAPPROVED');console.log('FourTargetedReadAnnotations=SOURCE_SHAPE_RECONCILED_ONLY');console.log('StaticUnresolvedQueryWarningsRetained=26');console.log('AuthoredPoolScopeTemplateHash=PASS');console.log('ExplicitPoolSearchPathSetting=NOT_PRESENT_SESSION_DEFAULT_REVIEW_REMAINS');console.log('FullProjectTypeScriptCheck=INHERITED_NOT_REEXECUTED');console.log('ReviewFolderName='+folder);console.log('AccessReadReconciliationMetadataSHA256='+summary.sha256);console.log('BETA_ACCESS_READ_RECONCILIATION_PREPARED');console.log('NewGrantStatementsDrafted=0');console.log('GrantsRolesRlsOrSessionSettingsApplied=false');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationSqlPgDriverOrPriorHelperProgramsExecuted=false');console.log('RealRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('CompleteApplicationGrantPlan=NOT_COMPLETED');console.log('BetaDeploymentReady=false');
}
// Case-preserving no-emit compiler utilities, copied at authoring time.
function typeCheck(ts,snapshots,overlays){
 const names=new Map([...snapshots].map(([id,s])=>[id,s.filename.replace(/\\/g,'/')]));const allowed=new Map(NEW_NAMES.map(n=>{const f=sourcePath(n).replace(/\\/g,'/');return[key(f),f];}));
 for(const id of overlays.keys())if(!names.has(id)){need(allowed.has(id),'COMPILER_CONFIG_REVIEW_REQUIRED');names.set(id,allowed.get(id));}const canonical=f=>names.get(key(f))||f;
 const checkedRead=f=>{const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');if(overlays.has(key(f)))return overlays.get(key(f));if(snapshots.has(key(f)))return snapshots.get(key(f)).text;return ts.sys.readFile(f);};
 const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,checkedRead);need(!config.error,'COMPILER_CONFIG_REVIEW_REQUIRED');const cfg=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:checkedRead},BACKEND,{},configPath);need(!cfg.errors.length&&cfg.fileNames.length>0&&(!cfg.projectReferences||!cfg.projectReferences.length),'COMPILER_CONFIG_REVIEW_REQUIRED');need(cfg.options.module===ts.ModuleKind.CommonJS,'COMMONJS_BACKEND_REVIEW_REQUIRED');need(cfg.options.strict===true&&cfg.options.noCheck!==true,'COMPILER_CONFIG_REVIEW_REQUIRED');
 const options={...cfg.options,noEmit:true,noEmitOnError:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[],forceConsistentCasingInFileNames:true};const host=ts.createCompilerHost(options),baseSource=host.getSourceFile.bind(host),baseExists=host.fileExists.bind(host),realpath=typeof host.realpath==='function'?host.realpath.bind(host):undefined,cache=new Map();
 host.readFile=f=>checkedRead(canonical(f));host.fileExists=f=>overlays.has(key(f))||snapshots.has(key(f))||baseExists(f);host.realpath=f=>names.has(key(f))?canonical(f):(realpath?realpath(f):f);host.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
 host.getSourceFile=(f,target,onError,fresh)=>{const id=key(f);if(overlays.has(id)||snapshots.has(id)){if(!fresh&&cache.has(id))return cache.get(id);const source=ts.createSourceFile(canonical(f),checkedRead(canonical(f)),target,true);cache.set(id,source);return source;}const n=path.basename(f).toLowerCase();need(!/^\.env(?:\.|$)/.test(n)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(n),'SENSITIVE_READ_REFUSED');return baseSource(f,target,onError,fresh);};
 const roots=cfg.fileNames.map(canonical);for(const id of overlays.keys())if(!roots.some(r=>key(r)===id))roots.push(canonical(id));console.log('CompilerCasePreservingRegisteredSources='+names.size);console.log('CompilerCasingChecks=ENABLED');return ts.getPreEmitDiagnostics(ts.createProgram(roots,options,host)).filter(d=>d.category===ts.DiagnosticCategory.Error);
}
function diagnostics(list,label){console.log(label+'ErrorCount='+list.length);for(const d of list.slice(0,30)){let where='configuration';if(d.file){const p=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0),rel=path.relative(BACKEND,d.file.fileName);where=(rel.startsWith('..')?'dependency/'+path.basename(d.file.fileName):rel).replace(/[^A-Za-z0-9_./\\-]/g,'_')+':'+(p.line+1)+':'+(p.character+1);}console.log(label+'Diagnostic=TS'+d.code+' '+where);}if(list.length>30)console.log(label+'DiagnosticsShown=30 of '+list.length);}


// Session contract extension: all role SQL is review data, never executed.
const SESSION_ACCESS_FOLDER='beta-access-read-reconciliation-2026-12-06T20-56-47-429Z-d67c6587-ef9a-4e55-93a5-65bc2fda0951';
const SESSION_ACCESS_SHA='2c811cd0cee72d64b2413630d34c18c347d2b26eda805dfe3658e236ad284730';
const SESSION_PATH='pg_catalog, public, pg_temp';
const SESSION_ROLE_DEFAULT_SQL='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;';
const SESSION_SCOPE_FILE='Backend/src/services/deploymentScope.ts';
const SESSION_VIRTUAL=VIRTUAL.concat(['services/betaReferenceLocks.ts']);
const NEW_NAMES=SESSION_VIRTUAL;
for(const name of ['SESSION_SOURCE_REVIEW_REQUIRED','SESSION_MOCK_FAILED','SESSION_MOCK_TRANSPILE_FAILED','BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','COMPILER_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED','COMMONJS_BACKEND_REVIEW_REQUIRED'])SAFE.add(name);
let sessionMockCase=null;
const SESSION_SHOW_BLOCK=String.raw`    // BETA SESSION CONTRACT DRAFT: do not repair a caller's session here.
    // The separately reviewed role/database default must be set before login.
    // SHOW does not resolve application relation/function names.
    const pathResult=await c.query('SHOW search_path');
    need(pathResult.rows.length===1
      && pathResult.rows[0]?.search_path==='pg_catalog, public, pg_temp');
`;
const SESSION_META_ADDITION=String.raw`      'pg_catalog.current_schemas(false)::pg_catalog.text[] AS session_effective_schemas,'+
      'COALESCE((SELECT n.nspname::pg_catalog.text FROM pg_catalog.pg_namespace n '+
      'WHERE n.oid=pg_catalog.pg_my_temp_schema()),\'\') AS session_temp_schema,'+
`;
const SESSION_EFFECTIVE_BLOCK=String.raw`    // current_schemas omits nonexistent schemas. If this backend owns a temp
    // namespace, only its catalog-derived name may occur, and only last.
    const sessionSchemas=r.session_effective_schemas, tempSchema=r.session_temp_schema;
    need(Array.isArray(sessionSchemas) && sessionSchemas[0]==='pg_catalog'
      && sessionSchemas[1]==='public' && typeof tempSchema==='string'
      && (tempSchema==='' ? sessionSchemas.length===2
        : /^pg_temp_[0-9]+$/.test(tempSchema) && sessionSchemas.length===3
          && sessionSchemas[2]===tempSchema));
`;
function sessionCheck(label,ok){checkpoint('SESSION_'+label,ok);}
function sessionSource(old){
 sessionCheck('SCOPE_TEMPLATE_PIN',hash(old)===ACCESS_SCOPE_TEMPLATE_SHA);
 const start="    const q=await c.query(\n      'SELECT current_database() AS database_name,current_user::text AS runtime_role,'+",meta="      'session_user::text AS session_role,deployment_id::text,deployment_scope,'+\n",ret="    return {mode,databaseName:'postgres',backupTestsEnabled:r.backup_tests_enabled,photosEnabled:false};";
 const edits=[{label:'BETA_SHOW_BEFORE_SCOPE_METADATA',old:start,value:SESSION_SHOW_BLOCK+start},{label:'EFFECTIVE_SCHEMA_METADATA_ONLY',old:meta,value:meta+SESSION_META_ADDITION},{label:'EFFECTIVE_SCHEMA_ASSERTION_BEFORE_BETA_RETURN',old:ret,value:SESSION_EFFECTIVE_BLOCK+ret}];
 let text=old;for(const e of edits){sessionCheck(e.label+'_UNIQUE',text.split(e.old).length===2);text=text.replace(e.old,e.value);}let restored=text;for(const e of edits.slice().reverse()){sessionCheck(e.label+'_RESTORATION_UNIQUE',restored.split(e.value).length===2);restored=restored.replace(e.value,e.old);}sessionCheck('ONLY_THREE_EXPLICIT_EDITS',restored===old);
 return {text,edits:edits.map(e=>({label:e.label,beforeSha256:hash(e.old),afterSha256:hash(e.value)}))};
}
function sessionDeclarations(ts,text){const sf=ts.createSourceFile('deploymentScope.ts',text,ts.ScriptTarget.Latest,true);sessionCheck('SCOPE_PARSE',sf.parseDiagnostics.length===0);const map=new Map();for(const n of sf.statements)if(ts.isFunctionDeclaration(n)&&n.name)map.set(n.name.text,n.getText(sf));return map;}
function loadPassedAccessReconciliation(p,parent,history,invoker,connection){
 stage='PINNED_PASSED_ACCESS_RECONCILIATION';const folder=path.join(p.reviewRoot,SESSION_ACCESS_FOLDER),filename=path.join(folder,'access-read-reconciliation.review.json'),summaryPath=path.join(folder,'review-summary.json'),bytes=read(filename,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),b=json(bytes),s=json(summaryBytes);
 sessionCheck('ACCESS_HASH_KIND_COMPLETION',hash(bytes)===SESSION_ACCESS_SHA&&b.kind==='BETA_ACCESS_READ_RECONCILIATION_ONLY'&&b.schemaVersion===1&&b.helperRevision===2&&b.installReady===false&&b.readyToApply===false&&b.grantPlanApproved===false&&b.applicationPrivilegePlanComplete===false&&s.kind==='BETA_ACCESS_READ_RECONCILIATION_COMPLETE'&&s.schemaVersion===1&&s.helperRevision===2&&s.file==='access-read-reconciliation.review.json'&&s.bytes===bytes.length&&s.sha256===SESSION_ACCESS_SHA&&s.unchangedTypeScriptModules===44&&s.effectiveModuleCount===114&&s.privateDefinitions===16&&s.readProposalsUnchanged===56&&s.writeProposalsUnchanged===63&&s.targetedReadAnnotationsSourceReconciled===4&&s.staticWarningsRetained===26&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 sessionCheck('ACCESS_PARENT_AND_PROPOSALS',b.parentSqlReviewSha256===ACCESS_PARENT_SHA&&b.currentTypeScriptCandidateReviewSha256===CURRENT_CANDIDATE_SHA&&b.readDraftReviewSha256===PASSED_READ_DRAFT_SHA&&b.writeDraftReviewSha256===PASSED_WRITE_SHA&&sameData(b.historySourceProof,history)&&sameData(b.invokerReadAnnotations,invoker)&&sameData(b.connectionContractNote,connection)&&sameData(b.priorReadGrantProposalsUnchanged,p.passedRead.readGrantProposals)&&sameData(b.priorWriteGrantProposalsUnchanged,p.passedWrite.writeGrantProposals)&&sameData(b.priorNoRuntimeSelectProposed,p.passedRead.noRuntimeSelectProposed)&&b.staticWarningCount===26&&b.targetedReadAnnotationsSourceReconciled===4&&b.newGrantStatementsDrafted===0&&b.grantSqlApplied===false&&b.databaseOrNetworkConnected===false);
 const schema=schemaFacts(parent.candidatePublicSchemaSql).columns;const expected=[['history','public.incident_status_history'],['edit-history','public.incident_edit_history']].map(([section,relation])=>{const row=p.passedRead.readGrantProposals.find(r=>r.relation===relation);sessionCheck('HISTORY_PROPOSAL_'+section,row&&sameData(row.columns,unique(schema.get(relation.slice(7)))));return {relation,section,sourceModuleSha256:history.sourceModuleSha256,predicateNormalizedSha256:history.predicateNormalizedSha256,proof:'FIXED_TEMPLATE_ALIAS_H_STAR_WITH_INITIAL_AUTHORIZED_INCIDENT_READ_AND_SAME_BOUND_ACCESS_PREDICATE',columns:row.columns,authenticatedRuntimeTested:false};});sessionCheck('TWO_HISTORY_ANNOTATIONS',sameData(b.historyReadAnnotations,expected));
 p.inputs.push({filename,sha256:SESSION_ACCESS_SHA,max:20*1024*1024,bytes:bytes.length},{filename:summaryPath,sha256:hash(summaryBytes),max:1024*1024,bytes:summaryBytes.length});console.log('PinnedPassedFourAnnotationReconciliation=PASS');console.log('UnapprovedRead56Write63AndAll26Warnings=REPRODUCED_UNCHANGED');return b;
}
function sessionSelfTests(old,draft){
 let count=0;function test(ok){need(ok,'SELF_TEST_FAILED');count++;}
 test(SESSION_ROLE_DEFAULT_SQL==='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;');
 test(!/\b(?:ALL|LOGIN|PASSWORD|GRANT|REVOKE|RESET)\b/.test(SESSION_ROLE_DEFAULT_SQL));
 test(SESSION_PATH==='pg_catalog, public, pg_temp');test(!/\b(?:SET|set_config|ALTER|BEGIN|COMMIT|ROLLBACK)\b/.test(SESSION_SHOW_BLOCK));
 test(draft.text.split("'SHOW search_path'").length===2);test(draft.text.includes('pg_catalog.current_schemas(false)::pg_catalog.text[]'));
 test(draft.text.includes('pg_catalog.pg_my_temp_schema()'));test(draft.text.indexOf("const pathResult=await c.query('SHOW search_path')")<draft.text.indexOf("'SELECT current_database() AS database_name,current_user::text AS runtime_role,'"));
 test(draft.text.indexOf("'SHOW search_path'")>draft.text.indexOf("return {mode,databaseName:LOCAL_DATABASE,backupTestsEnabled:false,photosEnabled:false};"));
 test(draft.text.replace(SESSION_SHOW_BLOCK,'').replace(SESSION_META_ADDITION,'').replace(SESSION_EFFECTIVE_BLOCK,'')===old);
 console.log('SessionSourcePatchRegressionSelfTests='+count+' PASS');
}
async function sessionMocks(ts,source){
 const vm=require('node:vm');const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true,strict:true},reportDiagnostics:true});need(!(compiled.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'SESSION_MOCK_TRANSPILE_FAILED');
 const id='00000000-0000-4000-8000-000000000001';let cases=0;
 function fixture(overrides){return Object.assign({database_name:'postgres',runtime_role:'police_beta_runtime',session_role:'police_beta_runtime',deployment_id:id,deployment_scope:'PRIVATE_SYNTHETIC_BETA',schema_version:1,synthetic_data_only:true,enabled:true,backup_tests_enabled:false,photos_enabled:false,session_effective_schemas:['pg_catalog','public'],session_temp_schema:''},overrides||{});}
 async function run(label,options){
  sessionMockCase=label;const calls=[],requires=[];const environment={POLICE_DEPLOYMENT_MODE:'PRIVATE_SYNTHETIC_BETA',POLICE_BETA_DEPLOYMENT_ID:id};if(options.env)Object.assign(environment,options.env);const exports={};
  const forbidden=()=>{throw new Error('FORBIDDEN_MOCK_IMPORT_OPERATION');};
  const stubs={'node:fs':{},'node:path':{},'node:crypto':{X509Certificate:class {constructor(){forbidden();}}},'node:util':{TextDecoder:class {constructor(){forbidden();}}},'../config/env':{env:{DATABASE_URL:'UNUSED_MOCK_VALUE',JWT_SECRET:'UNUSED_MOCK_VALUE'}}};
  const context={exports,module:{exports},process:{env:environment},Buffer:{byteLength:forbidden},require(name){requires.push(name);if(!Object.prototype.hasOwnProperty.call(stubs,name))throw new Error('UNREVIEWED_MOCK_IMPORT');return stubs[name];}};vm.runInNewContext(compiled.outputText,context,{timeout:1500,filename:'mocked-reviewed-deployment-scope.js'});
  const client={async query(sql,params){calls.push({sql,params});need(typeof sql==='string'&&params===undefined,'SESSION_MOCK_FAILED');if(options.queryFailureAt===calls.length)throw new Error('RAW_QUERY_ERROR_NOT_FOR_OUTPUT');if(sql==='SELECT current_database() AS database_name')return {rows:options.localRows||[{database_name:'police_app_rebuild_012_test'}]};if(sql==='SHOW search_path')return {rows:Object.prototype.hasOwnProperty.call(options,'pathRows')?options.pathRows:[{search_path:SESSION_PATH}]};need(calls.length===2&&sql.includes('FROM private_beta.deployment_context WHERE singleton IS TRUE')&&sql.includes('pg_catalog.current_schemas(false)')&&sql.includes('pg_catalog.pg_my_temp_schema()'),'SESSION_MOCK_FAILED');return {rows:Object.prototype.hasOwnProperty.call(options,'metadataRows')?options.metadataRows:[fixture(options.row)]};}};
  let result,error;try{result=await context.module.exports.assertDeploymentScope(client);}catch(e){error=e;}
  need(requires.length===5&&requires.every(n=>Object.prototype.hasOwnProperty.call(stubs,n)),'SESSION_MOCK_FAILED');
  if(options.allowed){need(!error&&result&&result.mode===options.allowed&&result.photosEnabled===false,'SESSION_MOCK_FAILED');if(options.allowed==='LOCAL_TEST')need(calls.length===1&&calls[0].sql==='SELECT current_database() AS database_name','SESSION_MOCK_FAILED');else need(calls.length===2&&calls[0].sql==='SHOW search_path'&&result.backupTestsEnabled===Boolean(options.row&&options.row.backup_tests_enabled),'SESSION_MOCK_FAILED');}
  else need(error&&error.name==='DeploymentScopeFailure'&&error.status===503&&error.message==='Reviewed deployment scope is unavailable.','SESSION_MOCK_FAILED');
  if(options.calls!==undefined)need(calls.length===options.calls,'SESSION_MOCK_FAILED');cases++;console.log('PASS SESSION_MOCK_'+label);sessionMockCase=null;
 }
 await run('BETA_CANONICAL_PATH_NO_TEMP',{allowed:'PRIVATE_SYNTHETIC_BETA'});
 await run('BETA_OWN_CATALOG_TEMP_LAST',{allowed:'PRIVATE_SYNTHETIC_BETA',row:{session_effective_schemas:['pg_catalog','public','pg_temp_17'],session_temp_schema:'pg_temp_17'}});
 await run('BETA_BACKUP_FLAG_UNCHANGED',{allowed:'PRIVATE_SYNTHETIC_BETA',row:{backup_tests_enabled:true}});
 await run('LOCAL_UNCHANGED_ONE_QUERY',{allowed:'LOCAL_TEST',env:{POLICE_DEPLOYMENT_MODE:'LOCAL_TEST'}});
 await run('LOCAL_DEFAULT_MODE_UNCHANGED',{allowed:'LOCAL_TEST',env:{POLICE_DEPLOYMENT_MODE:''}});
 await run('LOCAL_WRONG_DATABASE',{env:{POLICE_DEPLOYMENT_MODE:'LOCAL_TEST'},localRows:[{database_name:'postgres'}],calls:1});
 await run('UNKNOWN_MODE_REFUSED',{env:{POLICE_DEPLOYMENT_MODE:'PUBLIC'},calls:0});
 for(const [label,value]of [['DEFAULT_USER_PATH','"$user", public'],['PUBLIC_FIRST','public, pg_catalog, pg_temp'],['TEMP_BEFORE_PUBLIC','pg_catalog, pg_temp, public'],['EXTENSIONS_ADDED','pg_catalog, public, extensions, pg_temp'],['MISSING_TEMP','pg_catalog, public'],['EMPTY',''],['NULL',null],['ARRAY',[]],['NO_CANONICAL_SPACING','pg_catalog,public,pg_temp']])await run('PATH_'+label,{pathRows:[{search_path:value}],calls:1});
 await run('PATH_NO_ROWS',{pathRows:[],calls:1});await run('PATH_TWO_ROWS',{pathRows:[{search_path:SESSION_PATH},{search_path:SESSION_PATH}],calls:1});
 await run('SHOW_QUERY_FAILURE',{queryFailureAt:1,calls:1});await run('METADATA_QUERY_FAILURE',{queryFailureAt:2,calls:2});
 await run('METADATA_NO_ROWS',{metadataRows:[],calls:2});await run('METADATA_TWO_ROWS',{metadataRows:[fixture(),fixture()],calls:2});
 for(const [label,change]of [['PUBLIC_MISSING',{session_effective_schemas:['pg_catalog']}],['SCHEMAS_REORDERED',{session_effective_schemas:['public','pg_catalog']}],['IMPLICIT_TEMP_FIRST',{session_effective_schemas:['pg_temp_17','pg_catalog','public'],session_temp_schema:'pg_temp_17'}],['EXTRA_SCHEMA',{session_effective_schemas:['pg_catalog','public','extensions']}],['OTHER_TEMP_NAME',{session_effective_schemas:['pg_catalog','public','pg_temp_18'],session_temp_schema:'pg_temp_17'}],['TEMP_NAME_WITHOUT_EFFECTIVE_ENTRY',{session_temp_schema:'pg_temp_17'}],['TEMP_ENTRY_WITHOUT_OWN_NAMESPACE',{session_effective_schemas:['pg_catalog','public','pg_temp_17']}],['NON_TEMP_NAME',{session_effective_schemas:['pg_catalog','public','untrusted'],session_temp_schema:'untrusted'}],['NULL_SCHEMAS',{session_effective_schemas:null}],['STRING_SCHEMAS',{session_effective_schemas:'pg_catalog,public'}],['NULL_TEMP',{session_temp_schema:null}],['WRONG_DATABASE',{database_name:'wrong'}],['WRONG_RUNTIME_ROLE',{runtime_role:'postgres'}],['WRONG_SESSION_ROLE',{session_role:'postgres'}],['WRONG_BINDING',{deployment_id:'00000000-0000-4000-8000-000000000002'}],['WRONG_SCOPE',{deployment_scope:'PUBLIC'}],['WRONG_VERSION',{schema_version:2}],['SYNTHETIC_FALSE',{synthetic_data_only:false}],['DISABLED',{enabled:false}],['BACKUP_NOT_BOOLEAN',{backup_tests_enabled:'true'}],['PHOTOS_TRUE',{photos_enabled:true}]])await run(label,{row:change,calls:2});
 console.log('SelectedSessionScopeMockCasesPassed='+cases);console.log('SelectedScopeModuleExecutedWithMockedImports=true');console.log('MockMeaning=SCRIPTED_QUERY_ROWS_NOT_POSTGRES_OR_AUTHENTICATION');return cases;
}
function sessionCompile(ts,p,parent,updated){
 stage='SESSION_NO_EMIT_COMPILE';const snapshots=new Map();for(const rel of p.current){const filename=sourcePath(rel),bytes=read(filename,2*1024*1024);snapshots.set(key(filename),{filename,text:utf8(bytes)});}sessionCheck('108_COMPILE_SNAPSHOTS',snapshots.size===108);
 const oldOverlay=new Map(parent.sourceModules.map(m=>[key(path.join(ROOT,m.file)),m.text])),overlay=new Map(updated.map(m=>[key(path.join(ROOT,m.file)),m.text]));
 const baseline=typeCheck(ts,snapshots,new Map());diagnostics(baseline,'Baseline');need(!baseline.length,'BASELINE_TYPESCRIPT_ERRORS');
 const previous=typeCheck(ts,snapshots,oldOverlay);diagnostics(previous,'Prior44Overlay');need(!previous.length,'DRAFT_TYPESCRIPT_ERRORS');
 const current=typeCheck(ts,snapshots,overlay);diagnostics(current,'Session44Overlay');need(!current.length,'DRAFT_TYPESCRIPT_ERRORS');console.log('SessionDraftModulesTypeChecked=44');console.log('CompilerOutputWritten=false');
}
function publishSessionReview(p,parent,access,draft,modules,mocks){
 stage='SESSION_FINAL_INPUT_RECHECK';recheck(p);const old=parent.sourceModules.find(m=>m.file===SESSION_SCOPE_FILE),changed=modules.find(m=>m.file===SESSION_SCOPE_FILE);
 const copiedFields=['sourceSnapshotSha256','proposedDeploymentId','sourceFileManifest','backendPackageSha256','candidatePublicSchemaSql','candidatePublicSchemaSqlSha256','draftPrivateDeploymentGateSql','priorRosterHelper','priorRosterRoleSpecificSqlReviewData','accidentHelpers','additionalLookupHelpers','referenceLookupHelpers','referenceLookupProposedGrantStatements','incidentRoleProposedGrantStatements','parentLockHelpers','parentLockerColumnAccess','parentLockSourceEdits','parentLockPublicFunctionChanges','parentLockProposedGrantStatements','roleSpecificSqlReviewData'];
 const report={kind:'BETA_RUNTIME_SESSION_CONTRACT_REVIEW_ONLY',schemaVersion:1,helperRevision:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,parentSqlReviewFolder:ACCESS_PARENT_FOLDER,parentSqlReviewSha256:ACCESS_PARENT_SHA,accessReadReconciliationFolder:SESSION_ACCESS_FOLDER,accessReadReconciliationSha256:SESSION_ACCESS_SHA,priorTypeScriptCandidateReviewSha256:CURRENT_CANDIDATE_SHA,sourceModules:modules,readDraftReviewSha256:PASSED_READ_DRAFT_SHA,writeDraftReviewSha256:PASSED_WRITE_SHA,priorReadGrantProposalsUnchanged:access.priorReadGrantProposalsUnchanged,priorWriteGrantProposalsUnchanged:access.priorWriteGrantProposalsUnchanged,inheritedFourSourceAnnotations:{historySourceProof:access.historySourceProof,historyReadAnnotations:access.historyReadAnnotations,invokerReadAnnotations:access.invokerReadAnnotations,meaning:'Source data retained unchanged; actual business/auth paths remain untested.'},staticUnresolvedQueryWarningsRetained:26,staticUnresolvedQuerySites:access.staticUnresolvedQuerySitesRetained,runtimeSessionDefaultProposal:{sql:SESSION_ROLE_DEFAULT_SQL,sqlSha256:hash(SESSION_ROLE_DEFAULT_SQL),role:'police_beta_runtime',database:'postgres',loginOrPasswordChanged:false,tableOrFunctionPrivilegeChanged:false,applied:false,scope:'Role-and-database-specific default, never ALL/PUBLIC/global settings. Fresh login required for actual default behavior; SET ROLE is not proof.'},sessionContract:{sourceModule:SESSION_SCOPE_FILE,priorSha256:old.sha256,draftSha256:changed.sha256,edits:draft.edits,configuredPathExact:SESSION_PATH,effectiveSchemasWithoutTemp:['pg_catalog','public'],effectiveSchemasWithTemp:'pg_catalog,public,then the own namespace name returned through pg_my_temp_schema catalog lookup',betaAddedQueries:1,localQueryPathUnchanged:true,poolFactoryTlsCaHostUserAndUriChecksByteIdentical:true,mutatesSessionFromApplication:false,requiresPreviouslyProvisionedRoleDefault:true,providerStartupOptionsAdded:false,rawPathReturnedOrLogged:false},testing:{selectedScopeMocks:mocks,baselineTypeCheck:'PASS',prior44ModuleTypeCheck:'PASS',new44ModuleTypeCheck:'PASS',compilerOutputWritten:false,actualPgSessionSettingOrFreshLogin:'NOT_TESTED',actualRoleDefaultsOrCatalogOrSupabaseBehavior:'NOT_TESTED',actualTempObjectsOrShadowResistance:'NOT_TESTED',actualBusinessAuthReplayTriggersAndConcurrency:'NOT_TESTED'},newGrantStatementsDrafted:0,newRoleDatabaseDefaultStatementsDrafted:1,settingsOrSqlExecuted:false,applicationEntryPointsDbDriverOrPriorHelperProgramsImported:false,selectedScopeModuleExecutedWithMockedImports:true,envOrCertificateFilesRead:false,sourceModified:false,databaseOrNetworkConnected:false,remaining:['Separately approved native role/default/session validation; actual fresh runtime login remains required','Complete schema/database/sequence/function and application-privilege reconciliation','All 26 retained static warnings beyond the four named source annotations','Successful synthetic business/actor/trigger/replay and cross-session lock tests','Coordinated source installation, deployment and mobile validation; not authorized here'],createdAt:new Date().toISOString()};
 for(const field of copiedFields)report[field]=parent[field];const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(bytes.length<=20*1024*1024,'METADATA_LIMIT_EXCEEDED');const relative=path.win32.relative(ROOT,p.reviewRoot);need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');plain(p.reviewRoot);const folder='beta-runtime-session-contract-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(p.reviewRoot,folder);fs.mkdirSync(dest);folderCreated=true;fs.writeFileSync(path.join(dest,'runtime-session-contract.review.json'),bytes,{flag:'wx',mode:0o600});const summary={kind:'BETA_RUNTIME_SESSION_CONTRACT_REVIEW_COMPLETE',schemaVersion:1,helperRevision:1,file:'runtime-session-contract.review.json',bytes:bytes.length,sha256:hash(bytes),installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,parentSqlReviewSha256:ACCESS_PARENT_SHA,accessReadReconciliationSha256:SESSION_ACCESS_SHA,sourceFilesVerified:108,typeScriptDraftModules:44,effectiveModuleCount:114,modifiedPriorModuleCount:1,unchangedPriorModuleCount:43,newSourceModules:0,privateDefinitions:16,selectedScopeMocks:mocks,baselineAndBoth44ModuleTypeChecksPassed:true,readProposalsUnchanged:56,writeProposalsUnchanged:63,newGrantStatementsDrafted:0,newRoleDatabaseDefaultStatementsDrafted:1,databaseConnected:false,sourceModified:false,roleDefaultApplied:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('OnlyDeploymentScopeModuleChangedIn44ModuleDraft=PASS');console.log('Other43DraftModulesAndAllPublicPrivateSql=BYTE_IDENTICAL');console.log('PoolFactoryTlsCaTargetAndLocalBranch=BYTE_IDENTICAL');console.log('BetaSessionShowBeforeControlMetadata=PASS');console.log('EffectiveCatalogPublicAndOwnTempLastAssertions=MOCK_TESTED_NOT_SERVER_TESTED');console.log('Read56Write63AndFourSourceAnnotations=RETAINED_UNAPPROVED');console.log('StaticUnresolvedQueryWarningsRetained=26');console.log('RoleDatabaseSearchPathDefaultStatementsDrafted=1_NOT_EXECUTED');console.log('NewRuntimeTableColumnOrFunctionGrantStatements=0');console.log('ReviewFolderName='+folder);console.log('RuntimeSessionContractMetadataSHA256='+summary.sha256);console.log('BETA_RUNTIME_SESSION_CONTRACT_PREVIEW_PREPARED');console.log('GrantsRolesRlsOrSessionSettingsApplied=false');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationEntryPointsDbDriverOrPriorHelperProgramsImported=false');console.log('ActualRoleDefaultFreshLoginTempObjectsAndProviderSessions=NOT_TESTED');console.log('RealRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('CompleteApplicationGrantPlan=NOT_COMPLETED');console.log('BetaDeploymentReady=false');
}
async function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');console.log('BETA RUNTIME SESSION CONTRACT PREVIEW: beta-only path attestation and one unapplied role/database default; never an installer.');console.log('RuntimeSessionContractRevision=1_PINNED_ACCESS_AND_BETA_PATH_ATTESTATION');const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');accessPredicateLayoutSelfTests();accessSourceRegressionSelfTests(ts);parentPreviewSelfTests();readPolicySelfTests();builderProofSelfTests(ts);effectiveSourceResolverSelfTests();const p=parentPreviewInputs(),rebuilt=materializeParentPreview(ts,p),parent=loadAccessParentCheckpoint(p,rebuilt);stage='SESSION_PINNED_ACCESS_PROOFS';const incident=parent.sourceModules.find(m=>m.file==='Backend/src/routes/incidentRoutes.ts'),history=proveIncidentAccessSource(ts,incident.text),schema=schemaFacts(parent.candidatePublicSchemaSql).columns,invoker=proveInvokerExtraReads(parent.candidatePublicSchemaSql,schema,p.passedRead.readGrantProposals),connection=accessConnectionNote(p,parent),access=loadPassedAccessReconciliation(p,parent,history,invoker,connection);
 stage='SESSION_ONLY_SCOPE_PATCH';const old=parent.sourceModules.find(m=>m.file===SESSION_SCOPE_FILE);sessionCheck('SCOPE_MODULE_HASH',old&&hash(old.text)===old.sha256);const draft=sessionSource(old.text),before=sessionDeclarations(ts,old.text),after=sessionDeclarations(ts,draft.text);sessionCheck('NO_DECLARATIONS_ADDED',sameData(Array.from(before.keys()),Array.from(after.keys())));for(const [name,text]of before)if(name!=='assertDeploymentScope')sessionCheck('UNCHANGED_FUNCTION_'+name,after.get(name)===text);sessionSelfTests(old.text,draft);
 const modules=parent.sourceModules.map(m=>m.file===SESSION_SCOPE_FILE?Object.assign({},m,{text:draft.text,sha256:hash(draft.text),status:'DRAFT_UNAPPROVED_SESSION_ATTESTATION'}):m);stage='SELECTED_SESSION_SCOPE_MOCKS';const mocks=await sessionMocks(ts,draft.text);sessionCompile(ts,p,parent,modules);publishSessionReview(p,parent,access,draft,modules,mocks);
}
void main().catch(e=>{process.exitCode=1;console.error('BETA_RUNTIME_SESSION_CONTRACT_PREVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SESSION_PREVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sessionMockCase)console.error('SessionMockCase='+sessionMockCase);if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);console.error('ReviewFolderMayBeIncomplete='+folderCreated);console.error('No permissions, defaults or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, credentials, source snippets or review JSON.');});
