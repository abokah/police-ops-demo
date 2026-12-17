// CITIZEN_REPORT_JOURNEY_MVP_V1. No automatic retry. Never log Axios/config/body.
import api from './citizenApi';
import { getCitizenToken } from './citizenSessionService';
export type ReportSession={token:string;citizenId:string};
export type ReportPayload={category:string;description:string;latitude:number|null;longitude:number|null;locationText:string};
export type CitizenReport={id:string;report_number:string;category:string;description:string;latitude:number|null;longitude:number|null;location_text:string|null;status:string;created_at:string;updated_at:string};
export type ReportEvent={eventId:string;kind:'SUBMISSION_RECORDED'|'STATUS_CHANGED';previousStatus:string|null;status:string;recordedAt:string};
export const isUuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function payloadValue(v:ReportPayload):ReportPayload {
 if(typeof v.category!=='string'||v.category!==v.category.trim()||v.category.length<2||v.category.length>100||typeof v.description!=='string'||v.description!==v.description.trim()||v.description.length<5||v.description.length>5000||typeof v.locationText!=='string'||v.locationText!==v.locationText.trim()||v.locationText.length<3||v.locationText.length>500)throw new Error('INVALID_PAYLOAD');
 const absent=v.latitude===null&&v.longitude===null,valid=typeof v.latitude==='number'&&Number.isFinite(v.latitude)&&Math.abs(v.latitude)<=90&&typeof v.longitude==='number'&&Number.isFinite(v.longitude)&&Math.abs(v.longitude)<=180;
 if(!absent&&!valid)throw new Error('INVALID_COORDINATES');
 return {category:v.category,description:v.description,latitude:v.latitude,longitude:v.longitude,locationText:v.locationText};
}
export function reportValue(raw:unknown):CitizenReport {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('INVALID_REPORT');const v=raw as Record<string,unknown>;
 if(!isUuid(v.id)||!['report_number','category','description','status','created_at','updated_at'].every(k=>typeof v[k]==='string')||!(v.location_text===null||typeof v.location_text==='string'))throw new Error('INVALID_REPORT');
 for(const key of ['latitude','longitude'])if(!(v[key]===null||(typeof v[key]==='number'&&Number.isFinite(v[key]))))throw new Error('INVALID_REPORT');
 return {id:v.id,report_number:v.report_number as string,category:v.category as string,description:v.description as string,latitude:v.latitude as number|null,longitude:v.longitude as number|null,location_text:v.location_text as string|null,status:v.status as string,created_at:v.created_at as string,updated_at:v.updated_at as string};
}
export function matchesReviewed(r:CitizenReport,p:ReportPayload){return r.category===p.category&&r.description===p.description&&r.latitude===p.latitude&&r.longitude===p.longitude&&r.location_text===p.locationText&&r.status==='SUBMITTED';}
async function request(token:string,method:'GET'|'POST',url:string,data?:unknown){
 if(await getCitizenToken()!==token)throw new Error('SESSION_CHANGED');
 const response=await api.request({method,url,data,timeout:20000,headers:{Authorization:'Bearer '+token}});
 const headers=response.config.headers as unknown as {get?:(name:string)=>unknown;Authorization?:unknown;authorization?:unknown};
 const sent=typeof headers?.get==='function'?headers.get('Authorization'):headers?.Authorization??headers?.authorization;
 if(sent!=='Bearer '+token||await getCitizenToken()!==token)throw new Error('SESSION_CHANGED');return response;
}
export async function currentReportSession():Promise<ReportSession>{
 const token=await getCitizenToken();if(!token)throw new Error('LOGIN_REQUIRED');
 const r=await request(token,'GET','/citizen/reports/context');if(r.status!==200||!isUuid(r.data?.citizenId))throw new Error('INVALID_SESSION');return {token,citizenId:r.data.citizenId};
}
export async function postReviewed(s:ReportSession,id:string,p:ReportPayload){
 if(!isUuid(id))throw new Error('INVALID_REFERENCE');const r=await request(s.token,'POST','/citizen/reports',{submissionId:id,payload:payloadValue(p)});
 if(r.status!==201||r.headers['x-report-submission-id']!==id)throw new Error('UNCONFIRMED_RECEIPT');
 const report=reportValue(r.data);if(!matchesReviewed(report,p))throw new Error('UNCONFIRMED_RECEIPT');return report;
}
export async function recoverReviewed(s:ReportSession,id:string,p:ReportPayload){
 const r=await request(s.token,'GET','/citizen/reports/submissions/'+encodeURIComponent(id));
 if(r.status!==200||r.data?.submissionId!==id||r.data?.responseStatus!==201)throw new Error('UNCONFIRMED_RECEIPT');
 const report=reportValue(r.data.report);if(!matchesReviewed(report,p))throw new Error('UNCONFIRMED_RECEIPT');return report;
}
export async function reportPage(s:ReportSession,offset:number):Promise<CitizenReport[]>{
 const r=await request(s.token,'GET','/citizen/reports?limit=20&offset='+offset);if(r.status!==200||!Array.isArray(r.data)||r.data.length>20)throw new Error('INVALID_PAGE');return r.data.map(reportValue);
}
export async function reportDetail(s:ReportSession,id:string){if(!isUuid(id))throw new Error('INVALID_REFERENCE');const r=await request(s.token,'GET','/citizen/reports/'+encodeURIComponent(id));const value=reportValue(r.data);if(r.status!==200||value.id!==id)throw new Error('INVALID_REPORT');return value;}
export async function reportEvents(s:ReportSession,id:string,before:string|null=null):Promise<{events:ReportEvent[];nextBefore:string|null}>{
 const r=await request(s.token,'GET','/citizen/reports/'+encodeURIComponent(id)+'/events'+(before?'?before='+encodeURIComponent(before):''));
 if(r.status!==200||!Array.isArray(r.data?.events)||r.data.events.length>20||!(r.data.nextBefore===null||typeof r.data.nextBefore==='string'))throw new Error('INVALID_EVENTS');
 const events=r.data.events.map((raw:unknown):ReportEvent=>{const v=raw as Record<string,unknown>;if(!v||typeof v.eventId!=='string'||!/^[1-9][0-9]{0,18}$/.test(v.eventId)||(v.kind!=='SUBMISSION_RECORDED'&&v.kind!=='STATUS_CHANGED')||typeof v.status!=='string'||typeof v.recordedAt!=='string'||!(v.previousStatus===null||typeof v.previousStatus==='string'))throw new Error('INVALID_EVENT');return {eventId:v.eventId,kind:v.kind,previousStatus:v.previousStatus as string|null,status:v.status,recordedAt:v.recordedAt};});
 if(r.data.nextBefore!==null&&(!events.length||r.data.nextBefore!==events[events.length-1].eventId))throw new Error('INVALID_EVENT_CURSOR');return {events,nextBefore:r.data.nextBefore};
}
