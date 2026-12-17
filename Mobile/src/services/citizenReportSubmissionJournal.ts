// CITIZEN_REPORT_JOURNEY_MVP_V1. Small SecureStore chunks, one head per server-identified citizen.
// No token in stored data. No cross-account enumeration or automatic deletion/retry.
// Retained prepared/sent envelope is immutable. Only a verified receipt resolves it.
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { isUuid,payloadValue } from './citizenReportJourneyClient';
import type { ReportPayload,CitizenReport } from './citizenReportJourneyClient';
export type ReportPending={submissionId:string;phase:'PREPARED'|'DISPATCHED'|'RESOLVED';payload:ReportPayload|null;reportId?:string;reportNumber?:string};
type Head={version:1;owner:string;submissionId:string;phase:ReportPending['phase'];parts:number;digest:string;reportId?:string;reportNumber?:string};
let chain:Promise<unknown>=Promise.resolve();
function serial<T>(fn:()=>Promise<T>):Promise<T>{const next=chain.then(fn,fn);chain=next.then(()=>undefined,()=>undefined);return next;}
function headKey(owner:string){if(!isUuid(owner))throw new Error('INVALID_OWNER');return 'citizen_report_v1.'+owner+'.head';}
function partKey(owner:string,id:string,n:number){return 'citizen_report_v1.'+owner+'.'+id+'.part.'+n;}
const digest=(s:string)=>Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,s);
async function head(owner:string):Promise<Head|null>{
 const raw=await SecureStore.getItemAsync(headKey(owner));if(raw===null)return null;const h=JSON.parse(raw) as Head;
 if(!h||h.version!==1||h.owner!==owner||!isUuid(h.submissionId)||!['PREPARED','DISPATCHED','RESOLVED'].includes(h.phase)||!Number.isInteger(h.parts)||h.parts<1||h.parts>160||typeof h.digest!=='string'||!/^[0-9a-f]{64}$/.test(h.digest))throw new Error('JOURNAL_REVIEW_REQUIRED');
 if(h.phase==='RESOLVED'&&(!isUuid(h.reportId)||typeof h.reportNumber!=='string'))throw new Error('JOURNAL_REVIEW_REQUIRED');return h;
}
async function load(owner:string):Promise<ReportPending|null>{
 const h=await head(owner);if(!h)return null;
 if(h.phase==='RESOLVED')return {submissionId:h.submissionId,phase:h.phase,payload:null,reportId:h.reportId,reportNumber:h.reportNumber};
 let raw='';for(let i=0;i<h.parts;i++){const p=await SecureStore.getItemAsync(partKey(owner,h.submissionId,i));if(p===null)throw new Error('JOURNAL_REVIEW_REQUIRED');raw+=p;}
 if(await digest(raw)!==h.digest)throw new Error('JOURNAL_REVIEW_REQUIRED');const payload=payloadValue(JSON.parse(raw) as ReportPayload);
 return {submissionId:h.submissionId,phase:h.phase,payload};
}
export const readReportPending=(owner:string)=>serial(()=>load(owner));
export const prepareReport=(owner:string,payload:ReportPayload)=>serial(async()=>{
 if(await head(owner))throw new Error('EXISTING_REFERENCE');const id=Crypto.randomUUID(),raw=JSON.stringify(payloadValue(payload));
 const chars=Array.from(raw),parts=Math.ceil(chars.length/320);if(parts<1||parts>160)throw new Error('ENVELOPE_TOO_LARGE');
 for(let i=0;i<parts;i++)await SecureStore.setItemAsync(partKey(owner,id,i),chars.slice(i*320,(i+1)*320).join(''));
 const h:Head={version:1,owner,submissionId:id,phase:'PREPARED',parts,digest:await digest(raw)};
 await SecureStore.setItemAsync(headKey(owner),JSON.stringify(h));const verified=await load(owner);if(!verified||verified.submissionId!==id)throw new Error('JOURNAL_UNCONFIRMED');return verified;
});
export const markReportDispatched=(owner:string,id:string)=>serial(async()=>{
 const h=await head(owner);if(!h||h.submissionId!==id||h.phase==='RESOLVED')throw new Error('JOURNAL_REVIEW_REQUIRED');
 if(h.phase!=='DISPATCHED')await SecureStore.setItemAsync(headKey(owner),JSON.stringify({...h,phase:'DISPATCHED'}));
 const saved=await head(owner);if(!saved||saved.submissionId!==id||saved.phase!=='DISPATCHED')throw new Error('JOURNAL_UNCONFIRMED');
});
export const resolveReport=(owner:string,id:string,report:CitizenReport)=>serial(async()=>{
 const h=await head(owner);if(!h||h.submissionId!==id)throw new Error('JOURNAL_REVIEW_REQUIRED');
 if(h.phase==='RESOLVED'&&(h.reportId!==report.id||h.reportNumber!==report.report_number))throw new Error('JOURNAL_REVIEW_REQUIRED');
 await SecureStore.setItemAsync(headKey(owner),JSON.stringify({...h,phase:'RESOLVED',reportId:report.id,reportNumber:report.report_number}));
 const saved=await load(owner);if(!saved||saved.phase!=='RESOLVED'||saved.reportId!==report.id)throw new Error('JOURNAL_UNCONFIRMED');return saved;
});
export const clearResolvedReport=(owner:string)=>serial(async()=>{
 const h=await head(owner);if(!h||h.phase!=='RESOLVED')throw new Error('UNRESOLVED_REFERENCE_MUST_REMAIN');
 for(let i=0;i<h.parts;i++)await SecureStore.deleteItemAsync(partKey(owner,h.submissionId,i));
 await SecureStore.deleteItemAsync(headKey(owner));if(await head(owner))throw new Error('JOURNAL_UNCONFIRMED');
});
