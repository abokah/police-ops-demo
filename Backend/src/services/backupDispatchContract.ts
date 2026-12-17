// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1. Pure validation, not authorization.
import { z } from 'zod';
export const backupDispatchId=z.string().uuid().refine(v=>v!=='00000000-0000-0000-0000-000000000000');
export const backupStatuses=z.enum(['OPEN','ACKNOWLEDGED','EN_ROUTE','ARRIVED','CLOSED']);
export const backupNext:Readonly<Record<string,string>>={OPEN:'ACKNOWLEDGED',ACKNOWLEDGED:'EN_ROUTE',EN_ROUTE:'ARRIVED',ARRIVED:'CLOSED'};
const common={expectedStatus:backupStatuses,expectedVersion:z.number().int().min(0).max(2147483645),reason:z.string().max(2000).trim().min(5).max(2000)};
const assignment=z.object({...common,action:z.literal('ASSIGN'),officerId:backupDispatchId.nullable(),unitId:backupDispatchId.nullable(),etaMinutes:z.number().int().min(0).max(1440).nullable(),acceptLegacyReplacement:z.boolean()}).strict().refine(v=>v.officerId!==null||v.unitId!==null,{message:'Select an officer or unit.'});
const status=z.object({...common,action:z.literal('STATUS'),nextStatus:backupStatuses}).strict();
export const backupDispatchChange=z.union([assignment,status]);
export type BackupDispatchChange=z.infer<typeof backupDispatchChange>;
export const backupDispatchPage=z.object({limit:z.coerce.number().int().min(1).max(50).default(20),offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict();
