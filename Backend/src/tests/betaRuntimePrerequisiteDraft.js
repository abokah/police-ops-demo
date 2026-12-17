'use strict';
/** LOCAL REVIEW ONLY. Explicit --prepare-review-only on Windows.
 * Drafts four prerequisite GRANT statements as UNAPPROVED JSON DATA ONLY.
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
function preparePrerequisiteReport(ts,b,prior,a){
 stage='RUNTIME_PREREQUISITE_SOURCE_PROOFS';const modules=effectiveModules(b),proof=proveRuntimeControlReads(ts,b,modules),rows=prerequisiteRows(),execute=retainedPrivateExecuteRows(a);checkpoint('EXACT_FOUR_REVIEW_ROWS',validPrerequisiteRows(rows));
 const gate=a.privateFunctionRows.find(r=>r.name===proof.gateName);checkpoint('GATE_BODY_MATCHES_PASSED_ANCILLARY',gate&&gate.bodySha256===proof.gateBodySha256);
 const priorArguments=a.sourceReferenceEvidence.queryArgumentsNotResolvedHere,site=proof.metadataQuerySite,matched=[];for(let i=0;i<priorArguments.length;i++){const r=priorArguments[i];if(r.file===site.file&&r.line===site.line&&r.column===site.column&&r.sourceModuleSha256===site.sourceModuleSha256)matched.push(i);}
 checkpoint('ONE_PRIOR_UNRESOLVED_SCOPE_ARGUMENT_BOUND',matched.length===1);const remainingArguments=priorArguments.filter((r,i)=>i!==matched[0]);
 return {kind:'BETA_RUNTIME_PREREQUISITE_DRAFT_ONLY',schemaVersion:1,helperRevision:1,installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,minimumPrivilegesProven:false,ancillaryReviewSha256:ANCILLARY_SHA,sessionReviewSha256:SESSION_SHA,parentSqlReviewSha256:PARENT_SHA,readDraftReviewSha256:READ_SHA,writeDraftReviewSha256:WRITE_SHA,sourceManifestHashes:b.sourceFileManifest.map(m=>({file:m.file,bytes:m.bytes,sha256:m.sha256})),draftModuleHashes:b.sourceModules.map(m=>({file:m.file,sha256:m.sha256})),candidatePublicSchemaSqlSha256:b.candidatePublicSchemaSqlSha256,runtimePrerequisiteGrantProposals:rows,newGrantStatementsDrafted:4,controlReadSourceProof:proof,baseRehearsalSourceReconciliation:BASE_REHEARSAL_EVIDENCE,requiredExistingControlBoundary:{relation:'private_beta.deployment_context',owner:'police_beta_owner',enabledAndForcedRlsRequiredByBaseDesign:true,retainedRuntimeReadPolicySql:BASE_REHEARSAL_EVIDENCE.runtimeReadPolicy,policyProvenance:'PREVIOUS_ROLLBACK_REHEARSAL_SOURCE_NOT_LIVE_TARGET_CONFIGURATION',runtimeControlWritesProposed:false,protectedSyntheticAndPhotoChecks:'UNCHANGED_NOT_REDEFINED_OR_RELAXED',sqlOrPoliciesExecuted:false},priorReadGrantProposalsUnchanged:prior.read.readGrantProposals,priorWriteGrantProposalsUnchanged:prior.write.writeGrantProposals,retainedPrivateExecuteReviewRows:execute,retainedPrivateFunctionRows:a.privateFunctionRows,retainedUnappliedRoleDatabaseDefault:b.runtimeSessionDefaultProposal,inheritedFourSourceAnnotations:b.inheritedFourSourceAnnotations,originalStaticWarningsRetained:b.staticUnresolvedQuerySites,staticUnresolvedQueryWarningsRetained:26,ancillaryUnresolvedQueryArgumentsRetained:a.sourceReferenceEvidence.queryArgumentsNotResolvedHere,ancillaryUnresolvedArgumentCount:66,scopeMetadataArgumentSourceBinding:{priorArgumentIndex:matched[0],site,meaning:'ONE_SQL_TEXT_ARGUMENT_BOUND_NOT_AUTHORIZATION_OR_RUNTIME_PROOF'},otherAncillaryArgumentsNotResolvedByThisDraft:remainingArguments,newPublicFunctionOrSequenceExecuteGrants:0,newRoleMembershipLoginPasswordOrPolicyStatements:0,newRevokeOrDefaultPrivilegeStatements:0,existingGrantStringsAreDataOnly:true,sourceModified:false,databaseConnected:false,envOrCertificatesRead:false,applicationOrSqlCodeExecuted:false,typeScriptCompilation:'NOT_RERUN_AST_PARSE_ONLY',releaseHolds:[
 'All four prerequisite rows and all inherited proposals remain unapproved and unapplied; explicit SQL is not proof the target currently lacks access.',
 'Privileges are additive. A column-level proposal does not remove a table-level, inherited role, or PUBLIC grant. Verify full effective ACLs; no global or provider-wide revokes are authored.',
 'Column-scoped control access requires exact column ACL verification; do not reuse an old table-level SELECT boolean as its acceptance test.',
 'Retain the base control row owner, forced RLS/read policy and protected synthetic/photo constraints; this draft does not install or repair them.',
 'The previously observed ensure_rls event trigger may affect future public-table installation. Conditional policy data does not resolve that behavior or authorize blanket policies.',
 'The prior 66-item unresolved-argument list is retained as historical evidence. One scope metadata argument is now source-bound; other arguments and all 26 original warnings still require their own feature/actor/branch/SQL review.',
 'No blanket public-function, sequence, runtime CREATE/TEMP, role-membership, or control-write grants are inferred.',
 'Actual restricted runtime login, authenticated business paths, triggers, replay, successful locks and concurrency remain untested. Administrator-only rollback success is not a substitute.',
 'A complete application privilege plan, global privilege/definer audit, coordinated installation and deployment approval remain incomplete.'
 ],createdAt:new Date().toISOString()};
}
function publishPrerequisiteReport(b,report){
 stage='FINAL_PREREQUISITE_INPUT_RECHECK';recheck(b);const base=path.join(process.env.LOCALAPPDATA,'PoliceAppBetaSchemaReviews');plainDir(base);const rel=path.relative(ROOT,base);checkpoint('OUTPUT_OUTSIDE_REPOSITORY',rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel));
 const bytes=Buffer.from(JSON.stringify(report,null,2)+'\n','utf8');checkpoint('OUTPUT_METADATA_BOUND',bytes.length<=12*1024*1024);
 const folder='beta-runtime-prerequisite-draft-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID(),dest=path.join(base,folder);fs.mkdirSync(dest);outputFolderCreated=true;const file='runtime-prerequisite-draft.review.json';fs.writeFileSync(path.join(dest,file),bytes,{flag:'wx',mode:0o600});
 const summary={kind:'BETA_RUNTIME_PREREQUISITE_DRAFT_COMPLETE',schemaVersion:1,helperRevision:1,file,bytes:bytes.length,sha256:hash(bytes),installReady:false,readyToApply:false,grantPlanApproved:false,applicationPrivilegePlanComplete:false,ancillaryReviewSha256:ANCILLARY_SHA,sessionReviewSha256:SESSION_SHA,readProposalsRetained:56,writeProposalsRetained:63,privateExecuteProposalsRetained:16,newPrerequisiteGrantProposals:4,controlColumns:8,staticWarningsRetained:26,priorAncillaryUnresolvedArgumentsRetained:66,scopeMetadataArgumentsSourceBound:1,otherAncillaryArgumentsNotResolved:report.otherAncillaryArgumentsNotResolvedByThisDraft.length,databaseConnected:false,sourceModified:false};fs.writeFileSync(path.join(dest,'review-summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('ScopeMetadataSqlLiteralConcatenationAndSingletonPredicate=SOURCE_VERIFIED_NOT_EXECUTED');console.log('RuntimeControlSelectColumns=8_EXACT_EXPLICIT_COLUMNS');console.log('InvokerGateControlColumns=7_COVERED_BY_SCOPE_READ_SET');console.log('OtherEffectiveSourceControlMentionModules='+report.controlReadSourceProof.otherEffectiveSourceControlMentions.length);for(const row of report.controlReadSourceProof.otherEffectiveSourceControlMentions)console.log('OtherControlMentionReviewRequired='+row.file);
 console.log('BasePrivateSchemaUsage=RETAINED_AS_UNAPPROVED_PROPOSAL');console.log('BaseControlTableSelect=COLUMN_SCOPED_DRAFT_ALTERNATIVE_NOT_LIVE_REVOKE');console.log('ExistingControlRuntimeReadPolicy=SOURCE_REQUIREMENT_RETAINED_NOT_APPLIED');
 for(const row of report.runtimePrerequisiteGrantProposals)console.log('PrerequisiteDraft='+row.id+' Recipient='+row.recipient+' Privilege='+row.privilege+' Target='+row.target+' Columns='+(row.columns.join(',')||'NOT_COLUMN_SCOPED')+' ReadyToApply=false');
 console.log('NewRuntimePrerequisiteGrantStatementsDrafted=4_REVIEW_DATA_ONLY');console.log('OriginalRead56Write63AndPrivateExecute16=UNCHANGED_UNAPPROVED');console.log('ExistingRoleDatabaseDefaultProposal=UNCHANGED_UNAPPLIED');console.log('OriginalStaticWarnings=26_RETAINED');console.log('PriorBoundedScanUnresolvedArgumentsRetained=66');console.log('ScopeMetadataArgumentBoundToPriorUnresolvedSite=1_SQL_TEXT_ONLY');console.log('OtherAncillaryArgumentsNotResolvedByThisDraft='+report.otherAncillaryArgumentsNotResolvedByThisDraft.length);
 console.log('NewPublicFunctionSequenceMembershipCreateTempOrControlWriteGrants=0');console.log('NewPoliciesRlsChangesRevokeOrDefaultPrivilegeStatements=0');
 console.log('ReviewFolderName='+folder);console.log('RuntimePrerequisiteDraftMetadataSHA256='+summary.sha256);console.log('BETA_RUNTIME_PREREQUISITE_DRAFT_PREPARED');console.log('AllGrantStatements=UNAPPROVED_REVIEW_DATA_NOT_EXECUTED');console.log('InheritedPublicRoleAndTableAcls=NOT_LIVE_AUDITED');console.log('CompleteApplicationGrantPlan=NOT_COMPLETED');console.log('SourceProbeOrPriorReviewFilesModified=false');console.log('NewLocalMetadataReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');console.log('DatabaseOrNetworkConnectionsRequested=false');console.log('EnvOrCertificateFilesRead=false');console.log('ApplicationPgDriverOrPriorHelperProgramsExecuted=false');console.log('GrantsRolesRlsOrSessionSettingsApplied=false');console.log('ActualRuntimeLoginBusinessAuthReplayTriggersAndConcurrency=NOT_TESTED');console.log('BetaDeploymentReady=false');
}
function main(){
 check(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_MODE_REQUIRED');console.log('BETA RUNTIME PREREQUISITE DRAFT: four unapplied connection/schema/control-column proposals; never an installer.');console.log('RuntimePrerequisiteDraftRevision=1_PINNED_ANCILLARY_AND_SCOPE_COLUMN_PROOF');
 stage='LOCAL_PARSER_BOUNDARY_TESTS';localRegressionTests();const b=review(),prior=loadPriorGrantReviews(b);stage='PINNED_PASSED_ANCILLARY_REVIEW';const ancillary=loadAncillary(b,prior);inputsSealed=true;console.log('ProtectedInputsSealedForRecheck='+protectedInputs.size);
 stage='TYPESCRIPT_LITERAL_AND_GRANT_REGRESSION_TESTS';const ts=require(path.join(ROOT,'Backend','node_modules','typescript','lib','typescript.js'));checkpoint('TYPESCRIPT_593',ts.version==='5.9.3');prerequisiteRegressionTests(ts);const report=preparePrerequisiteReport(ts,b,prior,ancillary);publishPrerequisiteReport(b,report);
}
try{main();}catch(e){process.exitCode=1;console.error('BETA_RUNTIME_PREREQUISITE_DRAFT_STOPPED');console.error('Stage='+stage);console.error('SafeIssue='+(e&&Object.prototype.hasOwnProperty.call(ISSUES,e.safeIssue)?e.safeIssue:'LOCAL_PERMISSION_REVIEW_REQUIRED'));if(checkpointCheck)console.error('CheckpointCheck='+checkpointCheck);if(sourceCheck&&/^[A-Za-z0-9_./-]+$/.test(sourceCheck))console.error('SourceCheck='+sourceCheck);console.error('ReviewFolderMayBeIncomplete='+outputFolderCreated);console.error('No permissions or active source changed. Do not repair hashes, broaden grants, install drafts or overwrite old reviews.');console.error('Share only status lines, not raw errors, credentials, source snippets or review JSON.');}
