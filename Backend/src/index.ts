// REVIEWED_STARTUP_V1. Entry-point draft, not an installation command.
import type { PoolClient } from 'pg';
import { env } from './config/env';
import { deploymentMode, assertDeploymentScope } from './services/deploymentScope';
import { reviewedBackendStartup } from './services/betaStartupConfig';
import { startBetaReadiness, stopBetaReadiness } from './services/betaReadiness';

async function assertReviewedStartupClient(database:{connect:()=>Promise<PoolClient>}):Promise<void> {
 const c=await database.connect();let open=false,discard=false;
 try {
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');open=true;
  await c.query("SET LOCAL statement_timeout='3s'");
  await c.query("SET LOCAL lock_timeout='1s'");
  await assertDeploymentScope(c);
  await c.query('COMMIT');open=false;
 } finally {
  if(open){try{await c.query('ROLLBACK');}catch{discard=true;}}
  c.release(discard);
  if(discard)throw new Error('BACKEND_STARTUP_READINESS_UNCONFIRMED');
 }
}
async function startReviewedBackend():Promise<void> {
 // Validate before importing the pool, app, routers or authentication handlers.
 const startup=reviewedBackendStartup(env,process.env,deploymentMode());
 let closePool:(()=>Promise<void>)|undefined;
 try {
  const {db}=await import('./config/db');closePool=()=>{stopBetaReadiness();return db.end();};
  if(startup.mode==='PRIVATE_SYNTHETIC_BETA')await startBetaReadiness(()=>assertReviewedStartupClient(db));
  const {default:app}=await import('./app');
  const server=app.listen(startup.port,startup.host,()=>{
   console.log('BackendDeploymentMode='+startup.mode);
   console.log('BackendLoopbackOnly='+(startup.host==='127.0.0.1'));
   console.log('BackendPort='+startup.port);
   console.log('PrivateHttpsProxyHandling=ENABLED');
  });
  server.on('error',()=>{
   stopBetaReadiness();
   console.error('BackendListenerFailed=True');process.exitCode=1;
   void db.end().catch(()=>{});
  });
 } catch {
  if(closePool){try{await closePool();}catch{}}
  throw new Error('BACKEND_STARTUP_UNCONFIRMED');
 }
}
void startReviewedBackend().catch(()=>{
 console.error('BackendStartupFailed=True');process.exitCode=1;
});
