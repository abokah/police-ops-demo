// CITATION_REVIEW_MVP_V1
import { z } from 'zod';
export const reviewUuid=z.string().uuid().transform(s=>s.toLowerCase());
const canonical=(min:number)=>z.string().min(min).max(5000).refine(s=>s===s.trim());
export const reviewCreateSchema=z.object({submissionId:reviewUuid,citationId:reviewUuid,reason:canonical(10)}).strict();
export const reviewCommandSchema=z.object({commandId:reviewUuid,expectedVersion:z.number().int().min(1).max(2),targetStatus:z.enum(['IN_REVIEW','RESPONDED']),publicResponse:canonical(5).nullable()}).strict().refine(v=>v.targetStatus==='IN_REVIEW'?v.expectedVersion===1&&v.publicResponse===null:v.expectedVersion===2&&v.publicResponse!==null);
export const reviewPageSchema=z.object({offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict();
export const reviewAdminPageSchema=reviewPageSchema.extend({status:z.enum(['ALL','SUBMITTED','IN_REVIEW','RESPONDED']).default('ALL')}).strict();
export type ReviewCreateInput=z.infer<typeof reviewCreateSchema>;
export type ReviewCommandInput=z.infer<typeof reviewCommandSchema>;
export function sameReviewCreate(a:ReviewCreateInput,b:ReviewCreateInput){return a.submissionId===b.submissionId&&a.citationId===b.citationId&&a.reason===b.reason;}
export function sameReviewCommand(a:ReviewCommandInput,b:ReviewCommandInput){return a.commandId===b.commandId&&a.expectedVersion===b.expectedVersion&&a.targetStatus===b.targetStatus&&a.publicResponse===b.publicResponse;}
export class ReviewRefusal extends Error {constructor(public code:string,public status=503){super(code);}}
