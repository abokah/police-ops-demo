// DISPATCH_OPERATIONS_MVP_V1. Pure input validation; no DB/network imports.
import { z } from 'zod';
export const dispatchId=z.string().uuid().regex(/^[0-9a-f-]{36}$/).refine(v=>v!=='00000000-0000-0000-0000-000000000000');
export const dispatchStatus=z.enum(['OPEN','ACKNOWLEDGED','EN_ROUTE','ARRIVED','CLOSED']);
export const dispatchPaging=z.object({kind:z.enum(['help','backup']),limit:z.coerce.number().int().min(1).max(50).default(20),offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict();
export const dispatchAssignment=z.object({expectedStatus:dispatchStatus,expectedVersion:z.number().int().min(0).max(2147483645),officerId:dispatchId.nullable(),unitId:dispatchId.nullable(),etaMinutes:z.number().int().min(0).max(1440).nullable(),reason:z.string().max(2000).trim().min(5).max(2000)}).strict().refine(v=>v.officerId!==null||v.unitId!==null,{message:'Select an officer or unit.'});
export const dispatchAlertId=z.string().refine(v=>/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=BigInt('9223372036854775807'));
