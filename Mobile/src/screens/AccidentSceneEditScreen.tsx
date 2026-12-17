// Complete replacement: Mobile/src/screens/AccidentSceneEditScreen.tsx
// Baseline: the current editor source supplied by the user, not the older artifact.
// Requires accidentSceneSaveService and accidentSceneLocationService, already compiled.
// Explicit online review/confirmation; no queue sync, automatic save/retry or tracking.
// Unsaved form/review/capture is memory-only and cleared on blur/background.
// Protected pending original bodies are not changed by capture or source selection.
// Capture rechecks session/access/parent version before starting and applying a fix.
// Device coordinates/accuracy/time are unverified claims, not proof of presence.
// Precision/mock-status warnings are ephemeral; not added to the strict API body.
// Original report GPS/occurrence/status, viewer/history, photos and AI are untouched.
// Synthetic testing only. Current LAN HTTP is unsuitable for real police records.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,Pressable,ScrollView,Text,TextInput,View} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {useFocusEffect} from '@react-navigation/native';
import axios from 'axios';
import {appConfig} from '../config/appConfig';
import {appStyles as S,appTheme,darkInputProps} from '../config/appTheme';
import {readSecureSession} from '../services/secureSessionStorage';
import {AccidentSaveFailure,readPendingAccidentSave,prepareAccidentSave,submitPendingAccidentSave,discardUnsentAccidentSave,discardStaleRejectedAccidentSave,acknowledgeAccidentReceipt} from '../services/accidentSceneSaveService';
import type {AccidentLocation,AccidentSceneFields,AccidentSaveFields,AccidentSaveContext,PendingAccidentSave} from '../services/accidentSceneSaveService';
import {startSceneLocationCapture,SceneLocationCaptureFailure} from '../services/accidentSceneLocationService';
import type {CapturedSceneLocation,SceneLocationCapture} from '../services/accidentSceneLocationService';
type Row=Record<string,any>;
type Mode='KEEP'|'MANUAL'|'NOT_RECORDED'|'DEVICE_GPS';
type Action='NEW'|'SUBMIT'|'DISCARD'|'STALE_DISCARD'|'ACK';
interface Lookup{code:string;label:string;active:boolean;sort_order:number;}
interface Conditions{weather:Lookup[];roadConditions:Lookup[];lighting:Lookup[];}
interface Snapshot{incident:Row;scene:Row|null;canEdit:boolean;conditions:Conditions;}
interface Form{
  roadName:string;weatherCode:string;roadConditionCode:string;lightingCode:string;
  vehicleCount:string;injuredCount:string;fatalityCount:string;circumstances:string;sceneNotes:string;
  locationMode:Mode;locationText:string;latitude:string;longitude:string;reason:string;gps:CapturedSceneLocation|null;
}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const record=(v:unknown):v is Row=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const version=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>0&&v<=2147483647;
const shown=(v:unknown)=>v===null||v===undefined||v===''?'Not recorded':String(v);
const textOf=(v:unknown)=>v===null||v===undefined?'':String(v);
const apiBase=()=>appConfig.apiBaseUrl.trim().replace(/\/+$/,'');
function fail(message:string):never{throw new Error(message);}
function count(v:string,label:string):number|null{
  const s=v.trim();if(!s)return null;
  if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>10000)fail(`${label}: whole number 0-10000, or blank for not recorded.`);
  return Number(s);
}
function coord(v:string,max:number,label:string):number|null{
  const s=v.trim();if(!s)return null;
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!Number.isFinite(Number(s))||Math.abs(Number(s))>max)fail(`${label}: decimal within -${max} to ${max}, or leave BOTH coordinates blank.`);
  return Number(s);
}
function choices(v:unknown):Lookup[]{
  if(!Array.isArray(v)||v.some(r=>!record(r)||typeof r.code!=='string'||typeof r.label!=='string'||typeof r.active!=='boolean'||!Number.isInteger(r.sort_order))||new Set(v.map(r=>r.code)).size!==v.length)fail('Invalid condition lookup response. Refresh after checking the backend.');
  return v as Lookup[];
}
function parent(v:unknown,id:string):Row{
  if(!record(v)||v.id!==id||!version(v.row_version)||v.incident_type!=='ACCIDENT'||typeof v.title!=='string'||typeof v.status!=='string')fail('A currently accessible ACCIDENT incident is required. Return to Incident Detail.');
  return v as Row;
}
function scene(v:unknown,id:string,pv:number):Row|null{
  if(v===null)return null;
  if(!record(v)||v.incident_id!==id||!version(v.incident_version)||!version(v.previous_incident_version)||v.incident_version!==v.previous_incident_version+1||v.incident_version>pv||!['NOT_RECORDED','MANUAL','DEVICE_GPS'].includes(v.location_source))fail('Invalid scene response. Editing is unavailable.');
  const s=v as Row;
  for(const k of ['vehicle_count','injured_count','fatality_count'])if(s[k]!==null&&(!Number.isInteger(s[k])||s[k]<0||s[k]>10000))fail('Invalid scene count response.');
  for(const k of ['weather_code','road_condition_code','lighting_code'])if(typeof s[k]!=='string')fail('Invalid scene condition response.');
  for(const k of ['road_name','circumstances','scene_notes'])if(s[k]!==null&&typeof s[k]!=='string')fail('Invalid scene text response.');
  if(s.location_source==='NOT_RECORDED'){
    if(['scene_location_text','scene_latitude','scene_longitude','scene_accuracy_meters','device_reported_at','location_recorded_at'].some(k=>s[k]!==null))fail('Unrecorded location has unexpected metadata.');
  }else{
    if((s.scene_latitude===null)!==(s.scene_longitude===null))fail('Invalid scene coordinate pair.');
    if(s.scene_latitude!==null&&(!Number.isFinite(s.scene_latitude)||Math.abs(s.scene_latitude)>90||!Number.isFinite(s.scene_longitude)||Math.abs(s.scene_longitude)>180))fail('Invalid scene coordinates.');
    if(s.location_source==='MANUAL'&&(typeof s.scene_location_text!=='string'||s.scene_accuracy_meters!==null||s.device_reported_at!==null))fail('Invalid manual metadata.');
    if(s.location_source==='DEVICE_GPS'&&(s.scene_latitude===null||(s.scene_location_text!==null&&typeof s.scene_location_text!=='string')||(s.scene_accuracy_meters!==null&&(!Number.isFinite(s.scene_accuracy_meters)||s.scene_accuracy_meters<0||s.scene_accuracy_meters>100000))||(s.device_reported_at!==null&&(typeof s.device_reported_at!=='string'||!Number.isFinite(Date.parse(s.device_reported_at))))))fail('Invalid GPS claim metadata.');
  }
  return s;
}
function oldLocation(s:Row|null):AccidentLocation{
  if(!s||s.location_source==='NOT_RECORDED')return {source:'NOT_RECORDED'};
  if(s.location_source==='MANUAL')return {source:'MANUAL',text:s.scene_location_text,latitude:s.scene_latitude,longitude:s.scene_longitude};
  return {source:'DEVICE_GPS',text:s.scene_location_text,latitude:s.scene_latitude,longitude:s.scene_longitude,accuracyMeters:s.scene_accuracy_meters,deviceReportedAt:s.device_reported_at};
}
function observed(s:Row):AccidentSceneFields{
  return {roadName:s.road_name,weatherCode:s.weather_code,roadConditionCode:s.road_condition_code,lightingCode:s.lighting_code,vehicleCount:s.vehicle_count,injuredCount:s.injured_count,fatalityCount:s.fatality_count,circumstances:s.circumstances,sceneNotes:s.scene_notes,location:oldLocation(s)};
}
function initial(s:Row|null,c:Conditions):Form{
  const def=(rows:Lookup[])=>rows.some(r=>r.code==='UNKNOWN'&&r.active)?'UNKNOWN':'';
  return {roadName:textOf(s?.road_name),weatherCode:s?.weather_code??def(c.weather),roadConditionCode:s?.road_condition_code??def(c.roadConditions),lightingCode:s?.lighting_code??def(c.lighting),vehicleCount:textOf(s?.vehicle_count),injuredCount:textOf(s?.injured_count),fatalityCount:textOf(s?.fatality_count),circumstances:textOf(s?.circumstances),sceneNotes:textOf(s?.scene_notes),locationMode:'KEEP',locationText:textOf(s?.scene_location_text),latitude:textOf(s?.scene_latitude),longitude:textOf(s?.scene_longitude),reason:'',gps:null};
}
function freezeFields(f:Form,s:Snapshot):AccidentSaveFields{
  const reason=f.reason.trim();if(reason.length<5||reason.length>2000)fail('Actual change reason: 5-2000 characters required.');
  for(const [code,rows,original,name] of [[f.weatherCode,s.conditions.weather,s.scene?.weather_code,'weather'],[f.roadConditionCode,s.conditions.roadConditions,s.scene?.road_condition_code,'road'],[f.lightingCode,s.conditions.lighting,s.scene?.lighting_code,'lighting']] as Array<[string,Lookup[],unknown,string]>)if(!code||!rows.some(r=>r.code===code&&(r.active||code===original)))fail(`Select active ${name}, or retain its original inactive selection.`);
  let location=oldLocation(s.scene);
  if(f.locationMode==='NOT_RECORDED')location={source:'NOT_RECORDED'};
  if(f.locationMode==='MANUAL'){
    const latitude=coord(f.latitude,90,'Latitude'),longitude=coord(f.longitude,180,'Longitude'),text=f.locationText.trim();
    if((latitude===null)!==(longitude===null))fail('Manual coordinates must be a pair or both blank.');
    if(text.length<3||text.length>500)fail('Manual location text: 3-500 characters required.');
    location={source:'MANUAL',text,latitude,longitude};
  }
  if(f.locationMode==='DEVICE_GPS'){
    if(!f.gps)fail('Capture Device Location explicitly before reviewing this choice, or choose manual/not-recorded location.');
    const gps=f.gps!,text=f.locationText.trim();if(text.length>500)fail('Scene location text must be at most 500 characters.');
    location={source:'DEVICE_GPS',text:text||null,latitude:gps.latitude,longitude:gps.longitude,accuracyMeters:gps.accuracyMeters,deviceReportedAt:gps.deviceReportedAt};
  }
  const txt=(v:string,max:number,name:string)=>{const t=v.trim();if(t.length>max)fail(`${name} is too long.`);return t||null;};
  return {expectedVersion:s.incident.row_version,changeReason:reason,scene:{roadName:txt(f.roadName,200,'Road name'),weatherCode:f.weatherCode,roadConditionCode:f.roadConditionCode,lightingCode:f.lightingCode,vehicleCount:count(f.vehicleCount,'Vehicles'),injuredCount:count(f.injuredCount,'Injuries'),fatalityCount:count(f.fatalityCount,'Fatalities'),circumstances:txt(f.circumstances,10000,'Circumstances'),sceneNotes:txt(f.sceneNotes,10000,'Notes'),location}};
}
function Control({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[S.button,pressed&&S.buttonPressed,disabled&&S.disabledButton]}><Text style={[S.buttonText,disabled&&S.disabledButtonText]}>{title}</Text></Pressable>;
}
function Value({label,value}:{label:string;value:unknown}){return <View><Text style={S.label}>{label}</Text><Text style={S.value}>{shown(value)}</Text></View>;}
function conditionLabel(code:string,rows:Lookup[]):string{const r=rows.find(v=>v.code===code);return r?r.label+(r.active?'':' (inactive historical selection)'):`Unavailable selection: ${code}`;}
function Preview({value,conditions}:{value:AccidentSceneFields;conditions:Conditions}){
  const l=value.location;
  return <><Value label="Road name" value={value.roadName}/><Value label="Weather" value={conditionLabel(value.weatherCode,conditions.weather)}/><Value label="Road condition" value={conditionLabel(value.roadConditionCode,conditions.roadConditions)}/><Value label="Lighting" value={conditionLabel(value.lightingCode,conditions.lighting)}/>
    <Value label="Vehicles" value={value.vehicleCount}/><Value label="Injured people (officer observation)" value={value.injuredCount}/><Value label="Fatalities (officer observation)" value={value.fatalityCount}/><Value label="Circumstances" value={value.circumstances}/><Value label="Scene notes" value={value.sceneNotes}/>
    <Value label="Location source" value={l.source==='DEVICE_GPS'?'Device location/GPS claim (unverified)':l.source==='MANUAL'?'Manual (not device GPS)':'Not recorded'}/>
    {l.source!=='NOT_RECORDED'&&<><Value label="Scene location text" value={l.text}/><Value label="Latitude" value={l.latitude}/><Value label="Longitude" value={l.longitude}/></>}
    {l.source==='DEVICE_GPS'&&<><Value label="Reported accuracy (metres)" value={l.accuracyMeters}/><Value label="Device time claim (UTC, unverified)" value={l.deviceReportedAt}/></>}</>;
}
function Check({checked,onPress,title,disabled}:{checked:boolean;onPress:()=>void;title:string;disabled:boolean}){
  return <Pressable accessibilityRole="checkbox" accessibilityState={{checked,disabled}} disabled={disabled} onPress={onPress} style={S.readOnly}><Text style={S.body}>{checked?'[Confirmed] ':'[Not confirmed] '}{title}</Text></Pressable>;
}
export default function AccidentSceneEditScreen({route,navigation}:any){
  const raw=route?.params?.incidentId,incidentId=typeof raw==='string'&&UUID.test(raw)?raw.toLowerCase():'';
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[form,setForm]=useState<Form|null>(null);
  const [review,setReview]=useState<AccidentSaveFields|null>(null),[pending,setPending]=useState<PendingAccidentSave|null>(null);
  const [loading,setLoading]=useState(false),[working,setWorking]=useState(false),[errorText,setErrorText]=useState(''),[notice,setNotice]=useState('');
  const [capturing,setCapturing]=useState(false),[reviewAcknowledged,setReviewAcknowledged]=useState(false);
  const captureTask=useRef<SceneLocationCapture|null>(null),captureMarker=useRef<symbol|null>(null),formRef=useRef<Form|null>(form);formRef.current=form;
  const generation=useRef(0),focused=useRef(false),foreground=useRef(AppState.currentState==='active');
  const operation=useRef(false),confirming=useRef(false),loadMarker=useRef<number|null>(null),context=useRef<AccidentSaveContext|null>(null);
  const current=useCallback((g:number)=>focused.current&&foreground.current&&generation.current===g,[]);
  const clear=useCallback(()=>{
    captureMarker.current=null;captureTask.current?.cancel();captureTask.current=null;setCapturing(false);formRef.current=null;
    context.current=null;confirming.current=false;setSnapshot(null);setForm(null);setReview(null);setPending(null);setReviewAcknowledged(false);setErrorText('');setNotice('');setLoading(false);
  },[]);
  const load=useCallback(async(g:number,feedback=''):Promise<void>=>{
    if(!current(g)||operation.current||loadMarker.current===g)return;loadMarker.current=g;clear();setLoading(true);
    try{
      if(!incidentId)fail('Missing incident reference. Return to the viewing screen.');
      const session=await readSecureSession('officer'),profile=session?.profile as {id?:string}|undefined;
      if(!session?.token||!profile?.id||!UUID.test(profile.id))fail('Fresh officer login required. No queues were cleared.');if(!current(g))return;
      const ctx:AccidentSaveContext={apiBaseUrl:apiBase(),officerId:profile.id.toLowerCase(),incidentId,token:session.token};
      const client=axios.create({baseURL:ctx.apiBaseUrl,timeout:15000,headers:{Authorization:`Bearer ${ctx.token}`}});
      let result:Snapshot|null=null,stored:PendingAccidentSave|null=null;
      for(let attempt=0;attempt<2;attempt+=1){
        if(!current(g))return;
        const first=await client.get(`/accident-scenes/${incidentId}`),a=parent(first.data?.incident,incidentId);
        const c=await client.get('/accident-scenes/lookups');if(!current(g))return;
        stored=await readPendingAccidentSave(ctx,()=>current(g)); // authorize; NEVER submit on load
        const last=await client.get(`/accident-scenes/${incidentId}`),b=parent(last.data?.incident,incidentId);if(a.row_version!==b.row_version)continue;
        if(typeof last.data?.canEdit!=='boolean')fail('Current edit permission unavailable.');
        result={incident:b,scene:scene(last.data.scene,incidentId,b.row_version),canEdit:last.data.canEdit,conditions:{weather:choices(c.data?.weather),roadConditions:choices(c.data?.roadConditions),lighting:choices(c.data?.lighting)}};break;
      }
      if(!result)fail('Incident changed while loading. Refresh and review again.');
      const latest=await readSecureSession('officer'),lp=latest?.profile as {id?:string}|undefined;
      if(latest?.token!==ctx.token||lp?.id?.toLowerCase()!==ctx.officerId||apiBase()!==ctx.apiBaseUrl)fail('Officer session or API configuration changed. Return and refresh under the correct officer.');if(!current(g))return;
      context.current=ctx;setSnapshot(result);setPending(stored);setNotice(feedback);
      if(!stored&&result.canEdit&&!['APPROVED','CLOSED'].includes(result.incident.status))setForm(initial(result.scene,result.conditions));
    }catch(e:any){
      if(!current(g))return;clear();const status=e?.response?.status??(e instanceof AccidentSaveFailure?e.httpStatus:undefined);
      setErrorText([401,403,404].includes(status)?'Officer login or current access unavailable. No pending request was discarded.':e instanceof AccidentSaveFailure?e.message:e?.response?'Editor could not be verified online. Check the intended database/API; do not apply migrations blindly.':e?.message||'Editor unavailable. Online access and protected storage must be verified.');setNotice(feedback);
    }finally{if(loadMarker.current===g)loadMarker.current=null;if(current(g))setLoading(false);}
  },[clear,current,incidentId]);
  useFocusEffect(useCallback(()=>{
    focused.current=true;const g=++generation.current;clear();setWorking(operation.current);if(foreground.current)void load(g);
    return()=>{focused.current=false;++generation.current;clear();};
  },[clear,load]));
  useEffect(()=>{const sub=AppState.addEventListener('change',state=>{
    const active=state==='active';if(foreground.current===active)return;foreground.current=active;const g=++generation.current;clear();setWorking(operation.current);if(active&&focused.current)void load(g);
  });return()=>sub.remove();},[clear,load]);
  const busy=loading||working||capturing,locked=snapshot?.incident.status==='APPROVED'||snapshot?.incident.status==='CLOSED';
  const editable=!!snapshot&&snapshot.canEdit&&!locked&&!pending&&!review&&!busy;
  function update<K extends keyof Form>(key:K,value:Form[K]){
    if(!editable||operation.current||confirming.current||captureMarker.current!==null)return;
    setForm(f=>{if(!f)return null;if(key==='locationMode'){const mode=value as Mode;return mode===f.locationMode?f:{...f,locationMode:mode,gps:null};}return {...f,[key]:value};});
  }
  function cancelCapture(){captureMarker.current=null;captureTask.current?.cancel();captureTask.current=null;setCapturing(false);setNotice('Capture cancelled. Existing draft/location remains unchanged. No save was prepared or sent.');}
  async function captureLocation(){
    const g=generation.current,ctx=context.current,baseSnapshot=snapshot,baseForm=formRef.current;
    if(!ctx||!baseSnapshot||!baseForm||!editable||!current(g)||operation.current||confirming.current||captureMarker.current!==null)return;
    const marker=Symbol('scene capture');captureMarker.current=marker;setCapturing(true);setErrorText('');setNotice('');
    const valid=()=>current(g)&&captureMarker.current===marker&&context.current===ctx&&formRef.current===baseForm&&!operation.current&&apiBase()===ctx.apiBaseUrl;
    const checkSession=async()=>{
      const session=await readSecureSession('officer'),p=session?.profile as {id?:string}|undefined;if(!valid())return false;
      if(session?.token!==ctx.token||p?.id?.toLowerCase()!==ctx.officerId){clear();setErrorText('Officer session changed. Capture was not applied. Return and refresh under the correct officer.');return false;}return true;
    };
    const checkAccess=async()=>{
      const r=await axios.get(`${ctx.apiBaseUrl}/accident-scenes/${incidentId}`,{timeout:15000,headers:{Authorization:`Bearer ${ctx.token}`}});if(!valid())return false;
      const p=parent(r.data?.incident,incidentId);
      if(r.data?.canEdit!==true||['APPROVED','CLOSED'].includes(p.status)||p.row_version!==baseSnapshot.incident.row_version){clear();setErrorText('Incident access, lock or parent version changed. Capture was not applied. Refresh and review from scratch; no version was rebased.');return false;}return true;
    };
    try{
      if(!await checkSession()||!await checkAccess()||!await checkSession()||!valid())return;
      const task=startSceneLocationCapture(valid);captureTask.current=task;const gps=await task.result;
      if(!valid()||!await checkSession()||!await checkAccess()||!await checkSession()||!valid())return;
      const next:Form={...baseForm,locationMode:'DEVICE_GPS',gps};formRef.current=next;setForm(next);
      setNotice('Device location captured into the UNSAVED form only. Review accuracy, permission precision and device-time claims. Nothing has been prepared or sent.');
    }catch(e:any){
      if(!current(g)||captureMarker.current!==marker)return;
      if([401,403,404].includes(e?.response?.status)){clear();setErrorText('Officer login or current access unavailable. Capture was not applied. Protected pending saves were not discarded.');}
      else if(e instanceof SceneLocationCaptureFailure)setNotice(e.message);
      else setNotice('Capture or current access could not be checked safely. Existing draft/location is unchanged. Refresh under the correct officer, or use manual/not-recorded location.');
    }finally{if(captureMarker.current===marker){captureTask.current?.cancel();captureTask.current=null;captureMarker.current=null;if(current(g))setCapturing(false);}}
  }
  function refresh(){
    if(busy||operation.current||confirming.current||captureMarker.current!==null)return;const g=generation.current;confirming.current=true;
    Alert.alert('Refresh editor','Unsaved form/review is cleared. Protected pending saves stay intact. No request is sent.',[{text:'Cancel',style:'cancel',onPress:()=>{if(current(g))confirming.current=false;}},{text:'Refresh',onPress:()=>{if(!current(g))return;confirming.current=false;void load(++generation.current);}}],{cancelable:false});
  }
  function reviewForm(){if(!form||!snapshot||!editable||operation.current||confirming.current||captureMarker.current!==null)return;try{setReview(freezeFields(form,snapshot));setErrorText('');}catch(e:any){Alert.alert('Check scene fields',e?.message||'Check entered values.');}}
  async function run(action:Action,frozen:AccidentSaveFields|null,id:string|null,g:number,ctx:AccidentSaveContext){
    if(!current(g)||operation.current||captureMarker.current!==null||context.current?.token!==ctx.token)return;
    operation.current=true;setWorking(true);setErrorText('');setReviewAcknowledged(false);let feedback='',reload=true;
    try{
      if(action==='NEW'){
        if(!frozen)fail('Reviewed fields unavailable.');const p=await prepareAccidentSave(ctx,frozen!,()=>current(g));if(!current(g))return;setPending(p);setForm(null);setReview(null);
        const r=await submitPendingAccidentSave(ctx,p.submissionId,()=>current(g));feedback=`Verified server receipt at saved version ${r.receipt.savedIncidentVersion}${r.replayed?' (original receipt replayed)':''}. Current state is refreshed below; review it before acknowledging.`;
      }else if(action==='SUBMIT'){
        if(!id)fail('Original pending reference unavailable.');const r=await submitPendingAccidentSave(ctx,id!,()=>current(g));feedback=`Original receipt verified at saved version ${r.receipt.savedIncidentVersion}${r.replayed?' (replayed)':''}. Receipt is not necessarily current state. Review refreshed records.`;
      }else if(action==='DISCARD'){
        if(!id)fail('Unsent reference unavailable.');await discardUnsentAccidentSave(ctx,id!,()=>current(g));feedback='Unattempted LOCAL preparation discarded. No server scene/history was deleted.';
      }else if(action==='STALE_DISCARD'){
        if(!id)fail('Rejected reference unavailable.');await discardStaleRejectedAccidentSave(ctx,id!,()=>current(g));feedback='Explicitly stale-rejected LOCAL request discarded after review. No retry was sent. Review a new draft from scratch.';
      }else{if(!id)fail('Confirmed reference unavailable.');await acknowledgeAccidentReceipt(ctx,id!,()=>current(g));feedback='Verified receipt acknowledged locally. No server data deleted. Review the freshly loaded scene before another edit.';}
    }catch(e:any){
      if(!current(g))return;if(action==='NEW'&&e instanceof AccidentSaveFailure&&e.kind==='VALIDATION'){reload=false;setReview(null);setErrorText(e.message);}else feedback=e instanceof AccidentSaveFailure?e.message:'Operation not confirmed. Retain the protected original; do not clear app storage or recreate its reference.';
    }finally{operation.current=false;if(current(generation.current))setWorking(false);}if(current(g)&&reload)await load(++generation.current,feedback);
  }
  function confirm(action:Action){
    const ctx=context.current,g=generation.current;if(!ctx||!current(g)||busy||operation.current||confirming.current||captureMarker.current!==null)return;
    if(action==='NEW'&&(!review||pending||!snapshot?.canEdit||locked))return;
    if(action==='SUBMIT'&&(!pending||!['UNSENT','ATTEMPTED'].includes(pending.phase)))return;
    if(action==='DISCARD'&&(!pending||!['PREPARING','UNSENT'].includes(pending.phase)))return;
    if(action==='STALE_DISCARD'&&(pending?.phase!=='STALE_REJECTED'||!reviewAcknowledged))return;
    if(action==='ACK'&&(pending?.phase!=='CONFIRMED'||!reviewAcknowledged))return;
    const frozen=review?JSON.parse(JSON.stringify(review)) as AccidentSaveFields:null,id=pending?.submissionId??null;
    const messages:Record<Action,string>={NEW:'Submit the complete reviewed observations and reason at the displayed parent version? The protected immutable body is stored before sending.',SUBMIT:'Send ONLY the protected original reference/version/body? An attempted request may replay an OLD receipt. No version refresh or replacement reference.',DISCARD:'Discard this unattempted LOCAL preparation? No server scene/history is deleted. Unsaved local work cannot be recovered afterward.',STALE_DISCARD:'After reviewing current scene/history, discard this explicitly stale-rejected LOCAL request? No server data is deleted or retry sent. Review any new draft from scratch.',ACK:'Acknowledge the verified receipt and remove its LOCAL recovery copy? Current server values may differ. No server scene/history is deleted.'};
    confirming.current=true;Alert.alert('Confirm reviewed action',messages[action],[{text:'Cancel',style:'cancel',onPress:()=>{if(current(g))confirming.current=false;}},{text:'Confirm',onPress:()=>{if(!current(g))return;confirming.current=false;void run(action,frozen,id,g,ctx);}}],{cancelable:false});
  }
  function exit(){
    if(operation.current||confirming.current)return;if(captureMarker.current!==null)cancelCapture();const g=generation.current;confirming.current=true;
    Alert.alert('Return to scene/history','Unsaved form/review clears. Protected requests stay intact. No save, retry or deletion occurs.',[{text:'Cancel',style:'cancel',onPress:()=>{if(current(g))confirming.current=false;}},{text:'Return',onPress:()=>{if(!current(g))return;confirming.current=false;navigation.goBack();}}],{cancelable:false});
  }
  function input(key:Exclude<keyof Form,'locationMode'|'gps'>,title:string,max:number,multi=false,numeric=false){return <View key={key}><Text style={S.label}>{title}</Text><TextInput {...darkInputProps} style={[S.input,multi&&S.inputMultiline]} accessibilityLabel={title} value={form?.[key]||''} onChangeText={v=>update(key,v)} editable={editable} maxLength={max} multiline={multi} keyboardType={numeric?'number-pad':'default'} autoCorrect={!numeric}/></View>;}
  function condition(key:'weatherCode'|'roadConditionCode'|'lightingCode',title:string,rows:Lookup[],old:unknown){return <View><Text style={S.label}>{title}</Text><View style={S.readOnly}><Picker accessibilityLabel={title} selectedValue={form?.[key]||''} enabled={editable} style={{color:appTheme.colors.text}} dropdownIconColor={appTheme.colors.text} onValueChange={v=>update(key,String(v))}><Picker.Item label="Select condition" value=""/>{rows.filter(r=>r.active||r.code===old).map(r=><Picker.Item key={r.code} label={r.label+(r.active?'':' (retain existing inactive selection)')} value={r.code}/>)}</Picker></View></View>;}
  return <View style={S.screen}><ScrollView contentContainerStyle={S.content} keyboardShouldPersistTaps="handled">
    <Text style={S.title}>Review Accident Scene Change</Text><Text style={S.notice}>Online, synthetic testing only. Unsaved form/review/capture clears when leaving/backgrounding. Prepared protected requests remain. No automatic retry or queue sync.</Text>
    <Control title={loading?'Loading...':'Refresh / Discard Unsaved Form'} onPress={refresh} disabled={busy}/>{busy&&<ActivityIndicator color={appTheme.colors.link}/>}{!!errorText&&<Text style={S.error}>{errorText}</Text>}{!!notice&&<Text style={S.notice}>{notice}</Text>}
    {snapshot&&<>
      <View style={S.card}><Value label="Incident" value={snapshot.incident.title}/><Value label="Status" value={snapshot.incident.status}/><Value label="Current reviewed parent version" value={snapshot.incident.row_version}/><Value label="Last scene-save version" value={snapshot.scene?.incident_version}/><Text style={S.notice}>{locked?'Approved/closed: new editing locked even for admins. Original-receipt recovery never reopens a record.':snapshot.canEdit?'Current server access permits editing; every submission is checked again.':'Scene editing unavailable.'}</Text></View>
      {pending&&<View style={S.card}>
        <Text style={S.cardTitle}>Protected pending request</Text><Value label="Recovery state" value={pending.phase}/><Value label="Prepared locally (device clock, not official receipt)" value={pending.createdAt}/><Value label="Recorded dispatch attempts" value={pending.attempts}/>
        {pending.body&&<><Value label="Original reviewed parent version" value={pending.body.expectedVersion}/><Value label="Original actual reason" value={pending.body.changeReason}/><Preview value={pending.body.scene} conditions={snapshot.conditions}/></>}
        <Text style={S.notice}>Immutable pending observations are NOT necessarily current. No automatic retry, silent version refresh or replacement reference.</Text>
        {pending.phase==='PREPARING'&&<><Text style={S.body}>Preparation interrupted before verified send readiness. PREPARING is never posted.</Text><Control title="Discard Incomplete Local Preparation" disabled={busy} onPress={()=>confirm('DISCARD')}/></>}
        {pending.phase==='UNSENT'&&<><Control title="Confirm and Send Original Unsent Request" disabled={busy||!snapshot.canEdit||locked||pending.body?.expectedVersion!==snapshot.incident.row_version} onPress={()=>confirm('SUBMIT')}/><Control title="Discard Unattempted Local Request" disabled={busy} onPress={()=>confirm('DISCARD')}/></>}
        {pending.phase==='ATTEMPTED'&&<><Text style={S.notice}>Server may have committed. Recover only the original. Access loss/generic errors do not prove failure; uncertain attempts cannot be discarded automatically.</Text><Control title="Review and Recover Original Request" disabled={busy} onPress={()=>confirm('SUBMIT')}/></>}
        {pending.phase==='CONFIRMED'&&pending.result&&<><Text style={S.cardTitle}>Verified ORIGINAL receipt</Text><Value label="Receipt saved version (NOT current)" value={pending.result.receipt.savedIncidentVersion}/><Value label="Receipt was replayed" value={pending.result.replayed?'Yes':'No'}/><Preview value={observed(pending.result.receipt.scene)} conditions={snapshot.conditions}/></>}
        {['STALE_REJECTED','CONFIRMED'].includes(pending.phase)&&<><Text style={S.notice}>Review CURRENT scene/history using the viewing screen before local discard/acknowledgement. Return here to reload.</Text><Check title="I reviewed current scene/history and understand the original request/receipt is not current state." checked={reviewAcknowledged} disabled={busy} onPress={()=>setReviewAcknowledged(v=>!v)}/><Control title={pending.phase==='CONFIRMED'?'Acknowledge Verified Receipt Locally':'Discard Explicitly Stale-Rejected Local Request'} disabled={busy||!reviewAcknowledged||(pending.phase==='STALE_REJECTED'&&(!pending.body||snapshot.incident.row_version<=pending.body.expectedVersion))} onPress={()=>confirm(pending.phase==='CONFIRMED'?'ACK':'STALE_DISCARD')}/></>}
      </View>}
      {!pending&&form&&<View style={S.card}>{!review?<>
        <Text style={S.cardTitle}>Scene observations</Text><Text style={S.muted}>Blank count = not recorded; explicit 0 = recorded zero. These are officer observations, not medical certification.</Text>
        {input('roadName','Road name (optional)',200)}{condition('weatherCode','Weather',snapshot.conditions.weather,snapshot.scene?.weather_code)}{condition('roadConditionCode','Road condition',snapshot.conditions.roadConditions,snapshot.scene?.road_condition_code)}{condition('lightingCode','Lighting',snapshot.conditions.lighting,snapshot.scene?.lighting_code)}
        {input('vehicleCount','Vehicles (blank or 0-10000)',5,false,true)}{input('injuredCount','Injured people (blank or 0-10000)',5,false,true)}{input('fatalityCount','Fatalities (blank or 0-10000)',5,false,true)}{input('circumstances','Circumstances (optional)',10000,true)}{input('sceneNotes','Scene notes (optional)',10000,true)}
        <Text style={S.sectionTitle}>Separate scene location</Text><Text style={S.muted}>Original incident GPS/location and occurrence time stay unchanged. Device location may use fused providers; GPS/accuracy/time claims are not proof of presence or trustworthy phone time.</Text>
        <View style={S.readOnly}><Picker accessibilityLabel="Scene location action" selectedValue={form.locationMode} enabled={editable} style={{color:appTheme.colors.text}} dropdownIconColor={appTheme.colors.text} onValueChange={v=>update('locationMode',String(v) as Mode)}><Picker.Item label={snapshot.scene?.location_source==='DEVICE_GPS'?'Keep existing unverified GPS metadata':'Keep existing location (or not recorded)'} value="KEEP"/><Picker.Item label="Manual location (not device GPS)" value="MANUAL"/><Picker.Item label="Mark location not recorded" value="NOT_RECORDED"/><Picker.Item label="New device location capture (unverified)" value="DEVICE_GPS"/></Picker></View>
        <Control title={capturing?'Capturing Device Location...':'Capture Device Location'} disabled={!editable} onPress={()=>{void captureLocation();}}/>{capturing&&<Control title="Cancel Device Location Capture" onPress={cancelCapture}/>}
        <Text style={S.muted}>Explicit foreground capture checks access and requests permission if needed; it never saves. Failure/cancellation keeps existing draft/location. Permission dialogs may cancel an attempt; after granting, capture again explicitly. Manual/not-recorded fallback remains available.</Text>
        {form.locationMode==='MANUAL'&&<>{input('locationText','Manual scene location text (required)',500)}{input('latitude','Manual latitude (optional)',32)}{input('longitude','Manual longitude (optional)',32)}<Text style={S.notice}>Manual mode drops GPS accuracy/device-time claims. Supply BOTH coordinates or leave both blank. Server records its own location receipt.</Text></>}
        {form.locationMode==='NOT_RECORDED'&&<Text style={S.notice}>This clears CURRENT location text, coordinates, accuracy, device time and location receipt. Prior captures remain in history.</Text>}
        {form.locationMode==='KEEP'&&<Text style={S.muted}>Existing location retained; NOT a new device capture.</Text>}
        {form.locationMode==='DEVICE_GPS'&&<>
          {input('locationText','Scene location text (optional; no automatic address lookup)',500)}
          {!form.gps?<Text style={S.notice}>No new device sample captured for this choice. Capture explicitly, or select manual/not-recorded location.</Text>:<View style={S.readOnly}>
            <Text style={S.cardTitle}>UNSAVED device location claim</Text><Value label="Captured latitude (read-only)" value={form.gps.latitude}/><Value label="Captured longitude (read-only)" value={form.gps.longitude}/><Value label="Reported accuracy (metres; not guaranteed)" value={form.gps.accuracyMeters}/><Value label="Device time claim (UTC, unverified)" value={form.gps.deviceReportedAt}/><Value label="Permission precision reported by OS" value={form.gps.permissionPrecision}/>
            <Text style={S.notice}>{form.gps.permissionPrecision==='APPROXIMATE'?'Approximate/reduced permission: do not treat these coordinates as a precise scene fix.':form.gps.permissionPrecision==='UNSPECIFIED'?'Permission precision unavailable. Do not assume a precise fix.':'Precise permission permits access, not a guarantee of sample accuracy/authenticity.'}</Text>
            <Text style={S.muted}>{form.gps.mockFlag==='NOT_REPORTED'?'Provider simulation flag unavailable. No authenticity finding is possible.':'Provider did not flag simulation; this does NOT verify authenticity.'}</Text><Text style={S.muted}>Timestamp/age checks use the device clock, not official incident time. Precision/simulation warnings are transient, not stored provenance. Recapture if needed; native coordinates are read-only.</Text>
          </View>}
        </>}
        {input('reason','Actual change reason (5-2000 characters)',2000,true)}<Control title="Review Complete Scene Change" disabled={!editable} onPress={reviewForm}/>
      </>:<>
        <Text style={S.cardTitle}>Complete immutable review</Text><Value label="Reviewed CURRENT parent version" value={review.expectedVersion}/><Value label="Actual reason" value={review.changeReason}/><Preview value={review.scene} conditions={snapshot.conditions}/><Text style={S.notice}>Confirm prepares the protected original body, then sends explicitly. Leaving/backgrounding clears unprepared review. Never silently rebase a conflicting draft. Capture itself saved nothing.</Text>
        <Control title="Confirm and Send Reviewed Change" disabled={busy||locked||!snapshot.canEdit} onPress={()=>confirm('NEW')}/><Control title="Return to Form Without Sending" disabled={busy} onPress={()=>setReview(null)}/>
      </>}</View>}
      <Text style={S.sectionTitle}>Current server scene (NOT the receipt)</Text><View style={S.card}>{snapshot.scene?<Preview value={observed(snapshot.scene)} conditions={snapshot.conditions}/>:<Text style={S.body}>No structured scene saved yet.</Text>}</View>
      <Text style={S.sectionTitle}>Upcoming Features</Text><Text style={S.muted}>Foreground capture is a draft control pending phone tests. Offline drafting/queueing, secure photos and supervised AI are separate work. No automatic fault determination.</Text>
    </>}
    <View style={S.spacer}/><Control title="Back to Scene / History" onPress={exit} disabled={working}/>
  </ScrollView></View>;
}
