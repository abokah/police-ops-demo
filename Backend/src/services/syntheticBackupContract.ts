// SYNTHETIC_BACKUP_TEST_MVP_V1. Pure contract; not permission to write.
import { z } from 'zod';
export const SYNTHETIC_BACKUP_NOTES='SYNTHETIC-DEMO-NO-GPS | Fixed artificial coordinates for isolated alert testing only. Not a reported incident or real location. Do not dispatch.';
export const SYNTHETIC_LATITUDE=12.345678;
export const SYNTHETIC_LONGITUDE=-23.456789;
export const syntheticId=z.string().uuid().refine(v=>v!=='00000000-0000-0000-0000-000000000000');
export const syntheticBackupBody=z.object({submissionId:syntheticId,clientCreatedAt:z.string().datetime(),severity:z.string().trim().min(1).max(100)}).strict();
export type SyntheticBackupBody=z.infer<typeof syntheticBackupBody>;
export function syntheticBackupInput(v:SyntheticBackupBody){return{...v,latitude:SYNTHETIC_LATITUDE,longitude:SYNTHETIC_LONGITUDE,notes:SYNTHETIC_BACKUP_NOTES};}
