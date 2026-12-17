// NEW Backend/src/tests/accidentEvidencePhotoSharedReadLeaseSmokeTest.ts
// Opt-in REAL competing database sessions. SELECT-only work; no image reads,
// files, application-row changes, HTTP server, tokens or permission repair.
// Requires the retained COMPLETED synthetic photo, not old empty-table fixtures.
// A random NON-journal reference is used only to test the lease-key protocol.
// UPDATE ... WHERE FALSE must be lexically refused; even a broken guard cannot
// update a row. Retained reference, receipt, PNG and namespace stay untouched.
// Not proof of HTTP races, network/process loss or power-loss recovery.
import {randomUUID} from 'node:crypto';
import {lstat} from 'node:fs/promises';
import {db} from '../config/db';
import {
  withAccidentEvidencePhotoReadLease as reader,
  withAccidentEvidencePhotoSubmissionLease as writer,
  AccidentEvidencePhotoLeaseFailure,
  AccidentEvidencePhotoSubmissionLease,
  AccidentPhotoSqlScope
} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {inspectAccidentEvidencePhotoFilePrivacy} from '../services/accidentEvidencePhotoFilePrivacyService';
const timer=setTimeout(()=>{console.error('FAIL: SHARED_READ_LEASE_TIMEOUT. Leave image/receipt unchanged.');process.exit(1);},120000);
function check(value:unknown):asserts value {if(!value)throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_SHARED_READ_TEST_FAILED');}
async function refused(code:string,work:()=>Promise<unknown>):Promise<void>{
 try{await work();}catch(error){if(error instanceof AccidentEvidencePhotoLeaseFailure && error.code===code)return;throw error;}
 throw new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_SHARED_READ_EXPECTED_REFUSAL_MISSING');
}
const counts=`SELECT
 (SELECT COUNT(*)::int FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::int FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::int FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::int FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED' AND response_status=201) AS completed`;
async function snapshot():Promise<string>{
 const hashes:string[]=[];
 for(const name of ['incidents','officers','incident_assignments','accident_evidence_storage_namespace','incident_accident_scenes','incident_accident_history','incident_accident_submissions','incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions']){
  const r=await db.query(`SELECT md5(COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text)::text,'[]')) AS h FROM public.${name} t`);
  check(r.rows.length===1 && typeof r.rows[0]?.h==='string');hashes.push(r.rows[0].h);
 }return JSON.stringify(hashes);
}
async function pid(d:AccidentPhotoSqlScope,mode:'ShareLock'|'ExclusiveLock'):Promise<number>{
 const r=await d.query(`SELECT pg_backend_pid() AS pid,EXISTS(
  SELECT 1 FROM pg_catalog.pg_locks WHERE pid=pg_backend_pid() AND locktype='advisory' AND granted AND mode=$1::text) AS owned`,[mode]);
 const p=r.rows[0]?.pid;check(r.rows.length===1 && Number.isInteger(p) && r.rows[0]?.owned===true && typeof p==='number');return p;
}
async function main():Promise<void>{
 try{
  check(process.argv.slice(2).length===1 && process.argv[2]==='--run-shared-read-lease-check');
  console.log('SHARED PHOTO READ LEASES: real sessions; no image content or application writes.');
  const initial=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  const c=(await db.query(counts)).rows[0];check(c?.attachments===1 && c.history===1 && c.journals===1 && c.completed===1);
  const selected=await db.query(`SELECT a.id::text AS id,a.mime_type AS mime FROM public.incident_accident_attachments a
   JOIN public.incidents i ON i.id=a.incident_id WHERE i.title=$1`,['SYNTHETIC durable photo staging test']);
  check(selected.rows.length===1 && typeof selected.rows[0]?.id==='string' && selected.rows[0]?.mime==='image/png');
  const identity={attachmentId:selected.rows[0].id,mimeType:'image/png' as const,phase:'PUBLISHED' as const};
  const originalFile=await inspectAccidentEvidencePhotoFilePrivacy(db,identity);
  const originalStat=await lstat(originalFile.filePath,{bigint:true});
  check(originalStat.isFile() && !originalStat.isSymbolicLink() && originalStat.nlink===1n
   && originalStat.dev===originalFile.device && originalStat.ino===originalFile.inode
   && originalStat.size===BigInt(originalFile.byteLength));
  const baseline=await snapshot();const reference=randomUUID();
  check((await db.query('SELECT 1 FROM public.incident_accident_attachment_submissions WHERE submission_id=$1::uuid',[reference])).rows.length===0);
  console.log(`Database=${initial.databaseName}`);
  console.log('PASS 1: retained completed layout and snapshots verified; random non-journal lease key only');
  const escaped:{lease?:AccidentEvidencePhotoSubmissionLease;sql?:AccidentPhotoSqlScope}={};
  await reader(db,reference,async first=>{
   escaped.lease=first;const firstPid=await first.readOnly(d=>pid(d,'ShareLock'));
   console.log('PASS 2: dedicated first reader owns real ShareLock');
   await reader(db,reference,async second=>{
    const secondPid=await second.readOnly(d=>pid(d,'ShareLock'));check(firstPid!==secondPid);
    console.log('PASS 3: same-reference second reader owns ShareLock on a different real session');
    let ran=false;await refused('EVIDENCE_PHOTO_SUBMISSION_BUSY',()=>writer(db,reference,async()=>{ran=true;}));check(!ran);
    console.log('PASS 4: exclusive worker refused while both shared readers hold key; worker callback not run');
   });
   await first.transaction(async d=>{
    escaped.sql=d;check(await pid(d,'ShareLock')===firstPid);
    await refused('EVIDENCE_PHOTO_SQL_TEXT_NOT_ALLOWED',()=>d.query('UPDATE public.incidents SET row_version=row_version WHERE FALSE'));
   });
   console.log('PASS 5: shared scope refuses DML text and retains original session after SELECT-only commit');
   const marker=new AccidentEvidencePhotoLeaseFailure('EVIDENCE_PHOTO_SHARED_READ_CONTROLLED_ROLLBACK');
   try{await first.transaction(async d=>{check(await pid(d,'ShareLock')===firstPid);throw marker;});}catch(error){check(error===marker);}
   check(await first.readOnly(d=>pid(d,'ShareLock'))===firstPid);
   console.log('PASS 6: controlled SELECT-only rollback retains shared session lock');
   let ran=false;await refused('EVIDENCE_PHOTO_SUBMISSION_BUSY',()=>writer(db,reference,async()=>{ran=true;}));check(!ran);
   console.log('PASS 7: exclusive worker still refused after second reader release and first reader commit/rollback');
  });
  check(escaped.lease && escaped.sql);
  await refused('EVIDENCE_PHOTO_LEASE_SCOPE_CLOSED',()=>escaped.lease!.inspectBinding());
  await refused('EVIDENCE_PHOTO_SQL_SCOPE_CLOSED',()=>escaped.sql!.query('SELECT 1'));
  console.log('PASS 8: retained reader and SQL scope refuse work after closure');
  await writer(db,reference,async exclusive=>{
   await exclusive.readOnly(d=>pid(d,'ExclusiveLock'));
   console.log('PASS 9: exclusive worker acquires same key after all readers release; no shared residue');
   let ran=false;await refused('EVIDENCE_PHOTO_SUBMISSION_BUSY',()=>reader(db,reference,async()=>{ran=true;}));check(!ran);
   console.log('PASS 10: shared reader refused while exclusive worker holds key; reader callback not run');
  });
  await reader(db,reference,async fresh=>{await fresh.readOnly(d=>pid(d,'ShareLock'));});
  console.log('PASS 11: shared reader reacquires key after exclusive cleanup without pooled residue');
  const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
  const finalFile=await inspectAccidentEvidencePhotoFilePrivacy(db,identity);
  const finalStat=await lstat(finalFile.filePath,{bigint:true});
  check(await snapshot()===baseline && final.namespaceId===initial.namespaceId && final.bindingId===initial.bindingId
   && final.manifestSha256===initial.manifestSha256 && final.rootPath===initial.rootPath
   && finalFile.device===originalFile.device && finalFile.inode===originalFile.inode && finalFile.byteLength===originalFile.byteLength
   && finalStat.isFile() && !finalStat.isSymbolicLink() && finalStat.dev===originalStat.dev && finalStat.ino===originalStat.ino
   && finalStat.size===originalStat.size && finalStat.nlink===originalStat.nlink
   && finalStat.mtimeNs===originalStat.mtimeNs && finalStat.ctimeNs===originalStat.ctimeNs);
  console.log('PASS 12: all original snapshots, completed receipt, binding/root and published identity unchanged');
  console.log('ALL 12 REAL_SHARED_EXCLUSIVE_PHOTO_LEASE_CHECKS_PASSED');
  console.log('HTTP_RETRY_AUTHORIZATION_RACES_SLOW_CLIENT_ABORT_AND_CRASH_RECOVERY=NOT_TESTED');
  console.log('NO IMAGE CONTENT READS, FILE WRITES, APPLICATION ROW WRITES, HTTP SERVER OR PERMISSION REPAIRS REQUESTED.');
 }catch(error){process.exitCode=1;console.error(error instanceof AccidentEvidencePhotoLeaseFailure ? `FAIL: ${error.code}`:'FAIL: SHARED_READ_LEASE_CHECK_STOPPED. Leave retained image/receipt unchanged.');}
 finally{await db.end();clearTimeout(timer);}
}
void main().catch(()=>{clearTimeout(timer);process.exitCode=1;console.error('FAIL: SHARED_READ_LEASE_SHUTDOWN. No raw errors printed.');});
