// CITIZEN_CITATION_SEARCH_MVP_V1
// Active grants scope all searches. Name/DL use linked persons, never notes.
// Exact lookup repeats authorization before payment navigation. No grants/writes.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import { Alert, AppState, Button, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {AxiosResponse} from 'axios';
import api from '../services/citizenApi';
import {getCitizenToken} from '../services/citizenSessionService';
import KeyboardForm from '../components/KeyboardForm';
import { appStyles as baseStyles } from '../config/appTheme';

// CITIZEN_CITATION_SEARCH_CONTRAST_V1: local palette; global theme untouched.
const S = StyleSheet.create({
  ...baseStyles,
  content: { ...baseStyles.content, backgroundColor: '#F4F7FB' },
  title: { ...baseStyles.title, color: '#102A43' },
  body: { ...baseStyles.body, color: '#172B4D' },
  label: { ...baseStyles.label, color: '#243B53', fontSize: 15, fontWeight: '700' },
  muted: { ...baseStyles.muted, color: '#45576A' },
  card: { ...baseStyles.card, backgroundColor: '#FFFFFF', borderColor: '#627D98', borderWidth: 1 },
  cardTitle: { ...baseStyles.cardTitle, color: '#102A43' },
  input: { ...baseStyles.input, backgroundColor: '#FFFFFF', color: '#102A43', borderColor: '#486581', borderWidth: 2, minHeight: 52 },
  notice: { ...baseStyles.notice, color: '#684100', backgroundColor: '#FFF3CD', padding: 12, borderRadius: 8 },
  error: { ...baseStyles.error, color: '#9C1C24', backgroundColor: '#FFF0F0', padding: 12, borderRadius: 8 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  modeButton: { minHeight: 48, borderWidth: 2, borderColor: '#486581', borderRadius: 8,
    backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 12, marginRight: 8, marginBottom: 8, justifyContent: 'center' },
  selectedMode: { backgroundColor: '#064FB6', borderColor: '#043B89' },
  modeText: { color: '#243B53', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  selectedModeText: { color: '#FFFFFF' },
  disabledMode: { opacity: 0.7 }
});

type Mode='citation'|'name'|'dl';
type Citation={id:string;citation_number:string;violation_code:string;issue_type:string;amount_assessed:string;amount_outstanding:string;currency:string;status:string};
type Page={total:number;offset:number;hasMore:boolean};
const LIMIT=20,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function record(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))throw new Error('INVALID_RESPONSE');return v as Record<string,unknown>;}
function citation(v:unknown):Citation{
 const r=record(v);
 for(const key of ['id','citation_number','violation_code','issue_type','amount_assessed','amount_outstanding','currency','status'])if(typeof r[key]!=='string')throw new Error('INVALID_CITATION');
 if(!UUID.test(r.id as string)||!(r.citation_number as string).length||!Number.isFinite(Number(r.amount_assessed))||!Number.isFinite(Number(r.amount_outstanding)))throw new Error('INVALID_CITATION');
 return r as Citation;
}
async function sameSession(r:AxiosResponse<unknown>,token:string):Promise<boolean>{
 const sent=r.config.headers.get?.('Authorization')??r.config.headers.Authorization;
 return sent==='Bearer '+token&&await getCitizenToken()===token;
}
export default function CitizenCitationLookupScreen({navigation}:any){
 const [mode,setMode]=useState<Mode>('citation'),[query,setQuery]=useState('');
 const [items,setItems]=useState<Citation[]>([]),[page,setPage]=useState<Page|null>(null);
 const [loading,setLoading]=useState(false),[errorText,setErrorText]=useState('');
 const focused=useRef(false),sequence=useRef(0),busy=useRef(false),owner=useRef<string|null>(null);
 const current=(g:number)=>focused.current&&sequence.current===g&&AppState.currentState==='active';
 function clearResults(){owner.current=null;setItems([]);setPage(null);setErrorText('');}
 function invalidate(){sequence.current+=1;busy.current=false;clearResults();setLoading(false);setQuery('');}
 useFocusEffect(useCallback(()=>{focused.current=true;invalidate();return()=>{focused.current=false;invalidate();};},[]));
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='background')invalidate();});return()=>sub.remove();},[]);
 async function search(offset=0){
  if(busy.current||!focused.current)return;Keyboard.dismiss();const q=query.trim();
  if(q.length<2||q.length>100){Alert.alert('Search text needed','Enter 2 to 100 characters. The complete citation number is not required.');return;}
  busy.current=true;setLoading(true);clearResults();const g=++sequence.current;
  try{
   const token=await getCitizenToken();if(!token)throw new Error('LOGIN_REQUIRED');if(!current(g))return;
   const r=await api.get<unknown>('/citizen/citations/search',{params:{by:mode,q,limit:LIMIT,offset},timeout:15000});
   if(!await sameSession(r,token))throw new Error('SESSION_CHANGED');
   const d=record(r.data);
   if(!Array.isArray(d.items)||typeof d.total!=='number'||!Number.isSafeInteger(d.total)||d.total<0||d.limit!==LIMIT||d.offset!==offset||typeof d.hasMore!=='boolean')throw new Error('INVALID_PAGE');
   const found=d.items.map(citation);
   if(found.length>LIMIT||offset+found.length>Math.max(d.total,offset)||d.hasMore!==(offset+found.length<d.total)||new Set(found.map(v=>v.id)).size!==found.length)throw new Error('INVALID_PAGE');
   if(!current(g))return;owner.current=token;setItems(found);setPage({total:d.total,offset,hasMore:d.hasMore});
  }catch{if(current(g)){clearResults();setErrorText('Could not search. Check your citizen session and connection. No payment was made.');}}
  finally{if(sequence.current===g){busy.current=false;setLoading(false);}}
 }
 async function openCitation(item:Citation){
  if(busy.current||!owner.current||!focused.current)return;Keyboard.dismiss();
  const expected=owner.current,g=++sequence.current;busy.current=true;setLoading(true);
  try{
   const token=await getCitizenToken();if(!token||token!==expected)throw new Error('SESSION_CHANGED');if(!current(g))return;
   const r=await api.get<unknown>('/citizen/citations/'+encodeURIComponent(item.citation_number),{timeout:15000});
   if(!await sameSession(r,token))throw new Error('SESSION_CHANGED');const fresh=citation(r.data);
   if(fresh.id!==item.id||fresh.citation_number!==item.citation_number)throw new Error('INVALID_CITATION');
   if(current(g))navigation.navigate('CitizenFinePayment',{citation:fresh});
  }catch{if(current(g)){clearResults();setErrorText('Citation unavailable or access changed. Search in your current citizen account. No payment was made.');}}
  finally{if(sequence.current===g){busy.current=false;setLoading(false);}}
 }
 function edit(value:string){if(!busy.current){sequence.current+=1;setQuery(value);clearResults();}}
 function choose(value:string){if(!busy.current&&['citation','name','dl'].includes(value)){sequence.current+=1;setMode(value as Mode);setQuery('');clearResults();}}
 const placeholder=mode==='citation'?'For example: 4a77c37e':mode==='name'?'Last name or part of a linked name':'All or part of a linked licence number';
 return <KeyboardForm><ScrollView style={{ flex: 1, backgroundColor: '#F4F7FB' }} contentContainerStyle={[S.content, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
  <Text style={S.title}>Find My Citations</Text>
  <Text style={S.body}>Search citations already approved for your citizen account. Knowing a name, licence or citation number does not grant access.</Text>
  <View style={S.spacer}/><Text style={S.label}>Search by</Text>
  <View style={S.modeRow}>
        {([
          { value: 'citation', label: 'Citation number' },
          { value: 'name', label: 'Name / last name' },
          { value: 'dl', label: "Driver's licence" }
        ] as const).map(option => <Pressable key={option.value}
          accessibilityRole="button" accessibilityLabel={'Search by ' + option.label}
          accessibilityState={{ selected: mode === option.value, disabled: loading }}
          disabled={loading} onPress={() => choose(option.value)}
          style={[S.modeButton, mode === option.value && S.selectedMode, loading && S.disabledMode]}>
          <Text style={[S.modeText, mode === option.value && S.selectedModeText]}>{option.label}</Text>
        </Pressable>)}
      </View>
  <Text style={S.label}>{mode==='citation'?'Citation number or part of it':mode==='name'?'Name / last name':"Driver's licence number"}</Text>
  <TextInput placeholderTextColor="#52667A" selectionColor="#064FB6" keyboardAppearance="light" style={S.input} value={query} onChangeText={edit} placeholder={placeholder} accessibilityLabel="Citation search text"
   editable={!loading} maxLength={100} autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" textContentType="none"
   selectTextOnFocus returnKeyType="search" onSubmitEditing={()=>{void search();}}/>
  <Text style={S.muted}>Paste is supported. Enter at least 2 characters. Full search text:</Text>
  <Text selectable style={S.body}>{query.trim()||'No search text entered.'}</Text>
  {mode!=='citation'&&<Text style={S.notice}>Name and licence searches require a person linked to the traffic stop. Free-text driver names in citation notes are not treated as verified identities. Without a linked person, search by citation number.</Text>}
  <View style={S.spacer}/><Button color="#064FB6" title={loading?'Please wait...':'Search My Citations'} disabled={loading} onPress={()=>{void search();}}/>
  {!!errorText&&<Text style={S.error}>{errorText}</Text>}
  {page&&<>
   <Text style={S.body}>{items.length?'Showing '+(page.offset+1)+'-'+(page.offset+items.length)+' of '+page.total+' authorized matches.':page.total===0?'No authorized matches. Check the search type and text; this does not prove a citation does not exist.':'No matches on this page. Return to the previous page.'}</Text>
   {items.map(item=><View key={item.id} style={S.card}>
    <Text selectable style={S.cardTitle}>{item.citation_number}</Text><Text style={S.body}>Violation: {item.violation_code}</Text>
    <Text style={S.body}>Status: {item.status}</Text><Text style={S.body}>Outstanding: {item.currency} {item.amount_outstanding}</Text>
    <View style={S.spacer}/><Button color="#064FB6" title="View Citation" disabled={loading} onPress={()=>{void openCitation(item);}}/>
   </View>)}
   <Button color="#064FB6" title="Previous Results" disabled={loading||page.offset===0} onPress={()=>{void search(Math.max(0,page.offset-LIMIT));}}/>
   <View style={S.spacer}/><Button color="#064FB6" title="Next Results" disabled={loading||!page.hasMore} onPress={()=>{void search(page.offset+LIMIT);}}/>
  </>}
  <Text style={S.notice}>Demo payments are simulated. Search and lookup do not settle balances. Search text/results clear on leaving or backgrounding this screen.</Text>
 </ScrollView></KeyboardForm>;
}
