// CITIZEN_REPORT_CAMERA_MVP_V1
import { launchCitizenReportCamera } from './citizenReportCameraService';
// CITIZEN_REPORT_PHOTOS_MVP_V1. One retained selection per citizen across reports.
// Raw staged bytes stay in this app's document area, NOT an encrypted evidence vault.
// No original gallery item, picker cache, other feature data or server photo is deleted.
import { AppState } from 'react-native';
import { File,Directory,Paths,FileMode } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { getCitizenToken } from './citizenSessionService';
import { currentReportSession,reportDetail,isUuid } from './citizenReportJourneyClient';
import type { ReportSession } from './citizenReportJourneyClient';
import { PHOTO_MAX,photoEnvelope,photoMetadata,samePhoto,photoMime,photoDigest,photoDataUri } from './citizenReportPhotoClient';
import type { PhotoEnvelope,PhotoMetadata } from './citizenReportPhotoClient';
export type PhotoHead=PhotoEnvelope&{version:1;owner:string;phase:'STAGING'|'PREPARED'|'DISPATCHED'|'RESOLVED';receipt?:PhotoMetadata};
let chain:Promise<unknown>=Promise.resolve(),selecting=false;const listeners=new Set<()=>void>();
const notify=()=>{for(const fn of listeners){try{fn();}catch{}}};
export function subscribePhotoJournal(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};}
export const photoSelectionBusy=()=>selecting;
function serial<T>(fn:()=>Promise<T>):Promise<T>{const n=chain.then(fn,fn);chain=n.then(()=>undefined,()=>undefined);return n;}
function key(owner:string){if(!isUuid(owner))throw new Error('INVALID_OWNER');return 'citizen_photo_v1.'+owner+'.head';}
function directory(owner:string){key(owner);return new Directory(Paths.document,'citizen-report-photo-v1',owner);}
function file(h:PhotoHead){return new File(directory(h.owner),h.submissionId+(h.mimeType==='image/png'?'.png':'.jpg'));}
async function read(owner:string):Promise<PhotoHead|null>{const raw=await SecureStore.getItemAsync(key(owner));if(raw===null)return null;const x=JSON.parse(raw) as PhotoHead,e=photoEnvelope(x);if(x.version!==1||x.owner!==owner||!['STAGING','PREPARED','DISPATCHED','RESOLVED'].includes(x.phase))throw new Error('PHOTO_JOURNAL_REVIEW_REQUIRED');const h:PhotoHead={...e,version:1,owner,phase:x.phase};if(x.phase==='RESOLVED'){const r=photoMetadata(x.receipt);if(!samePhoto(e,r))throw new Error('PHOTO_JOURNAL_REVIEW_REQUIRED');h.receipt=r;}return h;}
export const readPhotoHead=(owner:string)=>serial(()=>read(owner));
async function put(h:PhotoHead){await SecureStore.setItemAsync(key(h.owner),JSON.stringify(h));const saved=await read(h.owner);if(!saved||saved.submissionId!==h.submissionId||saved.phase!==h.phase||!samePhoto(saved,h))throw new Error('PHOTO_JOURNAL_UNCONFIRMED');notify();return saved;}
async function boundedFile(source:File){if(!source.exists||source.size<1||source.size>PHOTO_MAX)throw new Error('PHOTO_FILE_SIZE');const handle=source.open(FileMode.ReadOnly);try{const bytes=await handle.readBytes(PHOTO_MAX+1);if(bytes.length<1||bytes.length>PHOTO_MAX||bytes.length!==source.size)throw new Error('PHOTO_FILE_CHANGED');return new Uint8Array(bytes);}finally{handle.close();}}
async function verified(h:PhotoHead){const bytes=await boundedFile(file(h));try{if(bytes.length!==h.byteLength||photoMime(bytes)!==h.mimeType||await photoDigest(bytes)!==h.sha256Hex)throw new Error('STAGED_PHOTO_CHANGED');return bytes;}catch(e){bytes.fill(0);throw e;}}
export async function selectAndStagePhoto(original:ReportSession,reportId:string,source:'GALLERY'|'CAMERA'='GALLERY'){
 if(source!=='GALLERY'&&source!=='CAMERA')throw new Error('INVALID_PHOTO_SOURCE');
 if(selecting)throw new Error('PHOTO_SELECTION_BUSY');selecting=true;notify();
 try{
  if(await getCitizenToken()!==original.token||await readPhotoHead(original.citizenId))throw new Error('KEEP_EXISTING_PHOTO_REFERENCE');
  const result=source==='CAMERA'?await launchCitizenReportCamera(original,reportId):await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,allowsMultipleSelection:false,quality:1,exif:false,base64:false});
  if(result.canceled)return;
  // A native picker may background/remount the screen. Reauthorize afterwards;
  // do not treat the old React component/focus snapshot as current permission.
  for(let i=0;i<30&&AppState.currentState!=='active';i++)await new Promise<void>(r=>setTimeout(r,100));
  if(AppState.currentState!=='active'||await getCitizenToken()!==original.token)throw new Error('SESSION_CHANGED');
  const current=await currentReportSession();if(current.token!==original.token||current.citizenId!==original.citizenId)throw new Error('SESSION_CHANGED');
  const report=await reportDetail(current,reportId);if(report.status!=='SUBMITTED')throw new Error('PHOTO_FRESH_UPLOAD_STATUS');
  const asset=result.assets?.[0];if(!asset||typeof asset.uri!=='string'||!asset.uri)throw new Error('INVALID_SELECTION');
  const bytes=await boundedFile(new File(asset.uri));
  try{const envelope:PhotoEnvelope={reportId,submissionId:Crypto.randomUUID(),byteLength:bytes.length,sha256Hex:await photoDigest(bytes),mimeType:photoMime(bytes)};
   await serial(async()=>{
    if(await read(current.citizenId))throw new Error('KEEP_EXISTING_PHOTO_REFERENCE');
    if(await getCitizenToken()!==current.token||AppState.currentState!=='active')throw new Error('SESSION_CHANGED');
    const h:PhotoHead={...envelope,version:1,owner:current.citizenId,phase:'STAGING'};
    // Reserve the immutable reference BEFORE a file write; partial staging is
    // retained and blocked, not silently abandoned or re-used for another file.
    await put(h);const dir=directory(h.owner);dir.create({idempotent:true,intermediates:true});const target=file(h);target.create();await target.write(bytes);
    const check=await verified(h);check.fill(0);await put({...h,phase:'PREPARED'});
   });
  }finally{bytes.fill(0);}
 }finally{selecting=false;notify();}
}
export const verifyPhotoSelection=(owner:string,id:string)=>serial(async()=>{const h=await read(owner);if(!h||h.submissionId!==id||h.phase==='RESOLVED')throw new Error('PHOTO_JOURNAL_REVIEW_REQUIRED');const bytes=await verified(h);bytes.fill(0);return h.phase==='STAGING'?put({...h,phase:'PREPARED'}):h;});
export const markPhotoDispatched=(owner:string,id:string)=>serial(async()=>{const h=await read(owner);if(!h||h.submissionId!==id||!['PREPARED','DISPATCHED'].includes(h.phase))throw new Error('PHOTO_JOURNAL_REVIEW_REQUIRED');const bytes=await verified(h);bytes.fill(0);const saved=h.phase==='DISPATCHED'?h:await put({...h,phase:'DISPATCHED'});return {head:saved,file:file(saved)};});
export const resolvePhoto=(owner:string,id:string,receipt:PhotoMetadata)=>serial(async()=>{const h=await read(owner);if(!h||h.submissionId!==id||!samePhoto(h,photoMetadata(receipt)))throw new Error('PHOTO_REFERENCE_CONFLICT');if(h.phase==='RESOLVED'&&h.receipt?.attachmentId!==receipt.attachmentId)throw new Error('PHOTO_REFERENCE_CONFLICT');return put({...h,phase:'RESOLVED',receipt});});
export const previewStagedPhoto=(owner:string,id:string)=>serial(async()=>{const h=await read(owner);if(!h||h.submissionId!==id)throw new Error('PHOTO_JOURNAL_REVIEW_REQUIRED');const bytes=await verified(h);try{return photoDataUri(h.mimeType,bytes);}finally{bytes.fill(0);}});
export const clearLocalPhoto=(owner:string,id:string,mode:'UNSENT'|'CONFIRMED')=>serial(async()=>{
 const h=await read(owner);if(!h||h.submissionId!==id||(mode==='CONFIRMED'?h.phase!=='RESOLVED':!['STAGING','PREPARED'].includes(h.phase)))throw new Error('UNRESOLVED_PHOTO_MUST_REMAIN');
 const target=file(h);if(target.exists)target.delete();await SecureStore.deleteItemAsync(key(owner));if(await read(owner))throw new Error('PHOTO_JOURNAL_UNCONFIRMED');notify();
});
