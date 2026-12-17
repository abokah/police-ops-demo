// CITIZEN_REPORT_JOURNEY_MVP_V1. Canonical reviewed input; owner never comes from body.
import { z } from 'zod';
export const reportInputSchema=z.object({
 category:z.string().trim().min(2).max(100),description:z.string().trim().min(5).max(5000),
 latitude:z.number().finite().min(-90).max(90).nullable(),
 longitude:z.number().finite().min(-180).max(180).nullable(),
 locationText:z.string().trim().min(3).max(500)
}).strict().refine(v=>(v.latitude===null)===(v.longitude===null),{message:'Provide both coordinates or neither.',path:['latitude']});
export const reportSubmissionSchema=z.object({submissionId:z.string().uuid(),payload:reportInputSchema}).strict();
export type CitizenReportInput=z.infer<typeof reportInputSchema>;
export type ReportSubmission=z.infer<typeof reportSubmissionSchema>;
export function canonicalReportInput(v:CitizenReportInput):CitizenReportInput {
 return {category:v.category,description:v.description,latitude:v.latitude,longitude:v.longitude,locationText:v.locationText};
}
