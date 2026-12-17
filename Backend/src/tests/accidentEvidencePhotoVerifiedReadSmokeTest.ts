// NEW Backend/src/tests/accidentEvidencePhotoVerifiedReadSmokeTest.ts
// COMPILE ONLY FIRST. Later: node -r ts-node/register src/tests/accidentEvidencePhotoVerifiedReadSmokeTest.ts --run-verified-read-check
// Retained COMPLETED synthetic original, parent 2. No database/file changes.
// Real byte read; faults only in response copies or TEST consumer memory.
// No image bytes/IDs/hash/private descriptors printed, cloned or saved.
// Test temporarily retains owned consumer buffer solely to check it was zeroed.
// SQL SELECT/parent-lock only. Not HTTP auth/serving/replay/races/crash recovery.
import path from 'node:path';
import type {BigIntStats} from 'node:fs';
import {lstat,readdir} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {db} from '../config/db';
import {ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {AccidentPhotoSqlScope,AccidentEvidencePhotoLeaseFailure,withAccidentEvidencePhotoSubmissionLease} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {withVerifiedCompletedAccidentPhotoReadInSqlScope,AccidentPhotoVerifiedReadResult} from '../services/accidentEvidencePhotoVerifiedReadService';
import {acquireAccidentPhotoProcessingSlot,AccidentPhotoValidationFailure} from '../services/accidentPhotoValidationService';
const TITLE='SYNTHETIC durable photo staging test';
const KEYS=['attachmentId','incidentId','caption','mimeType','byteLength','width','height','incidentVersion','createdAt'].sort();
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function text(v:unknown):string{if(typeof v!=='string' || !/^[0-9a-f-]{36}$/.test(v))throw new Error('RETAINED_IDENTITY_REQUIRED');return v;}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
function same(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{return a.namespaceId===b.namespaceId && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && a.rootPath===b.rootPath && b.bindingVerified && !b.evidenceStorageEnabled;}
function missing(r:AccidentPhotoVerifiedReadResult):void{check(r.kind==='NOT_FOUND' && r.httpStatus===404 && r.message==='Incident or photo not found.','NONDISCLOSING_404_REQUIRED');}
async function expected(code:string,work:()=>Promise<unknown>):Promise<void>{let matched=false;try{await work();}catch(e){if((e instanceof AccidentEvidencePhotoLeaseFailure || e instanceof AccidentPhotoValidationFailure) && e.code===code)matched=true;else throw e;}check(matched,'EXPECTED_GUARD_MISSING');}
async function snapshot():Promise<string>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED') AS completed,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(o) ORDER BY o.id),'[]'::jsonb)::text) FROM public.officers o) AS officers,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submission_id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_submissions s) AS journal_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_accident_attachments a) AS attachment_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_history h) AS history_snapshot,
 (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
 (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`);
 const row=r.rows[0];check(r.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row.attachments===1 && row.history===1 && row.journals===1 && row.completed===1,'ONE_COMPLETED_PHOTO_REQUIRED');return JSON.stringify(row);
}
const watchdog=setTimeout(()=>{console.error('FAIL: VERIFIED_SYNTHETIC_READ_TIMEOUT. Leave image/receipt/permissions unchanged; no cleanup requested.');process.exit(1);},120000);
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--run-verified-read-check')throw new Error('EXPLICIT_VERIFIED_READ_FLAG_REQUIRED');
 console.log('VERIFIED PHOTO READS: no SQL/file writes; faults in response copies/consumer memory only.');
 const binding=await inspectAccidentEvidenceTestBindingForPhotoFiles(db),baseline=await snapshot();
 const selected=await db.query(`SELECT s.submission_id::text AS reference,s.incident_id::text AS incident,s.attachment_id::text AS attachment,
 s.officer_id::text AS officer,s.namespace_id::text AS namespace,s.sha256_hex AS sha,s.byte_length AS bytes,i.row_version AS version
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND i.incident_type='ACCIDENT' AND i.status='UNDER_REVIEW' AND i.reported_by_officer_id=o.id
 AND o.police_id=$2 AND o.role='ADMIN' AND s.state='COMPLETED' AND s.response_status=201 AND s.pixel_width=4 AND s.pixel_height=4 AND s.mime_type='image/png'`,[TITLE,'PD1001']);
 const row=selected.rows[0];check(selected.rows.length===1 && row?.version===2 && typeof row.sha==='string' && /^[0-9a-f]{64}$/.test(row.sha) && typeof row.bytes==='number' && row.bytes>0,'COMPLETED_CONTEXT_REQUIRED');
 const incidentId=text(row.incident),attachmentId=text(row.attachment),officerId=text(row.officer),referenceId=text(row.reference);
 const hash=String(row.sha),length=Number(row.bytes);check(text(row.namespace)===binding.namespaceId,'NAMESPACE_CHANGED');
 const patrol=await db.query("SELECT id::text AS id FROM public.officers WHERE police_id=$1 AND role='PATROL_OFFICER'",['PD2001']);check(patrol.rows.length===1,'DEMO_PATROL_REQUIRED');const patrolId=text(patrol.rows[0].id);
 const filename=path.win32.join(binding.rootPath,`photo-${attachmentId}.png`),before=await lstat(filename,{bigint:true}),entries=(await readdir(binding.rootPath)).sort();
 check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1) && entries.length===2,'PUBLISHED_ONLY_LAYOUT_REQUIRED');
 const input={incidentId,attachmentId,officerId};let consumed=0;console.log(`Database=${binding.databaseName}`);
 console.log('PASS 1: original COMPLETED metadata, parent 2, admin/patrol and private published layout verified');
 await withAccidentEvidencePhotoSubmissionLease(db,referenceId,async lease=>{
  await lease.transaction(async d=>{
   let queries=0;const noSql:AccidentPhotoSqlScope={query:async()=>{queries++;throw new Error('SQL_MUST_NOT_RUN');}};
   await expected('EVIDENCE_PHOTO_READ_INPUT_INVALID',()=>withVerifiedCompletedAccidentPhotoReadInSqlScope(noSql,binding.namespaceId,{...input,filePath:'not-a-path'},async()=>{consumed++;}));
   check(queries===0 && consumed===0,'INVALID_INPUT_REACHED_SQL_OR_CONSUMER');console.log('PASS 2: caller path refused before SQL, file access or consumer');
   let lookups=0;const counted:AccidentPhotoSqlScope={query:async(sql,values)=>{if(sql.includes('FROM public.incident_accident_attachments'))lookups++;return d.query(sql,values);}};
   const absent=randomUUID(),absentOfficer=randomUUID();check((await d.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[absent])).rows.length===0 && (await d.query('SELECT id FROM public.officers WHERE id=$1::uuid',[absentOfficer])).rows.length===0,'ABSENT_ID_COLLISION');
   missing(await withVerifiedCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,incidentId:absent},async()=>{consumed++;}));
   missing(await withVerifiedCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,officerId:absentOfficer},async()=>{consumed++;}));
   check(consumed===0 && lookups===0,'MISSING_ACCESS_REACHED_METADATA_OR_CONSUMER');console.log('PASS 3: missing parent/officer denied before lookup or consumer');
   missing(await withVerifiedCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,officerId:patrolId},async()=>{consumed++;}));
   check(consumed===0 && lookups===0,'UNASSIGNED_ACTOR_REACHED_CONSUMER');console.log('PASS 4: unassigned patrol denied before lookup or consumer');
   const observed:{buffer?:Buffer}={};
   const first=await withVerifiedCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input,async(metadata,bytes)=>{
    consumed++;observed.buffer=bytes;check(JSON.stringify(Object.keys(metadata).sort())===JSON.stringify(KEYS) && metadata.attachmentId===attachmentId && metadata.incidentVersion===2 && metadata.width===4 && metadata.height===4 && metadata.mimeType==='image/png' && bytes.length===length && createHash('sha256').update(bytes).digest('hex')===hash,'CONSUMER_BYTES_OR_PROJECTION_MISMATCH');
   });
   check(first.kind==='VERIFIED_READ' && first.privateImageVerified && !first.evidenceStorageEnabled && first.byteLength===length && consumed===1,'VERIFIED_ADMIN_READ_REQUIRED');console.log('PASS 5: actual ACL/inode/bounded bytes/hash/full decode verified before public-only consumer');
   check(Buffer.isBuffer(observed.buffer) && observed.buffer.length===length && observed.buffer.every(v=>v===0),'CONSUMER_BUFFER_NOT_CLEARED');console.log('PASS 6: owned consumer buffer zeroed after awaited read; no private copy saved');
   const occupied=acquireAccidentPhotoProcessingSlot();try{await expected('VALIDATION_BUSY',()=>withVerifiedCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input,async()=>{consumed++;}));}finally{occupied.release();}
   check(consumed===1,'BUSY_ADMISSION_REACHED_CONSUMER');console.log('PASS 7: occupied admission refuses before image buffering/consumer');
   let injected=false;const changed:AccidentPhotoSqlScope={query:async(sql,values)=>{const r=await d.query(sql,values);if(!sql.includes('AS "originalEnvelopeMatches"'))return r;injected=true;return {...r,rows:r.rows.map(v=>({...v,sha256Hex:hash==='0'.repeat(64)?'1'.repeat(64):'0'.repeat(64)}))};}};
   await expected('EVIDENCE_PHOTO_READ_BYTES_CHANGED',()=>withVerifiedCompletedAccidentPhotoReadInSqlScope(changed,binding.namespaceId,input,async()=>{consumed++;}));check(injected && consumed===1,'INJECTED_SHA_REACHED_CONSUMER');console.log('PASS 8: response-copy SHA mismatch rejected against real file; originals unchanged');
   const mutated:{buffer?:Buffer}={};await expected('EVIDENCE_PHOTO_VERIFIED_READ_STOPPED',()=>withVerifiedCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input,async(_metadata,bytes)=>{consumed++;mutated.buffer=bytes;bytes[0]=0;}));
   check(consumed===2 && Buffer.isBuffer(mutated.buffer) && mutated.buffer.every(v=>v===0),'CONSUMER_VIOLATION_NOT_STOPPED_OR_CLEARED');console.log('PASS 9: TEST consumer mutation stops success and clears buffer; file untouched');
  });check(same(binding,await lease.inspectBinding()),'BINDING_CHANGED');
 });
 const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);check(baseline===await snapshot() && same(binding,final) && stable(before,await lstat(filename,{bigint:true})) && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'READ_CHANGED_BASELINE');
 console.log('PASS 10: original database snapshots, scene counts, binding/root and published identity unchanged');
 console.log('ALL 10 NO_WRITE_VERIFIED_PRIVATE_PHOTO_READ_CHECKS_PASSED');
 console.log('HttpAuthenticationHeadersServingBackpressureVerifiedReplayAuthorizationRacesCrashAndPowerLoss=NOT_TESTED');
 console.log('NO APPLICATION ROW WRITES, FILE WRITES, DELETION, PERMISSION REPAIRS OR PRIVATE BYTE COPIES SAVED.');
 console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);else console.error('FAIL: VERIFIED_PHOTO_READ_CHECK_STOPPED. Leave image/receipt/permissions unchanged; no raw errors printed.');}).finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
