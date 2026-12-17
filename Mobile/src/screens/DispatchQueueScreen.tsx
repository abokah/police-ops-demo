// SYNTHETIC_BACKUP_TEST_MVP_V1: synthetic marker is a conservative warning, not verified provenance.
const SYNTHETIC_BACKUP_NOTES="SYNTHETIC-DEMO-NO-GPS | Fixed artificial coordinates for isolated alert testing only. Not a reported incident or real location. Do not dispatch.";
// DISPATCH_OPERATIONS_MVP_V1. Foreground screen only; no closed-app push.
// Seen != request acknowledgement. Directory entries do not assert availability.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,AppState,Button,Keyboard,Linking,ScrollView,StyleSheet,Text,TextInput,Vibration,View} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import {useFocusEffect} from '@react-navigation/native';
import axios from 'axios';
import {readSecureSession} from '../services/secureSessionStorage';
import {appConfig} from '../config/appConfig';
import KeyboardForm from '../components/KeyboardForm';
type Row={id:string;reference:string;request_type:string;status:string;priority:string|null;description:string|null;location_text:string|null;latitude:number|null;longitude:number|null;assigned_officer_id:string|null;assigned_unit_id:string|null;assigned_officer:string|null;assigned_unit:string|null;eta_minutes:number|null;eta_recorded_at:string|null;dispatch_version:number;legacy_assignment:boolean};
type Officer={id:string;police_id:string};type Unit={id:string;unit_code:string;unit_name:string};
type Event={id:string;request_kind:'CITIZEN_HELP'|'OFFICER_BACKUP';request_id:string;recorded_at:string};type Kind='help'|'backup';
const NEXT:Record<string,string>={OPEN:'ACKNOWLEDGED',ACKNOWLEDGED:'EN_ROUTE',EN_ROUTE:'ARRIVED',ARRIVED:'CLOSED'};
const ACTION:Record<string,string>={OPEN:'Acknowledge',ACKNOWLEDGED:'Mark En Route',EN_ROUTE:'Mark Arrived',ARRIVED:'Close Request'};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function obj(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('INVALID_RESPONSE');return v as Record<string,unknown>;}
function list(v:unknown):Record<string,unknown>[]{if(!Array.isArray(v))throw new Error('INVALID_LIST');return v.map(obj);}
function string(v:unknown):string{if(typeof v!=='string')throw new Error('INVALID_TEXT');return v;}
function nullable(v:unknown):string|null{return v===null?null:string(v);}
function coordinate(v:unknown):number|null{if(v===null||v===undefined||(typeof v==='string'&&v.trim()===''))return null;if(typeof v!=='number'&&typeof v!=='string')return null;const n=Number(v);return Number.isFinite(n)?n:null;}
function row(v:Record<string,unknown>):Row{const id=string(v.id);if(!UUID.test(id)||!Number.isInteger(v.dispatch_version)||typeof v.legacy_assignment!=='boolean'||(v.eta_minutes!==null&&(!Number.isInteger(v.eta_minutes)||Number(v.eta_minutes)<0)))throw new Error('INVALID_ROW');return{id,reference:string(v.reference),request_type:string(v.request_type),status:string(v.status),priority:nullable(v.priority),description:nullable(v.description),location_text:nullable(v.location_text),latitude:coordinate(v.latitude),longitude:coordinate(v.longitude),assigned_officer_id:nullable(v.assigned_officer_id),assigned_unit_id:nullable(v.assigned_unit_id),assigned_officer:nullable(v.assigned_officer),assigned_unit:nullable(v.assigned_unit),eta_minutes:v.eta_minutes as number|null,eta_recorded_at:nullable(v.eta_recorded_at),dispatch_version:v.dispatch_version as number,legacy_assignment:v.legacy_assignment};}
function usable(r:Row){return r.description!==SYNTHETIC_BACKUP_NOTES&&r.latitude!==null&&r.longitude!==null&&Math.abs(r.latitude)<=90&&Math.abs(r.longitude)<=180;}
export default function DispatchQueueScreen({navigation}:any){
 const [kind,setKind]=useState<Kind>('help'),[items,setItems]=useState<Row[]>([]),[offset,setOffset]=useState(0),[more,setMore]=useState(false);
 const [officers,setOfficers]=useState<Officer[]>([]),[units,setUnits]=useState<Unit[]>([]),[directoryReady,setDirectoryReady]=useState(false);
 const [events,setEvents]=useState<Event[]>([]),[unread,setUnread]=useState('0'),[alertNotice,setAlertNotice]=useState(''),[vibrate,setVibrate]=useState(false);
 const [loading,setLoading]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState(''),[needsRefresh,setNeedsRefresh]=useState(false);
 const [editing,setEditing]=useState<string|null>(null),[officer,setOfficer]=useState(''),[unit,setUnit]=useState(''),[eta,setEta]=useState(''),[reason,setReason]=useState('');
 const live=useRef(false),foreground=useRef(AppState.currentState==='active'),generation=useRef(0),reading=useRef(false),writing=useRef(false),polling=useRef(false),owner=useRef<string|null>(null),seen=useRef(new Set<string>()),vibrationOn=useRef(false);
 vibrationOn.current=vibrate;
 const current=(g:number)=>live.current&&foreground.current&&generation.current===g;
 function clear(){setItems([]);setEvents([]);setUnread('0');setOfficers([]);setUnits([]);setDirectoryReady(false);setEditing(null);setError('');setMore(false);setOffset(0);setNeedsRefresh(true);setAlertNotice('');owner.current=null;seen.current.clear();}
 async function call(url:string,method:'GET'|'POST'|'PATCH'='GET',data?:unknown):Promise<unknown>{
  const g=generation.current;if(!current(g))throw new Error('INACTIVE');
  const session=await readSecureSession('officer');if(!current(g)||!session?.token)throw new Error('LOGIN_REQUIRED');
  if(owner.current&&owner.current!==session.token){++generation.current;clear();throw new Error('SESSION_CHANGED');}owner.current=session.token;
  const base=appConfig.apiBaseUrl.trim().replace(/\/+$/,'');
  if(!current(g))throw new Error('INACTIVE');
  const response=await axios.request<unknown>({baseURL:base,url,method,data,timeout:15000,headers:{Authorization:'Bearer '+session.token}});
  const latest=await readSecureSession('officer');if(!current(g))throw new Error('INACTIVE');
  if(latest?.token!==session.token||base!==appConfig.apiBaseUrl.trim().replace(/\/+$/,'')){++generation.current;clear();throw new Error('SESSION_CHANGED');}
  return response.data;
 }
 async function poll(){if(!live.current||!foreground.current||polling.current||writing.current)return;polling.current=true;const g=generation.current;
  try{const d=obj(await call('/admin/dispatch/alerts'));const total=string(d.total);if(!/^[0-9]+$/.test(total))throw new Error('INVALID_COUNT');
   const found=list(d.items).map(v=>{const id=string(v.id),type=string(v.request_kind);if(!/^[1-9][0-9]*$/.test(id)||!['CITIZEN_HELP','OFFICER_BACKUP'].includes(type)||!UUID.test(string(v.request_id)))throw new Error('INVALID_EVENT');return{id,request_kind:type as Event['request_kind'],request_id:string(v.request_id),recorded_at:string(v.recorded_at)};});
   if(!current(g))return;const fresh=found.filter(v=>!seen.current.has(v.id));for(const event of found)seen.current.add(event.id);if(seen.current.size>1000)seen.current=new Set(found.map(v=>v.id));
   setEvents(found);setUnread(total);setAlertNotice('Foreground alerts checked. Polling is about every 10 seconds while this screen is open.');if(fresh.length&&vibrationOn.current)Vibration.vibrate(250);
  }catch{if(current(g))setAlertNotice('Alert service unavailable. Refresh manually; do not rely on this prototype for emergency delivery.');}
  finally{polling.current=false;}
 }
 async function load(which:Kind=kind,start=0){if(reading.current||writing.current||!live.current||!foreground.current)return;reading.current=true;setLoading(true);setEditing(null);const g=generation.current;
  try{const [q,o]=await Promise.all([call('/admin/dispatch/queue?kind='+which+'&limit=20&offset='+start),call('/admin/dispatch/options')]);const d=obj(q),options=obj(o),found=list(d.items).map(row);
   if(d.limit!==20||d.offset!==start||typeof d.hasMore!=='boolean'||found.length>20||typeof options.truncated!=='boolean')throw new Error('INVALID_PAGE');
   const people=list(options.officers).map(v=>({id:string(v.id),police_id:string(v.police_id)}));const teams=list(options.units).map(v=>({id:string(v.id),unit_code:string(v.unit_code),unit_name:string(v.unit_name)}));
   if(!current(g))return;setItems(found);setOfficers(people);setUnits(teams);setDirectoryReady(!options.truncated);setOffset(start);setMore(d.hasMore);setKind(which);setError('');setNeedsRefresh(false);
   if(options.truncated)setError('Directory exceeds the selector limit. Assignment is disabled; this is not a complete directory.');
  }catch{if(current(g)){setItems([]);setDirectoryReady(false);setNeedsRefresh(true);setError('Could not load dispatch. Check admin login, backend and migration 017, then refresh.');}}
  finally{reading.current=false;if(current(g))setLoading(false);}
 }
 useFocusEffect(useCallback(()=>{live.current=true;foreground.current=AppState.currentState==='active';++generation.current;clear();setLoading(false);setPending(false);void load('help',0);void poll();const timer=setInterval(()=>{void poll();},10000);return()=>{live.current=false;++generation.current;clearInterval(timer);Vibration.cancel();clear();};},[]));
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{const active=state==='active';if(active===foreground.current)return;foreground.current=active;++generation.current;clear();setLoading(false);if(active&&live.current){void load('help',0);void poll();}});return()=>sub.remove();},[]);
 function begin(action:()=>Promise<void>,message:string){if(writing.current||reading.current||needsRefresh)return;Keyboard.dismiss();writing.current=true;setPending(true);const g=generation.current;
  Alert.alert('Confirm recorded dispatch change',message+'\n\nThis does not notify an actual unit or guarantee response. Only record steps that actually occurred.',[{text:'Cancel',style:'cancel',onPress:()=>{writing.current=false;setPending(false);}},{text:'Record Once',onPress:()=>{void(async()=>{try{if(!current(g))return;await action();if(current(g)){setEditing(null);Alert.alert('Recorded','Refresh to verify the saved result.');}}catch{if(current(g)){setNeedsRefresh(true);setError('Change not confirmed. Refresh and review saved state before another action. Do not retry automatically.');}}finally{writing.current=false;if(current(g))setPending(false);}})();}}],{cancelable:false});
 }
 function edit(r:Row){setEditing(r.id);setOfficer(r.assigned_officer_id??'');setUnit(r.assigned_unit_id??'');setEta(r.eta_minutes===null?'':String(r.eta_minutes));setReason('Reviewed response assignment');}
 function save(r:Row){if(!officer&&!unit){Alert.alert('Assignee required','Select an officer, a unit, or both.');return;}if((eta!==''&&(!/^[0-9]{1,4}$/.test(eta)||Number(eta)>1440))||reason.trim().length<5){Alert.alert('Check assignment','ETA: blank or 0 to 1440 minutes. Enter a reason of at least 5 characters.');return;}
  const data={expectedStatus:r.status,expectedVersion:r.dispatch_version,officerId:officer||null,unitId:unit||null,etaMinutes:eta===''?null:Number(eta),reason:reason.trim()};
  const who=officers.find(v=>v.id===officer)?.police_id??'No individual officer';const team=units.find(v=>v.id===unit)?.unit_name??'No unit';
  begin(async()=>{const d=obj(await call('/admin/dispatch/help/'+r.id+'/assignment','PATCH',data));if(d.request_id!==r.id||d.version!==r.dispatch_version+1)throw new Error('UNCONFIRMED_ASSIGNMENT');setNeedsRefresh(true);},r.reference+'\n'+who+'\n'+team+'\nETA: '+(data.etaMinutes===null?'not recorded':data.etaMinutes+' minutes (estimate)')+'\n'+data.reason);
 }
 function status(r:Row){const target=NEXT[r.status];if(!target)return;begin(async()=>{const d=obj(await call('/admin/help-requests/'+r.id+'/status','PATCH',{expectedStatus:r.status,status:target}));if(d.id!==r.id||d.status!==target)throw new Error('UNCONFIRMED_STATUS');setNeedsRefresh(true);},r.reference+'\n'+r.status+' to '+target);}
 function mark(event:Event){if(writing.current||reading.current)return;Keyboard.dismiss();writing.current=true;setPending(true);const g=generation.current;
  Alert.alert('Mark alert seen?','This clears the alert for your admin account only. It does not acknowledge or dispatch the request.',[{text:'Cancel',style:'cancel',onPress:()=>{writing.current=false;setPending(false);}},{text:'Mark Seen',onPress:()=>{void(async()=>{try{if(!current(g))return;const d=obj(await call('/admin/dispatch/alerts/'+event.id+'/seen','POST',{}));if(d.seen!==true||d.requestStatusChanged!==false)throw new Error('UNCONFIRMED_SEEN');}catch{if(current(g))setAlertNotice('Seen acknowledgement not confirmed. Refresh alerts before repeating.');}finally{writing.current=false;if(current(g)){setPending(false);void poll();}}})();}}],{cancelable:false});
 }
 function map(r:Row){if(!usable(r)||(r.latitude===0&&r.longitude===0))return;const g=generation.current;Alert.alert('Open external map?','Coordinates will be shared with the external map provider. They are device-reported, not independently verified.',[{text:'Cancel',style:'cancel'},{text:'Open Map',onPress:()=>{if(!current(g))return;void Linking.openURL('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.latitude+','+r.longitude)).catch(()=>{if(current(g))Alert.alert('Map unavailable','Review the displayed coordinates.');});}}]);}
 const disabled=loading||pending;
 return <KeyboardForm><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Text style={s.title}>Dispatch Operations</Text><Text style={s.note}>Showcase prototype. Recorded assignments and estimates, not automatic dispatch, live tracking or guaranteed response.</Text>
  <View style={s.alert}><Text style={s.section}>Unread request alerts: {unread}</Text><Text style={s.note}>{alertNotice||'Checking alerts...'}</Text>
   <Button title={vibrate?'Vibration On - Disable':'Enable Alert Vibration'} disabled={pending} onPress={()=>setVibrate(v=>!v)}/><View style={s.space}/><Button title="Refresh Alerts" disabled={disabled} onPress={()=>{void poll();}}/>
   <Text style={s.note}>Citizen help and officer backup. Latest 25 unread alerts shown; count includes all unread source events. Old requests are not backfilled. No sound or closed-app push.</Text>
   {events.map(e=><View key={e.id} style={s.event}><Text style={s.label}>{e.request_kind==='CITIZEN_HELP'?'Citizen help request':'Officer backup request'}</Text><Text selectable style={s.text}>Reference: {e.request_id}</Text><Text style={s.note}>Recorded: {e.recorded_at}</Text><Button title="Open Request Queue" disabled={disabled} onPress={()=>{void load(e.request_kind==='CITIZEN_HELP'?'help':'backup',0);}}/><View style={s.space}/><Button title="Mark Alert Seen" disabled={disabled} onPress={()=>mark(e)}/></View>)}
  </View>
  <View style={s.space}/><Button title={kind==='help'?'Citizen Help - Selected':'Citizen Help Requests'} disabled={disabled} onPress={()=>{void load('help',0);}}/><View style={s.space}/><Button title={kind==='backup'?'Officer Backup - Selected':'Officer Backup Requests'} disabled={disabled} onPress={()=>{void load('backup',0);}}/>
  <View style={s.space}/><Button title={loading?'Loading...':'Refresh Current Queue'} disabled={disabled} onPress={()=>{void load(kind,offset);}}/>
  {!!error&&<Text style={s.warning}>{error}</Text>}{needsRefresh&&<Text style={s.warning}>Refresh successfully before another request change.</Text>}
  {items.map(r=><View key={r.id} style={s.card}><Text style={s.section}>{r.request_type}</Text><Text selectable style={s.text}>{r.reference}</Text><Text style={s.label}>{r.status} | {r.priority??'Priority not recorded'}</Text><Text style={s.text}>{r.description??'No description recorded'}</Text>{r.description===SYNTHETIC_BACKUP_NOTES&&<Text style={s.warning}>SYNTHETIC TEST MARKER: artificial coordinates must not be used for response or navigation.</Text>}<Text style={s.text}>Location: {r.location_text??'No written location recorded.'}</Text>
   {usable(r)?<><Text selectable style={s.text}>Device-reported coordinates: {r.latitude?.toFixed(6)}, {r.longitude?.toFixed(6)}</Text>{r.latitude===0&&r.longitude===0?<Text style={s.warning}>Zero coordinate pair may be an old placeholder. Verify location; map opening is disabled.</Text>:<Button title="Open Location Map" disabled={pending} onPress={()=>map(r)}/>}</>:<Text style={s.note}>No usable GPS coordinates. Use the written location; no map point is invented.</Text>}
   <Text style={s.text}>Officer: {r.assigned_officer??'Not assigned'}</Text><Text style={s.text}>Unit: {r.assigned_unit??'Not assigned'}</Text><Text style={s.text}>ETA: {r.eta_minutes===null?'Not recorded':r.eta_minutes+' minutes (recorded estimate)'}</Text>{r.eta_recorded_at&&<Text style={s.note}>ETA recorded: {r.eta_recorded_at}. Elapsed estimates do not confirm arrival.</Text>}
   {r.legacy_assignment&&<Text style={s.warning}>Legacy unit reference requires review. Assignment editing is disabled.</Text>}
   {kind==='help'?<><View style={s.space}/><Button title="Assign Officer / Unit and ETA" disabled={disabled||needsRefresh||!directoryReady||r.legacy_assignment||!NEXT[r.status]} onPress={()=>edit(r)}/>
    {editing===r.id&&<View style={s.editor}><Text style={s.label}>Officer (availability not verified)</Text><Picker style={s.picker} dropdownIconColor="#182b40" selectedValue={officer} enabled={!disabled} onValueChange={v=>setOfficer(String(v))}><Picker.Item color="#182b40" label="No individual officer" value=""/>{officers.map(v=><Picker.Item color="#182b40" key={v.id} label={v.police_id} value={v.id}/>)}</Picker>
     <Text style={s.label}>Unit directory</Text><Picker style={s.picker} dropdownIconColor="#182b40" selectedValue={unit} enabled={!disabled} onValueChange={v=>setUnit(String(v))}><Picker.Item color="#182b40" label="No unit" value=""/>{units.map(v=><Picker.Item color="#182b40" key={v.id} label={v.unit_code+' - '+v.unit_name} value={v.id}/>)}</Picker>
     <Text style={s.label}>ETA minutes (blank = not recorded)</Text><TextInput style={s.input} value={eta} onChangeText={setEta} editable={!disabled} maxLength={4} keyboardType="number-pad" placeholder="For example: 10" placeholderTextColor="#526173"/>
     <Text style={s.label}>Reason</Text><TextInput style={s.input} value={reason} onChangeText={setReason} editable={!disabled} maxLength={2000} multiline placeholderTextColor="#526173"/><Button title="Review Assignment" disabled={disabled||needsRefresh} onPress={()=>save(r)}/><View style={s.space}/><Button title="Cancel Editing" disabled={pending} onPress={()=>setEditing(null)}/>
    </View>}
    {NEXT[r.status]?<View style={s.action}><Button title={ACTION[r.status]} disabled={disabled||needsRefresh} onPress={()=>status(r)}/></View>:<Text style={s.note}>{r.status==='CLOSED'?'Closed - no further changes in this workflow.':'Unknown status - review required; no automatic conversion.'}</Text>}
   </>:<><Text style={s.note}>Backup update behavior is unchanged. New assignment controls here apply only to citizen help.</Text><Button title="Open Existing Backup Management" disabled={disabled} onPress={()=>navigation.navigate('AdminBackupRequests')}/></>}
  </View>)}
  {!loading&&!items.length&&<Text style={s.note}>No requests loaded on this page.</Text>}<Text style={s.note}>{items.length} loaded on this page; not a total count.</Text>
  <Button title="Previous Page" disabled={disabled||offset===0} onPress={()=>{void load(kind,Math.max(0,offset-20));}}/><View style={s.space}/><Button title="Next Page" disabled={disabled||!more} onPress={()=>{void load(kind,offset+20);}}/>
 </ScrollView></KeyboardForm>;
}
const s=StyleSheet.create({content:{padding:18,paddingBottom:40,backgroundColor:'#f4f7fb',flexGrow:1},title:{fontSize:25,fontWeight:'700',color:'#102e4b',marginBottom:10},section:{fontSize:18,fontWeight:'700',color:'#102e4b',marginBottom:8},label:{color:'#182b40',fontWeight:'700',marginVertical:8},text:{color:'#182b40',fontSize:15,lineHeight:22,marginVertical:4},note:{color:'#3f5369',lineHeight:20,marginVertical:9},warning:{color:'#802c0c',backgroundColor:'#fff0dd',padding:10,marginVertical:8,lineHeight:21},card:{backgroundColor:'#fff',borderWidth:2,borderColor:'#b7cbe3',borderRadius:12,padding:14,marginVertical:12},alert:{backgroundColor:'#e8f2ff',borderWidth:2,borderColor:'#1763b5',borderRadius:12,padding:14},event:{backgroundColor:'#fff',borderColor:'#bacbe0',borderWidth:1,borderRadius:8,padding:10,marginVertical:7},space:{height:12},action:{marginVertical:12},editor:{padding:10,backgroundColor:'#edf3fa',borderRadius:8,marginVertical:10},picker:{color:'#182b40',backgroundColor:'#fff'},input:{borderWidth:1,borderColor:'#70869c',backgroundColor:'#fff',color:'#102438',borderRadius:7,padding:12,marginVertical:8,minHeight:48}});
