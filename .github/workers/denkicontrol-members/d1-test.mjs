import {readFileSync} from 'node:fs';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {build} from 'esbuild';
import {strict as assert} from 'node:assert';
import {fixture} from './sqlite-test.mjs';

const {MEMBERS,...bindings}=fixture(null);
const origin=bindings.MEMBER_ORIGIN;
const script=(await build({entryPoints:['worker.mjs'],bundle:true,format:'esm',write:false})).outputFiles[0].text.replaceAll('api.resend.com','mail.example.invalid');
const codes=[];
const mf=new Miniflare(convertV4MiniflareOptions({
  cf:false,modules:true,script,compatibilityDate:'2026-11-01',d1Databases:['MEMBERS'],bindings,
  outboundService:async req=>{
    assert.equal(req.url,'https://mail.example.invalid/emails');
    const body=await req.json();
    assert.deepEqual(body.to,[bindings.OWNER_EMAIL]);
    codes.push(body.text.match(/[0-9]{8}/)[0]);
    return Response.json({id:'test'});
  }
}));
try {
 const db=await mf.getD1Database('MEMBERS');
 const file=path=>readFileSync(new URL(path,import.meta.url),'utf8');
 for(const name of ['0001_two_owners','0002_verified_access']){
   const sql=file('./migrations/'+name+'.sql').replace(/^--.*$/gm,'').trim();
   const stmts=sql.split(/;\s*\n(?=CREATE|INSERT|SELECT)/).map(part=>db.prepare(part.trim()));
   await db.batch(stmts);
 }
 const guard=await db.prepare(file('check-reservations.sql').trim().split('\n')[1]).first();
 assert.deepEqual({...guard},{accounts:2,distinct_accounts:2,reserved:2,total_numbers:2,guards:7});
 assert.equal((await db.prepare(file('check-access.sql')).all()).results[0].email,'unverified');
 const doc=await mf.dispatchFetch(origin+'/account-check/');
 const html=await doc.text();
 assert.equal(doc.status,200);
 const scriptText=html.match(/<script nonce="[^"]+">([\s\S]+)<\/script>/)[1];
 new Function(scriptText);
 const api=async(route,body={},cookie='')=>{
   const r=await mf.dispatchFetch(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,
     'X-DC-Account':'1','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)});
   if (route==='request') for(let i=0;i<50 && !codes.length;i++) await new Promise(r=>setTimeout(r,20));
   return {status:r.status,body:await r.json(),cookie:r.headers.getSetCookie().map(v=>v.split(';')[0]).filter(v=>!v.endsWith('=')).join('; ')};
 };
 const req=await api('request',{email:bindings.OWNER_EMAIL,lang:'ja'});
 assert.equal(req.status,200);
 assert.equal(codes.length,1);
 const results=await Promise.all([1,2].map(()=>api('verify',{code:codes[0]},req.cookie)));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
 const login=results.find(r=>r.status===200);
 const me=await api('me',{},login.cookie);
 assert.equal(me.body.number,'0000000000');
 const {earned,...profile}=me.body.profile;
 profile.name='テスト';
 const change=await api('profile',{revision:0,scope:me.body.scope,profile},login.cookie);
 assert.equal(change.body.revision,1);
 const save={scope:me.body.scope,game:'factory-tycoon',slot:1,revision:0};
 const race=await Promise.all([5,22].map(lv=>api('save',{...save,payload:{lv}},login.cookie)));
 assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
 const switched=await api('switch',{scope:me.body.scope},login.cookie);
 const other=await api('me',{},switched.cookie);
 assert.equal(other.body.number,'FFFFFFFFFF');
 assert.equal(other.body.profile.name,'');
 assert.equal(other.body.saves.length,0);
 assert.equal((await api('me',{},login.cookie)).status,401);
 assert.equal((await api('logout-all',{scope:other.body.scope},switched.cookie)).status,200);
 assert.equal((await api('me',{},switched.cookie)).status,401);
 console.log('Local Worker + D1 passed. Two reservations, single verification, concurrent save conflict, profile isolation, logout.');
} finally {await mf.dispose();}
