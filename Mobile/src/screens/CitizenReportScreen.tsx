// CITIZEN_REPORT_JOURNEY_MVP_V1. Explicit review, retained reference and manual recovery.
import React,{useEffect,useRef,useState} from 'react';
import { Alert,Button,ScrollView,StyleSheet,Text,TextInput,View } from 'react-native';
import * as Location from 'expo-location';
import KeyboardForm from '../components/KeyboardForm';
import { useCitizenReportGate } from '../services/useCitizenReportGate';
import { payloadValue,postReviewed,recoverReviewed } from '../services/citizenReportJourneyClient';
import type { ReportPayload,ReportSession } from '../services/citizenReportJourneyClient';
import { readReportPending,prepareReport,markReportDispatched,resolveReport,clearResolvedReport } from '../services/citizenReportSubmissionJournal';
import type { ReportPending } from '../services/citizenReportSubmissionJournal';
import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
type Fix={latitude:number;longitude:number;accuracy:number|null;capturedAt:number};
type Draft={session:ReportSession;category:string;description:string;place:string;fix:Fix|null;review:ReportPayload|null};
export default function CitizenReportScreen({navigation}:any){
 const gate=useCitizenReportGate(),s=gate.session;
 const [draft,setDraft]=useState<Draft|null>(null),[saved,setSaved]=useState<{session:ReportSession;pending:ReportPending|null}|null>(null);
 const [note,setNote]=useState<{session:ReportSession;text:string}|null>(null),[busy,setBusy]=useState(false);const lock=useRef(false);
 const d=draft?.session===s?draft:null,pending=saved?.session===s?saved.pending:null,ready=!!s&&saved?.session===s;
 function message(session:ReportSession,text:string){setNote({session,text});}
 async function run(task:(session:ReportSession)=>Promise<void>){
  if(!s||lock.current)return;lock.current=true;setBusy(true);
  try{if(await gate.valid(s))await task(s);}
  catch{if(await gate.valid(s)){message(s,'The action did not finish with a confirmed result. Keep the saved reference. Check delivery before explicitly retrying the SAME reviewed submission.');try{const p=await readReportPending(s.citizenId);if(await gate.valid(s))setSaved({session:s,pending:p});}catch{setSaved(null);message(s,'Saved submission could not be read. Sending is blocked. Do not clear storage or create a replacement reference.');}}}
  finally{lock.current=false;setBusy(false);}
 }
 useEffect(()=>{setDraft(null);setSaved(null);setNote(null);if(!s)return;let live=true;
  void readReportPending(s.citizenId).then(async p=>{if(live&&await gate.valid(s)){setSaved({session:s,pending:p});setDraft({session:s,category:'',description:'',place:'',fix:null,review:null});}}).catch(()=>{if(live)message(s,'Saved submission unavailable. Sending remains blocked; do not clear storage.');});return()=>{live=false;};
 },[s]);
 function edit(key:'category'|'description'|'place',value:string){if(d&&!busy&&!pending)setDraft({...d,[key]:value,review:null});}
 async function capture(session:ReportSession){
  if(!d||pending)return;setDraft({...d,fix:null,review:null});const permission=await Location.requestForegroundPermissionsAsync();
  if(!await gate.valid(session))return;
  if(permission.status!=='granted'){message(session,'GPS not supplied. Enter a truthful place or landmark instead.');return;}
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{const result=await Promise.race([Location.getCurrentPositionAsync({}),new Promise<never>((_r,reject)=>{timer=setTimeout(()=>reject(new Error('LOCATION_TIMEOUT')),15000);})]);
   if(!await gate.valid(session))return;const {latitude,longitude,accuracy}=result.coords;
   if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!Number.isFinite(result.timestamp)||Math.abs(Date.now()-result.timestamp)>300000)throw new Error('INVALID_FIX');
   setDraft({...d,review:null,fix:{latitude,longitude,accuracy:typeof accuracy==='number'&&Number.isFinite(accuracy)&&accuracy>=0?accuracy:null,capturedAt:result.timestamp}});message(session,'Device-reported GPS captured. Review before sending; accuracy is not independently verified.');
  }catch{if(await gate.valid(session))message(session,'Location capture did not complete. No report was sent. Capture again or enter a written location.');}finally{if(timer)clearTimeout(timer);}
 }
 function review(){if(!d||pending||busy)return;try{
  if(d.fix&&Math.abs(Date.now()-d.fix.capturedAt)>300000){setDraft({...d,fix:null,review:null});message(d.session,'GPS expired. Capture again or use a written location.');return;}
  const place=d.place.trim();if(!d.fix&&place.length<3)throw new Error('WRITTEN_LOCATION_REQUIRED');
  const label=d.fix?'Device-reported GPS captured '+new Date(d.fix.capturedAt).toISOString()+'; accuracy '+(d.fix.accuracy===null?'unknown':Math.round(d.fix.accuracy)+' m'):'Written location only; GPS not supplied';
  const payload=payloadValue({category:d.category.trim(),description:d.description.trim(),latitude:d.fix?.latitude??null,longitude:d.fix?.longitude??null,locationText:label+(place?' - '+place:'')});setDraft({...d,review:payload});message(d.session,'Review the complete text and location below. Nothing has been sent.');
 }catch{message(d.session,'Enter a category (2–100 characters), description (5–5000), and GPS or a written place of at least 3 characters.');}}
 async function deliver(session:ReportSession,p:ReportPending){
  if(!p.payload||p.phase==='RESOLVED')return;
  await markReportDispatched(session.citizenId,p.submissionId);if(!await gate.valid(session))return;
  const report=await postReviewed(session,p.submissionId,p.payload);
  // A verified server receipt may resolve this owner's journal even if the screen
  // loses focus just afterwards. Never show that result in another session.
  const resolved=await resolveReport(session.citizenId,p.submissionId,report);
  if(await gate.valid(session)){setSaved({session,pending:resolved});setDraft(null);message(session,'Report recorded: '+report.report_number+'. This does not confirm dispatch or emergency response.');}
 }
 async function initialSend(session:ReportSession){if(!d?.review||pending||!ready)return;
  if(d.fix&&Math.abs(Date.now()-d.fix.capturedAt)>300000){message(session,'Review again with fresh GPS or written location. Nothing sent.');setDraft({...d,review:null,fix:null});return;}
  const p=await prepareReport(session.citizenId,d.review);if(!await gate.valid(session))return;setSaved({session,pending:p});await deliver(session,p);
 }
 function confirmSame(){if(!s||!pending?.payload||busy)return;const owner=s,p=pending;
  Alert.alert('Send the same reviewed submission?','This uses the original saved reference and unchanged content. It may already be recorded. No new reference or GPS will be generated.',[{text:'Cancel',style:'cancel'},{text:'Send Same Reference',onPress:()=>{if(gate.session===owner)void run(async current=>{if(current===owner)await deliver(current,p);});}}],{cancelable:false});
 }
 const reviewed=pending?.payload??d?.review;
 return <KeyboardForm><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
  <Text style={styles.title}>File Report</Text><Text style={styles.note}>Showcase prototype. A recorded report does not confirm police dispatch or emergency response. Use only synthetic demonstration information.</Text>
  {!s?<><Text style={styles.note}>{gate.notice||'Protected view hidden.'}</Text><Button title="Refresh Citizen Session" onPress={gate.refresh}/></>:<>
   {note?.session===s&&<Text accessibilityLiveRegion="polite" style={styles.notice}>{note.text}</Text>}
   {!ready&&<><Text style={styles.note}>Checking this citizen’s saved submission. Sending is blocked until storage is confirmed.</Text><Button title="Reload Saved Submission" disabled={busy} onPress={()=>{void run(async session=>{const p=await readReportPending(session.citizenId);if(await gate.valid(session)){setSaved({session,pending:p});if(!draft||draft.session!==session)setDraft({session,category:'',description:'',place:'',fix:null,review:null});}});}}/></>}
   {ready&&pending&&<View style={styles.card}><Text style={styles.section}>{pending.phase==='RESOLVED'?'Submission confirmed':'Saved submission — keep this reference'}</Text><Text selectable style={styles.note}>{pending.submissionId}</Text>
    {pending.phase==='RESOLVED'?<><Text selectable style={styles.section}>{pending.reportNumber}</Text><Text style={styles.note}>The original submission receipt is confirmed. Open the report for its current status.</Text><Button title="View Recorded Report" onPress={()=>navigation.navigate('CitizenReportDetail',{reportId:pending.reportId})}/><View style={styles.space}/><Button title="Start Another Report" disabled={busy} onPress={()=>{void run(async session=>{await clearResolvedReport(session.citizenId);if(await gate.valid(session)){setSaved({session,pending:null});setDraft({session,category:'',description:'',place:'',fix:null,review:null});message(session,'Previous delivery was confirmed. You may prepare a different report.');}});}}/></>:<><Text style={styles.note}>An earlier attempt may already be recorded or may still finish. Do not create a replacement. Recovery is read-only; a retry is available only by explicit confirmation using this exact saved reference and content.</Text><Button title="Check Delivery Outcome" disabled={busy} onPress={()=>{void run(async session=>{if(!pending.payload)return;const report=await recoverReviewed(session,pending.submissionId,pending.payload);const p=await resolveReport(session.citizenId,pending.submissionId,report);if(await gate.valid(session)){setSaved({session,pending:p});message(session,'Original successful receipt recovered. Open the report for its current status.');}});}}/><View style={styles.space}/><Button title="Review and Send Same Reference" disabled={busy} onPress={confirmSame}/></>}
   </View>}
   {ready&&!pending&&d&&!d.review&&<><Text style={styles.label}>Category</Text><TextInput style={styles.input} value={d.category} onChangeText={v=>edit('category',v)} editable={!busy} maxLength={100} placeholder="For example: property damage"/><Text style={styles.label}>Description</Text><TextInput style={[styles.input,styles.multiline]} value={d.description} onChangeText={v=>edit('description',v)} editable={!busy} maxLength={5000} multiline placeholder="Describe what happened"/>
    <View style={styles.card}><Text style={styles.section}>Location</Text><Text style={styles.note}>Capture GPS explicitly or describe a place. No background tracking or invented coordinates.</Text><Button title="Capture Current GPS" disabled={busy} onPress={()=>{void run(capture);}}/>
     {d.fix&&<><Text selectable style={styles.note}>{d.fix.latitude.toFixed(6)}, {d.fix.longitude.toFixed(6)} — device-reported</Text><Button title="Remove GPS" disabled={busy} onPress={()=>setDraft({...d,fix:null,review:null})}/></>}
     <Text style={styles.label}>Place or nearby landmark</Text><TextInput style={[styles.input,styles.multiline]} value={d.place} onChangeText={v=>edit('place',v)} editable={!busy} maxLength={350} multiline placeholder="Required when GPS is not supplied"/>
    </View><Button title={busy?'Please wait...':'Review Report'} disabled={busy} onPress={review}/></>}
   {reviewed&&<View style={styles.card}><Text style={styles.section}>Reviewed content</Text><Text selectable style={styles.label}>{reviewed.category}</Text><Text selectable style={styles.note}>{reviewed.description}</Text><Text selectable style={styles.note}>{reviewed.locationText}</Text>{reviewed.latitude!==null&&reviewed.longitude!==null&&<Text selectable style={styles.note}>{reviewed.latitude}, {reviewed.longitude}</Text>}
    {!pending&&<><Button title="Edit Before Sending" disabled={busy} onPress={()=>{if(d)setDraft({...d,review:null});}}/><View style={styles.space}/><Button title={busy?'Saving / sending...':'Save Reference and Send Report'} disabled={busy} onPress={()=>{void run(initialSend);}}/></>}
   </View>}
   <Text style={styles.note}>Unsent form text clears when leaving or backgrounding. Once you press Send, the reviewed content and reference are retained in protected device storage for this account until confirmed and explicitly cleared through Start Another Report. Do not uninstall or clear app storage during an uncertain delivery.</Text>
   <Button title="My Report History" disabled={busy} onPress={()=>returnToExistingOrNavigate(navigation,'CitizenReportHistory')}/>
  </>}
 </ScrollView></KeyboardForm>;
}
const styles=StyleSheet.create({page:{padding:20,paddingBottom:50},title:{fontSize:26,fontWeight:'700',color:'#12304a'},section:{fontSize:19,fontWeight:'700',color:'#12304a'},label:{fontSize:16,fontWeight:'600',marginVertical:9,color:'#12304a'},note:{fontSize:15,color:'#344b5d',lineHeight:23,marginVertical:10},input:{borderWidth:1,borderColor:'#aab8c2',borderRadius:8,padding:12,backgroundColor:'#fff',color:'#12304a'},multiline:{minHeight:100,textAlignVertical:'top'},card:{padding:14,borderWidth:1,borderColor:'#c5d3df',borderRadius:12,backgroundColor:'#f3f7fa',marginVertical:14},notice:{padding:12,backgroundColor:'#e9f2fa',color:'#12304a',lineHeight:22,marginVertical:12},space:{height:12}});
