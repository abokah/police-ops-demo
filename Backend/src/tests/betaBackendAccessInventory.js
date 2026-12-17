// BETA BACKEND ACCESS INVENTORY — LOCAL REVIEW ONLY, NOT A GRANT GENERATOR.
// Save as Backend/src/tests/betaBackendAccessInventory.js.
// node --check ... then node ... --inventory-local-only
// Revision 3: enumerates bounded conditional SQL text alternatives (maximum 32)
// without evaluating conditions or invoking code, and handles immediate joins of
// literal arrays. Mutable arrays, .map callbacks, runtime builders and arbitrary
// function calls REMAIN unresolved. Every unresolved location is now printed.
// Pins ALL source hashes to the operator's previous 108-file review, not only
// db.ts and the synthetic gate. Creates a new report, never overwrites the old one.
// Uses the ALREADY INSTALLED TypeScript 5.9.3 compiler to inspect source AS DATA.
// Does not import/run backend modules, pg, dotenv, SQL, shell commands or network.
// Does not read .env/certificates or query parameters and never prints raw SQL,
// literal values, code excerpts, compiler messages or source-file contents.
// No active sources/configuration/permissions are changed. Writes only TWO new
// metadata-only review files OUTSIDE the repository; Windows ACLs are not audited.
//
// Scope: all discovered non-test .ts/.tsx under Backend/src, NOT proven production
// entrypoint reachability. JS, dynamic SQL, wrappers, comma FROM lists, CTE shadowing,
// search paths, views, column permissions, RLS, defaults, FK effects, extensions,
// trigger function execution rules, SQL injection safety and real role behavior
// need manual/live review. Observations are NOT complete or minimum GRANTs.
// No security-definer helper, privilege broadening, grant or installation mode.
// Photos remain deferred: observing photo SQL is NOT approval to enable access.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const BACKEND=path.join(ROOT,'Backend');
const SRC=path.join(BACKEND,'src');
const CANDIDATE_FOLDER='beta-guard-candidate-2026-12-03T22-54-08-555Z-712841f1-7808-4f3e-856e-83e39ea86f61';
const CANDIDATE_SHA='fe4b40715f0374257cc5a984bc05bb25183bf3cac7e16f1348635dc3bb88e6c2';
const PRIOR_FOLDER='beta-backend-access-2026-12-04T20-09-33-373Z-30fd6018-cd17-43d2-b2ae-66994dd03cb3';
const PRIOR_SHA='294e8c150e5d1c8d2281e75393d58980601c21f6143bff8eb003519018666047';
const POOL_SHA='207dde5297ddce3805e92a30fd368146648590416a196e47d800920b59b1a75d';
const GATE_SHA='a3f0540c17b7dab8c23a98e76743cb066412a4bfe80b7a23ca2e727785fb48ef';
const PHOTO_TABLES=new Set(['accident_evidence_storage_namespace','incident_accident_attachments',
  'incident_accident_attachment_history','incident_accident_attachment_submissions',
  'citizen_report_attachments','citizen_report_attachment_bytes']);
const OMIT_DIRS=new Set(['test','tests','__tests__','__mocks__','node_modules','dist','coverage','.git']);
const HOLE=' __UNRESOLVED_SQL__ ';
const SAFE=new Set(['EXPLICIT_LOCAL_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
  'INPUT_CHANGED_DURING_READ','CANDIDATE_CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED',
  'TYPESCRIPT_593_REQUIRED','TYPESCRIPT_CONFIG_REVIEW_REQUIRED','COMPILER_WRITE_REFUSED',
  'SENSITIVE_FILE_READ_REFUSED','SOURCE_SNAPSHOT_CHANGED','SQL_LEXICAL_REVIEW_REQUIRED',
  'CANDIDATE_DEFINITION_COUNT_MISMATCH','EXPRESSION_LIMIT_REACHED','SELF_TEST_FAILED',
  'OUTPUT_PATH_REVIEW_REQUIRED']);
let stage='INPUT',folderCreated=false;
const hash=value=>createHash('sha256').update(value).digest('hex');
function need(ok,issue){if(!ok){const e=new Error('INVENTORY_REFUSED');e.safeIssue=issue;throw e;}}
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const key=value=>path.resolve(value).replace(/\\/g,'/').toLowerCase();
const withinSrc=value=>key(value).startsWith(key(SRC)+'/');
const displayPath=value=>path.relative(SRC,value).replace(/\\/g,'/').replace(/[^A-Za-z0-9_./-]/g,'_');
function plainPath(filename){
  let cursor=path.resolve(filename);
  for(;;){need(!fs.lstatSync(cursor).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
}
function readFile(filename,max){
  plainPath(filename);let fd;
  try{
    const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
    const bytes=Buffer.alloc(max+1);let used=0;
    while(used<bytes.length){const n=fs.readSync(fd,bytes,used,bytes.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
    return Buffer.from(bytes.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function walk(){
  const tsFiles=[],jsFiles=[];
  function visit(folder){
    plainPath(folder);
    for(const entry of fs.readdirSync(folder,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      const p=path.join(folder,entry.name);need(!entry.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');
      if(entry.isDirectory()){if(!OMIT_DIRS.has(entry.name.toLowerCase()))visit(p);continue;}
      if(!entry.isFile()||/\.d\.[cm]?ts$|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(entry.name))continue;
      if(/\.tsx?$/i.test(entry.name))tsFiles.push(p);
      else if(/\.[cm]?jsx?$/i.test(entry.name))jsFiles.push(p);
      need(tsFiles.length+jsFiles.length<=1000,'INPUT_LIMIT_EXCEEDED');
    }
  }
  visit(SRC);return {tsFiles,jsFiles};
}
// Delimiter lexer only, not a PostgreSQL parser. Values are opaque and NOT logged.
function lex(sql){
  const out=[];let i=0;
  const push=(kind,start,end,value,extra={})=>out.push({kind,start,end,value,...extra});
  while(i<sql.length){const c=sql[i],n=sql[i+1];
    if(/\s/.test(c)){i++;continue;}
    if(c==='-'&&n==='-'){const end=sql.indexOf('\n',i+2);i=end<0?sql.length:end+1;continue;}
    if(c==='/'&&n==='*'){let depth=1;i+=2;while(i<sql.length&&depth){if(sql.slice(i,i+2)==='/*'){depth++;i+=2;}else if(sql.slice(i,i+2)==='*/'){depth--;i+=2;}else i++;}need(!depth,'SQL_LEXICAL_REVIEW_REQUIRED');continue;}
    if(c==="'"||c==='"'){
      const start=i,quote=c,escaped=c==="'"&&/[Ee]/.test(sql[i-1]||'')&&!/[A-Za-z0-9_$]/.test(sql[i-2]||'');
      let closed=false;i++;
      while(i<sql.length){if(escaped&&sql[i]==='\\'){i+=2;continue;}if(sql[i]===quote&&sql[i+1]===quote){i+=2;continue;}if(sql[i]===quote){i++;closed=true;break;}i++;}
      need(closed,'SQL_LEXICAL_REVIEW_REQUIRED');
      push(quote==='"'?'identifier':'literal',start,i,quote==='"'?sql.slice(start+1,i-1).replace(/""/g,'"'):'');continue;
    }
    if(c==='$'){
      const m=/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if(m){const start=i,innerStart=i+m[0].length,innerEnd=sql.indexOf(m[0],innerStart);need(innerEnd>=0,'SQL_LEXICAL_REVIEW_REQUIRED');i=innerEnd+m[0].length;push('dollar',start,i,'',{innerStart,innerEnd});continue;}
    }
    if(/[A-Za-z_]/.test(c)){const start=i++;while(i<sql.length&&/[A-Za-z0-9_$]/.test(sql[i]))i++;push('word',start,i,sql.slice(start,i).toLowerCase());continue;}
    push('symbol',i,i+1,c);i++;
  }
  return out;
}
function schemaDefinitions(sql){
  const masked=sql.replace(/^\\(?:unrestrict|restrict)[ \t]+[A-Za-z0-9]+[ \t]*\r?$/gm,'');
  const all=lex(masked),functions=new Map(),tables=new Set(),triggers=[];let begin=0;
  for(let i=0;i<all.length;i++)if(all[i].kind==='symbol'&&all[i].value===';'){
    const ts=all.slice(begin,i+1);begin=i+1;if(!ts.length)continue;
    const words=ts.map(t=>t.value);
    if(words[0]!=='create')continue;
    if(words[1]==='table'&&words[2]==='public'&&words[3]==='.')tables.add(words[4]);
    if(words[1]==='function'&&words[2]==='public'&&words[3]==='.'){
      const body=ts.find((t,j)=>t.kind==='dollar'&&ts[j-1]?.value==='as');need(body,'CANDIDATE_DEFINITION_COUNT_MISMATCH');
      functions.set(words[4],masked.slice(body.innerStart,body.innerEnd));
    }
    if(words[1]==='trigger'||(words[1]==='constraint'&&words[2]==='trigger')){
      const on=words.indexOf('on'),execute=words.indexOf('execute');
      need(on>=0&&execute>=0&&words[on+1]==='public'&&words[on+2]==='.'
        &&words[execute+1]==='function'&&words[execute+2]==='public'&&words[execute+3]==='.',
        'CANDIDATE_DEFINITION_COUNT_MISMATCH');
      triggers.push({table:words[on+3],function:words[execute+4],
        events:[...new Set(words.slice(0,on).filter(w=>['insert','update','delete','truncate'].includes(w)))].sort()});
    }
  }
  need(begin===all.length&&tables.size===67&&functions.size===50&&triggers.length===79,'CANDIDATE_DEFINITION_COUNT_MISMATCH');
  return {tables,functions,triggers};
}
function inspectSql(sql,definitions){
  let ts;try{ts=lex(sql);}catch{return {relations:[],calls:[],flags:['SQL_FRAGMENT_LEXICALLY_INCOMPLETE'],rowLock:false};}
  const values=ts.map(t=>t.value),relations=new Map(),calls=new Set(),flags=new Set();
  const knownFunctions=new Set([...definitions.functions.keys()]);
  function entity(index){
    if(values[index]==='only'||values[index]==='lateral')index++;
    const first=ts[index];if(!first||!['word','identifier'].includes(first.kind))return null;
    if(values[index+1]==='.'&&['word','identifier'].includes(ts[index+2]?.kind))return {schema:first.value,name:values[index+2],end:index+3};
    return {schema:null,name:first.value,end:index+1};
  }
  function add(entity,op){
    if(!entity)return;
    // INSERT targets may be followed by a column list; skip parentheses only
    // for a SELECT FROM/JOIN table-function candidate.
    if(op==='SELECT'&&values[entity.end]==='(')return;
    if((!entity.schema||entity.schema==='public')&&definitions.tables.has(entity.name)){
      const k=entity.name+'|'+op;relations.set(k,{table:entity.name,operation:op,unqualified:!entity.schema});
    }else if(entity.schema==='public'||entity.name==='__unresolved_sql__')flags.add('UNRESOLVED_PUBLIC_OR_DYNAMIC_RELATION');
    // Other schemas, CTE aliases, catalog names and unknown unqualified names
    // cannot be reliably classified here. No privilege assertion is inferred.
    else if(!entity.schema&&!entity.name.startsWith('pg_'))flags.add('UNCLASSIFIED_UNQUALIFIED_RELATION_OR_CTE');
    else if(entity.schema&&!['pg_catalog','information_schema'].includes(entity.schema))flags.add('NON_PUBLIC_SCHEMA_ACCESS_REVIEW');
  }
  let rowLock=false;
  for(let i=0;i<ts.length;i++){
    const v=values[i];
    if(v==='join'||(v==='from'&&values[i-1]!=='delete'))add(entity(i+1),'SELECT');
    if(v==='insert'&&values[i+1]==='into')add(entity(i+2),'INSERT');
    if(v==='update'&&!['for','key','do'].includes(values[i-1])&&values[i+1]!=='set')add(entity(i+1),'UPDATE');
    if(v==='delete'&&values[i+1]==='from')add(entity(i+2),'DELETE');
    if(v==='truncate')add(entity(i+1)==null?null:entity(values[i+1]==='table'?i+2:i+1),'TRUNCATE');
    if(v==='for'&&['update','share','key','no'].includes(values[i+1]))rowLock=true;
    if(v==='returning')flags.add('RETURNING_COLUMN_PRIVILEGES_NEED_REVIEW');
    if(v==='execute')flags.add('DYNAMIC_SQL_EXECUTE_OR_EXECUTION_SYNTAX_NEEDS_REVIEW');
    if(['create','alter','drop','grant','revoke','copy','merge','call'].includes(v))flags.add('NON_SIMPLE_DML_OR_ADMIN_SYNTAX_REVIEW');
    const e=entity(i);
    if(e&&values[e.end]==='('){
      if((!e.schema||e.schema==='public')&&knownFunctions.has(e.name))calls.add('public.'+e.name);
      if(e.schema==='private_beta'&&e.name==='runtime_context_valid')calls.add('private_beta.runtime_context_valid');
    }
  }
  if(values.some((v,i)=>v==='do'&&values[i+1]==='update'))for(const r of [...relations.values()])if(r.operation==='INSERT')relations.set(r.table+'|UPDATE',{...r,operation:'UPDATE'});
  if(rowLock)flags.add('ROW_LOCK_UPDATE_COLUMN_PRIVILEGE_REVIEW_NOT_AUTOMATIC_GRANT');
  return {relations:[...relations.values()].sort((a,b)=>(a.table+a.operation).localeCompare(b.table+b.operation)),calls:[...calls].sort(),flags:[...flags].sort(),rowLock};
}
function scannerTests(){
  const defs={tables:new Set(['officers','incidents']),functions:new Map([['guard_x','']])};let n=0;
  const test=work=>{need(work(),'SELF_TEST_FAILED');n++;};
  test(()=>inspectSql("SELECT 'DELETE FROM public.incidents' FROM public.officers -- UPDATE public.incidents\n",defs).relations.length===1);
  test(()=>inspectSql('SELECT id FROM public.officers FOR SHARE',defs).rowLock===true);
  test(()=>!inspectSql('SELECT id FROM public.officers FOR UPDATE',defs).relations.some(r=>r.table==='officers'&&r.operation==='UPDATE'));
  test(()=>inspectSql('INSERT INTO public.incidents(id) VALUES($1) ON CONFLICT(id) DO UPDATE SET id=$1',defs).relations.some(r=>r.operation==='UPDATE'));
  test(()=>inspectSql('SELECT public.guard_x()',defs).calls.includes('public.guard_x'));
  test(()=>inspectSql('SELECT * FROM public.__UNRESOLVED_SQL__',defs).flags.includes('UNRESOLVED_PUBLIC_OR_DYNAMIC_RELATION'));
  return n;
}
async function main(){
  need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--inventory-local-only','EXPLICIT_LOCAL_MODE_REQUIRED');
  console.log('BETA BACKEND ACCESS: static observations only; no grants or database calls.');
  console.log('LocalSqlScannerSelfTests='+scannerTests()+' PASS');
  const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
  const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
  const bundleBytes=readFile(path.join(reviewRoot,CANDIDATE_FOLDER,'beta-schema-candidate.review.json'),2*1024*1024);
  need(hash(bundleBytes)===CANDIDATE_SHA,'CANDIDATE_CHECKPOINT_MISMATCH');
  const bundle=JSON.parse(decode(bundleBytes));need(bundle.installReady===false&&typeof bundle.candidatePublicSchemaSql==='string','CANDIDATE_CHECKPOINT_MISMATCH');
  const definitions=schemaDefinitions(bundle.candidatePublicSchemaSql);
  stage='CURRENT_SOURCE_SNAPSHOT';const found=walk(),snapshots=new Map();let total=0;
  for(const filename of found.tsFiles){const bytes=readFile(filename,2*1024*1024);total+=bytes.length;need(total<=30*1024*1024,'INPUT_LIMIT_EXCEEDED');snapshots.set(key(filename),{filename,bytes,sha256:hash(bytes),text:decode(bytes)});}
  need(snapshots.get(key(path.join(SRC,'config','db.ts')))?.sha256===POOL_SHA
    &&snapshots.get(key(path.join(SRC,'services','syntheticBackupGate.ts')))?.sha256===GATE_SHA,'SOURCE_CHECKPOINT_CHANGED');
  const priorBytes=readFile(path.join(reviewRoot,PRIOR_FOLDER,'backend-access-observations.review.json'),20*1024*1024);
  need(hash(priorBytes)===PRIOR_SHA,'SOURCE_CHECKPOINT_CHANGED');
  const prior=JSON.parse(decode(priorBytes)),byRelative=new Map([...snapshots.values()].map(s=>[displayPath(s.filename),s]));
  need(byRelative.size===snapshots.size&&Array.isArray(prior.sourceFileManifest)
    &&prior.sourceFileManifest.length===snapshots.size&&prior.sourceFileManifest.every(p=>
      byRelative.has(p.file)&&byRelative.get(p.file).sha256===p.sha256),'SOURCE_CHECKPOINT_CHANGED');
  stage='TYPESCRIPT_AST';
  const ts=require(path.join(BACKEND,'node_modules','typescript','lib','typescript.js'));need(ts.version==='5.9.3','TYPESCRIPT_593_REQUIRED');
  const protectedRead=filename=>{
    const base=path.basename(filename).toLowerCase();need(!/^\.env(?:\.|$)/.test(base)&&! /\.(?:pem|crt|key|pfx|p12)$/i.test(base),'SENSITIVE_FILE_READ_REFUSED');
    const saved=snapshots.get(key(filename));return saved?saved.text:ts.sys.readFile(filename);
  };
  const configPath=path.join(BACKEND,'tsconfig.json'),config=ts.readConfigFile(configPath,protectedRead);
  need(!config.error,'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
  const parsed=ts.parseJsonConfigFileContent(config.config,{...ts.sys,readFile:protectedRead},BACKEND,{},configPath);
  need(!parsed.errors.length&&(!parsed.projectReferences||!parsed.projectReferences.length),'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
  const options={...parsed.options,noEmit:true,incremental:false,composite:false,tsBuildInfoFile:undefined,plugins:[]};
  const compilerHost=ts.createCompilerHost(options);
  compilerHost.readFile=protectedRead;compilerHost.writeFile=()=>need(false,'COMPILER_WRITE_REFUSED');
  const program=ts.createProgram(found.tsFiles,options,compilerHost),checker=program.getTypeChecker();
  const sourceFiles=found.tsFiles.map(p=>program.getSourceFile(p));need(sourceFiles.every(Boolean),'TYPESCRIPT_CONFIG_REVIEW_REQUIRED');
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
  // These AST self-tests do NOT compile or execute their snippets. A missing
  // symbol in the synthetic tests must remain unresolved, not gain guessed text.
  let astTests=0;
  function astProbe(expression){
    const sf=ts.createSourceFile('inventory-ast-self-tests.ts','const probe = ('+expression+');',ts.ScriptTarget.Latest,true);
    need(!sf.parseDiagnostics.length,'SELF_TEST_FAILED');
    return staticText(sf.statements[0].declarationList.declarations[0].initializer);
  }
  function astTest(expression,predicate){need(predicate(astProbe(expression)),'SELF_TEST_FAILED');astTests++;}
  astTest('true ? " FOR UPDATE" : ""',r=>!r.flags.length&&r.variants.length===2);
  astTest('"SELECT id FROM public.officers" + (true ? " FOR SHARE" : "")',r=>
    !r.flags.length&&r.variants.includes('SELECT id FROM public.officers')&&r.variants.includes('SELECT id FROM public.officers FOR SHARE'));
  astTest('["id","title"].join(", ")',r=>!r.flags.length&&r.variants[0]==='id, title');
  astTest('["id","title"].join()',r=>!r.flags.length&&r.variants[0]==='id,title');
  astTest('[] .join(",")',r=>!r.flags.length&&r.variants[0]==='');
  astTest('mutableColumns.join(",")',r=>r.flags.length>0);
  astTest('buildQueryAtRuntime()',r=>r.flags.length>0);
  console.log('FiniteAlternativeAndLiteralJoinAstSelfTests='+astTests+' PASS');
  const queries=[],literalHints=[],markers=[],integration=[],manifest=[];
  const location=(sf,node)=>{const p=sf.getLineAndCharacterOfPosition(node.getStart(sf));return {file:displayPath(sf.fileName),line:p.line+1,column:p.character+1};};
  for(const sf of sourceFiles){
    const saved=snapshots.get(key(sf.fileName));manifest.push({file:displayPath(sf.fileName),bytes:saved.bytes.length,sha256:saved.sha256});
    sf.text.split(/\r?\n/).forEach((line,i)=>{if(/police_app_rebuild_012_test|ISOLATED_TEST|current_database\s*\(/.test(line))markers.push({file:displayPath(sf.fileName),line:i+1,kind:'TEXTUAL_MARKER_MAY_BE_COMMENT'});});
    function visit(node){
      if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)){
        const method=node.expression.name.text;
        if(method==='query'){
          const evaluated=staticText(node.arguments[0]);
          const analyses=evaluated.variants.map(sql=>inspectSql(sql,definitions));
          const relations=new Map(),calls=new Set(),flags=new Set();let rowLock=false;
          for(const a of analyses){
            for(const r of a.relations){
              const k=r.table+'|'+r.operation,previous=relations.get(k);
              relations.set(k,{...r,unqualified:r.unqualified||previous?.unqualified||false});
            }
            for(const name of a.calls)calls.add(name);
            for(const flag of a.flags)flags.add(flag);
            rowLock=rowLock||a.rowLock;
          }
          queries.push({...location(sf,node),kind:'QUERY_METHOD_CANDIDATE_RECEIVER_NOT_PROVEN',
            deferredPhotoFile:/accident(?:Evidence|Photo)|citizenReportPhoto/i.test(sf.fileName),
            staticTextAlternativeUpperBound:evaluated.variants.length,
            unresolved:[...new Set(evaluated.flags)].sort(),relations:[...relations.values()],
            calls:[...calls].sort(),flags:[...flags].sort(),rowLock});
        }
        if(method==='listen')integration.push({...location(sf,node),kind:'LISTENER_BINDING_REVIEW'});
        if(method==='set'&&node.arguments[0]&&ts.isStringLiteralLike(node.arguments[0])&&node.arguments[0].text==='trust proxy')integration.push({...location(sf,node),kind:'TRUST_PROXY_CONFIGURATION_REVIEW'});
      }
      if(ts.isNewExpression(node)&&ts.isIdentifier(node.expression)&&['Pool','Client'].includes(node.expression.text))integration.push({...location(sf,node),kind:'DATABASE_CONSTRUCTOR_REVIEW',constructor:node.expression.text});
      if(ts.isStringLiteralLike(node)&&/\b(?:from|join|insert|update|delete|truncate)\b/i.test(node.text)){
        const hint=inspectSql(node.text,definitions);
        if(hint.relations.length||hint.calls.length)literalHints.push({...location(sf,node),kind:'SQL_LITERAL_HINT_NOT_PROVEN_EXECUTION',...hint});
      }
      ts.forEachChild(node,visit);
    }
    visit(sf);
  }
  const functionBodies=[...definitions.functions].map(([name,body])=>({name,kind:'CANDIDATE_FUNCTION_BODY_STATIC_ONLY',...inspectSql(body,definitions)}));
  const unresolved=queries.filter(q=>q.unresolved.length||q.flags.includes('SQL_FRAGMENT_LEXICALLY_INCOMPLETE')||q.flags.includes('UNRESOLVED_PUBLIC_OR_DYNAMIC_RELATION'));
  const tableMap=new Map();
  for(const query of queries)for(const r of query.relations){
    if(!tableMap.has(r.table))tableMap.set(r.table,{table:r.table,operations:new Set(),locations:new Set(),rowLockSeenInFragment:false,deferredPhotoTable:PHOTO_TABLES.has(r.table)});
    const row=tableMap.get(r.table);row.operations.add(r.operation);row.locations.add(query.file+':'+query.line);
    if(query.rowLock&&r.operation==='SELECT')row.rowLockSeenInFragment=true;
  }
  const observed=[...tableMap.values()].sort((a,b)=>a.table.localeCompare(b.table)).map(r=>({...r,operations:[...r.operations].sort(),locations:[...r.locations].sort()}));
  const externalSources=program.getSourceFiles().filter(sf=>!sf.isDeclarationFile&&!withinSrc(sf.fileName)&&!key(sf.fileName).includes('/node_modules/')).map(sf=>({file:path.basename(sf.fileName).replace(/[^A-Za-z0-9_.-]/g,'_'),kind:'OUTSIDE_SCAN_ROOT_NOT_ANALYZED'}));
  stage='SOURCE_STABILITY_RECHECK';const again=walk();
  need(JSON.stringify(again.tsFiles)===JSON.stringify(found.tsFiles)&&JSON.stringify(again.jsFiles)===JSON.stringify(found.jsFiles),'SOURCE_SNAPSHOT_CHANGED');
  for(const saved of snapshots.values())need(hash(readFile(saved.filename,2*1024*1024))===saved.sha256,'SOURCE_SNAPSHOT_CHANGED');
  const report={kind:'BETA_BACKEND_ACCESS_STATIC_REVIEW_ONLY',schemaVersion:1,analyzerRevision:3,installReady:false,grantPlanApproved:false,
    previousObservationSha256:PRIOR_SHA,allPreviousSourceHashesMatched:true,
    candidateSha256:CANDIDATE_SHA,sourceFileManifest:manifest,scope:'all discovered non-test .ts/.tsx under Backend/src; not entrypoint reachability',
    excludedDirectoryNames:[...OMIT_DIRS],localJavaScriptNotAnalyzed:found.jsFiles.map(displayPath),externalSources,
    queryMethodCandidates:queries,unresolvedQueryCandidateLocations:unresolved.map(q=>({file:q.file,line:q.line,column:q.column,reasons:q.unresolved,flags:q.flags})),
    sqlLiteralHints:literalHints,observedBackendTableOperations:observed,
    candidateFunctionBodyObservations:functionBodies,candidateTriggerEdges:definitions.triggers,
    legacyScopeTextualMarkers:markers,integrationLocations:integration,
    reviewWarnings:['not a complete SQL parser, whole-program analysis or minimum privilege proof',
      'all source may include unused or deferred features; do not grant from this union',
      'query receiver type is not attested; wrapper/helper calls and dynamic SQL need review',
      'comma FROM lists, CTE shadowing, views and search-path resolution are not fully resolved',
      'row locks flagged per fragment, not exact locked relations/aliases or columns; no blanket UPDATE grant',
      'RETURNING, UPSERT, column privileges and trigger/function/cascade dependencies need manual review',
      'candidate function bodies are not shown to be reachable or successfully executable by runtime',
      'no function EXECUTE requirement is inferred merely because a function is attached as a trigger',
      'no photo access approval, database login test or provider security-definer audit',
      'prototype data-only labels are not sanitization or authorization',
      'one notice from the prior remote rehearsal remains unclassified',
      'no raw SQL, parameter values or source contents are in this report; file names/hash metadata remain private'],
    generatedAt:new Date().toISOString(),databaseOrNetworkConnected:false,envOrCertificateFilesRead:false,sourceModified:false};
  const encoded=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');need(encoded.length<=20*1024*1024,'INPUT_LIMIT_EXCEEDED');
  stage='NEW_METADATA_REVIEW_FILES';plainPath(reviewRoot);
  const rel=path.win32.relative(ROOT,reviewRoot);need(rel==='..'||rel.startsWith('..\\')||path.win32.isAbsolute(rel),'OUTPUT_PATH_REVIEW_REQUIRED');
  const name='beta-backend-access-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(reviewRoot,name);
  fs.mkdirSync(dest);folderCreated=true;
  fs.writeFileSync(path.join(dest,'backend-access-observations.review.json'),encoded,{flag:'wx',mode:0o600});
  const summary={kind:'BETA_BACKEND_ACCESS_METADATA_REVIEW_COMPLETE',schemaVersion:1,installReady:false,grantPlanApproved:false,
    file:'backend-access-observations.review.json',bytes:encoded.length,sha256:hash(encoded),candidateSha256:CANDIDATE_SHA,
    scannedTypeScriptFiles:manifest.length,queryMethodCandidateCount:queries.length,unresolvedQueryCandidateCount:unresolved.length,
    observedBackendTableCount:observed.length,candidateFunctionBodiesInspected:50,candidateTriggerEdgesInspected:79,
    sourceSnapshotUnchanged:true,databaseOrNetworkConnected:false,envOrCertificateFilesRead:false,sourceModified:false};
  fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('PinnedCandidateCheckpoint=PASS');console.log('PinnedCurrentPoolAndSyntheticGate=PASS');
  console.log('NonTestTypeScriptFilesInspected='+manifest.length);console.log('LocalJavaScriptFilesNotAnalyzed='+found.jsFiles.length);
  console.log('OutsideRootProgramSourcesNotAnalyzed='+externalSources.length);console.log('QueryMethodCandidates='+queries.length);
  console.log('BoundedStaticAlternativeQueryCandidates='+queries.filter(q=>q.staticTextAlternativeUpperBound>1&&!q.unresolved.length).length);
  console.log('AllPreviousSourceHashesMatched=PASS');
  console.log('UnresolvedQueryMethodCandidates='+unresolved.length);console.log('SqlLiteralHintsNotProvenExecution='+literalHints.length);
  console.log('CandidateFunctionBodiesInspected=50');console.log('CandidateTriggerEdgesInspected=79');
  console.log('LegacyScopeTextualMarkerLines='+markers.length);console.log('LegacyScopeTextualMarkerFiles='+new Set(markers.map(m=>m.file)).size);
  for(const row of observed)console.log('ObservedBackendTable='+row.table+' Operations='+row.operations.join(',')+' RowLockFragment='+row.rowLockSeenInFragment+' DeferredPhotoTable='+row.deferredPhotoTable);
  for(const item of integration)console.log('IntegrationReview='+item.kind+' '+item.file+':'+item.line);
  for(const q of unresolved)console.log('UnresolvedQueryLocation='+q.file+':'+q.line+':'+q.column+' Reasons='+q.unresolved.join(',')+' Flags='+q.flags.join(','));
  console.log('UnresolvedLocationsShown='+unresolved.length+' of '+unresolved.length);
  console.log('SourceSnapshotRecheckedUnchanged=PASS');console.log('ReviewFolderName='+name);
  console.log('AccessObservationMetadataSHA256='+summary.sha256);console.log('BETA_BACKEND_ACCESS_INVENTORY_PREPARED');
  console.log('Meaning=Static observations only, NOT complete/minimum grants or successful application execution.');
  console.log('ActualApplicationModulesSqlOrQueryParametersExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('EnvOrCertificateFilesRead=false');console.log('SourceFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');
  console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('GrantsGeneratedOrApplied=false');console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{
  process.exitCode=1;console.error('BETA_BACKEND_ACCESS_INVENTORY_STOPPED');console.error('Stage='+stage);
  console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
  console.error('ReviewFolderMayBeIncomplete='+folderCreated);
  console.error('No permissions or source were changed. Do not repair hashes or broaden grants.');
  console.error('Share only status lines; not raw errors, .env, source contents or review JSON.');
});
