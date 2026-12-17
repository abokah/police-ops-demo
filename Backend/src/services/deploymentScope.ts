// DRAFT ONLY. No live probe merely from importing this module.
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
    // BETA SESSION CONTRACT DRAFT: do not repair a caller's session here.
    // The separately reviewed role/database default must be set before login.
    // SHOW does not resolve application relation/function names.
    const pathResult=await c.query('SHOW search_path');
    need(pathResult.rows.length===1
      && pathResult.rows[0]?.search_path==='pg_catalog, public, pg_temp');
    const q=await c.query(
      'SELECT current_database() AS database_name,current_user::text AS runtime_role,'+
      'session_user::text AS session_role,deployment_id::text,deployment_scope,'+
      'pg_catalog.current_schemas(false)::pg_catalog.text[] AS session_effective_schemas,'+
      'COALESCE((SELECT n.nspname::pg_catalog.text FROM pg_catalog.pg_namespace n '+
      'WHERE n.oid=pg_catalog.pg_my_temp_schema()),\'\') AS session_temp_schema,'+
      'schema_version,synthetic_data_only,enabled,backup_tests_enabled,photos_enabled '+
      'FROM private_beta.deployment_context WHERE singleton IS TRUE'
    );
    const r=q.rows[0];
    need(q.rows.length===1 && r.database_name==='postgres'
      && r.runtime_role===BETA_RUNTIME_ROLE && r.session_role===BETA_RUNTIME_ROLE
      && r.deployment_id===expectedDeploymentId() && r.deployment_scope===BETA_SCOPE
      && r.schema_version===1 && r.synthetic_data_only===true && r.enabled===true
      && typeof r.backup_tests_enabled==='boolean' && r.photos_enabled===false);
    // current_schemas omits nonexistent schemas. If this backend owns a temp
    // namespace, only its catalog-derived name may occur, and only last.
    const sessionSchemas=r.session_effective_schemas, tempSchema=r.session_temp_schema;
    need(Array.isArray(sessionSchemas) && sessionSchemas[0]==='pg_catalog'
      && sessionSchemas[1]==='public' && typeof tempSchema==='string'
      && (tempSchema==='' ? sessionSchemas.length===2
        : /^pg_temp_[0-9]+$/.test(tempSchema) && sessionSchemas.length===3
          && sessionSchemas[2]===tempSchema));
    return {mode,databaseName:'postgres',backupTestsEnabled:r.backup_tests_enabled,photosEnabled:false};
  } catch { throw new DeploymentScopeFailure(); }
}
