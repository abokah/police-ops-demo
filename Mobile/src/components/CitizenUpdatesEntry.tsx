// CITIZEN_UPDATES_INBOX_MVP_V1. Foreground read-only badge; never marks seen.
import React,{useEffect,useState} from 'react';
import { Button,StyleSheet,Text,View } from 'react-native';
import { useCitizenUpdatesGate } from '../services/useCitizenUpdatesGate';
import { inboxCount } from '../services/citizenUpdatesClient';
import type { InboxSession } from '../services/citizenUpdatesClient';
export default function CitizenUpdatesEntry({navigation,disabled=false}:{navigation:any;disabled?:boolean}){const gate=useCitizenUpdatesGate(),s=gate.session,[result,setResult]=useState<{session:InboxSession;count:string}|null>(null),[notice,setNotice]=useState('');
 useEffect(()=>{setResult(null);setNotice('');if(!s||disabled)return;let stopped=false,running=false;const load=async()=>{if(stopped||running)return;running=true;try{const count=await inboxCount(s);if(!stopped&&await gate.valid(s)){setResult({session:s,count});setNotice('');}}catch{if(!stopped&&await gate.valid(s)){setResult(null);setNotice('Inbox count unavailable; open or refresh current access.');}}finally{running=false;}};void load();const timer=setInterval(()=>{void load();},15000);return()=>{stopped=true;clearInterval(timer);};},[s,disabled]);
 return <View style={styles.card}><Text style={styles.title}>My Updates — Prototype</Text>{!disabled&&s&&result?.session===s?<Text style={styles.text}>Recorded updates not marked seen: {result.count}</Text>:<Text style={styles.text}>{disabled?'Citizen sign-out in progress.':notice||gate.notice||'Checking current inbox access...'}</Text>}{notice!==''&&<Text style={styles.text}>{notice}</Text>}<Button title="Open My Updates Inbox" disabled={disabled} onPress={()=>navigation.navigate('CitizenUpdates')}/><Text style={styles.text}>In-app only. Opening does not mark updates seen. No historical backfill or closed-app push.</Text></View>;
}
const styles=StyleSheet.create({card:{padding:14,marginVertical:14,borderWidth:1,borderColor:'#bccbd8',borderRadius:10,backgroundColor:'#f2f6fa'},title:{fontSize:18,fontWeight:'700',color:'#12304a'},text:{fontSize:13,lineHeight:21,color:'#344b5d',marginVertical:10}});
