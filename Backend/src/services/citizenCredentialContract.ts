// CITIZEN_PASSWORD_MVP_V1. No passwords in outcome protocol or logs.
import { z } from 'zod';

export type PasswordIntent={citizenId:string;intentId:string;expectedCredentialVersion:number;state:'PREPARED'|'COMPLETED'|'CANCELLED'|'EXPIRED'|'SUPERSEDED';preparedAt:string;expiresAt:string;settledAt:string|null;resultingCredentialVersion:number|null};
export const credentialUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
export const credentialVersion=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=2147483646;
export const credentialUtc=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(v);
export function passwordBytes(s:string){let n=0;for(const ch of s){const c=ch.codePointAt(0)!;n+=c<=127?1:c<=2047?2:c<=65535?3:4;}return n;}
export function newPasswordAllowed(v:unknown):v is string{return typeof v==='string'&&[...v].length>=15&&[...v].length<=64&&passwordBytes(v)<=72;}
export function intentValue(raw:unknown,actor:string):PasswordIntent{if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('INTENT_UNCONFIRMED');const v=raw as Record<string,unknown>,keys=['citizenId','intentId','expectedCredentialVersion','state','preparedAt','expiresAt','settledAt','resultingCredentialVersion'];if(Object.keys(v).sort().join('|')!==keys.sort().join('|')||v.citizenId!==actor||!credentialUuid(v.citizenId)||!credentialUuid(v.intentId)||!credentialVersion(v.expectedCredentialVersion)||v.expectedCredentialVersion>=2147483646||!credentialUtc(v.preparedAt)||!credentialUtc(v.expiresAt)||typeof v.state!=='string'||!['PREPARED','COMPLETED','CANCELLED','EXPIRED','SUPERSEDED'].includes(v.state))throw new Error('INTENT_UNCONFIRMED');if(v.state==='PREPARED'){if(v.settledAt!==null||v.resultingCredentialVersion!==null)throw new Error('INTENT_UNCONFIRMED');}else{if(!credentialUtc(v.settledAt)||!credentialVersion(v.resultingCredentialVersion)||!(v.state==='COMPLETED'?v.resultingCredentialVersion===v.expectedCredentialVersion+1:v.state==='SUPERSEDED'?v.resultingCredentialVersion>v.expectedCredentialVersion:v.resultingCredentialVersion===v.expectedCredentialVersion))throw new Error('INTENT_UNCONFIRMED');}return v as PasswordIntent;}

export const preparePasswordSchema=z.object({intentId:z.string().uuid().transform(v=>v.toLowerCase()),expectedCredentialVersion:z.number().int().min(1).max(2147483645)}).strict();
export const passwordCommitSchema=z.object({intentId:z.string().uuid().transform(v=>v.toLowerCase()),currentPassword:z.string().min(1).max(200).refine(v=>passwordBytes(v)<=72),newPassword:z.string().refine(newPasswordAllowed),confirmation:z.string().max(128)}).strict().refine(v=>v.newPassword===v.confirmation);
export const credentialLoginSchema=z.object({email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),password:z.string().min(1).max(200)}).strict();
export const credentialPageSchema=z.object({offset:z.coerce.number().int().min(0).max(100000).default(0)}).strict();
export class CredentialFailure extends Error{constructor(public code:string,public status=503){super(code);}}
