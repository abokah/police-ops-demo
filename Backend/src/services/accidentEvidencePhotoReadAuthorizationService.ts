// NEW: Backend/src/services/accidentEvidencePhotoReadAuthorizationService.ts
// COMPILE ONLY. Internal current-access METADATA read. No image IO/HTTP/routes.
// No operations on import, writes, version/receipt changes, or enabled uploads.
// ONLY call inside live lease.transaction(): parent FOR UPDATE FIRST, then a
// fresh READ COMMITTED statement checks role/reporter/active assignment after
// waiting. Assignment management must lock same parent. Not READ ONLY SQL.
// Missing/inaccessible parent or missing matching photo: identical 404 result.
// APPROVED/CLOSED/newer versions do not block authorized historical reads.
// Actor UUID is claim: future HTTP requireAuth and req.user, never request body.
// Namespace from actual lease binding, never client. Descriptor is INTERNAL;
// serialize ONLY metadata. No namespace/SHA/journal/officer IDs/paths/EXIF there.
// Does NOT verify private bytes. Future reader must check access, ACL, identity,
// SHA and full decode before serving. No express.static or production claim.
// Original downloads may retain EXIF; separate privacy policy still required.

import {z} from 'zod';
import {ACCIDENT_PHOTO_MAX_BYTES,ACCIDENT_PHOTO_MAX_PIXELS,ACCIDENT_PHOTO_MAX_SIDE} from './accidentPhotoValidationService';
import {AccidentPhotoSqlScope,AccidentEvidencePhotoLeaseFailure} from './accidentEvidencePhotoSubmissionLeaseService';
const uuid=z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(v=>v!=='00000000-0000-0000-0000-000000000000');
const reference=z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
const inputSchema=z.object({incidentId:uuid,officerId:uuid,attachmentId:uuid}).strict();
const receiptSchema=z.object({attachmentId:uuid,incidentId:uuid,incidentVersion:z.number().int().min(2).max(2147483647)}).strict();
const rowSchema=z.object({attachmentId:uuid,incidentId:uuid,submissionId:reference,namespaceId:uuid,creatorId:uuid,
 caption:z.string().min(1).max(2000).nullable(),mimeType:z.enum(['image/jpeg','image/png']),extension:z.enum(['jpg','png']),
 byteLength:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_BYTES),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),
 width:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE),height:z.number().int().min(1).max(ACCIDENT_PHOTO_MAX_SIDE),
 previousVersion:z.number().int().min(1).max(2147483646),incidentVersion:z.number().int().min(2).max(2147483647),
 createdAt:z.date(),changeReason:z.string().min(5).max(2000),journalState:z.literal('COMPLETED'),responseStatus:z.literal(201),
 responsePayload:receiptSchema,failureCode:z.null(),finishedAt:z.date(),originalEnvelopeMatches:z.literal(true)}).strict();
export interface AccidentPhotoPublicMetadata {
 readonly attachmentId:string;readonly incidentId:string;readonly caption:string|null;
 readonly mimeType:'image/jpeg'|'image/png';readonly byteLength:number;readonly width:number;readonly height:number;
 readonly incidentVersion:number;readonly createdAt:string;
}
export interface AccidentPhotoPrivateReadDescriptor {
 readonly attachmentId:string;readonly incidentId:string;readonly submissionId:string;readonly namespaceId:string;
 readonly creatorId:string;readonly mimeType:'image/jpeg'|'image/png';readonly extension:'jpg'|'png';readonly byteLength:number;
 readonly sha256Hex:string;readonly width:number;readonly height:number;readonly previousVersion:number;readonly incidentVersion:number;
}
export type AccidentPhotoReadAuthorizationResult=
 |{readonly kind:'NOT_FOUND';readonly httpStatus:404;readonly message:'Incident or photo not found.'}
 |{readonly kind:'AUTHORIZED_METADATA';readonly metadata:AccidentPhotoPublicMetadata;
 readonly privateDescriptor:AccidentPhotoPrivateReadDescriptor;readonly currentIncidentVersion:number;
 readonly originalReceipt:Readonly<z.infer<typeof receiptSchema>>;readonly privateImageVerified:false;readonly evidenceStorageEnabled:false};
function stop(code:string):never{throw new AccidentEvidencePhotoLeaseFailure(code);}
function notFound():AccidentPhotoReadAuthorizationResult{return Object.freeze({kind:'NOT_FOUND',httpStatus:404,message:'Incident or photo not found.'});}
async function currentAccess(d:AccidentPhotoSqlScope,incidentId:string,officerId:string):Promise<boolean>{
 const r=await d.query(`SELECT current_setting('transaction_isolation') AS isolation,
 EXISTS(SELECT 1 FROM public.incidents i JOIN public.officers o ON o.id=$2::uuid
 WHERE i.id=$1::uuid AND (o.role='ADMIN' OR i.reported_by_officer_id=o.id OR EXISTS(
 SELECT 1 FROM public.incident_assignments a WHERE a.incident_id=i.id AND a.officer_id=o.id AND a.revoked_at IS NULL))) AS allowed`,[incidentId,officerId]);
 if(r.rows.length!==1 || r.rowCount!==1 || r.rows[0]?.isolation!=='read committed' || typeof r.rows[0]?.allowed!=='boolean')stop('EVIDENCE_PHOTO_READ_ACCESS_STATE_INVALID');
 return r.rows[0].allowed===true;
}
export async function authorizeCompletedAccidentPhotoReadInSqlScope(database:AccidentPhotoSqlScope,namespaceId:string,trustedInput:unknown):Promise<AccidentPhotoReadAuthorizationResult>{
 const parsed=inputSchema.safeParse(trustedInput),ns=uuid.safeParse(namespaceId);
 if(!parsed.success || !ns.success)stop('EVIDENCE_PHOTO_READ_INPUT_INVALID');
 const input=parsed.data,namespace=ns.data;
 const parent=await database.query('SELECT row_version FROM public.incidents WHERE id=$1::uuid FOR UPDATE',[input.incidentId]);
 if(parent.rows.length===0 && parent.rowCount===0)return notFound();
 const version=parent.rows[0]?.row_version;
 if(parent.rows.length!==1 || parent.rowCount!==1 || typeof version!=='number' || !Number.isInteger(version) || version<1)stop('EVIDENCE_PHOTO_READ_PARENT_INVALID');
 if(!await currentAccess(database,input.incidentId,input.officerId))return notFound();
 const bound=await database.query(`SELECT namespace_id::text AS namespace_id FROM public.accident_evidence_storage_namespace
 WHERE namespace_id=$1::uuid AND singleton AND deployment_scope='ISOLATED_TEST' AND database_name_at_creation=current_database()
 AND current_database()='police_app_rebuild_012_test' AND current_setting('session_replication_role')='origin'`,[namespace]);
 if(bound.rows.length!==1 || bound.rowCount!==1 || bound.rows[0]?.namespace_id!==namespace)stop('EVIDENCE_PHOTO_READ_NAMESPACE_INVALID');
 const result=await database.query(`SELECT a.id::text AS "attachmentId",a.incident_id::text AS "incidentId",a.submission_id::text AS "submissionId",
 a.namespace_id::text AS "namespaceId",a.created_by_officer_id::text AS "creatorId",a.caption,a.mime_type AS "mimeType",a.file_extension AS extension,
 a.byte_length AS "byteLength",a.sha256_hex AS "sha256Hex",a.pixel_width AS width,a.pixel_height AS height,
 a.previous_incident_version AS "previousVersion",a.incident_version AS "incidentVersion",a.created_at AS "createdAt",a.change_reason AS "changeReason",
 s.state AS "journalState",s.response_status AS "responseStatus",s.response_payload AS "responsePayload",s.failure_code AS "failureCode",s.finished_at AS "finishedAt",
 (ROW(a.id,a.incident_id,a.namespace_id,a.created_by_officer_id,a.previous_incident_version,a.change_reason,a.caption,a.mime_type,a.byte_length,a.sha256_hex,a.pixel_width,a.pixel_height)
 IS NOT DISTINCT FROM ROW(s.attachment_id,s.incident_id,s.namespace_id,s.officer_id,s.expected_incident_version,s.change_reason,s.caption,s.mime_type,s.byte_length,s.sha256_hex,s.pixel_width,s.pixel_height)) AS "originalEnvelopeMatches"
 FROM public.incident_accident_attachments a JOIN public.incident_accident_attachment_submissions s ON s.submission_id=a.submission_id
 WHERE a.incident_id=$1::uuid AND a.id=$2::uuid`,[input.incidentId,input.attachmentId]);
 if(result.rows.length===0 && result.rowCount===0)return notFound();
 const checked=rowSchema.safeParse(result.rows[0]);
 if(result.rows.length!==1 || result.rowCount!==1 || !checked.success)stop('EVIDENCE_PHOTO_READ_COMPLETED_ROW_INVALID');
 const a=checked.data;
 if(a.attachmentId!==input.attachmentId || a.incidentId!==input.incidentId || a.namespaceId!==namespace
 || a.incidentVersion!==a.previousVersion+1 || a.incidentVersion>version || a.width*a.height>ACCIDENT_PHOTO_MAX_PIXELS
 || a.extension!==(a.mimeType==='image/png'?'png':'jpg') || a.responsePayload.attachmentId!==a.attachmentId
 || a.responsePayload.incidentId!==a.incidentId || a.responsePayload.incidentVersion!==a.incidentVersion)stop('EVIDENCE_PHOTO_READ_COMPLETED_IDENTITY_INVALID');
 const history=await database.query(`SELECT COUNT(*)::integer AS total,COUNT(*) FILTER(WHERE h.incident_id=$2::uuid AND h.edited_by_officer_id=$3::uuid
 AND h.event_type='ACCIDENT_PHOTO_ADDED' AND h.change_reason=$4 AND h.previous_version=$5 AND h.new_version=$6 AND h.before_data='{}'::jsonb
 AND h.after_data=(SELECT to_jsonb(a) FROM public.incident_accident_attachments a WHERE a.id=$1::uuid))::integer AS exact
 FROM public.incident_accident_attachment_history h WHERE h.attachment_id=$1::uuid`,[a.attachmentId,a.incidentId,a.creatorId,a.changeReason,a.previousVersion,a.incidentVersion]);
 if(history.rows.length!==1 || history.rowCount!==1 || history.rows[0]?.total!==1 || history.rows[0]?.exact!==1)stop('EVIDENCE_PHOTO_READ_HISTORY_INVALID');
 if(!await currentAccess(database,input.incidentId,input.officerId))return notFound();
 const metadata:AccidentPhotoPublicMetadata=Object.freeze({attachmentId:a.attachmentId,incidentId:a.incidentId,caption:a.caption,
 mimeType:a.mimeType,byteLength:a.byteLength,width:a.width,height:a.height,incidentVersion:a.incidentVersion,createdAt:a.createdAt.toISOString()});
 const privateDescriptor:AccidentPhotoPrivateReadDescriptor=Object.freeze({attachmentId:a.attachmentId,incidentId:a.incidentId,submissionId:a.submissionId,
 namespaceId:a.namespaceId,creatorId:a.creatorId,mimeType:a.mimeType,extension:a.extension,byteLength:a.byteLength,sha256Hex:a.sha256Hex,
 width:a.width,height:a.height,previousVersion:a.previousVersion,incidentVersion:a.incidentVersion});
 return Object.freeze({kind:'AUTHORIZED_METADATA',metadata,privateDescriptor,currentIncidentVersion:version,
 originalReceipt:Object.freeze({...a.responsePayload}),privateImageVerified:false,evidenceStorageEnabled:false});
}
