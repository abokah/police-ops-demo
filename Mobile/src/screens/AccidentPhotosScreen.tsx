// Online synthetic showcase only; no automatic retry or persistent recovery.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,Image,Modal,Pressable,ScrollView,Text,TextInput,View} from 'react-native';
import AppFrame from '../components/AppFrame';
import {useFocusEffect} from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as Crypto from 'expo-crypto';
import axios from 'axios';
import {appConfig} from '../config/appConfig';
import {appStyles as S} from '../config/appTheme';
import {readSecureSession} from '../services/secureSessionStorage';
type Photo={attachmentId:string;caption:string|null;mimeType:string;width:number;height:number;incidentVersion:number};
type Context={token:string;actor:string;base:string;version:number;status:string;title:string;enabled:boolean;editable:boolean};
type Pick={uri:string;mime:string;reference:string;version:number};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{disabled}} onPress={onPress} style={[S.button,disabled&&S.disabledButton]}><Text style={S.buttonText}>{title}</Text></Pressable>;}
// PHOTO_VIEWER_MVP_FIX_V1: bounded conversion; no file save or logs.
function photoDataUri(value:unknown,mime:string):string {
 const bytes=value instanceof ArrayBuffer?new Uint8Array(value):ArrayBuffer.isView(value)?new Uint8Array(value.buffer,value.byteOffset,value.byteLength):null;
 if(!bytes||bytes.length<8||bytes.length>8*1024*1024)throw new Error('INVALID_IMAGE_BODY');
 const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10;
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(!((mime==='image/png'&&png)||(mime==='image/jpeg'&&jpeg)))throw new Error('INVALID_IMAGE_SIGNATURE');
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',parts:string[]=[];
 for(let start=0;start<bytes.length;start+=12288){
  let part='';const end=Math.min(start+12288,bytes.length);
  for(let i=start;i<end;i+=3){const a=bytes[i],b=i+1<bytes.length?bytes[i+1]:0,c=i+2<bytes.length?bytes[i+2]:0;
   part+=alphabet[a>>2]+alphabet[((a&3)<<4)|(b>>4)]+(i+1<bytes.length?alphabet[((b&15)<<2)|(c>>6)]:'=')+(i+2<bytes.length?alphabet[c&63]:'=');
  }parts.push(part);
 }
 return 'data:'+mime+';base64,'+parts.join('');
}
export default function AccidentPhotosScreen({route,navigation}:any){
 const incidentId=typeof route?.params?.incidentId==='string'?route.params.incidentId.toLowerCase():'';
 const [context,setContext]=useState<Context|null>(null),[photos,setPhotos]=useState<Photo[]>([]),[pick,setPick]=useState<Pick|null>(null);
 const [caption,setCaption]=useState(''),[reason,setReason]=useState('Added synthetic showcase accident photo');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[blocked,setBlocked]=useState(false),[preview,setPreview]=useState<string|null>(null),[more,setMore]=useState(false),[lastReference,setLastReference]=useState('');
 const [viewerOpen,setViewerOpen]=useState(false),[viewerLoading,setViewerLoading]=useState(false),[viewerError,setViewerError]=useState('');
 const viewerCancel=useRef<ReturnType<typeof axios.CancelToken.source>|null>(null);
 function closeViewer(){viewerCancel.current?.cancel();viewerCancel.current=null;setViewerOpen(false);setViewerLoading(false);setViewerError('');setPreview(null);}
 const generation=useRef(0),focused=useRef(false),working=useRef(false),picking=useRef(false),sent=useRef(false);
 function clear(){closeViewer();setContext(null);setPhotos([]);setPick(null);setPreview(null);setCaption('');setMore(false);}
 async function same(c:Context){const s=await readSecureSession('officer');const p=s?.profile as {id?:string}|undefined;return s?.token===c.token&&p?.id?.toLowerCase()===c.actor&&appConfig.apiBaseUrl.trim().replace(/\/+$/,'')===c.base;}
 async function load(){
  if(working.current||!focused.current)return;
  const g=++generation.current;working.current=true;setBusy(true);clear();setMessage('');
  try{
   if(!UUID.test(incidentId))throw new Error();
   const s=await readSecureSession('officer'),p=s?.profile as {id?:string}|undefined;
   if(!s?.token||!p?.id)throw new Error();
   const token=s.token,actor=p.id.toLowerCase(),base=appConfig.apiBaseUrl.trim().replace(/\/+$/,'');
   const client=axios.create({baseURL:base,timeout:15000,headers:{Authorization:'Bearer '+token}});
   const a=await client.get('/accident-scenes/'+incidentId),b=await client.get('/accident-photo-uploads/'+incidentId+'?limit=20&offset=0');
   const i=a.data?.incident;
   if(i?.id!==incidentId||i.incident_type!=='ACCIDENT'||!Number.isInteger(i.row_version)||typeof i.title!=='string'||typeof i.status!=='string'||!Array.isArray(b.data?.items))throw new Error();
   const c:Context={token,actor,base,version:i.row_version,status:i.status,title:i.title,enabled:b.data.uploadsEnabled===true,editable:a.data.canEdit===true};
   if(!await same(c)||!focused.current||g!==generation.current)return;
   const list=b.data.items as Photo[];if(list.some(x=>!x||typeof x.attachmentId!=='string'||!UUID.test(x.attachmentId)))throw new Error();
   setContext(c);setPhotos(list);setMore(b.data.hasMore===true);
  }catch{if(focused.current&&g===generation.current){clear();setMessage('Could not load photos. Check the officer session, backend and current incident access.');}}
  finally{working.current=false;if(focused.current&&g===generation.current)setBusy(false);}
 }
 useFocusEffect(useCallback(()=>{focused.current=true;void load();return()=>{focused.current=false;++generation.current;clear();};},[incidentId]));
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='background'&&!picking.current){++generation.current;clear();if(sent.current){setBlocked(true);setMessage('Submission may be recorded. Check photos before any new upload.');}}});return()=>sub.remove();},[]);
 const allowed=!!context&&context.enabled&&context.editable&&context.title==='DEMO - accident photo showcase'&&!['APPROVED','CLOSED'].includes(context.status);
 // ACCIDENT_PHOTO_CAMERA_MVP_V1
 async function choose(source:'LIBRARY'|'CAMERA'='LIBRARY'){const c=context;if(!c||!allowed||working.current||blocked||pick!==null)return;
  working.current=true;picking.current=true;setBusy(true);const g=generation.current;
  try{if(!await same(c))throw new Error();
   let r:ImagePicker.ImagePickerResult;
   if(source==='CAMERA'){
    const permission=await ImagePicker.requestCameraPermissionsAsync();
    if(!focused.current||g!==generation.current)return;
    if(!permission.granted){Alert.alert('Camera permission required',permission.canAskAgain?'Camera access was denied. Nothing was captured or uploaded. You can still select an existing demo image.':'Enable camera permission in device settings if needed. Nothing was uploaded.');return;}
    const matches=await same(c);
    if(!matches||!focused.current||g!==generation.current||AppState.currentState!=='active')return;
    r=await ImagePicker.launchCameraAsync({mediaTypes:['images'],cameraType:ImagePicker.CameraType.back,allowsEditing:false,quality:1,exif:false,base64:false});
   }else{
    r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,allowsMultipleSelection:false,quality:1,exif:false,base64:false});
   }
   const matchesAfter=await same(c);
   if(!matchesAfter||!focused.current||g!==generation.current||AppState.currentState!=='active'||r.canceled)return;
   const a=r.assets[0];
   // Optional camera MIME fallback is only a claim; backend fully validates bytes.
   const inferred=source==='CAMERA'&&typeof a?.uri==='string'?(/\.jpe?g(?:[?#].*)?$/i.test(a.uri)?'image/jpeg':/\.png(?:[?#].*)?$/i.test(a.uri)?'image/png':undefined):undefined;
   const mime=a?.mimeType||inferred;
   if(a&&a.width>0&&a.height>0&&(a.width>10000||a.height>10000||a.width*a.height>20000000)){Alert.alert('Image too large','Use a camera mode under 20 million pixels. Nothing was uploaded.');return;}
   if(!a||!['image/jpeg','image/png'].includes(mime||'')||(typeof a.fileSize==='number'&&a.fileSize>8*1024*1024)){Alert.alert('Choose JPEG or PNG','One JPEG/PNG under 8 MiB is accepted. Synthetic showcase images only.');return;}
   setPick({uri:a.uri,mime:mime as string,reference:Crypto.randomUUID(),version:c.version});setPreview(null);setCaption('');setMessage(source==='CAMERA'?'Photo captured locally, not uploaded. Camera/picker processing and temporary copies are not forensic-original preservation. Review caption and reason.':'Selected image is not uploaded. Review caption and reason.');
  }catch{Alert.alert('Selection unavailable','Nothing was uploaded. Refresh under the intended officer account.');}
  finally{picking.current=false;working.current=false;if(focused.current)setBusy(false);}
 }
 async function upload(c:Context,p:Pick,g:number){
  if(working.current||blocked)return;working.current=true;setBusy(true);let dispatched=false;
  try{if(!focused.current||g!==generation.current||!await same(c)||AppState.currentState!=='active')throw new Error();
   const r=await axios.get(c.base+'/accident-scenes/'+incidentId,{timeout:15000,headers:{Authorization:'Bearer '+c.token}});
   const sessionMatches=await same(c);
   if(!focused.current||g!==generation.current||AppState.currentState!=='active'||r.data?.incident?.row_version!==p.version||r.data?.canEdit!==true||!sessionMatches){setMessage('Incident changed. Discard the unsent selection, refresh and review again. No automatic rebase.');return;}
   const form=new FormData();form.append('submissionId',p.reference);form.append('expectedVersion',String(p.version));form.append('changeReason',reason.trim());form.append('caption',caption.trim());
   // Native React Native FormData accepts a URI file object; no client actor fields.
   form.append('photo',{uri:p.uri,name:p.mime==='image/png'?'showcase.png':'showcase.jpg',type:p.mime} as unknown as Blob);
   dispatched=true;sent.current=true;setLastReference(p.reference);
   const result=await axios.post(c.base+'/accident-photo-uploads/'+incidentId,form,{timeout:120000,headers:{Authorization:'Bearer '+c.token,'Content-Type':'multipart/form-data'}});
   if(result.status!==201||result.data?.incidentId!==incidentId||!UUID.test(result.data?.attachmentId||''))throw new Error();
   if(focused.current&&g===generation.current&&await same(c)){setPick(null);setCaption('');setPreview(null);setMessage('Upload recorded. Refresh Photos to see the saved attachment.');Alert.alert('Photo recorded','Refresh to verify the saved photo. No automatic retry or offline queue was used.');}
  }catch{if(dispatched){setBlocked(true);setMessage('Upload result uncertain or refused. Keep the original reference below. Refresh photos and ask for review; do not retry another upload.');}else setMessage('Upload not sent. Refresh and review current incident access.');}
  finally{sent.current=false;working.current=false;if(focused.current)setBusy(false);}
 }
 function review(){const c=context,p=pick;if(!c||!p||!allowed||busy||blocked)return;
  if(reason.trim().length<5){Alert.alert('Reason required','Enter at least 5 characters.');return;}
  const g=generation.current;Alert.alert('Review photo upload','SYNTHETIC SHOWCASE ONLY\nCaption: '+(caption.trim()||'None')+'\nReviewed version: '+p.version+'\nReference: '+p.reference+'\n\nUpload once? This saves private bytes and advances the incident version.',[{text:'Cancel',style:'cancel'},{text:'Upload Once',onPress:()=>{void upload(c,p,g);}}]);
 }
 async function viewPhoto(p:Photo){
  const c=context;if(!c||busy||working.current)return;
  working.current=true;setBusy(true);setPreview(null);setViewerError('');setViewerOpen(true);setViewerLoading(true);
  const g=generation.current,cancel=axios.CancelToken.source();viewerCancel.current=cancel;
  let body:ArrayBuffer|ArrayBufferView|undefined;
  try{
   const matches=await same(c);
   if(!matches||!focused.current||g!==generation.current||AppState.currentState!=='active')throw new Error('SESSION_CHANGED');
   const r=await axios.get(c.base+'/accident-photos/'+incidentId+'/'+p.attachmentId+'/file',{
    timeout:30000,responseType:'arraybuffer',cancelToken:cancel.token,
    headers:{Authorization:'Bearer '+c.token},transformResponse:[value=>value]
   });
   const value:unknown=r.data;
   if(value instanceof ArrayBuffer||ArrayBuffer.isView(value))body=value;
   const mime=String(r.headers['content-type']||'').split(';')[0].trim().toLowerCase();
   if(r.status!==200||mime!==p.mimeType)throw new Error('INVALID_PHOTO_RESPONSE');
   const uri=photoDataUri(value,mime),stillSame=await same(c);
   if(!stillSame||!focused.current||g!==generation.current||AppState.currentState!=='active'||viewerCancel.current!==cancel)return;
   setPreview(uri);
  }catch(error:unknown){
   if(!axios.isCancel(error)&&focused.current&&g===generation.current&&viewerCancel.current===cancel){
    const status=(error as {response?:{status?:number}})?.response?.status;
    setViewerError(typeof status==='number'?'Protected download refused (HTTP '+status+'). Close and refresh current access.':'Could not receive/display the protected image. Close and refresh. Do not upload a replacement.');
   }
  }finally{
   if(body){new Uint8Array(body instanceof ArrayBuffer?body:body.buffer,body instanceof ArrayBuffer?0:body.byteOffset,body instanceof ArrayBuffer?body.byteLength:body.byteLength).fill(0);}
   if(viewerCancel.current===cancel){viewerCancel.current=null;setViewerLoading(false);}
   working.current=false;if(focused.current)setBusy(false);
  }
 }
 return <View style={S.screen}><ScrollView contentContainerStyle={S.content}>
  <Text style={S.title}>Accident Photos</Text><Text style={S.notice}>Online showcase only. Synthetic JPEG/PNG, max 8 MiB and 20 million pixels. Received bytes may retain private metadata. No forensic authenticity, offline recovery or automatic retries.</Text>
  <Button title={busy?'Please wait...':'Refresh Photos'} disabled={busy} onPress={()=>{void load();}}/>
  {!!message&&<Text style={S.notice}>{message}</Text>}{!!lastReference&&<Text selectable style={S.muted}>Last original submission reference: {lastReference}. Retain it for operator review; this screen is not durable recovery storage.</Text>}
  {context&&<><Text style={S.body}>{context.title}</Text><Text style={S.muted}>Status: {context.status} | Parent version: {context.version}</Text>
   {!allowed&&<Text style={S.notice}>New uploads require showcase mode, the dedicated ACCIDENT fixture and an editable incident. Existing photos remain protected.</Text>}
   <Button title="Take Demo Photo" disabled={!allowed||busy||blocked||pick!==null} onPress={()=>{void choose('CAMERA');}}/>
   <Text style={S.muted}>Harmless demo objects only. Capture does not upload; camera/picker may process bytes or retain temporary images. Activity/process-loss recovery is not implemented.</Text>
   <Button title="Select Demo JPEG / PNG" disabled={!allowed||busy||blocked||pick!==null} onPress={()=>{void choose();}}/>
   {pick&&<View style={S.card}><Image source={{uri:pick.uri}} style={{height:180,width:'100%',resizeMode:'contain'}}/>
    <Text style={S.muted}>Reference: {pick.reference} | Reviewed version: {pick.version}</Text>
    <Text style={S.label}>Caption (optional)</Text><TextInput style={S.input} value={caption} onChangeText={setCaption} maxLength={2000} editable={!busy&&!blocked}/>
    <Text style={S.label}>Change reason</Text><TextInput style={S.input} value={reason} onChangeText={setReason} maxLength={2000} editable={!busy&&!blocked}/>
    <Button title="Review Upload" disabled={busy||blocked} onPress={review}/>
    {!blocked&&<Button title="Discard Unsent Selection" disabled={busy} onPress={()=>{setPick(null);setCaption('');}}/>}
   </View>}
   <Text style={S.sectionTitle}>Saved Photos</Text>{photos.length===0&&<Text style={S.body}>No completed photos on this page.</Text>}
   {photos.map(p=><View key={p.attachmentId} style={S.card}><Text style={S.body}>{p.caption||'No caption'}</Text><Text style={S.muted}>{p.mimeType} | {p.width} x {p.height} | Added at version {p.incidentVersion}</Text>
    <Button title="View Protected Photo" disabled={busy} onPress={()=>{void viewPhoto(p);}}/>
    <Text style={S.muted}>Opens an authenticated in-memory viewer with a visible download state.</Text>
   </View>)}<Text style={S.muted}>{photos.length} photos loaded on this page{more?'; additional photos exist.':''}. Native image caching is not a hardened private evidence cache.</Text></>}
  <Button title="Back to Scene" disabled={busy} onPress={()=>navigation.goBack()}/>
 </ScrollView>
 <Modal visible={viewerOpen} animationType="fade" onRequestClose={closeViewer}>
  <AppFrame><View style={[S.screen,{padding:16}]}>
   <Text style={S.title}>Protected Photo</Text>
   <Text style={S.notice}>Synthetic showcase image. Authenticated download; this screen does not save a file. OS image handling and screenshots are not hardened evidence storage.</Text>
   {viewerLoading&&<><ActivityIndicator size="large"/><Text style={S.body}>Downloading protected image...</Text></>}
   {!!viewerError&&<Text accessibilityLiveRegion="polite" style={S.error}>{viewerError}</Text>}
   {preview&&<Image source={{uri:preview}} style={{flex:1,width:'100%',minHeight:180}} resizeMode="contain" onError={()=>{setPreview(null);setViewerError('Image received, but the device could not display it. Do not upload again.');}}/>}
   <View style={{marginTop:16}}><Button title="Close Photo" onPress={closeViewer}/></View>
  </View></AppFrame>
 </Modal>
 </View>;
}
