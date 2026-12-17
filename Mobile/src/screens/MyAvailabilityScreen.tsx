// NEW FILE: Mobile/src/screens/MyAvailabilityScreen.tsx
// READ PHASE: own paged offers/detail/history, not submission or withdrawal.
// Requires appTheme.ts, secureSessionStorage, extraShiftRoutes, migration 013.
// Compile first; working DB rollout/backup must precede mobile runtime tests.
// No local offer cache, POST, offline queue, attendance, or invented duty badge.
// Register MyAvailability; preserve existing screens/navigation/actions.
// Offer creation/recovery and officer-accessible regional-clock resolver follow.
// Existing /roster/resolve-local-time is ADMIN-only; do not weaken that route.
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { appTheme, appStyles as S } from '../config/appTheme';
import { readSecureSession } from '../services/secureSessionStorage';
const C = appTheme.colors, LIMIT = 20;
const statuses = ['PENDING','ALLOCATED','DECLINED','WITHDRAWN'] as const;
type Status = typeof statuses[number];
type Filter = 'ALL' | Status;
const filters: Filter[] = ['ALL',...statuses];
interface Offer {
  id:string; officer_id:string; status:Status; row_version:number;
  country_name:string; region_name:string; timezone_name:string;
  available_from:string; available_until:string; request_reason:string;
  requested_at:string; offer_ended:boolean; decided_at:string|null;
  decision_reason:string|null; withdrawn_at:string|null; withdrawal_reason:string|null;
  allocated_shift_title:string|null; allocated_shift_status:string|null;
  allocated_shift_version:number|null; allocated_assignment_revoked_at:string|null;
}
interface Event {id:string;event_type:string;previous_version:number|null;
  new_version:number;reason:string;created_at:string;acted_by_police_id:string;}
interface Page<T> {items:T[];total:number;limit:number;offset:number;hasMore:boolean;}
interface Context {token:string;officerId:string;base:string;}
interface Result {list?:Page<Offer>;offer?:Offer;history?:Page<Event>;}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validDate = (v:any):v is string => typeof v==='string'&&Number.isFinite(Date.parse(v));
const version = (v:any):v is number => Number.isInteger(v)&&v>0&&v<=2147483647;
function parseOffer(v:any,owner:string):Offer {
  if (!v||typeof v.id!=='string'||!uuid.test(v.id)||typeof v.officer_id!=='string'
    ||v.officer_id.toLowerCase()!==owner||!statuses.includes(v.status)||!version(v.row_version)
    ||typeof v.offer_ended!=='boolean'
    ||['country_name','region_name','timezone_name','request_reason'].some(k=>typeof v[k]!=='string'||!v[k].trim())
    ||!validDate(v.available_from)||!validDate(v.available_until)||!validDate(v.requested_at)
    ||Date.parse(v.available_until)<=Date.parse(v.available_from)) throw new Error('Invalid personal availability response.');
  for (const k of ['decided_at','withdrawn_at','allocated_assignment_revoked_at'])
    if (v[k]!==null&&!validDate(v[k])) throw new Error('Invalid availability timestamp.');
  for (const k of ['decision_reason','withdrawal_reason','allocated_shift_title','allocated_shift_status'])
    if (v[k]!==null&&typeof v[k]!=='string') throw new Error('Invalid availability field.');
  if (v.allocated_shift_version!==null&&!version(v.allocated_shift_version)) throw new Error('Invalid shift version.');
  return {id:v.id,officer_id:v.officer_id,status:v.status,row_version:v.row_version,
    country_name:v.country_name,region_name:v.region_name,timezone_name:v.timezone_name,
    available_from:v.available_from,available_until:v.available_until,request_reason:v.request_reason,
    requested_at:v.requested_at,offer_ended:v.offer_ended,decided_at:v.decided_at,
    decision_reason:v.decision_reason,withdrawn_at:v.withdrawn_at,withdrawal_reason:v.withdrawal_reason,
    allocated_shift_title:v.allocated_shift_title,allocated_shift_status:v.allocated_shift_status,
    allocated_shift_version:v.allocated_shift_version,allocated_assignment_revoked_at:v.allocated_assignment_revoked_at};
}
function parseEvent(v:any,id:string):Event {
  if (!v||v.request_id!==id||!/^[1-9][0-9]*$/.test(String(v.id))
    ||!['AVAILABILITY_REQUESTED','EXTRA_SHIFT_ALLOCATED','REQUEST_DECLINED','REQUEST_WITHDRAWN'].includes(v.event_type)
    ||!version(v.new_version)||!validDate(v.created_at)||typeof v.reason!=='string'
    ||typeof v.acted_by_police_id!=='string') throw new Error('Invalid availability history.');
  if (v.event_type==='AVAILABILITY_REQUESTED'?(v.previous_version!==null||v.new_version!==1)
    :(!version(v.previous_version)||v.new_version!==v.previous_version+1)) throw new Error('Invalid history version.');
  return {id:String(v.id),event_type:v.event_type,previous_version:v.previous_version,
    new_version:v.new_version,reason:v.reason,created_at:v.created_at,acted_by_police_id:v.acted_by_police_id};
}
function page<T>(v:any,offset:number,parse:(r:any)=>T):Page<T> {
  if (!v||!Array.isArray(v.items)||!Number.isSafeInteger(v.total)||v.total<0
    ||v.limit!==LIMIT||v.offset!==offset||typeof v.hasMore!=='boolean'||v.items.length>LIMIT
    ||v.hasMore!==(offset+v.items.length<v.total)||(v.items.length&&offset+v.items.length>v.total)
    ||(v.hasMore&&v.items.length!==LIMIT)) throw new Error('Invalid availability pagination.');
  return {items:v.items.map(parse),total:v.total,limit:v.limit,offset:v.offset,hasMore:v.hasMore};
}
function time(value:string,zone:string) {
  const d=new Date(value);
  try {return new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'short',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);}
  catch {return `${d.toISOString()} (UTC; regional display unavailable)`;}
}
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed})=>[S.button,pressed&&!disabled&&S.buttonPressed,disabled&&S.disabledButton]}>
    <Text style={[S.buttonText,disabled&&S.disabledButtonText]}>{title}</Text></Pressable>;
}
function OfferCard({r,detail=false}:{r:Offer;detail?:boolean}) {
  return <View style={S.card}>
    <Text style={S.cardTitle}>My availability</Text>
    <View style={S.badge}><Text style={S.badgeText}>{r.status} · Version {r.row_version}</Text></View>
    <Text style={S.muted}>{r.country_name} · {r.region_name}</Text>
    <Text style={S.muted}>Operational timezone: {r.timezone_name}</Text><View style={S.divider}/>
    <Text style={S.label}>Available from</Text><Text style={S.value}>{time(r.available_from,r.timezone_name)}</Text>
    <Text style={S.label}>Available until</Text><Text style={S.value}>{time(r.available_until,r.timezone_name)}</Text>
    <Text style={S.body}>Offer reason: {r.request_reason}</Text>
    {r.offer_ended&&<Text style={S.notice}>Availability window ended; the recorded decision status is retained.</Text>}
    {r.status==='ALLOCATED'&&<><View style={S.divider}/>
      <Text style={S.body}>Allocated shift: {r.allocated_shift_title||'Unavailable'}</Text>
      <Text style={S.body}>Current shift: {r.allocated_shift_status||'Unavailable'} · Version {r.allocated_shift_version??'Unavailable'}</Text>
      <Text style={r.allocated_assignment_revoked_at?S.notice:S.muted}>
        {r.allocated_assignment_revoked_at?'Linked assignment is revoked.':'Linked assignment is unrevoked—not proof of attendance.'}</Text>
      <Text style={S.muted}>ALLOCATED is the original planning decision. Later cancellation/revocation does not erase it.</Text></>}
    {detail&&<><View style={S.divider}/><Text style={S.label}>Server receipt</Text>
      <Text style={S.value}>{time(r.requested_at,r.timezone_name)}</Text>
      {!!r.decided_at&&<><Text style={S.label}>Admin decision recorded</Text><Text style={S.value}>{time(r.decided_at,r.timezone_name)}</Text>
        <Text style={S.body}>Decision reason: {r.decision_reason||'Not recorded'}</Text></>}
      {!!r.withdrawn_at&&<><Text style={S.label}>Withdrawal recorded</Text><Text style={S.value}>{time(r.withdrawn_at,r.timezone_name)}</Text>
        <Text style={S.body}>Withdrawal reason: {r.withdrawal_reason||'Not recorded'}</Text></>}
      {!!r.allocated_assignment_revoked_at&&<><Text style={S.label}>Assignment revoked</Text>
        <Text style={S.value}>{time(r.allocated_assignment_revoked_at,r.timezone_name)}</Text></>}
      <Text style={[S.muted,{marginTop:12}]}>Offer reference: {r.id}</Text></>}
  </View>;
}
export default function MyAvailabilityScreen({navigation}:any) {
  const [filter,setFilter]=useState<Filter>('ALL'),[mode,setMode]=useState<'LIST'|'DETAIL'>('LIST');
  const [list,setList]=useState<Page<Offer>|null>(null),[offer,setOffer]=useState<Offer|null>(null);
  const [history,setHistory]=useState<Page<Event>|null>(null),[loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const focused=useRef(false),generation=useRef(0),sequence=useRef(0),listOffset=useRef(0);
  const selectedFilter=useRef<Filter>('ALL');
  const run=useCallback(async(g:number,task:(ctx:Context)=>Promise<Result>,apply:(v:Result)=>void)=>{
    if (!focused.current||generation.current!==g)return;
    const seq=++sequence.current;setLoading(true);setError('');setList(null);setOffer(null);setHistory(null);
    try {
      const session=await readSecureSession('officer'),profile=session?.profile as {id?:string}|undefined;
      if (!session?.token||!profile?.id||!uuid.test(profile.id))throw new Error('Officer login required.');
      const ctx={token:session.token,officerId:profile.id.toLowerCase(),base:appConfig.apiBaseUrl.replace(/\/+$/,'')};
      if (!focused.current||generation.current!==g||sequence.current!==seq)return;
      const result=await task(ctx),latest=await readSecureSession('officer');
      const p=latest?.profile as {id?:string}|undefined;
      if (latest?.token!==ctx.token||p?.id?.toLowerCase()!==ctx.officerId||appConfig.apiBaseUrl.replace(/\/+$/,'')!==ctx.base)
        throw new Error('Officer session or backend changed. Reopen under the correct account.');
      if (focused.current&&generation.current===g&&sequence.current===seq)apply(result);
    } catch(e:any) {
      if (!focused.current||generation.current!==g||sequence.current!==seq)return;
      setList(null);setOffer(null);setHistory(null);
      const status=e?.response?.status;
      setError(status===401?'Officer session rejected. Sign in again.':status===403?'Officer access denied.':status===503?
        'Availability is unavailable in this database or the service is temporarily unavailable. Ask an admin to verify the reviewed rollout; do not clear device storage.':
        e?.response?.data?.message||e?.message||'Could not load personal availability.');
    } finally {if(focused.current&&generation.current===g&&sequence.current===seq)setLoading(false);}
  },[]);
  const loadList=useCallback((value:Filter,offset:number,g:number)=>{
    setMode('LIST');setFilter(value);selectedFilter.current=value;listOffset.current=offset;
    void run(g,async ctx=>{
      const response=await axios.get(`${ctx.base}/extra-shifts/mine`,{timeout:15000,headers:{Authorization:`Bearer ${ctx.token}`},
        params:{limit:LIMIT,offset,...(value==='ALL'?{}:{status:value})}});
      const result=page<Offer>(response.data,offset,r=>parseOffer(r,ctx.officerId));
      if(value!=='ALL'&&result.items.some(r=>r.status!==value))throw new Error('Availability filter did not match.');
      return {list:result};
    },v=>{if(!v.list)throw new Error('Missing offer page.');setList(v.list);});
  },[run]);
  const loadDetail=useCallback((id:string,offset:number,g:number)=>{
    setMode('DETAIL');
    void run(g,async ctx=>{
      const options={timeout:15000,headers:{Authorization:`Bearer ${ctx.token}`}};
      const first=await axios.get(`${ctx.base}/extra-shifts/${id}`,options),initial=parseOffer(first.data?.request,ctx.officerId);
      if(initial.id!==id)throw new Error('Offer reference did not match.');
      const events=await axios.get(`${ctx.base}/extra-shifts/${id}/history`,{...options,params:{limit:LIMIT,offset}});
      const result=page<Event>(events.data,offset,r=>parseEvent(r,id));
      // Separate reads: recheck version before combining an offer and history.
      const last=await axios.get(`${ctx.base}/extra-shifts/${id}`,options),current=parseOffer(last.data?.request,ctx.officerId);
      if(current.id!==id||current.row_version!==initial.row_version||result.items.some(h=>h.new_version>current.row_version))
        throw new Error('Offer changed while history loaded. Return to the list and refresh before reviewing it.');
      return {offer:current,history:result};
    },v=>{if(!v.offer||!v.history)throw new Error('Missing offer/history.');setOffer(v.offer);setHistory(v.history);});
  },[run]);
  useLayoutEffect(()=>{navigation.setOptions({title:'My Extra Shift Availability',headerStyle:{backgroundColor:C.primary},headerTintColor:C.onPrimary});},[navigation]);
  useFocusEffect(useCallback(()=>{
    focused.current=true;const g=++generation.current;selectedFilter.current='ALL';listOffset.current=0;
    setLoading(false);setError('');loadList('ALL',0,g);
    return()=>{focused.current=false;++generation.current;++sequence.current;setList(null);setOffer(null);setHistory(null);setError('');};
  },[loadList]));
  return <View style={S.screen}><ScrollView contentContainerStyle={S.content}>
    <Text style={S.link}>{appTheme.branding.appName}</Text><Text style={S.title}>My Extra Shift Availability</Text>
    <Text style={S.muted}>Your offers only. Availability does not start duty, record attendance or guarantee an assignment.</Text>
    {mode==='LIST'&&<><ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{paddingVertical:16}}>
      {filters.map(f=><Pressable key={f} accessibilityRole="button" accessibilityState={{disabled:loading,selected:filter===f}}
        disabled={loading} onPress={()=>loadList(f,0,generation.current)}
        style={[S.button,{marginRight:8,marginBottom:0},filter!==f&&S.secondaryButton,loading&&S.disabledButton]}>
        <Text style={S.buttonText}>{f==='ALL'?'All':f.charAt(0)+f.slice(1).toLowerCase()}</Text></Pressable>)}
      </ScrollView><Button title="Refresh first page" disabled={loading} onPress={()=>loadList(selectedFilter.current,0,generation.current)}/></>}
    {loading&&<ActivityIndicator color={C.link} style={{marginVertical:16}}/>}{!!error&&<Text style={S.error}>{error}</Text>}
    {mode==='LIST'&&list&&<>
      <Text style={[S.muted,{marginBottom:12}]}>{list.items.length?`Showing ${list.offset+1}-${list.offset+list.items.length} of ${list.total}`:`0 displayed of ${list.total}`}</Text>
      {!list.items.length&&<Text style={S.body}>No offers in this result page.</Text>}
      {list.items.map(r=><View key={r.id}><OfferCard r={r}/><Button title="View offer and history" disabled={loading} onPress={()=>loadDetail(r.id,0,generation.current)}/></View>)}
      <Button title="Previous offers page" disabled={loading||list.offset===0} onPress={()=>loadList(selectedFilter.current,Math.max(0,list.offset-list.limit),generation.current)}/>
      <Button title="Next offers page" disabled={loading||!list.hasMore} onPress={()=>loadList(selectedFilter.current,list.offset+list.limit,generation.current)}/>
    </>}
    {mode==='DETAIL'&&offer&&history&&<><OfferCard r={offer} detail/>
      <Button title="Refresh offer and history" disabled={loading} onPress={()=>loadDetail(offer.id,0,generation.current)}/>
      <Text style={S.sectionTitle}>Recorded history</Text>
      <Text style={[S.muted,{marginBottom:12}]}>{history.items.length?`Showing ${history.offset+1}-${history.offset+history.items.length} of ${history.total}`:`0 displayed of ${history.total}`}</Text>
      {!history.items.length&&<Text style={S.body}>No recorded events in this page.</Text>}
      {history.items.map(h=><View key={h.id} style={S.card}><Text style={S.cardTitle}>{h.event_type.replace(/_/g,' ')}</Text>
        <Text style={S.muted}>Version {h.previous_version===null?'Created':h.previous_version} → {h.new_version}</Text>
        <Text style={S.body}>Reason: {h.reason}</Text><Text style={S.muted}>Recorded by: {h.acted_by_police_id}</Text>
        <Text style={S.muted}>{time(h.created_at,offer.timezone_name)} · {offer.timezone_name}</Text></View>)}
      <Button title="Previous history page" disabled={loading||history.offset===0} onPress={()=>loadDetail(offer.id,Math.max(0,history.offset-history.limit),generation.current)}/>
      <Button title="Next history page" disabled={loading||!history.hasMore} onPress={()=>loadDetail(offer.id,history.offset+history.limit,generation.current)}/>
    </>}
    {mode==='DETAIL'&&<Button title="Back to my offers" onPress={()=>loadList(selectedFilter.current,listOffset.current,generation.current)}/>}
    <Text style={S.notice}>Online viewing only. Offer submission and withdrawal controls are not enabled here yet. No attendance is recorded.</Text>
    <Button title="Back" onPress={()=>navigation.goBack()}/>
  </ScrollView></View>;
}
