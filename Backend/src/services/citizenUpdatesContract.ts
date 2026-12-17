// CITIZEN_REPLY_INBOX_MVP_V1
// CITIZEN_UPDATES_INBOX_MVP_V1
import { z } from 'zod';
export const inboxIdValid=(v:unknown):v is string=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&(v.length<19||v<='9223372036854775807');
export const inboxIdSchema=z.string().refine(inboxIdValid);
export const inboxPageSchema=z.object({before:inboxIdSchema.optional()}).strict();
export const inboxSeenSchema=z.object({}).strict();
export const inboxKinds=['HELP_SUBMITTED','HELP_STATUS_CHANGED','HELP_ASSIGNMENT_UPDATED','REPORT_SUBMITTED','REPORT_STATUS_CHANGED','CITATION_REVIEW_PROGRESS','REPORT_ADMIN_REPLY'] as const;
export class InboxRefusal extends Error {constructor(public code:string,public status=503){super(code);}}
