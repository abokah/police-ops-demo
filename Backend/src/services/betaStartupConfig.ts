// Startup validation only; this does not authorize requests or prove entropy.
// Local test defaults remain local. Render beta requires explicit configuration.
export type ReviewedBackendMode='LOCAL_TEST'|'PRIVATE_SYNTHETIC_BETA';
type Settings=Readonly<{PORT:number;DATABASE_URL:string;JWT_SECRET:string}>;
type Variables=Readonly<Record<string,string|undefined>>;
export type ReviewedBackendStartup=Readonly<{mode:ReviewedBackendMode;host:'127.0.0.1'|'0.0.0.0';port:number}>;
function refused():never {throw new Error('BACKEND_STARTUP_CONFIGURATION_REFUSED');}
export function reviewedBackendStartup(e:Settings,v:Variables,mode:ReviewedBackendMode):ReviewedBackendStartup {
 if(mode!=='LOCAL_TEST'&&mode!=='PRIVATE_SYNTHETIC_BETA')refused();
 if(!Number.isInteger(e.PORT)||e.PORT<1||e.PORT>65535)refused();
 if(mode==='LOCAL_TEST') {
  // Never silently run the local-default profile on the chosen hosted platform.
  if(v.RENDER==='true')refused();
  return Object.freeze({mode,host:'127.0.0.1',port:e.PORT});
 }
 // Provider marker is an accidental-launch check, NOT proxy authentication.
 if(v.RENDER!=='true'||v.NODE_TLS_REJECT_UNAUTHORIZED==='0')refused();
 const rawPort=v.PORT;
 if(typeof rawPort!=='string'||!/^[1-9][0-9]{0,4}$/.test(rawPort)||Number(rawPort)!==e.PORT)refused();
 const secret=v.JWT_SECRET;
 if(typeof secret!=='string'||secret!==e.JWT_SECRET||secret==='change-me-in-production'
  ||Buffer.byteLength(secret,'utf8')<32||Buffer.byteLength(secret,'utf8')>4096
  ||/\s/.test(secret)||/^(.)\1+$/u.test(secret))refused();
 // Length/placeholder checks cannot establish randomness or safe secret custody.
 const database=v.DATABASE_URL;
 if(typeof database!=='string'||!database||database!==e.DATABASE_URL||database!==database.trim())refused();
 // The existing deployment pool validates exact role, endpoint, URI and CA/TLS.
 return Object.freeze({mode,host:'0.0.0.0',port:e.PORT});
}
