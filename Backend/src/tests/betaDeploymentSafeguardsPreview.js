// BETA DEPLOYMENT SAFEGUARDS — PREVIEW ONLY, NOT AN INSTALLER.
// Save as Backend/src/tests/betaDeploymentSafeguardsPreview.js.
// First syntax-check; then run with --preview-only from the project root.
// Revision 2 also supports --compile-drafts-no-emit: loads ONLY the existing
// local TypeScript 4.5-6.x compiler, overlays the three draft modules IN MEMORY,
// checks the unmodified backend baseline and then the draft-overlay backend.
// Never calls program.emit; compiler writes are refused. No packages installed.
// No environment/certificate files are read. No-emit mode executes no drafts.
// Revision 3: --mock-drafts-no-io executes ONLY the embedded trusted draft code
// with fake environment, query client, filesystem, certificate parser and Pool.
// It loads no application modules, real dotenv or real pg; it changes no env.
// Fake CA parsing is NOT cryptographic/TLS verification; SQL/privileges are NOT
// tested against PostgreSQL. Node VM is NOT a security sandbox for hostile code.
// Preview mode uses built-in modules only; compile/mock modes load TypeScript.
// Does NOT read .env/certificates, request a password, connect to a database,
// write ANY files, edit the repository, create roles, adapt SQL, or run tests
// against saved accounts. No --apply mode exists.
//
// Embedded DRAFTS: db.ts, deploymentScope.ts, syntheticBackupGate.ts.
// These are review material, NOT ready-to-install replacements.
// The private deployment context, restricted role, privileges, SQL guards,
// startup probe, other 21 matched files, and photo adapter are NOT installed.
// Do NOT manually extract/install these drafts to work around that boundary.
// Local plaintext transport is limited to the exact loopback TEST database.
// Beta transport requires explicit CA/hostname validation and a restricted role.
// A deployment UUID is a binding label, NOT a secret or user authorization.
// Privileged owners can change/bypass controls; no protection against them is claimed.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const ROOT = 'C:\\Develop\\Police\\PoliceAppPhase1';
const REVIEWED_DB = String.raw`import { Pool } from 'pg';
import { env } from './env';

export const db = new Pool({
  connectionString: env.DATABASE_URL
});`;
const READY_SQL = "SELECT current_database() AS name,to_regclass('public.backup_request_submissions') IS NOT NULL AS receipts,to_regclass('public.dispatch_request_alerts') IS NOT NULL AS alerts,EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.backup_requests') AND t.tgname='backup_request_dispatch_alert' AND t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('public.capture_dispatch_request_alert()')) AS trigger_ready";
const ADMIN_SQL = 'SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE';
const REVIEWED_GATE = String.raw`// SYNTHETIC_BACKUP_TEST_MVP_V1. Call inside the SAME transaction as use.
import type { PoolClient } from 'pg';
export class SyntheticBackupGateError extends Error{constructor(public status:403|503,message:string){super(message);this.name='SyntheticBackupGateError';}}
export async function assertSyntheticBackupScope(c:PoolClient,officerId:string){
 if(process.env.ENABLE_SYNTHETIC_BACKUP_TESTS!=='ISOLATED_TEST_ONLY')throw new SyntheticBackupGateError(503,'Synthetic backup testing is disabled.');
 await c.query("SET LOCAL statement_timeout='8s'");await c.query("SET LOCAL lock_timeout='3s'");
 const s=await c.query("SELECT current_database() AS name,to_regclass('public.backup_request_submissions') IS NOT NULL AS receipts,to_regclass('public.dispatch_request_alerts') IS NOT NULL AS alerts,EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.backup_requests') AND t.tgname='backup_request_dispatch_alert' AND t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('public.capture_dispatch_request_alert()')) AS trigger_ready");
 if(s.rows.length!==1||s.rows[0].name!=='police_app_rebuild_012_test'||s.rows[0].receipts!==true||s.rows[0].alerts!==true||s.rows[0].trigger_ready!==true)throw new SyntheticBackupGateError(503,'Synthetic testing requires the isolated test database, backup receipts and migration 017.');
 const actor=await c.query('SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE',[officerId,'ADMIN']);
 if(actor.rows.length!==1)throw new SyntheticBackupGateError(403,'Current admin authorization required.');
}`;
const DRAFTS = new Map();
DRAFTS.set('Backend/src/config/db.ts', String.raw`// DRAFT ONLY. Not approved for installation.
// Requires separately provisioned controls/privileges and coordinated callers.
import { Pool } from 'pg';
import { reviewedDeploymentPoolOptions } from '../services/deploymentScope';
export const db = new Pool(reviewedDeploymentPoolOptions());
`);
DRAFTS.set('Backend/src/services/deploymentScope.ts', String.raw`// DRAFT ONLY. No live probe merely from importing this module.
// The database context relation DOES NOT EXIST yet. No fallback on beta failure.
// This context does NOT replace actor, active-account, ownership or version checks.
// Call assertDeploymentScope with the SAME PoolClient inside the caller's existing
// transaction, BEFORE replay/record access. This helper never begins/commits it.
// Startup identity/grant/trigger attestation and database-side guards remain TODO.
import type { PoolClient, PoolConfig } from 'pg';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { X509Certificate } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { env } from '../config/env';

const LOCAL_DATABASE = 'police_app_rebuild_012_test';
const BETA_HOST = 'aws-0-eu-west-1.pooler.supabase.com';
const BETA_PROJECT = 'kkqorffwefdbyoxsptpq';
const BETA_RUNTIME_ROLE = 'police_beta_runtime'; // PROPOSED, not created.
const BETA_SCOPE = 'PRIVATE_SYNTHETIC_BETA';
type Mode = 'LOCAL_TEST' | 'PRIVATE_SYNTHETIC_BETA';
export type DeploymentScope = Readonly<{
  mode: Mode; databaseName: string; backupTestsEnabled: boolean;
  photosEnabled: false;
}>;
export class DeploymentScopeFailure extends Error {
  readonly status = 503;
  constructor() { super('Reviewed deployment scope is unavailable.'); this.name='DeploymentScopeFailure'; }
}
function need(value: unknown): asserts value {
  if (!value) throw new DeploymentScopeFailure();
}
export function deploymentMode(): Mode {
  const value=process.env.POLICE_DEPLOYMENT_MODE;
  if (value===undefined || value==='' || value==='LOCAL_TEST') return 'LOCAL_TEST';
  need(value===BETA_SCOPE);
  return BETA_SCOPE;
}
function expectedDeploymentId(): string {
  const value=process.env.POLICE_BETA_DEPLOYMENT_ID;
  need(typeof value==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value));
  return value;
}
function betaCA(): Buffer {
  let fd: number | undefined;
  try {
    const filename=process.env.POLICE_BETA_CA_FILE;
    need(typeof filename==='string' && path.isAbsolute(filename));
    const named=fs.lstatSync(filename);
    need(named.isFile() && !named.isSymbolicLink() && named.size>0 && named.size<=65536);
    fd=fs.openSync(filename,'r');
    const opened=fs.fstatSync(fd);
    need(opened.isFile() && opened.dev===named.dev && opened.ino===named.ino && opened.size===named.size);
    const buffer=Buffer.alloc(65537); let used=0;
    while(used<buffer.length) {
      const n=fs.readSync(fd,buffer,used,buffer.length-used,null);
      if(n===0)break;
      used+=n;
    }
    const after=fs.fstatSync(fd);
    need(used===opened.size && used<=65536 && after.size===opened.size && after.mtimeMs===opened.mtimeMs);
    const bytes=Buffer.from(buffer.subarray(0,used));
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
    need(/^-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----$/.test(text)
      && (text.match(/-----BEGIN CERTIFICATE-----/g)||[]).length===1 && !text.includes('PRIVATE KEY'));
    const ca=new X509Certificate(text), now=Date.now();
    need(ca.ca && now>=Date.parse(ca.validFrom) && now<=Date.parse(ca.validTo));
    return bytes;
  } catch { throw new DeploymentScopeFailure(); }
  finally { if(fd!==undefined)fs.closeSync(fd); }
}
export function reviewedDeploymentPoolOptions(): PoolConfig {
  try {
    const mode=deploymentMode(), uri=new URL(env.DATABASE_URL);
    need(['postgres:','postgresql:'].includes(uri.protocol) && uri.username && uri.password
      && !uri.search && !uri.hash);
    const database=decodeURIComponent(uri.pathname).slice(1);
    const user=decodeURIComponent(uri.username), password=decodeURIComponent(uri.password);
    const hostname=uri.hostname.toLowerCase();
    const port=uri.port ? Number(uri.port) : 5432;
    need(database && user && password && Number.isInteger(port) && port>=1 && port<=65535);
    const base: PoolConfig={database,user,password,port,connectionTimeoutMillis:15000};
    if(mode==='LOCAL_TEST') {
      need(['localhost','127.0.0.1','[::1]','::1'].includes(hostname) && database===LOCAL_DATABASE);
      // This is NOT a generic plaintext/remote fallback; beta URLs fail here.
      return {...base,host:hostname.replace(/^\[|\]$/g,''),ssl:false};
    }
    need(process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0');
    need(hostname===BETA_HOST && port===5432 && database==='postgres'
      && user===BETA_RUNTIME_ROLE+'.'+BETA_PROJECT);
    expectedDeploymentId();
    need(typeof env.JWT_SECRET==='string' && Buffer.byteLength(env.JWT_SECRET,'utf8')>=32
      && env.JWT_SECRET!=='change-me-in-production');
    // Explicit fields avoid URI SSL parameters replacing the verified SSL object.
    return {...base,host:BETA_HOST,max:5,
      ssl:{ca:betaCA(),rejectUnauthorized:true,servername:BETA_HOST},
      application_name:'police-private-synthetic-beta'};
  } catch { throw new DeploymentScopeFailure(); }
}
export async function assertDeploymentScope(c: PoolClient): Promise<DeploymentScope> {
  try {
    const mode=deploymentMode();
    if(mode==='LOCAL_TEST') {
      const q=await c.query('SELECT current_database() AS database_name');
      need(q.rows.length===1 && q.rows[0]?.database_name===LOCAL_DATABASE);
      return {mode,databaseName:LOCAL_DATABASE,backupTestsEnabled:false,photosEnabled:false};
    }
    // Table must be in an owner-controlled schema with SELECT-only runtime
    // access, no PUBLIC/anon/authenticated access, and no runtime CREATE rights.
    // A client-set session variable, mobile flag or request ID is not accepted.
    const q=await c.query(
      'SELECT current_database() AS database_name,current_user::text AS runtime_role,'+
      'session_user::text AS session_role,deployment_id::text,deployment_scope,'+
      'schema_version,synthetic_data_only,enabled,backup_tests_enabled,photos_enabled '+
      'FROM private_beta.deployment_context WHERE singleton IS TRUE'
    );
    const r=q.rows[0];
    need(q.rows.length===1 && r.database_name==='postgres'
      && r.runtime_role===BETA_RUNTIME_ROLE && r.session_role===BETA_RUNTIME_ROLE
      && r.deployment_id===expectedDeploymentId() && r.deployment_scope===BETA_SCOPE
      && r.schema_version===1 && r.synthetic_data_only===true && r.enabled===true
      && typeof r.backup_tests_enabled==='boolean' && r.photos_enabled===false);
    return {mode,databaseName:'postgres',backupTestsEnabled:r.backup_tests_enabled,photosEnabled:false};
  } catch { throw new DeploymentScopeFailure(); }
}
`);
DRAFTS.set('Backend/src/services/syntheticBackupGate.ts', String.raw`// DRAFT ONLY. Requires separately reviewed database controls/privileges.
// Preserve SAME-client/SAME-transaction authorization BEFORE replay or writes.
import type { PoolClient } from 'pg';
import { assertDeploymentScope,deploymentMode } from './deploymentScope';
export class SyntheticBackupGateError extends Error{constructor(public status:403|503,message:string){super(message);this.name='SyntheticBackupGateError';}}
export async function assertSyntheticBackupScope(c:PoolClient,officerId:string){
 let mode:ReturnType<typeof deploymentMode>;
 try {mode=deploymentMode();}catch {throw new SyntheticBackupGateError(503,'Synthetic backup testing is disabled.');}
 const flag=mode==='LOCAL_TEST'?'ISOLATED_TEST_ONLY':'PRIVATE_SYNTHETIC_BETA_ONLY';
 if(process.env.ENABLE_SYNTHETIC_BACKUP_TESTS!==flag)throw new SyntheticBackupGateError(503,'Synthetic backup testing is disabled.');
 await c.query("SET LOCAL statement_timeout='8s'");await c.query("SET LOCAL lock_timeout='3s'");
 let scope:Awaited<ReturnType<typeof assertDeploymentScope>>;
 try {scope=await assertDeploymentScope(c);}catch {throw new SyntheticBackupGateError(503,'Reviewed deployment scope is unavailable.');}
 if(scope.mode==='PRIVATE_SYNTHETIC_BETA'&&!scope.backupTestsEnabled)throw new SyntheticBackupGateError(503,'Synthetic backup testing is disabled.');
 const s=await c.query("SELECT current_database() AS name,to_regclass('public.backup_request_submissions') IS NOT NULL AS receipts,to_regclass('public.dispatch_request_alerts') IS NOT NULL AS alerts,EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass('public.backup_requests') AND t.tgname='backup_request_dispatch_alert' AND t.tgenabled='O' AND NOT t.tgisinternal AND t.tgfoid=to_regprocedure('public.capture_dispatch_request_alert()')) AS trigger_ready");
 if(s.rows.length!==1||s.rows[0].name!==scope.databaseName||s.rows[0].receipts!==true||s.rows[0].alerts!==true||s.rows[0].trigger_ready!==true)throw new SyntheticBackupGateError(503,'Synthetic testing requires the reviewed deployment, backup receipts and migration 017.');
 const actor=await c.query('SELECT id FROM public.officers WHERE id=$1::uuid AND role=$2 FOR SHARE',[officerId,'ADMIN']);
 if(actor.rows.length!==1)throw new SyntheticBackupGateError(403,'Current admin authorization required.');
}
`);
// Design contract ONLY: no executable SQL and no identity/password generated.
const DATABASE_CONTROL_CONTRACT = Object.freeze({
  status:'DRAFT_NOT_INSTALLED_OR_AUTHORIZED_FOR_INSTALLATION',
  relation:'private_beta.deployment_context',
  ownerRole:'police_beta_owner', runtimeRole:'police_beta_runtime',
  ownerRoleMustNotBeRuntimeAccessible:true,
  runtimeRoleRequirements:['not owner','not superuser','no BYPASSRLS','no CREATEROLE','no CREATEDB',
    'no privileged role membership or SET ROLE path','no CREATE in public, private_beta or trusted search-path schemas',
    'no INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES or TRIGGER on control table'],
  controlAccess:{runtime:['USAGE on private_beta','SELECT on deployment_context'],
    public:'none',anon:'none',authenticated:'none'},
  requiredColumns:{singleton:'boolean primary key, NOT NULL, CHECK true',
    deployment_id:'uuid NOT NULL, provision NEW v4 UUID for this beta only; no copied local ID',
    deployment_scope:"text NOT NULL, CHECK equals 'PRIVATE_SYNTHETIC_BETA'",
    schema_version:'integer NOT NULL, CHECK equals 1',
    synthetic_data_only:'boolean NOT NULL, CHECK true; label is not a content sanitizer',
    enabled:'boolean NOT NULL, default false',
    backup_tests_enabled:'boolean NOT NULL, default false',
    photos_enabled:'boolean NOT NULL, CHECK false for this foundation'},
  protections:['exactly one provisioned row; zero rows fails closed',
    'runtime cannot own, rewrite or replace controls or guard functions',
    'database guards remain SECURITY INVOKER; preserve actor/version/isolation/immutability checks',
    'explicit function EXECUTE grants; no automatic PUBLIC execution',
    'database authorization is not replaced by deployment identity',
    'role/grant/search-path attestation before release',
    'coordinated maintenance for control changes; not an instant in-flight transaction revocation switch',
    'backend pool pins known TLS route AND live scope checks role and provisioned deployment identity',
    'UUID is not secret authentication, proof of origin, or protection from database administrators'],
  blockers:['write and review SQL provisioning and restricted grants',
    'adapt the 13 database routines without changing other predicates',
    'resolve evidence namespace constraints separately; no copied namespace or file root',
    'review/adapt all other matched runtime services; do not blindly rewrite comments/tests',
    'backend startup live identity, privileges and required trigger checks',
    'compile candidates inside the real project and run local/negative mock tests',
    'rollback-only beta tests with restricted role; saved fixtures need separate approval',
    'private cloud-photo adapter and access tests; photos remain disabled',
    'no production registration, payment collection, official lookup, or real personal/evidence data']
});
function need(ok, issue){if(!ok){const e=new Error('PREVIEW_REFUSED');e.safeIssue=issue;throw e;}}
function ordinaryFile(filename,max){
  let fd;
  try {
    let cursor=path.resolve(filename);
    for(;;){const stat=fs.lstatSync(cursor);need(!stat.isSymbolicLink(),'SOURCE_PATH_REVIEW_REQUIRED');const p=path.dirname(cursor);if(p===cursor)break;cursor=p;}
    const named=fs.lstatSync(filename);
    need(named.isFile()&&named.size>0&&named.size<=max,'SOURCE_FILE_REVIEW_REQUIRED');
    fd=fs.openSync(filename,'r');const opened=fs.fstatSync(fd);
    need(opened.isFile()&&opened.dev===named.dev&&opened.ino===named.ino&&opened.size===named.size,'SOURCE_CHANGED_DURING_READ');
    const buffer=Buffer.alloc(max+1);let used=0;
    while(used<buffer.length){const n=fs.readSync(fd,buffer,used,buffer.length-used,null);if(!n)break;used+=n;}
    const after=fs.fstatSync(fd);
    need(used===opened.size&&used<=max&&after.size===opened.size&&after.mtimeMs===opened.mtimeMs,'SOURCE_CHANGED_DURING_READ');
    return Buffer.from(buffer.subarray(0,used));
  }finally{if(fd!==undefined)fs.closeSync(fd);}
}
// Formatting-insensitive comparison is only preview drift screening. It is NOT
// an AST/semantic proof or an installation authorization. Print exact byte hashes
// for a future installer to pin separately; never apply from this comparison.
const formatScreen=value=>value.replace(/^\uFEFF/,'').replace(/\s+/g,'');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
// Exact byte hashes supplied by the operator's successful original preview.
const PINNED_DB_SHA='207dde5297ddce3805e92a30fd368146648590416a196e47d800920b59b1a75d';
const PINNED_GATE_SHA='a3f0540c17b7dab8c23a98e76743cb066412a4bfe80b7a23ca2e727785fb48ef';
function compileDraftsNoEmit(dbBytes,gateBytes){
  need(sha(dbBytes)===PINNED_DB_SHA&&sha(gateBytes)===PINNED_GATE_SHA,'EXACT_SOURCE_HASH_CHANGED');
  const backend=path.join(ROOT,'Backend');
  const modulePath=path.join(backend,'node_modules','typescript','lib','typescript.js');
  need(fs.existsSync(modulePath),'LOCAL_TYPESCRIPT_COMPILER_REQUIRED');
  const ts=require(modulePath); // Trusted locally installed compiler, NOT app code.
  const version=/^(\d+)\.(\d+)(?:\.|$)/.exec(ts.version||'');
  need(version && ((Number(version[1])===4&&Number(version[2])>=5)
    || Number(version[1])===5 || Number(version[1])===6)
    && typeof ts.createProgram==='function' && typeof ts.createCompilerHost==='function',
    'TYPESCRIPT_COMPILER_API_REVIEW_REQUIRED');
  console.log('LocalTypeScriptVersion='+ts.version);
  const key=name=>path.resolve(name).replace(/\\/g,'/').toLowerCase();
  const configPath=path.join(backend,'tsconfig.json');
  const compilerRead=name=>{
    const base=path.basename(name).toLowerCase();
    need(!/^\.env(?:\.|$)/.test(base)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(base),'SENSITIVE_FILE_READ_REFUSED');
    return ts.sys.readFile(name);
  };
  const config=ts.readConfigFile(configPath,compilerRead);
  need(!config.error,'TYPESCRIPT_CONFIGURATION_REVIEW_REQUIRED');
  const parseHost={...ts.sys,readFile:compilerRead,
    writeFile:()=>need(false,'COMPILER_FILE_WRITE_REFUSED')};
  const parsed=ts.parseJsonConfigFileContent(config.config,parseHost,backend,{},configPath);
  need(parsed.errors.length===0&&parsed.fileNames.length>0,'TYPESCRIPT_CONFIGURATION_REVIEW_REQUIRED');
  need(!parsed.projectReferences||parsed.projectReferences.length===0,'PROJECT_REFERENCES_REVIEW_REQUIRED');
  const newPath=path.join(backend,'src','services','deploymentScope.ts');
  need(!fs.existsSync(newPath),'NEW_SCOPE_MODULE_ALREADY_EXISTS');
  const options={...parsed.options,noEmit:true,noEmitOnError:true,incremental:false,
    composite:false,tsBuildInfoFile:undefined,plugins:[]};
  function diagnose(overlay,label){
    const host=ts.createCompilerHost(options);
    const diskExists=host.fileExists.bind(host),diskSource=host.getSourceFile.bind(host);
    host.readFile=name=>overlay.has(key(name))?overlay.get(key(name)):compilerRead(name);
    host.fileExists=name=>overlay.has(key(name))||diskExists(name);
    host.getSourceFile=(name,languageVersion,onError,fresh)=>{
      if(overlay.has(key(name)))return ts.createSourceFile(name,overlay.get(key(name)),languageVersion,true);
      // The default host is passed a checked readFile as well. Its normal source
      // loading is retained so library/type/module resolution stays project-local.
      const base=path.basename(name).toLowerCase();
      need(!/^\.env(?:\.|$)/.test(base)&&! /\.(?:crt|pem|key|pfx|p12)$/i.test(base),'SENSITIVE_FILE_READ_REFUSED');
      return diskSource(name,languageVersion,onError,fresh);
    };
    host.writeFile=()=>need(false,'COMPILER_FILE_WRITE_REFUSED');
    const roots=[...parsed.fileNames];
    for(const relative of DRAFTS.keys()){
      const absolute=path.join(ROOT,...relative.split('/'));
      if(overlay.has(key(absolute))&&!roots.some(name=>key(name)===key(absolute)))roots.push(absolute);
    }
    const program=ts.createProgram(roots,options,host);
    const errors=ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error);
    console.log(label+'ErrorCount='+errors.length);
    // Codes and locations only: compiler message text can quote private source.
    for(const d of errors.slice(0,30)){
      let where='configuration';
      if(d.file){
        const relative=path.relative(backend,d.file.fileName);
        const safe=(relative.startsWith('..')?'dependency/'+path.basename(d.file.fileName):relative).replace(/[^A-Za-z0-9_./\\-]/g,'_');
        const position=d.file.getLineAndCharacterOfPosition(typeof d.start==='number'?d.start:0);
        where=safe+':'+(position.line+1)+':'+(position.character+1);
      }
      console.log(label+'Diagnostic=TS'+d.code+' '+where);
    }
    if(errors.length>30)console.log(label+'DiagnosticsShown=30 of '+errors.length);
    return errors.length;
  }
  console.log('NoEmitAndCompilerWriteRefusal=ENABLED');
  need(diagnose(new Map(),'Baseline')===0,'BASELINE_TYPESCRIPT_ERRORS');
  console.log('UnmodifiedBackendTypeCheck=PASS');
  const overlay=new Map();
  for(const [relative,text]of DRAFTS){overlay.set(key(path.join(ROOT,...relative.split('/'))),text);}
  need(diagnose(overlay,'DraftOverlay')===0,'DRAFT_TYPESCRIPT_ERRORS');
  // Recheck the two reviewed sources after the compiler has finished.
  need(sha(ordinaryFile(path.join(backend,'src','config','db.ts'),65536))===PINNED_DB_SHA
    && sha(ordinaryFile(path.join(backend,'src','services','syntheticBackupGate.ts'),65536))===PINNED_GATE_SHA,
    'EXACT_SOURCE_HASH_CHANGED');
  console.log('DraftOverlayBackendTypeCheck=PASS');
  console.log('DraftModulesOverlaidInMemory='+overlay.size);
  console.log('ReviewedSourceExactHashesStillMatch=PASS');
  console.log('BETA_DEPLOYMENT_SAFEGUARDS_NO_EMIT_COMPILE_PASSED');
  console.log('ApplicationOrDraftRuntimeCodeExecuted=false');
  console.log('SourceFilesModified=false');
  console.log('CompilerOutputWritten=false');
  console.log('EnvOrCertificateFilesRead=false');
  console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('RolesOrGuardsInstalled=false');
  console.log('RuntimeAuthorizationAndPhotoStorage=NOT_TESTED');
  console.log('BetaDeploymentReady=false');
}
let currentMockCase=null;
async function mockDraftsNoIo(dbBytes,gateBytes){
  need(sha(dbBytes)===PINNED_DB_SHA&&sha(gateBytes)===PINNED_GATE_SHA,'EXACT_SOURCE_HASH_CHANGED');
  const compilerPath=path.join(ROOT,'Backend','node_modules','typescript','lib','typescript.js');
  need(fs.existsSync(compilerPath),'LOCAL_TYPESCRIPT_COMPILER_REQUIRED');
  const ts=require(compilerPath),vm=require('node:vm');
  need(ts.version==='5.9.3','TYPESCRIPT_COMPILER_API_REVIEW_REQUIRED');
  const compiled=new Map();
  for(const [name,text]of DRAFTS){
    const result=ts.transpileModule(text,{fileName:name,reportDiagnostics:true,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,
        esModuleInterop:true,sourceMap:false,inlineSourceMap:false,importHelpers:false}});
    need(!(result.diagnostics||[]).some(d=>d.category===ts.DiagnosticCategory.Error),'MOCK_TRANSPILATION_FAILED');
    compiled.set(name,result.outputText);
  }
  const mode='PRIVATE_SYNTHETIC_BETA',deploymentId='11111111-1111-4111-8111-111111111111';
  const actorId='22222222-2222-4222-8222-222222222222';
  const host='aws-0-eu-west-1.pooler.supabase.com';
  const betaUrl='postgresql://police_beta_runtime.kkqorffwefdbyoxsptpq:FIXTURE_NOT_A_REAL_PASSWORD@'+host+':5432/postgres';
  const localUrl='postgresql://fixture:FIXTURE_NOT_A_REAL_PASSWORD@127.0.0.1:5432/police_app_rebuild_012_test';
  const ok=value=>need(value,'MOCK_ASSERTION_FAILED');
  async function rejected(work,status){
    let error;try{await work();}catch(e){error=e;}
    ok(error && error.status===status);
    return error;
  }
  const baseRow=()=>({database_name:'postgres',runtime_role:'police_beta_runtime',
    session_role:'police_beta_runtime',deployment_id:deploymentId,deployment_scope:mode,
    schema_version:1,synthetic_data_only:true,enabled:true,backup_tests_enabled:true,photos_enabled:false});
  function fixture(change={}){
    const calls=[],io={reads:0,opens:0,closes:0,pools:0};
    const f={calls,io,mode:change.mode===undefined?mode:change.mode,
      row:{...baseRow(),...(change.row||{})},metadata:{name:'postgres',receipts:true,alerts:true,trigger_ready:true,...(change.metadata||{})},
      localName:'police_app_rebuild_012_test',authorized:true,...change};
    // Rebuild merged values after spreading options.
    f.row={...baseRow(),...(change.row||{})};
    f.metadata={name:f.mode==='LOCAL_TEST'?'police_app_rebuild_012_test':'postgres',receipts:true,alerts:true,trigger_ready:true,...(change.metadata||{})};
    const e={POLICE_DEPLOYMENT_MODE:f.mode,POLICE_BETA_DEPLOYMENT_ID:deploymentId,
      POLICE_BETA_CA_FILE:'C:\\fixture\\beta-ca.crt',ENABLE_SYNTHETIC_BACKUP_TESTS:f.mode==='LOCAL_TEST'?'ISOLATED_TEST_ONLY':'PRIVATE_SYNTHETIC_BETA_ONLY',...(change.environment||{})};
    const configuration={DATABASE_URL:f.mode==='LOCAL_TEST'?localUrl:betaUrl,
      JWT_SECRET:'SYNTHETIC_NON_SECRET_FIXTURE_ONLY_'.repeat(3),...(change.configuration||{})};
    const certificate=Buffer.from('-----BEGIN CERTIFICATE-----\nSYNTHETIC_CA_FIXTURE_NOT_A_CERTIFICATE\n-----END CERTIFICATE-----\n');
    const stat=()=>({isFile:()=>true,isSymbolicLink:()=>false,dev:1,ino:1,size:certificate.length,mtimeMs:1});
    let offset=0;
    const fakeFs=Object.freeze({
      lstatSync:()=>{if(f.caUnavailable)throw new Error('FIXTURE_FILE_UNAVAILABLE');return stat();},
      openSync:()=>{io.opens++;offset=0;return 101;},fstatSync:()=>stat(),
      readSync:(_fd,buffer,start,length)=>{io.reads++;const n=Math.min(length,certificate.length-offset);if(n>0)certificate.copy(buffer,start,offset,offset+n);offset+=n;return n;},
      closeSync:()=>{io.closes++;}
    });
    class FakeCertificate{
      constructor(){this.ca=!f.notCa;this.validFrom='Jan 1 00:00:00 2020 GMT';this.validTo=f.expiredCa?'Jan 1 00:00:00 2021 GMT':'Jan 1 00:00:00 2040 GMT';}
    }
    class FakePool{constructor(options){io.pools++;f.poolOptions=options;}}
    const exportsByName=new Map();
    const load=name=>{
      if(exportsByName.has(name))return exportsByName.get(name);
      ok(compiled.has(name));const module={exports:{}};exportsByName.set(name,module.exports);
      const requireFake=request=>{
        if(request==='../config/env')return Object.freeze({env:Object.freeze(configuration)});
        if(request==='node:fs')return fakeFs;
        if(request==='node:path')return path.win32;
        if(request==='node:crypto')return Object.freeze({X509Certificate:FakeCertificate});
        if(request==='node:util')return Object.freeze({TextDecoder:require('node:util').TextDecoder});
        if(request==='pg')return Object.freeze({Pool:FakePool});
        if(request==='./deploymentScope'||request==='../services/deploymentScope')return load('Backend/src/services/deploymentScope.ts');
        need(false,'MOCK_IMPORT_REFUSED');
      };
      const context={module,exports:module.exports,require:requireFake,
        process:Object.freeze({env:Object.freeze(e)}),Buffer,URL};
      new vm.Script(compiled.get(name),{filename:'reviewed-draft.js',displayErrors:false})
        .runInNewContext(context,{timeout:1000,displayErrors:false,contextCodeGeneration:{strings:false,wasm:false}});
      exportsByName.set(name,module.exports);return module.exports;
    };
    f.scope=load('Backend/src/services/deploymentScope.ts');
    f.gate=load('Backend/src/services/syntheticBackupGate.ts');
    f.loadDb=()=>load('Backend/src/config/db.ts');
    f.client=Object.freeze({query:async(sql,values)=>{
      calls.push({sql,values});
      if(sql.startsWith('SET LOCAL '))return {rows:[],rowCount:0};
      if(sql.includes('FROM private_beta.deployment_context')){
        if(f.queryFailure)throw new Error('FIXTURE_QUERY_UNAVAILABLE');
        return {rows:f.noRows?[]:f.twoRows?[f.row,{...f.row}]:[f.row]};
      }
      if(sql==='SELECT current_database() AS database_name')return {rows:[{database_name:f.localName}]};
      if(sql===READY_SQL)return {rows:[f.metadata]};
      if(sql===ADMIN_SQL){
        ok(Array.isArray(values)&&values[0]===actorId&&values[1]==='ADMIN');
        return {rows:f.authorized?[{id:actorId}]:[]};
      }
      need(false,'MOCK_QUERY_NOT_ALLOWLISTED');
    }});
    return f;
  }
  let passed=0;
  async function test(name,work){currentMockCase=name;await work();passed++;console.log('MockCase='+name+' PASS');currentMockCase=null;}
  await test('LOCAL_POOL_STAYS_LOOPBACK_TEST',async()=>{
    const f=fixture({mode:'LOCAL_TEST'}),options=f.scope.reviewedDeploymentPoolOptions();
    ok(options.host==='127.0.0.1'&&options.database==='police_app_rebuild_012_test'&&options.ssl===false&&f.io.opens===0);
  });
  await test('BETA_POOL_PINS_ROUTE_ROLE_AND_SSL_OPTIONS_MOCK_CA',async()=>{
    const f=fixture(),options=f.scope.reviewedDeploymentPoolOptions();
    ok(options.host===host&&options.port===5432&&options.database==='postgres'
      &&options.user==='police_beta_runtime.kkqorffwefdbyoxsptpq'&&options.ssl.rejectUnauthorized===true
      &&options.ssl.servername===host&&Buffer.isBuffer(options.ssl.ca)&&f.io.opens===1&&f.io.closes===1);
  });
  await test('DB_MODULE_USES_REVIEWED_OPTIONS_WITH_FAKE_POOL',async()=>{
    const f=fixture();f.loadDb();ok(f.io.pools===1&&f.poolOptions.ssl.rejectUnauthorized===true&&f.calls.length===0);
  });
  const invalidPools=[
    ['UNKNOWN_DEPLOYMENT_MODE',{mode:'UNREVIEWED'}],
    ['BETA_URL_WITH_LOCAL_MODE',{mode:'LOCAL_TEST',configuration:{DATABASE_URL:betaUrl}}],
    ['REMOTE_HOST_WITH_LOCAL_MODE',{mode:'LOCAL_TEST',configuration:{DATABASE_URL:localUrl.replace('127.0.0.1','example.invalid')}}],
    ['WRONG_LOCAL_DATABASE',{mode:'LOCAL_TEST',configuration:{DATABASE_URL:localUrl.replace('police_app_rebuild_012_test','other_database')}}],
    ['WRONG_BETA_HOST',{configuration:{DATABASE_URL:betaUrl.replace(host,'example.invalid')}}],
    ['ADMINISTRATIVE_POOLER_USER',{configuration:{DATABASE_URL:betaUrl.replace('police_beta_runtime.','postgres.')}}],
    ['WRONG_BETA_PORT',{configuration:{DATABASE_URL:betaUrl.replace(':5432/',':6543/')}}],
    ['WRONG_BETA_DATABASE',{configuration:{DATABASE_URL:betaUrl.replace('/postgres','/other_database')}}],
    ['URL_SSL_PARAMETER',{configuration:{DATABASE_URL:betaUrl+'?sslmode=no-verify'}}],
    ['TLS_BYPASS_ENVIRONMENT',{environment:{NODE_TLS_REJECT_UNAUTHORIZED:'0'}}],
    ['MISSING_DEPLOYMENT_ID',{environment:{POLICE_BETA_DEPLOYMENT_ID:undefined}}],
    ['INVALID_DEPLOYMENT_ID',{environment:{POLICE_BETA_DEPLOYMENT_ID:'not-a-deployment-id'}}],
    ['MISSING_CA_LOCATION',{environment:{POLICE_BETA_CA_FILE:undefined}}],
    ['UNAVAILABLE_MOCK_CA',{caUnavailable:true}],
    ['NON_CA_MOCK_CERTIFICATE',{notCa:true}],
    ['EXPIRED_MOCK_CERTIFICATE',{expiredCa:true}],
    ['SHORT_JWT_SECRET',{configuration:{JWT_SECRET:'fixture-short'}}]
  ];
  for(const [name,change]of invalidPools)await test('REJECT_'+name,async()=>{const f=fixture(change);await rejected(()=>f.scope.reviewedDeploymentPoolOptions(),503);ok(f.calls.length===0);});
  await test('LOCAL_ADMIN_GATE_RETAINS_TIMEOUTS_AND_ORDER',async()=>{
    const f=fixture({mode:'LOCAL_TEST'});await f.gate.assertSyntheticBackupScope(f.client,actorId);
    ok(f.calls[0].sql==="SET LOCAL statement_timeout='8s'"&&f.calls[1].sql==="SET LOCAL lock_timeout='3s'");
    ok(f.calls.findIndex(c=>c.sql==='SELECT current_database() AS database_name')<f.calls.findIndex(c=>c.sql===READY_SQL)
      && f.calls.findIndex(c=>c.sql===READY_SQL)<f.calls.findIndex(c=>c.sql===ADMIN_SQL));
  });
  await test('BETA_ADMIN_GATE_REQUIRES_CONTEXT_AND_READINESS',async()=>{
    const f=fixture();await f.gate.assertSyntheticBackupScope(f.client,actorId);
    ok(f.calls.findIndex(c=>c.sql.includes('FROM private_beta.deployment_context'))<f.calls.findIndex(c=>c.sql===READY_SQL)
      && f.calls.findIndex(c=>c.sql===READY_SQL)<f.calls.findIndex(c=>c.sql===ADMIN_SQL));
    ok(f.calls.every(c=>c.sql.startsWith('SELECT ')||c.sql.startsWith('SET LOCAL ')));
  });
  const badRows=[
    ['DATABASE_NAME',{database_name:'other_database'}],['RUNTIME_ROLE',{runtime_role:'postgres'}],
    ['SESSION_ROLE',{session_role:'postgres'}],['DEPLOYMENT_ID',{deployment_id:'33333333-3333-4333-8333-333333333333'}],
    ['DEPLOYMENT_SCOPE',{deployment_scope:'PRODUCTION'}],['SCHEMA_VERSION',{schema_version:2}],
    ['SYNTHETIC_LABEL',{synthetic_data_only:false}],['DISABLED_CONTEXT',{enabled:false}],
    ['PHOTO_ENABLEMENT',{photos_enabled:true}],['MALFORMED_FEATURE_FLAG',{backup_tests_enabled:'true'}]
  ];
  for(const [name,row]of badRows)await test('REJECT_CONTEXT_'+name,async()=>{
    const f=fixture({row});await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);
    ok(!f.calls.some(c=>c.sql===ADMIN_SQL||c.sql===READY_SQL));
  });
  for(const [name,change]of [['NO_CONTEXT_ROWS',{noRows:true}],['DUPLICATE_CONTEXT_ROWS',{twoRows:true}],['QUERY_FAILURE_NO_RETRY',{queryFailure:true}]]){
    await test('REJECT_'+name,async()=>{
      const f=fixture(change);await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);
      ok(f.calls.filter(c=>c.sql.includes('FROM private_beta.deployment_context')).length===1
        &&!f.calls.some(c=>c.sql===READY_SQL||c.sql===ADMIN_SQL));
    });
  }
  await test('REJECT_BETA_WITH_LOCAL_FEATURE_FLAG',async()=>{
    const f=fixture({environment:{ENABLE_SYNTHETIC_BACKUP_TESTS:'ISOLATED_TEST_ONLY'}});
    await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);ok(f.calls.length===0);
  });
  await test('REJECT_LOCAL_WITHOUT_FEATURE_FLAG',async()=>{
    const f=fixture({mode:'LOCAL_TEST',environment:{ENABLE_SYNTHETIC_BACKUP_TESTS:undefined}});
    await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);ok(f.calls.length===0);
  });
  await test('REJECT_BACKUP_CAPABILITY_DISABLED',async()=>{
    const f=fixture({row:{backup_tests_enabled:false}});await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);
    ok(!f.calls.some(c=>c.sql===READY_SQL||c.sql===ADMIN_SQL));
  });
  for(const field of ['receipts','alerts','trigger_ready'])await test('REJECT_READINESS_'+field.toUpperCase(),async()=>{
    const f=fixture({metadata:{[field]:false}});await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),503);
    ok(!f.calls.some(c=>c.sql===ADMIN_SQL));
  });
  await test('REJECT_NON_ADMIN_WITH_403',async()=>{
    const f=fixture({authorized:false});await rejected(()=>f.gate.assertSyntheticBackupScope(f.client,actorId),403);
    ok(f.calls.filter(c=>c.sql===ADMIN_SQL).length===1);
  });
  need(sha(ordinaryFile(path.join(ROOT,'Backend','src','config','db.ts'),65536))===PINNED_DB_SHA
    &&sha(ordinaryFile(path.join(ROOT,'Backend','src','services','syntheticBackupGate.ts'),65536))===PINNED_GATE_SHA,'EXACT_SOURCE_HASH_CHANGED');
  console.log('MockCasesPassed='+passed);
  console.log('ReviewedSourceExactHashesStillMatch=PASS');
  console.log('BETA_DEPLOYMENT_SAFEGUARDS_MOCK_TESTS_PASSED');
  console.log('EmbeddedDraftCodeExecutedWithMocks=true');
  console.log('ExistingApplicationModulesExecuted=false');
  console.log('RealDatabaseOrNetworkConnectionsRequested=false');
  console.log('RealCertificateFilesRead=false');
  console.log('CertificateParserAndPostgreSQLResults=MOCKED_NOT_VERIFIED');
  console.log('RealDatabasePrivilegesTransactionsAndAuthorization=NOT_TESTED');
  console.log('SourceFilesModified=false');console.log('EnvFilesReadOrModified=false');
  console.log('FilesWritten=false');console.log('RolesOrGuardsInstalled=false');
  console.log('BetaDeploymentReady=false');
}
async function main(){
  need(process.platform==='win32'&&process.argv.length===3
    && ['--preview-only','--compile-drafts-no-emit','--mock-drafts-no-io'].includes(process.argv[2]),'EXPLICIT_WINDOWS_PREVIEW_FLAG_REQUIRED');
  const dbBytes=ordinaryFile(path.join(ROOT,'Backend','src','config','db.ts'),65536);
  const gateBytes=ordinaryFile(path.join(ROOT,'Backend','src','services','syntheticBackupGate.ts'),65536);
  need(formatScreen(dbBytes.toString('utf8'))===formatScreen(REVIEWED_DB),'CURRENT_POOL_SOURCE_DIFFERS');
  need(formatScreen(gateBytes.toString('utf8'))===formatScreen(REVIEWED_GATE),'CURRENT_GATE_SOURCE_DIFFERS');
  const gate=DRAFTS.get('Backend/src/services/syntheticBackupGate.ts');
  need(gate.includes(READY_SQL)&&gate.includes(ADMIN_SQL)
    && gate.includes("[officerId,'ADMIN']")
    && gate.includes("throw new SyntheticBackupGateError(403,'Current admin authorization required.')")
    && gate.indexOf('assertDeploymentScope(c)')<gate.indexOf(READY_SQL)
    && gate.includes("SET LOCAL statement_timeout='8s'")&&gate.includes("SET LOCAL lock_timeout='3s'"),'DRAFT_GATE_CONTRACT_FAILED');
  console.log('BETA DEPLOYMENT SAFEGUARDS: local source review only.');
  console.log('CurrentPoolSourceFormattingScreen=PASS');
  console.log('CurrentSyntheticGateFormattingScreen=PASS');
  console.log('CurrentPoolExactBytesSHA256='+sha(dbBytes));
  console.log('CurrentSyntheticGateExactBytesSHA256='+sha(gateBytes));
  console.log('DraftOriginalReadinessQueryPreserved=PASS');
  console.log('DraftOriginalAdminQueryAnd403Preserved=PASS');
  console.log('DraftOriginalLocalFeatureFlagAndTimeoutsPreserved=PASS');
  console.log('DraftSourceModules='+DRAFTS.size);
  console.log('DatabaseControlContract='+DATABASE_CONTROL_CONTRACT.status);
  if(process.argv[2]==='--mock-drafts-no-io'){
    await mockDraftsNoIo(dbBytes,gateBytes);
    return;
  }
  if(process.argv[2]==='--compile-drafts-no-emit'){
    compileDraftsNoEmit(dbBytes,gateBytes);
    return;
  }
  console.log('BETA_DEPLOYMENT_SAFEGUARDS_PREVIEW_PASSED');
  console.log('Meaning=Source drift screens and draft string assertions only, NOT compiled or runtime-tested.');
  console.log('SourceFilesModified=false');
  console.log('EnvOrCertificateFilesRead=false');
  console.log('FilesWritten=false');
  console.log('DatabaseOrNetworkConnectionsRequested=false');
  console.log('RolesOrGuardsInstalled=false');
  console.log('PhotosEnabled=false');
  console.log('BetaDeploymentReady=false');
}
void main().catch(e=>{
  process.exitCode=1;
  const allowed=new Set(['EXPLICIT_WINDOWS_PREVIEW_FLAG_REQUIRED','SOURCE_PATH_REVIEW_REQUIRED',
    'SOURCE_FILE_REVIEW_REQUIRED','SOURCE_CHANGED_DURING_READ','CURRENT_POOL_SOURCE_DIFFERS',
    'CURRENT_GATE_SOURCE_DIFFERS','DRAFT_GATE_CONTRACT_FAILED','EXACT_SOURCE_HASH_CHANGED',
    'LOCAL_TYPESCRIPT_COMPILER_REQUIRED','TYPESCRIPT_COMPILER_API_REVIEW_REQUIRED',
    'SENSITIVE_FILE_READ_REFUSED','COMPILER_FILE_WRITE_REFUSED','TYPESCRIPT_CONFIGURATION_REVIEW_REQUIRED',
    'PROJECT_REFERENCES_REVIEW_REQUIRED','NEW_SCOPE_MODULE_ALREADY_EXISTS',
    'BASELINE_TYPESCRIPT_ERRORS','DRAFT_TYPESCRIPT_ERRORS','MOCK_TRANSPILATION_FAILED',
    'MOCK_ASSERTION_FAILED','MOCK_IMPORT_REFUSED','MOCK_QUERY_NOT_ALLOWLISTED']);
  console.error('BETA_DEPLOYMENT_SAFEGUARDS_PREVIEW_STOPPED');
  console.error('SafeIssue='+(e&&allowed.has(e.safeIssue)?e.safeIssue:'LOCAL_SOURCE_REVIEW_REQUIRED'));
  console.error('No changes were applied. Do not copy drafts into active source or edit checks to force a pass.');
  if(currentMockCase!==null)console.error('MockCaseStopped='+currentMockCase);
  console.error('Share only these status lines, not .env, source files containing secrets or raw errors.');
});
