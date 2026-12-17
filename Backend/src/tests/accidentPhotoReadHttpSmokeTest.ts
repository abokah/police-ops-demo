// NEW Backend/src/tests/accidentPhotoReadHttpSmokeTest.ts
// Compile only first. Later opt-in: --run-loopback-photo-http-check
// Ephemeral 127.0.0.1:0 server mounts ONLY new router; does NOT import app.ts.
// Private in-memory signed test claims, including CITIZEN-type/misclaimed role.
// Not a real citizen login, password/login-flow or live-app mounting test.
// Generated retained 4x4 COMPLETED PNG only; no images/tokens/IDs/hashes printed/saved.
// Reads only; no application/file writes, permission repairs, uploads or replay.
// Finish of small body tested. Large-body backpressure/abort/races/crashes not tested.
import express from 'express';
import jwt from 'jsonwebtoken';
import type {Server} from 'node:http';
import path from 'node:path';
import type {BigIntStats} from 'node:fs';
import {lstat,readdir} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {db} from '../config/db';
import {env} from '../config/env';
import router from '../routes/accidentPhotoReadRoutes';
import {ACCIDENT_EVIDENCE_TEST_DATABASE,EvidenceStorageConfigurationFailure} from '../services/accidentEvidenceStorageConfig';
import {inspectAccidentEvidenceTestBindingForPhotoFiles} from '../services/accidentEvidenceStorageBindingService';
import {acquireAccidentPhotoProcessingSlot} from '../services/accidentPhotoValidationService';
const TITLE='SYNTHETIC durable photo staging test';
const META_KEYS=['attachmentId','incidentId','caption','mimeType','byteLength','width','height','incidentVersion','createdAt'].sort();
function check(ok:boolean,code:string):void{if(!ok)throw new Error(code);}
function identity(v:unknown):string{if(typeof v!=='string' || !/^[0-9a-f-]{36}$/.test(v))throw new Error('SYNTHETIC_ID_REQUIRED');return v;}
function record(v:unknown):Record<string,unknown>{if(!v || typeof v!=='object' || Array.isArray(v))throw new Error('PUBLIC_JSON_REQUIRED');return v as Record<string,unknown>;}
function stable(a:BigIntStats,b:BigIntStats):boolean{return a.dev===b.dev && a.ino===b.ino && a.size===b.size && a.nlink===b.nlink && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;}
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
let server:Server|undefined;
const watchdog=setTimeout(()=>{server?.closeAllConnections();console.error('FAIL: LOOPBACK_PHOTO_HTTP_TIMEOUT. Leave files/receipts/permissions unchanged; no cleanup.');process.exit(1);},120000);
async function stopServer():Promise<void>{const s=server;if(!s)return;server=undefined;await new Promise<void>((resolve,reject)=>{s.close(e=>e?reject(e):resolve());s.closeIdleConnections();});}
async function main():Promise<void>{
 if(process.argv.length!==3 || process.argv[2]!=='--run-loopback-photo-http-check')throw new Error('EXPLICIT_LOOPBACK_HTTP_FLAG_REQUIRED');
 check(env.JWT_SECRET.length>=32 && env.JWT_SECRET!=='change-me-in-production','PRIVATE_SIGNING_SECRET_REQUIRED');
 console.log('PHOTO HTTP READS: isolated loopback router; private in-memory test tokens; retained synthetic PNG only.');
 const binding=await inspectAccidentEvidenceTestBindingForPhotoFiles(db),baseline=await snapshot();
 const selected=await db.query(`SELECT s.incident_id::text AS incident,s.attachment_id::text AS attachment,s.officer_id::text AS officer,
 s.namespace_id::text AS namespace,s.sha256_hex AS sha,s.byte_length AS bytes,i.row_version AS version
 FROM public.incident_accident_attachment_submissions s JOIN public.incidents i ON i.id=s.incident_id JOIN public.officers o ON o.id=s.officer_id
 WHERE i.title=$1 AND i.incident_type='ACCIDENT' AND i.status='UNDER_REVIEW' AND i.reported_by_officer_id=o.id
 AND o.police_id=$2 AND o.role='ADMIN' AND s.state='COMPLETED' AND s.response_status=201 AND s.pixel_width=4 AND s.pixel_height=4 AND s.mime_type='image/png'`,[TITLE,'PD1001']);
 const row=selected.rows[0];check(selected.rows.length===1 && row?.version===2 && typeof row.sha==='string' && /^[0-9a-f]{64}$/.test(row.sha) && typeof row.bytes==='number' && row.bytes>0,'COMPLETED_SYNTHETIC_CONTEXT_REQUIRED');
 const incidentId=identity(row.incident),attachmentId=identity(row.attachment),officerId=identity(row.officer),sha=String(row.sha),length=Number(row.bytes);check(identity(row.namespace)===binding.namespaceId,'NAMESPACE_CHANGED');
 const patrol=await db.query("SELECT id::text AS id FROM public.officers WHERE police_id=$1 AND role='PATROL_OFFICER'",['PD2001']);check(patrol.rows.length===1,'DEMO_PATROL_REQUIRED');const patrolId=identity(patrol.rows[0].id);
 check((await db.query('SELECT id FROM public.incident_assignments WHERE incident_id=$1::uuid AND officer_id=$2::uuid AND revoked_at IS NULL',[incidentId,patrolId])).rows.length===0,'UNASSIGNED_PATROL_REQUIRED');
 const filename=path.win32.join(binding.rootPath,`photo-${attachmentId}.png`),before=await lstat(filename,{bigint:true}),entries=(await readdir(binding.rootPath)).sort();check(before.isFile() && !before.isSymbolicLink() && before.nlink===BigInt(1) && entries.length===2,'ONE_PRIVATE_PUBLISHED_FILE_REQUIRED');
 const options={algorithm:'HS256' as const,issuer:'police-operations-api',audience:'police-officer-app',expiresIn:'5m' as const};
 const admin=jwt.sign({userId:officerId,role:'ADMIN',tokenType:'OFFICER'},env.JWT_SECRET,options);
 // Deliberately false ADMIN claim: requireAuth must re-read PATROL role.
 const unassigned=jwt.sign({userId:patrolId,role:'ADMIN',tokenType:'OFFICER'},env.JWT_SECRET,options);
 // Correct signature/issuer/audience, wrong tokenType: type isolation only.
 const citizenType=jwt.sign({userId:officerId,role:'ADMIN',tokenType:'CITIZEN'},env.JWT_SECRET,options);
 const parts=admin.split('.');parts[2]=(parts[2][0]==='A'?'B':'A')+parts[2].slice(1);const tampered=parts.join('.');
 const app=express();app.disable('x-powered-by');app.use(express.json({limit:'16kb'}));app.use('/api/v1/accident-photos',router);
 const listener=app.listen(0,'127.0.0.1');server=listener;
 await new Promise<void>((resolve,reject)=>{listener.once('listening',resolve);listener.once('error',reject);});
 const address=listener.address();check(!!address && typeof address==='object' && address.address==='127.0.0.1','LOOPBACK_BIND_REQUIRED');
 if(!address || typeof address==='string')throw new Error('LOOPBACK_ADDRESS_REQUIRED');
 const origin=`http://127.0.0.1:${address.port}`,metadata=`/api/v1/accident-photos/${incidentId}/${attachmentId}`,file=metadata+'/file';
 async function request(url:string,token?:string,method='GET',extra:Record<string,string>={}):Promise<globalThis.Response>{
  return fetch(origin+url,{method,headers:{...(token?{Authorization:`Bearer ${token}`} :{}),...extra},redirect:'error',signal:AbortSignal.timeout(25000)});
 }
 function cache(r:globalThis.Response):void{check((r.headers.get('cache-control')||'').includes('no-store') && (r.headers.get('vary')||'').toLowerCase().includes('authorization') && r.headers.get('x-content-type-options')==='nosniff','PROTECTED_HEADERS_REQUIRED');}
 async function errorStatus(url:string,status:number,token?:string,method='GET',extra:Record<string,string>={}):Promise<void>{
  const r=await request(url,token,method,extra);cache(r);check(r.status===status,'EXPECTED_HTTP_STATUS_MISSING');
  const bytes=Buffer.from(await r.arrayBuffer());try{check(!r.headers.get('content-disposition'),'ERROR_DISCLOSES_DOWNLOAD');if(method!=='HEAD'){const value=record(JSON.parse(bytes.toString('utf8')));check(typeof value.message==='string' && Object.keys(value).length===1,'SANITIZED_ERROR_REQUIRED');if(status===404)check(value.message==='Incident or photo not found.','NONDISCLOSING_404_REQUIRED');}}finally{bytes.fill(0);}
 }
 async function metadataRead():Promise<void>{const r=await request(metadata,admin);cache(r);check(r.status===200 && !r.headers.has('etag'),'METADATA_200_NO_ETAG_REQUIRED');const v=record(await r.json()),a=record(v.attachment);check(JSON.stringify(Object.keys(v).sort())===JSON.stringify(['attachment','currentIncidentVersion','privateImageVerified'].sort()) && JSON.stringify(Object.keys(a).sort())===JSON.stringify(META_KEYS) && a.attachmentId===attachmentId && a.incidentVersion===2 && v.currentIncidentVersion===2 && v.privateImageVerified===false,'PUBLIC_ONLY_METADATA_REQUIRED');}
 async function fileRead(extra:Record<string,string>={}):Promise<void>{
  const r=await request(file,admin,'GET',extra);
  const flags={Status200:r.status===200,NoStore:(r.headers.get('cache-control')||'').includes('no-store'),VaryAuthorization:(r.headers.get('vary')||'').toLowerCase().includes('authorization'),NoSniff:r.headers.get('x-content-type-options')==='nosniff',MimeMatches:r.headers.get('content-type')==='image/png',LengthHeaderMatches:r.headers.get('content-length')===String(length),DispositionMatches:r.headers.get('content-disposition')===`attachment; filename="accident-photo-${attachmentId}.png"`,RangesDisabled:r.headers.get('accept-ranges')==='none',CspMatches:r.headers.get('content-security-policy')==="default-src 'none'; sandbox",NoEtag:!r.headers.has('etag')};
  if(Object.values(flags).some(v=>!v)){
   // Status and booleans only. No URL/IDs, hashes, actual headers or response body.
   console.log(`DownloadHttpStatus=${r.status}`);
   for(const [name,value] of Object.entries(flags))console.log(`Download${name}=${value}`);
   const discarded=Buffer.from(await r.arrayBuffer());discarded.fill(0);
   throw new Error('VERIFIED_ATTACHMENT_HEADERS_REQUIRED');
  }
  const bytes=Buffer.from(await r.arrayBuffer());
  try{
   const sizeMatches=bytes.length===length,hashMatches=createHash('sha256').update(bytes).digest('hex')===sha;
   if(!sizeMatches || !hashMatches){console.log(`DownloadBodyLengthMatches=${sizeMatches}`);console.log(`DownloadBodyHashMatches=${hashMatches}`);}
   check(sizeMatches && hashMatches,'HTTP_BODY_NOT_ORIGINAL');
  }finally{bytes.fill(0);}
 }
 console.log(`Database=${binding.databaseName}`);console.log('PASS 1: retained completed fixture and private loopback-only server verified; live app unmounted');
 for(const url of [metadata,file])await errorStatus(url,401);console.log('PASS 2: missing bearer rejected on metadata and file');
 for(const token of ['not-a-token',tampered,citizenType])for(const url of [metadata,file])await errorStatus(url,401,token);
 console.log('PASS 3: invalid/tampered and signed CITIZEN-type test claims rejected on both routes');
 for(const url of [metadata,file])await errorStatus(url,404,unassigned);console.log('PASS 4: real unassigned patrol denied despite false ADMIN token claim');
 await metadataRead();console.log('PASS 5: authenticated admin receives public-only metadata, no-store and no image-verification claim');
 await fileRead();console.log('PASS 6: authenticated original PNG body and private attachment/security headers match');
 await fileRead({'If-None-Match':'*','If-Modified-Since':'Wed, 14 Oct 2026 12:00:00 GMT'});console.log('PASS 7: conditional headers do not bypass verification or produce cache-only 304');
 await errorStatus(file,400,admin,'GET',{Range:'bytes=0-7'});await errorStatus(file,400,admin,'GET',{'If-Range':'untrusted'});await errorStatus(metadata+'?officerId=ignored',400,admin);console.log('PASS 8: ranges and caller query overrides refused without download');
 const absent=randomUUID();check((await db.query('SELECT id FROM public.incidents WHERE id=$1::uuid',[absent])).rows.length===0 && (await db.query('SELECT id FROM public.incident_accident_attachments WHERE id=$1::uuid',[absent])).rows.length===0,'ABSENT_ID_COLLISION');
 await errorStatus('/api/v1/accident-photos/not-a-uuid/'+attachmentId,400,admin);
 for(const suffix of ['', '/file']){await errorStatus(`/api/v1/accident-photos/${absent}/${attachmentId}${suffix}`,404,admin);await errorStatus(`/api/v1/accident-photos/${incidentId}/${absent}${suffix}`,404,admin);}console.log('PASS 9: malformed IDs rejected; missing parent/photo are nondisclosing 404');
 for(const method of ['POST','DELETE','HEAD'])for(const url of [metadata,file])await errorStatus(url,405,admin,method);console.log('PASS 10: POST/DELETE/HEAD refused; no upload or mutation endpoint');
 const held=acquireAccidentPhotoProcessingSlot();try{await errorStatus(file,503,admin);await metadataRead();}finally{held.release();}console.log('PASS 11: busy processing admission returns sanitized 503; metadata remains available');
 await stopServer();const final=await inspectAccidentEvidenceTestBindingForPhotoFiles(db);
 check(baseline===await snapshot() && final.namespaceId===binding.namespaceId && final.bindingId===binding.bindingId && final.manifestSha256===binding.manifestSha256 && final.rootPath===binding.rootPath && !final.evidenceStorageEnabled && stable(before,await lstat(filename,{bigint:true})) && JSON.stringify(entries)===JSON.stringify((await readdir(final.rootPath)).sort()),'HTTP_TEST_CHANGED_RETAINED_STATE');
 console.log('PASS 12: loopback server closed; original records, scene counts, binding/root and private file identity unchanged');
 console.log('ALL 12 ISOLATED_LOOPBACK_PHOTO_HTTP_READ_CHECKS_PASSED');
 console.log('RealLoginCitizenAccountLiveAppMountLargeBodyBackpressureAbortVerifiedReplayRacesCrashAndPowerLoss=NOT_TESTED');
 console.log('NO FILE SAVES, UPLOADS, TOKEN PRINTS, PERMISSION REPAIRS OR APPLICATION DATABASE WRITES REQUESTED.');
 console.log('LIVE ROUTER REMAINS UNMOUNTED. UPLOADS AND OPERATIONAL EVIDENCE STORAGE REMAIN DISABLED.');
}
void main().catch(e=>{process.exitCode=1;if(e instanceof EvidenceStorageConfigurationFailure)console.error(`FAIL: ${e.code}\n${e.message}`);else console.error('FAIL: ISOLATED_PHOTO_HTTP_CHECK_STOPPED. Leave image/receipt/permissions unchanged; no raw URLs, tokens or errors printed.');}).finally(async()=>{try{server?.closeAllConnections();await stopServer();}catch{process.exitCode=1;console.error('FAIL: temporary server did not close cleanly.');}try{await db.end();}catch{process.exitCode=1;console.error('FAIL: standalone pool did not close cleanly.');}clearTimeout(watchdog);});
