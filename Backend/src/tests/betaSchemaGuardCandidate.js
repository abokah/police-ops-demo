// BETA SCHEMA GUARD CANDIDATE — LOCAL REVIEW COPIES ONLY.
// Save as Backend/src/tests/betaSchemaGuardCandidate.js.
// Syntax-check first; then run --prepare-review-only from the project root.
// No pg, dotenv, app import, password prompt, network, SQL execution or installer.
// Reads ONLY the previously exported SQL and summary; creates a NEW review folder
// under LOCALAPPDATA, OUTSIDE the repository. Never edits the original export,
// source migrations, application files, .env, roles or databases.
//
// Changes exactly ONE live local-database predicate in each named guard routine.
// Preserves every other byte of the public-schema dump, including old error text,
// version/actor/isolation/immutability checks, 67 table definitions, 79 triggers,
// and the intentionally still-test-only accident evidence namespace constraints.
// The two accident-photo guards use a capability that the new draft gate ALWAYS
// denies. Other photo tables get NO grants here; cloud photo I/O remains unbuilt.
//
// Output is a JSON REVIEW BUNDLE, NOT an executable .sql migration. The embedded
// SQL still needs coordinated provisioning, roles, explicit privileges, extension
// preparation and an approved rollback rehearsal. Do NOT extract/run it manually.
// Original pg_dump session settings and psql markers are preserved AS DATA, not
// approved for execution. No public-schema CREATE/owner/ACL policy is inferred.
// Definitions/comments can contain literal text: do not paste or share the bundle.
// Review folders inherit Windows access controls; ACL privacy is NOT audited.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {TextDecoder}=require('node:util');
const ROOT='C:\\Develop\\Police\\PoliceAppPhase1';
const SOURCE_FOLDER='source-schema-2026-12-03T20-45-25-107Z-cc8fb0ab-83c0-4386-9d49-ed68c566c67b';
const LOCAL_DATABASE='police_app_rebuild_012_test';
const GUARDS=Object.freeze({
  assert_accident_photo_edit_context:'PHOTO_METADATA',
  capture_citizen_report_admin_reply_update:'CORE',
  guard_accident_photo_submission:'PHOTO_METADATA',
  guard_citizen_credential_version:'CORE',
  guard_citizen_demo_registration_insert:'CORE',
  guard_citizen_password_intent_insert:'CORE',
  guard_citizen_password_intent_transition:'CORE',
  guard_citizen_profile_receipt_insert:'CORE',
  guard_citizen_report_thread_insert:'CORE',
  guard_citizen_report_thread_message_insert:'CORE',
  guard_citizen_update_event_insert:'CORE',
  guard_citizen_update_seen_insert:'CORE',
  guard_vehicle_demo_insert:'CORE'
});
const ISSUES=new Set(['EXPLICIT_REVIEW_MODE_REQUIRED','LOCAL_PATH_REVIEW_REQUIRED',
  'INPUT_FILE_REVIEW_REQUIRED','INPUT_CHANGED_DURING_READ','SOURCE_SNAPSHOT_MISMATCH',
  'SQL_LEXICAL_REVIEW_REQUIRED','SOURCE_GUARD_REVIEW_REQUIRED','INVENTORY_MISMATCH',
  'PATCH_PRESERVATION_FAILED','SELF_TEST_FAILED','OUTPUT_PATH_REVIEW_REQUIRED']);
let stage='INPUT',reviewFolderCreated=false;
const sha=value=>createHash('sha256').update(value).digest('hex');
function need(ok,issue){if(!ok){const e=new Error('REVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function plainAncestors(filename,allowMissing=false){
  let cursor=path.resolve(filename);
  for(;;){
    try{const s=fs.lstatSync(cursor);need(!s.isSymbolicLink(),'LOCAL_PATH_REVIEW_REQUIRED');}
    catch(e){if(!allowMissing||!e||e.code!=='ENOENT')throw e;}
    const parent=path.dirname(cursor);if(parent===cursor)break;cursor=parent;
  }
}
function readBounded(filename,max){
  plainAncestors(filename);let fd;
  try{
    const named=fs.lstatSync(filename);
    need(named.isFile()&&named.size>0&&named.size<=max,'INPUT_FILE_REVIEW_REQUIRED');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'INPUT_CHANGED_DURING_READ');
    const buf=Buffer.alloc(max+1);let used=0;
    while(used<buf.length){const n=fs.readSync(fd,buf,used,buf.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'INPUT_CHANGED_DURING_READ');
    return Buffer.from(buf.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
// Conservative delimiter/token scanner, NOT a full PostgreSQL/PLpgSQL parser.
// Comments, quoted identifiers, strings and dollar strings remain opaque.
function tokens(sql){
  const out=[];let i=0;
  const push=(kind,start,end,extra={})=>out.push({kind,start,end,text:sql.slice(start,end),...extra});
  while(i<sql.length){
    const c=sql[i],n=sql[i+1];
    if(/\s/.test(c)){i++;continue;}
    if(c==='-'&&n==='-'){const end=sql.indexOf('\n',i+2);i=end<0?sql.length:end+1;continue;}
    if(c==='/'&&n==='*'){
      let depth=1;i+=2;
      while(i<sql.length&&depth){
        if(sql.slice(i,i+2)==='/*'){depth++;i+=2;}
        else if(sql.slice(i,i+2)==='*/'){depth--;i+=2;}else i++;
      }
      need(depth===0,'SQL_LEXICAL_REVIEW_REQUIRED');continue;
    }
    if(c==="'"||c==='"'){
      const start=i,quote=c;
      const escaped=quote==="'"&&/[Ee]/.test(sql[i-1]||'')&&!/[A-Za-z0-9_$]/.test(sql[i-2]||'');
      let closed=false;i++;
      while(i<sql.length){
        if(escaped&&sql[i]==='\\'){i+=2;continue;}
        if(sql[i]===quote&&sql[i+1]===quote){i+=2;continue;}
        if(sql[i]===quote){i++;closed=true;break;}i++;
      }
      need(closed,'SQL_LEXICAL_REVIEW_REQUIRED');push(quote==="'"?'string':'identifier',start,i);continue;
    }
    if(c==='$'){
      const found=/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if(found){
        const start=i,tag=found[0],innerStart=i+tag.length,innerEnd=sql.indexOf(tag,innerStart);
        need(innerEnd>=0,'SQL_LEXICAL_REVIEW_REQUIRED');i=innerEnd+tag.length;
        push('dollar',start,i,{innerStart,innerEnd,tag});continue;
      }
    }
    if(/[A-Za-z_]/.test(c)){
      const start=i++;while(i<sql.length&&/[A-Za-z0-9_$]/.test(sql[i]))i++;
      push('word',start,i);continue;
    }
    const start=i;
    if(['<>','!=','<=','>=','::',':=','=>','||'].includes(sql.slice(i,i+2)))i+=2;else i++;
    push('symbol',start,i);
  }
  return out;
}
function statements(sql){
  const all=tokens(sql),out=[];let begin=0;
  for(let i=0;i<all.length;i++)if(all[i].kind==='symbol'&&all[i].text===';'){
    need(i>=begin,'SQL_LEXICAL_REVIEW_REQUIRED');
    out.push({start:all[begin].start,end:all[i].end,text:sql.slice(all[begin].start,all[i].end),tokens:all.slice(begin,i+1)});
    begin=i+1;
  }
  need(begin===all.length,'SQL_LEXICAL_REVIEW_REQUIRED');return out;
}
function livePredicate(body){
  const ts=tokens(body),hits=[];
  for(let i=0;i+4<ts.length;i++){
    const a=ts[i],tail=ts.slice(i,i+5);
    if(a.kind==='word'&&a.text==='current_database'&&tail[1].text==='('&&tail[2].text===')'
      &&tail[3].text==='<>'&&tail[4].kind==='string'&&tail[4].text==="'police_app_rebuild_012_test'"){
      need(!ts[i-1]||ts[i-1].text!=='.','SOURCE_GUARD_REVIEW_REQUIRED');
      const raw=body.slice(a.start,tail[4].end);
      need(/^current_database\s*\(\s*\)\s*<>\s*'police_app_rebuild_012_test'$/.test(raw),'SOURCE_GUARD_REVIEW_REQUIRED');
      hits.push({start:a.start,end:tail[4].end,text:raw});
    }
  }
  need(hits.length===1&&ts.filter(t=>t.kind==='word'&&t.text==='current_database').length===1,'SOURCE_GUARD_REVIEW_REQUIRED');
  return hits[0];
}
function maskPsql(sql){
  const re=/^\\(restrict|unrestrict)[ \t]+([A-Za-z0-9]+)[ \t]*\r?$/gm;
  const found=[...sql.matchAll(re)];
  need(found.length===2&&found[0][1]==='restrict'&&found[1][1]==='unrestrict'&&found[0][2]===found[1][2]
    &&found[0].index<sql.indexOf('CREATE FUNCTION public.'),'SOURCE_SNAPSHOT_MISMATCH');
  // Mask rather than delete: original UTF-16 offsets stay valid for exact edits.
  return sql.replace(re,value=>' '.repeat(value.length));
}
function inventory(sql){
  const list=statements(maskPsql(sql)),functions=new Map(),tables=new Map(),triggers=[];
  for(const s of list){let m;
    if((m=/^CREATE FUNCTION public\.([a-z_][a-z0-9_]*)\(/.exec(s.text))){need(!functions.has(m[1]),'INVENTORY_MISMATCH');functions.set(m[1],s);}
    else if((m=/^CREATE TABLE public\.([a-z_][a-z0-9_]*)\s*\(/.exec(s.text))){need(!tables.has(m[1]),'INVENTORY_MISMATCH');tables.set(m[1],s);}
    else if(/^CREATE (?:CONSTRAINT )?TRIGGER\s/.test(s.text))triggers.push(s.text);
  }
  need(functions.size===50&&tables.size===67&&triggers.length===79,'INVENTORY_MISMATCH');
  return {list,functions,tables,triggers};
}
function functionPatch(name,s,capability){
  const bodies=s.tokens.filter((t,i)=>t.kind==='dollar'&&i>0&&s.tokens[i-1].text==='AS');
  need(bodies.length===1&&/\bLANGUAGE plpgsql\b/.test(s.text)
    &&!/\bSECURITY DEFINER\b/.test(s.text),'SOURCE_GUARD_REVIEW_REQUIRED');
  const body=bodies[0];
  const rawBody=s.text.slice(body.innerStart-s.start,body.innerEnd-s.start);
  const found=livePredicate(rawBody);
  const start=body.innerStart+found.start,end=body.innerStart+found.end;
  return {routine:name,capability,sourceStartUtf16:start,sourceEndUtf16:end,
    originalPredicate:found.text,replacementPredicate:"NOT private_beta.runtime_context_valid('"+capability+"')",
    originalFunctionSha256:sha(s.text)};
}
function applyPatches(source,patches){
  const sorted=[...patches].sort((a,b)=>a.sourceStartUtf16-b.sourceStartUtf16);
  let result='',cursor=0;
  for(const p of sorted){
    need(p.sourceStartUtf16>=cursor&&source.slice(p.sourceStartUtf16,p.sourceEndUtf16)===p.originalPredicate,'PATCH_PRESERVATION_FAILED');
    result+=source.slice(cursor,p.sourceStartUtf16);
    p.candidateStartUtf16=result.length;result+=p.replacementPredicate;p.candidateEndUtf16=result.length;
    cursor=p.sourceEndUtf16;
  }
  result+=source.slice(cursor);
  let restored=result;
  for(const p of [...sorted].reverse()){
    need(restored.slice(p.candidateStartUtf16,p.candidateEndUtf16)===p.replacementPredicate,'PATCH_PRESERVATION_FAILED');
    restored=restored.slice(0,p.candidateStartUtf16)+p.originalPredicate+restored.slice(p.candidateEndUtf16);
  }
  need(restored===source,'PATCH_PRESERVATION_FAILED');
  return result;
}
function selfTests(){
  let count=0;
  const test=work=>{work();count++;};
  const raw="current_database()<>'police_app_rebuild_012_test'";
  const assert=value=>need(value,'SELF_TEST_FAILED');
  const refuse=work=>{let e;try{work();}catch(caught){e=caught;}assert(e&&ISSUES.has(e.safeIssue));};
  test(()=>assert(livePredicate("-- "+raw+"\nIF "+raw+" THEN NULL; END IF;").text===raw));
  test(()=>assert(livePredicate("/* outer /* "+raw+" */ comment */ IF "+raw+" THEN NULL; END IF;").text===raw));
  test(()=>assert(livePredicate("PERFORM 'current_database()<>''police_app_rebuild_012_test'''; IF "+raw+" THEN NULL; END IF;").text===raw));
  test(()=>assert(livePredicate("PERFORM $fixture$"+raw+"$fixture$; IF "+raw+" THEN NULL; END IF;").text===raw));
  test(()=>refuse(()=>livePredicate("PERFORM 'current_database()<>''police_app_rebuild_012_test''';")));
  test(()=>refuse(()=>livePredicate('IF '+raw+' OR '+raw+' THEN NULL; END IF;')));
  test(()=>assert(statements('CREATE FUNCTION public.x() RETURNS void LANGUAGE plpgsql AS $$BEGIN PERFORM 1; END$$; SELECT 1;').length===2));
  test(()=>refuse(()=>tokens("SELECT 'unclosed")));
  test(()=>{
    const source='IF '+raw+" OR current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'keep original'; END IF;";
    const p=livePredicate(source),patched=applyPatches(source,[{sourceStartUtf16:p.start,sourceEndUtf16:p.end,originalPredicate:p.text,replacementPredicate:"NOT private_beta.runtime_context_valid('CORE')"}]);
    assert(patched.endsWith(source.slice(p.end)));
  });
  test(()=>assert(Object.values(GUARDS).filter(v=>v==='PHOTO_METADATA').length===2&&Object.values(GUARDS).filter(v=>v==='CORE').length===11));
  return count;
}
function draftGateSql(id){
  need(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id),'PATCH_PRESERVATION_FAILED');
  return `-- DRAFT ONLY: embedded review data, NOT authorized for SQL execution.
-- Requires separately reviewed private controls, privileges and transaction setup.
-- UUID is an environment binding, NOT a secret or actor authorization.
-- Current role is checked here. Actual authenticated runtime session identity is
-- independently checked by the backend; an admin SET ROLE test cannot prove login.
CREATE FUNCTION private_beta.runtime_context_valid(p_capability text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $beta_scope$
 SELECT COALESCE(
   current_database()='postgres'
   AND current_user='police_beta_runtime'
   AND p_capability='CORE'
   AND (
     SELECT count(*)=1 AND COALESCE(bool_and(
       d.singleton IS TRUE
       AND d.deployment_id='${id}'::uuid
       AND d.deployment_scope='PRIVATE_SYNTHETIC_BETA'
       AND d.schema_version=1
       AND d.synthetic_data_only IS TRUE
       AND d.enabled IS TRUE
       AND d.photos_enabled IS FALSE
     ),false)
     FROM private_beta.deployment_context d
   ),false);
$beta_scope$;
ALTER FUNCTION private_beta.runtime_context_valid(text) OWNER TO police_beta_owner;
REVOKE ALL ON FUNCTION private_beta.runtime_context_valid(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private_beta.runtime_context_valid(text) TO police_beta_runtime;
-- PHOTO_METADATA and every unknown/NULL capability return false or raise a
-- permission/dependency error. They never grant photo operations.
`;
}
function prepare(){
  need(process.platform==='win32'&&process.argv.length===3&&process.argv[2]==='--prepare-review-only','EXPLICIT_REVIEW_MODE_REQUIRED');
  console.log('BETA SCHEMA GUARD CANDIDATE: local review creation only.');
  stage='SELF_TESTS';const tests=selfTests();console.log('LocalScannerAndPreservationSelfTests='+tests+' PASS');
  stage='SOURCE_SNAPSHOT';
  const appData=process.env.LOCALAPPDATA;
  need(typeof appData==='string'&&/^[A-Za-z]:[\\/]/.test(appData),'LOCAL_PATH_REVIEW_REQUIRED');
  const reviewRoot=path.join(appData,'PoliceAppBetaSchemaReviews'),folder=path.join(reviewRoot,SOURCE_FOLDER);
  const sqlPath=path.join(folder,'local-public-schema-review.sql'),summaryPath=path.join(folder,'review-summary.json');
  const bytes=readBounded(sqlPath,1024*1024),summaryBytes=readBounded(summaryPath,1024*1024);
  const summary=JSON.parse(decode(summaryBytes)),source=decode(bytes);
  need(Buffer.from(source,'utf8').equals(bytes)&&bytes.length===266433
    &&summary.sourceDatabase===LOCAL_DATABASE&&summary.tableCount===67&&summary.matchingGuardRoutineCount===13
    &&summary.schemaOnly===true&&summary.ownersAndPrivilegesOmitted===true&&summary.installReady===false
    &&summary.fileName==='local-public-schema-review.sql'&&summary.fileBytes===bytes.length
    &&/^[0-9a-f]{64}$/.test(summary.fileSha256)&&sha(bytes)===summary.fileSha256,'SOURCE_SNAPSHOT_MISMATCH');
  const original=inventory(source);
  need(Array.isArray(summary.tables)&&JSON.stringify([...original.tables.keys()].sort())===JSON.stringify([...summary.tables].sort()),'SOURCE_SNAPSHOT_MISMATCH');
  stage='THIRTEEN_PREDICATE_PATCHES';
  const patches=[];
  for(const [name,s]of original.functions){
    if(Object.prototype.hasOwnProperty.call(GUARDS,name))patches.push(functionPatch(name,s,GUARDS[name]));
    else need(!/police_app_rebuild_012_test|ISOLATED_TEST|current_database/i.test(s.text),'SOURCE_GUARD_REVIEW_REQUIRED');
  }
  need(patches.length===13&&Object.keys(GUARDS).every(name=>original.functions.has(name)),'INVENTORY_MISMATCH');
  const candidateSql=applyPatches(source,patches),candidate=inventory(candidateSql);
  stage='INDEPENDENT_PRESERVATION_CHECKS';let unchanged=0;
  for(const [name,s]of original.functions){
    const next=candidate.functions.get(name);need(next,'PATCH_PRESERVATION_FAILED');
    const patch=patches.find(p=>p.routine===name);
    if(!patch){need(s.text===next.text,'PATCH_PRESERVATION_FAILED');unchanged++;}
    else{
      const offset=patch.sourceStartUtf16-s.start,end=patch.sourceEndUtf16-s.start;
      need(next.text===s.text.slice(0,offset)+patch.replacementPredicate+s.text.slice(end),'PATCH_PRESERVATION_FAILED');
      patch.candidateFunctionSha256=sha(next.text);patch.outsidePredicateUnchanged=true;
    }
  }
  for(const [name,s]of original.tables)need(candidate.tables.get(name)?.text===s.text,'PATCH_PRESERVATION_FAILED');
  need(unchanged===37&&JSON.stringify(candidate.triggers)===JSON.stringify(original.triggers),'PATCH_PRESERVATION_FAILED');
  need(original.list.length===candidate.list.length&&original.list.every((s,i)=>
    s.text===candidate.list[i].text||patches.some(p=>original.functions.get(p.routine)===s)),'PATCH_PRESERVATION_FAILED');
  const namespace=original.tables.get('accident_evidence_storage_namespace');
  need(namespace&&namespace.text.includes("'police_app_rebuild_012_test'")&&namespace.text.includes("'ISOLATED_TEST'"),'PATCH_PRESERVATION_FAILED');
  const deploymentId=randomUUID(),gateSql=draftGateSql(deploymentId);
  const bundle={kind:'BETA_SCHEMA_GUARD_CANDIDATE_REVIEW_ONLY',schemaVersion:1,installReady:false,
    sourceFolder:SOURCE_FOLDER,sourceSha256:sha(bytes),sourceBytes:bytes.length,
    sourceSchemaOnly:true,sourceOwnersAndPrivilegesOmitted:true,
    proposedDeploymentId:deploymentId,deploymentScope:'PRIVATE_SYNTHETIC_BETA',
    intendedOwnerRole:'police_beta_owner',intendedRuntimeRole:'police_beta_runtime',
    sourcePublicFunctionCount:50,changedGuardRoutineCount:13,unchangedPublicFunctionCount:37,
    unchangedPublicTableDefinitionCount:67,unchangedTriggerDefinitionCount:79,
    exactNonPredicateSourcePreservationVerified:true,patches,
    candidatePublicSchemaSql:candidateSql,draftPrivateDeploymentGateSql:gateSql,
    photoPolicy:{photoMetadataCapability:'ALWAYS_DENIED',existingEvidenceNamespaceChecks:'UNCHANGED_TEST_ONLY',
      cloudAdapter:'NOT_IMPLEMENTED',runtimePhotoTableGrants:'NONE_PROVIDED',
      photoTablesRequiringExplicitDeniedAccessUntilReviewed:['accident_evidence_storage_namespace',
        'incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions',
        'citizen_report_attachments','citizen_report_attachment_bytes']},
    prerequisites:['separately reviewed private control schema/table and fresh binding provisioned by owner',
      'one control record, default disabled; no copied local namespace or enabled-photo flag',
      'restricted runtime login, explicit privileges, default ACL and search-path review',
      'install required extensions without relying on search paths or provider default grants',
      'remove only reviewed dump session/psql/public-schema wrappers in an approved executor',
      'no automatic public schema creation, existing-schema replacement, account/data copying or cleanup',
      'retain all actor/role/version/isolation/immutability predicates outside the 13 exact patches',
      'original error text is unchanged and may still describe isolated-test scope; review separately',
      'rollback-only PostgreSQL syntax/definition and positive/negative policy tests still required',
      'actual restricted-role login, coordinated remaining backend changes and application tests',
      'no installation approval or release readiness is implied'],
    createdAt:new Date().toISOString()};
  const encoded=Buffer.from(JSON.stringify(bundle,null,2)+'\n','utf8');
  stage='NEW_LOCAL_REVIEW_FOLDER';plainAncestors(reviewRoot,true);
  need(fs.lstatSync(reviewRoot).isDirectory(),'OUTPUT_PATH_REVIEW_REQUIRED');
  const relative=path.win32.relative(ROOT,reviewRoot);
  need(relative==='..'||relative.startsWith('..\\')||path.win32.isAbsolute(relative),'OUTPUT_PATH_REVIEW_REQUIRED');
  const name='beta-guard-candidate-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
  const destination=path.join(reviewRoot,name);fs.mkdirSync(destination);reviewFolderCreated=true;
  fs.writeFileSync(path.join(destination,'beta-schema-candidate.review.json'),encoded,{flag:'wx',mode:0o600});
  need(sha(readBounded(sqlPath,1024*1024))===sha(bytes)
    &&sha(readBounded(summaryPath,1024*1024))===sha(summaryBytes),'INPUT_CHANGED_DURING_READ');
  const report={kind:'BETA_SCHEMA_GUARD_CANDIDATE_COMPLETED_REVIEW_ONLY',schemaVersion:1,installReady:false,
    sourceFolder:SOURCE_FOLDER,sourceSha256:sha(bytes),sourceBytes:bytes.length,
    candidateFile:'beta-schema-candidate.review.json',candidateBytes:encoded.length,candidateSha256:sha(encoded),
    proposedDeploymentId:deploymentId,guardRoutineCount:13,coreGuardCount:11,deniedPhotoGuardCount:2,
    unchangedFunctionCount:37,unchangedTableDefinitionCount:67,unchangedTriggerCount:79,
    nonPredicateSourcePreservationVerified:true,originalInputsRecheckedUnchanged:true,
    sqlExecuted:false,databaseConnected:false,envReadOrModified:false,originalSourcesModified:false,
    databaseValidation:'NOT_RUN',aclPrivacyAudited:false};
  // Summary is written LAST. A folder without it is incomplete: do not reuse it.
  fs.writeFileSync(path.join(destination,'review-summary.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('SourceSnapshotHashAndInventories=PASS');
  console.log('ChangedDeploymentPredicates=13');console.log('CoreGuardPredicates=11');
  console.log('AlwaysDeniedAccidentPhotoGuardPredicates=2');
  console.log('AllOtherPublicDumpBytesPreserved=PASS');
  console.log('UnchangedPublicFunctions=37');console.log('UnchangedTableDefinitions=67');
  console.log('UnchangedTriggerDefinitions=79');console.log('OriginalEvidenceNamespaceConstraints=UNCHANGED_TEST_ONLY');
  console.log('OriginalInputsRecheckedUnchanged=PASS');
  console.log('ReviewFolderName='+name);
  console.log('SourceSnapshotSHA256='+report.sourceSha256);
  console.log('CandidateReviewBundleSHA256='+report.candidateSha256);
  console.log('BETA_SCHEMA_GUARD_CANDIDATE_PREPARED_FOR_REVIEW');
  console.log('SqlOrApplicationCodeExecuted=false');console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('SourceSnapshotMigrationsAndEnvModified=false');console.log('EnvOrCertificateFilesRead=false');
  console.log('NewLocalReviewFiles=2');console.log('LocalReviewAclPrivacy=NOT_AUDITED');
  console.log('DatabaseValidation=NOT_RUN');console.log('RolesGuardsOrSchemaInstalled=false');
  console.log('BetaDeploymentReady=false');
}
try{prepare();}catch(e){
  process.exitCode=1;console.error('BETA_SCHEMA_GUARD_CANDIDATE_STOPPED');
  console.error('Stage='+stage);
  console.error('SafeIssue='+(e&&ISSUES.has(e.safeIssue)?e.safeIssue:'LOCAL_REVIEW_REQUIRED'));
  console.error('ReviewFolderMayBeIncomplete='+reviewFolderCreated);
  console.error('No SQL or application code was executed. Do not repair checks, extract/run SQL, or overwrite the original export.');
  console.error('Share only these status lines, not raw errors, .env or review bundle contents.');
}
