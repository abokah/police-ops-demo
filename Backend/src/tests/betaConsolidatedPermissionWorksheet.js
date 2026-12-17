'use strict';
/** LOCAL REVIEW ONLY. Explicit --prepare-review-only on Windows.
 * Retains four prerequisite GRANT proposals unchanged; drafts no new grants.
 * Reviews beta-reachable SQL argument text using bounded source expressions.
 * Conditional arms are not executed, selected or proven feasible.
 * Fixed selectors and photo policies are source data, never imported or run.
 * Reads pinned review bundles and hash-verified TypeScript source; parses only.
 * Writes two NEW metadata files outside the repository. Never an installer.
 * No database/network, credentials, .env, CA, pg driver, application execution,
 * role/grant/policy changes, full-plan approval or deployment-readiness claim.
 * Public SQL, private bodies and literal references are evidence, not execution.
 */
const fs=require('node:fs'),path=require('node:path');
const {TextDecoder}=require('node:util');
const {createHash,randomUUID}=require('node:crypto');
const TARGET=Object.freeze({host:'aws-0-eu-west-1.pooler.supabase.com',port:5432,database:'postgres',user:'postgres.kkqorffwefdbyoxsptpq'});
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const RUNTIME='police_beta_runtime';
const SESSION_FOLDER='beta-runtime-session-contract-2026-12-06T21-12-53-294Z-e5be8460-81b3-4f49-a520-1f29bcffc249';
const SESSION_SHA='549da0ebda939a8d635b8331860ce9d82310a939cd3e0dd9d872a46c759f94f7';
const PARENT_FOLDER='beta-parent-lock-sql-2026-12-05T23-50-00-448Z-09b33c2c-d340-470f-acf2-eebc6e2699e9';
const PARENT_SHA='0834279f592e0a8fabc278d69b1ab3a0c4de301b043d8fc62f3e6ddc5cd2ea3a';
const ACCESS_SHA='2c811cd0cee72d64b2413630d34c18c347d2b26eda805dfe3658e236ad284730';
const CANONICAL_PATH='pg_catalog, public, pg_temp';
const ROLE_DEFAULT='ALTER ROLE police_beta_runtime IN DATABASE postgres SET search_path TO pg_catalog, public, pg_temp;';
const ISSUES=Object.freeze({EXPLICIT_MODE_REQUIRED:true,CHECKPOINT_MISMATCH:true,SOURCE_CHANGED:true,FILE_UNSAFE:true,SQL_INPUT_LIMIT:true,SQL_LEXICAL_REVIEW_REQUIRED:true,SQL_DEFINITION_SHAPE_REVIEW_REQUIRED:true,SQL_SCHEMA_SHAPE_REVIEW_REQUIRED:true,ACL_SHAPE_REVIEW_REQUIRED:true,SELF_TEST_FAILED:true,LOCAL_PERMISSION_REVIEW_REQUIRED:true});
let stage='INPUT',sourceCheck=null,inputsSealed=false;const protectedInputs=new Map();
const hash=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function check(ok,issue){if(!ok){const e=new Error('LOCAL_PERMISSION_REVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function readBytes(file,max){
 let fd;try{const st=fs.lstatSync(file);check(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=max,'FILE_UNSAFE');fd=fs.openSync(file,'r');const opened=fs.fstatSync(fd);check(opened.dev===st.dev&&opened.ino===st.ino&&opened.size===st.size,'FILE_UNSAFE');const data=fs.readFileSync(fd),after=fs.fstatSync(fd);check(data.length===st.size&&after.size===st.size&&after.mtimeMs===opened.mtimeMs,'FILE_UNSAFE');return data;}finally{if(fd!==undefined)fs.closeSync(fd);}
}
function protectedBytes(file,max){const data=readBytes(file,max),key=path.resolve(file).replace(/\\/g,'/').toLowerCase(),old=protectedInputs.get(key);if(old)check(old.bytes===data.length&&old.sha256===hash(data),'SOURCE_CHANGED');else{check(!inputsSealed,'SOURCE_CHANGED');protectedInputs.set(key,{file,max,bytes:data.length,sha256:hash(data)});}return data;}
function readJson(file,expected){const data=protectedBytes(file,24*1024*1024);if(expected)check(hash(data)===expected,'CHECKPOINT_MISMATCH');return {data:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)),bytes:data};}
function safeRelative(value,prefix){return typeof value==='string'&&value.startsWith(prefix)&&value.endsWith('.ts')&&/^[A-Za-z0-9_./-]+$/.test(value)&&value.split('/').every(p=>p&&p!=='.'&&p!=='..');}
function plainDir(file){const st=fs.lstatSync(file);check(st.isDirectory()&&!st.isSymbolicLink(),'FILE_UNSAFE');}
function currentInventory(){const src=path.join(ROOT,'Backend','src'),out=[];function visit(dir){plainDir(dir);for(const d of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,d.name);check(!d.isSymbolicLink(),'FILE_UNSAFE');if(d.isDirectory()){if(!['tests','__tests__'].includes(d.name.toLowerCase()))visit(f);}else if(d.isFile()){const test=/(?:^|[.])(test|spec)\.[cm]?[jt]sx?$/i.test(d.name);check(test||! /\.[cm]?jsx?$/i.test(d.name),'SOURCE_CHANGED');if(!test&&/\.tsx?$/i.test(d.name)&&! /\.d\.ts$/i.test(d.name))out.push(path.relative(src,f).replace(/\\/g,'/'));}}}visit(src);return out.sort();}
function review(){
 stage='PINNED_SESSION_AND_PARENT_REVIEWS';check(process.env.LOCALAPPDATA,'CHECKPOINT_MISMATCH');const base=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');plainDir(base);const sd=path.join(base,SESSION_FOLDER),pd=path.join(base,PARENT_FOLDER);plainDir(sd);plainDir(pd);
 const s=readJson(path.join(sd,'runtime-session-contract.review.json'),SESSION_SHA),b=s.data,summary=readJson(path.join(sd,'review-summary.json')).data,p=readJson(path.join(pd,'parent-lock-sql-integration.review.json'),PARENT_SHA).data;
 check(b.kind==='BETA_RUNTIME_SESSION_CONTRACT_REVIEW_ONLY'&&b.schemaVersion===1&&b.helperRevision===1&&b.installReady===false&&b.readyToApply===false&&b.grantPlanApproved===false&&b.applicationPrivilegePlanComplete===false&&b.parentSqlReviewSha256===PARENT_SHA&&b.accessReadReconciliationSha256===ACCESS_SHA,'CHECKPOINT_MISMATCH');
 check(summary.kind==='BETA_RUNTIME_SESSION_CONTRACT_REVIEW_COMPLETE'&&summary.file==='runtime-session-contract.review.json'&&summary.bytes===s.bytes.length&&summary.sha256===SESSION_SHA&&summary.installReady===false&&summary.readyToApply===false&&summary.privateDefinitions===16&&summary.typeScriptDraftModules===44&&summary.effectiveModuleCount===114&&summary.selectedScopeMocks===43&&summary.baselineAndBoth44ModuleTypeChecksPassed===true&&summary.newRoleDatabaseDefaultStatementsDrafted===1&&summary.newGrantStatementsDrafted===0&&summary.databaseConnected===false&&summary.sourceModified===false&&summary.roleDefaultApplied===false,'CHECKPOINT_MISMATCH');
 const d=b.runtimeSessionDefaultProposal,c=b.sessionContract;
 check(d&&d.sql===ROLE_DEFAULT&&d.sqlSha256===hash(ROLE_DEFAULT)&&d.role===RUNTIME&&d.database===TARGET.database&&d.loginOrPasswordChanged===false&&d.tableOrFunctionPrivilegeChanged===false&&d.applied===false&&b.newRoleDatabaseDefaultStatementsDrafted===1&&b.newGrantStatementsDrafted===0&&b.settingsOrSqlExecuted===false,'CHECKPOINT_MISMATCH');
 check(c&&c.sourceModule==='Backend/src/services/deploymentScope.ts'&&c.configuredPathExact===CANONICAL_PATH&&same(c.effectiveSchemasWithoutTemp,['pg_catalog','public'])&&c.betaAddedQueries===1&&c.localQueryPathUnchanged===true&&c.poolFactoryTlsCaHostUserAndUriChecksByteIdentical===true&&c.mutatesSessionFromApplication===false&&c.requiresPreviouslyProvisionedRoleDefault===true&&c.providerStartupOptionsAdded===false&&c.rawPathReturnedOrLogged===false,'CHECKPOINT_MISMATCH');
 check(b.testing&&b.testing.selectedScopeMocks===43&&b.testing.baselineTypeCheck==='PASS'&&b.testing.prior44ModuleTypeCheck==='PASS'&&b.testing.new44ModuleTypeCheck==='PASS'&&b.testing.compilerOutputWritten===false&&b.staticUnresolvedQueryWarningsRetained===26&&b.priorReadGrantProposalsUnchanged.length===56&&b.priorWriteGrantProposalsUnchanged.length===63&&same(b.sourceFileManifest,p.sourceFileManifest)&&same(b.roleSpecificSqlReviewData,p.roleSpecificSqlReviewData)&&b.candidatePublicSchemaSql===p.candidatePublicSchemaSql,'CHECKPOINT_MISMATCH');
 check(Array.isArray(b.sourceModules)&&b.sourceModules.length===44&&Array.isArray(p.sourceModules)&&p.sourceModules.length===44,'CHECKPOINT_MISMATCH');const old=new Map(p.sourceModules.map(m=>[m.file,m])),seen=new Set();let changed=0;
 for(const m of b.sourceModules){check(safeRelative(m.file,'Backend/src/')&&typeof m.text==='string'&&hash(m.text)===m.sha256&&!seen.has(m.file)&&old.has(m.file),'CHECKPOINT_MISMATCH');seen.add(m.file);if(m.file===c.sourceModule){check(m.text.includes('pg_catalog.current_schemas(false)::pg_catalog.text[] AS session_effective_schemas,'),'CHECKPOINT_MISMATCH');check(m.sha256===c.draftSha256&&old.get(m.file).sha256===c.priorSha256,'CHECKPOINT_MISMATCH');if(m.sha256!==old.get(m.file).sha256)changed++;}else check(m.text===old.get(m.file).text&&m.sha256===old.get(m.file).sha256,'CHECKPOINT_MISMATCH');}check(changed===1,'CHECKPOINT_MISMATCH');
 verifySources(b);console.log('PinnedPassedSessionReviewAndCompletion=PASS');console.log('PinnedParentSqlAndUnchangedApplicationPrivilegeProposals=PASS');console.log('SingleRoleDatabaseDefaultProposal=EXACT_EXISTING_STATEMENT');console.log('All44DraftModuleHashesMatched=PASS');console.log('ProbeTextArrayCastMatchesPinnedApplicationDraftExpression=PASS');console.log('Other43DraftModulesAndCandidateSql=UNCHANGED');console.log('SourceAndVirtualModuleInstallationState=UNCHANGED');console.log('ProtectedInputsReadSoFar='+protectedInputs.size);return b;
}
function verifySources(b){
 stage='CURRENT_108_SOURCE_MANIFEST';check(Array.isArray(b.sourceFileManifest)&&b.sourceFileManifest.length===108,'CHECKPOINT_MISMATCH');const expected=[],seen=new Set();for(const m of b.sourceFileManifest){check(safeRelative(m.file,'')&&Number.isSafeInteger(m.bytes)&&m.bytes>0&&/^[a-f0-9]{64}$/.test(m.sha256)&&!seen.has(m.file),'CHECKPOINT_MISMATCH');seen.add(m.file);sourceCheck=m.file;const data=protectedBytes(path.join(ROOT,'Backend','src',...m.file.split('/')),4*1024*1024);check(data.length===m.bytes&&hash(data)===m.sha256,'SOURCE_CHANGED');expected.push(m.file);}
 check(same(currentInventory(),expected.sort()),'SOURCE_CHANGED');sourceCheck='BACKEND_PACKAGE';check(hash(protectedBytes(path.join(ROOT,'Backend','package.json'),1024*1024))===b.backendPackageSha256,'SOURCE_CHANGED');let virtual=0;
 for(const m of b.sourceModules){const rel=m.file.slice('Backend/src/'.length);if(!seen.has(rel)){virtual++;check(!fs.existsSync(path.join(ROOT,...m.file.split('/'))),'SOURCE_CHANGED');}}check(virtual===6,'SOURCE_CHANGED');sourceCheck=null;console.log('All108CurrentSourceHashesMatched=PASS');console.log('SixVirtualSourceModulesStillUninstalled=PASS');
}
function recheck(b){stage='PROTECTED_INPUT_RECHECK';for(const p of protectedInputs.values()){const data=readBytes(p.file,p.max);check(data.length===p.bytes&&hash(data)===p.sha256,'SOURCE_CHANGED');}verifySources(b);console.log('AllPinnedInputsAndSourceInventoryRecheckedUnchanged=PASS');}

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
   const name=v[k+1]+'.'+v[k+3],body=part.find((t,j)=>t.kind==='dollar'&&(part[j-1]&&part[j-1].value)==='as');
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

const READ_FOLDER='beta-runtime-read-grant-draft-2026-12-05T23-10-06-832Z-d8099b5d-994c-48c7-9efa-d06e5b8dc9ca';
const READ_SHA='a912f0ee67878ac7cca671355b7839864a108f1f65b08deaa7acb2aec528ee7d';
const WRITE_FOLDER='beta-runtime-write-grant-draft-2026-12-05T22-32-08-053Z-7fd564b6-5565-4c9e-87d4-d6c36038f6a0';
const WRITE_SHA='1b341973e81ac6f0c78953795575d4f85d02f375d2853599ee76c290699b0c9a';
let checkpointCheck=null,outputFolderCreated=false;
function checkpoint(name,ok){checkpointCheck=name;check(ok,'CHECKPOINT_MISMATCH');checkpointCheck=null;}
const need=check;
function chunks(sql){
 check(typeof sql==='string'&&Buffer.byteLength(sql)<=2*1024*1024,'SQL_INPUT_LIMIT');
 const clean=sql.replace(/^\\(?:unrestrict|restrict)[ \t]+[A-Za-z0-9]+[ \t]*\r?$/gm,''),tokens=lex(clean),out=[];let start=0;
 for(let i=0;i<tokens.length;i++)if(tokens[i].kind==='symbol'&&tokens[i].value===';'){
  const part=tokens.slice(start,i+1);start=i+1;if(part.length)out.push({text:clean.slice(part[0].start,part[part.length-1].end),tokens:part,source:clean});
 }
 check(start===tokens.length,'SQL_LEXICAL_REVIEW_REQUIRED');return out;
}
function values(part){return part.tokens.map(t=>t.value);}
function aclRow(part,origin){
 const v=values(part);if(!['grant','revoke'].includes(v[0]))return null;
 const separator=v[0]==='grant'?'to':'from',at=v.lastIndexOf(separator),on=v.indexOf('on');
 check(at>0,'ACL_SHAPE_REVIEW_REQUIRED');const recipientTokens=part.tokens.slice(at+1).filter(t=>t.value!==';');
 const stop=recipientTokens.findIndex(t=>['with','cascade','restrict','granted'].includes(t.value));
 const recipients=(stop<0?recipientTokens:recipientTokens.slice(0,stop)).filter(t=>t.value!==',').map(t=>t.value);
 check(recipients.length>0&&recipients.every(x=>/^[a-z_][a-z0-9_]*$/.test(x)),'ACL_SHAPE_REVIEW_REQUIRED');
 let kind='ROLE_MEMBERSHIP',targetTokens=[],privileges=[];
 if(on>=0){
  privileges=v.slice(1,on);const tail=v.slice(on+1,at);kind=['schema','database','function','sequence','table'].includes(tail[0])?tail[0].toUpperCase():tail[0]==='all'?'ALL_OBJECTS':'RELATION_OR_UNCLASSIFIED';
  targetTokens=tail.slice(kind==='RELATION_OR_UNCLASSIFIED'?0:1);
 }
 const functionName=kind==='FUNCTION'&&/^(public|private_beta)$/.test(targetTokens[0]||'')&&targetTokens[1]==='.'?targetTokens[0]+'.'+targetTokens[2]:null;
 return {origin,command:v[0].toUpperCase(),objectKind:kind,functionName,privilegeTokens:privileges,targetTokens,recipients,withGrantOption:v.includes('with')&&v.includes('grant')&&v.includes('option'),sql:part.text,sqlSha256:hash(part.text),status:'EXISTING_REVIEW_DATA_UNAPPROVED_NOT_EFFECTIVE_TARGET_ACL'};
}
function aclInventory(b){
 const result=[];for(const group of ['priorRosterRoleSpecificSqlReviewData','roleSpecificSqlReviewData']){
  const r=b[group];checkpoint('ROLE_REVIEW_OBJECT_'+group,r&&typeof r==='object');
  const sections=group==='priorRosterRoleSpecificSqlReviewData'?['ownerSetup','lockerDefinition','ownerFinalize']:['adminSetup','ownerSetup','lockerDefinition','ownerFinalize'];
  for(const section of sections){
   checkpoint('ROLE_REVIEW_ARRAY_'+group+'_'+section,Array.isArray(r[section]));
   for(let i=0;i<r[section].length;i++){checkpoint('ROLE_REVIEW_STRING',typeof r[section][i]==='string');for(const part of chunks(r[section][i])){const row=aclRow(part,{group,section,index:i});if(row)result.push(row);}}
  }
 }
 for(const part of chunks(b.draftPrivateDeploymentGateSql)){const row=aclRow(part,{group:'draftPrivateDeploymentGateSql',section:'gate',index:0});if(row)result.push(row);}
 return result;
}
function roleEnvironmentEvidence(b){
 const defaults=[],policies=[],conditional=[];
 for(const group of ['priorRosterRoleSpecificSqlReviewData','roleSpecificSqlReviewData']){
  const r=b[group],sections=group==='priorRosterRoleSpecificSqlReviewData'?['ownerSetup','lockerDefinition','ownerFinalize']:['adminSetup','ownerSetup','lockerDefinition','ownerFinalize'];
  for(const section of sections)for(let i=0;i<r[section].length;i++)for(const part of chunks(r[section][i])){
   const v=values(part),row={origin:{group,section,index:i},sql:part.text,sqlSha256:hash(part.text),status:'EXISTING_UNAPPROVED_SOURCE_REVIEW_DATA_NOT_EXECUTED'};
   if(v[0]==='alter'&&v[1]==='default'&&v[2]==='privileges')defaults.push(row);
   if(v[0]==='create'&&v[1]==='policy')policies.push(row);
  }
  if(Object.prototype.hasOwnProperty.call(r,'conditionalPoliciesWhenTableRlsEnabled')){checkpoint('CONDITIONAL_POLICY_REVIEW_ARRAY',Array.isArray(r.conditionalPoliciesWhenTableRlsEnabled));conditional.push({group,status:'EXISTING_CONDITIONAL_REVIEW_DATA_NOT_EVALUATED_OR_APPLIED',rows:r.conditionalPoliciesWhenTableRlsEnabled});}
  else conditional.push({group,status:'NO_CONDITIONAL_POLICY_ARRAY_IN_THIS_REVIEW_OBJECT_NOT_PROOF_NO_POLICY_NEEDED',rows:[]});
 }
 return {existingDefaultPrivilegeReviewStatements:defaults,existingExplicitPolicyReviewStatements:policies,existingConditionalPolicyReviewData:conditional};
}
function privateInventory(b,acls){
 const sources=[{label:'gate',sql:b.draftPrivateDeploymentGateSql},{label:'roster',sql:b.priorRosterHelper.sql}];
 for(const key of ['accidentHelpers','additionalLookupHelpers','referenceLookupHelpers','parentLockHelpers']){
  checkpoint('HELPER_COLLECTION_'+key,Array.isArray(b[key]));for(const h of b[key]){checkpoint('HELPER_SQL_STRING',h&&typeof h.sql==='string');sources.push({label:key,sql:h.sql});}
 }
 const definitions=new Map();for(const source of sources)for(const part of chunks(source.sql)){
  const v=values(part),k=v[1]==='or'&&v[2]==='replace'?3:1;
  if(v[0]!=='create'||v[k]!=='function')continue;
  const parsed=definitionSet(part.text);checkpoint('SINGLE_PRIVATE_FUNCTION',parsed.functions.size===1&&parsed.tables.size===0&&parsed.triggers.length===0);
  const fn=Array.from(parsed.functions.values())[0];checkpoint('PRIVATE_SCHEMA_ONLY',fn.name.startsWith('private_beta.'));
  const previous=definitions.get(fn.name);if(previous){checkpoint('DUPLICATE_HELPER_BYTES_IDENTICAL',previous.sql===part.text);previous.sources.push(source.label);}
  else definitions.set(fn.name,Object.assign({},fn,{sql:part.text,sources:[source.label]}));
 }
 checkpoint('SIXTEEN_PRIVATE_FUNCTIONS',definitions.size===16);checkpoint('FIFTEEN_PRIVATE_DEFINERS',Array.from(definitions.values()).filter(f=>f.security==='DEFINER').length===15);
 const rows=Array.from(definitions.values()).map(fn=>{
  const relevant=acls.filter(a=>a.functionName===fn.name),runtime=relevant.filter(a=>a.command==='GRANT'&&a.privilegeTokens.includes('execute')&&a.recipients.includes(RUNTIME)),revoke=relevant.filter(a=>a.command==='REVOKE'&&a.privilegeTokens.includes('all')&&a.recipients.includes('public'));
  return {name:fn.name,definitionSha256:hash(fn.sql),bodySha256:hash(fn.body),security:fn.security,explicitSearchPath:fn.explicitSearchPath,definitionSourceLabels:fn.sources,runtimeExecuteReviewStatementHashes:Array.from(new Set(runtime.map(a=>a.sqlSha256))),publicExecuteRevokeReviewStatementHashes:Array.from(new Set(revoke.map(a=>a.sqlSha256))),runtimeExecuteProposalPresent:runtime.length>0,publicRevokeProposalPresent:revoke.length>0,effectiveTargetAcl:'NOT_QUERIED_OR_PROVEN',directApplicationOrTriggerExecution:'NOT_TESTED'};
 }).sort((a,b)=>a.name.localeCompare(b.name));return {definitions,rows};
}
function sequenceInventory(sql,schema){
 const identities=[],defaults=[];for(const part of chunks(sql)){
  const v=values(part),table=v[0]==='alter'&&v[1]==='table'?schemaEntity(part.tokens,2):null;
  if(table&&v.includes('identity')){
   const col=v.findIndex((x,i)=>x==='alter'&&v[i+1]==='column'),seq=v.findIndex((x,i)=>x==='sequence'&&v[i+1]==='name'),entity=seq>=0?schemaEntity(part.tokens,seq+2):null;
   checkpoint('IDENTITY_DECLARATION',table.schema==='public'&&col>=0&&entity&&entity.schema==='public'&&schema.columns.has(table.name)&&schema.columns.get(table.name).includes(v[col+2]));
   identities.push({sequence:'public.'+entity.name,relation:'public.'+table.name,column:v[col+2],declarationSha256:hash(part.text),status:'IDENTITY_DDL_NOT_AUTOMATIC_SEQUENCE_GRANT_APPROVAL'});
  }
  for(let i=0;i<v.length-1;i++)if(v[i]==='nextval'&&v[i+1]==='(')defaults.push({statementSha256:hash(part.text),status:'TOP_LEVEL_DDL_NEXTVAL_TOKEN_HINT_REQUIRES_EXPRESSION_REVIEW'});
 }
 checkpoint('EIGHT_UNIQUE_IDENTITY_SEQUENCES',identities.length===8&&new Set(identities.map(r=>r.sequence)).size===8);
 checkpoint('IDENTITY_MATCHES_SCHEMA_SEQUENCE_INVENTORY',same(identities.map(r=>r.sequence).sort(),schema.sequences));
 return {identities:identities.sort((a,b)=>a.sequence.localeCompare(b.sequence)),topLevelDdlNextvalHints:defaults,sequenceGrantsAdded:0,interpretation:'No sequence grant is inferred from existence, GENERATED identity, or a token hint. Explicit sequence calls and effective ACL behavior remain separate review items.'};
}
function knownCalls(tokens,known){
 const result=new Map();for(let i=0;i<tokens.length;i++){
  const t=tokens[i];if(!['word','identifier'].includes(t.kind))continue;
  if(['public','private_beta'].includes(t.value)&&tokens[i+1]&&tokens[i+1].value==='.'&&tokens[i+2]&&tokens[i+3]&&tokens[i+3].value==='('){
   const name=t.value+'.'+tokens[i+2].value;if(known.has(name))result.set(name+'|QUALIFIED',{name,qualification:'QUALIFIED_STATIC_NAME_HINT'});
  }else if(tokens[i+1]&&tokens[i+1].value==='('&&(!tokens[i-1]||tokens[i-1].value!=='.')){
   for(const name of known)if(name.split('.')[1]===t.value)result.set(name+'|UNQUALIFIED',{name,qualification:'UNQUALIFIED_NAME_CANDIDATE_NOT_SCHEMA_RESOLUTION_PROOF'});
  }
 }return Array.from(result.values());
}
function effectiveModules(b){
 const modules=new Map();for(const entry of b.sourceFileManifest){const text=new TextDecoder('utf-8',{fatal:true}).decode(protectedBytes(path.join(ROOT,'Backend','src',...entry.file.split('/')),4*1024*1024));modules.set('Backend/src/'+entry.file,{file:'Backend/src/'+entry.file,text,sha256:entry.sha256,origin:'VERIFIED_ORIGINAL'});}
 for(const m of b.sourceModules)modules.set(m.file,{file:m.file,text:m.text,sha256:m.sha256,origin:'VERIFIED_UNINSTALLED_DRAFT'});
 checkpoint('EFFECTIVE_114_MODULES',modules.size===114);return modules;
}
function sourceReferences(ts,modules,known){
 const references=[],sequenceCalls=[],uninspected=[],lexicalFragments=[];let candidates=0;
 for(const module of modules.values()){
  const sf=ts.createSourceFile(module.file,module.text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);checkpoint('SOURCE_PARSE_WITHOUT_EXECUTION',sf.parseDiagnostics.length===0);
  function visit(n){
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query'){
    candidates++;const location=sf.getLineAndCharacterOfPosition(n.getStart(sf)),site={file:module.file,line:location.line+1,column:location.character+1,sourceModuleSha256:module.sha256,origin:module.origin,scope:'ALL_EFFECTIVE_MODULES_INCLUDES_NON_BETA_AND_LOCAL_BRANCHES'};
    const arg=n.arguments[0];let text=null,kind='';
    if(arg&&ts.isStringLiteralLike(arg)){text=arg.text;kind='LITERAL_SQL_TEXT_NOT_EXECUTION_PROOF';}
    else if(arg&&ts.isTemplateExpression(arg)){text=arg.head.text+arg.templateSpans.map(span=>' __REVIEW_DYNAMIC__ '+span.literal.text).join('');kind='TEMPLATE_LITERAL_PARTS_ONLY_EXPRESSIONS_NOT_EVALUATED';}
    if(text===null)uninspected.push(Object.assign({},site,{status:'QUERY_ARGUMENT_NOT_RESOLVED_BY_THIS_BOUNDED_REVIEW'}));
    else{
     let tokens;try{tokens=lex(text);}catch(e){if(e.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw e;lexicalFragments.push(Object.assign({},site,{kind,status:'SQL_LITERAL_PARTS_NOT_LEXICALLY_COMPLETE'}));}
     if(tokens){for(const call of knownCalls(tokens,known))references.push(Object.assign({},site,call,{kind,status:'STATIC_REFERENCE_NOT_FEATURE_PATH_OR_EXECUTE_GRANT_APPROVAL'}));for(let i=0;i<tokens.length-1;i++)if(['nextval','currval','setval'].includes(tokens[i].value)&&tokens[i+1].value==='(')sequenceCalls.push(Object.assign({},site,{functionToken:tokens[i].value,kind,status:'STATIC_SEQUENCE_CALL_HINT_NOT_EXECUTION_OR_GRANT_APPROVAL'}));}
    }
   }
   ts.forEachChild(n,visit);
  }visit(sf);
 }
 return {queryMethodCandidates:candidates,knownFunctionNameReferences:references,sequenceFunctionTokenSites:sequenceCalls,queryArgumentsNotResolvedHere:uninspected,lexicallyIncompleteLiteralParts:lexicalFragments,scope:'All 114 effective modules; no import graph or selected-feature reachability is recomputed. Counts are not replacements for the 26 retained warnings.',applicationCodeExecuted:false};
}
function loadPriorGrantReviews(b){
 const base=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');
 function load(folder,file,sha){const dir=path.join(base,folder);plainDir(dir);const m=readJson(path.join(dir,file),sha),summary=readJson(path.join(dir,'review-summary.json')).data;checkpoint('PRIOR_COMPLETION_'+file,summary.file===file&&summary.bytes===m.bytes.length&&summary.sha256===sha&&summary.installReady===false&&summary.grantSqlApplied===false&&m.data.installReady===false&&m.data.readyToApply===false&&m.data.grantPlanApproved===false&&m.data.applicationPrivilegePlanComplete===false&&m.data.grantSqlApplied===false);return m.data;}
 const read=load(READ_FOLDER,'runtime-read-grant-draft.review.json',READ_SHA),write=load(WRITE_FOLDER,'runtime-write-grant-draft.review.json',WRITE_SHA);
 checkpoint('READ_AND_WRITE_KINDS',read.kind==='BETA_RUNTIME_READ_GRANT_DRAFT_ONLY'&&write.kind==='BETA_RUNTIME_WRITE_GRANT_DRAFT_ONLY');
 checkpoint('EXACT_56_AND_63_PROPOSALS',read.readGrantProposals.length===56&&write.writeGrantProposals.length===63&&same(read.readGrantProposals,b.priorReadGrantProposalsUnchanged)&&same(write.writeGrantProposals,b.priorWriteGrantProposalsUnchanged));
 checkpoint('TWENTY_SIX_WARNINGS_RETAINED',Array.isArray(b.staticUnresolvedQuerySites)&&b.staticUnresolvedQuerySites.length===26&&b.staticUnresolvedQueryWarningsRetained===26);
 return {read,write};
}
function publicFunctionRows(sql,defs,refs,privateDefs){
 const known=new Set(Array.from(defs.functions.keys()).concat(Array.from(privateDefs.keys()))),bodyHints=[];
 for(const fn of Array.from(defs.functions.values()).concat(Array.from(privateDefs.values())))for(const call of knownCalls(lex(fn.body),known))bodyHints.push({caller:fn.name,callee:call.name,qualification:call.qualification,meaning:'LEXICAL_BODY_REFERENCE_NOT_BRANCH_REACHABILITY_OR_RUNTIME_EXECUTE_APPROVAL'});
 const chunksByName=new Map();for(const part of chunks(sql)){const v=values(part),k=v[1]==='or'&&v[2]==='replace'?3:1;if(v[0]==='create'&&v[k]==='function')chunksByName.set(v[k+1]+'.'+v[k+3],part);}
 const rows=Array.from(defs.functions.values()).map(fn=>{
  const part=chunksByName.get(fn.name);checkpoint('PUBLIC_FUNCTION_HEADER_FOUND',Boolean(part));const head=part.tokens.slice(0,part.tokens.findIndex(t=>t.kind==='dollar')).map(t=>t.value),returns=head.indexOf('returns');
  return {name:fn.name,bodySha256:hash(fn.body),security:fn.security,explicitSearchPath:fn.explicitSearchPath,returnsTrigger:returns>=0&&head[returns+1]==='trigger',triggerEdgeCount:defs.triggers.filter(e=>e.function===fn.name).length,sourceQueryReferenceCount:refs.knownFunctionNameReferences.filter(e=>e.name===fn.name).length,bodyReferenceCount:bodyHints.filter(e=>e.callee===fn.name).length,directExecuteGrantDecision:'HELD_NO_PUBLIC_FUNCTION_EXECUTE_GRANT_AUTHORED',triggerInvocationAndDirectExecution:'SEPARATE_REVIEW_ITEMS_NOT_INTERCHANGEABLE',effectivePublicExecuteAcl:'NOT_QUERIED',selectedBetaBusinessPath:'NOT_TESTED'};
 }).sort((a,b)=>a.name.localeCompare(b.name));return {rows,bodyHints};
}
function decisions(){return [
 {area:'DATABASE_CONNECT',target:'postgres',status:'REQUIRES_EFFECTIVE_ACL_AND_EXPLICIT_RUNTIME_CONNECTION_PLAN',newSql:null},
 {area:'DATABASE_CREATE_AND_TEMP',target:'postgres',status:'NO_NEW_RUNTIME_CREATE_OR_TEMP_GRANT_PROPOSED_INHERITED_ACL_REQUIRES_REVIEW',newSql:null},
 {area:'SCHEMA_USAGE',target:'public, private_beta',status:'RECONCILE_EXISTING_REVIEW_STATEMENTS_AND_TARGET_INHERITANCE_BEFORE_APPLICATION',newSql:null},
 {area:'SCHEMA_CREATE',target:'public, private_beta, extensions',status:'NO_NEW_RUNTIME_CREATE_GRANT_PROPOSED_NO_GLOBAL_PUBLIC_REVOKE_AUTHORED',newSql:null},
 {area:'EXTENSION_FUNCTION_RESOLUTION',target:'extensions and pg_catalog',status:'NO_SCHEMA_OR_FUNCTION_GRANT_INFERRED_FROM_EXTENSION_INSTALLATION',newSql:null},
 {area:'SEQUENCES',target:'eight identity declarations and explicit-call hints',status:'NO_BLANKET_SEQUENCE_GRANT_DRAFTED_TARGET_DEFAULT_AND_EXPRESSION_REVIEW_REMAINS',newSql:null},
 {area:'PUBLIC_FUNCTION_EXECUTE',target:'50 candidate public functions',status:'NO_EXECUTE_GRANT_INFERRED_FROM_TRIGGER_EDGES_OR_LITERAL_NAME_REFERENCES',newSql:null},
 {area:'PRIVATE_FUNCTION_EXECUTE',target:'16 fixed private functions',status:'EXISTING_PROPOSALS_INVENTORIED_NOT_APPROVED_OR_EFFECTIVE_ACL_PROOF',newSql:null},
 {area:'CONTROL_TABLE_AND_LOCKER',target:'private_beta.deployment_context and fixed lookup/parent boundaries',status:'KEEP_ROLE_SEPARATION_AND_PROTECTED_CONTROL_CHECKS_NO_NEW_GRANTS_OR_POLICIES',newSql:null},
 {area:'RLS_EVENT_TRIGGER',target:'existing ensure_rls and public.rls_auto_enable()',status:'PUBLIC_TABLE_INSTALLATION_EFFECTS_REMAIN_OPEN_NO_TRIGGER_DISABLE_OR_RLS_FLAG_CHANGE',newSql:null},
 {area:'INHERITED_PUBLIC_AND_PROVIDER_ACLS',target:'database schemas functions memberships and defaults',status:'NOT_LIVE_AUDITED_NO_GLOBAL_REVOKES_OR_DEFAULT_PRIVILEGE_CHANGES_AUTHORED',newSql:null},
 {area:'ACTUAL_RUNTIME_LOGIN',target:'restricted runtime identity',status:'NOT_TESTED_ADMINISTRATOR_SUBSET_IS_NOT_A_SUBSTITUTE_NO_SET_ROLE_MEMBERSHIP_PROPOSED',newSql:null},
 {area:'APPLICATION_PRIVILEGES',target:'56 read and 63 write proposals',status:'RETAIN_UNAPPROVED_AND_RETAIN_ALL_26_STATIC_WARNINGS',newSql:null}
];}
function localRegressionTests(){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 t(chunks("-- comment;\nSELECT 'a;b'; SELECT 2;").length===2);
 t(chunks('/* a; /* b; */ c */ SELECT 1;').length===1);
 t(chunks("CREATE FUNCTION public.test() RETURNS void LANGUAGE plpgsql AS $x$ BEGIN PERFORM 'GRANT x'; END; $x$;").length===1);
 for(const bad of ["SELECT 'bad;",'/* unterminated','SELECT 1']){let stopped=false;try{chunks(bad);}catch(e){stopped=e.safeIssue==='SQL_LEXICAL_REVIEW_REQUIRED';}t(stopped);}
 const grant=aclRow(chunks('GRANT EXECUTE ON FUNCTION private_beta.fixed(uuid,integer) TO police_beta_runtime;')[0],{test:true});t(grant.objectKind==='FUNCTION');t(grant.functionName==='private_beta.fixed');t(same(grant.recipients,[RUNTIME]));t(grant.privilegeTokens.includes('execute'));
 const revoke=aclRow(chunks('REVOKE ALL ON FUNCTION private_beta.fixed(text) FROM PUBLIC;')[0],{});t(revoke.command==='REVOKE'&&revoke.recipients[0]==='public');
 t(aclRow(chunks("SELECT 'GRANT EXECUTE ON FUNCTION public.x() TO PUBLIC';")[0],{})===null);
 t(aclRow(chunks("CREATE FUNCTION public.x() RETURNS void LANGUAGE plpgsql AS $$ BEGIN PERFORM 'GRANT'; END; $$;")[0],{})===null);
 t(aclRow(chunks('GRANT SELECT(code),UPDATE(code) ON TABLE public.lookup TO police_beta_lookup_locker;')[0],{}).recipients[0]==='police_beta_lookup_locker');
 t(aclRow(chunks('GRANT role_a TO role_b;')[0],{}).objectKind==='ROLE_MEMBERSHIP');
 const known=new Set(['public.real','private_beta.fixed']);t(knownCalls(lex("SELECT public.real(),private_beta.fixed($1),real();"),known).length===3);
 t(knownCalls(lex("SELECT 'public.real()'; -- private_beta.fixed()\n SELECT 1;"),known).length===0);
 t(knownCalls(lex('INSERT INTO public.unrelated(id) VALUES(1);'),known).length===0);
 const table='CREATE TABLE public.demo (\n id bigint,\n label text\n);';const f=schemaFacts(table);t(same(f.columns.get('demo'),['id','label']));
 const rows=decisions();t(rows.length===13);t(rows.every(r=>r.newSql===null));t(rows.some(r=>r.area==='ACTUAL_RUNTIME_LOGIN'&&r.status.includes('NOT_TESTED')));
 console.log('AncillaryReviewParserAndBoundaryRegressionSelfTests='+count+' PASS');console.log('LiteralHintsAndTriggerEdges=NOT_AUTOMATIC_EXECUTE_OR_SEQUENCE_GRANTS');
}

const ANCILLARY_FOLDER='beta-ancillary-permission-review-2026-12-06T23-27-36-821Z-99e11478-595d-413f-8501-29c7d1c2bf6a';
const ANCILLARY_SHA='bcecccf5deb161e8cae6ff48f0bde1b01647c44c0829a0768d8ab9285c532c47';
const CONTROL_COLUMNS=Object.freeze(['singleton','deployment_id','deployment_scope','schema_version','synthetic_data_only','enabled','backup_tests_enabled','photos_enabled']);
const SCOPE_MODULE='Backend/src/services/deploymentScope.ts';
const BASE_REHEARSAL_EVIDENCE=Object.freeze({
 sourceArtifactSha256:'31562de86bc3bf26b482e51afb4810ad9b2338435ec969fbc4b42a1286907832',
 privateSchemaUsage:'GRANT USAGE ON SCHEMA private_beta TO police_beta_runtime',
 controlTableRead:'GRANT SELECT ON TABLE private_beta.deployment_context TO police_beta_runtime',
 runtimeReadPolicy:'CREATE POLICY control_runtime_read ON private_beta.deployment_context FOR SELECT TO police_beta_runtime USING(singleton IS TRUE)',
 meaning:'PREVIOUS_REHEARSAL_SOURCE_DATA_ROLLED_BACK_NOT_ACTIVE_TARGET_ACL',
 userLocalLegacyHelperRechecked:false
});
function loadAncillary(b,prior){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',ANCILLARY_FOLDER);plainDir(dir);
 const raw=readJson(path.join(dir,'ancillary-permission.review.json'),ANCILLARY_SHA),a=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('ANCILLARY_HASH_KIND_COMPLETION',a.kind==='BETA_ANCILLARY_PERMISSION_EVIDENCE_REVIEW_ONLY'&&a.schemaVersion===1&&a.helperRevision===1&&a.installReady===false&&a.readyToApply===false&&a.grantPlanApproved===false&&a.applicationPrivilegePlanComplete===false&&a.sessionReviewSha256===SESSION_SHA&&a.parentSqlReviewSha256===PARENT_SHA&&a.readDraftReviewSha256===READ_SHA&&a.writeDraftReviewSha256===WRITE_SHA&&a.newGrantStatementsDrafted===0&&a.databaseConnected===false&&a.sourceChanged===false&&s.kind==='BETA_ANCILLARY_PERMISSION_EVIDENCE_REVIEW_COMPLETE'&&s.file==='ancillary-permission.review.json'&&s.bytes===raw.bytes.length&&s.sha256===ANCILLARY_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.privateDefinitions===16&&s.privateDefiners===15&&s.publicFunctions===50&&s.publicTables===67&&s.triggerEdges===79&&s.identitySequences===8&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceChanged===false);
 checkpoint('ANCILLARY_CURRENT_INPUT_HASHES',same(a.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(a.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&a.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256);
 checkpoint('ANCILLARY_UNCHANGED_PROPOSALS',same(a.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(a.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(a.staticUnresolvedQuerySitesRetained,b.staticUnresolvedQuerySites)&&a.staticUnresolvedQueryWarningsRetained===26);
 checkpoint('ANCILLARY_COMPLETE_INVENTORY_NOT_APPROVAL',a.privateFunctionRows.length===16&&a.privateExecuteOrPublicRevokeSourceCoverageGaps.length===0&&a.privateFunctionRows.every(r=>r.runtimeExecuteProposalPresent===true&&r.publicRevokeProposalPresent===true)&&a.publicFunctionRows.length===50&&a.sequences.identities.length===8&&a.sourceReferenceEvidence.queryMethodCandidates===533&&a.sourceReferenceEvidence.queryArgumentsNotResolvedHere.length===66);
 console.log('PinnedPassedAncillaryReviewAndCompletion=PASS');return a;
}
function fixedSqlText(ts,node){
 if(!node)return null;
 if(ts.isStringLiteralLike(node))return node.text;
 if(ts.isParenthesizedExpression(node))return fixedSqlText(ts,node.expression);
 if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.PlusToken){const left=fixedSqlText(ts,node.left),right=fixedSqlText(ts,node.right);return left!==null&&right!==null?left+right:null;}
 return null;
}
function exactControlRead(sql){
 let parts;try{parts=chunks(sql.trim().replace(/;$/,'')+';');}catch(e){if(e.safeIssue==='SQL_LEXICAL_REVIEW_REQUIRED')return null;throw e;}
 if(parts.length!==1)return null;const p=parts[0],v=values(p);
 if(v[0]!=='select'||v.some(x=>['insert','update','delete','truncate','alter','drop','grant','revoke','copy'].includes(x)))return null;
 const suffix=['from','private_beta','.','deployment_context','where','singleton','is','true',';'];
 if(!same(v.slice(-suffix.length),suffix))return null;
 let targets=0;for(let i=0;i<v.length-3;i++)if(v[i]==='from'&&v[i+1]==='private_beta'&&v[i+2]==='.'&&v[i+3]==='deployment_context')targets++;
 if(targets!==1)return null;
 const cols=Array.from(new Set(p.tokens.filter(t=>['word','identifier'].includes(t.kind)&&CONTROL_COLUMNS.includes(t.value)).map(t=>t.value))).sort();
 return same(cols,CONTROL_COLUMNS.slice().sort())?cols:null;
}
function proveRuntimeControlReads(ts,b,modules){
 const module=modules.get(SCOPE_MODULE);checkpoint('SCOPE_OVERLAY_HASH',module&&module.origin==='VERIFIED_UNINSTALLED_DRAFT'&&module.sha256===b.sessionContract.draftSha256);
 const sf=ts.createSourceFile(SCOPE_MODULE,module.text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);checkpoint('SCOPE_TYPESCRIPT_PARSE',sf.parseDiagnostics.length===0);
 const declarations=sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text==='assertDeploymentScope');checkpoint('ONE_SCOPE_FUNCTION',declarations.length===1&&declarations[0].body);
 const calls=[];function visit(n){if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query')calls.push(n);ts.forEachChild(n,visit);}visit(declarations[0].body);
 checkpoint('THREE_SAME_CLIENT_SCOPE_QUERIES',calls.length===3&&calls.every(n=>n.arguments.length===1&&ts.isIdentifier(n.expression.expression)&&n.expression.expression.text==='c'));
 const texts=calls.map(n=>fixedSqlText(ts,n.arguments[0]));checkpoint('ONLY_FIXED_LITERAL_CONCATENATIONS',texts.every(x=>typeof x==='string'));
 checkpoint('LOCAL_QUERY_AND_BETA_SHOW_UNCHANGED',texts[0]==='SELECT current_database() AS database_name'&&texts[1]==='SHOW search_path');
 const cols=exactControlRead(texts[2]);checkpoint('EXACT_EIGHT_CONTROL_COLUMNS_AND_SINGLETON_PREDICATE',cols&&texts[2].includes('pg_catalog.current_schemas(false)::pg_catalog.text[]'));
 const gate=definitionSet(b.draftPrivateDeploymentGateSql).functions.get('private_beta.runtime_context_valid');checkpoint('EXPLICIT_INVOKER_GATE',gate&&gate.security==='EXPLICIT_INVOKER');
 const gateTokens=lex(gate.body),gateColumns=new Set();for(let i=0;i<gateTokens.length-2;i++)if(gateTokens[i].value==='d'&&gateTokens[i+1].value==='.'&&['word','identifier'].includes(gateTokens[i+2].kind))gateColumns.add(gateTokens[i+2].value);
 checkpoint('GATE_SEVEN_COLUMNS_COVERED',same(Array.from(gateColumns).sort(),CONTROL_COLUMNS.filter(c=>c!=='backup_tests_enabled').slice().sort())&&gateColumns.size===7);
 const otherReferences=Array.from(modules.values()).filter(m=>m.file!==SCOPE_MODULE&&/\bdeployment_context\b/.test(m.text)).map(m=>({file:m.file,sourceModuleSha256:m.sha256,status:'LEXICAL_MENTION_REQUIRES_REVIEW_NOT_AUTOMATIC_EXTRA_COLUMNS'}));
 const position=sf.getLineAndCharacterOfPosition(calls[2].getStart(sf));
 return {metadataQuerySite:{file:SCOPE_MODULE,line:position.line+1,column:position.character+1,sourceModuleSha256:module.sha256},sourceModule:SCOPE_MODULE,sourceModuleSha256:module.sha256,scopeFunctionSha256:hash(declarations[0].getText(sf)),metadataSqlSha256:hash(texts[2]),fixedSqlResolution:'STRING_LITERALS_PARENTHESES_AND_PLUS_ONLY_NO_VARIABLE_EVALUATION',sameClientQueryCount:3,controlReadColumns:CONTROL_COLUMNS.slice(),scopePredicate:'WHERE singleton IS TRUE',gateName:gate.name,gateBodySha256:hash(gate.body),gateSecurity:gate.security,gateReferencedColumns:Array.from(gateColumns).sort(),otherEffectiveSourceControlMentions:otherReferences,sqlOrApplicationExecuted:false,actorAuthorizationAndMinimumPrivilegesProven:false};
}
function prerequisiteRows(){return [
 {id:'DATABASE_CONNECT',recipient:RUNTIME,target:'DATABASE postgres',privilege:'CONNECT',columns:[],sql:'GRANT CONNECT ON DATABASE postgres TO police_beta_runtime;',reconciliation:'EXPLICIT_CONNECTION_PROPOSAL_NOT_PROOF_OF_MISSING_EFFECTIVE_CONNECT',readyToApply:false},
 {id:'PUBLIC_SCHEMA_USAGE',recipient:RUNTIME,target:'SCHEMA public',privilege:'USAGE',columns:[],sql:'GRANT USAGE ON SCHEMA public TO police_beta_runtime;',reconciliation:'EXPLICIT_USAGE_PROPOSAL_INHERITED_PUBLIC_USAGE_NOT_LIVE_AUDITED',readyToApply:false},
 {id:'PRIVATE_SCHEMA_USAGE',recipient:RUNTIME,target:'SCHEMA private_beta',privilege:'USAGE',columns:[],sql:'GRANT USAGE ON SCHEMA private_beta TO police_beta_runtime;',reconciliation:'SAME_PRIVILEGE_AS_PREVIOUS_BASE_REHEARSAL_NOT_CURRENT_INSTALLATION',readyToApply:false},
 {id:'CONTROL_COLUMN_SELECT',recipient:RUNTIME,target:'TABLE private_beta.deployment_context',privilege:'SELECT',columns:CONTROL_COLUMNS.slice(),sql:'GRANT SELECT('+CONTROL_COLUMNS.join(',')+') ON TABLE private_beta.deployment_context TO police_beta_runtime;',reconciliation:'COLUMN_SCOPED_ALTERNATIVE_TO_BASE_REHEARSAL_TABLE_SELECT_NOT_A_REVOKE_OR_EFFECTIVE_ACCESS_LIMIT',readyToApply:false}
];}
function validPrerequisiteRows(rows){return same(rows,prerequisiteRows());}
function prerequisiteRegressionTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const parse=text=>ts.createSourceFile('literal-fixture.ts','const value='+text+';',ts.ScriptTarget.Latest,true,ts.ScriptKind.TS).statements[0].declarationList.declarations[0].initializer;
 t(fixedSqlText(ts,parse("'a'+'b'"))==='ab');t(fixedSqlText(ts,parse("('a'+('b'+'c'))"))==='abc');t(fixedSqlText(ts,parse('`literal`'))==='literal');
 for(const source of ['variable','getSql()','`prefix${variable}`','1+2',"'a'+variable"])t(fixedSqlText(ts,parse(source))===null);
 const sql='SELECT '+CONTROL_COLUMNS.join(',')+' FROM private_beta.deployment_context WHERE singleton IS TRUE';t(exactControlRead(sql)!==null);
 for(const bad of [sql.replace('singleton IS TRUE','singleton IS FALSE'),sql.replace('private_beta.deployment_context','public.deployment_context'),sql.replace('SELECT '+CONTROL_COLUMNS.join(','),'SELECT *'),sql+'; GRANT SELECT ON public.officers TO PUBLIC;',"SELECT 'FROM private_beta.deployment_context WHERE singleton IS TRUE'",sql.replace('backup_tests_enabled,','')])t(exactControlRead(bad)===null);
 t(validPrerequisiteRows(prerequisiteRows()));t(!validPrerequisiteRows([]));t(!validPrerequisiteRows(prerequisiteRows().slice(1)));
 for(const replacement of ['GRANT CREATE ON DATABASE postgres TO police_beta_runtime;','GRANT TEMPORARY ON DATABASE postgres TO police_beta_runtime;','GRANT ALL ON DATABASE postgres TO police_beta_runtime;','GRANT police_beta_owner TO police_beta_runtime;','GRANT CONNECT ON DATABASE postgres TO PUBLIC;']){const rows=prerequisiteRows();rows[0].sql=replacement;t(!validPrerequisiteRows(rows));}
 const broad=prerequisiteRows();broad[3].sql='GRANT SELECT ON TABLE private_beta.deployment_context TO police_beta_runtime;';t(!validPrerequisiteRows(broad));
 const grantable=prerequisiteRows();grantable[3].sql=grantable[3].sql.replace(';',' WITH GRANT OPTION;');t(!validPrerequisiteRows(grantable));
 const ready=prerequisiteRows();ready[0].readyToApply=true;t(!validPrerequisiteRows(ready));
 const extra=prerequisiteRows();extra.push({sql:'GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO police_beta_runtime;'});t(!validPrerequisiteRows(extra));
 t(prerequisiteRows().every(r=>r.recipient===RUNTIME&&r.readyToApply===false));t(prerequisiteRows().length===4);t(CONTROL_COLUMNS.length===8);
 console.log('RuntimePrerequisiteLiteralAndGrantBoundarySelfTests='+count+' PASS');console.log('VariableSqlStarControlReadMembershipCreateTempAndGrantOptions=NOT_ACCEPTED_BY_NEW_DRAFT_CONTRACT');
}
function retainedPrivateExecuteRows(a){
 const map=new Map();for(const row of a.roleAclReviewStatements)if(row.command==='GRANT'&&row.objectKind==='FUNCTION'&&row.functionName&&row.functionName.startsWith('private_beta.')&&row.privilegeTokens.includes('execute')&&row.recipients.includes(RUNTIME))map.set(row.sqlSha256,row);
 const rows=Array.from(map.values()).sort((x,y)=>x.functionName.localeCompare(y.functionName));checkpoint('SIXTEEN_EXISTING_PRIVATE_EXECUTE_PROPOSALS',rows.length===16&&new Set(rows.map(r=>r.functionName)).size===16&&rows.every(r=>a.privateFunctionRows.some(f=>f.name===r.functionName)));
 return rows;
}

const PREREQUISITE_FOLDER='beta-runtime-prerequisite-draft-2026-12-06T23-37-04-838Z-9f80f477-1345-4f30-ab57-ab8662c33b4b';
const PREREQUISITE_SHA='5d35871092db90bd3c5a40873cc2ffcd6d7c521a7ed6acac590eff580c08a30e';
const REFERENCE_MODULE='Backend/src/services/betaReferenceLocks.ts';
const REFERENCE_FAILURE='Reference lookup requires reviewed deployment scope.';
const FIXED_BETA_SQL=Object.freeze({
 BACKUP_SEVERITY:'SELECT code FROM private_beta.lock_backup_severity($1::text)',
 VIOLATION:'SELECT code,fine_amount,currency FROM private_beta.lock_violation_settings($1::text)',
 UNIT_ID:'SELECT id FROM private_beta.lock_dispatch_unit($1::uuid)',
 UNIT_NAME:'SELECT unit_name FROM private_beta.lock_dispatch_unit($1::uuid)'
});
const FIXED_LOCAL_SHAPES=Object.freeze({
 BACKUP_SEVERITY:'SELECT code FROM backup_severity_lookup WHERE code = $1 AND active = TRUE FOR SHARE',
 VIOLATION:'SELECT code, default_fine_amount::text AS fine_amount, currency FROM violation_codes WHERE code = $1 AND active = TRUE FOR SHARE',
 UNIT_ID:'SELECT id FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE',
 UNIT_NAME:'SELECT unit_name FROM public.dispatch_units WHERE id=$1::uuid AND active=TRUE FOR SHARE'
});
function astNodes(ts,root,predicate){const out=[];function visit(n){if(predicate(n))out.push(n);ts.forEachChild(n,visit);}visit(root);return out;}
function queryNodes(ts,sf){return astNodes(ts,sf,n=>ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query');}
function parsedReviewModule(ts,module){const sf=ts.createSourceFile(module.file,module.text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);checkpoint('REVIEW_MODULE_TYPESCRIPT_PARSE',sf.parseDiagnostics.length===0);return sf;}
function siteKey(row){return row.file+'|'+row.line+'|'+row.column+'|'+row.sourceModuleSha256;}
function nodeSite(sf,node,module){const pos=sf.getLineAndCharacterOfPosition(node.getStart(sf));return {file:module.file,line:pos.line+1,column:pos.character+1,sourceModuleSha256:module.sha256};}
function loadPrerequisiteReview(b,prior,a){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',PREREQUISITE_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'runtime-prerequisite-draft.review.json'),PREREQUISITE_SHA),p=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PREREQUISITE_HASH_KIND_COMPLETION',p.kind==='BETA_RUNTIME_PREREQUISITE_DRAFT_ONLY'&&p.schemaVersion===1&&p.helperRevision===1&&p.installReady===false&&p.readyToApply===false&&p.grantPlanApproved===false&&p.applicationPrivilegePlanComplete===false&&p.ancillaryReviewSha256===ANCILLARY_SHA&&p.sessionReviewSha256===SESSION_SHA&&p.newGrantStatementsDrafted===4&&p.databaseConnected===false&&p.sourceModified===false&&s.kind==='BETA_RUNTIME_PREREQUISITE_DRAFT_COMPLETE'&&s.file==='runtime-prerequisite-draft.review.json'&&s.bytes===raw.bytes.length&&s.sha256===PREREQUISITE_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.newPrerequisiteGrantProposals===4&&s.scopeMetadataArgumentsSourceBound===1&&s.otherAncillaryArgumentsNotResolved===65&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('PREREQUISITE_FOUR_ROWS_AND_OLD_PROPOSALS',validPrerequisiteRows(p.runtimePrerequisiteGrantProposals)&&same(p.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(p.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(p.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(p.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&same(p.originalStaticWarningsRetained,b.staticUnresolvedQuerySites));
 const bound=p.scopeMetadataArgumentSourceBinding;checkpoint('PRIOR_66_TO_65_SCOPE_BINDING',bound&&Number.isInteger(bound.priorArgumentIndex)&&a.sourceReferenceEvidence.queryArgumentsNotResolvedHere.length===66&&same(p.otherAncillaryArgumentsNotResolvedByThisDraft,a.sourceReferenceEvidence.queryArgumentsNotResolvedHere.filter((r,i)=>i!==bound.priorArgumentIndex))&&p.otherAncillaryArgumentsNotResolvedByThisDraft.length===65);
 console.log('PinnedPassedRuntimePrerequisiteReviewAndCompletion=PASS');return p;
}
function canonicalReferenceModule(locals){
 const entries=Object.keys(FIXED_BETA_SQL).map(k=>'  '+k+': Object.freeze({ local: '+locals[k].literal+', beta: '+JSON.stringify(FIXED_BETA_SQL[k])+' })').join(',\n');
 return "import type { PoolClient } from 'pg';\nimport { assertDeploymentScope } from './deploymentScope';\n\n"+
  '// Fixed reference-only SQL. Caller owns the existing transaction and client.\n'+
  "type ReferenceLockKind = 'BACKUP_SEVERITY' | 'VIOLATION' | 'UNIT_ID' | 'UNIT_NAME';\n"+
  'const referenceSql = Object.freeze({\n'+entries+'\n});\n\n'+
  'export async function requireReferenceLookupScope(client: PoolClient) {\n'+
  '  try {\n    const scope = await assertDeploymentScope(client);\n'+
  "    if (scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA') throw new Error('INVALID_REFERENCE_SCOPE');\n"+
  '    return scope;\n  } catch {\n    const failure = new Error('+JSON.stringify(REFERENCE_FAILURE)+');\n'+
  '    Object.assign(failure, { status: 503 });\n    throw failure;\n  }\n}\n\n'+
  'export async function reviewedReferenceLockSql(client: PoolClient, kind: ReferenceLockKind): Promise<string> {\n'+
  "  if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(referenceSql, kind)) {\n"+
  '    throw new Error('+JSON.stringify(REFERENCE_FAILURE)+');\n  }\n'+
  '  const scope = await requireReferenceLookupScope(client);\n'+
  "  return scope.mode === 'LOCAL_TEST' ? referenceSql[kind].local : referenceSql[kind].beta;\n}\n";
}
function referenceModuleFacts(ts,module){
 const sf=parsedReviewModule(ts,module),decls=sf.statements.filter(n=>ts.isVariableStatement(n)).flatMap(n=>Array.from(n.declarationList.declarations)).filter(n=>ts.isIdentifier(n.name)&&n.name.text==='referenceSql');
 checkpoint('ONE_CONST_REFERENCE_TABLE',decls.length===1&&(decls[0].parent.flags&ts.NodeFlags.Const)!==0);
 const init=decls[0].initializer;checkpoint('FROZEN_REFERENCE_TABLE',init&&ts.isCallExpression(init)&&init.expression.getText(sf)==='Object.freeze'&&init.arguments.length===1&&ts.isObjectLiteralExpression(init.arguments[0]));
 const properties=init.arguments[0].properties;checkpoint('FOUR_FIXED_REFERENCE_KINDS',properties.length===4&&same(properties.map(p=>p.name&&p.name.getText(sf)),Object.keys(FIXED_BETA_SQL)));
 const locals={},variants=[];for(const prop of properties){
  const kind=prop.name.getText(sf);checkpoint('PLAIN_REFERENCE_PROPERTY',ts.isPropertyAssignment(prop)&&ts.isCallExpression(prop.initializer)&&prop.initializer.expression.getText(sf)==='Object.freeze'&&prop.initializer.arguments.length===1&&ts.isObjectLiteralExpression(prop.initializer.arguments[0]));
  const fields=prop.initializer.arguments[0].properties;checkpoint('ONLY_LOCAL_AND_BETA_LITERALS',fields.length===2&&same(fields.map(p=>p.name&&p.name.getText(sf)),['local','beta'])&&fields.every(p=>ts.isPropertyAssignment(p)&&ts.isStringLiteralLike(p.initializer)));
  const local=fields[0].initializer,beta=fields[1].initializer;checkpoint('FIXED_LOCAL_SQL_SHAPE_'+kind,local.text.replace(/\s+/g,' ').trim()===FIXED_LOCAL_SHAPES[kind]);checkpoint('EXACT_BETA_SQL_'+kind,beta.text===FIXED_BETA_SQL[kind]);
  locals[kind]={literal:local.getText(sf),sql:local.text};variants.push({kind,localSqlSha256:hash(local.text),localLiteralSourceSha256:hash(local.getText(sf)),betaSqlSha256:hash(beta.text),betaSql:beta.text,meaning:'CONDITIONAL_MODE_BRANCH_SOURCE_TEXT_NOT_EXECUTED'});
 }
 checkpoint('ENTIRE_SELECTOR_MODULE_CANONICAL',module.text===canonicalReferenceModule(locals));return {locals,variants,moduleSha256:module.sha256};
}
function proveReferenceSites(ts,b,modules,p,a){
 const parent=readJson(path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',PARENT_FOLDER,'parent-lock-sql-integration.review.json'),PARENT_SHA).data;
 checkpoint('PARENT_REFERENCE_EDIT_METADATA',Array.isArray(parent.referenceLookupSourceEdits)&&parent.referenceLookupSourceEdits.length===4&&parent.referenceLookupSourceEdits.reduce((n,r)=>n+r.sites.length,0)===5);
 const shared=modules.get(REFERENCE_MODULE);checkpoint('PINNED_SHARED_MODULE',shared&&parent.sourceModules.some(m=>m.file===REFERENCE_MODULE&&m.sha256===shared.sha256&&m.text===shared.text));const facts=referenceModuleFacts(ts,shared),rows=[];
 for(const change of parent.referenceLookupSourceEdits){
  const module=modules.get(change.file);checkpoint('SELECTOR_CALLER_SHA',module&&module.sha256===change.sha256);const sf=parsedReviewModule(ts,module),calls=queryNodes(ts,sf),specifier=module.file.startsWith('Backend/src/routes/')?'../services/betaReferenceLocks':'./betaReferenceLocks';
  const imports=sf.statements.filter(n=>ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text===specifier&&n.importClause&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings)).flatMap(n=>Array.from(n.importClause.namedBindings.elements));
  checkpoint('UNALIASED_SELECTOR_IMPORT',imports.filter(n=>n.name.text==='reviewedReferenceLockSql'&&!n.propertyName).length===1);
  for(const old of change.sites){
   checkpoint('BOUNDED_SELECTOR_CALL_INDEX',Number.isInteger(old.index)&&old.index>=0&&old.index<calls.length&&Object.prototype.hasOwnProperty.call(FIXED_BETA_SQL,old.kind));const call=calls[old.index];
   checkpoint('UNCHANGED_QUERY_CLIENT_AND_PARAMETER_EXPRESSION',call.arguments.length===2&&call.expression.expression.getText(sf)===old.client&&call.arguments[1].getText(sf)===old.values);
   const arg=call.arguments[0];checkpoint('AWAIT_FIXED_SELECTOR_CALL',ts.isAwaitExpression(arg)&&ts.isCallExpression(arg.expression)&&ts.isIdentifier(arg.expression.expression)&&arg.expression.expression.text==='reviewedReferenceLockSql'&&arg.expression.arguments.length===2&&arg.expression.arguments[0].getText(sf)===old.client&&ts.isStringLiteralLike(arg.expression.arguments[1])&&arg.expression.arguments[1].text===old.kind);
   const edits=change.edits.filter(e=>e.kind==='REFERENCE_SQL_EXPRESSION_ONLY_'+old.kind);checkpoint('ORIGINAL_LOCAL_LITERAL_BYTES_RETAINED',edits.length===1&&edits[0].before===facts.locals[old.kind].literal);
   const site=nodeSite(sf,call,module),matches=p.otherAncillaryArgumentsNotResolvedByThisDraft.filter(r=>siteKey(r)===siteKey(site));checkpoint('ONE_PRIOR_UNRESOLVED_SELECTOR_SITE',matches.length===1);
   const beta=FIXED_BETA_SQL[old.kind],known=new Set(a.privateFunctionRows.map(r=>r.name)),fn=knownCalls(lex(beta),known);checkpoint('ONE_FIXED_PRIVATE_REFERENCE_FUNCTION',fn.length===1&&fn[0].qualification==='QUALIFIED_STATIC_NAME_HINT');
   const exec=p.retainedPrivateExecuteReviewRows.filter(r=>r.functionName===fn[0].name);checkpoint('EXISTING_PRIVATE_EXECUTE_PROPOSAL_NOT_NEW_GRANT',exec.length===1);
   rows.push({site,selectorKind:old.kind,selectorModuleSha256:shared.sha256,querySqlArgumentSha256:hash(arg.getText(sf)),parameterExpressionSha256:hash(call.arguments[1].getText(sf)),sameClientExpression:old.client,localSqlSha256:hash(facts.locals[old.kind].sql),originalLocalLiteralSourceSha256:hash(edits[0].before),betaSqlSha256:hash(beta),betaFunction:fn[0].name,existingPrivateExecuteProposalSha256:exec[0].sqlSha256,status:'BOTH_MODE_SQL_TEXTS_SOURCE_BOUND_NOT_APPLICATION_EXECUTION_OR_GRANT_APPROVAL'});
  }
 }
 checkpoint('EXACT_FIVE_UNIQUE_SELECTOR_SITES',rows.length===5&&new Set(rows.map(r=>siteKey(r.site))).size===5);return {variants:facts.variants,selectorModuleSha256:shared.sha256,rows};
}
function argumentReviewSelfTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 const locals={};for(const kind of Object.keys(FIXED_LOCAL_SHAPES))locals[kind]={literal:JSON.stringify(FIXED_LOCAL_SHAPES[kind]),sql:FIXED_LOCAL_SHAPES[kind]};const good=canonicalReferenceModule(locals);
 function accepted(text){const previous=checkpointCheck;try{referenceModuleFacts(ts,{file:REFERENCE_MODULE,text,sha256:hash(text)});return true;}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;return false;}finally{checkpointCheck=previous;}}
 t(accepted(good));
 for(const bad of [good.replace("scope.mode === 'LOCAL_TEST' ? referenceSql[kind].local : referenceSql[kind].beta","scope.mode === 'LOCAL_TEST' ? referenceSql[kind].beta : referenceSql[kind].local"),good.replace('Object.prototype.hasOwnProperty.call(referenceSql, kind)','true'),good.replace("scope.mode !== 'LOCAL_TEST' && scope.mode !== 'PRIVATE_SYNTHETIC_BETA'",'false'),good.replace("from './deploymentScope'","from './otherScope'"),good.replace('await requireReferenceLookupScope(client)','await requireReferenceLookupScope(otherClient)'),good.replace('private_beta.lock_backup_severity($1::text)','private_beta.lock_backup_severity($2::text)'),good.replace('FOR SHARE','FOR UPDATE'),good+'\nconsole.log("extra");\n'])t(!accepted(bad));
 const set=new Set(Object.keys(FIXED_BETA_SQL));t(set.size===4);t(!set.has('OTHER'));t(Object.keys(FIXED_BETA_SQL).every(k=>FIXED_BETA_SQL[k].includes('$1::')));
 t(siteKey({file:'x',line:1,column:2,sourceModuleSha256:'a'})!==siteKey({file:'x',line:1,column:3,sourceModuleSha256:'a'}));t(siteKey({file:'x',line:1,column:2,sourceModuleSha256:'a'})!==siteKey({file:'x',line:1,column:2,sourceModuleSha256:'b'}));
 const fixture=ts.createSourceFile('literal-test.ts',"const q='SELECT '+ '1'; const unsafe='SELECT '+value;",ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);t(fixedSqlText(ts,fixture.statements[0].declarationList.declarations[0].initializer)==='SELECT 1');t(fixedSqlText(ts,fixture.statements[1].declarationList.declarations[0].initializer)===null);
 console.log('FixedSqlSelectorSourceBoundarySelfTests='+count+' PASS');console.log('SelectorFunctionsImportedEvaluatedOrExecuted=false');console.log('ModeSwapScopeWeakeningWrongParameterAndExtraModuleCode=REFUSED_BY_SOURCE_CONTRACT');
}
function reviewRemainingArguments(ts,b,modules,p,a,selectors){
 const prior=p.otherAncillaryArgumentsNotResolvedByThisDraft,lookup=new Map(),fixed=[],remaining=[],resolved=new Map(selectors.rows.map(r=>[siteKey(r.site),r]));
 for(const module of modules.values()){const sf=parsedReviewModule(ts,module);for(const call of queryNodes(ts,sf)){const site=nodeSite(sf,call,module),key=siteKey(site);checkpoint('UNIQUE_QUERY_SOURCE_SITE',!lookup.has(key));lookup.set(key,{module,sf,call,site});}}
 checkpoint('ALL_65_PRIOR_SITES_STILL_BOUND',prior.length===65&&prior.every(r=>lookup.has(siteKey(r))));
 const known=new Set(a.publicFunctionRows.map(r=>r.name).concat(a.privateFunctionRows.map(r=>r.name)));
 for(const row of prior){const key=siteKey(row),entry=lookup.get(key);if(resolved.has(key))continue;const text=fixedSqlText(ts,entry.call.arguments[0]);
  if(text===null){remaining.push(row);continue;}
  let tokens;try{tokens=lex(text);}catch(e){if(e.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw e;remaining.push(row);continue;}
  fixed.push({site:entry.site,querySqlArgumentSha256:hash(entry.call.arguments[0].getText(entry.sf)),sqlTextSha256:hash(text),knownFunctionNameHints:knownCalls(tokens,known),parameterArgumentSourceHashes:Array.from(entry.call.arguments).slice(1).map(n=>hash(n.getText(entry.sf))),status:'FIXED_LITERAL_CONCATENATION_SQL_TEXT_ONLY_NOT_FEATURE_PATH_OR_RUNTIME_PROOF'});
 }
 checkpoint('ALL_PRIOR_ARGUMENTS_ACCOUNTED_FOR',selectors.rows.length+fixed.length+remaining.length===prior.length);
 return {fixed,remaining,querySitesParsed:lookup.size};
}

const FIXED_REVIEW_FOLDER='beta-fixed-sql-argument-review-2026-12-06T23-46-52-691Z-858e2af1-5912-4493-80f3-92e5a40c4bf3';
const FIXED_REVIEW_SHA='9c0b21382996ee35d9576dcc87383f743d6e68699ba8ebcd411b7ab774a3ee56';
const PHOTO_POLICY_FILE='services/betaPhotoPolicy.ts';
const EXPECTED_PHOTO_POLICY_TEXT="// DRAFT ONLY. Explicit deferral, not a cloud photo-storage implementation.\nimport { Router } from 'express';\nimport type { Application, RequestHandler } from 'express';\nimport { deploymentMode } from './deploymentScope';\nfunction betaPhotosDeferred():boolean {\n const mode=deploymentMode();\n if(mode==='LOCAL_TEST')return false;\n if(mode==='PRIVATE_SYNTHETIC_BETA')return true;\n throw new Error('Reviewed photo deployment mode is unavailable.');\n}\nconst unavailablePhoto:RequestHandler=(_req,res)=>{\n res.setHeader('Cache-Control','private, no-store, max-age=0');\n res.setHeader('Pragma','no-cache');\n res.setHeader('Vary','Authorization');\n res.setHeader('X-Content-Type-Options','nosniff');\n res.status(503).json({code:'BETA_PHOTOS_UNAVAILABLE',message:'Photos are unavailable in this private beta.'});\n};\n// Loader must be a fixed local module factory, never request/config input.\nexport function reviewedPhotoRouter(loadLocal:()=>Router):Router {\n if(!betaPhotosDeferred())return loadLocal();\n const router=Router();router.use(unavailablePhoto);return router;\n}\n// Deliberately precedes CORS/JSON parsing, after existing ingress restrictions.\n// Generic refusal does not inspect a token, account, body, file or storage path.\nexport function installReviewedBetaPhotoDeferral(app:Application):void {\n if(!betaPhotosDeferred())return;\n app.use('/api/v1/accident-photos',unavailablePhoto);\n app.use('/api/v1/accident-photo-uploads',unavailablePhoto);\n app.use('/api/v1/citizen/reports/:reportId/photos',unavailablePhoto);\n}\n";
const PHOTO_FACTORIES=Object.freeze([
 {file:'app.ts',specifier:'./routes/accidentPhotoReadRoutes'},
 {file:'app.ts',specifier:'./routes/accidentPhotoUploadRoutes'},
 {file:'routes/citizenReportRoutes.ts',specifier:'./citizenReportPhotoRoutes'}
]);
function loadFixedArgumentReview(b,prior,p){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',FIXED_REVIEW_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'fixed-sql-argument.review.json'),FIXED_REVIEW_SHA),f=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PASSED_FIXED_ARGUMENT_REVIEW',f.kind==='BETA_FIXED_SQL_ARGUMENT_REVIEW_ONLY'&&f.schemaVersion===1&&f.helperRevision===1&&f.installReady===false&&f.readyToApply===false&&f.grantPlanApproved===false&&f.applicationPrivilegePlanComplete===false&&f.prerequisiteReviewSha256===PREREQUISITE_SHA&&f.ancillaryReviewSha256===ANCILLARY_SHA&&f.sessionReviewSha256===SESSION_SHA&&f.parentSqlReviewSha256===PARENT_SHA&&f.remainingQueryArgumentCount===58&&f.remainingQueryArguments.length===58&&f.fixedSelectorSourceProof.rows.length===5&&f.fixedLiteralConcatenationArgumentProofs.length===2&&f.querySitesParsed===533&&f.newGrantMembershipPolicyOrRevokeStatementsDrafted===0&&f.sourceModified===false&&f.databaseConnected===false&&s.kind==='BETA_FIXED_SQL_ARGUMENT_REVIEW_COMPLETE'&&s.file==='fixed-sql-argument.review.json'&&s.bytes===raw.bytes.length&&s.sha256===FIXED_REVIEW_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.remainingArguments===58&&s.fixedSelectorSites===5&&s.fixedLiteralConcatenationArguments===2&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('FIXED_REVIEW_INPUTS_AND_PROPOSALS',same(f.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(f.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&f.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(f.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(f.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(f.runtimePrerequisiteGrantProposalsUnchanged,p.runtimePrerequisiteGrantProposals)&&same(f.retainedPrivateExecuteReviewRows,p.retainedPrivateExecuteReviewRows)&&same(f.originalStaticWarningsRetained,b.staticUnresolvedQuerySites)&&f.staticUnresolvedQueryWarningsRetained===26);
 checkpoint('FIXED_PRIOR_SCOPE_BINDING_RETAINED',same(f.priorScopeMetadataBindingRetained,p.scopeMetadataArgumentSourceBinding));console.log('PinnedPassedFixedSqlArgumentReviewAndCompletion=PASS');return f;
}
function classifyImportReachability(file,beta,local){
 if(beta.has(file))return 'BETA_IMPORT_REACHABLE_PATH_REVIEW_REQUIRED';
 if(local.has(file))return 'LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH';
 return 'OUTSIDE_BOTH_REVIEWED_APP_ROOT_IMPORT_GRAPHS';
}
function conservativeSourceGraph(ts,modules){
 const policy=modules.get(PHOTO_POLICY_FILE);checkpoint('EXACT_FAIL_CLOSED_PHOTO_POLICY',policy&&policy.text===EXPECTED_PHOTO_POLICY_TEXT);
 const edges=new Map(),guarded=[],externals=new Set(),unresolved=[],asts=new Map(),keys=new Set(PHOTO_FACTORIES.map(r=>r.file+'|'+r.specifier));
 function resolve(file,spec){
  if(!spec.startsWith('.')){externals.add(/^[A-Za-z0-9_@/.:+-]+$/.test(spec)?spec:'EXTERNAL_NAME_WITHHELD');return null;}
  const raw=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)),options=[raw,raw+'.ts',raw+'.tsx',raw+'/index.ts',raw+'/index.tsx'];if(raw.endsWith('.js'))options.push(raw.slice(0,-3)+'.ts');
  const found=Array.from(new Set(options.filter(name=>modules.has(name))));if(found.length!==1){unresolved.push({file,kind:'UNRESOLVED_OR_AMBIGUOUS_RELATIVE_RUNTIME_MODULE'});return null;}return found[0];
 }
 function verifyFactoryBinding(file,sf){
  const expected=file==='app.ts'?'./services/betaPhotoPolicy':'../services/betaPhotoPolicy';let bindingCount=0;
  for(const n of sf.statements)if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text===expected&&n.importClause&&!n.importClause.isTypeOnly&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings))for(const e of n.importClause.namedBindings.elements)if(!e.isTypeOnly&&!e.propertyName&&e.name.text==='reviewedPhotoRouter')bindingCount++;
  checkpoint('UNALIASED_FIXED_PHOTO_POLICY_BINDING',bindingCount===1);
  checkpoint('NO_SHADOWED_FACTORY_OR_REQUIRE_BINDING',!astNodes(ts,sf,n=>(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isFunctionDeclaration(n)||ts.isClassDeclaration(n))&&n.name&&ts.isIdentifier(n.name)&&['reviewedPhotoRouter','require'].includes(n.name.text)).length);
 }
 for(const [file,module] of modules){
  const sf=parsedReviewModule(ts,module),next=[];asts.set(file,sf);const add=spec=>{const target=resolve(file,spec);if(target)next.push(target);};
  for(const n of sf.statements){
   if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)){const c=n.importClause;if(c&&c.isTypeOnly)continue;if(c&&!c.name&&c.namedBindings&&ts.isNamedImports(c.namedBindings)&&c.namedBindings.elements.length&&c.namedBindings.elements.every(e=>e.isTypeOnly))continue;add(n.moduleSpecifier.text);}
   if(ts.isExportDeclaration(n)&&!n.isTypeOnly&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier))add(n.moduleSpecifier.text);
   if(ts.isImportEqualsDeclaration(n)&&!n.isTypeOnly){if(ts.isExternalModuleReference(n.moduleReference)&&n.moduleReference.expression&&ts.isStringLiteral(n.moduleReference.expression))add(n.moduleReference.expression.text);else unresolved.push({file,kind:'UNSUPPORTED_IMPORT_EQUALS'});}
  }
  const calls=astNodes(ts,sf,n=>ts.isCallExpression(n)&&((ts.isIdentifier(n.expression)&&n.expression.text==='require')||n.expression.kind===ts.SyntaxKind.ImportKeyword));
  for(const n of calls){
   if(n.arguments.length!==1||!ts.isStringLiteral(n.arguments[0])){unresolved.push({file,kind:'NON_LITERAL_RUNTIME_MODULE'});continue;}
   const spec=n.arguments[0].text,property=n.parent,arrow=property&&property.parent,caller=arrow&&arrow.parent;
   const gated=keys.has(file+'|'+spec)&&ts.isIdentifier(n.expression)&&n.expression.text==='require'&&property&&ts.isPropertyAccessExpression(property)&&property.name.text==='default'&&arrow&&ts.isArrowFunction(arrow)&&arrow.parameters.length===0&&arrow.body===property&&caller&&ts.isCallExpression(caller)&&ts.isIdentifier(caller.expression)&&caller.expression.text==='reviewedPhotoRouter'&&caller.arguments.length===1&&caller.arguments[0]===arrow;
   if(gated){verifyFactoryBinding(file,sf);const target=resolve(file,spec);checkpoint('FIXED_FACTORY_TARGET_EXISTS',target);guarded.push({file,specifier:spec,target,factoryExpressionSha256:hash(caller.getText(sf))});}else add(spec);
  }
  edges.set(file,Array.from(new Set(next)).sort());
 }
 checkpoint('ALL_RELATIVE_MODULES_RESOLVED_AND_THREE_UNIQUE_FACTORIES',unresolved.length===0&&guarded.length===3&&new Set(guarded.map(r=>r.file+'|'+r.specifier)).size===3);
 function walk(includeGates){const reached=new Set(),parent=new Map(),pending=['app.ts','index.ts'];for(const root of pending)parent.set(root,null);while(pending.length){const file=pending.shift();if(reached.has(file))continue;checkpoint('GRAPH_ROOT_OR_EDGE_EXISTS',edges.has(file));reached.add(file);const next=edges.get(file).slice();if(includeGates)next.push(...guarded.filter(r=>r.file===file).map(r=>r.target));for(const target of next)if(!parent.has(target)){parent.set(target,file);pending.push(target);}}return {reached,parent};}
 const beta=walk(false),local=walk(true),photo=file=>/^(?:routes\/(?:accidentPhoto|citizenReportPhoto)|services\/(?:accidentEvidence|accidentPhoto|citizenReportPhoto))/i.test(file);
 checkpoint('NO_PHOTO_NAMED_MODULE_IN_BETA_IMPORT_GRAPH',Array.from(beta.reached).filter(photo).length===0);checkpoint('BETA_IS_SUBSET_OF_LOCAL_GRAPH',Array.from(beta.reached).every(file=>local.reached.has(file)));
 return {edges,guarded,externals:Array.from(externals).sort(),unresolved,asts,beta,local,policySha256:hash(policy.text),photo};
}
function sourcePathWitness(graph,file,local){const tree=local?graph.local:graph.beta;if(!tree.reached.has(file))return [];const out=[];let current=file;while(current!==null){checkpoint('BOUNDED_IMPORT_WITNESS',out.length<=graph.edges.size&&tree.parent.has(current));out.push('Backend/src/'+current);current=tree.parent.get(current);}return out.reverse();}
function enclosingSourceContext(ts,node,sf){let current=node.parent;while(current){if(ts.isFunctionDeclaration(current)||ts.isMethodDeclaration(current)||ts.isArrowFunction(current)||ts.isFunctionExpression(current)){let name=current.name&&ts.isIdentifier(current.name)?current.name.text:null;if(!name&&current.parent&&ts.isVariableDeclaration(current.parent)&&ts.isIdentifier(current.parent.name))name=current.parent.name.text;return {kind:ts.SyntaxKind[current.kind],name:name&&/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)?name:'ANONYMOUS_OR_NON_IDENTIFIER',sourceSha256:hash(current.getText(sf))};}current=current.parent;}return {kind:'TOP_LEVEL',name:'TOP_LEVEL',sourceSha256:null};}
function argumentShape(ts,call){const n=call.arguments[0];if(!n)return 'MISSING_ARGUMENT';if(ts.isIdentifier(n))return 'IDENTIFIER';if(ts.isConditionalExpression(n))return 'CONDITIONAL_EXPRESSION';if(ts.isTemplateExpression(n))return 'TEMPLATE_WITH_EXPRESSIONS';if(ts.isCallExpression(n))return 'CALL_EXPRESSION';if(ts.isAwaitExpression(n))return 'AWAIT_EXPRESSION';if(ts.isBinaryExpression(n))return 'BINARY_EXPRESSION';if(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n))return 'PROPERTY_OR_ELEMENT_ACCESS';if(ts.isObjectLiteralExpression(n))return 'OBJECT_QUERY_CONFIGURATION';return ts.SyntaxKind[n.kind];}
function reachabilitySelfTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 function fixtures(){const data=new Map([
 ['index.ts',"import './app';"],
 ['app.ts',"import {reviewedPhotoRouter} from './services/betaPhotoPolicy'; import './routes/citizenReportRoutes'; import './services/shared'; import type {Thing} from './types-not-loaded'; const a=reviewedPhotoRouter(()=>require('./routes/accidentPhotoReadRoutes').default); const b=reviewedPhotoRouter(()=>require('./routes/accidentPhotoUploadRoutes').default);"],
 ['services/betaPhotoPolicy.ts',EXPECTED_PHOTO_POLICY_TEXT],['services/deploymentScope.ts',"export function deploymentMode(){return 'LOCAL_TEST';}"],['services/shared.ts','export const shared=1;'],
 ['routes/citizenReportRoutes.ts',"import {reviewedPhotoRouter} from '../services/betaPhotoPolicy'; const a=reviewedPhotoRouter(()=>require('./citizenReportPhotoRoutes').default);"],
 ['routes/accidentPhotoReadRoutes.ts',"import '../services/shared'; export default {};"],['routes/accidentPhotoUploadRoutes.ts',"import '../services/localPhotoWork'; export default {};"],['routes/citizenReportPhotoRoutes.ts','export default {};'],['services/localPhotoWork.ts','export const work=1;'],['detached.ts','export const detached=1;']]);return new Map(Array.from(data,([file,text])=>[file,{file,text,sha256:hash(text)}]));}
 function accepted(modules){const previous=checkpointCheck;try{conservativeSourceGraph(ts,modules);return true;}catch(e){if(e.safeIssue!=='CHECKPOINT_MISMATCH')throw e;return false;}finally{checkpointCheck=previous;}}
 const fixture=fixtures(),g=conservativeSourceGraph(ts,fixture);t(g.guarded.length===3);t(!g.beta.reached.has('routes/accidentPhotoReadRoutes.ts'));t(g.local.reached.has('routes/accidentPhotoReadRoutes.ts'));t(g.beta.reached.has('services/shared.ts'));t(!g.local.reached.has('detached.ts'));t(!g.edges.get('app.ts').includes('types-not-loaded.ts'));t(g.local.reached.has('services/localPhotoWork.ts'));
 t(classifyImportReachability('services/shared.ts',g.beta.reached,g.local.reached)==='BETA_IMPORT_REACHABLE_PATH_REVIEW_REQUIRED');t(classifyImportReachability('services/localPhotoWork.ts',g.beta.reached,g.local.reached)==='LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH');t(classifyImportReachability('detached.ts',g.beta.reached,g.local.reached)==='OUTSIDE_BOTH_REVIEWED_APP_ROOT_IMPORT_GRAPHS');t(sourcePathWitness(g,'services/localPhotoWork.ts',true).includes('Backend/src/routes/accidentPhotoUploadRoutes.ts'));t(sourcePathWitness(g,'detached.ts',true).length===0);
 const changes=[['services/betaPhotoPolicy.ts',text=>text+'\nexport const extra=1;'],['services/betaPhotoPolicy.ts',text=>text.replace("mode==='LOCAL_TEST'","mode==='OTHER'")],['app.ts',text=>text+" import './routes/accidentPhotoReadRoutes';"],['app.ts',text=>text+" require(configuredModule);"],['app.ts',text=>text+" import './missing';"],['app.ts',text=>text.replace('reviewedPhotoRouter(()=>require(\'./routes/accidentPhotoReadRoutes\').default)','otherRouter(()=>require(\'./routes/accidentPhotoReadRoutes\').default)')],['app.ts',text=>text.replace("()=>require('./routes/accidentPhotoReadRoutes').default","()=>{return require('./routes/accidentPhotoReadRoutes').default;}")],['app.ts',text=>text+' function nested(require:any){}'],['app.ts',text=>text.replace("import {reviewedPhotoRouter} from './services/betaPhotoPolicy'","import {reviewedPhotoRouter} from './wrongPolicy'")]];
 for(const [file,change]of changes){const m=fixtures(),old=m.get(file),text=change(old.text);t(text!==old.text);m.set(file,{file,text,sha256:hash(text)});t(!accepted(m));}
 const fixtureSf=ts.createSourceFile('shape.ts','db.query(value); db.query(flag ? a : b); db.query(makeSql()); db.query(await makeSql()); db.query(`SQL ${value}`);',ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);t(same(queryNodes(ts,fixtureSf).map(n=>argumentShape(ts,n)),['IDENTIFIER','CONDITIONAL_EXPRESSION','CALL_EXPRESSION','AWAIT_EXPRESSION','TEMPLATE_WITH_EXPRESSIONS']));
 console.log('SqlArgumentReachabilityBoundarySelfTests='+count+' PASS');console.log('PhotoDeferralRequiresExactPolicyAndThreeBoundFixedFactories=true');console.log('SharedBetaDependenciesNeverExcludedByPhotoNaming=true');console.log('DynamicImportsAmbiguousEdgesChangedPolicyAndShadowedFactories=REFUSED');
}

const REACHABILITY_FOLDER='beta-sql-argument-reachability-2026-12-06T23-54-30-480Z-25e4eec4-c77d-4451-a625-ee7223621509';
const REACHABILITY_SHA='4488d73e0d14acf2d124606ce111bbe5e110ed83ceb0d6877c61fcefc39af3bd';
const BETA_ARGUMENT_CLASS='BETA_IMPORT_REACHABLE_PATH_REVIEW_REQUIRED';
function loadReachabilityReview(b,prior,p,f){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',REACHABILITY_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'sql-argument-reachability.review.json'),REACHABILITY_SHA),r=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PASSED_REACHABILITY_REVIEW',r.kind==='BETA_SQL_ARGUMENT_REACHABILITY_REVIEW_ONLY'&&r.schemaVersion===1&&r.helperRevision===1&&r.installReady===false&&r.readyToApply===false&&r.grantPlanApproved===false&&r.applicationPrivilegePlanComplete===false&&r.fixedArgumentReviewSha256===FIXED_REVIEW_SHA&&r.prerequisiteReviewSha256===PREREQUISITE_SHA&&r.ancillaryReviewSha256===ANCILLARY_SHA&&r.sessionReviewSha256===SESSION_SHA&&r.parentSqlReviewSha256===PARENT_SHA&&r.remainingQueryArgumentCount===58&&r.newlyResolvedSqlArguments===0&&r.querySitesParsed===533&&r.sourceModified===false&&r.databaseConnected===false&&r.newGrantMembershipPolicyOrRevokeStatementsDrafted===0&&s.kind==='BETA_SQL_ARGUMENT_REACHABILITY_REVIEW_COMPLETE'&&s.file==='sql-argument-reachability.review.json'&&s.bytes===raw.bytes.length&&s.sha256===REACHABILITY_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.fixedArgumentReviewSha256===FIXED_REVIEW_SHA&&s.remainingArguments===58&&s.newlyResolvedSqlArguments===0&&s.betaReachableModules===93&&s.localReachableModules===114&&s.policyGatedLocalFactories===3&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('REACHABILITY_INPUTS_AND_PROPOSALS',same(r.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(r.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&r.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(r.remainingQueryArgumentsUnchanged,f.remainingQueryArguments)&&same(r.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(r.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(r.runtimePrerequisiteGrantProposalsUnchanged,p.runtimePrerequisiteGrantProposals)&&same(r.retainedPrivateExecuteReviewRows,p.retainedPrivateExecuteReviewRows)&&same(r.originalStaticWarningsRetained,b.staticUnresolvedQuerySites)&&r.staticUnresolvedQueryWarningsRetained===26);
 checkpoint('REACHABILITY_ALL_58_CLASSIFICATIONS',r.remainingArgumentClassifications.length===58&&new Set(r.remainingArgumentClassifications.map(x=>siteKey(x.site))).size===58&&same(r.remainingArgumentClassifications.map(x=>x.site),f.remainingQueryArguments)&&r.remainingArgumentClassifications.filter(x=>x.classification===BETA_ARGUMENT_CLASS).length===48&&r.remainingArgumentClassifications.filter(x=>x.classification==='LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH').length===10&&r.sourceGraph.betaReachableModules.length===93&&r.sourceGraph.localReachableModules.length===114&&r.sourceGraph.policyGatedLocalFactories.length===3&&r.sourceGraph.betaPhotoNamedModules.length===0&&r.sourceGraph.unresolvedRuntimeModules.length===0&&r.sourceGraph.exactPhotoPolicySourceSha256===hash(EXPECTED_PHOTO_POLICY_TEXT));
 console.log('PinnedPassedSqlArgumentReachabilityReviewAndCompletion=PASS');return r;
}
function sqlTextRefusal(reason){const e=new Error('BOUNDED_SQL_TEXT_REFUSAL');e.sqlTextRefusal=reason;throw e;}
function createBoundedTextResolver(ts,modules){
 const contexts=new Map(),MAX_VARIANTS=16,MAX_TEXT=131072,MAX_DEPTH=48;
 function boundNames(name,out){if(!name)return;if(ts.isIdentifier(name))out.push(name.text);else if(ts.isObjectBindingPattern(name)||ts.isArrayBindingPattern(name))for(const e of name.elements)if(ts.isBindingElement(e))boundNames(e.name,out);}
 function context(file){if(contexts.has(file))return contexts.get(file);const module=modules.get(file);if(!module)sqlTextRefusal('RELATIVE_MODULE_NOT_IN_VERIFIED_EFFECTIVE_SOURCE');const sf=parsedReviewModule(ts,module),bindings=new Map(),top=new Map(),imports=new Map();
  const add=name=>bindings.set(name,(bindings.get(name)||0)+1);
  function visit(n){
   if(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isClassDeclaration(n)||ts.isClassExpression(n)||ts.isEnumDeclaration(n)||ts.isModuleDeclaration(n)){const names=[];boundNames(n.name,names);for(const name of names)add(name);}
   if(ts.isImportDeclaration(n)&&n.importClause){const c=n.importClause;if(c.name)add(c.name.text);if(c.namedBindings){if(ts.isNamespaceImport(c.namedBindings))add(c.namedBindings.name.text);else for(const e of c.namedBindings.elements)add(e.name.text);}}
   if(ts.isImportEqualsDeclaration(n))add(n.name.text);ts.forEachChild(n,visit);
  }visit(sf);
  for(const n of sf.statements){
   if(ts.isVariableStatement(n)&&(n.declarationList.flags&ts.NodeFlags.Const)!==0)for(const d of n.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.initializer)top.set(d.name.text,{declaration:d,initializer:d.initializer,exported:!!(n.modifiers&&Array.from(n.modifiers).some(m=>m.kind===ts.SyntaxKind.ExportKeyword))});
   if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.importClause&&!n.importClause.isTypeOnly&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings))for(const e of n.importClause.namedBindings.elements)if(!e.isTypeOnly)imports.set(e.name.text,{specifier:n.moduleSpecifier.text,exportedName:e.propertyName?e.propertyName.text:e.name.text,importNode:e});
  }
  const c={module,sf,bindings,top,imports};contexts.set(file,c);return c;
 }
 function result(text,conditions=[],constants=[]){if(typeof text!=='string'||text.length>MAX_TEXT)sqlTextRefusal('SQL_TEXT_SIZE_BOUND');return {text,conditions,constants};}
 function combine(left,right){if(left.length*right.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const out=[];for(const a of left)for(const b of right)out.push(result(a.text+b.text,a.conditions.concat(b.conditions),a.constants.concat(b.constants)));return out;}
 function targetFile(file,spec){if(!spec.startsWith('.'))sqlTextRefusal('EXTERNAL_CONSTANT_IMPORT_NOT_EVALUATED');const raw=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)),candidates=[raw,raw+'.ts',raw+'.tsx',raw+'/index.ts',raw+'/index.tsx'];if(raw.endsWith('.js'))candidates.push(raw.slice(0,-3)+'.ts');const matches=Array.from(new Set(candidates.filter(x=>modules.has(x))));if(matches.length!==1)sqlTextRefusal('UNRESOLVED_OR_AMBIGUOUS_CONSTANT_IMPORT');return matches[0];}
 function declarationConstant(c,name,requireExport,stack,depth){if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');const d=c.top.get(name);if(!d||requireExport&&!d.exported)sqlTextRefusal('NOT_A_TOP_LEVEL_CONST_STRING_DECLARATION');const key=c.module.file+'|'+d.declaration.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_CONSTANT_REFERENCE');const next=new Set(stack);next.add(key);const dependency={file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),exported:d.exported};return resolve(c,d.initializer,next,depth+1).map(v=>result(v.text,v.conditions,v.constants.concat([dependency])));}
 function identifier(c,node,stack,depth){const name=node.text;if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');if(c.top.has(name))return declarationConstant(c,name,false,stack,depth);
  const imported=c.imports.get(name);if(!imported)sqlTextRefusal('NOT_A_TOP_LEVEL_CONST_OR_NAMED_RELATIVE_CONST_IMPORT');const target=context(targetFile(c.module.file,imported.specifier));return declarationConstant(target,imported.exportedName,true,stack,depth);
 }
 function resolve(c,node,stack,depth){
  if(depth>MAX_DEPTH)sqlTextRefusal('SOURCE_EXPRESSION_DEPTH_BOUND');if(!node)sqlTextRefusal('MISSING_SQL_ARGUMENT');
  if(ts.isStringLiteralLike(node))return [result(node.text)];
  if(ts.isParenthesizedExpression(node)||ts.isAsExpression(node)||ts.isTypeAssertionExpression(node)||ts.isNonNullExpression(node))return resolve(c,node.expression,stack,depth+1);
  if(ts.isIdentifier(node))return identifier(c,node,stack,depth+1);
  if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.PlusToken)return combine(resolve(c,node.left,stack,depth+1),resolve(c,node.right,stack,depth+1));
  if(ts.isConditionalExpression(node)){
   const yes=resolve(c,node.whenTrue,stack,depth+1),no=resolve(c,node.whenFalse,stack,depth+1);if(yes.length+no.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const pos=c.sf.getLineAndCharacterOfPosition(node.condition.getStart(c.sf));const proof={file:c.module.file,sourceModuleSha256:c.module.sha256,conditionExpressionSha256:hash(node.condition.getText(c.sf)),line:pos.line+1,column:pos.character+1,conditionEvaluated:false};
   return yes.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_TRUE'})]),v.constants)).concat(no.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_FALSE'})]),v.constants)));
  }
  if(ts.isTemplateExpression(node)){let variants=[result(node.head.text)];for(const span of node.templateSpans)variants=combine(combine(variants,resolve(c,span.expression,stack,depth+1)),[result(span.literal.text)]);return variants;}
  sqlTextRefusal('UNSUPPORTED_'+(ts.SyntaxKind[node.kind]||'EXPRESSION'));
 }
 return {context,inspect(file,node){try{return {alternatives:resolve(context(file),node,new Set(),0),refusal:null};}catch(e){if(!e.sqlTextRefusal)throw e;return {alternatives:null,refusal:e.sqlTextRefusal};}}};
}
function betaSqlTextSelfTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 function run(expression,extra='',others=[]){const text="const projection='id,name';\n"+extra+'\nfunction reviewed(){return c.query('+expression+', [actorId]);}\n',file='Backend/src/services/fixture.ts',all=new Map([[file,{file,text,sha256:hash(text)}]].concat(others.map(([file,text])=>[file,{file,text,sha256:hash(text)}]))),r=createBoundedTextResolver(ts,all),c=r.context(file),calls=queryNodes(ts,c.sf);return r.inspect(file,calls[0].arguments[0]);}
 const values=r=>r.alternatives&&r.alternatives.map(v=>v.text);
 t(same(values(run("'SELECT '+projection+' FROM public.officers'")),['SELECT id,name FROM public.officers']));
 t(same(values(run("('SELECT '+projection) as string")),['SELECT id,name']));
 t(same(values(run("scope.mode==='LOCAL_TEST' ? 'SELECT local' : 'SELECT beta'")),['SELECT local','SELECT beta']));
 const conditions=run("'SELECT '+(flag?'one':'two')");t(conditions.alternatives.length===2&&conditions.alternatives.every(v=>v.conditions.length===1&&v.conditions[0].conditionEvaluated===false));
 t(same(values(run('`SELECT ${projection}`')),['SELECT id,name']));
 t(same(values(run("'SELECT '+alias", "import {columns as alias} from './columns';",[['Backend/src/services/columns.ts',"export const columns='id';"]])),['SELECT id']));
 t(run("'SELECT '+alias", "import {columns as alias} from './columns';",[['Backend/src/services/columns.ts',"const columns='id';"]]).alternatives===null);
 for(const [expression,extra]of [["'SELECT '+mutable","let mutable='id';"],["'SELECT '+projection","function unrelated(projection:string){}"],["'SELECT '+projection","function unrelated({projection}:{projection:string}){}"],["'SELECT '+input",''],["buildSql()",''],['await buildSql()',''],["'SELECT '+3",''],['`SELECT ${input}`',''],["'SELECT '+row.sql",''],['parts[section]',''],["Object.freeze('SELECT 1')",'']])t(run(expression,extra).alternatives===null);
 t(run("'SELECT '+first","const first=second;const second=first;").refusal==='CYCLIC_CONSTANT_REFERENCE');
 const many=new Array(6).fill("(flag?'a':'b')").join('+');t(run(many).refusal==='SOURCE_ALTERNATIVE_COUNT_BOUND');
 const imported=run("'SELECT '+alias", "import {columns as alias} from './columns';",[['Backend/src/services/columns.ts',"export let columns='id';"]]);t(imported.alternatives===null);
 t(run("flag?'SELECT 1':buildSql()").alternatives===null);
 const effect=run("sideEffect()?'SELECT one':'SELECT two'");t(effect.alternatives.length===2&&effect.alternatives.every(v=>v.conditions.every(c=>c.conditionEvaluated===false)));
 const bound=run("'SELECT '+projection");t(bound.alternatives[0].constants.length===1&&bound.alternatives[0].constants[0].name==='projection');
 console.log('BetaSqlTextExpressionBoundarySelfTests='+count+' PASS');console.log('FunctionCallsUnknownValuesMutableOrShadowedBindingsAndNumericCoercion=UNRESOLVED_NOT_EVALUATED');console.log('ConditionalSqlAlternatives=BOTH_ARMS_CONSERVATIVE_OVERAPPROXIMATION_NOT_MODE_EXECUTION');
}

function createTargetContractResolver(ts,modules){
 const contexts=new Map(),MAX_VARIANTS=16,MAX_TEXT=131072,MAX_DEPTH=48;
 function boundNames(name,out){if(!name)return;if(ts.isIdentifier(name))out.push(name.text);else if(ts.isObjectBindingPattern(name)||ts.isArrayBindingPattern(name))for(const e of name.elements)if(ts.isBindingElement(e))boundNames(e.name,out);}
 function context(file){if(contexts.has(file))return contexts.get(file);const module=modules.get(file);if(!module)sqlTextRefusal('RELATIVE_MODULE_NOT_IN_VERIFIED_EFFECTIVE_SOURCE');const sf=parsedReviewModule(ts,module),bindings=new Map(),top=new Map(),imports=new Map(),localConsts=new Map(),pureFunctions=new Map();
  const add=name=>bindings.set(name,(bindings.get(name)||0)+1);
  function visit(n){
   if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&n.parent&&ts.isVariableDeclarationList(n.parent)&&(n.parent.flags&ts.NodeFlags.Const)!==0&&n.parent.parent&&ts.isVariableStatement(n.parent.parent)){const scope=n.parent.parent.parent;if(ts.isBlock(scope)||ts.isSourceFile(scope))localConsts.set(n.name.text,{declaration:n,initializer:n.initializer,scope});}
   if(ts.isFunctionDeclaration(n)&&n.name)pureFunctions.set(n.name.text,n);
   if(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isClassDeclaration(n)||ts.isClassExpression(n)||ts.isEnumDeclaration(n)||ts.isModuleDeclaration(n)){const names=[];boundNames(n.name,names);for(const name of names)add(name);}
   if(ts.isImportDeclaration(n)&&n.importClause){const c=n.importClause;if(c.name)add(c.name.text);if(c.namedBindings){if(ts.isNamespaceImport(c.namedBindings))add(c.namedBindings.name.text);else for(const e of c.namedBindings.elements)add(e.name.text);}}
   if(ts.isImportEqualsDeclaration(n))add(n.name.text);ts.forEachChild(n,visit);
  }visit(sf);
  for(const n of sf.statements){
   if(ts.isVariableStatement(n)&&(n.declarationList.flags&ts.NodeFlags.Const)!==0)for(const d of n.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.initializer)top.set(d.name.text,{declaration:d,initializer:d.initializer,exported:!!(n.modifiers&&Array.from(n.modifiers).some(m=>m.kind===ts.SyntaxKind.ExportKeyword))});
   if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.importClause&&!n.importClause.isTypeOnly&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings))for(const e of n.importClause.namedBindings.elements)if(!e.isTypeOnly)imports.set(e.name.text,{specifier:n.moduleSpecifier.text,exportedName:e.propertyName?e.propertyName.text:e.name.text,importNode:e});
  }
  const c={module,sf,bindings,top,imports,localConsts,pureFunctions};contexts.set(file,c);return c;
 }
 function result(text,conditions=[],constants=[]){if(typeof text!=='string'||text.length>MAX_TEXT)sqlTextRefusal('SQL_TEXT_SIZE_BOUND');return {text,conditions,constants};}
 function combine(left,right){if(left.length*right.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const out=[];for(const a of left)for(const b of right)out.push(result(a.text+b.text,a.conditions.concat(b.conditions),a.constants.concat(b.constants)));return out;}
 function targetFile(file,spec){if(!spec.startsWith('.'))sqlTextRefusal('EXTERNAL_CONSTANT_IMPORT_NOT_EVALUATED');const raw=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)),candidates=[raw,raw+'.ts',raw+'.tsx',raw+'/index.ts',raw+'/index.tsx'];if(raw.endsWith('.js'))candidates.push(raw.slice(0,-3)+'.ts');const matches=Array.from(new Set(candidates.filter(x=>modules.has(x))));if(matches.length!==1)sqlTextRefusal('UNRESOLVED_OR_AMBIGUOUS_CONSTANT_IMPORT');return matches[0];}
 function declarationConstant(c,name,requireExport,stack,depth,env){if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');const d=c.top.get(name);if(!d||requireExport&&!d.exported)sqlTextRefusal('NOT_A_TOP_LEVEL_CONST_STRING_DECLARATION');const key=c.module.file+'|'+d.declaration.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_CONSTANT_REFERENCE');const next=new Set(stack);next.add(key);const dependency={file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),exported:d.exported};return resolve(c,d.initializer,next,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([dependency])));}
 function identifier(c,node,stack,depth,env){const name=node.text;if(env&&env.bindings.has(name)&&within(node,env.owner))return env.bindings.get(name);if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');if(c.top.has(name))return declarationConstant(c,name,false,stack,depth,env);
  const imported=c.imports.get(name);if(!imported)return localConstant(c,node,stack,depth,env);const target=context(targetFile(c.module.file,imported.specifier));return declarationConstant(target,imported.exportedName,true,stack,depth,env);
 }
 function resolve(c,node,stack,depth,env){
  if(depth>MAX_DEPTH)sqlTextRefusal('SOURCE_EXPRESSION_DEPTH_BOUND');if(!node)sqlTextRefusal('MISSING_SQL_ARGUMENT');
  if(ts.isStringLiteralLike(node))return [result(node.text)];
  if(ts.isParenthesizedExpression(node)||ts.isAsExpression(node)||ts.isTypeAssertionExpression(node)||ts.isNonNullExpression(node))return resolve(c,node.expression,stack,depth+1,env);
  if(ts.isIdentifier(node))return identifier(c,node,stack,depth+1,env);
  if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.PlusToken)return combine(resolve(c,node.left,stack,depth+1,env),resolve(c,node.right,stack,depth+1,env));
  if(ts.isConditionalExpression(node)){
   const yes=resolve(c,node.whenTrue,stack,depth+1,env),no=resolve(c,node.whenFalse,stack,depth+1,env);if(yes.length+no.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const pos=c.sf.getLineAndCharacterOfPosition(node.condition.getStart(c.sf));const proof={file:c.module.file,sourceModuleSha256:c.module.sha256,conditionExpressionSha256:hash(node.condition.getText(c.sf)),line:pos.line+1,column:pos.character+1,conditionEvaluated:false};
   return yes.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_TRUE'})]),v.constants)).concat(no.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_FALSE'})]),v.constants)));
  }
  if(ts.isTemplateExpression(node)){let variants=[result(node.head.text)];for(const span of node.templateSpans)variants=combine(combine(variants,resolve(c,span.expression,stack,depth+1,env)),[result(span.literal.text)]);return variants;}
  if(ts.isElementAccessExpression(node)||ts.isPropertyAccessExpression(node))return queryMap(c,node,stack,depth+1,env);
  if(ts.isAwaitExpression(node))return fixedReviewedSelector(c,node.expression,stack,depth+1,env);
  if(ts.isCallExpression(node))return pureStringHelper(c,node,stack,depth+1,env);
  sqlTextRefusal('UNSUPPORTED_'+(ts.SyntaxKind[node.kind]||'EXPRESSION'));
 }
 function within(node,scope){for(let n=node;n;n=n.parent)if(n===scope)return true;return false;}
 function uniqueLocal(c,name,node){if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');const d=c.localConsts.get(name);if(!d||!within(node,d.scope))sqlTextRefusal('NO_UNIQUE_LEXICALLY_VISIBLE_CONST');return d;}
 function localConstant(c,node,stack,depth,env){const d=uniqueLocal(c,node.text,node),key=c.module.file+'|'+d.declaration.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_CONSTANT_REFERENCE');const next=new Set(stack);next.add(key);return resolve(c,d.initializer,next,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name:node.text,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),proofKind:'UNIQUE_LEXICALLY_VISIBLE_CONST_SOURCE_ONLY'}])));}
 function unwrap(n){while(n&&(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isTypeAssertionExpression(n)||ts.isNonNullExpression(n)))n=n.expression;return n;}
 function queryMap(c,node,stack,depth,env){
  if(!ts.isIdentifier(node.expression))sqlTextRefusal('MAP_BASE_NOT_UNIQUE_CONST_IDENTIFIER');const name=node.expression.text,d=uniqueLocal(c,name,node);if(c.top.has(name)&&c.top.get(name).exported)sqlTextRefusal('EXPORTED_MUTABLE_OBJECT_MAP_NOT_BOUNDED');let object=unwrap(d.initializer);
  if(ts.isCallExpression(object)&&object.expression.getText(c.sf)==='Object.freeze'&&object.arguments.length===1){if(c.bindings.has('Object'))sqlTextRefusal('SHADOWED_OBJECT_FREEZE');object=unwrap(object.arguments[0]);}
  if(!ts.isObjectLiteralExpression(object)||object.properties.length===0||object.properties.length>16)sqlTextRefusal('NOT_A_BOUNDED_PLAIN_CONST_OBJECT_MAP');
  const references=astNodes(ts,c.sf,n=>ts.isIdentifier(n)&&n.text===name);for(const ref of references){if(ref===d.declaration.name)continue;const access=ref.parent;if(!(ts.isElementAccessExpression(access)||ts.isPropertyAccessExpression(access))||access.expression!==ref)sqlTextRefusal('QUERY_MAP_ESCAPES_OR_HAS_NON_READ_REFERENCE');const parent=access.parent;if(ts.isDeleteExpression(parent)||ts.isPostfixUnaryExpression(parent)||ts.isPrefixUnaryExpression(parent)||ts.isBinaryExpression(parent)&&parent.left===access&&parent.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&parent.operatorToken.kind<=ts.SyntaxKind.LastAssignment)sqlTextRefusal('QUERY_MAP_MUTATION_SOURCE_PRESENT');}
  const entries=[],names=new Set();for(const prop of object.properties){if(!ts.isPropertyAssignment(prop)||!(ts.isIdentifier(prop.name)||ts.isStringLiteral(prop.name)))sqlTextRefusal('COMPUTED_SPREAD_METHOD_OR_ACCESSOR_MAP_MEMBER');const key=prop.name.text;if(names.has(key)||['__proto__','constructor','prototype'].includes(key))sqlTextRefusal('UNSAFE_OR_DUPLICATE_MAP_MEMBER');names.add(key);entries.push({key,initializer:prop.initializer});}
  let selected=entries;if(ts.isPropertyAccessExpression(node))selected=entries.filter(e=>e.key===node.name.text);else if(node.argumentExpression&&ts.isStringLiteralLike(node.argumentExpression))selected=entries.filter(e=>e.key===node.argumentExpression.text);if(!selected.length)sqlTextRefusal('MAP_LITERAL_KEY_NOT_DECLARED');
  const mapKey=c.module.file+'|MAP|'+d.declaration.pos;if(stack.has(mapKey))sqlTextRefusal('CYCLIC_QUERY_MAP');const next=new Set(stack);next.add(mapKey);const out=[];for(const entry of selected){const variants=resolve(c,entry.initializer,next,depth+1,env);for(const v of variants)out.push(result(v.text,v.conditions.concat([{file:c.module.file,sourceModuleSha256:c.module.sha256,keyExpressionSha256:hash(node.getText(c.sf)),declaredMember:entry.key,keyValidatedAtRuntime:false,proofKind:'DECLARED_MAP_MEMBER_SOURCE_ALTERNATIVE_NOT_KEY_VALIDATION'}]),v.constants.concat([{file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),proofKind:'PRIVATE_UNALIASED_UNWRITTEN_CONST_MAP_SOURCE'}])));if(out.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');}return out;
 }
 function fixedReviewedSelector(c,node,stack,depth,env){
  if(!ts.isCallExpression(node)||!ts.isIdentifier(node.expression))sqlTextRefusal('NOT_A_FIXED_REVIEWED_SELECTOR_CALL');const table={
   'Backend/src/routes/incidentRoutes.ts':{name:'reviewedIncidentPartyRoleSql',scope:'requireReviewedIncidentScope',parameter:'client',local:'SELECT code FROM incident_party_roles WHERE code = $1 AND active = TRUE FOR SHARE',beta:'SELECT code FROM private_beta.lock_incident_party_role($1::text)'},
   'Backend/src/routes/extraShiftRoutes.ts':{name:'reviewedExtraShiftRegionSql',scope:'requireReviewedExtraShiftScope',parameter:'c',local:'SELECT r.region_version,r.timezone_name,r.active,c.active AS country_active FROM public.roster_operating_regions r JOIN public.roster_countries c ON c.country_code = r.country_code WHERE r.id = $1 FOR SHARE OF r,c',beta:"SELECT region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)"}
  },spec=table[c.module.file];if(!spec||node.expression.text!==spec.name||node.arguments.length!==1||!ts.isIdentifier(node.arguments[0])||node.arguments[0].text!==spec.parameter)sqlTextRefusal('SELECTOR_CALL_NOT_EXACT_REVIEWED_SITE_SHAPE');
  const functions=c.sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===spec.name);if(functions.length!==1||c.bindings.get(spec.name)!==1)sqlTextRefusal('SELECTOR_DECLARATION_NOT_UNIQUE');const fn=functions[0];if(!fn.body||fn.parameters.length!==1||fn.parameters[0].name.getText(c.sf)!==spec.parameter||fn.body.statements.length!==2)sqlTextRefusal('SELECTOR_BODY_NOT_FIXED_TWO_STATEMENTS');
  const first=fn.body.statements[0],last=fn.body.statements[1];if(!ts.isVariableStatement(first)||(first.declarationList.flags&ts.NodeFlags.Const)===0||first.declarationList.declarations.length!==1||!ts.isReturnStatement(last)||!last.expression||!ts.isConditionalExpression(last.expression))sqlTextRefusal('SELECTOR_NOT_CONST_SCOPE_THEN_MODE_RETURN');const binding=first.declarationList.declarations[0];if(!ts.isIdentifier(binding.name)||binding.name.text!=='scope'||!binding.initializer||!ts.isAwaitExpression(binding.initializer))sqlTextRefusal('SELECTOR_SCOPE_NOT_AWAITED');const call=binding.initializer.expression;if(!ts.isCallExpression(call)||!ts.isIdentifier(call.expression)||call.expression.text!==spec.scope||call.arguments.length!==1||call.arguments[0].getText(c.sf)!==spec.parameter)sqlTextRefusal('SELECTOR_SCOPE_CLIENT_BINDING_MISMATCH');
  const selection=last.expression,condition=selection.condition.getText(c.sf).replace(/\s+/g,'');if(condition!=="scope.mode==='LOCAL_TEST'")sqlTextRefusal('SELECTOR_MODE_CONDITION_CHANGED');if(!ts.isStringLiteralLike(selection.whenTrue)||!ts.isStringLiteralLike(selection.whenFalse)||selection.whenFalse.text!==spec.beta)sqlTextRefusal('SELECTOR_BRANCH_SQL_CHANGED');if(spec.local&&selection.whenTrue.text.replace(/\s+/g,' ').trim()!==spec.local)sqlTextRefusal('SELECTOR_ORIGINAL_LOCAL_SQL_SHAPE_CHANGED');
  const scopes=c.sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===spec.scope);if(scopes.length!==1)sqlTextRefusal('SELECTOR_SCOPE_HELPER_NOT_UNIQUE');return resolve(c,selection,stack,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name:spec.name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(fn.getText(c.sf)),scopeHelperSha256:hash(scopes[0].getText(c.sf)),proofKind:'EXACT_TWO_STATEMENT_REVIEWED_SELECTOR_SOURCE_NOT_SCOPE_EXECUTION'}])));
 }
 function pureStringHelper(c,node,stack,depth,env){
  const allowed=new Set(['Backend/src/services/backupDispatchService.ts','Backend/src/routes/accidentSceneRoutes.ts']);if(!allowed.has(c.module.file)||!ts.isIdentifier(node.expression)||c.bindings.get(node.expression.text)!==1)sqlTextRefusal('CALL_NOT_ALLOWLISTED_UNIQUE_LOCAL_STRING_HELPER');const name=node.expression.text;let fn=c.pureFunctions.get(name);if(fn&&!within(node,fn.parent))sqlTextRefusal('HELPER_DECLARATION_OUTSIDE_LEXICAL_SCOPE');if(!fn){const d=c.localConsts.get(name);if(d&&within(node,d.scope))fn=unwrap(d.initializer);}if(!fn||!fn.body||!(ts.isFunctionDeclaration(fn)||ts.isFunctionExpression(fn)||ts.isArrowFunction(fn))||fn.asteriskToken||fn.modifiers&&Array.from(fn.modifiers).some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))sqlTextRefusal('HELPER_NOT_SYNCHRONOUS_SOURCE_EXPRESSION');
  if(fn.parameters.length!==node.arguments.length||fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken))sqlTextRefusal('HELPER_PARAMETER_CONTRACT_UNSUPPORTED');let expression=fn.body;if(ts.isBlock(expression)){if(expression.statements.length!==1||!ts.isReturnStatement(expression.statements[0])||!expression.statements[0].expression)sqlTextRefusal('HELPER_BODY_NOT_SINGLE_RETURN');expression=expression.statements[0].expression;}
  const key=c.module.file+'|HELPER|'+fn.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_STRING_HELPER');const args=node.arguments.map(arg=>resolve(c,arg,stack,depth+1,env)),bindings=new Map();for(let i=0;i<fn.parameters.length;i++)bindings.set(fn.parameters[i].name.text,args[i]);const next=new Set(stack);next.add(key);return resolve(c,expression,next,depth+1,{owner:fn,bindings}).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(fn.getText(c.sf)),proofKind:'ALLOWLISTED_SINGLE_RETURN_STRING_SOURCE_SUBSTITUTION_NOT_FUNCTION_EXECUTION'}])));
 }

 return {context,inspect(file,node){try{return {alternatives:resolve(context(file),node,new Set(),0),refusal:null};}catch(e){if(!e.sqlTextRefusal)throw e;return {alternatives:null,refusal:e.sqlTextRefusal};}}};
}

const BOUNDED_TEXT_FOLDER='beta-bounded-sql-text-review-2026-12-07T00-00-23-677Z-88151c68-b9b3-4667-b0c4-1d6edced4bd2';
const BOUNDED_TEXT_SHA='9c52c8f784cff988c46c4cb0ed327408d27633875f1378f5884c1536227c1268';
function loadBoundedTextReview(b,prior,p,r){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',BOUNDED_TEXT_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'bounded-sql-text.review.json'),BOUNDED_TEXT_SHA),v=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PASSED_BOUNDED_SQL_TEXT_REVIEW',v.kind==='BETA_BOUNDED_SQL_TEXT_REVIEW_ONLY'&&v.schemaVersion===1&&v.helperRevision===1&&v.installReady===false&&v.readyToApply===false&&v.grantPlanApproved===false&&v.applicationPrivilegePlanComplete===false&&v.reachabilityReviewSha256===REACHABILITY_SHA&&v.betaSqlTextBindings.length===38&&v.betaArgumentsStillUnresolved.length===10&&v.deferredLocalPhotoArgumentsRetained.length===10&&v.remainingAllGraphArgumentCount===20&&v.querySitesParsed===533&&v.databaseConnected===false&&v.sourceModified===false&&v.newGrantMembershipPolicyOrRevokeStatementsDrafted===0&&s.kind==='BETA_BOUNDED_SQL_TEXT_REVIEW_COMPLETE'&&s.file==='bounded-sql-text.review.json'&&s.bytes===raw.bytes.length&&s.sha256===BOUNDED_TEXT_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.betaArgumentsSourceTextBound===38&&s.betaArgumentsStillUnresolved===10&&s.deferredLocalPhotoArguments===10&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('BOUNDED_REVIEW_UNCHANGED_INPUTS',same(v.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(v.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&v.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(v.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(v.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(v.runtimePrerequisiteGrantProposalsUnchanged,p.runtimePrerequisiteGrantProposals)&&same(v.retainedPrivateExecuteReviewRows,p.retainedPrivateExecuteReviewRows)&&same(v.originalStaticWarningsRetained,b.staticUnresolvedQuerySites)&&v.staticUnresolvedQueryWarningsRetained===26&&same(v.sourceGraphEvidenceRetained,r.sourceGraph));console.log('PinnedPassedBoundedSqlTextReviewAndCompletion=PASS');return v;
}
function targetedContractSelfTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 function inspect(text,file='Backend/src/services/backupDispatchService.ts'){const m={file,text,sha256:hash(text)},resolver=createTargetContractResolver(ts,new Map([[file,m]])),c=resolver.context(file),call=queryNodes(ts,c.sf)[0];return resolver.inspect(file,call.arguments[0]);}
 const values=p=>p.alternatives&&p.alternatives.map(v=>v.text);
 t(same(values(inspect("function work(){const sql='SELECT '+'1'; return c.query(sql,[id]);}")),['SELECT 1']));
 t(inspect("function work(sql:string){return c.query(sql);}").alternatives===null);
 t(inspect("function work(){let sql='SELECT 1';return c.query(sql);}").alternatives===null);
 t(same(values(inspect("const parts={one:'SELECT 1',two:'SELECT 2'} as const; function work(key:string){return c.query(parts[key]);}")),['SELECT 1','SELECT 2']));
 t(same(values(inspect("function work(key:string){const parts={one:'SELECT 1',two:'SELECT 2'};return c.query(parts[key]);}")),['SELECT 1','SELECT 2']));
 for(const source of ["const parts={one:'SELECT 1'};parts.one='DELETE'; c.query(parts[key]);","const parts={one:'SELECT 1'};const alias=parts; c.query(parts[key]);","export const parts={one:'SELECT 1'}; c.query(parts[key]);","const parts={get one(){return 'SELECT 1';}}; c.query(parts[key]);","const parts={...dynamic}; c.query(parts[key]);","const parts={one:buildSql()};c.query(parts[key]);"])t(inspect(source).alternatives===null);
 t(same(values(inspect("const scoped=(text:string)=>flag?text:text+' WHERE allowed';c.query(scoped('SELECT 1'));")),['SELECT 1','SELECT 1 WHERE allowed']));
 t(inspect("const scoped=(text:string)=>{sideEffect();return text;};c.query(scoped('SELECT 1'));").alternatives===null);
 t(inspect("const scoped=async(text:string)=>text;c.query(scoped('SELECT 1'));").alternatives===null);
 t(inspect("const scoped=(text:string)=>text;c.query(scoped(userInput));").alternatives===null);
 t(inspect("const scoped=(text:string)=>text;c.query(scoped('SELECT 1'));",'Backend/src/services/not-allowlisted.ts').alternatives===null);
 t(inspect("const scoped=(text:string)=>scoped(text);c.query(scoped('SELECT 1'));").alternatives===null);
 t(inspect("function work(){if(flag){const sql='SELECT 1';}return c.query(sql);}").alternatives===null);
 const sql='SELECT code FROM private_beta.lock_incident_party_role($1::text)';const selector="async function requireReviewedIncidentScope(client:any){return scope;} async function reviewedIncidentPartyRoleSql(client:any):Promise<string>{const scope=await requireReviewedIncidentScope(client);return scope.mode === 'LOCAL_TEST' ? 'SELECT code FROM incident_party_roles WHERE code = $1 AND active = TRUE FOR SHARE' : "+JSON.stringify(sql)+";}async function work(){return client.query(await reviewedIncidentPartyRoleSql(client),[id]);}";
 t(inspect(selector,'Backend/src/routes/incidentRoutes.ts').alternatives.length===2);t(inspect(selector.replace(sql,sql.replace('$1','$2')),'Backend/src/routes/incidentRoutes.ts').alternatives===null);t(inspect(selector.replace('client.query(await reviewedIncidentPartyRoleSql(client)','client.query(await reviewedIncidentPartyRoleSql(otherClient)'),'Backend/src/routes/incidentRoutes.ts').alternatives===null);
 const regionSql='SELECT region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)';
 const extraSource="async function requireReviewedExtraShiftScope(c:any){return scope;}async function reviewedExtraShiftRegionSql(c:any):Promise<string>{const scope=await requireReviewedExtraShiftScope(c);return scope.mode === 'LOCAL_TEST' ? 'SELECT r.region_version,r.timezone_name,r.active,c.active AS country_active FROM public.roster_operating_regions r JOIN public.roster_countries c ON c.country_code = r.country_code WHERE r.id = $1 FOR SHARE OF r,c' : "+JSON.stringify(regionSql)+";}async function work(){return c.query(await reviewedExtraShiftRegionSql(c),[id]);}";
 t(inspect(extraSource,'Backend/src/routes/extraShiftRoutes.ts').alternatives.length===2);t(inspect(extraSource.replace('FOR SHARE OF r,c','FOR UPDATE OF r,c'),'Backend/src/routes/extraShiftRoutes.ts').alternatives===null);
 t(inspect("function outer(){function scoped(text:string){return text;}}c.query(scoped('SELECT 1'));").alternatives===null);
 console.log('TargetedQueryContractBoundarySelfTests='+count+' PASS');console.log('LocalConstScopeMapsAndStringHelpers=SOURCE_ONLY_NOT_FUNCTION_EVALUATION');console.log('MutableAliasedExportedMapsWrongSelectorClientsAndExtraHelperStatements=REFUSED');
}

function createFreshJoinContractResolver(ts,modules){
 const contexts=new Map(),MAX_VARIANTS=16,MAX_TEXT=131072,MAX_DEPTH=48;
 function boundNames(name,out){if(!name)return;if(ts.isIdentifier(name))out.push(name.text);else if(ts.isObjectBindingPattern(name)||ts.isArrayBindingPattern(name))for(const e of name.elements)if(ts.isBindingElement(e))boundNames(e.name,out);}
 function context(file){if(contexts.has(file))return contexts.get(file);const module=modules.get(file);if(!module)sqlTextRefusal('RELATIVE_MODULE_NOT_IN_VERIFIED_EFFECTIVE_SOURCE');const sf=parsedReviewModule(ts,module),bindings=new Map(),top=new Map(),imports=new Map(),localConsts=new Map(),pureFunctions=new Map();
  const add=name=>bindings.set(name,(bindings.get(name)||0)+1);
  function visit(n){
   if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&n.parent&&ts.isVariableDeclarationList(n.parent)&&(n.parent.flags&ts.NodeFlags.Const)!==0&&n.parent.parent&&ts.isVariableStatement(n.parent.parent)){const scope=n.parent.parent.parent;if(ts.isBlock(scope)||ts.isSourceFile(scope))localConsts.set(n.name.text,{declaration:n,initializer:n.initializer,scope});}
   if(ts.isFunctionDeclaration(n)&&n.name)pureFunctions.set(n.name.text,n);
   if(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isClassDeclaration(n)||ts.isClassExpression(n)||ts.isEnumDeclaration(n)||ts.isModuleDeclaration(n)){const names=[];boundNames(n.name,names);for(const name of names)add(name);}
   if(ts.isImportDeclaration(n)&&n.importClause){const c=n.importClause;if(c.name)add(c.name.text);if(c.namedBindings){if(ts.isNamespaceImport(c.namedBindings))add(c.namedBindings.name.text);else for(const e of c.namedBindings.elements)add(e.name.text);}}
   if(ts.isImportEqualsDeclaration(n))add(n.name.text);ts.forEachChild(n,visit);
  }visit(sf);
  for(const n of sf.statements){
   if(ts.isVariableStatement(n)&&(n.declarationList.flags&ts.NodeFlags.Const)!==0)for(const d of n.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.initializer)top.set(d.name.text,{declaration:d,initializer:d.initializer,exported:!!(n.modifiers&&Array.from(n.modifiers).some(m=>m.kind===ts.SyntaxKind.ExportKeyword))});
   if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.importClause&&!n.importClause.isTypeOnly&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings))for(const e of n.importClause.namedBindings.elements)if(!e.isTypeOnly)imports.set(e.name.text,{specifier:n.moduleSpecifier.text,exportedName:e.propertyName?e.propertyName.text:e.name.text,importNode:e});
  }
  const c={module,sf,bindings,top,imports,localConsts,pureFunctions};contexts.set(file,c);return c;
 }
 function result(text,conditions=[],constants=[]){if(typeof text!=='string'||text.length>MAX_TEXT)sqlTextRefusal('SQL_TEXT_SIZE_BOUND');return {text,conditions,constants};}
 function combine(left,right){if(left.length*right.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const out=[];for(const a of left)for(const b of right)out.push(result(a.text+b.text,a.conditions.concat(b.conditions),a.constants.concat(b.constants)));return out;}
 function targetFile(file,spec){if(!spec.startsWith('.'))sqlTextRefusal('EXTERNAL_CONSTANT_IMPORT_NOT_EVALUATED');const raw=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec)),candidates=[raw,raw+'.ts',raw+'.tsx',raw+'/index.ts',raw+'/index.tsx'];if(raw.endsWith('.js'))candidates.push(raw.slice(0,-3)+'.ts');const matches=Array.from(new Set(candidates.filter(x=>modules.has(x))));if(matches.length!==1)sqlTextRefusal('UNRESOLVED_OR_AMBIGUOUS_CONSTANT_IMPORT');return matches[0];}
 function declarationConstant(c,name,requireExport,stack,depth,env){if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');const d=c.top.get(name);if(!d||requireExport&&!d.exported)sqlTextRefusal('NOT_A_TOP_LEVEL_CONST_STRING_DECLARATION');const key=c.module.file+'|'+d.declaration.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_CONSTANT_REFERENCE');const next=new Set(stack);next.add(key);const dependency={file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),exported:d.exported};return resolve(c,d.initializer,next,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([dependency])));}
 function identifier(c,node,stack,depth,env){const name=node.text;if(env&&env.bindings.has(name)&&within(node,env.owner))return env.bindings.get(name);if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');if(c.top.has(name))return declarationConstant(c,name,false,stack,depth,env);
  const imported=c.imports.get(name);if(!imported)return localConstant(c,node,stack,depth,env);const target=context(targetFile(c.module.file,imported.specifier));return declarationConstant(target,imported.exportedName,true,stack,depth,env);
 }
 function resolve(c,node,stack,depth,env){
  if(depth>MAX_DEPTH)sqlTextRefusal('SOURCE_EXPRESSION_DEPTH_BOUND');if(!node)sqlTextRefusal('MISSING_SQL_ARGUMENT');
  if(ts.isStringLiteralLike(node))return [result(node.text)];
  if(ts.isParenthesizedExpression(node)||ts.isAsExpression(node)||ts.isTypeAssertionExpression(node)||ts.isNonNullExpression(node))return resolve(c,node.expression,stack,depth+1,env);
  if(ts.isIdentifier(node))return identifier(c,node,stack,depth+1,env);
  if(ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.PlusToken)return combine(resolve(c,node.left,stack,depth+1,env),resolve(c,node.right,stack,depth+1,env));
  if(ts.isConditionalExpression(node)){
   const yes=resolve(c,node.whenTrue,stack,depth+1,env),no=resolve(c,node.whenFalse,stack,depth+1,env);if(yes.length+no.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');const pos=c.sf.getLineAndCharacterOfPosition(node.condition.getStart(c.sf));const proof={file:c.module.file,sourceModuleSha256:c.module.sha256,conditionExpressionSha256:hash(node.condition.getText(c.sf)),line:pos.line+1,column:pos.character+1,conditionEvaluated:false};
   return yes.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_TRUE'})]),v.constants)).concat(no.map(v=>result(v.text,v.conditions.concat([Object.assign({},proof,{arm:'WHEN_FALSE'})]),v.constants)));
  }
  if(ts.isTemplateExpression(node)){let variants=[result(node.head.text)];for(const span of node.templateSpans)variants=combine(combine(variants,resolve(c,span.expression,stack,depth+1,env)),[result(span.literal.text)]);return variants;}
  if(ts.isElementAccessExpression(node)||ts.isPropertyAccessExpression(node))return queryMap(c,node,stack,depth+1,env);
  if(ts.isAwaitExpression(node))return fixedReviewedSelector(c,node.expression,stack,depth+1,env);
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='join'){
   const receiver=unwrap(node.expression.expression);if(!ts.isArrayLiteralExpression(receiver)||receiver.elements.length>128||receiver.elements.some(e=>!ts.isStringLiteralLike(e))||node.arguments.length>1||node.arguments.length===1&&!ts.isStringLiteralLike(node.arguments[0]))sqlTextRefusal('NOT_A_FRESH_LITERAL_STRING_ARRAY_JOIN');
   const separator=node.arguments.length?node.arguments[0].text:',';return [result(Array.from(receiver.elements,e=>e.text).join(separator),[],[{file:c.module.file,sourceModuleSha256:c.module.sha256,expressionSha256:hash(node.getText(c.sf)),proofKind:'FRESH_ARRAY_STRING_LITERALS_AND_LITERAL_SEPARATOR_SOURCE_ONLY'}])];
  }
  if(ts.isCallExpression(node))return pureStringHelper(c,node,stack,depth+1,env);
  sqlTextRefusal('UNSUPPORTED_'+(ts.SyntaxKind[node.kind]||'EXPRESSION'));
 }
 function within(node,scope){for(let n=node;n;n=n.parent)if(n===scope)return true;return false;}
 function uniqueLocal(c,name,node){if(c.bindings.get(name)!==1)sqlTextRefusal('NON_UNIQUE_OR_SHADOWED_CONSTANT_BINDING');const d=c.localConsts.get(name);if(!d||!within(node,d.scope))sqlTextRefusal('NO_UNIQUE_LEXICALLY_VISIBLE_CONST');return d;}
 function localConstant(c,node,stack,depth,env){const d=uniqueLocal(c,node.text,node),key=c.module.file+'|'+d.declaration.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_CONSTANT_REFERENCE');const next=new Set(stack);next.add(key);return resolve(c,d.initializer,next,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name:node.text,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),proofKind:'UNIQUE_LEXICALLY_VISIBLE_CONST_SOURCE_ONLY'}])));}
 function unwrap(n){while(n&&(ts.isParenthesizedExpression(n)||ts.isAsExpression(n)||ts.isTypeAssertionExpression(n)||ts.isNonNullExpression(n)))n=n.expression;return n;}
 function queryMap(c,node,stack,depth,env){
  if(!ts.isIdentifier(node.expression))sqlTextRefusal('MAP_BASE_NOT_UNIQUE_CONST_IDENTIFIER');const name=node.expression.text,d=uniqueLocal(c,name,node);if(c.top.has(name)&&c.top.get(name).exported)sqlTextRefusal('EXPORTED_MUTABLE_OBJECT_MAP_NOT_BOUNDED');let object=unwrap(d.initializer);
  if(ts.isCallExpression(object)&&object.expression.getText(c.sf)==='Object.freeze'&&object.arguments.length===1){if(c.bindings.has('Object'))sqlTextRefusal('SHADOWED_OBJECT_FREEZE');object=unwrap(object.arguments[0]);}
  if(!ts.isObjectLiteralExpression(object)||object.properties.length===0||object.properties.length>16)sqlTextRefusal('NOT_A_BOUNDED_PLAIN_CONST_OBJECT_MAP');
  const references=astNodes(ts,c.sf,n=>ts.isIdentifier(n)&&n.text===name);for(const ref of references){if(ref===d.declaration.name)continue;const access=ref.parent;if(!(ts.isElementAccessExpression(access)||ts.isPropertyAccessExpression(access))||access.expression!==ref)sqlTextRefusal('QUERY_MAP_ESCAPES_OR_HAS_NON_READ_REFERENCE');const parent=access.parent;if(ts.isDeleteExpression(parent)||ts.isPostfixUnaryExpression(parent)||ts.isPrefixUnaryExpression(parent)||ts.isBinaryExpression(parent)&&parent.left===access&&parent.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&parent.operatorToken.kind<=ts.SyntaxKind.LastAssignment)sqlTextRefusal('QUERY_MAP_MUTATION_SOURCE_PRESENT');}
  const entries=[],names=new Set();for(const prop of object.properties){if(!ts.isPropertyAssignment(prop)||!(ts.isIdentifier(prop.name)||ts.isStringLiteral(prop.name)))sqlTextRefusal('COMPUTED_SPREAD_METHOD_OR_ACCESSOR_MAP_MEMBER');const key=prop.name.text;if(names.has(key)||['__proto__','constructor','prototype'].includes(key))sqlTextRefusal('UNSAFE_OR_DUPLICATE_MAP_MEMBER');names.add(key);entries.push({key,initializer:prop.initializer});}
  let selected=entries;if(ts.isPropertyAccessExpression(node))selected=entries.filter(e=>e.key===node.name.text);else if(node.argumentExpression&&ts.isStringLiteralLike(node.argumentExpression))selected=entries.filter(e=>e.key===node.argumentExpression.text);if(!selected.length)sqlTextRefusal('MAP_LITERAL_KEY_NOT_DECLARED');
  const mapKey=c.module.file+'|MAP|'+d.declaration.pos;if(stack.has(mapKey))sqlTextRefusal('CYCLIC_QUERY_MAP');const next=new Set(stack);next.add(mapKey);const out=[];for(const entry of selected){const variants=resolve(c,entry.initializer,next,depth+1,env);for(const v of variants)out.push(result(v.text,v.conditions.concat([{file:c.module.file,sourceModuleSha256:c.module.sha256,keyExpressionSha256:hash(node.getText(c.sf)),declaredMember:entry.key,keyValidatedAtRuntime:false,proofKind:'DECLARED_MAP_MEMBER_SOURCE_ALTERNATIVE_NOT_KEY_VALIDATION'}]),v.constants.concat([{file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(d.declaration.getText(c.sf)),proofKind:'PRIVATE_UNALIASED_UNWRITTEN_CONST_MAP_SOURCE'}])));if(out.length>MAX_VARIANTS)sqlTextRefusal('SOURCE_ALTERNATIVE_COUNT_BOUND');}return out;
 }
 function fixedReviewedSelector(c,node,stack,depth,env){
  if(!ts.isCallExpression(node)||!ts.isIdentifier(node.expression))sqlTextRefusal('NOT_A_FIXED_REVIEWED_SELECTOR_CALL');const table={
   'Backend/src/routes/incidentRoutes.ts':{name:'reviewedIncidentPartyRoleSql',scope:'requireReviewedIncidentScope',parameter:'client',local:'SELECT code FROM incident_party_roles WHERE code = $1 AND active = TRUE FOR SHARE',beta:'SELECT code FROM private_beta.lock_incident_party_role($1::text)'},
   'Backend/src/routes/extraShiftRoutes.ts':{name:'reviewedExtraShiftRegionSql',scope:'requireReviewedExtraShiftScope',parameter:'c',local:'SELECT r.region_version,r.timezone_name,r.active,c.active AS country_active FROM public.roster_operating_regions r JOIN public.roster_countries c ON c.country_code = r.country_code WHERE r.id = $1 FOR SHARE OF r,c',beta:"SELECT region_version, timezone_name, active, country_active FROM private_beta.lock_roster_creation_region($1::uuid)"}
  },spec=table[c.module.file];if(!spec||node.expression.text!==spec.name||node.arguments.length!==1||!ts.isIdentifier(node.arguments[0])||node.arguments[0].text!==spec.parameter)sqlTextRefusal('SELECTOR_CALL_NOT_EXACT_REVIEWED_SITE_SHAPE');
  const functions=c.sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===spec.name);if(functions.length!==1||c.bindings.get(spec.name)!==1)sqlTextRefusal('SELECTOR_DECLARATION_NOT_UNIQUE');const fn=functions[0];if(!fn.body||fn.parameters.length!==1||fn.parameters[0].name.getText(c.sf)!==spec.parameter||fn.body.statements.length!==2)sqlTextRefusal('SELECTOR_BODY_NOT_FIXED_TWO_STATEMENTS');
  const first=fn.body.statements[0],last=fn.body.statements[1];if(!ts.isVariableStatement(first)||(first.declarationList.flags&ts.NodeFlags.Const)===0||first.declarationList.declarations.length!==1||!ts.isReturnStatement(last)||!last.expression||!ts.isConditionalExpression(last.expression))sqlTextRefusal('SELECTOR_NOT_CONST_SCOPE_THEN_MODE_RETURN');const binding=first.declarationList.declarations[0];if(!ts.isIdentifier(binding.name)||binding.name.text!=='scope'||!binding.initializer||!ts.isAwaitExpression(binding.initializer))sqlTextRefusal('SELECTOR_SCOPE_NOT_AWAITED');const call=binding.initializer.expression;if(!ts.isCallExpression(call)||!ts.isIdentifier(call.expression)||call.expression.text!==spec.scope||call.arguments.length!==1||call.arguments[0].getText(c.sf)!==spec.parameter)sqlTextRefusal('SELECTOR_SCOPE_CLIENT_BINDING_MISMATCH');
  const selection=last.expression,condition=selection.condition.getText(c.sf).replace(/\s+/g,'');if(condition!=="scope.mode==='LOCAL_TEST'")sqlTextRefusal('SELECTOR_MODE_CONDITION_CHANGED');if(!ts.isStringLiteralLike(selection.whenTrue)||!ts.isStringLiteralLike(selection.whenFalse)||selection.whenFalse.text!==spec.beta)sqlTextRefusal('SELECTOR_BRANCH_SQL_CHANGED');if(spec.local&&selection.whenTrue.text.replace(/\s+/g,' ').trim()!==spec.local)sqlTextRefusal('SELECTOR_ORIGINAL_LOCAL_SQL_SHAPE_CHANGED');
  const scopes=c.sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===spec.scope);if(scopes.length!==1)sqlTextRefusal('SELECTOR_SCOPE_HELPER_NOT_UNIQUE');return resolve(c,selection,stack,depth+1,env).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name:spec.name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(fn.getText(c.sf)),scopeHelperSha256:hash(scopes[0].getText(c.sf)),proofKind:'EXACT_TWO_STATEMENT_REVIEWED_SELECTOR_SOURCE_NOT_SCOPE_EXECUTION'}])));
 }
 function pureStringHelper(c,node,stack,depth,env){
  const allowed=new Set(['Backend/src/services/backupDispatchService.ts','Backend/src/routes/accidentSceneRoutes.ts']);if(!allowed.has(c.module.file)||!ts.isIdentifier(node.expression)||c.bindings.get(node.expression.text)!==1)sqlTextRefusal('CALL_NOT_ALLOWLISTED_UNIQUE_LOCAL_STRING_HELPER');const name=node.expression.text;let fn=c.pureFunctions.get(name);if(fn&&!within(node,fn.parent))sqlTextRefusal('HELPER_DECLARATION_OUTSIDE_LEXICAL_SCOPE');if(!fn){const d=c.localConsts.get(name);if(d&&within(node,d.scope))fn=unwrap(d.initializer);}if(!fn||!fn.body||!(ts.isFunctionDeclaration(fn)||ts.isFunctionExpression(fn)||ts.isArrowFunction(fn))||fn.asteriskToken||fn.modifiers&&Array.from(fn.modifiers).some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))sqlTextRefusal('HELPER_NOT_SYNCHRONOUS_SOURCE_EXPRESSION');
  if(fn.parameters.length!==node.arguments.length||fn.parameters.some(p=>!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken))sqlTextRefusal('HELPER_PARAMETER_CONTRACT_UNSUPPORTED');let expression=fn.body;if(ts.isBlock(expression)){if(expression.statements.length!==1||!ts.isReturnStatement(expression.statements[0])||!expression.statements[0].expression)sqlTextRefusal('HELPER_BODY_NOT_SINGLE_RETURN');expression=expression.statements[0].expression;}
  const key=c.module.file+'|HELPER|'+fn.pos;if(stack.has(key))sqlTextRefusal('CYCLIC_STRING_HELPER');const args=node.arguments.map(arg=>resolve(c,arg,stack,depth+1,env)),bindings=new Map();for(let i=0;i<fn.parameters.length;i++)bindings.set(fn.parameters[i].name.text,args[i]);const next=new Set(stack);next.add(key);return resolve(c,expression,next,depth+1,{owner:fn,bindings}).map(v=>result(v.text,v.conditions,v.constants.concat([{file:c.module.file,name,sourceModuleSha256:c.module.sha256,declarationSha256:hash(fn.getText(c.sf)),proofKind:'ALLOWLISTED_SINGLE_RETURN_STRING_SOURCE_SUBSTITUTION_NOT_FUNCTION_EXECUTION'}])));
 }

 return {context,inspect(file,node){try{return {alternatives:resolve(context(file),node,new Set(),0),refusal:null};}catch(e){if(!e.sqlTextRefusal)throw e;return {alternatives:null,refusal:e.sqlTextRefusal};}}};
}


const TARGETED_REVIEW_FOLDER='beta-targeted-query-contracts-2026-12-07T00-08-51-528Z-43cb8654-5ca2-4024-9659-c1b07347d650';
const TARGETED_REVIEW_SHA='303a51170de92c936e8dd3ab742a4e309445d467d05e161a9e53186a99e85da7';
const EXPECTED_ACCIDENT_CONDITIONS="async function validateConditions(c: PoolClient, scene: z.infer<typeof saveSchema>['scene'], old?: Row): Promise<void> {\n  const selections = [\n    { table: 'public.accident_weather_lookup', field: 'weather_code', value: scene.weatherCode },\n    { table: 'public.accident_road_condition_lookup', field: 'road_condition_code', value: scene.roadConditionCode },\n    { table: 'public.accident_lighting_lookup', field: 'lighting_code', value: scene.lightingCode }\n  ];\n  for (const selection of selections) {\n    const q = await c.query(deploymentMode() === 'PRIVATE_SYNTHETIC_BETA'\n      ? reviewedAccidentConditionSql(selection.table)\n      : `SELECT active FROM ${selection.table} WHERE code=$1 FOR SHARE`, [selection.value]);\n    if (!q.rows.length || ((!old || old[selection.field] !== selection.value) && !q.rows[0].active)) {\n      throw new SceneError(400, 'A selected accident condition is unknown or inactive. Retain unchanged historical codes or choose an active option.');\n    }\n  }\n}";
const EXPECTED_ACCIDENT_SELECTOR="function reviewedAccidentConditionSql(table: string): string {\n  switch (table) {\n    case 'public.accident_weather_lookup': return 'SELECT active FROM private_beta.lock_accident_weather($1::text)';\n    case 'public.accident_road_condition_lookup': return 'SELECT active FROM private_beta.lock_accident_road_condition($1::text)';\n    case 'public.accident_lighting_lookup': return 'SELECT active FROM private_beta.lock_accident_lighting($1::text)';\n    default: throw new SceneError(503, 'Reviewed accident lookup unavailable.');\n  }\n}\n";
const ACCIDENT_CHOICES=Object.freeze([
 {table:'public.accident_weather_lookup',helper:'private_beta.lock_accident_weather'},
 {table:'public.accident_road_condition_lookup',helper:'private_beta.lock_accident_road_condition'},
 {table:'public.accident_lighting_lookup',helper:'private_beta.lock_accident_lighting'}
]);
function loadTargetedReview(b,prior,p,v){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',TARGETED_REVIEW_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'targeted-query-contracts.review.json'),TARGETED_REVIEW_SHA),t=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PASSED_TARGETED_QUERY_REVIEW',t.kind==='BETA_TARGETED_QUERY_CONTRACT_REVIEW_ONLY'&&t.schemaVersion===1&&t.helperRevision===1&&t.installReady===false&&t.readyToApply===false&&t.grantPlanApproved===false&&t.applicationPrivilegePlanComplete===false&&t.boundedTextReviewSha256===BOUNDED_TEXT_SHA&&t.sessionReviewSha256===SESSION_SHA&&t.targetedBetaArgumentCount===10&&t.targetedSourceTextBindings.length===5&&t.priorBetaTextBindingsRetained.length===38&&t.allBetaTextBoundArgumentCount===43&&t.betaArgumentsStillUnresolved.length===5&&t.deferredLocalPhotoArgumentsRetained.length===10&&t.remainingAllGraphArgumentCount===15&&t.newGrantMembershipPolicyOrRevokeStatementsDrafted===0&&t.databaseConnected===false&&t.sourceModified===false&&s.kind==='BETA_TARGETED_QUERY_CONTRACT_REVIEW_COMPLETE'&&s.file==='targeted-query-contracts.review.json'&&s.bytes===raw.bytes.length&&s.sha256===TARGETED_REVIEW_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.newSourceTextBindings===5&&s.allBetaTextBoundArguments===43&&s.betaArgumentsStillUnresolved===5&&s.deferredLocalPhotoArguments===10&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('TARGETED_UNCHANGED_INPUTS_AND_PROPOSALS',same(t.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(t.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&t.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(t.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(t.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(t.runtimePrerequisiteGrantProposalsUnchanged,p.runtimePrerequisiteGrantProposals)&&same(t.retainedPrivateExecuteReviewRows,p.retainedPrivateExecuteReviewRows)&&same(t.originalStaticWarningsRetained,b.staticUnresolvedQuerySites)&&t.staticUnresolvedQueryWarningsRetained===26&&same(t.priorBetaTextBindingsRetained,v.betaSqlTextBindings));
 const expected=['Backend/src/routes/accidentSceneRoutes.ts|235|21','Backend/src/routes/dispatchOperationsRoutes.ts|51|16','Backend/src/services/backupDispatchService.ts|34|60','Backend/src/services/backupDispatchService.ts|35|131','Backend/src/services/backupDispatchService.ts|37|16'];checkpoint('EXACT_REMAINING_FIVE_SOURCE_COORDINATES',same(t.betaArgumentsStillUnresolved.map(x=>x.site.file+'|'+x.site.line+'|'+x.site.column),expected));console.log('PinnedPassedTargetedQueryReviewAndCompletion=PASS');return t;
}
function syntaxShape(ts,node){const result={kind:ts.SyntaxKind[node.kind]};if(ts.isIdentifier(node)||ts.isStringLiteralLike(node)||ts.isNumericLiteral(node)||node.kind===ts.SyntaxKind.TemplateHead||node.kind===ts.SyntaxKind.TemplateMiddle||node.kind===ts.SyntaxKind.TemplateTail)result.text=node.text;const children=[];ts.forEachChild(node,child=>{children.push(syntaxShape(ts,child));});if(children.length)result.children=children;return result;}
function exactAccidentSourceProof(ts,c,call){
 const named=name=>c.sf.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name&&n.name.text===name),functions=named('validateConditions'),selectors=named('reviewedAccidentConditionSql');
 checkpoint('ONE_ACCIDENT_CONDITION_FUNCTION_AND_SELECTOR',functions.length===1&&selectors.length===1&&c.bindings.get('validateConditions')===1&&c.bindings.get('reviewedAccidentConditionSql')===1);
 function expectedFunction(text){const sf=ts.createSourceFile('canonical-accident.ts',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);checkpoint('CANONICAL_ACCIDENT_SOURCE_PARSES',sf.parseDiagnostics.length===0&&sf.statements.length===1&&ts.isFunctionDeclaration(sf.statements[0]));return sf.statements[0];}
 checkpoint('ENTIRE_THREE_FIXED_SELECTION_LOOP_CANONICAL',same(syntaxShape(ts,functions[0]),syntaxShape(ts,expectedFunction(EXPECTED_ACCIDENT_CONDITIONS))));checkpoint('ENTIRE_THREE_CASE_SELECTOR_AND_REFUSAL_CANONICAL',same(syntaxShape(ts,selectors[0]),syntaxShape(ts,expectedFunction(EXPECTED_ACCIDENT_SELECTOR))));
 const queries=queryNodes(ts,functions[0]);checkpoint('EXACT_ACCIDENT_SAME_CLIENT_AND_CODE_PARAMETER',queries.length===1&&queries[0]===call&&call.expression.expression.getText(c.sf)==='c'&&call.arguments.length===2&&call.arguments[1].getText(c.sf)==='[selection.value]');
 const imports=c.sf.statements.filter(n=>ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text==='../services/deploymentScope'&&n.importClause&&!n.importClause.isTypeOnly&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings)).flatMap(n=>Array.from(n.importClause.namedBindings.elements));checkpoint('ACCIDENT_MODE_FUNCTION_IMPORT_UNALIASED_UNSHADOWED',imports.filter(e=>!e.isTypeOnly&&!e.propertyName&&e.name.text==='deploymentMode').length===1&&c.bindings.get('deploymentMode')===1);
 const condition=call.arguments[0];checkpoint('ACCIDENT_DEPLOYMENT_MODE_CONDITIONAL',ts.isConditionalExpression(condition));const alternatives=[];for(const choice of ACCIDENT_CHOICES){alternatives.push({sqlText:'SELECT active FROM '+choice.helper+'($1::text)',modeLabel:'PRIVATE_SYNTHETIC_BETA',table:choice.table,helper:choice.helper});alternatives.push({sqlText:'SELECT active FROM '+choice.table+' WHERE code=$1 FOR SHARE',modeLabel:'LOCAL_TEST',table:choice.table,helper:null});}
 return {file:c.module.file,sourceModuleSha256:c.module.sha256,conditionFunctionSha256:hash(functions[0].getText(c.sf)),selectorFunctionSha256:hash(selectors[0].getText(c.sf)),conditionExpressionSha256:hash(condition.condition.getText(c.sf)),allThreeSelectionRowsAndLoopSourceCanonical:true,unchangedSameClientExpression:'c',unchangedCodeParameterExpressionSha256:hash(call.arguments[1].getText(c.sf)),modeEvaluated:false,sqlExecuted:false,alternatives};
}
function dispatchAccidentSelfTests(ts){
 let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};
 function inspect(text){const file='Backend/src/services/backupDispatchService.ts',module={file,text,sha256:hash(text)},resolver=createFreshJoinContractResolver(ts,new Map([[file,module]])),c=resolver.context(file),call=queryNodes(ts,c.sf)[0];return resolver.inspect(file,call.arguments[0]);}
 const values=p=>p.alternatives&&p.alternatives.map(x=>x.text);
 t(same(values(inspect("const columns=['id','name'].join(', ');c.query('SELECT '+columns);")),['SELECT id, name']));t(same(values(inspect("c.query(['SELECT 1','SELECT 2'].join(';'));")),['SELECT 1;SELECT 2']));t(same(values(inspect("c.query(['SELECT ','1'].join(''));")),['SELECT 1']));t(same(values(inspect("c.query(['SELECT ','1'].join());")),['SELECT ,1']));
 for(const source of ["const columns=['id'];c.query(columns.join(','));","c.query(['id',...extra].join(','));","c.query(['id',,'name'].join(','));","c.query([requestValue].join(','));","c.query(['id'].join(separator));","c.query(['id'].join(',', extra));","c.query(['id'].map(transform).join(','));"])t(inspect(source).alternatives===null);
 const file='Backend/src/routes/accidentSceneRoutes.ts',prefix="import {deploymentMode} from '../services/deploymentScope';\n",canonical=prefix+EXPECTED_ACCIDENT_SELECTOR+'\n'+EXPECTED_ACCIDENT_CONDITIONS;
 function accepted(text){const previous=checkpointCheck;try{const module={file,text,sha256:hash(text)},resolver=createFreshJoinContractResolver(ts,new Map([[file,module]])),c=resolver.context(file),call=queryNodes(ts,c.sf)[0];return exactAccidentSourceProof(ts,c,call);}catch(e){if(e.safeIssue==='CHECKPOINT_MISMATCH')return null;throw e;}finally{checkpointCheck=previous;}}
 const good=accepted(canonical);t(good&&good.alternatives.length===6);t(good.alternatives.filter(x=>x.helper!==null).length===3);t(good.alternatives.every(x=>x.sqlText.includes('$1')));
 for(const changed of [canonical.replace("public.accident_weather_lookup', field:","public.officers', field:"),canonical.replace('private_beta.lock_accident_weather($1::text)','private_beta.lock_accident_weather($2::text)'),canonical.replace('[selection.value]','[scene.weatherCode]'),canonical.replace('FROM ${selection.table}','FROM ${scene.table}'),canonical.replace("Reviewed accident lookup unavailable.","Different refusal."),canonical.replace("for (const selection of selections) {","for (const selection of selections) { selections.push(extra);"),canonical.replace("import {deploymentMode}","import {otherMode as deploymentMode}")]){t(changed!==canonical);t(accepted(changed)===null);}
 console.log('DispatchAccidentSourceContractSelfTests='+count+' PASS');console.log('LiteralArrayJoinContract=FRESH_ARRAY_STRING_LITERALS_AND_LITERAL_SEPARATOR_ONLY');console.log('NamedMutableArraysSpreadHolesMapCallsAndDynamicSeparators=UNRESOLVED_NOT_EVALUATED');console.log('AccidentContract=EXACT_THREE_SELECTIONS_LOOP_SELECTOR_REFUSAL_CLIENT_AND_VALUES');
}

const DISPATCH_REVIEW_FOLDER='beta-dispatch-accident-query-review-2026-12-07T00-17-01-184Z-f922f9a6-4c36-449b-a4c3-b8efe97206f2';
const DISPATCH_REVIEW_SHA='5d5d02b0cc7094868d27b9d733b627c6623985eca54deb9acc2069fe3adf09cf';
function loadCompletedDispatchReview(b,prior,p,t){
 const dir=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews',DISPATCH_REVIEW_FOLDER);plainDir(dir);const raw=readJson(path.join(dir,'dispatch-accident-query.review.json'),DISPATCH_REVIEW_SHA),d=raw.data,s=readJson(path.join(dir,'review-summary.json')).data;
 checkpoint('PASSED_FIVE_SITE_DISPATCH_REVIEW',d.kind==='BETA_DISPATCH_ACCIDENT_QUERY_REVIEW_ONLY'&&d.schemaVersion===1&&d.helperRevision===1&&d.installReady===false&&d.readyToApply===false&&d.grantPlanApproved===false&&d.applicationPrivilegePlanComplete===false&&d.targetedQueryReviewSha256===TARGETED_REVIEW_SHA&&d.sessionReviewSha256===SESSION_SHA&&d.targetedArgumentCount===5&&d.newSourceTextBindings.length===5&&d.betaArgumentsStillUnresolved.length===0&&d.prior48BetaArgumentsWithSourceTextEvidence===48&&d.deferredLocalPhotoArgumentsRetained.length===10&&d.remainingAllGraphArgumentCount===10&&d.databaseConnected===false&&d.sourceModified===false&&d.newGrantMembershipPolicyOrRevokeStatementsDrafted===0&&s.kind==='BETA_DISPATCH_ACCIDENT_QUERY_REVIEW_COMPLETE'&&s.file==='dispatch-accident-query.review.json'&&s.bytes===raw.bytes.length&&s.sha256===DISPATCH_REVIEW_SHA&&s.installReady===false&&s.readyToApply===false&&s.grantPlanApproved===false&&s.applicationPrivilegePlanComplete===false&&s.newSourceTextBindings===5&&s.prior48BetaArgumentsWithSourceTextEvidence===48&&s.betaArgumentsStillUnresolved===0&&s.deferredLocalPhotoArguments===10&&s.newGrantStatementsDrafted===0&&s.databaseConnected===false&&s.sourceModified===false);
 checkpoint('DISPATCH_REVIEW_CURRENT_INPUTS_AND_PROPOSALS',same(d.sourceManifestHashes,b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})))&&same(d.draftModuleHashes,b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})))&&d.candidatePublicSchemaSqlSha256===b.candidatePublicSchemaSqlSha256&&same(d.priorReadGrantProposalsUnchanged,prior.read.readGrantProposals)&&same(d.priorWriteGrantProposalsUnchanged,prior.write.writeGrantProposals)&&same(d.runtimePrerequisiteGrantProposalsUnchanged,p.runtimePrerequisiteGrantProposals)&&same(d.retainedPrivateExecuteReviewRows,p.retainedPrivateExecuteReviewRows)&&same(d.priorTargetedTextBindingsRetained,t.targetedSourceTextBindings)&&same(d.priorBetaTextBindingsRetained,t.priorBetaTextBindingsRetained)&&same(d.originalStaticWarningsRetained,b.staticUnresolvedQuerySites)&&d.staticUnresolvedQueryWarningsRetained===26);console.log('PinnedPassedDispatchAccidentReviewAndCompletion=PASS');return d;
}
function coordinate(row){const f=row.file.startsWith('Backend/src/')?row.file:'Backend/src/'+row.file;return f+'|'+row.line+'|'+row.column;}
function candidateRelations(tokens,schema){
 const out=new Map();for(let i=0;i<tokens.length-1;i++){
  if(!['from','join','into','update'].includes(tokens[i].value))continue;
  const entity=schemaEntity(tokens,i+1);if(!entity)continue;const namespace=entity.schema||'public';if(namespace==='public'&&schema.columns.has(entity.name)||namespace==='private_beta'&&entity.name==='deployment_context'){const relation=namespace+'.'+entity.name;out.set(relation+'|'+(entity.schema||'UNQUALIFIED'),{relation,qualification:entity.schema?'EXPLICIT_QUALIFIED_NAME_HINT':'UNQUALIFIED_NAME_HINT_CTE_SHADOWING_NOT_RESOLVED'});}
 }return Array.from(out.values());
}
function roleSeparatedBodyEvidence(b,a,schema){
 const acls=aclInventory(b),privateData=privateInventory(b,acls),publicData=definitionSet(b.candidatePublicSchemaSql),known=new Set(Array.from(publicData.functions.keys()).concat(Array.from(privateData.definitions.keys()))),rows=[];
 checkpoint('CURRENT_PRIVATE_BODIES_MATCH_PASSED_REVIEW',same(privateData.rows.map(x=>[x.name,x.bodySha256]),a.privateFunctionRows.map(x=>[x.name,x.bodySha256])));
 for(const fn of Array.from(publicData.functions.values()).concat(Array.from(privateData.definitions.values()))){const tokens=lex(fn.body);rows.push({name:fn.name,bodySha256:hash(fn.body),security:fn.security,privilegePrincipal:fn.security==='DEFINER'?'DEFINER_OWNER_NOT_AUTOMATIC_RUNTIME':'INVOKER_CONTEXT_BRANCH_NOT_SELECTED',relationNameHints:candidateRelations(tokens,schema),knownFunctionNameHints:knownCalls(tokens,known),branchReachabilityProven:false});}
 return {rows,publicData,privateData,acls};
}
function schemaValidProposalRows(prior,p,schema){
 const rows=[];
 function add(type,row,operation){const part=chunks(row.sql);checkpoint('SINGLE_RETAINED_GRANT_STATEMENT',part.length===1);const acl=aclRow(part[0],{source:'RETAINED_UNAPPROVED_PROPOSAL'});checkpoint('EXACT_RUNTIME_RECIPIENT_NO_GRANT_OPTIONS',acl&&acl.command==='GRANT'&&same(acl.recipients,[RUNTIME])&&!/\bWITH\s+GRANT\s+OPTION\b/i.test(row.sql));let columns=Array.isArray(row.columns)?row.columns.slice():[];
  if(type==='READ'||type==='WRITE'){checkpoint('PUBLIC_TABLE_AND_COLUMN_SCHEMA_VALIDITY',typeof row.relation==='string'&&row.relation.startsWith('public.')&&schema.columns.has(row.relation.slice(7))&&Array.isArray(row.columns)&&new Set(row.columns).size===row.columns.length&&row.columns.every(c=>schema.columns.get(row.relation.slice(7)).includes(c)));columns=row.columns.slice();const expected='GRANT '+operation+(operation==='DELETE'?'':'('+columns.join(',')+')')+' ON TABLE '+row.relation+' TO '+RUNTIME+';';checkpoint('EXACT_RETAINED_TABLE_GRANT_SHAPE',row.sql===expected);}
  rows.push({id:type+'-'+String(rows.filter(x=>x.type===type).length+1).padStart(3,'0'),type,operation,relation:row.relation||null,functionName:row.functionName||null,target:row.target||row.relation||row.functionName||null,columns,sqlSha256:hash(row.sql),sql:row.sql,status:'RETAINED_UNAPPROVED_UNAPPLIED',schemaValidity:type==='READ'||type==='WRITE'?'EXACT_TABLE_AND_LISTED_COLUMNS_EXIST_IN_CANDIDATE':'PREVIOUSLY_PINNED_CONTRACT_NOT_EFFECTIVE_ACCESS_PROOF',originalProposal:row});
 }
 for(const row of prior.read.readGrantProposals)add('READ',row,'SELECT');for(const row of prior.write.writeGrantProposals)add('WRITE',row,row.operation);for(const row of p.retainedPrivateExecuteReviewRows)add('PRIVATE_EXECUTE',row,'EXECUTE');for(const row of p.runtimePrerequisiteGrantProposals)add('PREREQUISITE',row,row.privilege);
 checkpoint('139_RETAINED_PROPOSAL_ROWS',rows.length===139&&rows.filter(x=>x.type==='READ').length===56&&rows.filter(x=>x.type==='WRITE').length===63&&rows.filter(x=>x.type==='PRIVATE_EXECUTE').length===16&&rows.filter(x=>x.type==='PREREQUISITE').length===4&&new Set(rows.map(x=>x.sqlSha256)).size===139);return rows;
}
function collectQueryEvidence(ts,b,modules,f,d,schema,a){
 const known=new Set(a.privateFunctionRows.map(x=>x.name).concat(a.publicFunctionRows.map(x=>x.name))),lookup=new Map(),evidence=[];
 function add(site,text,kind,conditions=[]){try{const tokens=lex(text);evidence.push({site,kind,sqlTextSha256:hash(text),conditionSourceEvidence:conditions,relationNameHints:candidateRelations(tokens,schema),knownFunctionNameHints:knownCalls(tokens,known),sequenceCallTokenHints:tokens.filter((t,i)=>['nextval','currval','setval'].includes(t.value)&&tokens[i+1]&&tokens[i+1].value==='(').map(t=>t.value),notExecutionOrPrivilegeNecessityProof:true});}catch(error){if(error.safeIssue!=='SQL_LEXICAL_REVIEW_REQUIRED')throw error;evidence.push({site,kind:'LEXICALLY_INCOMPLETE_SOURCE_FRAGMENT_HELD',sqlTextSha256:hash(text),relationNameHints:[],knownFunctionNameHints:[],sequenceCallTokenHints:[],notExecutionOrPrivilegeNecessityProof:true});}}
 for(const module of modules.values()){const sf=parsedReviewModule(ts,module);for(const call of queryNodes(ts,sf)){const site=nodeSite(sf,call,module);checkpoint('WORKSHEET_QUERY_COORDINATE_UNIQUE',!lookup.has(coordinate(site)));lookup.set(coordinate(site),{site,sf,call,module});const arg=call.arguments[0],text=fixedSqlText(ts,arg);if(text!==null)add(site,text,'DIRECT_FIXED_LITERAL_TEXT_NOT_BRANCH_SELECTION');else if(arg&&ts.isTemplateExpression(arg))add(site,arg.head.text+arg.templateSpans.map(span=>' __REVIEW_DYNAMIC__ '+span.literal.text).join(''),'TEMPLATE_LITERAL_FRAGMENTS_NOT_FULL_SQL');}}
 const bound=d.priorBetaTextBindingsRetained.concat(d.priorTargetedTextBindingsRetained,d.newSourceTextBindings);checkpoint('ALL_48_BETA_BINDINGS_DISTINCT_AND_CURRENT',bound.length===48&&new Set(bound.map(x=>coordinate(x.site))).size===48);
 for(const row of bound){const found=lookup.get(coordinate(row.site));checkpoint('WORKSHEET_48_BOUND_COORDINATES_AND_BYTES',found&&found.site.sourceModuleSha256===row.site.sourceModuleSha256&&hash(found.call.arguments[0].getText(found.sf))===row.argumentSourceSha256&&same(Array.from(found.call.arguments).slice(1).map(n=>hash(n.getText(found.sf))),row.parameterArgumentSourceHashes));for(const variant of row.sourceTextAlternatives)add(row.site,variant.sqlText,'PINNED_BOUNDED_SOURCE_ALTERNATIVE_NOT_FEASIBLE_MODE_OR_RUNTIME',variant.conditionSourceEvidence||[]);}
 const facts=referenceModuleFacts(ts,modules.get(REFERENCE_MODULE));for(const row of f.fixedSelectorSourceProof.rows){const found=lookup.get(coordinate(row.site));checkpoint('WORKSHEET_FIVE_REFERENCE_SELECTOR_SITES_CURRENT',found&&found.site.sourceModuleSha256===row.site.sourceModuleSha256);add(row.site,facts.locals[row.selectorKind].sql,'FIXED_REFERENCE_LOCAL_BRANCH_NOT_BETA_GRANT_EVIDENCE',[{modeLabel:'LOCAL_TEST',conditionEvaluated:false}]);add(row.site,FIXED_BETA_SQL[row.selectorKind],'FIXED_REFERENCE_BETA_BRANCH_NOT_EXECUTION_PROOF',[{modeLabel:'PRIVATE_SYNTHETIC_BETA',conditionEvaluated:false}]);}
 checkpoint('WORKSHEET_533_QUERY_SITES',lookup.size===533);return {lookup,evidence,bound};
}
function warningAcceptance(file){
 if(/backupService|trafficStopService|backupDispatchService|dispatchOperationsRoutes/.test(file))return ['M2: valid and invalid current actor, inactive/stale credentials, administrator-only queue versus owner-only detail, and bound parameters.','M2: same-client helper calls and denied direct runtime lookup UPDATE; replay/claim ordering unchanged; stale assignment versions refused.'];
 if(/incidentRoutes|accidentSceneRoutes/.test(file))return ['M2: assigned/owner/admin access and cross-actor denial; same snapshot and predicate for detail/history/parties; authorized empty and unauthorized results remain distinct.','M2: fixed field/table/role choices, stale incident versions, active/inactive lookup behavior, same-client parent locks and trigger/history outcomes.'];
 if(/staffRoutes|rosterRoutes|extraShiftRoutes/.test(file))return ['M2: officer/admin/owner authorization, credential freshness, expected versions, timezone/day boundaries, overlap constraints and exact nested array bindings.','M2: fixed allowed update/return fields, denied role/hash/identity updates and out-of-scope columns, with rollback/replay behavior preserved.'];
 if(/PersonSearch|citizenCitation/.test(file))return ['M2: supported filter combinations use only fixed SQL identifiers with user values in parameters; unauthorized rows and credential fields are absent.','M2: actor-bound pagination/count consistency, wildcard escaping and empty/invalid searches without broadened access.'];
 if(/vehicleService/.test(file))return ['M2: deployment/actor checks, fixed supported operations, expected versions, authorized versus unauthorized records, replay/cleanup and safe output.'];
 return ['M2: selected beta route/actor, query values, exact columns, result/denial behavior and transaction cleanup must be demonstrated under the restricted login.'];
}
function warningDisposition(row){
 if(!row.currentCoordinateBound)return 'HELD_SOURCE_COORDINATE_RECONCILIATION_REQUIRED';
 if(row.classification==='LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH')return 'DEFERRED_LOCAL_PHOTO_NO_BETA_PERMISSION_REQUEST';
 if(row.classification!=='BETA_IMPORT_REACHABLE_PATH_REVIEW_REQUIRED')return 'HELD_OUTSIDE_REVIEWED_BETA_GRAPH';
 if(row.boundedTextEvidence.length)return 'SOURCE_TEXT_LINKED_RUNTIME_AND_PERMISSION_ACCEPTANCE_PENDING';
 if(row.existingBuilderProofs.length)return 'PRIOR_FIXED_COLUMN_BUILDER_PROOF_RUNTIME_ACCEPTANCE_PENDING';
 return 'ORIGINAL_STATIC_LIMITATION_RETAINED_TARGETED_RUNTIME_BUILDER_CASES_REQUIRED';
}
function milestoneRows(){return [
 {id:'M1',name:'Consolidated permission and RLS design',status:'WORKSHEET_PREPARED_WITH_HELD_DECISIONS_NOT_APPROVED',acceptance:['All 139 retained grant proposals have schema/source/principal evidence and explicit keep/drop/limit decisions before application; zero lexical links does not by itself mean unnecessary.','Every original warning has a disposition and named acceptance cases; source-only evidence does not close runtime or actor authorization concerns.','Resolve target effective/inherited/PUBLIC privileges and global definer/execute ACL exposure without blanket provider-wide revokes.','Resolve installation behavior of the observed public ensure_rls event trigger without disabling it or silently broadening policies.']},
 {id:'M2',name:'Separately approved restricted-runtime testing',status:'NOT_STARTED_REQUIRES_BOUNDED_SCOPE_AND_APPROVAL',acceptance:['Define a safe isolated/disposable or explicitly approved credential/role lifecycle. A fresh login cannot be proven by SET ROLE or an uncommitted role; no login/credential provisioning is authorized by this worksheet.','Verify exact runtime role attributes, membership/effective ACLs, TLS, role/database default, fresh session search path and isolation; test inherited TEMP/CREATE rights explicitly rather than infer absence from missing GRANTs.','Use synthetic fixtures only; positive/negative actor and column/function tests, owner/assigned/admin cases, inactive/stale credentials, business writes, immutable outcomes, replay, trigger-created history/inbox, and sequence/default behavior.','Demonstrate selected successful parent-row locks and cross-session contention, optimistic versions, timeout/disconnect/rollback cleanup, and unchanged RLS/private-control protections.','Run the actual coordinated application scope and selected routes/services with the restricted runtime login; previous mock/schema/admin-only passes are not substitutes.']},
 {id:'M3',name:'Approved beta installation and backend deployment',status:'NOT_STARTED',acceptance:['Separate approval for permanent schema/roles/grants/synthetic accounts and coordinated 44-module installation; no owner/admin database credentials in the backend runtime or mobile app.','Fresh compilation and selected application regression/security tests; inspect staged Git changes and secrets, preserve local .env and unrelated work.','Deploy the actual backend—not the diagnostic probe—to Render; verify public HTTPS, readiness/cold starts, error/privacy behavior and supported budget.']},
 {id:'M4',name:'Android/iPhone installed beta testing',status:'NOT_STARTED',acceptance:['Confirm intended mobile API endpoint, EAS/signing/distribution requirements and reviewed build contents.','Install on Android/iPhone and test independently of the developer computer with synthetic accounts; photos remain deferred and barcode remains Upcoming.']}
];}
function blockerRows(){return [
 {id:'D1',milestone:'M1',decision:'PERMISSION_NECESSITY_AND_EFFECTIVE_ACCESS',status:'HELD',next:'Review the row-level flags, trigger/invoker versus definer-owner distinctions, identity defaults and inherited PUBLIC/role ACLs. Existing proposals are not minimum-privilege or effective-access proof.',prohibited:'No blanket schema/table/function/sequence grant or provider-wide revoke to force a pass.'},
 {id:'D2',milestone:'M1',decision:'RLS_DDL_EVENT_TRIGGER_INSTALLATION_BEHAVIOR',status:'HELD',next:'Define an approved bounded test/design for public-table creation under the observed ensure_rls baseline; account for native enabled/forced RLS and explicit policies before installing application tables.',prohibited:'Do not disable/drop the routine/trigger, suppress failures or add broad permissive policies automatically.'},
 {id:'D3',milestone:'M1/M2',decision:'REAL_RESTRICTED_LOGIN_TEST_LIFECYCLE',status:'HELD_REQUIRES_APPROVAL',next:'Choose and approve safe provisioning/isolation/cleanup for an actual restricted login. The prior SET ROLE permission failure is retained, not repaired by added memberships.',prohibited:'No login/password/membership creation, permanent role default or application installation is authorized by this local worksheet.'}
];}
function worksheetSelfTests(){let count=0;const t=ok=>{check(ok,'SELF_TEST_FAILED');count++;};const base={currentCoordinateBound:true,classification:'BETA_IMPORT_REACHABLE_PATH_REVIEW_REQUIRED',boundedTextEvidence:[],existingBuilderProofs:[]};t(warningDisposition(base)==='ORIGINAL_STATIC_LIMITATION_RETAINED_TARGETED_RUNTIME_BUILDER_CASES_REQUIRED');t(warningDisposition(Object.assign({},base,{boundedTextEvidence:[{}]}))==='SOURCE_TEXT_LINKED_RUNTIME_AND_PERMISSION_ACCEPTANCE_PENDING');t(warningDisposition(Object.assign({},base,{existingBuilderProofs:[{}]}))==='PRIOR_FIXED_COLUMN_BUILDER_PROOF_RUNTIME_ACCEPTANCE_PENDING');t(warningDisposition(Object.assign({},base,{classification:'LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH'}))==='DEFERRED_LOCAL_PHOTO_NO_BETA_PERMISSION_REQUEST');t(warningDisposition(Object.assign({},base,{currentCoordinateBound:false,boundedTextEvidence:[{}]}))==='HELD_SOURCE_COORDINATE_RECONCILIATION_REQUIRED');t(milestoneRows().length===4);t(blockerRows().length===3);t(blockerRows().every(x=>x.status.startsWith('HELD')));const schema={columns:new Map([['officers',['id']]])};t(candidateRelations(lex('SELECT * FROM public.officers'),schema)[0].qualification==='EXPLICIT_QUALIFIED_NAME_HINT');t(candidateRelations(lex("SELECT 'FROM public.officers'"),schema).length===0);t(candidateRelations(lex('WITH officers AS(SELECT 1) SELECT * FROM officers'),schema)[0].qualification.includes('CTE_SHADOWING'));console.log('ConsolidatedWorksheetDispositionAndBoundarySelfTests='+count+' PASS');console.log('LexicalLinksAndSourceBindings=NOT_EFFECTIVE_ACL_NECESSITY_OR_AUTHORIZATION_PROOF');}
function prepareConsolidatedWorksheet(ts,b,prior,a,p,f,r,v,t,d){
 stage='CONSOLIDATED_SCHEMA_PROPOSALS_AND_SOURCE_LINKS';const schema=schemaFacts(b.candidatePublicSchemaSql),modules=effectiveModules(b),proposals=schemaValidProposalRows(prior,p,schema),body=roleSeparatedBodyEvidence(b,a,schema),query=collectQueryEvidence(ts,b,modules,f,d,schema,a),beta=new Set(r.sourceGraph.betaReachableModules),local=new Set(r.sourceGraph.localReachableModules);
 const sourceProofs=prior.write.sourceShapeProofs.concat([prior.read.fixedStaffProjectionProof]).filter(Boolean);for(const proof of sourceProofs){const file=proof.site.file.startsWith('Backend/src/')?proof.site.file:'Backend/src/'+proof.site.file;checkpoint('EXISTING_BUILDER_PROOF_CURRENT_MODULE_HASH',modules.has(file)&&modules.get(file).sha256===proof.sourceModuleSha256);}
 for(const proposal of proposals){const relation=proposal.relation||(proposal.originalProposal.target==='TABLE private_beta.deployment_context'?'private_beta.deployment_context':null),fn=proposal.functionName;proposal.betaImportSourceNameHints=query.evidence.filter(e=>beta.has(e.site.file)&&(relation?e.relationNameHints.some(x=>x.relation===relation):fn?e.knownFunctionNameHints.some(x=>x.name===fn):false)).map(e=>({site:e.site,kind:e.kind,conditionSourceEvidence:e.conditionSourceEvidence||[],meaning:'LEXICAL_REFERENCE_NOT_OPERATION_COLUMN_OR_SELECTED_MODE_PROOF'}));proposal.invokerBodyNameHints=body.rows.filter(row=>row.security!=='DEFINER'&&(relation?row.relationNameHints.some(x=>x.relation===relation):fn?row.knownFunctionNameHints.some(x=>x.name===fn):false)).map(row=>({name:row.name,bodySha256:row.bodySha256,security:row.security,branchReachabilityProven:false}));proposal.definerOwnerOnlyNameHints=body.rows.filter(row=>row.security==='DEFINER'&&(relation?row.relationNameHints.some(x=>x.relation===relation):fn?row.knownFunctionNameHints.some(x=>x.name===fn):false)).map(row=>({name:row.name,bodySha256:row.bodySha256,privilegePrincipal:row.privilegePrincipal}));proposal.reviewFlags=['UNAPPROVED_UNAPPLIED','EFFECTIVE_INHERITED_ACLS_NOT_LIVE_AUDITED','SELECTED_ACTOR_BRANCH_AND_EXACT_COLUMN_NECESSITY_NOT_PROVEN'];if(!proposal.betaImportSourceNameHints.length&&!proposal.invokerBodyNameHints.length&&['READ','WRITE','PRIVATE_EXECUTE'].includes(proposal.type))proposal.reviewFlags.push('NO_DIRECT_QUERY_OR_INVOKER_NAME_HINT_REVIEW_KEEP_DROP_WITH_TRIGGER_PATH_NOT_AUTO_REMOVAL');if(proposal.definerOwnerOnlyNameHints.length)proposal.reviewFlags.push('DEFINER_OWNER_REFERENCES_DO_NOT_AUTOMATICALLY_AUTHORIZE_RUNTIME');}
 const warnings=[];for(let i=0;i<b.staticUnresolvedQuerySites.length;i++){const original=b.staticUnresolvedQuerySites[i],file=original.file.startsWith('Backend/src/')?original.file:'Backend/src/'+original.file,key=coordinate(Object.assign({},original,{file})),found=query.lookup.get(key),row={id:'W'+String(i+1).padStart(2,'0'),originalWarning:original,file,line:original.line,column:original.column,currentCoordinateBound:!!found,sourceModuleSha256:found?found.site.sourceModuleSha256:null,classification:classifyImportReachability(file,beta,local),boundedTextEvidence:query.bound.filter(x=>coordinate(x.site)===key).map(x=>({site:x.site,argumentSourceSha256:x.argumentSourceSha256,alternativeTextHashes:x.sourceTextAlternatives.map(v=>v.sqlTextSha256)})),existingBuilderProofs:sourceProofs.filter(x=>coordinate(x.site)===key).map(x=>({relation:x.relation,operation:x.operation,sourceModuleSha256:x.sourceModuleSha256,scope:x.scope})),referenceSelectorEvidence:f.fixedSelectorSourceProof.rows.filter(x=>coordinate(x.site)===key),queryEvidenceHints:query.evidence.filter(x=>coordinate(x.site)===key),acceptanceCriteria:warningAcceptance(file),cleared:false};if(row.referenceSelectorEvidence.length)row.boundedTextEvidence.push({kind:'PINNED_FIVE_REFERENCE_SELECTOR_BOTH_BRANCHES',site:row.referenceSelectorEvidence[0].site});row.disposition=warningDisposition(row);row.proposalIds=Array.from(new Set(row.queryEvidenceHints.flatMap(e=>proposals.filter(p=>p.relation&&e.relationNameHints.some(x=>x.relation===p.relation)||p.functionName&&e.knownFunctionNameHints.some(x=>x.name===p.functionName)).map(p=>p.id))));if(row.classification==='LOCAL_POLICY_GATED_IMPORT_CLOSURE_NOT_IN_BETA_GRAPH')row.acceptanceCriteria=['M3/M4: installed beta refuses all deferred-photo entry points before loading local factories; no beta photo-table/function privileges are inferred.','Local photo regression is a separate deferred requirement; exclusion from beta does not prove local correctness or authorize source deletion.'];warnings.push(row);}
 checkpoint('ALL_26_WARNINGS_EXPLICITLY_DISPOSITIONED_NOT_CLEARED',warnings.length===26&&warnings.every(x=>typeof x.disposition==='string'&&x.acceptanceCriteria.length>0&&x.cleared===false));
 const tableRows=Array.from(schema.columns,([name,columns])=>({relation:'public.'+name,schemaColumns:columns,readProposalIds:proposals.filter(p=>p.type==='READ'&&p.relation==='public.'+name).map(p=>p.id),writeProposalIds:proposals.filter(p=>p.type==='WRITE'&&p.relation==='public.'+name).map(p=>p.id),noRuntimeReadProposed:prior.read.noRuntimeSelectProposed.find(x=>x.relation==='public.'+name)||null,noRuntimeWriteProposed:prior.write.noRuntimeWriteProposed.find(x=>x.relation==='public.'+name)||null,effectiveAclOrMinimumPrivilegeProven:false}));checkpoint('ALL_67_TABLES_ACCOUNTED_FOR',tableRows.length===67);
 const dispositions={};for(const row of warnings)dispositions[row.disposition]=(dispositions[row.disposition]||0)+1;
 return {kind:'BETA_CONSOLIDATED_PERMISSION_WORKSHEET_ONLY',schemaVersion:1,helperRevision:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,consolidationStatus:'PREPARED_WITH_NAMED_BLOCKERS_NOT_AN_INSTALLATION_PLAN',dispatchAccidentReviewSha256:DISPATCH_REVIEW_SHA,targetedQueryReviewSha256:TARGETED_REVIEW_SHA,boundedTextReviewSha256:BOUNDED_TEXT_SHA,reachabilityReviewSha256:REACHABILITY_SHA,sessionReviewSha256:SESSION_SHA,parentSqlReviewSha256:PARENT_SHA,readDraftReviewSha256:READ_SHA,writeDraftReviewSha256:WRITE_SHA,sourceManifestHashes:b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})),draftModuleHashes:b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})),candidatePublicSchemaSqlSha256:b.candidatePublicSchemaSqlSha256,retainedProposalRows:proposals,publicTableWorksheet:tableRows,originalWarningDispositionRows:warnings,warningDispositionCounts:dispositions,originalWarningsCleared:0,originalStaticWarningsRetained:b.staticUnresolvedQuerySites,staticUnresolvedQueryWarningsRetained:26,roleSeparatedFunctionBodyEvidence:body.rows,privateFunctionRows:a.privateFunctionRows,publicFunctionRows:a.publicFunctionRows,triggerEdges:a.triggerEdges,sequenceDecisionRows:a.sequences.identities.map(x=>Object.assign({},x,{disposition:'NO_NEW_SEQUENCE_GRANT_INFERRED_NATIVE_DEFAULT_OR_SEQUENCE_CASE_REQUIRED',acceptance:'Under the actual restricted login, exercise each applicable identity/default/trigger path, check success and denied unrelated sequence access, and distinguish explicit sequence calls from identity defaults.',readyToApply:false})),prerequisiteDecisionRows:p.runtimePrerequisiteGrantProposals,retainedRoleDatabaseDefault:f.retainedRoleDatabaseDefault,retainedPublicExecuteRevokeEvidence:a.roleAclReviewStatements.filter(x=>x.command==='REVOKE'&&x.objectKind==='FUNCTION'&&x.recipients.includes('public')),sourceQueryNameEvidence:query.evidence,prior48BetaArgumentsWithBoundedSourceTextEvidence:48,remainingBetaArgumentsInPriorInventory:0,deferredLocalPhotoArgumentsRetained:d.deferredLocalPhotoArgumentsRetained,milestones:milestoneRows(),namedHeldDecisions:blockerRows(),nextAction:'REVIEW_NAMED_HELD_DECISIONS_AND_AGREE_SEPARATELY_APPROVED_RESTRICTED_RUNTIME_TEST_SCOPE_NOT_ANOTHER_GENERIC_SOURCE_SCANNER',newGrantMembershipPolicyRevokeOrSettingStatementsDrafted:0,sourceModified:false,databaseConnected:false,envOrCertificatesRead:false,applicationOrSqlCodeExecuted:false,typeScriptCompilation:'NOT_RERUN_AST_PARSE_ONLY',previousDatabaseRehearsals:'USER_REPORTED_SEPARATELY_NOT_REEXECUTED_OR_MACHINE_ATTESTED_BY_THIS_LOCAL_WORKSHEET',interpretation:'One consolidated worksheet, not an installer or automatic approval. Schema-valid columns and lexical relation/function links do not establish operation/column necessity, branch feasibility, actor authorization, effective privileges or least privilege. Unqualified names may be CTE-shadowed. Public/invoker body hints may include local or deferred branches. Definer-owner evidence stays separately labeled. All 26 original warnings have dispositions and acceptance tests, not clearance. No new grants or repairs are authored.',createdAt:new Date().toISOString()};
}
function publishConsolidatedWorksheet(b,report){
 stage='FINAL_CONSOLIDATED_INPUT_RECHECK';recheck(b);const base=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');plainDir(base);const rel=path.relative(ROOT,base);checkpoint('OUTPUT_OUTSIDE_REPOSITORY',rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel));const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');checkpoint('OUTPUT_METADATA_BOUND',bytes.length<=20*1024*1024);const folder='beta-consolidated-permission-worksheet-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(base,folder);fs.mkdirSync(dest);outputFolderCreated=true;const file='consolidated-permission-worksheet.review.json';fs.writeFileSync(path.join(dest,file),bytes,{flag:'wx',mode:0o600});const flagged=report.retainedProposalRows.filter(x=>x.reviewFlags.includes('NO_DIRECT_QUERY_OR_INVOKER_NAME_HINT_REVIEW_KEEP_DROP_WITH_TRIGGER_PATH_NOT_AUTO_REMOVAL')).length;const summary={kind:'BETA_CONSOLIDATED_PERMISSION_WORKSHEET_COMPLETE',schemaVersion:1,helperRevision:1,file,bytes:bytes.length,sha256:hash(bytes),installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,dispatchAccidentReviewSha256:DISPATCH_REVIEW_SHA,sessionReviewSha256:SESSION_SHA,retainedGrantProposals:139,readProposals:56,writeProposals:63,privateExecuteProposals:16,prerequisiteProposals:4,publicTableRows:67,warningRows:26,warningDispositionCounts:report.warningDispositionCounts,originalWarningsCleared:0,proposalRowsWithoutDirectQueryOrInvokerNameHint:flagged,sequenceDecisionRows:8,milestones:4,namedHeldDecisions:3,newGrantStatementsDrafted:0,databaseConnected:false,sourceModified:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('RetainedUnapprovedGrantProposals=139_READ56_WRITE63_PRIVATE_EXECUTE16_PREREQUISITE4');console.log('PublicTableWorksheetRows=67');console.log('PublicReadWriteProposalTablesAndListedColumns=SCHEMA_VALID_NOT_NECESSITY_PROOF');console.log('CurrentQuerySitesLinked=533');console.log('Prior48BetaArgumentsWithBoundedSourceTextEvidence=48');console.log('RemainingBetaArgumentsInPriorInventory=0_NOT_ALL_BETA_SQL_PROVEN');console.log('DeferredLocalPhotoArguments=10_RETAINED_NO_BETA_GRANTS');console.log('OriginalWarningsDispositioned=26');console.log('OriginalWarningsCleared=0');
 for(const key of Object.keys(report.warningDispositionCounts))console.log('WarningDisposition='+key+' Count='+report.warningDispositionCounts[key]);for(const row of report.originalWarningDispositionRows)console.log('WarningRow='+row.id+' File='+row.file+' Line='+row.line+' Column='+row.column+' SourceCoordinateBound='+row.currentCoordinateBound+' Disposition='+row.disposition+' LinkedProposals='+row.proposalIds.join(','));
 console.log('ProposalRowsWithoutDirectQueryOrInvokerNameHint='+flagged+'_NECESSITY_REVIEW_NOT_AUTOMATIC_REMOVAL');console.log('PrivateDefinerOwnerEvidence=SEPARATE_FROM_RUNTIME');console.log('SequenceDecisionRows=8_NO_NEW_SEQUENCE_GRANTS');console.log('CandidatePublicFunctionDirectExecuteGrantsAdded=0');console.log('RetainedRoleDatabaseDefault=UNAPPLIED_NOT_FRESH_LOGIN_PROOF');
 for(const row of report.namedHeldDecisions)console.log('HeldDecision='+row.id+' Area='+row.decision+' Status='+row.status+' Next='+row.next);for(const row of report.milestones)console.log('Milestone='+row.id+' Name='+row.name+' Status='+row.status);
 console.log('NextStep=REVIEW_NAMED_DECISIONS_AND_AGREE_BOUNDED_RUNTIME_TEST_SCOPE');console.log('FurtherGenericSourceScannerStages=NOT_PLANNED_BY_THIS_WORKSHEET');console.log('ReviewFolderName='+folder);console.log('ConsolidatedPermissionWorksheetMetadataSHA256='+summary.sha256);console.log('BETA_CONSOLIDATED_PERMISSION_WORKSHEET_PREPARED');console.log('NewGrantMembershipPolicyRevokeOrSettingStatementsDrafted=0');console.log('CompleteApplicationGrantPlan=NOT_COMPLETED');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationPgDriverSelectorOrPriorHelperProgramsExecuted=false');console.log('GrantsRolesRlsOrSessionSettingsApplied=false');console.log('ActualRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
function main(){check(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');console.log('BETA CONSOLIDATED PERMISSION WORKSHEET: retained proposals, 26 warning dispositions and four milestones; never an installer.');console.log('ConsolidatedPermissionWorksheetRevision=1_PINNED_COMPLETED_SOURCE_EVIDENCE_AND_NAMED_HELD_DECISIONS');localRegressionTests();worksheetSelfTests();const b=review(),prior=loadPriorGrantReviews(b),a=loadAncillary(b,prior),p=loadPrerequisiteReview(b,prior,a),f=loadFixedArgumentReview(b,prior,p),r=loadReachabilityReview(b,prior,p,f),v=loadBoundedTextReview(b,prior,p,r),t=loadTargetedReview(b,prior,p,v),d=loadCompletedDispatchReview(b,prior,p,t);inputsSealed=true;console.log('ProtectedInputsSealedForRecheck='+protectedInputs.size);const ts=require(path.join(ROOT,'Backend','node_modules','typescript','lib','typescript.js'));checkpoint('TYPESCRIPT_593',ts.version==='5.9.3');const report=prepareConsolidatedWorksheet(ts,b,prior,a,p,f,r,v,t,d);publishConsolidatedWorksheet(b,report);}
try{main();}catch(e){process.exitCode=1;console.error('BETA_CONSOLIDATED_PERMISSION_WORKSHEET_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'LOCAL_PERMISSION_REVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sourceCheck&&/^[A-Za-z0-9_./-]+$/.test(sourceCheck))console.error('SourceCheck='+sourceCheck);console.error('ReviewFolderMayBeIncomplete='+outputFolderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, never credentials, source records or private review JSON.');}
