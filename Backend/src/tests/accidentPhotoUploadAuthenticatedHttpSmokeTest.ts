// NEW: Backend/src/tests/accidentPhotoUploadAuthenticatedHttpSmokeTest.ts
// COMPILE FIRST. Isolated 127.0.0.1:0 PREVIEW test, never imports app.ts.
// Real requireAuth middleware + current SQL gate; privately signed test tokens,
// NOT real password/login-flow or real citizen-account tests. No tokens printed.
// Generated 4x4 PNG in memory only. No journals, private files, fixture writes,
// publication, completion, reference reservation or original receipt disclosure.
// Access gate executes in short READ ONLY transaction before multipart reception.
// Stop other test DB writers/sync. Full before/after snapshots must match.
// Real reporter/assignment SQL already tested separately; HTTP concurrency,
// live upload mounting, durable storage, replay/crash recovery remain untested.
// Explicit runtime flag: --run-authenticated-upload-preview-check.

import express from 'express';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { strict as assert } from 'node:assert';
import { createHash, randomUUID } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';
import type { ClientRequest } from 'node:http';
import { z } from 'zod';
import { db } from '../config/db';
import { env } from '../config/env';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import type { AccidentPhotoSqlScope } from '../services/accidentEvidencePhotoSubmissionLeaseService';
import { requireAccidentPhotoUploadReceptionInSqlScope as requireAccess,
  AccidentPhotoUploadAccessRefused, AccidentPhotoUploadAccessFailure } from '../services/accidentPhotoUploadAccessService';
import { withAccidentPhotoMultipart, AccidentPhotoMultipartFailure } from '../services/accidentPhotoMultipartService';
import { AccidentPhotoUploadRequestFailure } from '../services/accidentPhotoUploadRequestService';
import { acquireAccidentPhotoProcessingSlot, AccidentPhotoValidationFailure } from '../services/accidentPhotoValidationService';

const TEST_DATABASE='police_app_rebuild_012_test';
const uuid=z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(v=>v!=='00000000-0000-0000-0000-000000000000');
const tables=['incidents','incident_assignments','officers','accident_evidence_storage_namespace',
 'incident_accident_attachments','incident_accident_attachment_history','incident_accident_attachment_submissions',
 'incident_accident_scenes','incident_accident_history','incident_accident_submissions'] as const;
async function snapshot():Promise<string>{
 const rows:unknown[]=[];
 for(const table of tables){
  const r=await db.query(`SELECT COUNT(*)::integer AS total,
   md5(COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text) AS digest FROM public.${table} t`);
  assert.equal(r.rows.length,1);
  rows.push([table,z.object({total:z.number().int().nonnegative(),digest:z.string().regex(/^[0-9a-f]{32}$/)}).strict().parse(r.rows[0])]);
 }
 return JSON.stringify(rows); // Internal comparison only; no hashes/rows printed.
}
async function earlyGate(incidentId:string,officerId:string):Promise<void>{
 const client=await db.connect();let open=false,discard=false;
 try{
  await client.query('BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY');open=true;
  await client.query("SET LOCAL statement_timeout='5s'");
  const scope:AccidentPhotoSqlScope={async query(sql,values){
   if(!open || !/^\s*SELECT\b/i.test(sql) || /;|\b(INSERT|UPDATE|DELETE|TRUNCATE|ALTER|CREATE|DROP)\b/i.test(sql))throw new Error('SELECT_ONLY_GATE_REQUIRED');
   const r=await client.query(sql,[...(values??[])]);return{rows:r.rows,rowCount:r.rowCount};
  }};
  await requireAccess(scope,{incidentId,officerId});
 }finally{
  if(open){try{await client.query('ROLLBACK');}catch{discard=true;}}
  client.release(discard);
  if(discard)throw new AccidentPhotoUploadAccessFailure('PHOTO_ACCESS_CHECK_UNAVAILABLE',503);
 }
}
const boundary='PoliceSyntheticAuthenticatedPreview';
interface Field{name:string;text:string;}
function fields():Field[]{return[
 {name:'submissionId',text:'11111111-1111-4111-8111-111111111111'},
 {name:'expectedVersion',text:'2'},
 {name:'changeReason',text:'Synthetic authenticated preview only'},
 {name:'caption',text:'Generated PNG; not stored as evidence'}
];}
function multipart(png:Buffer,items=fields()):Buffer{
 const parts:Buffer[]=[];
 for(const item of items)parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${item.name}"\r\n\r\n${item.text}\r\n`));
 parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="synthetic.png"\r\nContent-Type: image/png\r\n\r\n`),png,Buffer.from(`\r\n--${boundary}--\r\n`));
 return Buffer.concat(parts);
}
interface Reply{status:number;payload:unknown;}
async function main():Promise<void>{
 assert.equal(process.argv.length,3);assert.equal(process.argv[2],'--run-authenticated-upload-preview-check');
 assert.ok(env.JWT_SECRET.length>=32 && env.JWT_SECRET!=='change-me-in-production');
 const database=await db.query('SELECT current_database() AS name');
 assert.equal(database.rows.length,1);assert.equal(database.rows[0]?.name,TEST_DATABASE);
 const selected=await db.query(`SELECT i.id::text AS incident_id,s.officer_id::text AS admin_id,i.row_version AS version
  FROM public.incidents i JOIN public.incident_accident_attachment_submissions s ON s.incident_id=i.id
  JOIN public.officers o ON o.id=s.officer_id
  WHERE i.title=$1 AND i.incident_type='ACCIDENT' AND i.reported_by_officer_id=o.id
   AND s.state='COMPLETED' AND s.response_status=201 AND o.police_id=$2 AND o.role='ADMIN'`,
  ['SYNTHETIC durable photo staging test','PD1001']);
 assert.equal(selected.rows.length,1);
 const context=z.object({incident_id:uuid,admin_id:uuid,version:z.literal(2)}).strict().parse(selected.rows[0]);
 const patrolRows=await db.query("SELECT id::text AS id FROM public.officers WHERE police_id=$1 AND role='PATROL_OFFICER'",['PD2001']);
 assert.equal(patrolRows.rows.length,1);const patrolId=uuid.parse(patrolRows.rows[0]?.id);
 assert.equal((await db.query('SELECT id FROM public.incident_assignments WHERE incident_id=$1::uuid AND officer_id=$2::uuid AND revoked_at IS NULL',[context.incident_id,patrolId])).rows.length,0);
 const absent=randomUUID();assert.equal((await db.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[absent])).rows.length,0);
 const before=await snapshot();
 const png=await sharp({create:{width:4,height:4,channels:3,background:{r:20,g:60,b:100}}}).png().toBuffer();
 const sha=createHash('sha256').update(png).digest('hex');
 const options={algorithm:'HS256' as const,issuer:'police-operations-api',audience:'police-officer-app',expiresIn:'5m' as const};
 const token=(id:string,role:string,type='OFFICER')=>jwt.sign({userId:id,role,tokenType:type},env.JWT_SECRET,options);
 const admin=token(context.admin_id,'ADMIN');
 const falseAdmin=token(patrolId,'ADMIN');
 const falsePatrol=token(context.admin_id,'PATROL_OFFICER');
 const citizenType=token(context.admin_id,'ADMIN','CITIZEN');
 const expired=jwt.sign({userId:context.admin_id,role:'ADMIN',tokenType:'OFFICER'},env.JWT_SECRET,{...options,expiresIn:-1});
 const wrongAudience=jwt.sign({userId:context.admin_id,role:'ADMIN',tokenType:'OFFICER'},env.JWT_SECRET,{...options,audience:'police-citizen-app'});
 const split=admin.split('.');split[2]=(split[2][0]==='A'?'B':'A')+split[2].slice(1);const tampered=split.join('.');
 let consumed=0,gateEntries=0,gateAllows=0;
 const app=express();app.disable('x-powered-by');app.disable('etag');
 app.use((_req,res,next)=>{res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Vary','Authorization');res.setHeader('X-Content-Type-Options','nosniff');next();});
 app.post('/synthetic-upload/:incidentId',requireAuth,(req:AuthenticatedRequest,res)=>{
  void(async()=>{
   try{
    if(!req.user){res.status(401).json({message:'Missing bearer token'});return;}
    const ids=z.object({incidentId:uuid,officerId:uuid}).strict().safeParse({incidentId:req.params.incidentId,officerId:req.user.userId});
    if(!ids.success || Object.keys(req.query).length){res.status(400).json({message:'Valid route identifiers and no query overrides are required.'});return;}
    const trusted=ids.data;
    const preview=await withAccidentPhotoMultipart(req,res,async()=>{
     gateEntries+=1;assert.equal(req.file,undefined);assert.equal(req.body,undefined);
     if(trusted.officerId===context.admin_id)assert.equal(req.user?.role,'ADMIN');
     if(trusted.officerId===patrolId)assert.equal(req.user?.role,'PATROL_OFFICER');
     await earlyGate(trusted.incidentId,trusted.officerId);gateAllows+=1;
    },async input=>{
     consumed+=1;assert.equal(input.photo.sha256Hex,sha);assert.equal(input.photo.byteLength,png.length);
     return{demoOnly:true,stored:false,mimeType:input.photo.mimeType,width:input.photo.width,height:input.photo.height,byteLength:input.photo.byteLength};
    });
    res.json(preview);
   }catch(error:unknown){
    let status=503,message='Synthetic preview check unavailable.';
    if(error instanceof AccidentPhotoUploadAccessRefused){status=404;message='Incident not found.';}
    else if(error instanceof AccidentPhotoUploadAccessFailure || error instanceof AccidentPhotoMultipartFailure
     || error instanceof AccidentPhotoUploadRequestFailure || error instanceof AccidentPhotoValidationFailure){status=error.httpStatus;message=error.message;}
    if(!res.destroyed && !res.headersSent)res.status(status).json({message});
   }
  })();
 });
 const server=createServer(app);
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});
 const address=server.address();assert.ok(address && typeof address!=='string');
 const port:number=address.port;
 async function send(path:string,bearer?:string,body?:Buffer):Promise<Reply>{
  return await new Promise<Reply>((resolve,reject)=>{
   const client:ClientRequest=httpRequest({hostname:'127.0.0.1',port,path,method:'POST',agent:false,
    headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`,...(bearer?{Authorization:`Bearer ${bearer}`} :{}),...(body?{'Content-Length':String(body.length)}:{})}
   },response=>{
    const chunks:Buffer[]=[];let length=0;
    response.on('data',(chunk:Buffer)=>{length+=chunk.length;if(length>8192){client.destroy(new Error('RESPONSE_LIMIT'));return;}chunks.push(chunk);});
    response.on('error',reject);response.on('end',()=>{
     try{const payload:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));resolve({status:response.statusCode??0,payload});client.destroy();}
     catch{reject(new Error('INVALID_PREVIEW_RESPONSE'));client.destroy();}
    });
   });
   client.on('error',reject);client.setTimeout(8000,()=>client.destroy(new Error('EARLY_REFUSAL_TIMEOUT')));
   if(body)client.end(body);
   else{client.flushHeaders();client.write(Buffer.from('SYNTHETIC_INCOMPLETE_PREAMBLE_'));}
   // No end/boundary for early-refusal requests: response must precede parsing
   // completion, not merely refuse after buffering an entire supplied photo.
  });
 }
 const path=`/synthetic-upload/${context.incident_id}`;
 async function refused(route:string,status:number,bearer?:string,body?:Buffer){
  const n=consumed;const response=await send(route,bearer,body);assert.equal(response.status,status);assert.equal(consumed,n);
  const value=z.object({message:z.string().min(1)}).strict().parse(response.payload);
  if(status===404)assert.equal(value.message,'Incident not found.');
 }
 function free(){const slot=acquireAccidentPhotoProcessingSlot();slot.release();}
 async function accept(bearer:string){
  const response=await send(path,bearer,multipart(png));assert.equal(response.status,200);
  assert.deepEqual(response.payload,{demoOnly:true,stored:false,mimeType:'image/png',width:4,height:4,byteLength:png.length});free();
 }
 let passed=0;const pass=(label:string)=>{passed+=1;console.log(`PASS ${passed}: ${label}`);};
 console.log('AUTHENTICATED UPLOAD PREVIEW: real middleware/SQL; signed TEST claims; generated PNG only.');
 console.log(`Database=${TEST_DATABASE}`);
 try{
  assert.equal(address.address,'127.0.0.1');assert.notEqual(address.port,4000);free();
  pass('retained context and independent loopback server verified; no image-file access');
  const gatesBefore=gateEntries;await refused(path,401);assert.equal(gateEntries,gatesBefore);free();
  pass('missing token refused before gate or completion of an upload body');
  for(const t of ['not-a-token',tampered,expired,wrongAudience])await refused(path,401,t);free();
  pass('invalid, tampered, expired and wrong-audience tokens refused on incomplete bodies');
  await refused(path,401,citizenType);free();
  pass('signed CITIZEN-type test claims refused; not a real citizen-login test');
  await refused(path,404,falseAdmin);free();
  pass('unassigned real patrol denied despite false ADMIN token role');
  await refused(`/synthetic-upload/${absent}`,404,admin);free();
  pass('absent incident returns identical 404 before incomplete body parsing');
  await refused('/synthetic-upload/not-a-uuid',400,admin);free();
  pass('malformed route incident refused before reception');
  await refused(path+'?officerId=override',400,admin);free();
  pass('query actor override refused before reception');
  const held=acquireAccidentPhotoProcessingSlot();
  try{await refused(path,401);await refused(path,404,falseAdmin);}finally{held.release();}
  pass('authentication/access denials still win while processing admission is busy');
  await accept(admin);pass('authorized admin reaches bounded parsing/decode and a non-storing preview');
  await accept(falsePatrol);pass('actual DB admin role replaces false PATROL token role');
  const changed=fields();changed[3]={name:'officerId',text:patrolId};await refused(path,400,admin,multipart(png,changed));free();
  pass('body actor injection refused by strict multipart request schema');
  await refused(path,413,admin,multipart(png,[...fields(),{name:'caption',text:'duplicate'}]));free();
  assert.equal(consumed,2);assert.equal(gateAllows,4);
  pass('extra text field refused; ordinary failure leaves admission available');
 }finally{
  server.closeAllConnections();await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
 }
 assert.equal(server.listening,false);assert.equal(await snapshot(),before);
 pass('temporary server closed and full database baseline unchanged');assert.equal(passed,14);
 console.log('ALL 14 AUTHENTICATED_NO_WRITE_UPLOAD_PREVIEW_CHECKS_PASSED');
 console.log('TemporaryLoopbackServerClosed=true');console.log('RetainedPhotoDatabaseBaselineUnchanged=true');
 console.log('RealLoginCitizenAccountAssignedReporterHTTPConcurrencyJournalStorageReplayRecovery=NOT_TESTED');
 console.log('NO LIVE ROUTE, EVIDENCE FILE OPERATIONS OR APPLICATION DATABASE WRITES REQUESTED. UPLOADS REMAIN DISABLED.');
}
void main().catch(()=>{process.exitCode=1;console.error('FAIL: authenticated preview test stopped. No raw tokens, URLs, IDs or diagnostics printed. Do not retry or change retained evidence.');})
 .finally(async()=>{try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone test pool did not close.');}});
