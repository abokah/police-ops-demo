// NEW: Backend/src/tests/accidentPhotoUploadAccessRollbackSmokeTest.ts
// COMPILE FIRST. Runtime needs approval for TEMPORARY DB fixture writes.
// Isolated test DB only. New synthetic incident/assignment, ROLLBACK only.
// Never edits retained photo parent, officers, attachments/history/journals,
// namespaces or scenes. No files/images/HTTP. Stop other test DB writers/sync.
// Actual role/reporter/assignment SQL, NOT HTTP auth or concurrent revocation.
// Explicit runtime flag: --run-upload-access-rollback-check. Uploads stay disabled.
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { db } from '../config/db';
import type { PoolClient } from 'pg';
import type { AccidentPhotoSqlScope } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { authorizeAccidentPhotoUploadReceptionInSqlScope as authorize,
 requireAccidentPhotoUploadReceptionInSqlScope as requireAccess,
 AccidentPhotoUploadAccessRefused } from '../services/accidentPhotoUploadAccessService';
const TEST_DATABASE = 'police_app_rebuild_012_test';
const tables = ['incidents','incident_assignments','officers','accident_evidence_storage_namespace',
 'incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions',
 'incident_accident_scenes','incident_accident_history','incident_accident_submissions'] as const;
const digestSchema = z.object({ total: z.number().int().nonnegative(), digest: z.string().regex(/^[0-9a-f]{32}$/) }).strict();
async function snapshot(c: PoolClient): Promise<string> {
 const parts: Array<readonly [string,z.infer<typeof digestSchema>]> = [];
 for (const table of tables) {
  // Identifiers come exclusively from the hardcoded whitelist.
  const result = await c.query(`SELECT COUNT(*)::integer AS total,
   md5(COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text) AS digest FROM public.${table} t`);
  assert.equal(result.rows.length,1); parts.push([table,digestSchema.parse(result.rows[0])]);
 }
 return JSON.stringify(parts); // Internal comparison only; never printed/saved.
}
async function main(): Promise<void> {
 assert.equal(process.argv.length,3); assert.equal(process.argv[2],'--run-upload-access-rollback-check');
 let client: PoolClient | undefined; let open=false; let discard=false; let passed=0;
 const pass=(label:string)=>{ passed+=1; console.log(`PASS ${passed}: ${label}`); };
 try {
  client=await db.connect(); const c=client;
  const identity=await c.query('SELECT current_database() AS name');
  assert.equal(identity.rows.length,1); assert.equal(identity.rows[0]?.name,TEST_DATABASE);
  console.log('UPLOAD ACCESS SQL: isolated database; NEW synthetic fixtures; ROLLBACK only.');
  console.log(`Database=${TEST_DATABASE}`);
  const actorRows=await c.query('SELECT id::text AS id,police_id,role::text AS role FROM public.officers WHERE police_id IN ($1,$2)', ['PD1001','PD2001']);
  const actors=z.array(z.object({id:z.string().uuid(),police_id:z.string(),role:z.string()}).strict()).parse(actorRows.rows);
  assert.equal(actors.length,2);
  const admin=actors.find(a=>a.police_id==='PD1001' && a.role==='ADMIN');
  const patrol=actors.find(a=>a.police_id==='PD2001' && a.role==='PATROL_OFFICER'); assert.ok(admin && patrol);
  const adminId:string=admin.id,patrolId:string=patrol.id;
  pass('isolated database and existing admin/patrol roles verified without officer edits');
  const retained=await c.query(`SELECT i.row_version AS version,s.state,s.response_status,
   (SELECT COUNT(*)::integer FROM public.incident_accident_attachments) AS attachments,
   (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_history) AS history,
   (SELECT COUNT(*)::integer FROM public.incident_accident_attachment_submissions) AS journals
   FROM public.incidents i JOIN public.incident_accident_attachment_submissions s ON s.incident_id=i.id
   WHERE i.title=$1 AND i.incident_type='ACCIDENT'`,['SYNTHETIC durable photo staging test']);
  assert.equal(retained.rows.length,1); const r=retained.rows[0];
  assert.equal(r.version,2); assert.equal(r.state,'COMPLETED'); assert.equal(r.response_status,201);
  assert.equal(r.attachments,1); assert.equal(r.history,1); assert.equal(r.journals,1);
  const before=await snapshot(c);
  pass('retained completed baseline recorded without private image access');
  await c.query('BEGIN ISOLATION LEVEL READ COMMITTED'); open=true;
  await c.query("SET LOCAL statement_timeout='5s'"); await c.query("SET LOCAL lock_timeout='3s'");
  const isolation=await c.query("SELECT current_setting('transaction_isolation') AS isolation");
  assert.equal(isolation.rows[0]?.isolation,'read committed');
  const incidentId=randomUUID(),assignmentId=randomUUID();
  await c.query(`INSERT INTO public.incidents
   (id,incident_number,incident_type,status,title,description,occurred_at,reported_by_officer_id,location_text,created_at,updated_at,row_version)
   VALUES($1::uuid,$2,'ACCIDENT','UNDER_REVIEW',$3,$4,TIMESTAMP '2026-09-01 09:00:00',$5::uuid,$6,NOW(),NOW(),1)`,
   [incidentId,`DEMO-UPLOAD-ACCESS-${incidentId}`,'SYNTHETIC early photo upload access rollback fixture',
    'Synthetic SQL access check only; no image or evidence record',adminId,'SYNTHETIC LOCATION']);
  let gateQueries=0;
  const scope:AccidentPhotoSqlScope={async query(sql,values){
   if(!open || !/^\s*SELECT\b/i.test(sql) || /;|\b(INSERT|UPDATE|DELETE|TRUNCATE|ALTER|CREATE|DROP)\b/i.test(sql)) throw new Error('ACCESS_SCOPE_SELECT_ONLY');
   gateQueries+=1; const result=await c.query(sql,[...(values??[])]); return {rows:result.rows,rowCount:result.rowCount};
  }};
  const trusted=(officerId:string)=>({incidentId,officerId});
  const allow=async(officerId:string)=>{assert.deepEqual(await authorize(scope,trusted(officerId)),
   {kind:'RECEPTION_ACCESS_ALLOWED',writeAuthorized:false,receiptVerified:false});};
  const deny=async(value:unknown)=>{assert.deepEqual(await authorize(scope,value),
   {kind:'NOT_FOUND',httpStatus:404,message:'Incident not found.'});};
  const advance=async()=>{await c.query('UPDATE public.incidents SET row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$2::uuid WHERE id=$1::uuid',[incidentId,adminId]);};
  pass('new fixture is transaction-only; service SQL scope is SELECT-only');
  await allow(adminId); await requireAccess(scope,trusted(adminId));
  pass('current database admin receives reception permission only');
  await deny(trusted(patrolId)); pass('unassigned non-reporter patrol receives nondisclosing 404');
  const missingIncident=randomUUID(),missingOfficer=randomUUID();
  assert.equal((await c.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[missingIncident])).rows.length,0);
  assert.equal((await c.query('SELECT id FROM public.officers WHERE id=$1::uuid',[missingOfficer])).rows.length,0);
  await deny({incidentId:missingIncident,officerId:adminId}); await deny({incidentId,officerId:missingOfficer});
  pass('missing parent and officer receive identical nondisclosing 404');
  await assert.rejects(()=>requireAccess(scope,trusted(patrolId)),(error:unknown)=>{
   assert.ok(error instanceof AccidentPhotoUploadAccessRefused); assert.equal(error.httpStatus,404);
   assert.equal(error.message,'Incident not found.'); return true;
  }); pass('real SQL denial throws from adapter before parsing');
  await c.query(`INSERT INTO public.incident_assignments(id,incident_id,officer_id,assigned_by_officer_id,assignment_reason)
   VALUES($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5)`,[assignmentId,incidentId,patrolId,adminId,'Synthetic early upload access assignment']);
  await advance(); await allow(patrolId); pass('active assignment grants patrol reception access');
  await c.query(`UPDATE public.incident_assignments SET revoked_at=GREATEST(clock_timestamp(),assigned_at),
   revoked_by_officer_id=$2::uuid,revocation_reason=$3 WHERE id=$1::uuid`,[assignmentId,adminId,'Synthetic early upload access revocation']);
  await advance(); await deny(trusted(patrolId)); pass('revoked assignment no longer grants access on fresh SQL check');
  await c.query('UPDATE public.incidents SET reported_by_officer_id=$2::uuid,row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$3::uuid WHERE id=$1::uuid',[incidentId,patrolId,adminId]);
  await allow(patrolId); pass('non-admin reporter receives access without active assignment');
  for(const status of ['APPROVED','CLOSED']) {
   await c.query('UPDATE public.incidents SET status=$2,row_version=row_version+1,updated_at=NOW(),updated_by_officer_id=$3::uuid WHERE id=$1::uuid',[incidentId,status,adminId]);
   await allow(adminId); await allow(patrolId);
  }
  assert.ok(gateQueries>=12); pass('locked/newer fixture permits reception only, not edits or receipt disclosure');
  await c.query('ROLLBACK'); open=false;
  assert.equal((await c.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[incidentId])).rows.length,0);
  assert.equal((await c.query('SELECT id FROM public.incident_assignments WHERE id=$1::uuid',[assignmentId])).rows.length,0);
  assert.equal(await snapshot(c),before); pass('rollback removed new fixtures and restored full baseline table snapshots');
  assert.equal(passed,12);
  console.log('ALL 12 UPLOAD_ACCESS_SQL_ROLLBACK_CHECKS_PASSED');
  console.log('FixtureChangesRolledBack=true'); console.log('RetainedPhotoDatabaseBaselineUnchanged=true');
  console.log('HTTPAuthenticationConcurrentRevocationMultipartJournalStorageReplayAndRecovery=NOT_TESTED');
  console.log('NO FILE OPERATIONS, OFFICER EDITS, PHOTO METADATA WRITES OR COMMITTED APPLICATION WRITES REQUESTED. UPLOADS REMAIN DISABLED.');
 } finally {
  if(client && open) {try{await client.query('ROLLBACK');open=false;}catch{discard=true;process.exitCode=1;console.error('FAIL: rollback confirmation unavailable; unsafe connection discarded.');}}
  if(client)client.release(discard);
 }
}
void main().catch(()=>{process.exitCode=1;console.error('FAIL: upload-access SQL rollback test stopped. No raw SQL, identities or credentials printed. Do not retry or alter retained evidence.');})
 .finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone test pool did not close.');}});
