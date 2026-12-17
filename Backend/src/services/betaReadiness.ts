// Read-only cached readiness, never request authorization or client identity.
// A health request never starts or waits for a database check.
import type { Application } from 'express';
const REFRESH_MS=3000,MAX_AGE_MS=8000;
type Monitor={check:()=>Promise<void>;healthy:boolean;lastSuccess:number|undefined;inFlight:boolean;stopped:boolean;timer:NodeJS.Timeout|undefined};
let current:Monitor|undefined;
async function refresh(m:Monitor):Promise<void> {
 if(current!==m||m.stopped||m.inFlight)return;
 m.inFlight=true;
 try {
  await m.check();
  if(current===m&&!m.stopped){m.healthy=true;m.lastSuccess=Date.now();}
 } catch {m.healthy=false;}
 finally {m.inFlight=false;}
}
function schedule(m:Monitor):void {
 if(current!==m||m.stopped)return;
 m.timer=setTimeout(async()=>{
  m.timer=undefined;await refresh(m);schedule(m);
 },REFRESH_MS);
 m.timer.unref();
}
export function betaReadinessAvailable():boolean {
 const m=current;
 if(!m||m.stopped||!m.healthy||m.lastSuccess===undefined)return false;
 const age=Date.now()-m.lastSuccess;
 return age>=0&&age<MAX_AGE_MS;
}
export function stopBetaReadiness():void {
 const m=current;if(!m)return;
 m.stopped=true;m.healthy=false;
 if(m.timer)clearTimeout(m.timer);
 m.timer=undefined;current=undefined;
 // A previously started read-only check can finish; it cannot re-enable this state.
}
export async function startBetaReadiness(check:()=>Promise<void>):Promise<void> {
 if(current||typeof check!=='function')throw new Error('BETA_READINESS_START_REFUSED');
 const m:Monitor={check,healthy:false,lastSuccess:undefined,inFlight:false,stopped:false,timer:undefined};
 current=m;await refresh(m);
 if(current!==m||!betaReadinessAvailable()) {
  if(current===m)stopBetaReadiness();
  throw new Error('BETA_READINESS_INITIAL_CHECK_FAILED');
 }
 schedule(m);
}
export function installBetaReadiness(app:Application,mode:'LOCAL_TEST'|'PRIVATE_SYNTHETIC_BETA'):void {
 if(mode==='LOCAL_TEST')return;
 if(mode!=='PRIVATE_SYNTHETIC_BETA')throw new Error('BETA_READINESS_MODE_REQUIRED');
 // This exact, read-only health handler is deliberately before ingress/JSON.
 // Local mode keeps the original health handler and ingress path unchanged.
 app.get('/health',(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Pragma','no-cache');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','HEAD'].includes(req.method)||req.path!=='/health') {
   res.status(404).json({ok:false});return;
  }
  if(typeof req.originalUrl!=='string'||req.originalUrl.includes('?')) {
   res.status(400).json({ok:false});return;
  }
  const ok=betaReadinessAvailable();
  res.status(ok?200:503).json({ok,service:'police-beta-readiness'});
 });
}
