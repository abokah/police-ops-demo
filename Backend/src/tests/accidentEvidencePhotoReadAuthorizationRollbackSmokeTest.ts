// NEW: Backend/src/tests/accidentEvidencePhotoReadAuthorizationRollbackSmokeTest.ts
// COMPILE ONLY FIRST. Later explicit opt-in:
// node -r ts-node/register src/tests/accidentEvidencePhotoReadAuthorizationRollbackSmokeTest.ts --run-read-authorization-rollback-check
// Uses existing retained COMPLETED synthetic photo, parent initially 2.
// Reads metadata, manifest/layout and image STAT ONLY (NO photo content read).
// Temporarily changes ONLY retained synthetic parent/status/reporter and a new
// assignment/general fixture; deliberately rolls ALL changes back. No officer
// row edits, completed metadata writes, file writes/deletion/permission changes.
// Actual parent-lock/current SQL-role access and public projection tested; NOT
// HTTP authentication/serving/file verification/replay/races/crash/power loss.
// Source/IDs/SHA/private descriptors never printed. Stop other test/fixture edits.
// Do not rerun writers or reset immutable receipts. Operational uploads disabled.

import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {lstat,readdir} from 'node:fs/promises';
import type {BigIntStats} from 'node:fs';
import {db} from '../config/db';
import {ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {AccidentEvidenceTestBindingInspection,inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {AccidentPhotoSqlScope,AccidentEvidencePhotoLeaseFailure,withAccidentEvidencePhotoSubmissionLease} from '../services/accidentEvidencePhotoSubmissionLeaseService';
import {authorizeCompletedAccidentPhotoReadInSqlScope,AccidentPhotoReadAuthorizationResult} from '../services/accidentEvidencePhotoReadAuthorizationService';
const TITLE='SYNTHETIC durable photo staging test';
const PUBLIC_KEYS=['attachmentId','incidentId','caption','mimeType','byteLength','width','height','incidentVersion','createdAt'].sort();
class DeliberateRollback extends AccidentEvidencePhotoLeaseFailure{constructor(){super('SYNTHETIC_READ_AUTHORIZATION_ROLLBACK');}}
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function text(value:unknown):string{if(typeof value!=='string' || !/^[0-9a-f-]{36}$/.test(value))throw new Error('SYNTHETIC_IDENTITY_REQUIRED');return value;}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.nlink===b.nlink && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
function sameBinding(a:AccidentEvidenceTestBindingInspection,b:AccidentEvidenceTestBindingInspection):boolean{return a.namespaceId===b.namespaceId && a.bindingId===b.bindingId && a.manifestSha256===b.manifestSha256 && a.rootPath===b.rootPath && b.bindingVerified && !b.evidenceStorageEnabled;}
function assert404(result:AccidentPhotoReadAuthorizationResult):void{check(result.kind==='NOT_FOUND' && result.httpStatus===404 && result.message==='Incident or photo not found.','NONDISCLOSING_404_REQUIRED');}
function authorized(result:AccidentPhotoReadAuthorizationResult):Extract<AccidentPhotoReadAuthorizationResult,{kind:'AUTHORIZED_METADATA'}>{
 if(result.kind!=='AUTHORIZED_METADATA')throw new Error('AUTHORIZED_METADATA_REQUIRED');
 check(!result.privateImageVerified && !result.evidenceStorageEnabled && JSON.stringify(Object.keys(result.metadata).sort())===JSON.stringify(PUBLIC_KEYS),'PUBLIC_PROJECTION_OR_VERIFICATION_FLAGS_INVALID');return result;
}
async function expected(code:string,work:()=>Promise<unknown>):Promise<void>{let matched=false;try{await work();}catch(e){if(e instanceof AccidentEvidencePhotoLeaseFailure && e.code===code)matched=true;else throw e;}check(matched,'EXPECTED_READ_GUARD_MISSING');}
async function snapshot():Promise<string>{
 const r=await db.query(`SELECT current_database() AS database_name,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals,
 (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions WHERE state='COMPLETED') AS completed,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb)::text) FROM public.incidents i) AS incidents,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_assignments a) AS assignments,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(n) ORDER BY n.namespace_id),'[]'::jsonb)::text) FROM public.accident_evidence_storage_namespace n) AS namespace,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(o) ORDER BY o.id),'[]'::jsonb)::text) FROM public.officers o) AS officers,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(a) ORDER BY a.id),'[]'::jsonb)::text) FROM public.incident_accident_attachments a) AS attachment_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(h) ORDER BY h.id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_history h) AS history_snapshot,
 (SELECT md5(COALESCE(jsonb_agg(to_jsonb(s) ORDER BY s.submission_id),'[]'::jsonb)::text) FROM public.incident_accident_attachment_submissions s) AS journals_snapshot,
 (SELECT COUNT(*)::integer FROM public.incident_accident_scenes) AS scenes,
 (SELECT COUNT(*)::integer FROM public.incident_accident_history) AS scene_history,
 (SELECT COUNT(*)::integer FROM public.incident_accident_submissions) AS scene_submissions`);
 const row=r.rows[0];check(r.rows.length===1 && row?.database_name===ACCIDENT_EVIDENCE_TEST_DATABASE && row.attachments===1 && row.history===1 && row.journals===1 && row.completed===1,'ONE_COMPLETED_PHOTO_REQUIRED');return JSON.stringify(row);
}
const watchdog=setTimeout(()=>{console.error('FAIL: READ_AUTHORIZATION_ROLLBACK_TIMEOUT. Leave image/metadata/permissions unchanged; no cleanup requested.');process.exit(1);},120000);
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--run-read-authorization-rollback-check')throw new Error('EXPLICIT_READ_AUTHORIZATION_ROLLBACK_FLAG_REQUIRED');
 console.log('PHOTO READ AUTHORIZATION: metadata only; temporary parent/assignment fixtures ALL rolled back; no image reads.');
 const binding=await inspectAccidentEvidenceTestBindingForPhotoFiles(db),baseline=await snapshot();
 const rows=await db.query(`SELECT s.submission_id::text AS reference,s.incident_id::text AS incident,s.attachment_id::text AS attachment,
 s.officer_id::text AS officer,s.namespace_id::text AS namespace,i.row_version AS version,s.response_payload AS receipt
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND i.incident_type='ACCIDENT' AND i.status='UNDER_REVIEW' AND i.reported_by_officer_id=o.id
 AND s.state='COMPLETED' AND s.response_status=201 AND o.police_id=$2 AND o.role='ADMIN'`,[TITLE,'PD1001']);
 const row=rows.rows[0];check(rows.rows.length===1 && row?.version===2,'RETAINED_COMPLETED_CONTEXT_REQUIRED');
 const incidentId=text(row.incident),attachmentId=text(row.attachment),officerId=text(row.officer),referenceId=text(row.reference);
 check(text(row.namespace)===binding.namespaceId,'SYNTHETIC_NAMESPACE_CHANGED');
 const patrol=await db.query("SELECT id::text AS id FROM public.officers WHERE police_id=$1 AND role='PATROL_OFFICER'",['PD2001']);
 check(patrol.rows.length===1,'DEMO_PATROL_REQUIRED');const patrolId=text(patrol.rows[0].id);
 const name=path.win32.join(binding.rootPath,`photo-${attachmentId}.png`),imageBefore=await lstat(name,{bigint:true}),entries=(await readdir(binding.rootPath)).sort();
 check(imageBefore.isFile() && !imageBefore.isSymbolicLink() && imageBefore.nlink===BigInt(1) && entries.length===2,'SYNTHETIC_PUBLISHED_LAYOUT_REQUIRED');
 const input={incidentId,attachmentId,officerId};console.log(`Database=${binding.databaseName}`);
 console.log('PASS 1: real retained COMPLETED metadata, parent 2, admin/patrol fixtures and published-only layout verified');
 let rolledBack=false;
 await withAccidentEvidencePhotoSubmissionLease(db,referenceId,async lease=>{
  try{await lease.transaction(async d=>{
   let calls=0;const noSql:AccidentPhotoSqlScope={query:async()=>{calls++;throw new Error('SQL_MUST_NOT_RUN_FOR_INVALID_INPUT');}};
   await expected('EVIDENCE_PHOTO_READ_INPUT_INVALID',()=>authorizeCompletedAccidentPhotoReadInSqlScope(noSql,binding.namespaceId,{...input,filePath:'not-a-path'}));
   check(calls===0,'INVALID_READ_INPUT_QUERIED_SQL');console.log('PASS 2: extra caller-controlled path refused before SQL or metadata disclosure');
   let lookups=0;const counted:AccidentPhotoSqlScope={query:async(sql,values)=>{if(sql.includes('FROM public.incident_accident_attachments'))lookups++;return d.query(sql,values);}};
   const absentId=randomUUID();check((await d.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[absentId])).rows.length===0,'ABSENT_PARENT_ID_COLLISION');
   assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,incidentId:absentId}));
   const missingOfficer=randomUUID();check((await d.query('SELECT id FROM public.officers WHERE id=$1::uuid',[missingOfficer])).rows.length===0,'ABSENT_OFFICER_ID_COLLISION');
   assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,officerId:missingOfficer}));
   check(lookups===0,'UNAUTHORIZED_METADATA_LOOKUP');console.log('PASS 3: missing parent/officer return identical 404 before attachment lookup');
   assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,officerId:patrolId}));
   check(lookups===0,'UNASSIGNED_METADATA_LOOKUP');console.log('PASS 4: unassigned patrol non-reporter refused with identical 404 before metadata lookup');
   const original=authorized(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input));
   const digest=createHash('sha256').update(JSON.stringify(original.metadata)).digest('hex');
   check(original.metadata.attachmentId===attachmentId && original.metadata.incidentVersion===2 && original.currentIncidentVersion===2
    && original.privateDescriptor.namespaceId===binding.namespaceId,'AUTHORIZED_COMPLETED_METADATA_MISMATCH');
   console.log('PASS 5: authorized admin reads exact public-only metadata; internal descriptor is separate; no image-verification claim');
   for(const status of ['APPROVED','CLOSED']){
    await d.query('UPDATE public.incidents SET status=$2,row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$3::uuid WHERE id=$1::uuid',[incidentId,status,officerId]);
    const read=authorized(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,input));
    check(read.currentIncidentVersion>2 && createHash('sha256').update(JSON.stringify(read.metadata)).digest('hex')===digest,'LOCKED_HISTORICAL_READ_CHANGED_METADATA');
   }
   await d.query("UPDATE public.incidents SET status='UNDER_REVIEW',row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid",[incidentId,officerId]);
   console.log('PASS 6: temporary APPROVED/CLOSED and newer parents allow authorized immutable historical metadata; no reopening by reader');
   const missingAttachment=randomUUID();check((await d.query('SELECT id FROM public.incident_accident_attachments WHERE id=$1::uuid',[missingAttachment])).rows.length===0,'ABSENT_ATTACHMENT_ID_COLLISION');
   assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,{...input,attachmentId:missingAttachment}));
   const other=randomUUID();
   await d.query(`INSERT INTO public.incidents(id,incident_number,incident_type,status,title,description,occurred_at,reported_by_officer_id,location_text,created_at,updated_at,row_version)
    VALUES($1::uuid,$2,'GENERAL','UNDER_REVIEW',$3,$4,TIMESTAMP '2026-09-01 09:00:00',$5::uuid,$6,NOW(),NOW(),1)`,[other,`DEMO-READ-${other}`,'SYNTHETIC photo read rollback fixture','Synthetic metadata-only wrong-parent test',officerId,'SYNTHETIC LOCATION']);
   assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,{...input,incidentId:other}));
   console.log('PASS 7: absent photo and photo supplied for another authorized incident both return identical 404');
   await expected('EVIDENCE_PHOTO_READ_NAMESPACE_INVALID',()=>authorizeCompletedAccidentPhotoReadInSqlScope(d,randomUUID(),input));
   console.log('PASS 8: wrong internal namespace fails closed; no namespace table changes or image reads');
   const assignmentId=randomUUID();
   await d.query('INSERT INTO public.incident_assignments(id,incident_id,officer_id,assigned_by_officer_id,assignment_reason) VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5)',[assignmentId,incidentId,patrolId,officerId,'Synthetic metadata read assignment']);
   await d.query('UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,officerId]);
   const assigned=authorized(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,{...input,officerId:patrolId}));
   check(createHash('sha256').update(JSON.stringify(assigned.metadata)).digest('hex')===digest,'ASSIGNEE_PUBLIC_METADATA_CHANGED');
   console.log('PASS 9: temporarily active patrol assignee may read another officer original completed metadata');
   await d.query('UPDATE public.incident_assignments SET revoked_at=GREATEST(clock_timestamp(),assigned_at),revoked_by_officer_id=$2::uuid,revocation_reason=$3 WHERE id=$1::uuid',[assignmentId,officerId,'Synthetic metadata read revocation']);
   await d.query('UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,officerId]);
   const before=lookups;assert404(await authorizeCompletedAccidentPhotoReadInSqlScope(counted,binding.namespaceId,{...input,officerId:patrolId}));
   check(lookups===before,'REVOKED_METADATA_LOOKUP');console.log('PASS 10: revoked patrol immediately refused before original attachment lookup');
   await d.query('UPDATE public.incidents SET reported_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,patrolId]);
   const reporter=authorized(await authorizeCompletedAccidentPhotoReadInSqlScope(d,binding.namespaceId,{...input,officerId:patrolId}));
   check(createHash('sha256').update(JSON.stringify(reporter.metadata)).digest('hex')===digest,'REPORTER_PUBLIC_METADATA_CHANGED');
   console.log('PASS 11: temporary non-admin reporter may read original metadata without active assignment or ADMIN token claim');
   throw new DeliberateRollback();
  });}catch(e){if(e instanceof DeliberateRollback)rolledBack=true;else throw e;}
  check(rolledBack && sameBinding(binding,await lease.inspectBinding()),'CONTROLLED_READ_ROLLBACK_REQUIRED');
 });
 const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
 check(rolledBack && baseline===await snapshot() && sameBinding(binding,final) && stable(imageBefore,await lstat(name,{bigint:true}))
  && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'READ_AUTHORIZATION_ROLLBACK_CHANGED_BASELINE');
 console.log('PASS 12: controlled rollback restored all incident/assignment/officer/namespace/completed snapshots, scene counts, binding and published file identity');
 console.log('ALL 12 PHOTO_METADATA_READ_AUTHORIZATION_ROLLBACK_CHECKS_PASSED');
 console.log('HttpAuthenticationImageServingVerifiedReplayAuthorizationRacesCrashAndPowerLoss=NOT_TESTED');
 console.log('NO PHOTO CONTENT READS, FILE WRITES, DELETION, PERMISSION REPAIRS OR COMMITTED APPLICATION DATABASE WRITES REQUESTED.');
 console.log('UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);
 else console.error('FAIL: PHOTO_METADATA_READ_AUTHORIZATION_ROLLBACK_STOPPED. No raw errors printed; leave image/receipt/data unchanged.');
}).finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
