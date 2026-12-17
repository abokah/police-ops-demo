// CITIZEN_REPORT_PHOTOS_MVP_V1
import { z } from 'zod';
export const PHOTO_MAX_BYTES=8*1024*1024;
export const photoEnvelopeSchema=z.object({reportId:z.string().uuid(),submissionId:z.string().uuid(),sha256Hex:z.string().regex(/^[0-9a-f]{64}$/),byteLength:z.number().int().min(1).max(PHOTO_MAX_BYTES),mimeType:z.enum(['image/jpeg','image/png'])}).strict();
export type PhotoEnvelope=z.infer<typeof photoEnvelopeSchema>;
export class CitizenPhotoFailure extends Error {constructor(public code:string,public status=503){super(code);}}
export function samePhotoEnvelope(a:PhotoEnvelope,b:PhotoEnvelope):boolean{return a.reportId===b.reportId&&a.submissionId===b.submissionId&&a.sha256Hex===b.sha256Hex&&a.byteLength===b.byteLength&&a.mimeType===b.mimeType;}
