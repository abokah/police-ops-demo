// BETA LOOKUP-LOCK DEPENDENCY REVIEW -- READ ONLY.
// Save as Backend/src/tests/betaLookupLockDependencyReview.js.
// Run node --check, then --review-only. No install/apply/SQL execution mode.
// Pins the successful 38-module review, its REFERENCED five-module SQL review,
// all 108 original source files, and the original schema-only export.
// Revision 2 fixes the reader: later reviews deliberately REFERENCE the older
// hashed SQL bundle instead of embedding its SQL/private helper definitions. Executes no prior helper,
// application, dotenv, pool, SQL, timer, HTTP or network code.
// Uses a delimiter lexer, NOT a PostgreSQL/PLpgSQL parser or path proof.
// Function-level lookup-name + lock-token co-occurrence does NOT prove that the
// lookup is locked, which aliases are locked, or that a branch runs in beta.
// Known public/private function-call edges are incomplete static observations.
// Dynamic execution, constraint/FK/internal behavior, search paths, privileges,
// RLS and authenticated runtime behavior still require separate review/tests.
// Prints only bounded names/enums/counts/hashes; no raw SQL, arguments or records.
// Writes NO files, grants, records, source, Git commits or new application draft.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const SRC=path.join(ROOT,'Backend','src');
const BASE_FOLDER='beta-safe-logging-2026-12-05T17-52-53-172Z-fb8ee51e-7cd7-41db-bb96-07cd0369ca86';
const BASE_SHA='53d834cca02cfd91207f760158bb4fbaa91a8f1de70ccad88dd0e7994d67a844';
const SQL_REVIEW_FOLDER='beta-accident-lookup-2026-12-04T22-12-48-099Z-bd28d86e-c523-4d6e-8a52-3d03f6b63350';
const SQL_REVIEW_SHA='9ea4c05c6c618b100bb873474612a8b968fd00350f91ed100ad4c30143c3fe01';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const SOURCE_SHA='ed700938eccc04cf0e1807999c7d009b9f01d22fa2d0101e037ef817b1aa0441';
const LOOKUPS=new Set(['roster_operating_regions','roster_countries','incident_party_roles',
 'accident_weather_lookup','accident_road_condition_lookup','accident_lighting_lookup']);
const SAFE=new Set(['EXPLICIT_MODE_REQUIRED','INPUT_PATH_REVIEW_REQUIRED','INPUT_LIMIT_EXCEEDED',
 'INPUT_CHANGED_DURING_READ','CHECKPOINT_MISMATCH','SOURCE_CHECKPOINT_CHANGED','SQL_LEXICAL_REVIEW_REQUIRED',
 'SQL_DEFINITION_COUNT_REVIEW_REQUIRED','SQL_DEFINITION_SHAPE_REVIEW_REQUIRED','SELF_TEST_FAILED']);
let stage='INPUT',sourceUnderReview=null,checkpointCheck=null;
function need(ok,issue){if(!ok){const e=new Error('REVIEW_REFUSED');e.safeIssue=issue;throw e;}}
const hash=x=>createHash('sha256').update(x).digest('hex');
const utf8=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);
const json=b=>JSON.parse(utf8(b).replace(/^\uFEFF/,''));
function relativeName(value){need(typeof value==='string'&&/^[A-Za-z0-9_./-]+$/.test(value)
 &&!value.split('/').some(p=>!p||p==='.'||p==='..')&&!path.isAbsolute(value),'INPUT_PATH_REVIEW_REQUIRED');return value;}
function plain(filename){for(let p=path.resolve(filename);;){need(!fs.lstatSync(p).isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');const q=path.dirname(p);if(p===q)break;p=q;}}
function read(filename,max){
 plain(filename);let fd;
 try{const named=fs.lstatSync(filename);need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_LIMIT_EXCEEDED');
  fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
  const data=Buffer.alloc(max+1);let used=0;while(used<data.length){const n=fs.readSync(fd,data,used,data.length-used,null);if(!n)break;used+=n;}
  const after=fs.fstatSync(fd);need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');return Buffer.from(data.subarray(0,used));
 }finally{if(fd!==undefined)fs.closeSync(fd);}
}
function discover(){const result=[];function walk(dir){plain(dir);for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const f=path.join(dir,e.name);need(!e.isSymbolicLink(),'INPUT_PATH_REVIEW_REQUIRED');
 if(e.isDirectory()){if(!['tests','__tests__'].includes(e.name.toLowerCase()))walk(f);}
 else if(e.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(e.name);
  if(!test&&/\.[cm]?jsx?$/i.test(e.name))need(false,'SOURCE_CHECKPOINT_CHANGED');
  if(!test&&/\.tsx?$/i.test(e.name)&&!/\.d\.ts$/i.test(e.name))result.push(relativeName(path.relative(SRC,f).replace(/\\/g,'/')));}
 }}walk(SRC);return result.sort();}
// Delimiter lexer copied in-source, not loaded/executed from an older helper.
// Comments and quoted values are opaque. Quoted identifier spelling is retained.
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
    security:/\bsecurity definer\b/.test(header)?'DEFINER':/\bsecurity invoker\b/.test(header)?'EXPLICIT_INVOKER':'DEFAULT_INVOKER'});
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
function bodyObservation(fn,known){
 const tokens=lex(fn.body),v=tokens.map(t=>t.value),mentions=new Set(),calls=new Set(),locks=[];
 for(let i=0;i<v.length;i++){
  if(['word','identifier'].includes(tokens[i].kind)&&LOOKUPS.has(v[i]))mentions.add(v[i]);
  let length=0;
  if(v[i]==='for'){
   if(['share','update'].includes(v[i+1]))length=2;
   else if(v[i+1]==='key'&&v[i+2]==='share')length=3;
   else if(v[i+1]==='no'&&v[i+2]==='key'&&v[i+3]==='update')length=4;
  }
  if(length){const aliases=[];if(v[i+length]==='of'){
    for(let j=i+length+1;j<v.length;j++){
     if(!['word','identifier'].includes(tokens[j].kind)||['nowait','skip','locked','into','returning'].includes(v[j]))break;
     need(/^[A-Za-z_][A-Za-z0-9_]*$/.test(v[j]),'SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');aliases.push(v[j]);
     if(v[j+1]!==',')break;j++;
    }}locks.push({kind:v.slice(i,i+length).join('_').toUpperCase(),aliases});}
  if(['word','identifier'].includes(tokens[i].kind)){
   if(v[i+1]==='.'&&['word','identifier'].includes(tokens[i+2]?.kind)&&v[i+3]==='('){const name=v[i]+'.'+v[i+2];if(known.has(name))calls.add(name);}
   else if(v[i+1]==='('&&v[i-1]!=='.'&&known.has('public.'+v[i]))calls.add('public.'+v[i]);
  }
 }
 return{name:fn.name,securityDeclaration:fn.security,bodyNormalizedSha256:hash(fn.body.replace(/\r\n/g,'\n').trim()),
  lookupIdentifierMentions:[...mentions].sort(),rowLockTokenClauses:locks,knownFunctionCalls:[...calls].sort(),
  executeWordObserved:tokens.some(t=>t.kind==='word'&&t.value==='execute'),
  meaning:'LEXICAL_OBSERVATIONS_NOT_RELATION_ALIAS_BRANCH_OR_PRIVILEGE_PROOF'};
}
function reachable(start,observations){const found=new Set(),queue=[start];while(queue.length){const n=queue.shift();if(found.has(n))continue;found.add(n);for(const c of observations.get(n)?.knownFunctionCalls||[])if(!found.has(c))queue.push(c);}return found;}
function selfTests(){let passed=0;function test(ok){need(ok,'SELF_TEST_FAILED');passed++;}
 const known=new Set(['public.alpha','public.beta','private_beta.lock_example']);
 const observe=body=>bodyObservation({name:'public.alpha',body,security:'DEFAULT_INVOKER'},known);
 test(observe('-- SELECT * FROM roster_countries FOR SHARE\nSELECT 1;').rowLockTokenClauses.length===0);
 test(observe("SELECT 'roster_countries FOR SHARE';").lookupIdentifierMentions.length===0);
 test(observe('/* outer /* nested */ FOR SHARE */ SELECT 1;').rowLockTokenClauses.length===0);
 test(observe('SELECT * FROM public.roster_countries c FOR SHARE OF c;').rowLockTokenClauses[0].aliases[0]==='c');
 test(observe('SELECT * FROM x r JOIN y c ON true FOR SHARE OF r,c;').rowLockTokenClauses[0].aliases.join(',')==='r,c');
 test(observe('SELECT * FROM x FOR KEY SHARE;').rowLockTokenClauses[0].kind==='FOR_KEY_SHARE');
 test(observe('SELECT * FROM x FOR NO KEY UPDATE;').rowLockTokenClauses[0].kind==='FOR_NO_KEY_UPDATE');
 test(observe('UPDATE x SET n=1;').rowLockTokenClauses.length===0);
 test(observe('PERFORM private_beta.lock_example(1);').knownFunctionCalls[0]==='private_beta.lock_example');
 test(observe('PERFORM beta();').knownFunctionCalls[0]==='public.beta');
 test(observe("EXECUTE 'SELECT * FROM roster_countries FOR SHARE';").executeWordObserved===true);
 test(observe("EXECUTE 'SELECT * FROM roster_countries FOR SHARE';").rowLockTokenClauses.length===0);
 const defs=definitionSet('CREATE FUNCTION public.alpha() RETURNS trigger LANGUAGE plpgsql AS $x$BEGIN PERFORM 1; RETURN NEW; END;$x$;');
 test(defs.functions.size===1&&defs.functions.get('public.alpha').body.includes('RETURN NEW;'));
 const replaced=definitionSet('CREATE OR REPLACE FUNCTION private_beta.lock_example() RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$SELECT true;$$;');
 test(replaced.functions.get('private_beta.lock_example').security==='DEFINER');
 const graph=new Map([['public.alpha',{knownFunctionCalls:['public.beta']}],['public.beta',{knownFunctionCalls:['public.alpha','private_beta.lock_example']}],['private_beta.lock_example',{knownFunctionCalls:[]}]]);
 test(reachable('public.alpha',graph).size===3);
 console.log('DelimiterLookupAndCallGraphSelfTests='+passed+' PASS');return passed;
}
// Match the ACTUAL 12/38-module reference-only producer contract. Never fall
// back to the original local SQL or an unpinned folder when a link is missing.
function sqlReviewMatchesReference(base,sql){
 const ref=base?.inheritedSqlAndGrantReview;
 return !!(ref&&ref.status==='UNCHANGED_REFERENCED_DATA_NOT_APPLIED'
  &&ref.accidentReviewSha256===SQL_REVIEW_SHA&&ref.additionalPublicFunctionChanges===0
  &&ref.newPrivateFunctions===0&&ref.newGrants===0
  &&sql?.kind==='BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_ONLY'
  &&sql.schemaVersion===1&&sql.installReady===false
  &&base.sourceSnapshotSha256===SOURCE_SHA&&sql.sourceSnapshotSha256===SOURCE_SHA
  &&typeof base.proposedDeploymentId==='string'&&base.proposedDeploymentId===sql.proposedDeploymentId
  &&Array.isArray(base.sourceFileManifest)&&Array.isArray(sql.sourceFileManifest)
  &&JSON.stringify(base.sourceFileManifest)===JSON.stringify(sql.sourceFileManifest)
  &&Array.isArray(base.sourceModules)&&base.sourceModules.length===38
  &&Array.isArray(sql.sourceModules)&&sql.sourceModules.length===5
  &&sql.sourceModules.every(m=>m&&typeof m.file==='string'&&typeof m.text==='string'
   &&hash(m.text)===m.sha256&&base.sourceModules.some(current=>current.file===m.file&&current.text===m.text&&current.sha256===m.sha256))
  &&typeof sql.candidatePublicSchemaSql==='string'
  &&hash(sql.candidatePublicSchemaSql)===sql.candidatePublicSchemaSqlSha256);
}
function sqlReferenceSelfTests(){
 const modules=Array.from({length:38},(_,i)=>{const text='INERT_SOURCE_FIXTURE_'+i;return{file:'Backend/src/fixture'+i+'.ts',text,sha256:hash(text)};});
 const fixtureBase={sourceSnapshotSha256:SOURCE_SHA,proposedDeploymentId:'INERT_BINDING_FIXTURE',sourceFileManifest:[{file:'fixture.ts',bytes:1,sha256:'1'.repeat(64)}],sourceModules:modules,
  inheritedSqlAndGrantReview:{status:'UNCHANGED_REFERENCED_DATA_NOT_APPLIED',accidentReviewSha256:SQL_REVIEW_SHA,additionalPublicFunctionChanges:0,newPrivateFunctions:0,newGrants:0}};
 const fixtureSql={kind:'BETA_ACCIDENT_LOOKUP_INTEGRATION_REVIEW_ONLY',schemaVersion:1,installReady:false,sourceSnapshotSha256:SOURCE_SHA,
  proposedDeploymentId:'INERT_BINDING_FIXTURE',sourceFileManifest:fixtureBase.sourceFileManifest,sourceModules:modules.slice(0,5),
  candidatePublicSchemaSql:'INERT_SQL_DATA_NOT_EXECUTED',candidatePublicSchemaSqlSha256:hash('INERT_SQL_DATA_NOT_EXECUTED')};
 let passed=0;function test(expected,change){const b=JSON.parse(JSON.stringify(fixtureBase)),s=JSON.parse(JSON.stringify(fixtureSql));if(change)change(b,s);need(sqlReviewMatchesReference(b,s)===expected,'SELF_TEST_FAILED');passed++;}
 test(true); // Later source review has NO embedded SQL: this must be accepted.
 test(false,b=>{b.inheritedSqlAndGrantReview.accidentReviewSha256='0'.repeat(64);});
 test(false,b=>{b.inheritedSqlAndGrantReview.additionalPublicFunctionChanges=1;});
 test(false,(_b,s)=>{s.kind='WRONG_REVIEW_KIND';});
 test(false,(_b,s)=>{s.proposedDeploymentId='OTHER_BINDING';});
 test(false,(_b,s)=>{s.sourceSnapshotSha256='0'.repeat(64);});
 test(false,(_b,s)=>{s.sourceFileManifest[0].bytes=2;});
 test(false,(_b,s)=>{s.sourceModules[0].text='OTHER_INERT_SOURCE';s.sourceModules[0].sha256=hash(s.sourceModules[0].text);});
 test(false,(_b,s)=>{s.candidatePublicSchemaSql+=' CHANGED';});
 console.log('ReferencedSqlProducerContractSelfTests='+passed+' PASS');return passed;
}
function checkpoint(tag,value){checkpointCheck=tag;need(value,'CHECKPOINT_MISMATCH');checkpointCheck=null;}
function main(){
 need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--review-only','EXPLICIT_MODE_REQUIRED');
 console.log('BETA LOOKUP LOCK DEPENDENCIES: pinned SQL lexical evidence only; no source or permissions changed.');
 console.log('ReviewHelperRevision=2_REFERENCED_SQL_PRODUCER_CONTRACT');stage='LEXER_AND_REFERENCE_SELF_TESTS';selfTests();sqlReferenceSelfTests();
 const appData=process.env.LOCALAPPDATA;need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'INPUT_PATH_REVIEW_REQUIRED');
 const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews');
 const basePath=path.join(reviewRoot,BASE_FOLDER,'safe-logging-integration.review.json');
 const summaryPath=path.join(reviewRoot,BASE_FOLDER,'review-summary.json');
 const originalPath=path.join(reviewRoot,SOURCE_FOLDER,'local-public-schema-review.sql');
 stage='PINNED_38_MODULE_REVIEW';const bytes=read(basePath,20*1024*1024),summaryBytes=read(summaryPath,1024*1024),original=read(originalPath,1024*1024);
 checkpoint('SAFE_LOGGING_BUNDLE_SHA256',hash(bytes)===BASE_SHA);
 checkpoint('ORIGINAL_SCHEMA_EXPORT_SHA256',hash(original)===SOURCE_SHA);
 const base=json(bytes),summary=json(summaryBytes);
 checkpoint('SAFE_LOGGING_PRODUCER_FIELDS',base.kind==='BETA_SAFE_LOGGING_INTEGRATION_REVIEW_ONLY'&&base.schemaVersion===1&&base.installReady===false&&base.sourceSnapshotSha256===SOURCE_SHA
  &&Array.isArray(base.sourceFileManifest)&&base.sourceFileManifest.length===108&&Array.isArray(base.sourceModules)&&base.sourceModules.length===38
  &&summary.kind==='BETA_SAFE_LOGGING_INTEGRATION_REVIEW_COMPLETE'&&summary.file==='safe-logging-integration.review.json'&&summary.sha256===BASE_SHA&&summary.bytes===bytes.length
  &&summary.sourceFilesVerified===108&&summary.totalDraftModules===38&&summary.noEmitTypeChecksPassed===true);
 for(const m of base.sourceModules)checkpoint('CURRENT_DRAFT_MODULE_HASH',m&&typeof m.file==='string'&&m.file.startsWith('Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256);
 stage='REFERENCED_ACCIDENT_SQL_REVIEW';
 const sqlReviewPath=path.join(reviewRoot,SQL_REVIEW_FOLDER,'accident-lookup-integration.review.json');
 const sqlReviewBytes=read(sqlReviewPath,5*1024*1024);
 checkpoint('REFERENCED_ACCIDENT_BUNDLE_SHA256',hash(sqlReviewBytes)===SQL_REVIEW_SHA);
 const sqlReview=json(sqlReviewBytes);
 checkpoint('REFERENCE_ONLY_SQL_PRODUCER_CONTRACT',sqlReviewMatchesReference(base,sqlReview));
 console.log('PinnedThirtyEightModuleAndReferencedSqlReviews=PASS');
 console.log('SqlStorageContract=HASHED_ACCIDENT_REVIEW_REFERENCE_NOT_EMBEDDED_IN_38_MODULE_BUNDLE');
 console.log('ReferencedFiveDraftModulesMatchCurrentCandidateUnchanged=PASS');
 stage='CURRENT_108_SOURCE_FILES';const current=discover(),currentSet=new Set(current),snapshots=[],seen=new Set();let total=0;
 need(current.length===108,'SOURCE_CHECKPOINT_CHANGED');
 for(const item of base.sourceFileManifest){const rel=relativeName(item.file);sourceUnderReview=rel;need(currentSet.has(rel)&&!seen.has(rel),'CHECKPOINT_MISMATCH');seen.add(rel);
  const file=path.join(SRC,...rel.split('/')),data=read(file,2*1024*1024);total+=data.length;
  need(total<=20*1024*1024&&data.length===item.bytes&&hash(data)===item.sha256,'SOURCE_CHECKPOINT_CHANGED');snapshots.push({file,bytes:data.length,sha256:item.sha256});}
 need(seen.size===108,'SOURCE_CHECKPOINT_CHANGED');sourceUnderReview=null;console.log('All108CurrentSourceHashesMatched=PASS');
 stage='CURRENT_CANDIDATE_DEFINITIONS';const publicSet=definitionSet(sqlReview.candidatePublicSchemaSql);
 need(publicSet.tables.size===67&&publicSet.functions.size===50&&publicSet.triggers.length===79&&[...publicSet.functions.keys()].every(n=>n.startsWith('public.')),'SQL_DEFINITION_COUNT_REVIEW_REQUIRED');
 checkpoint('REFERENCED_PRIVATE_SQL_PRODUCER_FIELDS',typeof sqlReview.draftPrivateDeploymentGateSql==='string'&&typeof sqlReview.priorRosterHelper?.sql==='string'&&Array.isArray(sqlReview.accidentHelpers)&&sqlReview.accidentHelpers.length===3);
 const pieces=[sqlReview.draftPrivateDeploymentGateSql,sqlReview.priorRosterHelper.sql,...sqlReview.accidentHelpers.map(h=>h.sql)],all=new Map(publicSet.functions);
 for(const sql of pieces){need(typeof sql==='string'&&sql.length>0&&sql.length<512*1024,'CHECKPOINT_MISMATCH');const defs=definitionSet(sql);
  for(const [name,fn]of defs.functions){need(name.startsWith('private_beta.')&&!all.has(name),'SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');all.set(name,fn);}}
 need(all.size===55,'SQL_DEFINITION_COUNT_REVIEW_REQUIRED');const known=new Set(all.keys()),observations=new Map();
 for(const [name,fn]of all)observations.set(name,bodyObservation(fn,known));
 console.log('CandidatePublicTablesInspected='+publicSet.tables.size);console.log('CandidatePublicFunctionBodiesInspected='+publicSet.functions.size);
 console.log('CandidatePrivateFunctionBodiesInspected='+(all.size-publicSet.functions.size));console.log('CandidateTriggerEdgesInspected='+publicSet.triggers.length);
 let shown=0,pairs=0;
 for(const row of [...observations.values()].sort((a,b)=>a.name.localeCompare(b.name))){
  if(!row.name.startsWith('private_beta.')&&!row.rowLockTokenClauses.length&&!row.lookupIdentifierMentions.length&&!row.executeWordObserved&&!row.knownFunctionCalls.some(n=>n.startsWith('private_beta.lock_')))continue;
  shown++;const helperCalls=row.knownFunctionCalls.filter(n=>n.startsWith('private_beta.'));
  console.log('FunctionObservation='+row.name+' Security='+row.securityDeclaration+' LookupNames='+(row.lookupIdentifierMentions.join(',')||'NONE')+' LockTokens='+(row.rowLockTokenClauses.map(l=>l.kind+(l.aliases.length?'_OF_'+l.aliases.join('_'):'')).join(',')||'NONE')+' PrivateCalls='+(helperCalls.join(',')||'NONE')+' ExecuteWord='+row.executeWordObserved);
  console.log('FunctionBodyNormalizedSHA256='+row.name+' '+row.bodyNormalizedSha256);
  if(row.lookupIdentifierMentions.length&&row.rowLockTokenClauses.length)pairs++;
 }
 let triggerCandidates=0;
 for(const edge of publicSet.triggers){need(observations.has(edge.function),'SQL_DEFINITION_SHAPE_REVIEW_REQUIRED');const calls=reachable(edge.function,observations);
  const candidates=[...calls].filter(n=>{const r=observations.get(n);return r&&r.lookupIdentifierMentions.length&&r.rowLockTokenClauses.length;}).sort();
  if(candidates.length){triggerCandidates++;console.log('TriggerLookupLockCandidate='+edge.table+' Events='+edge.events.join(',')+' Root='+edge.function+' Via='+candidates.join(','));}}
 console.log('FunctionObservationsShown='+shown+' of '+all.size);console.log('LookupAndLockFunctionCooccurrences='+pairs);console.log('TriggerEdgesReachingCandidateFunctions='+triggerCandidates);
 console.log('ObservationMeaning=LEXICAL_COOCCURRENCE_AND_KNOWN_CALL_EDGES_NOT_EXACT_RELATION_LOCK_BRANCH_OR_PRIVILEGE_PROOF');
 console.log('ExistingLocalFallbackLookupSqlMayRemainInAlreadyAdaptedFunctions=true');
 console.log('DynamicSqlConstraintsForeignKeysBuiltinCallsRlsSearchPathsAndRuntimePermissions=NOT_PROVEN');
 stage='FINAL_INPUT_RECHECK';need(hash(read(basePath,20*1024*1024))===BASE_SHA&&hash(read(sqlReviewPath,5*1024*1024))===SQL_REVIEW_SHA&&hash(read(summaryPath,1024*1024))===hash(summaryBytes)&&hash(read(originalPath,1024*1024))===SOURCE_SHA,'INPUT_CHANGED_DURING_READ');
 for(const s of snapshots){const data=read(s.file,2*1024*1024);need(data.length===s.bytes&&hash(data)===s.sha256,'INPUT_CHANGED_DURING_READ');}
 need(JSON.stringify(discover())===JSON.stringify(current),'INPUT_CHANGED_DURING_READ');console.log('SourceAndPriorReviewSnapshotsRecheckedUnchanged=PASS');
 console.log('BETA_LOOKUP_LOCK_DEPENDENCY_REVIEW_COMPLETE');console.log('NewApplicationCandidateGenerated=false');console.log('ApplicationPriorHelperOrSqlCodeExecuted=false');
 console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('FilesSourceProbeOrReviewModified=false');
 console.log('GrantsGeneratedOrApplied=false');console.log('GitOrRenderActionsPerformed=false');console.log('ActualRuntimeRolesPermissionsTriggersAndBusinessPaths=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
try{main();}catch(e){process.exitCode=1;console.error('BETA_LOOKUP_LOCK_DEPENDENCY_REVIEW_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&SAFE.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));if(sourceUnderReview)console.error('SourceUnderReview='+sourceUnderReview);if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);console.error('No files, permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, .env, source snippets or review JSON.');}
