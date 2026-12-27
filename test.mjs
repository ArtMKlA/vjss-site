import assert from 'node:assert/strict';
import worker,{AuthStore,passwordHash,validUpdate} from './src/index.mjs';
import {generateKeyPairSync} from 'node:crypto';
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const data=new Map(),storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v)),delete:async k=>data.delete(k),transaction:async f=>f(storage)};
const env={LOGIN_NAME:'test',PASSWORD_SALT:'test-salt-long-enough-123456789',GOOGLE_SERVICE_ACCOUNT_JSON:JSON.stringify({type:'service_account',client_email:'test@example.invalid',private_key:privateKey,private_key_id:'test'}),SHEET_ID:'test-sheet'};
env.PASSWORD_HASH=await passwordHash('test-password-very-long',env.PASSWORD_SALT);
const store=new AuthStore({storage},env);env.AUTH={idFromName:()=>1,get:()=>({fetch:(url,opts)=>store.fetch(new Request(url,opts))})};
let reads=0,writes=0,oauth=0;
globalThis.fetch=async (url,opts)=>{
 if(url==='https://oauth2.googleapis.com/token'){oauth++;assert(opts.body.get('assertion').split('.').length===3);return Response.json({access_token:'test-google-token',expires_in:3600})}
 assert(url.includes('/test-sheet/'));assert.equal(opts.headers.Authorization,'Bearer test-google-token');
 if(opts.method==='POST'){writes++;assert(validUpdate(JSON.parse(opts.body)));return Response.json({ok:true})}
 reads++;return Response.json({valueRanges:[]});
};
const host='https://auth.vujis.ru';const call=(path,{body,cookie,origin=host,method=body?'POST':'GET'}={})=>worker.fetch(new Request(host+path,{method,headers:{Origin:origin,...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined}),env);
assert.equal((await call('/api/read')).status,401);
assert.equal((await call('/api/login',{body:{username:'test',password:'incorrect'}})).status,401);
assert.equal((await call('/api/login',{body:{username:'test',password:'test-password-very-long'},origin:'https://foreign.invalid'})).status,403);
const r=await call('/api/login',{body:{username:'test',password:'test-password-very-long'}});assert.equal(r.status,200);const c=r.headers.get('Set-Cookie');assert(c.includes('HttpOnly')&&c.includes('Secure')&&c.includes('SameSite=Strict'));assert(!JSON.stringify(await r.json()).includes(c.split(';')[0].split('=')[1]));const cookie=c.split(';')[0];
assert.equal((await call('/api/session',{cookie})).status,200);
assert.equal((await call('/api/read',{cookie})).status,200);
const good={valueInputOption:'RAW',data:[{range:"'Центр'!B3",values:[['Радар']]}]};
assert.equal((await call('/api/update',{cookie,body:good})).status,200);
assert.equal((await call('/api/update',{cookie,body:good,origin:'https://foreign.invalid'})).status,403);
assert.equal((await call('/api/update',{cookie,body:{...good,extra:true}})).status,400);
assert.equal((await call('/api/update',{cookie,body:{valueInputOption:'RAW',data:[{range:"'Центр'!A1",values:[['bad']]}]}})).status,400);
assert.equal((await call('/api/read',{cookie:cookie+'x'})).status,401);
assert.equal((await call('/api/logout',{cookie,body:{}})).status,200);
assert.equal((await call('/api/session',{cookie})).status,401);
assert.equal(oauth,1);assert.equal(reads,1);assert.equal(writes,1);
for(let i=0;i<10;i++)assert.equal((await call('/api/login',{body:{username:'test',password:'incorrect'}})).status,401);
assert.equal((await call('/api/login',{body:{username:'test',password:'test-password-very-long'}})).status,429);
console.log('PASS login, rate limit, persistent session, revocation, tamper rejection, origin checks, constrained updates, signed Google service-account token cache');
