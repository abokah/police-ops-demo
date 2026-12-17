// ISOLATED TRANSPORT PROBE — NOT THE POLICE BACKEND.
// Download this JavaScript artifact; save/rename it to server.cjs in:
// C:\Develop\Police\PoliceAppPhase1\RenderTransportProbe
// No package dependencies; Node built-ins only. Do not copy .env here.
// First run: node server.cjs --self-test (NO listener or network requests).
// Optional explicit later modes: --serve-local or --serve-render.
// Do NOT deploy before the separate Git/source and service-configuration review.
//
// NEVER imports the application, Express, JWT, pg, dotenv, photos or prior helpers.
// NEVER reads .env, files, DB/JWT secrets or certificates; no files or records written.
// NEVER initiates outbound HTTP/DB/DNS requests. Serving mode accepts inbound HTTP.
// Does not authenticate users or recognize req.secure/req.ip: Express is NOT loaded.
// Public endpoints return fixed enums/counts/booleans ONLY, not actual IPs, hosts,
// arbitrary header values, tokens, cookies, credentials, query strings or bodies.
// Requests carrying Authorization/Cookie headers or request bodies are refused.
// It does not log requests or errors' raw details. Provider logging is not audited.
//
// GET/HEAD /health: probe availability ONLY, NOT application/database readiness.
// GET/HEAD /transport-check: sanitized header observations, NOT trusted assertions.
// Spoof sentinels are inert public test labels, NEVER identity/authentication.
// Observations alone are NOT a stable provider guarantee or approved proxy policy.
// Keep real application HTTPS, authorization and IP-throttle checks unchanged.
'use strict';
const http=require('node:http');
const net=require('node:net');
const assert=require('node:assert/strict');
// Schema 2 adds an exact existing-rule boolean and address-free chain summaries.
const SCHEMA=2;
const FOR_SENTINEL='198.51.100.77';
const HOST_SENTINEL='probe-client.invalid';
const PROTO_SENTINEL='probe-not-https';
const SAFE_HEADERS=Object.freeze({
 'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache',
 'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
 'X-Robots-Tag':'noindex, nofollow, noarchive','Connection':'close'
});
// Mirrors the existing PRIVATE_HTTPS_BACKEND_MVP_V1 rule; observation only.
// A broad LOOPBACK classification alone does NOT imply this narrower match.
function matchesExistingExactLoopbackRule(value){
 return value==='127.0.0.1'||value==='::1'||value==='::ffff:127.0.0.1';
}
function peerClass(value){
 if(typeof value!=='string'||value.length>80)return 'UNKNOWN';
 let ip=value.toLowerCase();
 if(ip.startsWith('::ffff:')&&net.isIP(ip.slice(7))===4)ip=ip.slice(7);
 const family=net.isIP(ip);if(!family)return 'UNKNOWN';
 if(ip==='::1'||(family===4&&ip.startsWith('127.')))return 'LOOPBACK';
 if(family===4){
  const p=ip.split('.').map(Number);
  if(p[0]===10||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168))return 'PRIVATE_V4';
  if(p[0]===169&&p[1]===254)return 'LINK_LOCAL_V4';
  return 'OTHER_VALID_V4';
 }
 if(/^f[cd][0-9a-f]{2}:/.test(ip))return 'PRIVATE_V6';
 if(/^fe[89ab][0-9a-f]:/.test(ip))return 'LINK_LOCAL_V6';
 return 'OTHER_VALID_V6';
}
function headerShape(value,kind){
 if(value===undefined)return 'MISSING';
 if(Array.isArray(value))return 'ARRAY_NOT_INTERPRETED';
 if(typeof value!=='string'||value.length>2048)return 'INVALID_OR_OVER_LIMIT';
 if(kind==='proto'){
  if(value==='https')return 'HTTPS';if(value==='http')return 'HTTP';
  if(value===PROTO_SENTINEL)return 'PROBE_SENTINEL';
  return 'OTHER_OR_MULTIPLE';
 }
 if(kind==='host')return value.toLowerCase()===HOST_SENTINEL?'PROBE_SENTINEL':'OTHER_PRESENT';
 return 'OTHER_PRESENT';
}
function forShape(value){
 if(value===undefined)return {shape:'MISSING'};
 if(typeof value!=='string'||value.length>2048)return {shape:'INVALID_OR_OVER_LIMIT'};
 const entries=value.split(',').map(s=>s.trim());
 if(entries.length>16)return {shape:'TOO_MANY_ENTRIES'};
 const sentinel=entry=>entry===FOR_SENTINEL||entry.toLowerCase()==='::ffff:'+FOR_SENTINEL;
 return {shape:'PARSED_AS_UNTRUSTED_DATA',entryCount:entries.length,
  distinctLiteralEntryCount:new Set(entries.map(e=>e.toLowerCase())).size,
  rightmostPeerClass:peerClass(entries.at(-1)),
  allEntriesAreBareIpLiterals:entries.every(e=>net.isIP(e)!==0),
  probeSentinelPresent:entries.some(sentinel),rightmostIsProbeSentinel:sentinel(entries.at(-1))};
}
function occurrenceCount(rawHeaders,name){
 if(!Array.isArray(rawHeaders)||rawHeaders.length>128)return null;
 let count=0;
 for(let i=0;i<rawHeaders.length;i+=2)if(typeof rawHeaders[i]==='string'&&rawHeaders[i].toLowerCase()===name)count++;
 return count;
}
function answer(req){
 const headers=req.headers||{},method=req.method,url=req.url;
 if(method!=='GET'&&method!=='HEAD')return {status:405,body:{code:'PROBE_GET_OR_HEAD_ONLY'},extra:{Allow:'GET, HEAD'}};
 if(headers.authorization!==undefined||headers.cookie!==undefined)return {status:400,body:{code:'PROBE_SEND_NO_CREDENTIALS'}};
 if(headers['transfer-encoding']!==undefined||(headers['content-length']!==undefined&&headers['content-length']!=='0'))
  return {status:400,body:{code:'PROBE_SEND_NO_BODY'}};
 if(url==='/health')return {status:200,body:{ok:true,service:'isolated-transport-probe',applicationOrDatabaseReadiness:false}};
 if(url!=='/transport-check')return {status:404,body:{code:'PROBE_ROUTE_NOT_FOUND'}};
 return {status:200,body:{probeSchema:SCHEMA,meaning:'UNTRUSTED_OBSERVATIONS_NOT_PROXY_AUTHORIZATION',
  socketEncrypted:req.socket?.encrypted===true,socketPeerClass:peerClass(req.socket?.remoteAddress),
  socketPeerMatchesExistingExactLoopbackRule:matchesExistingExactLoopbackRule(req.socket?.remoteAddress),
  forwardedProto:headerShape(headers['x-forwarded-proto'],'proto'),
  forwardedHost:headerShape(headers['x-forwarded-host'],'host'),forwardedFor:forShape(headers['x-forwarded-for']),
  forwardedHeaderOccurrences:{proto:occurrenceCount(req.rawHeaders,'x-forwarded-proto'),
   host:occurrenceCount(req.rawHeaders,'x-forwarded-host'),for:occurrenceCount(req.rawHeaders,'x-forwarded-for')},
  actualAddressesHostsAndArbitraryHeaderValuesReturned:false,applicationAuthenticationOrDatabaseLoaded:false}};
}
function send(req,res){
 try{
  const result=answer(req),body=Buffer.from(JSON.stringify(result.body)+'\n','utf8');
  res.writeHead(result.status,{...SAFE_HEADERS,...(result.extra||{}),'Content-Length':String(body.length)});
  res.end(req.method==='HEAD'?undefined:body);
 }catch{
  // Fixed error only: no request, header, peer, token, body or raw error logging.
  if(!res.headersSent){const body=Buffer.from('{"code":"PROBE_UNAVAILABLE"}\n','utf8');
   res.writeHead(500,{...SAFE_HEADERS,'Content-Length':String(body.length)});res.end(req.method==='HEAD'?undefined:body);
  }else res.destroy();
 }
}
function selfTests(){
 let count=0;
 const test=(label,work)=>{work();count++;console.log('PASS '+label);};
 const request=(values={})=>({method:'GET',url:'/transport-check',headers:{},rawHeaders:[],socket:{remoteAddress:'127.0.0.1',encrypted:false},...values});
 test('LOOPBACK_IPV4',()=>assert.equal(peerClass('127.0.0.1'),'LOOPBACK'));
 test('LOOPBACK_IPV6',()=>assert.equal(peerClass('::1'),'LOOPBACK'));
 test('MAPPED_LOOPBACK',()=>assert.equal(peerClass('::ffff:127.0.0.1'),'LOOPBACK'));
 test('PRIVATE_IPV4_ENUM_ONLY',()=>assert.equal(peerClass('10.20.30.40'),'PRIVATE_V4'));
 test('MAPPED_PRIVATE_IPV4_ENUM_ONLY',()=>assert.equal(peerClass('::ffff:192.168.10.2'),'PRIVATE_V4'));
 test('PRIVATE_IPV6_ENUM_ONLY',()=>assert.equal(peerClass('fd12::1'),'PRIVATE_V6'));
 test('INVALID_PEER_NOT_ECHOED',()=>assert.equal(peerClass('do-not-echo-this'),'UNKNOWN'));
 test('EXACT_EXISTING_RULE_IPV4',()=>assert.equal(matchesExistingExactLoopbackRule('127.0.0.1'),true));
 test('EXACT_EXISTING_RULE_IPV6',()=>assert.equal(matchesExistingExactLoopbackRule('::1'),true));
 test('EXACT_EXISTING_RULE_MAPPED_IPV4',()=>assert.equal(matchesExistingExactLoopbackRule('::ffff:127.0.0.1'),true));
 test('OTHER_LOOPBACK_IS_NOT_AUTOMATICALLY_TRUSTED',()=>assert.equal(matchesExistingExactLoopbackRule('127.0.0.2'),false));
 test('PRIVATE_PEER_IS_NOT_AUTOMATICALLY_TRUSTED',()=>assert.equal(matchesExistingExactLoopbackRule('10.20.30.40'),false));
 test('UNKNOWN_PEER_NOT_TRUSTED',()=>assert.equal(matchesExistingExactLoopbackRule(undefined),false));
 test('BROAD_CLASS_IS_NOT_EXACT_RULE',()=>{assert.equal(peerClass('127.0.0.2'),'LOOPBACK');assert.equal(matchesExistingExactLoopbackRule('127.0.0.2'),false);});
 test('RIGHTMOST_CLASSIFICATION_WITHOUT_ADDRESS',()=>{const v=forShape(FOR_SENTINEL+', 10.20.30.40');assert.equal(v.rightmostPeerClass,'PRIVATE_V4');assert.equal(JSON.stringify(v).includes('10.20.30.40'),false);});
 test('DISTINCT_LITERAL_COUNT_NOT_IP_DISCLOSURE',()=>assert.equal(forShape('203.0.113.99, 203.0.113.99').distinctLiteralEntryCount,1));
 test('DIAGNOSTIC_REPORTS_EXACT_RULE_BOOLEAN',()=>{assert.equal(answer(request()).body.socketPeerMatchesExistingExactLoopbackRule,true);assert.equal(answer(request({socket:{remoteAddress:'127.0.0.2'}})).body.socketPeerMatchesExistingExactLoopbackRule,false);});
 test('MISSING_PROTO',()=>assert.equal(headerShape(undefined,'proto'),'MISSING'));
 test('EXACT_HTTPS_OBSERVATION',()=>assert.equal(headerShape('https','proto'),'HTTPS'));
 test('EXACT_HTTP_OBSERVATION',()=>assert.equal(headerShape('http','proto'),'HTTP'));
 test('PROTO_SENTINEL_OBSERVATION',()=>assert.equal(headerShape(PROTO_SENTINEL,'proto'),'PROBE_SENTINEL'));
 test('PROTO_CHAIN_NOT_TRUSTED',()=>assert.equal(headerShape('https,http','proto'),'OTHER_OR_MULTIPLE'));
 test('PROTO_ARRAY_NOT_TRUSTED',()=>assert.equal(headerShape(['https'],'proto'),'ARRAY_NOT_INTERPRETED'));
 test('HOST_SENTINEL_ENUM_ONLY',()=>assert.equal(headerShape(HOST_SENTINEL,'host'),'PROBE_SENTINEL'));
 test('OTHER_HOST_WITHHELD',()=>assert.equal(headerShape('do-not-echo-this','host'),'OTHER_PRESENT'));
 test('MISSING_FORWARDING_CHAIN',()=>assert.equal(forShape(undefined).shape,'MISSING'));
 test('SENTINEL_LAST_IS_DETECTABLE',()=>{const v=forShape(FOR_SENTINEL);assert.equal(v.probeSentinelPresent,true);assert.equal(v.rightmostIsProbeSentinel,true);});
 test('APPENDED_ADDRESS_IS_NOT_RETURNED',()=>{const v=forShape(FOR_SENTINEL+', 203.0.113.99');assert.equal(v.entryCount,2);assert.equal(v.rightmostIsProbeSentinel,false);assert.equal(JSON.stringify(v).includes('203.0.113.99'),false);});
 test('INVALID_CHAIN_NOT_TRUSTED',()=>assert.equal(forShape('do-not-echo-this').allEntriesAreBareIpLiterals,false));
 test('BOUNDED_CHAIN_ENTRY_COUNT',()=>assert.equal(forShape(Array(17).fill(FOR_SENTINEL).join(',')).shape,'TOO_MANY_ENTRIES'));
 test('BOUNDED_HEADER_LENGTH',()=>assert.equal(forShape('x'.repeat(2049)).shape,'INVALID_OR_OVER_LIMIT'));
 test('DUPLICATE_HEADER_COUNT_WITHOUT_VALUES',()=>assert.equal(occurrenceCount(['X-Forwarded-Proto','a','x-forwarded-proto','b'],'x-forwarded-proto'),2));
 test('HEALTH_IS_NOT_APP_READINESS',()=>{const a=answer(request({url:'/health'}));assert.equal(a.status,200);assert.equal(a.body.applicationOrDatabaseReadiness,false);});
 test('HEAD_ALLOWED',()=>assert.equal(answer(request({method:'HEAD'})).status,200));
 test('POST_REFUSED',()=>assert.equal(answer(request({method:'POST'})).status,405));
 test('AUTHORIZATION_REFUSED',()=>assert.equal(answer(request({headers:{authorization:'inert-test-only'}})).status,400));
 test('COOKIE_REFUSED',()=>assert.equal(answer(request({headers:{cookie:'inert-test-only'}})).status,400));
 test('BODY_REFUSED',()=>assert.equal(answer(request({headers:{'content-length':'1'}})).status,400));
 test('TRANSFER_ENCODING_REFUSED',()=>assert.equal(answer(request({headers:{'transfer-encoding':'chunked'}})).status,400));
 test('QUERY_STRING_REFUSED_NOT_ECHOED',()=>{const a=answer(request({url:'/transport-check?do-not-echo-this'}));assert.equal(a.status,404);assert.equal(JSON.stringify(a).includes('do-not-echo-this'),false);});
 test('NO_BODY_ACCESS',()=>{const req=request();Object.defineProperty(req,'body',{get(){throw new Error('BODY_MUST_NOT_BE_READ');}});assert.equal(answer(req).status,200);});
 test('RAW_ADDRESSES_HOSTS_AND_HEADERS_NOT_RETURNED',()=>{
  const a=answer(request({socket:{remoteAddress:'10.29.38.47',encrypted:false},headers:{host:'do-not-echo-host.invalid',
   'x-forwarded-host':'do-not-echo-host.invalid','x-forwarded-proto':'do-not-echo-proto','x-forwarded-for':'203.0.113.99'}}));
  const text=JSON.stringify(a);for(const literal of ['10.29.38.47','203.0.113.99','do-not-echo'])assert.equal(text.includes(literal),false);
  assert.equal(a.body.applicationAuthenticationOrDatabaseLoaded,false);
 });
 console.log('TransportProbeSelfTestsPassed='+count);console.log('ISOLATED_TRANSPORT_PROBE_SELF_TEST_PASSED');
 console.log('HttpListenerOpened=false');console.log('OutboundNetworkRequestsInitiated=false');
 console.log('ApplicationDatabaseJwtOrPhotoModulesLoaded=false');console.log('EnvOrCertificateFilesRead=false');
 console.log('FilesOrDatabaseRecordsWritten=false');console.log('ActualHostedForwardingAndProxyTrust=NOT_VERIFIED');
 console.log('BackendOrBetaDeploymentReady=false');
}
function serve(mode){
 const render=mode==='--serve-render';
 // RENDER marker is only an accidental-launch check, NOT proxy authentication.
 if(render&&process.env.RENDER!=='true')throw new Error('RENDER_LAUNCH_MARKER_REQUIRED');
 const value=process.env.PORT||(render?'':'4001');
 if(!/^[1-9][0-9]{0,4}$/.test(value)||Number(value)>65535)throw new Error('VALID_EXPLICIT_PORT_REQUIRED');
 const port=Number(value),host=render?'0.0.0.0':'127.0.0.1';
 const server=http.createServer({maxHeaderSize:8192,requestTimeout:5000,headersTimeout:5000,keepAliveTimeout:1000},send);
 server.maxHeadersCount=32;server.maxRequestsPerSocket=5;server.setTimeout(8000,socket=>socket.destroy());
 server.on('clientError',(_error,socket)=>{
  if(socket.writable)socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');else socket.destroy();
 });
 server.on('error',()=>{console.error('ISOLATED_TRANSPORT_PROBE_LISTENER_FAILED');process.exitCode=1;});
 server.listen(port,host,()=>{
  console.log('ISOLATED_TRANSPORT_PROBE_LISTENING');
  console.log('BindProfile='+(render?'RENDER_DIAGNOSTIC_ONLY':'LOOPBACK_DIAGNOSTIC_ONLY'));
  console.log('ApplicationDatabaseJwtOrPhotoModulesLoaded=false');console.log('RequestHeaderBodyOrAddressLogging=false');
  console.log('ProxyTrustPolicy=NONE_OBSERVATION_ONLY');
 });
 let stopping=false;
 function stop(){if(stopping)return;stopping=true;server.close();server.closeIdleConnections();const timer=setTimeout(()=>server.closeAllConnections(),7000);timer.unref();}
 process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
try{
 const args=process.argv.slice(2);
 if(args.length!==1||!['--self-test','--serve-local','--serve-render'].includes(args[0]))throw new Error('EXPLICIT_PROBE_MODE_REQUIRED');
 if(args[0]==='--self-test')selfTests();else serve(args[0]);
}catch{
 process.exitCode=1;console.error('ISOLATED_TRANSPORT_PROBE_STOPPED');
 console.error('Use the explicit reviewed mode. Do not add credentials or copy .env.');
 console.error('For self-test failures, share only the last PASS line and this fixed status.');
}
