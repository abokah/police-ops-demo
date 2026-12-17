// CITIZEN_HELP_FLOW_MVP_V1. Current authorized metadata only; no submissions.
import React,{useEffect,useRef,useState} from 'react';
import { Button,ScrollView,StyleSheet,Text,View } from 'react-native';
import { useCitizenReportGate } from '../services/useCitizenReportGate';
import type { ReportSession } from '../services/citizenReportJourneyClient';
import { helpRequestTarget,readHelpFlowRequests } from '../services/citizenHelpFlowClient';
import type { HelpFlowRow } from '../services/citizenHelpFlowClient';
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
export default function CitizenHelpHistoryScreen({navigation}:any){
 const gate=useCitizenReportGate(),s=gate.session;
 const [data,setData]=useState<{session:ReportSession;rows:HelpFlowRow[]}|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[page,setPage]=useState(0);
 const generation=useRef(0),pending=useRef<AbortController|null>(null);
 const shown=s&&data?.session===s?data:null,items=shown?shown.rows.slice(page*20,page*20+20):[];
 async function load(a:ReportSession){
  if(!await gate.valid(a))return;const run=++generation.current;pending.current?.abort();const controller=new AbortController();pending.current=controller;setLoading(true);setData(null);setError('');setPage(0);
  try{const rows=await readHelpFlowRequests(a,controller.signal);if(run===generation.current&&await gate.valid(a))setData({session:a,rows});}
  catch(_ignored){if(run===generation.current&&await gate.valid(a)){setData(null);setError('Could not verify current help history. Check login and refresh. This is not confirmation that an uncertain request failed; do not submit a replacement.');}}
  finally{if(pending.current===controller)pending.current=null;if(run===generation.current&&await gate.valid(a))setLoading(false);}
 }
 useEffect(()=>{generation.current++;pending.current?.abort();setData(null);setError('');setLoading(false);setPage(0);if(s)void load(s);return()=>{generation.current++;pending.current?.abort();};},[s]);
 return <ScrollView contentContainerStyle={st.page}>
  <Text style={st.title}>My Help Requests</Text>
  <Text style={st.note}>Select your request to see its recorded response and progress. A request reference is not a guarantee of dispatch, arrival or emergency monitoring.</Text>
  {!s?<><Text style={st.warning}>{gate.notice||'Protected history hidden.'}</Text><Button title="Refresh Citizen Session" onPress={gate.refresh}/></>:<>
   <Button title={loading?'Refreshing...':'Refresh My Help Requests'} disabled={loading} onPress={()=>{void load(s);}}/>
   {!!error&&<Text style={st.warning}>{error}</Text>}
   {loading&&<Text style={st.note}>Verifying current request history...</Text>}
   {shown&&<>
    {shown.rows.length===0&&<Text style={st.warning}>No help requests returned for this account. This does not prove that a delayed or uncertain submission cannot still finish. Check an uncertain outcome before sending again.</Text>}
    {items.map(row=><View key={row.id} style={st.card}>
     <Text selectable style={st.reference}>{row.reference}</Text>
     <Text style={st.heading}>{row.type}</Text>
     <Text style={st.label}>Current recorded status: {row.status}</Text>
     <Text style={st.note}>Recorded urgency: {row.urgency}. This is not confirmation of prioritization or dispatch.</Text>
     <Button title="View Response and Progress" disabled={loading} onPress={()=>{void(async()=>{if(await gate.valid(s))navigation.navigate('CitizenHelpDetail',helpRequestTarget(row.id));})();}}/>
    </View>)}
    {shown.rows.length>0&&<Text style={st.note}>Showing {page*20+1}-{Math.min((page+1)*20,shown.rows.length)} of {shown.rows.length} requests returned by this refresh. These are device pages of the returned list, not a claimed complete server history or live dispatch view.</Text>}
    {page>0&&<><Button title="Previous Returned Requests" disabled={loading} onPress={()=>setPage(n=>Math.max(0,n-1))}/><View style={st.space}/></>}
    {(page+1)*20<shown.rows.length&&<Button title="More Returned Requests" disabled={loading} onPress={()=>setPage(n=>n+1)}/>}
   </>}
  </>}
  <View style={st.space}/><Button title="Citizen Home" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenHome')}/>
 </ScrollView>;
}
const st=StyleSheet.create({page:{padding:20,paddingBottom:40,flexGrow:1,backgroundColor:'#f4f7fb'},title:{fontSize:25,fontWeight:'700',color:'#12304a',marginBottom:12},heading:{fontSize:18,fontWeight:'700',color:'#12304a',marginVertical:8},reference:{fontSize:17,fontWeight:'700',color:'#12304a'},label:{fontSize:16,fontWeight:'600',color:'#12304a'},note:{fontSize:14,color:'#455766',lineHeight:22,marginVertical:10},warning:{fontSize:14,color:'#802c0c',backgroundColor:'#fff0dd',lineHeight:22,padding:12,marginVertical:12},card:{padding:14,borderWidth:1,borderColor:'#b7cbe3',backgroundColor:'#fff',borderRadius:10,marginVertical:12},space:{height:14}});
