// COMPLETE REPLACEMENT: Mobile/src/screens/AdminRosterScreen.tsx
// Requires appTheme.ts and tested GET /api/v1/roster/shifts endpoints.
// Register AdminRoster. View + versioned assign/revoke/cancel controls.
// Shift creation form pending. No automatic mutation retries.
// Backend enforces ADMIN; no role or credential changes, no attendance claims.
// No local roster cache. Captured officer token, focus/response guards.
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { appConfig } from '../config/appConfig';
import { appTheme, appStyles, darkInputProps } from '../config/appTheme';
import { readSecureSession } from '../services/secureSessionStorage';
const C = appTheme.colors;
const LIMIT = 30;
type StatusFilter = '' | 'SCHEDULED' | 'CANCELLED';
interface Page { items: any[]; total: number; limit: number; offset: number; hasMore: boolean; }
interface Context { token: string; officerId: string; base: string; }
interface ActionDraft {
  kind:'assign'|'revoke'|'cancel';shiftId:string;version:number;title:string;
  context:Context;officerId:string;assignmentId:string;targetLabel:string;reason:string;blocked:boolean;
}
function page(v: any): Page {
  if (!v || !Array.isArray(v.items) || !Number.isSafeInteger(v.total) || v.total < 0 ||
    !Number.isInteger(v.limit) || v.limit < 1 || !Number.isInteger(v.offset) || v.offset < 0 ||
    typeof v.hasMore !== 'boolean' || v.items.length > v.limit ||
    v.hasMore !== (v.offset + v.items.length < v.total)) throw new Error('Invalid roster pagination.');
  return { items: v.items, total: v.total, limit: v.limit, offset: v.offset, hasMore: v.hasMore };
}
function checkShift(s: any) {
  if (!s || typeof s.id !== 'string' || typeof s.title !== 'string' ||
    !['SCHEDULED','CANCELLED'].includes(s.status) || !Number.isInteger(s.row_version) || s.row_version < 1 ||
    typeof s.timezone_name !== 'string' || !Number.isFinite(Date.parse(s.starts_at)) || !Number.isFinite(Date.parse(s.ends_at))) {
    throw new Error('Invalid shift response.');
  }
}
function time(v: string, zone: string) {
  const d = new Date(v);
  if (!Number.isFinite(d.getTime())) return 'Not available';
  try { return new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: 'short',
    day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d); }
  catch { return `${d.toISOString()} (UTC; regional display unavailable)`; }
}
function range(p: Page) { return p.items.length ? `${p.offset+1}-${p.offset+p.items.length} of ${p.total}` : `0 displayed of ${p.total}`; }
class ScopeError extends Error {}
async function capture(): Promise<Context> {
  const session = await readSecureSession('officer');
  const profile = session?.profile as {id?: string} | undefined;
  if (!session?.token || !profile?.id) throw new ScopeError('Officer login required.');
  return { token: session.token, officerId: profile.id, base: appConfig.apiBaseUrl.replace(/\/+$/, '') };
}
async function checkScope(c: Context) {
  const now = await capture();
  if (now.token !== c.token || now.officerId !== c.officerId || now.base !== c.base) throw new ScopeError('Officer session/backend changed. Reopen the admin area.');
}
function client(c: Context) { return axios.create({ baseURL: c.base, timeout: 15000, headers: {Authorization: `Bearer ${c.token}`} }); }
function Action({title,onPress,disabled=false,secondary=false}: {title:string;onPress:()=>void;disabled?:boolean;secondary?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
    style={({pressed}) => [appStyles.button, secondary && appStyles.secondaryButton,
      pressed && !secondary && !disabled && appStyles.buttonPressed, disabled && appStyles.disabledButton]}>
    <Text style={[appStyles.buttonText,disabled && appStyles.disabledButtonText]}>{title}</Text>
  </Pressable>;
}
export default function AdminRosterScreen({navigation}: any) {
  const [query,setQuery]=useState('');const [status,setStatus]=useState<StatusFilter>('');
  const [list,setList]=useState<Page|null>(null);const [selected,setSelected]=useState<string|null>(null);
  const [detail,setDetail]=useState<any>(null);const [history,setHistory]=useState<Page|null>(null);
  const [loading,setLoading]=useState(false);const [errorText,setErrorText]=useState('');
  const [edit,setEdit]=useState<ActionDraft|null>(null);const [saving,setSaving]=useState(false);
  const [staffQuery,setStaffQuery]=useState('');const [staffPage,setStaffPage]=useState<Page|null>(null);
  const [staffLoading,setStaffLoading]=useState(false);const [actionNotice,setActionNotice]=useState('');
  const editRef=useRef<ActionDraft|null>(null);editRef.current=edit;
  const savingRef=useRef(false);const confirming=useRef(false);const staffSequence=useRef(0);
  const busy=loading||saving||staffLoading;
  const focus=useRef(false);const generation=useRef(0);const sequence=useRef(0);const scope=useRef<Context|null>(null);
  const request=useRef<{q:string;status:StatusFilter;offset:number}>({q:'',status:'',offset:0});
  const current=(g:number,n:number)=>focus.current&&generation.current===g&&sequence.current===n;
  function clearData(){setList(null);setDetail(null);setHistory(null);scope.current=null;
    editRef.current=null;setEdit(null);setStaffPage(null);setStaffQuery('');setStaffLoading(false);++staffSequence.current;}
  function showError(e:any){
    clearData();const code=e?.response?.status;
    if(code===401||code===403||e instanceof ScopeError){
      setSelected(null);setQuery('');setStatus('');request.current={q:'',status:'',offset:0};
    }
    setErrorText(code===401?'Officer session rejected. Sign in again.':code===403?'Admin access required.':e?.response?.data?.message||e?.message||'Could not load roster.');
  }
  const loadList=useCallback(async(q:string,filter:StatusFilter,offset:number,g:number)=>{
    if(!focus.current||generation.current!==g||savingRef.current||editRef.current)return;
    const n=++sequence.current;setLoading(true);setErrorText('');setActionNotice('');clearData();setSelected(null);
    try{
      const c=await capture();const response=await client(c).get('/roster/shifts',{params:{q:q.trim(),status:filter||undefined,limit:LIMIT,offset}});
      const p=page(response.data);p.items.forEach(checkShift);await checkScope(c);
      if(!focus.current||generation.current!==g||sequence.current!==n)return;
      scope.current=c;request.current={q:q.trim(),status:filter,offset:p.offset};setList(p);
    }catch(e:any){if(focus.current&&generation.current===g&&sequence.current===n)showError(e);}
    finally{if(focus.current&&generation.current===g&&sequence.current===n)setLoading(false);}
  },[]);
  async function loadDetail(id:string,offset:number,g:number,afterSave=false){
    if(!focus.current||generation.current!==g||(!afterSave&&(savingRef.current||editRef.current)))return;
    const n=++sequence.current;setSelected(id);setDetail(null);setHistory(null);setLoading(true);setErrorText('');
    try{
      const c=scope.current||await capture();await checkScope(c);const api=client(c);
      let found:any=null;let events:Page|null=null;
      for(let attempt=0;attempt<2;attempt++){
        const first=(await api.get(`/roster/shifts/${id}`)).data;checkShift(first?.shift);
        const h=page((await api.get(`/roster/shifts/${id}/history`,{params:{limit:LIMIT,offset}})).data);
        const last=(await api.get(`/roster/shifts/${id}`)).data;checkShift(last?.shift);
        if(first.shift.id!==id||last.shift.id!==id||!Array.isArray(last.assignments))throw new Error('Unexpected shift detail.');
        if(first.shift.row_version!==last.shift.row_version)continue;
        found=last;events=h;break;
      }
      if(!found||!events)throw new Error('Shift changed during loading. Refresh and review.');
      await checkScope(c);if(!current(g,n))return;
      scope.current=c;setDetail(found);setHistory(events);
    }catch(e:any){if(current(g,n))showError(e);}
    finally{if(current(g,n))setLoading(false);}
  }
  useLayoutEffect(()=>{navigation.setOptions({title:selected?'Shift Details':'Shift Roster',
    headerStyle:{backgroundColor:C.primary},headerTintColor:C.onPrimary});},[navigation,selected]);
  useFocusEffect(useCallback(()=>{
    focus.current=true;const g=++generation.current;clearData();setSelected(null);setQuery('');setStatus('');setErrorText('');
    confirming.current=false;setActionNotice('');setLoading(false);setSaving(savingRef.current);
    if(!savingRef.current)void loadList('','',0,g);
    else setActionNotice('An earlier action is completing. Refresh when it finishes.');
    return()=>{focus.current=false;++generation.current;++sequence.current;clearData();setSelected(null);setQuery('');setStatus('');setErrorText('');confirming.current=false;setActionNotice('');};
  },[loadList]));
  function refresh(){if(busy||editRef.current||savingRef.current||confirming.current)return;if(selected)void loadDetail(selected,0,generation.current);
    else void loadList(request.current.q,request.current.status,request.current.offset,generation.current);}
  function openAction(kind:ActionDraft['kind'],a?:any){
    if(!detail||!scope.current||busy||editRef.current||savingRef.current||detail.shift.status!=='SCHEDULED')return;
    if(kind==='revoke'&&(!a||a.revoked_at))return;
    const d:ActionDraft={kind,shiftId:detail.shift.id,version:detail.shift.row_version,title:detail.shift.title,
      context:{...scope.current},officerId:'',assignmentId:a?.id||'',
      targetLabel:a?`${a.police_id} — ${`${a.first_name||''} ${a.last_name||''}`.trim()}`:'',reason:'',blocked:false};
    editRef.current=d;setEdit(d);setStaffPage(null);setStaffQuery('');setActionNotice('');
  }
  function closeAction(){if(savingRef.current||confirming.current)return;editRef.current=null;setEdit(null);setStaffPage(null);setStaffLoading(false);++staffSequence.current;}
  async function loadStaff(offset:number){
    const d=editRef.current;
    if(!d||d.kind!=='assign'||d.blocked||savingRef.current||staffLoading)return;
    const g=generation.current;const n=++staffSequence.current;const q=staffQuery.trim();
    setStaffLoading(true);setStaffPage(null);
    try{
      await checkScope(d.context);const p=page((await client(d.context).get('/staff',{params:{q,limit:LIMIT,offset}})).data);
      if(p.items.some(o=>typeof o.id!=='string'||typeof o.police_id!=='string'||Object.prototype.hasOwnProperty.call(o,'password_hash')))throw new Error('Invalid/restricted staff response.');
      await checkScope(d.context);
      if(focus.current&&generation.current===g&&staffSequence.current===n&&editRef.current?.shiftId===d.shiftId)setStaffPage(p);
    }catch(e:any){
      if(!focus.current||generation.current!==g||staffSequence.current!==n)return;
      if(e instanceof ScopeError||e?.response?.status===401||e?.response?.status===403)showError(e);
      else{setStaffPage(null);Alert.alert('Staff lookup failed',e?.response?.data?.message||e?.message||'Refresh lookup.');}
    }finally{if(focus.current&&generation.current===g&&staffSequence.current===n)setStaffLoading(false);}
  }
  function confirmAction(){
    const d=editRef.current;
    if(!d||d.blocked||busy||savingRef.current||confirming.current)return;
    const reason=d.reason.trim();
    if(reason.length<5||reason.length>2000){Alert.alert('Reason required','Enter an actual reason of 5-2000 characters.');return;}
    if(d.kind==='assign'&&!d.officerId){Alert.alert('Officer required','Select an officer from staff results.');return;}
    const frozen:ActionDraft={...d,context:{...d.context},reason};const g=generation.current;
    confirming.current=true;
    Alert.alert(d.kind==='cancel'?'Cancel this shift?':d.kind==='revoke'?'Revoke assignment?':'Assign selected officer?',
      d.kind==='cancel'?'All active assignments will be revoked together. Records/history remain.':
      d.kind==='revoke'?'This roster period is revoked; original details remain archived.':
      `Assign ${d.targetLabel}? Overlapping active periods will be blocked.`,[
      {text:'Keep / Cancel',style:'cancel',onPress:()=>{confirming.current=false;}},
      {text:'Confirm',style:d.kind==='assign'?'default':'destructive',onPress:()=>{
        confirming.current=false;if(focus.current&&generation.current===g&&editRef.current)void writeAction(frozen,g);
      }}],{cancelable:false});
  }
  async function writeAction(d:ActionDraft,g:number){
    if(!focus.current||generation.current!==g||savingRef.current)return;
    savingRef.current=true;setSaving(true);setActionNotice('');
    try{
      await checkScope(d.context);if(!focus.current||generation.current!==g)return;
      const api=client(d.context);let result:any;
      if(d.kind==='assign')result=(await api.post(`/roster/shifts/${d.shiftId}/assignments`,
        {officerId:d.officerId,expectedVersion:d.version,assignmentReason:d.reason})).data;
      else if(d.kind==='revoke')result=(await api.post(`/roster/shifts/${d.shiftId}/assignments/${d.assignmentId}/revoke`,
        {expectedVersion:d.version,revocationReason:d.reason})).data;
      else result=(await api.post(`/roster/shifts/${d.shiftId}/cancel`,
        {expectedVersion:d.version,cancellationReason:d.reason})).data;
      const version=d.kind==='cancel'?result?.shift?.row_version:result?.row_version;
      if(version!==d.version+1||(d.kind==='cancel'&&result?.shift?.status!=='CANCELLED'))throw new Error('Unexpected action response. Refresh records before retrying.');
      await checkScope(d.context);if(!focus.current||generation.current!==g)return;
      editRef.current=null;setEdit(null);setStaffPage(null);scope.current=d.context;
      await loadDetail(d.shiftId,0,g,true);
      if(focus.current&&generation.current===g)setActionNotice('Server confirmed the action. Current records were requested; check any refresh error before another change.');
    }catch(e:any){
      if(!focus.current||generation.current!==g)return;
      let same=true;try{await checkScope(d.context);}catch{same=false;}
      if(!focus.current||generation.current!==g)return;
      const code=e?.response?.status;
      if(!same||code===401||code===403||code===404){
        clearData();setSelected(null);setQuery('');setStatus('');
        setErrorText(!same?'Officer session changed. Old action data was not reused.':e?.response?.data?.message||'Roster access is unavailable.');
      }else if(code===400){
        Alert.alert('Check action fields',e?.response?.data?.message||'Review officer selection, version and reason.');
      }else{
        setEdit(previous=>previous?{...previous,blocked:true}:previous);
        Alert.alert(code===409?'Action blocked':'Action not confirmed',
          (e?.response?.data?.message||e?.message||'No successful action was confirmed.')+
          '\nCancel this draft, refresh assignments/history, and review before another attempt.');
      }
    }finally{savingRef.current=false;if(focus.current)setSaving(false);}
  }
  const filters:{title:string;value:StatusFilter}[]=[{title:'All Shifts',value:''},{title:'Scheduled',value:'SCHEDULED'},{title:'Cancelled',value:'CANCELLED'}];
  return(
    <View style={appStyles.screen}>
      <ScrollView contentContainerStyle={appStyles.content} keyboardShouldPersistTaps="handled">
        <Text style={appStyles.link}>{appTheme.branding.appName}</Text>
        <Text style={appStyles.title}>{selected?'Shift Details':'Shift Roster'}</Text>
        {!!errorText&&<Text style={appStyles.error}>{errorText}</Text>}
        {!!actionNotice&&<Text style={appStyles.success}>{actionNotice}</Text>}
        <Action title={loading?'Loading...':'Refresh'} onPress={refresh} disabled={busy||edit!==null} secondary/>
        {loading&&<ActivityIndicator color={C.link} style={appStyles.spacer}/>}
        {!selected&&<>
          <Text style={appStyles.label}>Title, Division or Location</Text>
          <TextInput {...darkInputProps} style={appStyles.input} value={query} onChangeText={setQuery} maxLength={200} editable={!busy&&edit===null} placeholder="Search roster"/>
          <Action title="Search Shifts" disabled={busy||edit!==null} onPress={()=>{void loadList(query,status,0,generation.current);}}/>
          <View style={{flexDirection:'row',flexWrap:'wrap'}}>
            {filters.map(f=><Pressable key={f.title} accessibilityRole="button" accessibilityState={{disabled:busy||edit!==null,selected:status===f.value}}
              disabled={busy||edit!==null} onPress={()=>{setStatus(f.value);void loadList(query,f.value,0,generation.current);}}
              style={[appStyles.badge,{marginRight:8,backgroundColor:status===f.value?C.primary:C.input}]}>
              <Text style={appStyles.badgeText}>{f.title}</Text>
            </Pressable>)}
          </View>
          {list&&<>
            <Text style={[appStyles.muted,{marginVertical:12}]}>Showing {range(list)} · Applied search: {request.current.q||'All titles'} · Status: {request.current.status||'All'}</Text>
            {!list.items.length&&<Text style={appStyles.body}>No shifts in this result page.</Text>}
            {list.items.map(s=><View key={s.id} style={appStyles.card}>
              <Text style={appStyles.cardTitle}>{s.title}</Text>
              <View style={appStyles.badge}><Text style={appStyles.badgeText}>{s.status}</Text></View>
              <Text style={appStyles.muted}>{s.country_name} · {s.region_name}</Text>
              <Text style={appStyles.muted}>Timezone: {s.timezone_name}</Text>
              <Text style={appStyles.body}>Start: {time(s.starts_at,s.timezone_name)}</Text>
              <Text style={appStyles.body}>End: {time(s.ends_at,s.timezone_name)}</Text>
              <Text style={appStyles.body}>Unrevoked assignments: {s.active_assignment_count}</Text>
              <View style={appStyles.spacer}/><Action title="Open Shift" disabled={busy||edit!==null} onPress={()=>{void loadDetail(s.id,0,generation.current);}}/>
            </View>)}
            <Action title="Previous Roster Page" secondary disabled={busy||edit!==null||list.offset===0} onPress={()=>{void loadList(request.current.q,request.current.status,Math.max(0,list.offset-list.limit),generation.current);}}/>
            <Action title="Next Roster Page" secondary disabled={busy||edit!==null||!list.hasMore} onPress={()=>{void loadList(request.current.q,request.current.status,list.offset+list.limit,generation.current);}}/>
          </>}
        </>}
        {selected&&<Action title="Back to Roster List" secondary disabled={busy||edit!==null}
          onPress={()=>{void loadList(request.current.q,request.current.status,request.current.offset,generation.current);}}/>}
        {detail&&<>
          <View style={appStyles.card}>
            <Text style={appStyles.cardTitle}>{detail.shift.title}</Text>
            <Text style={appStyles.body}>Status: {detail.shift.status}</Text>
            <Text style={appStyles.muted}>Reviewed version: {detail.shift.row_version}</Text>
            <Text style={appStyles.muted}>{detail.shift.country_name} · {detail.shift.region_name}</Text>
            <Text style={appStyles.muted}>Operational timezone: {detail.shift.timezone_name}</Text>
            <Text style={appStyles.body}>Start: {time(detail.shift.starts_at,detail.shift.timezone_name)}</Text>
            <Text style={appStyles.body}>End: {time(detail.shift.ends_at,detail.shift.timezone_name)}</Text>
            <Text style={appStyles.body}>Division: {detail.shift.division||'Not set'}</Text>
            <Text style={appStyles.body}>Location: {detail.shift.location_text||'Not set'}</Text>
            <Text style={appStyles.body}>Instructions: {detail.shift.notes||'None recorded'}</Text>
            {!!detail.shift.cancellation_reason&&<Text style={appStyles.notice}>Cancellation reason: {detail.shift.cancellation_reason}</Text>}
          </View>
          <Action title="Assign Officer" onPress={()=>openAction('assign')} disabled={busy||edit!==null||detail.shift.status!=='SCHEDULED'}/>
          <Action title="Cancel Shift / Revoke Active Assignments" onPress={()=>openAction('cancel')} secondary disabled={busy||edit!==null||detail.shift.status!=='SCHEDULED'}/>
          <Text style={appStyles.sectionTitle}>Assignment Records</Text>
          {!detail.assignments.length&&<Text style={appStyles.muted}>No assignment records for this shift.</Text>}
          {detail.assignments.map((a:any)=><View key={a.id} style={appStyles.card}>
            <Text style={appStyles.cardTitle}>{`${a.first_name||''} ${a.last_name||''}`.trim()||'Name not set'}</Text>
            <Text style={appStyles.muted}>Police ID: {a.police_id}</Text>
            <Text style={appStyles.body}>{a.revoked_at?'Revoked':'Assigned / Not revoked'}</Text>
            <Text style={appStyles.body}>Original assignment reason: {a.assignment_reason}</Text>
            <Text style={appStyles.muted}>Assigned by: {a.assigned_by_police_id}</Text>
            <Text style={appStyles.muted}>Assigned: {time(a.assigned_at,a.timezone_name)}</Text>
            {!a.revoked_at&&detail.shift.status==='SCHEDULED'&&<Action title="Revoke Assignment" onPress={()=>openAction('revoke',a)} secondary disabled={busy||edit!==null}/>}
            {a.revoked_at&&<>
              <Text style={appStyles.notice}>Revoked: {time(a.revoked_at,a.timezone_name)}</Text>
              <Text style={appStyles.body}>Reason: {a.revocation_reason}</Text>
              <Text style={appStyles.muted}>Revoked by: {a.revoked_by_police_id}</Text>
            </>}
          </View>)}
          <Text style={appStyles.sectionTitle}>Shift History</Text>
          {history&&<>
            <Text style={appStyles.muted}>Showing {range(history)}</Text>
            {history.items.map((h:any)=><View key={String(h.id)} style={appStyles.card}>
              <Text style={appStyles.cardTitle}>{String(h.event_type).replace(/_/g,' ')}</Text>
              <Text style={appStyles.body}>Reason: {h.reason}</Text>
              <Text style={appStyles.muted}>Version: {h.previous_version===null?'Created':h.previous_version} → {h.new_version}</Text>
              <Text style={appStyles.muted}>Actor police ID: {h.acted_by_police_id}</Text>
              <Text style={appStyles.muted}>Recorded: {time(h.created_at,detail.shift.timezone_name)}</Text>
            </View>)}
            <Action title="Previous History Page" secondary disabled={busy||edit!==null||history.offset===0}
              onPress={()=>{void loadDetail(selected!,Math.max(0,history.offset-history.limit),generation.current);}}/>
            <Action title="Next History Page" secondary disabled={busy||edit!==null||!history.hasMore}
              onPress={()=>{void loadDetail(selected!,history.offset+history.limit,generation.current);}}/>
          </>}
        </>}
        <Text style={appStyles.notice}>Assign/revoke/cancel require a reason and reviewed version. Shift creation form is still pending. Assignment is not proof of actual duty.</Text>
        <Action title="Back to Admin Console" secondary disabled={saving} onPress={()=>{if(!confirming.current)navigation.goBack();}}/>
      </ScrollView>
      <Modal visible={edit!==null} transparent animationType="fade" onRequestClose={closeAction}>
        <View style={appStyles.modalBackdrop}><View style={appStyles.modalCard}>
          {edit&&<ScrollView keyboardShouldPersistTaps="handled">
            <Text style={appStyles.title}>{edit.kind==='assign'?'Assign Officer':edit.kind==='revoke'?'Revoke Assignment':'Cancel Shift'}</Text>
            <Text style={appStyles.body}>{edit.title}</Text>
            <Text style={appStyles.notice}>Reviewed shift version: {edit.version}</Text>
            {!!edit.targetLabel&&<Text style={appStyles.body}>Selected: {edit.targetLabel}</Text>}
            {edit.blocked&&<Text style={appStyles.error}>This draft is blocked. Cancel, refresh current shift/assignments/history and review a new action. Its version will not be replaced automatically.</Text>}
            {edit.kind==='assign'&&<>
              <Text style={appStyles.label}>Find Officer by Name, Police ID, Badge, Rank or Division</Text>
              <TextInput {...darkInputProps} style={appStyles.input} value={staffQuery} maxLength={200}
                editable={!busy&&!edit.blocked} placeholder="Search officer directory"
                onChangeText={value=>{setStaffQuery(value);setStaffPage(null);}}/>
              <Action title={staffLoading?'Searching...':'Search Officers'} onPress={()=>{void loadStaff(0);}} disabled={busy||edit.blocked}/>
              {staffPage&&<>
                <Text style={appStyles.muted}>Showing {range(staffPage)}</Text>
                {!staffPage.items.length&&<Text style={appStyles.muted}>No officers in this result page.</Text>}
                {staffPage.items.map((o:any)=>{
                  const already=detail?.assignments?.some((a:any)=>a.officer_id===o.id&&!a.revoked_at);
                  const label=`${o.police_id} — ${`${o.first_name||''} ${o.last_name||''}`.trim()||'Name not set'}`;
                  return <View key={o.id} style={appStyles.card}>
                    <Text style={appStyles.body}>{label}</Text>
                    <Action title={already?'Already Assigned':edit.officerId===o.id?'Selected Officer':'Select Officer'}
                      disabled={busy||edit.blocked||!!already} secondary onPress={()=>setEdit(previous=>previous?{
                        ...previous,officerId:o.id,targetLabel:label
                      }:previous)}/>
                  </View>;
                })}
                <Action title="Previous Officer Page" secondary disabled={busy||edit.blocked||staffPage.offset===0}
                  onPress={()=>{void loadStaff(Math.max(0,staffPage.offset-staffPage.limit));}}/>
                <Action title="Next Officer Page" secondary disabled={busy||edit.blocked||!staffPage.hasMore}
                  onPress={()=>{void loadStaff(staffPage.offset+staffPage.limit);}}/>
              </>}
            </>}
            <Text style={appStyles.label}>Actual Reason (5-2000 characters)</Text>
            <TextInput {...darkInputProps} style={[appStyles.input,appStyles.inputMultiline]} value={edit.reason}
              maxLength={2000} multiline editable={!busy&&!edit.blocked} placeholder="Explain this roster action"
              onChangeText={value=>setEdit(previous=>previous?{...previous,reason:value}:previous)}/>
            {edit.kind==='cancel'&&<Text style={appStyles.notice}>Cancellation revokes all active assignments and preserves archived records. It cannot silently move or reactivate this shift.</Text>}
            <Action title={saving?'Processing...':'Review and Confirm'} onPress={confirmAction} disabled={busy||edit.blocked}/>
            <Action title="Cancel / Discard Action Draft" onPress={closeAction} disabled={saving} secondary/>
          </ScrollView>}
        </View></View>
      </Modal>
    </View>
  );
}

