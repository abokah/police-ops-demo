// CITIZEN_DEMO_RECEIPT_MVP_V1. Android SAF; one retained reference per actor/API.
// Existing receipts/journals never cleared. External copies cannot be revoked.
import * as FS from 'expo-file-system/legacy';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { AppState,Platform } from 'react-native';
import { getDemoReceipt,receiptSessionRecheck } from './demoReceiptClient';
import type { ReceiptSession } from './demoReceiptClient';
import { receiptUuid,receiptCanonical,demoReceiptHtml } from './demoReceiptDocument';
import type { DemoReceipt } from './demoReceiptDocument';
export type ReceiptExport={version:1;scope:string;exportId:string;paymentId:string;filename:string;fingerprint:string;documentSha:string;phase:'PREPARED'|'DIRECTORY_SELECTED'|'CREATE_DISPATCHED'|'URI_RECORDED'|'WRITE_DISPATCHED'|'CONFIRMED';directoryUri:string|null;uri:string|null};
let busy=false;const listeners=new Set<()=>void>();const notify=()=>listeners.forEach(fn=>fn());
export const receiptExportBusy=()=>busy;
export const subscribeReceiptExport=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export async function exclusiveReceiptExport<T>(fn:()=>Promise<T>){if(busy)throw new Error('EXPORT_OPERATION_RUNNING');busy=true;notify();try{return await fn();}finally{busy=false;notify();}}
export const receiptFingerprint=(r:DemoReceipt)=>Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,receiptCanonical(r));
const digest=(v:string)=>Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,v);
const saf=(v:unknown):v is string=>typeof v==='string'&&v.startsWith('content://')&&v.length<=1000&&!/[\r\n\u0000]/.test(v);
async function key(s:ReceiptSession){if(!receiptUuid(s.actor))throw new Error('INVALID_EXPORT_OWNER');return 'demo_receipt_export_v1.'+s.actor+'.'+await digest(s.base);}
export async function readReceiptExport(s:ReceiptSession):Promise<ReceiptExport|null>{const k=await key(s),raw=await SecureStore.getItemAsync(k);if(raw===null)return null;const e=JSON.parse(raw) as ReceiptExport;const phases=['PREPARED','DIRECTORY_SELECTED','CREATE_DISPATCHED','URI_RECORDED','WRITE_DISPATCHED','CONFIRMED'];if(e.version!==1||e.scope!==k||!receiptUuid(e.exportId)||!receiptUuid(e.paymentId)||e.filename!=='DEMO-NOT-OFFICIAL-'+e.exportId||!phases.includes(e.phase)||!/^[0-9a-f]{64}$/.test(e.fingerprint)||!/^[0-9a-f]{64}$/.test(e.documentSha)||(e.directoryUri!==null&&!saf(e.directoryUri))||(e.uri!==null&&!saf(e.uri))||(e.phase==='PREPARED'?(e.directoryUri!==null||e.uri!==null):(e.directoryUri===null))||(['URI_RECORDED','WRITE_DISPATCHED','CONFIRMED'].includes(e.phase)?e.uri===null:e.uri!==null))throw new Error('EXPORT_REFERENCE_REVIEW_REQUIRED');return e;}
async function save(s:ReceiptSession,e:ReceiptExport,old:ReceiptExport|null){const k=await key(s),v=await readReceiptExport(s);if(JSON.stringify(v)!==JSON.stringify(old))throw new Error('EXPORT_REFERENCE_CONFLICT');const raw=JSON.stringify(e);if(raw.length>1850)throw new Error('EXPORT_REFERENCE_TOO_LARGE');await SecureStore.setItemAsync(k,raw);const stored=await readReceiptExport(s);if(JSON.stringify(stored)!==raw)throw new Error('EXPORT_REFERENCE_SAVE_UNCONFIRMED');notify();return stored!;}
async function authorized(s:ReceiptSession,visible:()=>boolean){if(Platform.OS!=='android'||AppState.currentState!=='active'||!visible())throw new Error('FOREGROUND_ANDROID_EXPORT_REQUIRED');await receiptSessionRecheck(s);if(AppState.currentState!=='active'||!visible())throw new Error('EXPORT_VIEW_CHANGED');}
async function sameSource(s:ReceiptSession,e:ReceiptExport,visible:()=>boolean){await authorized(s,visible);const r=await getDemoReceipt(s,e.paymentId);if(await receiptFingerprint(r)!==e.fingerprint||await digest(demoReceiptHtml(r))!==e.documentSha)throw new Error('REVIEWED_RECEIPT_CHANGED');await authorized(s,visible);return r;}
export async function chooseReceiptFolder(s:ReceiptSession,r:DemoReceipt,reviewedFingerprint:string,visible:()=>boolean){await authorized(s,visible);const fresh=await getDemoReceipt(s,r.paymentId),fingerprint=await receiptFingerprint(fresh);if(fingerprint!==reviewedFingerprint)throw new Error('REVIEWED_RECEIPT_CHANGED');let e=await readReceiptExport(s);if(e){if(e.paymentId!==r.paymentId||e.phase!=='PREPARED'||e.fingerprint!==fingerprint)throw new Error('KEEP_RETAINED_EXPORT_REFERENCE');}else{const exportId=Crypto.randomUUID();e=await save(s,{version:1,scope:await key(s),exportId,paymentId:r.paymentId,filename:'DEMO-NOT-OFFICIAL-'+exportId,fingerprint,documentSha:await digest(demoReceiptHtml(fresh)),phase:'PREPARED',directoryUri:null,uri:null},null);}
 await authorized(s,visible);const permissions=await FS.StorageAccessFramework.requestDirectoryPermissionsAsync();if(!permissions.granted)return 'Folder choice cancelled. Original prepared reference retained; no file creation requested.';if(!saf(permissions.directoryUri))throw new Error('UNSUPPORTED_EXPORT_DIRECTORY');await sameSource(s,e,visible);await save(s,{...e,phase:'DIRECTORY_SELECTED',directoryUri:permissions.directoryUri},e);return 'Folder selected. No receipt file created yet. Review and confirm Save to Chosen Folder separately.';}
export async function writeReceiptExport(s:ReceiptSession,reference:string,visible:()=>boolean){let e=await readReceiptExport(s);if(!e||e.exportId!==reference||!['DIRECTORY_SELECTED','URI_RECORDED'].includes(e.phase))throw new Error('KEEP_RETAINED_EXPORT_REFERENCE');let r=await sameSource(s,e,visible);
 if(e.phase==='DIRECTORY_SELECTED'){
  e=await save(s,{...e,phase:'CREATE_DISPATCHED'},e);await authorized(s,visible);
  const uri=await FS.StorageAccessFramework.createFileAsync(e.directoryUri!,e.filename,'text/html');
  if(!saf(uri))throw new Error('FILE_CREATION_OUTCOME_UNCONFIRMED');
  // Preserve returned URI for original owner even if the view/session changed.
  e=await save(s,{...e,phase:'URI_RECORDED',uri},e);
 }
 r=await sameSource(s,e,visible);const existing=await FS.readAsStringAsync(e.uri!,{encoding:FS.EncodingType.UTF8});if(existing!=='')throw new Error('FILE_NOT_EMPTY_CHECK_EXISTING_OUTCOME');
 const html=demoReceiptHtml(r);e=await save(s,{...e,phase:'WRITE_DISPATCHED'},e);await authorized(s,visible);
 await FS.writeAsStringAsync(e.uri!,html,{encoding:FS.EncodingType.UTF8});
 const copy=await FS.readAsStringAsync(e.uri!,{encoding:FS.EncodingType.UTF8});if(copy!==html||await digest(copy)!==e.documentSha)throw new Error('EXPORT_CONTENT_UNCONFIRMED');await save(s,{...e,phase:'CONFIRMED'},e);return 'Demonstration HTML export confirmed by exact content read-back. No payment or receipt record changed.';
}
export async function checkReceiptExport(s:ReceiptSession,reference:string,visible:()=>boolean){const e=await readReceiptExport(s);if(!e||e.exportId!==reference)throw new Error('EXPORT_REFERENCE_CONFLICT');await authorized(s,visible);await getDemoReceipt(s,e.paymentId);
 if(e.uri===null)return e.phase==='CREATE_DISPATCHED'?'Creation outcome uncertain and no returned file URI is saved. Inspect the chosen folder manually; do not create a replacement or reset the reference.':'No file creation was dispatched for this prepared reference.';
 const body=await FS.readAsStringAsync(e.uri,{encoding:FS.EncodingType.UTF8});if(await digest(body)!==e.documentSha)return e.phase==='URI_RECORDED'&&body===''?'The recorded file is empty. No content confirmed. A separately reviewed first write may use this SAME file; do not create a replacement.':'Saved file content is not confirmed. Keep the exact reference; no overwrite or retry was sent.';
 if(e.phase!=='CONFIRMED')await save(s,{...e,phase:'CONFIRMED'},e);return 'Original demonstration export content confirmed. No file was rewritten.';
}
