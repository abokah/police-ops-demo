// CITIZEN_REPORT_FLOW_MVP_V1
import { citizenReportFlowLink } from '../services/citizenReportFlowLink';
import CitizenReportPhotos from '../components/CitizenReportPhotos';
// CITIZEN_REPORT_JOURNEY_MVP_V1. Current report + only genuinely recorded future events.
import React,{useEffect,useRef,useState} from 'react';
import { Button,ScrollView,StyleSheet,Text,View } from 'react-native';
import { useCitizenReportGate } from '../services/useCitizenReportGate';
import { isUuid,reportDetail,reportEvents } from '../services/citizenReportJourneyClient';
import type { CitizenReport,ReportEvent,ReportSession } from '../services/citizenReportJourneyClient';
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
type Detail={session:ReportSession;id:string;report:CitizenReport;events:ReportEvent[];before:string|null};
export default function CitizenReportDetailScreen({route,navigation}:any){
 const flowPage=useRef<React.ComponentRef<typeof ScrollView>>(null),flowPositions=useRef({photos:0,progress:0});
 const [flowDetailsOpen,setFlowDetailsOpen]=useState(false);
 const id:unknown=route.params?.reportId,gate=useCitizenReportGate(),s=gate.session;
 const [view,setView]=useState<Detail|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState<{session:ReportSession;text:string}|null>(null);const seq=useRef(0),lock=useRef(false);
 const shown=view?.session===s&&view.id===id?view:null;
 async function load(session:ReportSession,older=false){if(lock.current||!isUuid(id))return;lock.current=true;setBusy(true);const run=++seq.current;
  try{if(!await gate.valid(session))return;
   if(older&&view?.session===session&&view.id===id&&view.before){const page=await reportEvents(session,id,view.before);if(run===seq.current&&await gate.valid(session))setView({...view,events:[...view.events,...page.events].filter((v,i,all)=>all.findIndex(e=>e.eventId===v.eventId)===i),before:page.nextBefore});}
   else{const report=await reportDetail(session,id);if(!await gate.valid(session))return;const page=await reportEvents(session,id);if(run===seq.current&&await gate.valid(session))setView({session,id,report,events:page.events,before:page.nextBefore});}
   if(run===seq.current&&await gate.valid(session))setNotice(null);
  }catch{if(run===seq.current&&await gate.valid(session)){setView(null);setNotice({session,text:'Report or recorded progress unavailable. It may no longer be accessible to this account. Refresh; do not submit a replacement.'});}}
  finally{lock.current=false;setBusy(false);}
 }
 useEffect(()=>{seq.current++;setView(null);setNotice(null);if(s&&isUuid(id))void load(s);return()=>{seq.current++;};},[s,id]);
 useEffect(()=>{setFlowDetailsOpen(false);flowPositions.current={photos:0,progress:0};},[s,id]);
 return <ScrollView ref={flowPage} contentContainerStyle={styles.page}><Text style={styles.title}>My Report</Text>
 {!s?<><Text style={styles.note}>{gate.notice||'Protected view hidden.'}</Text><Button title="Refresh Citizen Session" onPress={gate.refresh}/></>:<>
  {!isUuid(id)?<Text style={styles.notice}>Invalid report reference. Return to your report history.</Text>:<Button title={busy?'Loading...':'Refresh Current Report'} disabled={busy} onPress={()=>{void load(s);}}/>}
  {notice?.session===s&&<Text style={styles.notice}>{notice.text}</Text>}
  {shown&&<>
   <View style={styles.card}>
    <Text style={styles.label}>Your saved report</Text>
    <Text selectable style={styles.section}>{shown.report.report_number}</Text>
    <Text style={styles.label}>Current recorded report status: {shown.report.status}</Text>
    <Text style={styles.note}>This report is already recorded. Do not submit it again to check progress. Photos and follow-up messages are optional and do not guarantee action or change the report status.</Text>
    <Text style={styles.section}>Continue with this report</Text>
    <View style={styles.space}/><Button title="Open Messages for This Report" disabled={busy} onPress={()=>navigation.navigate('CitizenReportMessages',citizenReportFlowLink(shown.report.id))}/>
    <View style={styles.space}/><Button title="View Photos and Saved Selections" disabled={busy} onPress={()=>flowPage.current?.scrollTo({y:Math.max(0,flowPositions.current.photos-12),animated:true})}/>
    <View style={styles.space}/><Button title="View Recorded Progress" disabled={busy} onPress={()=>flowPage.current?.scrollTo({y:Math.max(0,flowPositions.current.progress-12),animated:true})}/>
   </View>
   <View onLayout={e=>{flowPositions.current.photos=e.nativeEvent.layout.y;}}>
    <CitizenReportPhotos session={shown.session} report={shown.report} valid={gate.valid} navigation={navigation}/>
   </View>
   <View onLayout={e=>{flowPositions.current.progress=e.nativeEvent.layout.y;}}>
    <Text style={styles.section}>Recorded progress</Text>
    <Text style={styles.note}>Only events recorded after tracking was installed are available. Older activity may be missing. These are database-observed status changes, not verification of events, dispatch or arrival. Newest recorded identifiers appear first.</Text>
    {!shown.events.length&&<Text style={styles.note}>No tracked events recorded for this report. The current status above is not being presented as a past timeline.</Text>}
    {shown.events.map(e=><View key={e.eventId} style={styles.card}><Text style={styles.label}>{e.kind==='SUBMISSION_RECORDED'?'Submission recorded':(e.previousStatus||'Prior status')+' -> '+e.status}</Text><Text style={styles.note}>Recorded status: {e.status}</Text><Text selectable style={styles.note}>Server observation: {e.recordedAt}</Text></View>)}
    {shown.before&&<Button title="Load Older Recorded Events" disabled={busy} onPress={()=>{void load(s,true);}}/>}
   </View>
   <View style={styles.card}>
    <Button title={flowDetailsOpen?'Hide Report Details':'Show Report Details'} disabled={busy} onPress={()=>setFlowDetailsOpen(v=>!v)}/>
    {flowDetailsOpen&&<>
     <Text style={styles.section}>{shown.report.category}</Text>
     <Text selectable style={styles.note}>{shown.report.description}</Text>
     <Text selectable style={styles.note}>{shown.report.location_text||'No written location recorded'}</Text>
     {shown.report.latitude!==null&&shown.report.longitude!==null?<Text selectable style={styles.note}>Recorded coordinates: {shown.report.latitude}, {shown.report.longitude}. Device claims, not independently verified.</Text>:<Text style={styles.note}>No complete coordinate pair recorded.</Text>}
     <Text style={styles.note}>Created: {shown.report.created_at}</Text><Text style={styles.note}>Updated: {shown.report.updated_at}</Text>
     <Text style={styles.note}>These legacy report times are stored wall-clock values with no specified timezone; they are not converted to device time.</Text>
    </>}
   </View>
  </>}
  <View style={styles.space}/><Button title="Back to My Report History" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenReportHistory')}/><View style={styles.space}/><Button title="Citizen Home" onPress={()=>returnToExistingOrNavigate(navigation,'CitizenHome')}/>
 </>}
 </ScrollView>;
}
const styles=StyleSheet.create({page:{padding:20,paddingBottom:45},title:{fontSize:26,fontWeight:'700',color:'#12304a'},section:{fontSize:19,fontWeight:'700',color:'#12304a'},label:{fontSize:16,fontWeight:'600',color:'#12304a',marginVertical:9},note:{fontSize:15,color:'#344b5d',lineHeight:23,marginVertical:9},card:{padding:14,borderWidth:1,borderColor:'#c5d3df',borderRadius:12,backgroundColor:'#f3f7fa',marginVertical:14},notice:{padding:12,color:'#12304a',backgroundColor:'#e9f2fa',marginVertical:12},space:{height:14}});
