import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scanGuest,migrateGuest} from './guest-import.mjs';
function fixture(){
 const values=new Map(), rows=new Map();
 const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const put=(k,v)=>values.set(k,JSON.stringify(v));
 const me={kind:'personal',scope:'s',number:'0000000000'};
 const api=async(op,x)=>{
   if(op==='me')return me;
   assert.equal(x.scope,me.scope);
   const id=x.game+':'+x.slot;
   const old=rows.get(id)||{revision:0,payload:null};
   if(op==='load')return old;
   assert.equal(op,'save');
   if(old.revision!==x.revision)throw Error('stale');
   const saved={revision:x.revision+1,payload:x.payload};rows.set(id,saved);return saved;
 };
 const go=(opt={})=>migrateGuest({api,store,locks:{request:(_,f)=>f()},verifiedSignup:true,...opt});
 return {go,me,put,api,store,rows,values};
}
test('six titles, 10 numbered saves plus auto, three factories, no credential export',async()=>{
 const {go,put,rows,values}=fixture();
 put('vr1.book',{team:{lv:20,robots:[1,2]}});
 put('vr1.sid','private');put('vr1.run2',{session:{seed:12,id:'private'},log:[]});
 put('denki.line.v1.best',123);put('ponkotsu-town-v1',{ver:1,lv:[1],team:[0]});
 put('dcl.escape.midnight.v1',{version:1,stars:[1]});
 for(const k of ['auto',1,2,3,4,5,6,7,8,9,10])put('denko-biyori.v1.'+k,{version:1,lv:k});
 put('denko-biyori.v1.unlocked',['a']);
 for(const suffix of ['','.slot1','.slot2'])put('dc.factory-tycoon.line01.v1'+suffix,{version:1,level:2,pos:{}});
 const before=new Map(values);
 assert.equal((await go()).state,'complete');assert.equal(rows.size,17);
 for(const [k,v] of before)assert.equal(values.get(k),v);
 assert.equal(JSON.stringify([...rows]).includes('private'),false);
 assert.equal(rows.get('volt-rush:1').payload.parts['vr1.book'].team.lv,20);
 assert.equal(rows.get('denko-biyori:1').payload.parts['denko-biyori.v1.auto'].lv,'auto');
 assert.ok((await go()).results.every(r=>r.state==='done'));
});
test('lost response, retry, changed source and foreign logins',async()=>{
 const {go,api,me,rows,put}=fixture();put('denki.line.v1.best',1);
 assert.equal((await go({verifiedSignup:false})).state,'unclaimed');
 const r=await go({api:async(op,x)=>{const a=await api(op,x);if(op==='save')throw Error('offline');return a}});
 assert.equal(r.state,'review');assert.equal((await go()).results[0].state,'matched');
 assert.equal(rows.get('shiwake-line:1').revision,1);
 put('denko-biyori.v1.5',{version:1});assert.equal((await go()).state,'review');
 me.kind='official';assert.equal((await go()).state,'blocked');
 me.kind='regular';me.number='0000000011';assert.equal((await go()).state,'other-account');
});
test('cloud conflicts, deletion tombstones and concurrent edits',async()=>{
 const {go,put,rows}=fixture();put('denki.line.v1.best',10);
 const id='shiwake-line:1';rows.set(id,{revision:2,payload:null});
 assert.equal((await go()).results[0].state,'conflict');
 assert.equal((await go({decide:()=>{rows.set(id,{revision:3,payload:{best:20}});return 'local'}})).results[0].state,'conflict');
 assert.equal((await go({decide:()=> 'cloud'})).results[0].state,'kept-cloud');
 assert.equal(rows.get(id).payload.best,20);
});
test('corrupt and oversized data stay local',async()=>{
 const {store,put,go,rows}=fixture();store.setItem('vr1.book','{');
 put('denko-biyori.v1.10',{version:1,data:'A'.repeat(140000)});
 assert.equal(scanGuest(store).issues.length,2);
 assert.equal((await go()).state,'review');assert.equal(rows.size,0);
});

import worker from './worker.mjs';
import {database,fixture as createEnv} from './sqlite-test.mjs';
test('verified owner: copy with actual Worker handlers and SQL, read back, isolate official',async()=>{
 const env=createEnv(database());
 const jar=new Map(),tasks=[];
 let code;
 const old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
   assert.equal(url,'https://api.resend.com/emails');
   code=JSON.parse(init.body).text.match(/[0-9]{8}/)[0];
   return new Response('{}');
 };
 const api=async(route,data)=>{
   const req=new Request(env.MEMBER_ORIGIN+'/member-api/'+route,{method:'POST',
    headers:{Origin:env.MEMBER_ORIGIN,'X-DC-Account':'1','Content-Type':'application/json',
    Cookie:Array.from(jar,([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(data)});
   const res=await worker.fetch(req,env,{waitUntil:p=>tasks.push(p)});
   await Promise.all(tasks);
   for(const c of res.headers.getSetCookie()){
     const [k,v]=c.split(';')[0].split('=');
     if(v)jar.set(k,v);else jar.delete(k);
   }
   const result=await res.json();
   if(!res.ok)throw Error(result.error);
   return result;
 };
 try{
   await api('request',{email:env.OWNER_EMAIL,lang:'ja'});
   await api('verify',{code});
   const f=fixture();f.put('vr1.book',{team:{lv:20,robots:[1,2]}});
   assert.equal((await f.go({api})).results[0].state,'copied');
   const {scope}=await api('me',{});
   const slot={scope,game:'volt-rush',slot:1};
   assert.equal((await api('load',slot)).payload.parts['vr1.book'].team.lv,20);
   await api('switch',{scope});
   assert.equal((await f.go({api})).state,'blocked');
   const official=await api('me',{});
   assert.equal(official.saves.length,0);
   await assert.rejects(api('save',{...slot,revision:0,payload:{}}),/changed/);
 }finally{globalThis.fetch=old;env.MEMBERS.db.close()}
});

test('shared devices never claim, read or upload guest data',async()=>{
 const {go,values}=fixture();
 assert.equal((await go({sharedDevice:true,api:()=>assert.fail()})).state,'shared-device');
 assert.equal(values.size,0);
});
test('factory collision can keep both without overwriting a deleted or occupied slot',async()=>{
 const {go,rows,put}=fixture();
 put('dc.factory-tycoon.line01.v1',{version:1,level:18,pos:[1,1]});
 rows.set('factory-tycoon:1',{revision:2,payload:{level:24}});
 rows.set('factory-tycoon:2',{revision:1,payload:null});
 const result=await go({decide:({free})=>free===3?'separate':'later'});
 assert.equal(result.state,'complete');
 assert.equal(rows.get('factory-tycoon:1').payload.level,24);
 assert.equal(rows.get('factory-tycoon:2').payload,null);
 assert.ok(rows.get('factory-tycoon:3').payload.parts['dc.factory-tycoon.line01.v1.slot3']);
});
