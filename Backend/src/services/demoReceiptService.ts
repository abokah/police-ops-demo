// CITIZEN_DEMO_RECEIPT_MVP_V1. SELECT/row locks only; no data mutations.
import type { PoolClient } from 'pg';
import { db } from '../config/db';
import { demoReceiptValue,DemoReceiptRefusal } from './demoReceiptContract';
import { assertDeploymentScope } from './deploymentScope';
const check=(v:unknown,code:string,status=503)=>{if(!v)throw new DemoReceiptRefusal(code,status);};
async function requireReviewedDemoReceiptDeployment(c:Parameters<typeof assertDeploymentScope>[0]){try{return await assertDeploymentScope(c);}catch{throw new DemoReceiptRefusal('DEMO_RECEIPT_ISOLATED_SCHEMA_REQUIRED',503);}}
async function scope<T>(actor:string,work:(c:PoolClient)=>Promise<T>):Promise<T>{const c=await db.connect();let opened=false,discard=false;try{
 await c.query('BEGIN ISOLATION LEVEL READ COMMITTED');opened=true;await c.query("SET LOCAL lock_timeout='3s'");await c.query("SET LOCAL statement_timeout='15s'");
 const reviewedOperationalDeployment=await requireReviewedDemoReceiptDeployment(c);
const m=await c.query("SELECT current_database() AS name,(SELECT count(*)::text FROM information_schema.columns WHERE table_schema='public' AND table_name='payment_transactions' AND ((column_name='amount' AND udt_name='numeric' AND numeric_precision=12 AND numeric_scale=2 AND is_nullable='NO') OR (column_name='paid_at' AND udt_name='timestamp' AND is_nullable='YES') OR (column_name='created_at' AND udt_name='timestamp' AND is_nullable='NO') OR (column_name='citizen_user_id' AND udt_name='uuid' AND is_nullable='YES') OR (column_name='is_simulated' AND udt_name='bool' AND is_nullable='YES') OR (column_name='id' AND udt_name='uuid' AND is_nullable='NO') OR (column_name='provider_reference' AND udt_name='text' AND is_nullable='YES'))) AS shape");
 check(m.rows[0]?.name===reviewedOperationalDeployment.databaseName&&m.rows[0]?.shape==='7','DEMO_RECEIPT_ISOLATED_SCHEMA_REQUIRED');
 const a=await c.query('SELECT id FROM public.citizen_accounts WHERE id=$1::uuid AND active=TRUE FOR SHARE',[actor]);check(a.rowCount===1,'CURRENT_CITIZEN_REQUIRED',403);
 const value=await work(c);await c.query('COMMIT');opened=false;return value;
 }catch(e){if(opened){try{await c.query('ROLLBACK');}catch{discard=true;}}throw e;}finally{c.release(discard);}}
export const demoReceiptContext=(actor:string)=>scope(actor,async()=>({schemaVersion:1,citizenId:actor.toLowerCase()}));
export const readDemoReceipt=(actor:string,id:string)=>scope(actor,async c=>{
 const q=await c.query("SELECT id,citation_id,provider_reference,payment_method,status,amount::text AS amount,currency,to_char(paid_at,'YYYY-MM-DD\"T\"HH24:MI:SS.US') AS paid_local,to_char(created_at,'YYYY-MM-DD\"T\"HH24:MI:SS.US') AS created_local FROM public.payment_transactions WHERE id=$1::uuid AND citizen_user_id=$2::uuid AND is_simulated=TRUE FOR SHARE",[id,actor]);check(q.rowCount===1,'DEMONSTRATION_PAYMENT_NOT_FOUND',404);const p=q.rows[0];let citationNumber:string|null=null;
 if(p.citation_id!==null){const r=await c.query('SELECT citation_number FROM public.citations WHERE id=$1::uuid FOR SHARE',[p.citation_id]);check(r.rowCount===1,'DEMONSTRATION_PAYMENT_NOT_FOUND',404);citationNumber=r.rows[0].citation_number;}
 return demoReceiptValue({schemaVersion:1,paymentId:p.id,citationId:p.citation_id,citationNumber,providerReference:p.provider_reference,paymentMethod:p.payment_method,status:p.status,amount:p.amount,currency:p.currency,paidLocal:p.paid_local,createdLocal:p.created_local,isSimulated:true,timeBasis:'UNSPECIFIED_LOCAL'});
});
