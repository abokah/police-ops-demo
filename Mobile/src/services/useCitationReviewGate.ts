// CITATION_REVIEW_MVP_V1. Fail closed on blur/background/local credential change.
import { useCallback,useEffect,useRef,useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { currentReviewSession,reviewStillLocal } from './citationReviewClient';
import type { ReviewRole,ReviewSession } from './citationReviewClient';
export function useCitationReviewGate(role:ReviewRole){
 const focused=useIsFocused(),[foreground,setForeground]=useState(AppState.currentState==='active'),[epoch,setEpoch]=useState(0),[session,setSession]=useState<ReviewSession|null>(null),[notice,setNotice]=useState('Checking current review access...');
 const current=useRef<ReviewSession|null>(null),generation=useRef(0),visible=useRef(false);visible.current=focused&&foreground;
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active'){current.current=null;generation.current++;setSession(null);}setForeground(state==='active');});return()=>sub.remove();},[]);
 useEffect(()=>{const run=++generation.current;current.current=null;setSession(null);if(!focused||!foreground)return;setNotice('Checking current review access...');let interval:ReturnType<typeof setInterval>|undefined;
  void currentReviewSession(role).then(s=>{if(run!==generation.current||!visible.current)return;current.current=s;setSession(s);setNotice('');let ticks=0,checking=false;interval=setInterval(()=>{if(checking)return;checking=true;void(async()=>{try{if(!await reviewStillLocal(s))throw new Error();if(++ticks%15===0){const next=await currentReviewSession(role);if(next.actor!==s.actor||next.token!==s.token||next.base!==s.base)throw new Error();}}catch{if(run===generation.current){current.current=null;generation.current++;setSession(null);setNotice('Current review access could not be confirmed. References remain saved; check login/backend and refresh.');}}finally{checking=false;}})();},1000);}).catch(()=>{if(run===generation.current)setNotice('Review access unavailable. Check login, current role/grants, backend and migration installation, then refresh.');});
  return()=>{generation.current++;current.current=null;if(interval)clearInterval(interval);};
 },[role,focused,foreground,epoch]);
 const valid=useCallback(async(s:ReviewSession)=>{try{return visible.current&&current.current===s&&await reviewStillLocal(s)&&visible.current&&current.current===s;}catch{return false;}},[]);
 return {session:focused&&foreground?session:null,notice,valid,refresh:()=>setEpoch(v=>v+1)};
}
