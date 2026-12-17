import { z } from 'zod';

// CITIZEN_DEMO_REGISTRATION_MVP_V1. No credentials in protocol/journal metadata.
export const registrationUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
export function registrationPasswordBytes(v:string){let n=0;for(const ch of v){const c=ch.codePointAt(0)!;n+=c<=127?1:c<=2047?2:c<=65535?3:4;}return n;}
export const registrationPasswordAllowed=(v:unknown):v is string=>typeof v==='string'&&[...v].length>=15&&[...v].length<=64&&registrationPasswordBytes(v)<=72;
export const registrationName=(v:unknown):v is string=>typeof v==='string'&&v===v.trim()&&v.length>=2&&v.length<=100&&!/[\u0000-\u001f\u007f]/.test(v);
export const registrationEmail=(v:unknown):v is string=>typeof v==='string'&&v===v.trim().toLowerCase()&&v.length<=254&&/^[^\s@]+@[^\s@]+\.test$/.test(v);
export type RegistrationInput={registrationReference:string;email:string;displayName:string;password:string;confirmation:string};
export type RegistrationOrigin={citizenId:string;credentialVersion:number;registrationReference:string|null;createdAt:string};
export type RegistrationReply={registrationReference:string;signInRequired:true;identityVerified:false};
export function registrationOriginValue(raw:unknown):RegistrationOrigin{if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('ORIGIN_UNCONFIRMED');const v=raw as Record<string,unknown>;if(Object.keys(v).sort().join('|')!==['citizenId','credentialVersion','registrationReference','createdAt'].sort().join('|')||!registrationUuid(v.citizenId)||typeof v.credentialVersion!=='number'||!Number.isInteger(v.credentialVersion)||v.credentialVersion<1||v.credentialVersion>2147483646||!(v.registrationReference===null||registrationUuid(v.registrationReference))||typeof v.createdAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(v.createdAt))throw new Error('ORIGIN_UNCONFIRMED');return v as RegistrationOrigin;}
export function registrationReplyValue(raw:unknown,id:string):RegistrationReply{if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('REGISTRATION_OUTCOME_UNCONFIRMED');const v=raw as Record<string,unknown>;if(Object.keys(v).sort().join('|')!==['registrationReference','signInRequired','identityVerified'].sort().join('|')||v.registrationReference!==id||!registrationUuid(id)||v.signInRequired!==true||v.identityVerified!==false)throw new Error('REGISTRATION_OUTCOME_UNCONFIRMED');return {registrationReference:id,signInRequired:true,identityVerified:false};}

export const registrationInputSchema=z.object({registrationReference:z.string().uuid().transform(v=>v.toLowerCase()),email:z.string().max(254).trim().email().transform(v=>v.toLowerCase()).refine(registrationEmail),displayName:z.string().max(100).trim().refine(registrationName),password:z.string().max(128).refine(registrationPasswordAllowed),confirmation:z.string().max(128)}).strict().refine(v=>v.password===v.confirmation);
export class RegistrationFailure extends Error{constructor(public code:string,public status=503){super(code);}}
