// CITIZEN_REPORT_JOURNEY_MVP_V1. Hide protected views while unfocused/backgrounded.
import { useCallback,useEffect,useRef,useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { getCitizenToken } from './citizenSessionService';
import { currentReportSession } from './citizenReportJourneyClient';
import type { ReportSession } from './citizenReportJourneyClient';
export function useCitizenReportGate(){
 const focused=useIsFocused(),[foreground,setForeground]=useState(AppState.currentState==='active'),[cycle,setCycle]=useState(0);
 const [session,setSession]=useState<ReportSession|null>(null),[notice,setNotice]=useState('Checking citizen session...');
 const current=useRef<ReportSession|null>(null),sequence=useRef(0),visible=useRef(false);visible.current=focused&&foreground;
 useEffect(()=>{const sub=AppState.addEventListener('change',s=>{if(s!=='active'){current.current=null;sequence.current++;setSession(null);}setForeground(s==='active');});return()=>sub.remove();},[]);
 useEffect(()=>{
  const run=++sequence.current;current.current=null;setSession(null);
  if(!focused||!foreground)return;
  setNotice('Checking citizen session...');let interval:ReturnType<typeof setInterval>|undefined;
  void currentReportSession().then(s=>{
   if(run!==sequence.current||!visible.current)return;current.current=s;setSession(s);setNotice('');
   interval=setInterval(()=>{void getCitizenToken().then(t=>{if(run===sequence.current&&t!==s.token){current.current=null;sequence.current++;setSession(null);setCycle(n=>n+1);}}).catch(()=>{if(run===sequence.current){current.current=null;sequence.current++;setSession(null);setNotice('Citizen session unavailable. Check login and refresh.');}});},1000);
  }).catch(()=>{if(run===sequence.current)setNotice('Citizen session unavailable. Check login, backend and migration installation, then refresh.');});
  return()=>{sequence.current++;current.current=null;if(interval)clearInterval(interval);};
 },[focused,foreground,cycle]);
 const valid=useCallback(async(s:ReportSession)=>{try{return visible.current&&current.current===s&&await getCitizenToken()===s.token&&visible.current&&current.current===s;}catch{return false;}},[]);
 const refresh=useCallback(()=>setCycle(n=>n+1),[]);
 return {session:focused&&foreground?session:null,notice,refresh,valid};
}
