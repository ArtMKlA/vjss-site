const ORIGINS=new Set(['https://auth.vujis.ru','https://vujis.ru']), COOKIE='__Host-vujis-session', SCOPE='https://www.googleapis.com/auth/spreadsheets';
const enc=new TextEncoder(), DAY=86400000, TTL=7*DAY;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const digest=async(s)=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
async function passwordHash(password,salt){
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256));
}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
const headers=()=>new Headers({'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Strict-Transport-Security':'max-age=31536000'});
function json(obj,status=200,extra={}){const h=headers();h.set('Content-Type','application/json; charset=utf-8');for(const[k,v]of Object.entries(extra))h.set(k,v);return new Response(JSON.stringify(obj),{status,headers:h})}
const cookie=(token,ttl)=>COOKIE+'='+token+'; Path=/; Max-Age='+Math.floor(ttl/1000)+'; Secure; HttpOnly; SameSite=Strict';
const credential=req=>(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
function configured(e){return Boolean(e.AUTH&&e.LOGIN_NAME&&/^[a-f0-9]{64}$/.test(e.PASSWORD_HASH||'')&&e.PASSWORD_SALT?.length>=24&&e.GOOGLE_SERVICE_ACCOUNT_JSON&&e.SHEET_ID)}
async function body(req,limit=16384){if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('BAD_BODY');if(Number(req.headers.get('Content-Length'))>limit)throw Error('BAD_BODY');const reader=req.body?.getReader();if(!reader)throw Error('BAD_BODY');let parts=[],length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw Error('BAD_BODY')}parts.push(value)}const bytes=new Uint8Array(length);let off=0;for(const p of parts){bytes.set(p,off);off+=p.length}return JSON.parse(new TextDecoder().decode(bytes))}
export class AuthStore{
 constructor(ctx,env){this.storage=ctx.storage;this.env=env}
 async fetch(req){
 const {action,token,username,password}=await req.json(),s=this.storage,now=Date.now();
 if(action==='login'){
  // Reserve attempts atomically before doing the expensive password computation.
  const allowed=await s.transaction(async tx=>{let a=await tx.get('attempts')||[];a=a.filter(t=>now-t<300000);if(a.length>=10)return false;a.push(now);await tx.put('attempts',a);return true});
  if(!allowed)return json({error:'RATE_LIMIT'},429);
  const h=await passwordHash(typeof password==='string'&&password.length<=256?password:'',this.env.PASSWORD_SALT);
  if(!equal(h,this.env.PASSWORD_HASH)||!equal(username,this.env.LOGIN_NAME))return json({error:'LOGIN_FAILED'},401);
  const key=random(),id=await digest(key);
  await s.transaction(async tx=>{let sessions=await tx.get('sessions')||{};for(const [k,v]of Object.entries(sessions))if(v.exp<=now||v.version!==this.env.PASSWORD_HASH)delete sessions[k];
  const keys=Object.keys(sessions).sort((a,b)=>sessions[a].exp-sessions[b].exp);while(keys.length>=20)delete sessions[keys.shift()];
  sessions[id]={exp:now+TTL,version:this.env.PASSWORD_HASH};await tx.put('sessions',sessions);await tx.delete('attempts')});
  return json({token:key,expiresAt:now+TTL});
 }
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(token))return json({error:'LOGIN_REQUIRED'},401);
 const id=await digest(token);
 if(action==='logout'){await s.transaction(async tx=>{const sessions=await tx.get('sessions')||{};delete sessions[id];await tx.put('sessions',sessions)});return json({ok:true})}
 const v=(await s.get('sessions')||{})[id];
 return v&&v.exp>now&&v.version===this.env.PASSWORD_HASH?json({connected:true,expiresAt:v.exp}):json({error:'LOGIN_REQUIRED'},401)
 }
}
function auth(env,data){return env.AUTH.get(env.AUTH.idFromName('vujis-single-account')).fetch('https://auth.internal/session',{method:'POST',body:JSON.stringify(data)})}
let cache;
class GoogleError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
async function googleFetch(url,options,stage,retry){
 for(let attempt=0;;attempt++){
  try{
   const r=await fetch(url,{...options,signal:AbortSignal.timeout(10000),redirect:'error'});
   if(retry&&attempt===0&&(r.status===429||r.status>=500)){await r.body?.cancel();continue}
   return r;
  }catch{if(!retry||attempt)throw new GoogleError(stage+'_NETWORK');}
 }
}
async function googleToken(env,force=false){
 let sa;try{sa=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON)}catch{throw new GoogleError('GOOGLE_KEY')}
 if(sa.type!=='service_account'||typeof sa.client_email!=='string'||!sa.private_key||!sa.private_key_id)throw new GoogleError('GOOGLE_KEY');
 if(!force&&cache?.email===sa.client_email&&cache?.kid===sa.private_key_id&&cache?.exp>Date.now()+60000)return cache.token;
 let assertion;const aud='https://oauth2.googleapis.com/token';
 try{
  const pem=sa.private_key.replace(/\\n/g,'\n');
  const keyBytes=Uint8Array.from(atob(pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'')),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('pkcs8',keyBytes,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const now=Math.floor(Date.now()/1000);
  const input=b64(enc.encode(JSON.stringify({alg:'RS256',typ:'JWT',kid:sa.private_key_id})))+'.'+b64(enc.encode(JSON.stringify({iss:sa.client_email,scope:SCOPE,aud,iat:now,exp:now+3600})));
  assertion=input+'.'+b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(input)));
 }catch{throw new GoogleError('GOOGLE_SIGN')}
 const r=await googleFetch(aud,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})},'GOOGLE_TOKEN',true);
 let v;try{v=await r.json()}catch{throw new GoogleError('GOOGLE_TOKEN_REPLY',r.status)}
 if(!r.ok||typeof v.access_token!=='string'||!Number.isFinite(Number(v.expires_in)))throw new GoogleError(v?.error==='invalid_grant'?'GOOGLE_GRANT':'GOOGLE_TOKEN_HTTP',r.status);
 cache={email:sa.client_email,kid:sa.private_key_id,token:v.access_token,exp:Date.now()+Math.min(Number(v.expires_in),3600)*1000};return cache.token
}
function readPath(){const q=new URLSearchParams();q.append('ranges',"'Центр'!A1:D50");q.append('ranges',"'Сообщества'!A1:F1000");q.set('fields','valueRanges(values)');return ':batchGet?'+q}
function validUpdate(body){
 if(!body||Object.keys(body).some(k=>!["valueInputOption","data"].includes(k))||body.valueInputOption!=='RAW'||!Array.isArray(body.data)||body.data.length<1||body.data.length>2)return false;
 return body.data.every(({range,values,...other})=>{
  if(Object.keys(other).length||!Array.isArray(values)||values.length!==1||!Array.isArray(values[0]))return false;
  const row=values[0];if(row.some(v=>typeof v!=='string'||v.length>300))return false;
  if(range==="'Центр'!B2")return row.length===1&&['Пауза','По расписанию'].includes(row[0]);
  if(range==="'Центр'!B3")return row.length===1&&['По плану','Проверить','Радар','Тексты','Фото'].includes(row[0]);
  let m=/^'Сообщества'!([AC])([2-9]|[1-9]\d{1,2}|1000):([FE])\2$/.exec(range||'');
  if(!m||(m[1]==='C'&&m[3]!=='E')||(m[1]==='A'&&m[3]!=='F'))return false;
  const fresh=m[1]==='A',i=fresh?2:0;
  if(row.length!==(fresh?6:3)||!/^([1-9]\d{0,12})?$/.test(row[i])||!['Пауза','Проверка','Работа'].includes(row[i+1])||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row[i+2]))return false;
  if(row[i+1]==='Работа'&&!row[i])return false;
  return !fresh||(/^[a-z][a-z0-9_]{0,40}$/.test(row[0])&&row[1].trim()&&row[3]==='Пауза'&&row[5].trim())
 })
}
// The public interface is packaged into one small compressed response. No user
// data is included in this bundle; private endpoints are still separate/no-store.
let shellPromise;
async function makeShell(env,origin){
 const files=await Promise.all(['/','/control.css','/control.js'].map(async path=>{
  const r=await env.ASSETS.fetch(new Request(origin+path,{headers:{'Accept-Encoding':'identity'}}));
  if(!r.ok)throw Error('SHELL_ASSET');return r.text();
 }));
 const [template,css,js]=files;
 if(/<\/script/i.test(js)||/<\/style/i.test(css))throw Error('SHELL_ASSET');
 const hash=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(js)))));
 const policy="script-src 'self' 'sha256-"+hash+"'";
 const html=template.replace("script-src 'self'",policy)
  .replace('<link rel="stylesheet" href="/control.css?v=22.3.2">',()=>'<style>'+css+'</style>')
  .replace('<script defer src="/control.js?v=22.3.2"></script>','')
  .replace('</body>',()=>'<script>'+js+'</script></body>');
 if(html.includes('src="/control.js')||html.includes('href="/control.css')||!html.includes(policy))throw Error('SHELL_ASSET');
 const bytes=enc.encode(html);
 const gzip=await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 return {bytes,gzip,policy};
}
async function shell(req,env,url){
 shellPromise??=makeShell(env,url.origin).catch(e=>{shellPromise=undefined;throw e});
 const {bytes,gzip,policy}=await shellPromise,h=headers();
 h.set('Content-Type','text/html; charset=utf-8');h.set('Vary','Accept-Encoding');
 h.set('Content-Security-Policy',h.get('Content-Security-Policy').replace("script-src 'self'",policy));
 const accepts=(req.headers.get('Accept-Encoding')||'').split(',').some(v=>/^gzip(?:\s*;\s*q=(?!0(?:\.0*)?$)[0-9.]+)?$/i.test(v.trim()));
 if(accepts)h.set('Content-Encoding','gzip');
 return new Response(req.method==='HEAD'?null:accepts?gzip:bytes,{headers:h,encodeBody:'manual'});
}
async function handle(req,env){
 const url=new URL(req.url),p=url.pathname;
 if(!ORIGINS.has(url.origin))return json({error:'NOT_FOUND'},404);
 if(p==='/health'&&req.method==='GET')return json({ready:configured(env),version:'22.3'});
 if(!p.startsWith('/api/')){
  if(!['GET','HEAD'].includes(req.method))return json({error:'NOT_FOUND'},404);
  if(p==='/'||p==='/index.html'){try{return await shell(req,env,url)}catch{/* keep original assets usable if bundling fails */}}
  const res=await env.ASSETS.fetch(req),h=new Headers(res.headers);for(const[k,v]of headers())h.set(k,v);
  // Only immutable, revisioned public assets are cached. HTML and private API stay no-store.
  if(res.ok&&['/control.js','/control.css'].includes(p)&&url.searchParams.get('v')==='22.3.2')h.set('Cache-Control','public, max-age=31536000, immutable');
  return new Response(res.body,{status:res.status,headers:h})
 }
 if((req.method==='POST'&&req.headers.get('Origin')!==url.origin)||req.headers.get('Sec-Fetch-Site')==='cross-site')return json({error:'FORBIDDEN'},403);
 if(!configured(env))return json({error:'NOT_CONFIGURED'},503);
 if(p==='/api/login'&&req.method==='POST'){
  let v;try{v=await body(req,2048)}catch{return json({error:'BAD_BODY'},400)}
  const r=await auth(env,{action:'login',username:v?.username,password:v?.password}),x=await r.json();
  if(!r.ok)return json(x,r.status);
  return json({connected:true,expiresAt:x.expiresAt},200,{'Set-Cookie':cookie(x.token,TTL)})
 }
 const token=credential(req);
 if(p==='/api/logout'&&req.method==='POST'){if(token)await auth(env,{action:'logout',token});return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(!token)return json({error:'LOGIN_REQUIRED'},401);
 const check=await auth(env,{action:'check',token});if(!check.ok)return json({error:'LOGIN_REQUIRED'},401,{'Set-Cookie':cookie('',0)});
 if(p==='/api/session'&&req.method==='GET')return json({...await check.json(),sheet:env.SHEET_ID});
 let tail,data;
 if(p==='/api/read'&&req.method==='GET')tail=readPath();
 else if(p==='/api/update'&&req.method==='POST'){try{data=await body(req);if(!validUpdate(data))throw Error()}catch{return json({error:'BAD_UPDATE'},400)}tail=':batchUpdate'}
 else return json({error:'NOT_FOUND'},404);
 const request=async(force)=>googleFetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(env.SHEET_ID)+'/values'+tail,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+await googleToken(env,force),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined},'SHEETS',!data);
 try{let r=await request(false);if(r.status===401&&!data)r=await request(true);
 if(!r.ok)return json({error:'SHEETS_ERROR',status:r.status},502);
 try{return json(await r.json())}catch{throw new GoogleError('SHEETS_REPLY',r.status)}
 }catch(e){if(e instanceof GoogleError)return json({error:e.code,...(e.status?{status:e.status}:{})},502);throw e}
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return json({error:'SERVICE_UNAVAILABLE'},503)}}};
export {validUpdate,passwordHash};
