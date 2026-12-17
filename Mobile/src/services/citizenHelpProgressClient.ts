// CITIZEN_HELP_PROGRESS_MVP_V1. Pinned current session, no interceptors/cleanup.
import axios from 'axios';
import { captureCitizenSessionBinding } from './citizenSessionService';
import type { CitizenSessionBinding } from './citizenSessionService';
import { currentCredentialSession } from './citizenPasswordClient';
import type { CredentialSession } from './citizenPasswordClient';
import { progressUuid,progressId,helpProgressPageValue } from './citizenHelpProgressContract';
export type HelpProgressSession=CredentialSession&{binding:CitizenSessionBinding};
function same(a:CitizenSessionBinding,b:CitizenSessionBinding){return a.backend===b.backend&&a.token===b.token&&a.fingerprint===b.fingerprint&&a.epoch===b.epoch;}
export async function helpProgressStillLocal(s:HelpProgressSession){return same(s.binding,await captureCitizenSessionBinding());}
export async function currentHelpProgressSession():Promise<HelpProgressSession>{const b=await captureCitizenSessionBinding();if(!b.token||!/^https:\/\//i.test(b.backend))throw new Error('CURRENT_HTTPS_CITIZEN_LOGIN_REQUIRED');const s=await currentCredentialSession();if(s.token!==b.token||s.base!==b.backend.trim().replace(/\/+$/,'')||!same(b,await captureCitizenSessionBinding()))throw new Error('HELP_PROGRESS_SESSION_CHANGED');return {...s,binding:b};}
export async function readHelpProgressPage(s:HelpProgressSession,requestId:string,before:string|null,signal?:AbortSignal){if(!progressUuid(requestId)||!(before===null||progressId(before))||!await helpProgressStillLocal(s))throw new Error('HELP_PROGRESS_SESSION_OR_REFERENCE_CHANGED');const api=axios.create({baseURL:s.base,timeout:20000}),r=await api.get('/citizen/help-progress/'+requestId,{params:before===null?{}:{before},headers:{Authorization:'Bearer '+s.token,'Cache-Control':'no-store'},signal});if(!await helpProgressStillLocal(s)||r.status!==200)throw new Error('HELP_PROGRESS_SESSION_CHANGED');return helpProgressPageValue(r.data,s.actor,s.version,requestId,before);}
