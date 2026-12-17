// CITIZEN_REPORT_JOURNEY_MVP_V1. Bounded owner-filtered pages, no complete-count claim.
import React,{useEffect,useRef,useState} from 'react';
import { Button,ScrollView,StyleSheet,Text,View } from 'react-native';
import { useCitizenReportGate } from '../services/useCitizenReportGate';
import { reportPage } from '../services/citizenReportJourneyClient';
import type { CitizenReport,ReportSession } from '../services/citizenReportJourneyClient';
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
type Page={session:ReportSession;rows:CitizenReport[];offset:number;more:boolean};
export default function CitizenReportHistoryScreen({navigation}:any){
 const gate=useCitizenReportGate(),s=gate.session,[page,setPage]=useState<Page|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState<{session:ReportSession;text:string}|null>(null);
 const sequence=useRef(0),lock=useRef(false);const shown=page?.session===s?page:null;
 async function load(session:ReportSession,append=false){if(lock.current)return;lock.current=true;setBusy(true);const run=++sequence.current,offset=append&&page?.session===session?page.offset:0;
  try{if(!await gate.valid(session))return;const rows=await reportPage(session,offset);if(run!==sequence.current||!await gate.valid(session))return;
   const combined=append&&page?.session===session?[...page.rows,...rows]:rows;const distinct=combined.filter((v,i)=>combined.findIndex(x=>x.id===v.id)===i);
   setPage({session,rows:distinct,offset:offset+rows.length,more:rows.length===20&&offset+rows.length<=100000});setNotice(null);
  }catch{if(run===sequence.current&&await gate.valid(session)){setPage(null);setNotice({session,text:'This report page could not be loaded. Refresh to try again; no report was submitted.'});}}
  finally{lock.current=false;setBusy(false);}
 }
 useEffect(()=>{sequence.current++;setPage(null);setNotice(null);if(s){void load(s);}return()=>{sequence.current++;};},[s]);
 return <ScrollView contentContainerStyle={styles.page}><Text style={styles.title}>My Report History</Text>
  {!s?<><Text style={styles.note}>{gate.notice||'Protected view hidden.'}</Text><Button title="Refresh Citizen Session" onPress={gate.refresh}/></>:<>
   <Text style={styles.note}>Only reports linked to your current citizen account. Refresh for the latest records; pages can change while new reports arrive.</Text><Button title={busy?'Loading...':'Refresh Reports'} disabled={busy} onPress={()=>{void load(s);}}/>
   {notice?.session===s&&<Text style={styles.notice}>{notice.text}</Text>}
   {shown&&<Text style={styles.note}>{shown.rows.length} report(s) loaded on this view.</Text>}
   {shown?.rows.length===0&&<Text style={styles.note}>No reports were returned on this page.</Text>}
   {shown?.rows.map(r=><View key={r.id} style={styles.card}><Text style={styles.section}>{r.category}</Text><Text selectable style={styles.note}>{r.report_number}</Text><Text style={styles.note}>Recorded status: {r.status}</Text><Text style={styles.note}>{r.location_text||'No written location recorded'}</Text><Text style={styles.note}>Created: {r.created_at} — stored wall-clock time; timezone unspecified</Text><Button title="View Report and Recorded Progress" disabled={busy} onPress={()=>navigation.navigate('CitizenReportDetail',{reportId:r.id})}/></View>)}
   {shown?.more&&<Button title="Load Next Report Page" disabled={busy} onPress={()=>{void load(s,true);}}/>}
   <View style={styles.space}/><Button title="File a Report / Recover Delivery" disabled={busy} onPress={()=>returnToExistingOrNavigate(navigation,'CitizenReport')}/><View style={styles.space}/><Button title="Citizen Home" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenHome')}/>
  </>}
 </ScrollView>;
}
const styles=StyleSheet.create({page:{padding:20,paddingBottom:45},title:{fontSize:26,fontWeight:'700',color:'#12304a'},section:{fontSize:19,fontWeight:'700',color:'#12304a'},note:{fontSize:15,lineHeight:22,color:'#344b5d',marginVertical:8},card:{padding:14,borderWidth:1,borderColor:'#c5d3df',borderRadius:12,backgroundColor:'#f3f7fa',marginVertical:12},notice:{padding:12,color:'#12304a',backgroundColor:'#e9f2fa',marginVertical:12},space:{height:14}});
