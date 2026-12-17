// DRAFT ONLY. Requires separately reviewed database controls/privileges.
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
