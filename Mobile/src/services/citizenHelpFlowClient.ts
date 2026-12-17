// CITIZEN_HELP_FLOW_MVP_V1. Read-only; never log Axios/config/private bodies.
import api from './citizenApi';
import { getCitizenToken } from './citizenSessionService';
import { currentReportSession,isUuid } from './citizenReportJourneyClient';
import type { ReportSession } from './citizenReportJourneyClient';
export type HelpFlowRow={id:string;reference:string;type:string;status:string;urgency:string};
export function helpRequestTarget(value:unknown):{requestId:string}{
 if(!isUuid(value))throw new Error('SERVER_REQUEST_ID_REQUIRED');return {requestId:value};
}
function text(v:unknown,max:number):v is string{return typeof v==='string'&&v.length>0&&v.length<=max;}
export function helpFlowRows(raw:unknown,owner:string):HelpFlowRow[]{
 if(!isUuid(owner)||!Array.isArray(raw)||raw.length>5000)throw new Error('HELP_HISTORY_RESPONSE_UNCONFIRMED');
 const ids=new Set<string>();return raw.map((row:unknown)=>{
  if(!row||typeof row!=='object'||Array.isArray(row))throw new Error('HELP_HISTORY_ROW_UNCONFIRMED');
  const r=row as Record<string,unknown>;
  if(!isUuid(r.id)||ids.has(r.id)||!text(r.request_number,200)||!text(r.request_type,500)||!text(r.status,100)||!text(r.urgency_level,100)||(r.citizen_user_id!==undefined&&r.citizen_user_id!==owner))throw new Error('HELP_HISTORY_ROW_UNCONFIRMED');
  ids.add(r.id);return {id:r.id,reference:r.request_number,type:r.request_type,status:r.status,urgency:r.urgency_level};
 });
}
export async function readHelpFlowRequests(s:ReportSession,signal:AbortSignal):Promise<HelpFlowRow[]>{
 const base=api.defaults.baseURL;
 if(typeof base!=='string'||!base.startsWith('https://')||signal.aborted)throw new Error('HELP_HISTORY_SCOPE_UNCONFIRMED');
 async function same(){
  if(signal.aborted||api.defaults.baseURL!==base||await getCitizenToken()!==s.token)throw new Error('HELP_HISTORY_SESSION_CHANGED');
  const live=await currentReportSession();
  if(signal.aborted||api.defaults.baseURL!==base||live.token!==s.token||live.citizenId!==s.citizenId||await getCitizenToken()!==s.token)throw new Error('HELP_HISTORY_SESSION_CHANGED');
 }
 await same();
 const r=await api.get<unknown>('/citizen/help-requests',{timeout:15000,signal,headers:{Authorization:'Bearer '+s.token}});
 const h=r.config.headers as unknown as {get?:(name:string)=>unknown;Authorization?:unknown;authorization?:unknown};
 const sent=typeof h?.get==='function'?h.get('Authorization'):h?.Authorization??h?.authorization;
 if(r.status!==200||r.config.baseURL!==base||sent!=='Bearer '+s.token)throw new Error('HELP_HISTORY_RESPONSE_SCOPE_CHANGED');
 await same();return helpFlowRows(r.data,s.citizenId);
}
