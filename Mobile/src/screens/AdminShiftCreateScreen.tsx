import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// NEW FILE: Mobile/src/screens/AdminShiftCreateScreen.tsx
// Requires shiftCreationService.ts, appTheme.ts and tested roster endpoints.
// Register AdminShiftCreate; add an entry in the existing admin menu.
// Configured regions only. Local clocks are text, never phone instants.
// Resolve both endpoints, explicitly choose repeated-hour offsets, save review,
// then confirm immutable creation. No automatic POST/retry or assignment.
// Pending fields/results use UNENCRYPTED AsyncStorage through the service.
// ATTEMPTED is retained even after errors; configuration conflicts need review.
// Focus/session guards do not replace app-wide account-switch hardening.
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appTheme, appStyles, darkInputProps } from '../config/appTheme';
import {
  captureShiftCreationContext, assertShiftCreationContext, getPendingShiftCreation,
  prepareShiftCreation, submitShiftCreation, discardUnsentShiftCreation,
  finishConfirmedShiftCreation, ShiftCreationScopeError
} from '../services/shiftCreationService';
import type { ShiftCreationContext, ShiftRegion, PendingShiftCreation, ShiftCreationFields } from '../services/shiftCreationService';
const C = appTheme.colors;
interface Candidate { utc:string; isoWithOffset:string; offsetSeconds:number; offsetLabel:string; }
interface Resolution { status:'UNIQUE'|'NONEXISTENT'|'AMBIGUOUS'; candidates:Candidate[]; }
interface ReviewedClock {
  region:ShiftRegion; startLocal:string; endLocal:string;
  start:Resolution; end:Resolution; startChoice:number|null; endChoice:number|null;
}
interface Form { title:string; startLocal:string; endLocal:string; reason:string; division:string; location:string; notes:string; }
const EMPTY:Form={title:'',startLocal:'',endLocal:'',reason:'',division:'',location:'',notes:''};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REGION_KEYS=['region_id','region_version','country_code','country_name','region_code','region_name','timezone_name'] as const;
function checkedRegion(v:any):ShiftRegion {
  if(!v || typeof v.region_id!=='string' || !uuid.test(v.region_id) ||
    !Number.isInteger(v.region_version) || v.region_version<1 || v.region_version>2147483647 ||
    typeof v.country_code!=='string' || !/^[A-Z]{2}$/.test(v.country_code) ||
    ['country_name','region_code','region_name','timezone_name'].some(k=>typeof v[k]!=='string'||!v[k].trim())) {
    throw new Error('Invalid operating-region response. Do not substitute a phone timezone.');
  }
  return {region_id:v.region_id.toLowerCase(),region_version:v.region_version,
    country_code:v.country_code,country_name:v.country_name,region_code:v.region_code,
    region_name:v.region_name,timezone_name:v.timezone_name};
}
function localMinute(v:string) {
  if(!/^(20\d{2}|2100)-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return false;
  const d=new Date(`${v}:00.000Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,16)===v;
}
function checkedResolution(v:any,region:ShiftRegion,local:string):Resolution {
  const returned=checkedRegion(v?.region);
  if(REGION_KEYS.some(k=>returned[k]!==region[k]) || v.localDateTime!==local || !Array.isArray(v.candidates)) {
    throw new Error('Region configuration or clock changed. Reload and review before creation.');
  }
  const candidates:Candidate[]=v.candidates.map((raw:any)=>{
    if(!raw || typeof raw.offsetLabel!=='string' || !/^[+-]\d{2}:\d{2}$/.test(raw.offsetLabel) ||
      Number(raw.offsetLabel.slice(1,3))>23 || Number(raw.offsetLabel.slice(4))>59 ||
      raw.isoWithOffset!==`${local}:00${raw.offsetLabel}` || typeof raw.utc!=='string' ||
      !Number.isFinite(Date.parse(raw.utc)) || Date.parse(raw.utc)!==Date.parse(raw.isoWithOffset)) {
      throw new Error('Invalid regional time candidate. Do not guess an offset.');
    }
    const seconds=(Number(raw.offsetLabel.slice(1,3))*60+Number(raw.offsetLabel.slice(4)))*60*(raw.offsetLabel[0]==='-'?-1:1);
    if(raw.offsetSeconds!==seconds)throw new Error('Regional offset response is inconsistent.');
    return {utc:raw.utc,isoWithOffset:raw.isoWithOffset,offsetLabel:raw.offsetLabel,offsetSeconds:seconds};
  });
  const status=candidates.length===0?'NONEXISTENT':candidates.length===1?'UNIQUE':'AMBIGUOUS';
  if(v.status!==status || new Set(candidates.map(c=>c.utc)).size!==candidates.length)throw new Error('Unexpected regional resolution status.');
  return {status,candidates};
}
function Button({title,onPress,disabled=false,secondary=false}:{title:string;onPress:()=>void;disabled?:boolean;secondary?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed})=>[appStyles.button,secondary&&appStyles.secondaryButton,
      pressed&&!secondary&&!disabled&&appStyles.buttonPressed,disabled&&appStyles.disabledButton]}>
    <Text style={[appStyles.buttonText,disabled&&appStyles.disabledButtonText]}>{title}</Text>
  </Pressable>;
}
function Field({label,value,onChange,disabled,max,multiline=false}:{
  label:string;value:string;onChange:(v:string)=>void;disabled:boolean;max:number;multiline?:boolean;
}) {
  return <View><Text style={appStyles.label}>{label}</Text>
    <TextInput {...darkInputProps} accessibilityLabel={label} style={[appStyles.input,multiline&&appStyles.inputMultiline]}
      value={value} onChangeText={onChange} editable={!disabled} maxLength={max} multiline={multiline}
      autoCapitalize="none" autoCorrect={false}/>
  </View>;
}
function ClockChoices({label,resolution,choice,onChoose,disabled}:{
  label:string;resolution:Resolution;choice:number|null;onChoose:(n:number)=>void;disabled:boolean;
}) {
  return <View style={appStyles.card}>
    <Text style={appStyles.cardTitle}>{label}: {resolution.status}</Text>
    {resolution.status==='NONEXISTENT'&&<Text style={appStyles.error}>This clock does not exist. Edit it; it will not be moved automatically.</Text>}
    {resolution.status==='AMBIGUOUS'&&<Text style={appStyles.notice}>This clock occurs more than once. Explicitly select the intended offset and UTC instant.</Text>}
    {resolution.candidates.map((candidate,n)=><Button key={candidate.utc}
      title={`${choice===n?'Selected: ':'Choose: '}${candidate.offsetLabel}\nUTC ${candidate.utc}`}
      onPress={()=>onChoose(n)} disabled={disabled} secondary={choice!==n}/>)}
  </View>;
}
export default function AdminShiftCreateScreen({navigation}:any) {
  const [form,setForm]=useState<Form>({...EMPTY});
  const [regions,setRegions]=useState<ShiftRegion[]>([]);const [country,setCountry]=useState('');
  const [region,setRegion]=useState<ShiftRegion|null>(null);const [clock,setClock]=useState<ReviewedClock|null>(null);
  const [pending,setPending]=useState<PendingShiftCreation|null>(null);
  const [picker,setPicker]=useState<'country'|'region'|null>(null);
  const [busy,setBusy]=useState(false);const [ready,setReady]=useState(false);
  const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const focused=useRef(false);const generation=useRef(0);const busyRef=useRef(false);const confirming=useRef(false);
  const scope=useRef<ShiftCreationContext|null>(null);const pendingRef=useRef<PendingShiftCreation|null>(null);
  pendingRef.current=pending;
  const current=(g:number)=>focused.current&&generation.current===g;
  function clear() {
    scope.current=null;pendingRef.current=null;setPending(null);setRegions([]);setCountry('');setRegion(null);
    setClock(null);setPicker(null);setForm({...EMPTY});setReady(false);setNotice('');
  }
  async function errorMessage(e:any,c:ShiftCreationContext|null) {
    if(c){try{await assertShiftCreationContext(c);}catch{return 'Officer session/backend changed. Reopen the correct account. Saved requests remain in their original scope.';}}
    return e?.response?.status===401?'Officer session rejected. Sign in again.':
      e?.response?.status===403?'Admin access required.':e?.response?.data?.message||e?.message||'Operation not confirmed.';
  }
  const load=useCallback(async(g:number)=>{
    if(!focused.current||generation.current!==g||busyRef.current)return;
    busyRef.current=true;setBusy(true);setError('');clear();
    let c:ShiftCreationContext|null=null;
    try {
      c=await captureShiftCreationContext();
      const api=axios.create({baseURL:c.apiBaseUrl,timeout:15000,headers:{Authorization:`Bearer ${c.token}`}});
      // Server authorization before displaying pending admin request fields.
      await api.get('/roster/shifts',{params:{limit:1,offset:0}});
      const [config,list,saved]=await Promise.all([api.get('/roster/config'),api.get('/roster/regions'),getPendingShiftCreation(c)]);
      if(!Array.isArray(list.data))throw new Error('Invalid configured-region list.');
      const available:ShiftRegion[]=list.data.map(checkedRegion);
      if(new Set(available.map(r=>r.region_id)).size!==available.length)throw new Error('Duplicate region references.');
      const preferred=config.data?.defaultRegion?checkedRegion(config.data.defaultRegion):null;
      const selected=preferred?available.find(r=>r.region_id===preferred.region_id)||null:null;
      await assertShiftCreationContext(c);if(!current(g))return;
      scope.current=c;setRegions(available);setRegion(selected);setCountry(selected?.country_code||'');
      pendingRef.current=saved;setPending(saved);setReady(true);
      if(!selected)setNotice('No usable default region. Explicitly select a configured country and operating region.');
      if(!available.length)setNotice('No active configured operating regions. Ask an administrator to review configuration.');
    }catch(e:any){const message=await errorMessage(e,c);if(current(g)){clear();setError(message);}}
    finally{busyRef.current=false;if(current(g))setBusy(false);}
  },[]);
  useFocusEffect(useCallback(()=>{
    focused.current=true;const g=++generation.current;
    let waiting:ReturnType<typeof setInterval>|undefined;
    if(busyRef.current){
      setBusy(true);
      // Wait for a previous focus's operation to finish; never retry a POST.
      waiting=setInterval(()=>{
        if(focused.current&&generation.current===g&&!busyRef.current){
          if(waiting)clearInterval(waiting);void load(g);
        }
      },200);
    }else{void load(g);}
    return ()=>{if(waiting)clearInterval(waiting);focused.current=false;++generation.current;clear();};
  },[load]));
  useLayoutEffect(()=>{navigation.setOptions({title:'Create Shift',headerStyle:{backgroundColor:C.primary},headerTintColor:C.onPrimary});},[navigation]);
  async function run(work:(c:ShiftCreationContext,g:number)=>Promise<void>) {
    if(!focused.current||busyRef.current||confirming.current||!ready||!scope.current)return;
    const g=generation.current;const c={...scope.current};busyRef.current=true;setBusy(true);setError('');setNotice('');
    try{await assertShiftCreationContext(c);await work(c,g);}
    catch(e:any){
      const message=await errorMessage(e,c);let changed=false;
      try{await assertShiftCreationContext(c);}catch{changed=true;}
      const status=e?.response?.status||e?.httpStatus;
      if(current(g)){
        if(changed||e instanceof ShiftCreationScopeError||status===401||status===403)clear();
        setError(message);
      }
    }finally{busyRef.current=false;if(current(g))setBusy(false);}
  }
  function change(key:keyof Form,value:string) {
    if(busyRef.current||confirming.current||pendingRef.current)return;
    setForm(f=>({...f,[key]:value}));setClock(null);setError('');
  }
  function chooseRegion(r:ShiftRegion) {
    if(busyRef.current||confirming.current||pendingRef.current)return;
    setRegion(r);setCountry(r.country_code);setClock(null);setPicker(null);setError('');
  }
  async function resolveClock() {
    const r=region;const start=form.startLocal.trim();const end=form.endLocal.trim();
    if(!r||!localMinute(start)||!localMinute(end)){setError('Choose a region and enter real start/end clocks as YYYY-MM-DDTHH:mm, years 2000-2100.');return;}
    await run(async(c,g)=>{
      setClock(null);
      const api=axios.create({baseURL:c.apiBaseUrl,timeout:15000,headers:{Authorization:`Bearer ${c.token}`}});
      const body=(localDateTime:string)=>({operatingRegionId:r.region_id,regionVersion:r.region_version,localDateTime});
      const [a,b]=await Promise.all([api.post('/roster/resolve-local-time',body(start)),api.post('/roster/resolve-local-time',body(end))]);
      const first=checkedResolution(a.data,r,start);const last=checkedResolution(b.data,r,end);
      await assertShiftCreationContext(c);if(!current(g))return;
      setClock({region:r,startLocal:start,endLocal:end,start:first,end:last,
        startChoice:first.status==='UNIQUE'?0:null,endChoice:last.status==='UNIQUE'?0:null});
    });
  }
  function chooseClock(which:'start'|'end',n:number) {
    if(busyRef.current||confirming.current||pendingRef.current)return;
    setClock(v=>v?{...v,[which==='start'?'startChoice':'endChoice']:n}:null);
  }
  async function saveReview() {
    const reviewed=clock;
    if(!reviewed||reviewed.startChoice===null||reviewed.endChoice===null){setError('Resolve both clocks and choose any repeated-hour alternatives.');return;}
    const start=reviewed.start.candidates[reviewed.startChoice];const end=reviewed.end.candidates[reviewed.endChoice];
    if(!start||!end||Date.parse(end.utc)<=Date.parse(start.utc)){setError('End must be after start as an absolute instant. Review the offset choices.');return;}
    const fields:ShiftCreationFields={title:form.title,operatingRegionId:reviewed.region.region_id,
      regionVersion:reviewed.region.region_version,startsAt:start.isoWithOffset,endsAt:end.isoWithOffset,
      creationReason:form.reason,division:form.division||null,locationText:form.location||null,notes:form.notes||null};
    await run(async(c,g)=>{
      const saved=await prepareShiftCreation(c,fields,{region:reviewed.region,startLocal:reviewed.startLocal,endLocal:reviewed.endLocal});
      await assertShiftCreationContext(c);if(!current(g))return;
      pendingRef.current=saved;setPending(saved);setClock(null);setNotice('Request saved, not sent. Review it below, then confirm creation.');
    });
  }
  function confirmAction(kind:'send'|'discard'|'finish') {
    const p=pendingRef.current;const c=scope.current;
    if(!p||!c||!ready||busyRef.current||confirming.current||!focused.current)return;
    if(kind==='discard'&&p.phase!=='UNSENT')return;
    if(kind==='finish'&&p.phase!=='CONFIRMED')return;
    if(kind==='send'&&p.phase==='CONFIRMED')return;
    const g=generation.current;const context={...c};confirming.current=true;
    const title=kind==='send'?(p.phase==='ATTEMPTED'?'Retry original creation?':'Create this shift?'):
      kind==='discard'?'Discard never-sent request?':'Acknowledge saved creation?';
    const message=kind==='send'?`${p.fields.title}\n${p.review.region.timezone_name}\n${p.fields.startsAt} to ${p.fields.endsAt}\n\n${p.phase==='ATTEMPTED'?'The earlier attempt may already have succeeded. This sends only the original reference and unchanged fields.':'Creates a scheduled shift, not an officer assignment or attendance record.'}`:
      kind==='discard'?'Deletes only the matching never-attempted local request. It does not delete a shift.':
      'The saved result is the original creation snapshot, not current status. Acknowledge it and open the roster to review current state. This does not delete the shift.';
    Alert.alert(title,message,[
      {text:'Cancel',style:'cancel',onPress:()=>{confirming.current=false;}},
      {text:kind==='send'?'Confirm':kind==='discard'?'Discard':'Open roster',style:kind==='discard'?'destructive':'default',onPress:()=>{
        confirming.current=false;
        if(!current(g)||pendingRef.current?.submissionId!==p.submissionId||scope.current?.token!==context.token)return;
        void run(async(active,activeGeneration)=>{
          if(active.token!==context.token||active.officerId!==context.officerId||active.apiBaseUrl!==context.apiBaseUrl)throw new ShiftCreationScopeError('Session changed.');
          if(kind==='send'){
            try{
              const saved=await submitShiftCreation(active,p.submissionId);
              if(current(activeGeneration)){pendingRef.current=saved;setPending(saved);setNotice('Creation confirmed. Review the saved result before acknowledging.');}
            }catch(e){
              // Reload durable phase, not an old UNSENT discard button, after POST.
              try{const saved=await getPendingShiftCreation(active);
                if(current(activeGeneration)){pendingRef.current=saved;setPending(saved);}
              }catch{if(current(activeGeneration))clear();}
              throw e;
            }
          }else if(kind==='discard'){
            await discardUnsentShiftCreation(active,p.submissionId);
            if(current(activeGeneration)){pendingRef.current=null;setPending(null);setClock(null);setForm({...EMPTY});setNotice('Never-sent local request discarded. No shift deleted.');}
          }else{
            await finishConfirmedShiftCreation(active,p.submissionId);
            if(current(activeGeneration)){pendingRef.current=null;setPending(null);returnToExistingOrNavigate(navigation, 'AdminRoster');}
          }
        });
      }}
    ],{cancelable:false});
  }
  const editable=ready&&!busy&&!pending;
  const countries=Array.from(new Map(regions.map(r=>[r.country_code,r.country_name])).entries());
  const options=picker==='country'?countries.map(([code,name])=>({key:code,label:`${name} (${code})`,choose:()=>{
    if(busyRef.current||confirming.current||pendingRef.current)return;
    setCountry(code);setRegion(null);setClock(null);setPicker(null);setError('');
  }})):regions.filter(r=>r.country_code===country).map(r=>({key:r.region_id,label:`${r.region_name}\n${r.timezone_name}`,choose:()=>chooseRegion(r)}));
  const clocksChosen=!!clock&&clock.startChoice!==null&&clock.endChoice!==null;
  return <View style={appStyles.screen}>
    <ScrollView contentContainerStyle={appStyles.content} keyboardShouldPersistTaps="handled">
      <Text style={appStyles.title}>Create a scheduled shift</Text>
      <Text style={appStyles.muted}>Use the operating region's clock, not the phone timezone. This does not assign officers or prove attendance.</Text>
      <Text style={appStyles.notice}>Saved requests/results are unencrypted on this device. Use demonstration data only until device-storage protections are addressed.</Text>
      {busy&&<ActivityIndicator color={C.link} size="large"/>}
      {!!error&&<Text style={appStyles.error}>{error}</Text>}
      {!!notice&&<Text style={appStyles.notice}>{notice}</Text>}
      {!ready&&!busy&&<Button title="Reload configuration and saved request" onPress={()=>{void load(generation.current);}}/>}
      {ready&&!pending&&<>
        <Text style={appStyles.sectionTitle}>Operating location</Text>
        <Button title={country?`Country: ${countries.find(([code])=>code===country)?.[1]||country}`:'Choose configured country'}
          disabled={!editable||!countries.length} secondary onPress={()=>{if(!confirming.current&&!busyRef.current)setPicker('country');}}/>
        <Button title={region?`Region: ${region.region_name}`:'Choose operating region'}
          disabled={!editable||!country} secondary onPress={()=>{if(!confirming.current&&!busyRef.current)setPicker('region');}}/>
        {region&&<Text style={appStyles.value}>Timezone: {region.timezone_name} | reviewed configuration version {region.region_version}</Text>}
        <Field label="Shift title (3-200 characters)" value={form.title} onChange={v=>change('title',v)} disabled={!editable} max={200}/>
        <Text style={appStyles.muted}>Enter each regional clock as YYYY-MM-DDTHH:mm, e.g. 2026-10-08T08:00. No timezone suffix or automatic phone conversion. Years 2000-2100.</Text>
        <Field label="Start — regional clock" value={form.startLocal} onChange={v=>change('startLocal',v)} disabled={!editable} max={16}/>
        <Field label="End — regional clock" value={form.endLocal} onChange={v=>change('endLocal',v)} disabled={!editable} max={16}/>
        <Field label="Creation reason (at least 5 characters)" value={form.reason} onChange={v=>change('reason',v)} disabled={!editable} max={2000} multiline/>
        <Field label="Division (optional)" value={form.division} onChange={v=>change('division',v)} disabled={!editable} max={200}/>
        <Field label="Location (optional)" value={form.location} onChange={v=>change('location',v)} disabled={!editable} max={500}/>
        <Field label="Instructions (optional)" value={form.notes} onChange={v=>change('notes',v)} disabled={!editable} max={5000} multiline/>
        <Button title="Resolve both regional clocks" onPress={()=>{void resolveClock();}} disabled={!editable||!region}/>
        {clock&&<>
          <ClockChoices label={`Start ${clock.startLocal}`} resolution={clock.start} choice={clock.startChoice} disabled={!editable} onChoose={n=>chooseClock('start',n)}/>
          <ClockChoices label={`End ${clock.endLocal}`} resolution={clock.end} choice={clock.endChoice} disabled={!editable} onChoose={n=>chooseClock('end',n)}/>
          <Button title="Save reviewed request — do not send yet" onPress={()=>{void saveReview();}} disabled={!editable||!clocksChosen}/>
        </>}
      </>}
      {ready&&pending&&<View style={appStyles.card}>
        <Text style={appStyles.cardTitle}>{pending.fields.title}</Text>
        <Text selectable style={appStyles.muted}>Creation reference: {pending.submissionId}</Text>
        <Text style={appStyles.value}>Local phase: {pending.phase} | attempts: {pending.attempts}</Text>
        <Text style={appStyles.value}>{pending.review.region.country_name} / {pending.review.region.region_name}</Text>
        <Text style={appStyles.value}>Timezone: {pending.review.region.timezone_name} | configuration version {pending.fields.regionVersion}</Text>
        <Text style={appStyles.value}>Start: {pending.fields.startsAt}{'\n'}UTC: {new Date(pending.fields.startsAt).toISOString()}</Text>
        <Text style={appStyles.value}>End: {pending.fields.endsAt}{'\n'}UTC: {new Date(pending.fields.endsAt).toISOString()}</Text>
        <Text style={appStyles.value}>Reason: {pending.fields.creationReason}</Text>
        <Text style={appStyles.value}>Division: {pending.fields.division||'Not provided'}{'\n'}Location: {pending.fields.locationText||'Not provided'}{'\n'}Instructions: {pending.fields.notes||'Not provided'}</Text>
        {pending.phase==='ATTEMPTED'&&<Text style={appStyles.notice}>An earlier attempt may already have created this shift. Fields/reference are frozen. Retry only this original request; configuration conflicts require administrator review.</Text>}
        {pending.phase==='CONFIRMED'&&pending.result?<>
          <Text selectable style={appStyles.success}>Creation confirmed. Shift reference: {pending.result.id}</Text>
          <Text style={appStyles.notice}>Original creation snapshot: SCHEDULED, version 1. Current roster state may have changed. No officers were assigned by this form.</Text>
          <Button title="Acknowledge result and open roster" disabled={busy} onPress={()=>confirmAction('finish')}/>
        </>:<Button title={pending.phase==='ATTEMPTED'?'Review and retry original request':'Review and confirm creation'} disabled={busy} onPress={()=>confirmAction('send')}/>}
        {pending.phase==='UNSENT'&&<Button title="Discard never-sent local request" secondary disabled={busy} onPress={()=>confirmAction('discard')}/>}
      </View>}
      {ready&&<Button title="Reload configuration and saved request" secondary disabled={busy} onPress={()=>{
        if(confirming.current||busyRef.current)return;
        Alert.alert('Reload this screen?','Unprepared form entries will be cleared. Saved creation requests are retained.',[
          {text:'Cancel',style:'cancel'},{text:'Reload',onPress:()=>{void load(generation.current);}}
        ]);
      }}/>} 
    </ScrollView>
    <Modal visible={picker!==null} transparent animationType="fade" onRequestClose={()=>setPicker(null)}>
      <View style={appStyles.modalBackdrop}><View style={appStyles.modalCard}>
        <Text style={appStyles.cardTitle}>{picker==='country'?'Configured countries':'Operating regions'}</Text>
        <ScrollView>{options.map(option=><Button key={option.key} title={option.label} secondary disabled={busy||!!pending} onPress={option.choose}/>)}</ScrollView>
        <Button title="Close" secondary onPress={()=>setPicker(null)}/>
      </View></View>
    </Modal>
  </View>;
}

