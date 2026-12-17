// CITIZEN_HELP_FLOW_MVP_V1
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// CITIZEN_HELP_PROGRESS_MVP_V1
import CitizenHelpProgress from '../components/CitizenHelpProgress';
// DISPATCH_OPERATIONS_MVP_V1. Owner-filtered read; no assignment writes.
// Officer identity/reason are not disclosed. ETA is a manual estimate only.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {AppState,Button,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import api from '../services/citizenApi';
import {getCitizenToken} from '../services/citizenSessionService';
type Data={request_number:string;status:string;urgency_level:string;request_type:string;description:string;location_text:string|null};
type Dispatch={recorded:boolean;legacy_assignment:boolean;officer_assigned:boolean;unit_name:string|null;eta_minutes:number|null;eta_recorded_at:string|null};
function record(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('INVALID_RESPONSE');return v as Record<string,unknown>;}
export default function CitizenHelpDetailScreen({route,navigation}:any){
 const flowPage=useRef<React.ComponentRef<typeof ScrollView>>(null),flowPositions=useRef({response:0,progress:0});const [flowDetails,setFlowDetails]=useState(false);
 const raw=route?.params?.requestId,id=typeof raw==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw)?raw:'';
 const [request,setRequest]=useState<Data|null>(null),[dispatch,setDispatch]=useState<Dispatch|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const focused=useRef(false),generation=useRef(0),busy=useRef(false);
 const current=(g:number)=>focused.current&&generation.current===g&&AppState.currentState==='active';
 async function load(){if(busy.current||!focused.current||AppState.currentState!=='active')return;busy.current=true;const g=++generation.current;setLoading(true);setRequest(null);setDispatch(null);setError('');
  try{if(!id)throw new Error('INVALID_ID');const token=await getCitizenToken();if(!token||!current(g))throw new Error('LOGIN_REQUIRED');
   const [a,b]=await Promise.all([api.get<unknown>('/citizen/help-requests/'+id,{timeout:15000}),api.get<unknown>('/citizen/help-requests/'+id+'/dispatch',{timeout:15000})]);
   if(await getCitizenToken()!==token||a.config.headers.Authorization!=='Bearer '+token||b.config.headers.Authorization!=='Bearer '+token)throw new Error('SESSION_CHANGED');
   const r=record(a.data),d=record(b.data);if(r.id!==id||d.request_id!==id||r.status!==d.status)throw new Error('REQUEST_CHANGED');
   for(const k of ['request_number','status','urgency_level','request_type','description'])if(typeof r[k]!=='string')throw new Error('INVALID_REQUEST');
   if((r.location_text!==null&&typeof r.location_text!=='string')||typeof d.recorded!=='boolean'||typeof d.legacy_assignment!=='boolean'||typeof d.officer_assigned!=='boolean'||(d.unit_name!==null&&typeof d.unit_name!=='string')||(d.eta_minutes!==null&&(!Number.isInteger(d.eta_minutes)||Number(d.eta_minutes)<0))||(d.eta_recorded_at!==null&&typeof d.eta_recorded_at!=='string'))throw new Error('INVALID_DISPATCH');
   if(current(g)){setRequest(r as Data);setDispatch(d as Dispatch);}
  }catch{if(current(g))setError('Could not verify current request and response details. Check citizen login and refresh. No changes were made.');}
  finally{busy.current=false;if(current(g))setLoading(false);}
 }
 useFocusEffect(useCallback(()=>{focused.current=true;setLoading(false);void load();return()=>{focused.current=false;++generation.current;setRequest(null);setDispatch(null);};},[id]));
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active'){++generation.current;setRequest(null);setDispatch(null);setLoading(false);}});return()=>sub.remove();},[]);
 let eta='No ETA recorded.';
 if(dispatch?.eta_minutes!==null&&dispatch?.eta_minutes!==undefined&&dispatch.eta_recorded_at){const time=new Date(dispatch.eta_recorded_at).getTime();const remaining=Math.ceil((time+dispatch.eta_minutes*60000-Date.now())/60000);eta=Number.isFinite(time)?remaining>0?'About '+remaining+' minutes remaining from the recorded estimate.':'The recorded ETA window has elapsed. This does not confirm arrival.':'ETA time unavailable. Refresh or contact the established service channel.';}
 useEffect(()=>{setFlowDetails(false);flowPositions.current={response:0,progress:0};},[id]);
 return <ScrollView ref={flowPage} contentContainerStyle={s.content}>
  <Text style={s.title}>My Help Request</Text>
  <Text style={s.warning}>Recorded information only, not live tracking, guaranteed dispatch or confirmed arrival. Use established emergency channels.</Text>
  <Button title={loading?'Loading...':'Refresh Request and Response'} disabled={loading} onPress={()=>{void load();}}/>
  {!!error&&<Text style={s.warning}>{error}</Text>}
  {request&&dispatch&&<>
   <View style={s.card}><Text style={s.label}>Your saved request</Text><Text selectable style={s.section}>{request.request_number}</Text><Text style={s.label}>Current recorded request status: {request.status}</Text><Text style={s.text}>Recorded urgency: {request.urgency_level}</Text><Text style={s.note}>Check this request rather than sending another one to ask for progress. A status, assignment and ETA mean different things; a recorded assignment or elapsed estimate is not proof of arrival.</Text><Button title="View Recorded Response" disabled={loading} onPress={()=>flowPage.current?.scrollTo({y:Math.max(0,flowPositions.current.response-12),animated:true})}/><View style={{height:12}}/><Button title="View Recorded Progress" disabled={loading} onPress={()=>flowPage.current?.scrollTo({y:Math.max(0,flowPositions.current.progress-12),animated:true})}/></View>
   <View onLayout={e=>{flowPositions.current.response=e.nativeEvent.layout.y;}}>{dispatch&&<View style={s.card}><Text style={s.section}>Recorded Response</Text><Text style={s.text}>{dispatch.legacy_assignment?'An earlier unit reference requires operator review.':dispatch.recorded?'An assignment has been recorded.':'No response assignment recorded yet.'}</Text><Text style={s.text}>Officer: {dispatch.officer_assigned?'An officer is assigned.':'No individual officer recorded.'}</Text><Text style={s.text}>Unit: {dispatch.unit_name??'Not recorded'}</Text><Text style={s.text}>{eta}</Text>{dispatch.eta_recorded_at&&<Text style={s.note}>Estimate recorded: {dispatch.eta_recorded_at}</Text>}<Text style={s.warning}>Manual estimate, not live tracking or guaranteed arrival. Refresh for current information. This prototype is not an operational emergency service.</Text></View>}</View>
   <View onLayout={e=>{flowPositions.current.progress=e.nativeEvent.layout.y;}}>{request&&dispatch&&<CitizenHelpProgress key={id} requestId={id}/>}</View>
   <View style={s.card}><Button title={flowDetails?'Hide Request Details':'Show Request Details'} disabled={loading} onPress={()=>setFlowDetails(v=>!v)}/>{flowDetails&&<>{request&&<View style={s.card}>{[['Request Number',request.request_number],['Status',request.status],['Urgency',request.urgency_level],['Type',request.request_type],['Description',request.description],['Location',request.location_text??'Not recorded']].map(([label,value])=><View key={label}><Text style={s.label}>{label}</Text><Text selectable style={s.text}>{value}</Text></View>)}</View>}</>}</View>
  </>}
  <View style={{height:16}}/><Button title="Back to My Help Requests" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenHelpHistory')}/><View style={{height:12}}/><Button title="Citizen Home" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenHome')}/>
 </ScrollView>;
}
const s=StyleSheet.create({content:{padding:20,paddingBottom:40,flexGrow:1,backgroundColor:'#f4f7fb'},title:{fontSize:25,fontWeight:'700',color:'#102e4b',marginBottom:16},section:{fontSize:20,fontWeight:'700',color:'#102e4b'},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#b7cbe3',borderRadius:10,padding:14,marginTop:16},label:{fontSize:14,fontWeight:'700',color:'#344d65',marginTop:12},text:{fontSize:16,lineHeight:24,color:'#182b40',marginTop:4},note:{color:'#40556a',lineHeight:20,marginVertical:8},warning:{color:'#802c0c',backgroundColor:'#fff0dd',padding:12,lineHeight:21,marginVertical:12}});
