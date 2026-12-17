import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
// BACKUP_DISPATCH_ASSIGNMENT_MVP_V1. Authoritative read only, no simulation.
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,AppState,Button,Linking,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {backupCall,backupContext,backupRow,backupEta,backupUuid,sameBackupContext} from '../services/backupDispatchClient';
import type {BackupContext,BackupRow} from '../services/backupDispatchClient';
export default function BackupStatusScreen({route,navigation}:any){
 const raw=route?.params?.requestId??route?.params?.backupRequest?.id,id=typeof raw==='string'&&backupUuid.test(raw)?raw.toLowerCase():'';
 const [row,setRow]=useState<BackupRow|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const live=useRef(false),revision=useRef(0),pending=useRef(false),owner=useRef<BackupContext|null>(null);
 const current=(g:number)=>live.current&&revision.current===g&&AppState.currentState==='active';
 function clear(){setRow(null);setNotice('');owner.current=null;}
 async function load(show=true){if(pending.current||!live.current||AppState.currentState!=='active')return;pending.current=true;if(show)setBusy(true);const g=revision.current;
  try{if(!id)throw new Error('INVALID_REFERENCE');const c=await backupContext();if(!current(g))return;if(owner.current&&!sameBackupContext(owner.current,c))clear();owner.current=c;const found=backupRow(await backupCall(c,'/backup-requests/'+id,'GET',undefined,()=>current(g)));if(found.id!==id)throw new Error('INVALID_RESPONSE');if(current(g)){setRow(found);setNotice('Current recorded state loaded. Foreground refresh about every 10 seconds; not live tracking.');}}
  catch{if(current(g)){clear();setNotice('Could not verify this request. Check officer login and refresh. Only the requester or current admin can read this status endpoint.');}}
  finally{pending.current=false;if(current(g))setBusy(false);}
 }
 useFocusEffect(useCallback(()=>{live.current=true;++revision.current;clear();setBusy(false);void load();const timer=setInterval(()=>{void load(false);},10000);return()=>{live.current=false;++revision.current;clearInterval(timer);clear();};},[id]));
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active'){++revision.current;clear();setBusy(false);}});return()=>sub.remove();},[]);
 async function map(){const r=row,c=owner.current,g=revision.current;if(!r||!c||r.synthetic_location||r.latitude===null||r.longitude===null||Math.abs(r.latitude)>90||Math.abs(r.longitude)>180||(r.latitude===0&&r.longitude===0))return;
  Alert.alert('Open external map?','Only reported request coordinates will be shared with the provider. They are not independently verified. No responder movement is shown.',[{text:'Cancel',style:'cancel'},{text:'Open Reported Location',onPress:()=>{void(async()=>{try{if(!current(g)||!sameBackupContext(c,await backupContext())||!current(g))return;await Linking.openURL('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.latitude+','+r.longitude));}catch{if(current(g))Alert.alert('Map unavailable','Review reported location through the established channel.');}})();}}]);
 }
 const mapAllowed=row&&!row.synthetic_location&&row.latitude!==null&&row.longitude!==null&&Math.abs(row.latitude)<=90&&Math.abs(row.longitude)<=180&&!(row.latitude===0&&row.longitude===0);
 return <ScrollView contentContainerStyle={s.content}><Text style={s.title}>Backup Status</Text><Button title={busy?'Loading...':'Refresh Now'} disabled={busy} onPress={()=>{void load();}}/><Text style={s.note}>{notice}</Text>
  {row&&<View style={s.card}><Text selectable style={s.heading}>{row.id}</Text><Text style={s.label}>Recorded status</Text><Text style={s.value}>{row.status}</Text><Text style={s.note}>OPEN → ACKNOWLEDGED → EN_ROUTE → ARRIVED → CLOSED</Text><Text style={s.label}>Severity</Text><Text style={s.value}>{row.severity??'Not recorded'}</Text><Text style={s.label}>Notes</Text><Text style={s.text}>{row.notes??'No notes recorded'}</Text><Text style={s.label}>Assigned officer</Text><Text style={s.value}>{row.assigned_officer??(row.officer_assigned?'Officer assigned':'Not assigned')}</Text><Text style={s.label}>{row.legacy_assignment?'Legacy unit reference - review required':'Assigned unit'}</Text><Text style={s.value}>{row.assigned_unit??'Not assigned'}</Text><Text style={s.label}>Recorded ETA</Text><Text style={s.text}>{backupEta(row)}</Text>{row.eta_recorded_at&&<Text style={s.note}>Estimate recorded: {row.eta_recorded_at}</Text>}
   <Text style={s.warning}>Manual records, not operational dispatch or guaranteed arrival. An elapsed estimate does not prove arrival.</Text>{row.synthetic_location&&<Text style={s.warning}>Synthetic coordinates, not GPS or a reported location. Map opening disabled.</Text>}{row.legacy_responder_data&&<Text style={s.warning}>Legacy responder data is not verified movement. No simulated tracking is used.</Text>}
   <Button title="Open Messages" disabled={busy} onPress={()=>navigation.navigate('BackupMessages',{backupRequest:row})}/><View style={s.space}/><Button title="Open Reported Location" disabled={busy||!mapAllowed} onPress={()=>{void map();}}/>
  </View>}
  <View style={s.space}/><Button title="Back to Dashboard" onPress={()=>returnToExistingOrNavigate(navigation, 'Dashboard')}/>
 </ScrollView>;
}
const s=StyleSheet.create({content:{padding:20,paddingBottom:40,backgroundColor:'#f4f7fb',flexGrow:1},title:{fontSize:25,fontWeight:'700',color:'#102e4b',marginBottom:15},heading:{fontSize:16,fontWeight:'700',color:'#102e4b'},label:{fontSize:14,fontWeight:'700',color:'#344d65',marginTop:14},value:{fontSize:18,color:'#182b40',marginTop:5},text:{fontSize:15,color:'#182b40',lineHeight:23,marginVertical:8},note:{color:'#40556a',lineHeight:21,marginVertical:9},warning:{backgroundColor:'#fff0dd',color:'#802c0c',padding:12,lineHeight:21,marginVertical:10},card:{backgroundColor:'#fff',borderColor:'#b6cbe4',borderWidth:1,borderRadius:12,padding:14,marginTop:12},space:{height:16}});
