// CITIZEN_REPORT_MESSAGES_MVP_V1. Strict bodies: no actor/role/time fields.
import { z } from 'zod';

// CITIZEN_REPORT_MESSAGES_MVP_V1. Plain text; IDs stay strings, not JS numbers.
export type MessageRole='citizen'|'admin';
export type MessageEnvelope={commandId:string;reportId:string;threadId:string|null;text:string};
export type MessageCreate=MessageEnvelope;
export type MessageCommand=MessageEnvelope;
export type MessageReceipt={messageId:string;commandId:string;threadId:string;reportId:string;senderKind:'CITIZEN'|'ADMIN';text:string;recordedAt:string};
export type MessageTarget={reportId:string;reportNumber:string;currentStatus:string;threadId:string|null};
export type MessageTargets={before:string|null;items:MessageTarget[];nextBefore:string|null};
export type MessagePage=MessageTarget&{before:string|null;items:MessageReceipt[];nextBefore:string|null};
export const messageIsUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
export const messageId=(v:unknown):v is string=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&(v.length<19||v<='9223372036854775807');
export const messageCompare=(a:string,b:string)=>a.length===b.length?(a===b?0:a<b?-1:1):a.length<b.length?-1:1;
export function messageCheck(v:unknown):asserts v{if(!v)throw new Error('MESSAGE_PROTOCOL_UNCONFIRMED');}
function object(v:unknown,keys:string){messageCheck(v&&typeof v==='object'&&!Array.isArray(v));messageCheck(Object.keys(v).sort().join(',')===keys.split(',').sort().join(','));return v as Record<string,unknown>;}
const short=(v:unknown,max=512):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;
export function canonicalMessage(v:unknown):string{messageCheck(typeof v==='string'&&v.length<=8000);const out=v.replace(/\r\n?/g,'\n').trim();let count=0,bytes=0;for(const ch of out){const cp=ch.codePointAt(0)!;messageCheck(!(cp>=0xd800&&cp<=0xdfff)&&!(cp<32&&cp!==9&&cp!==10)&&cp!==127);count++;bytes+=cp<128?1:cp<2048?2:cp<65536?3:4;}messageCheck(count>=1&&count<=2000&&bytes<=8000);return out;}
export function validateMessageEnvelope(role:MessageRole,raw:unknown):MessageEnvelope{messageCheck(role==='citizen'||role==='admin');const v=object(raw,'commandId,reportId,threadId,text');messageCheck(messageIsUuid(v.commandId)&&messageIsUuid(v.reportId)&&(role==='citizen'?v.threadId===null:messageIsUuid(v.threadId))&&typeof v.text==='string'&&canonicalMessage(v.text)===v.text);return v as MessageEnvelope;}
export function messageValue(raw:unknown):MessageReceipt{const v=object(raw,'messageId,commandId,threadId,reportId,senderKind,text,recordedAt');messageCheck(messageId(v.messageId)&&messageIsUuid(v.commandId)&&messageIsUuid(v.threadId)&&messageIsUuid(v.reportId)&&(v.senderKind==='CITIZEN'||v.senderKind==='ADMIN')&&typeof v.text==='string'&&canonicalMessage(v.text)===v.text&&typeof v.recordedAt==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(v.recordedAt)&&Number.isFinite(Date.parse(v.recordedAt)));return v as MessageReceipt;}
export function messageReceiptValue(role:MessageRole,input:MessageEnvelope,raw:unknown){const e=validateMessageEnvelope(role,input),v=messageValue(raw);messageCheck(v.commandId===e.commandId&&v.reportId===e.reportId&&v.text===e.text&&v.senderKind===(role==='citizen'?'CITIZEN':'ADMIN')&&(role==='citizen'||v.threadId===e.threadId));return v;}
function target(raw:unknown):MessageTarget{const v=object(raw,'reportId,reportNumber,currentStatus,threadId');messageCheck(messageIsUuid(v.reportId)&&short(v.reportNumber)&&short(v.currentStatus,100)&&(v.threadId===null||messageIsUuid(v.threadId)));return v as MessageTarget;}
export function messageTargetsValue(raw:unknown,role:MessageRole,before:string|null):MessageTargets{const v=object(raw,'before,items,nextBefore');messageCheck(v.before===before&&Array.isArray(v.items)&&v.items.length<=20&&(v.nextBefore===null||messageIsUuid(v.nextBefore)));const items=v.items.map(target);let last=before;for(const t of items){const key=role==='citizen'?t.reportId:t.threadId;messageCheck(key!==null&&(last===null||key<last));last=key;}messageCheck(v.nextBefore===null||(items.length===20&&v.nextBefore===last));return {before,items,nextBefore:v.nextBefore as string|null};}
export function messagePageValue(raw:unknown,before:string|null):MessagePage{const v=object(raw,'reportId,reportNumber,currentStatus,threadId,before,items,nextBefore'),t=target({reportId:v.reportId,reportNumber:v.reportNumber,currentStatus:v.currentStatus,threadId:v.threadId});messageCheck(v.before===before&&Array.isArray(v.items)&&v.items.length<=20&&(v.nextBefore===null||messageId(v.nextBefore)));const items=v.items.map(messageValue);let last=before;for(const m of items){messageCheck(m.threadId===t.threadId&&m.reportId===t.reportId&&(last===null||messageCompare(m.messageId,last)<0));last=m.messageId;}messageCheck(v.nextBefore===null||(items.length===20&&v.nextBefore===last));messageCheck(t.threadId!==null||(items.length===0&&v.nextBefore===null));return {...t,before,items,nextBefore:v.nextBefore as string|null};}

export const messageSendSchema=z.object({commandId:z.string().uuid().transform(v=>v.toLowerCase()),text:z.string().max(8000).refine(v=>{try{canonicalMessage(v);return true;}catch(_ignored){return false;}}).transform(canonicalMessage)}).strict();
export const messageQuerySchema=z.object({before:z.string().refine(messageId).optional()}).strict();
export const messageTargetsQuerySchema=z.object({before:z.string().uuid().transform(v=>v.toLowerCase()).optional()}).strict();
export class MessageFailure extends Error{constructor(public code:string,public status=503){super(code);}}
export type MessagePrincipal={role:MessageRole;actor:string;version:number|null};
