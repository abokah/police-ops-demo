// CITIZEN_DEMO_RECEIPT_MVP_V1. Isolated GET client; no original payment interceptor.
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { getCitizenToken } from './citizenSessionService';
import { receiptUuid,demoReceiptValue } from './demoReceiptDocument';
export type ReceiptSession={actor:string;token:string;base:string};
const base=()=>appConfig.apiBaseUrl.trim().replace(/\/+$/,'');
export const receiptStillLocal=async(s:ReceiptSession)=>s.base===base()&&await getCitizenToken()===s.token;
async function get(s:ReceiptSession,suffix:string){if(!await receiptStillLocal(s))throw new Error('RECEIPT_SESSION_CHANGED');const api=axios.create({baseURL:s.base,timeout:20000});const r=await api.get('/citizen/payments/records'+suffix,{headers:{Authorization:'Bearer '+s.token,'Cache-Control':'no-store'}});if(!await receiptStillLocal(s)||r.status!==200)throw new Error('RECEIPT_ACCESS_UNCONFIRMED');return r.data;}
export async function currentReceiptSession():Promise<ReceiptSession>{const token=await getCitizenToken();if(!token)throw new Error('CITIZEN_LOGIN_REQUIRED');const s={actor:'',token,base:base()},v=await get(s,'/context');if(v?.schemaVersion!==1||!receiptUuid(v?.citizenId))throw new Error('RECEIPT_SCOPE_UNCONFIRMED');return {...s,actor:v.citizenId};}
export async function receiptSessionRecheck(s:ReceiptSession){const v=await get(s,'/context');if(v?.schemaVersion!==1||v?.citizenId!==s.actor)throw new Error('RECEIPT_SCOPE_CHANGED');}
export async function getDemoReceipt(s:ReceiptSession,id:string){if(!receiptUuid(id))throw new Error('INVALID_PAYMENT_ID');const r=demoReceiptValue(await get(s,'/'+id));if(r.paymentId!==id)throw new Error('RECEIPT_REFERENCE_MISMATCH');return r;}
