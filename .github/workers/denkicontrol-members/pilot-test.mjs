import {strict as assert} from 'node:assert';
import {test,after} from 'node:test';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from './worker.mjs';
import {database,fixture} from './sqlite-test.mjs';
import {articles} from './catalog.mjs';
const folder=mkdtempSync(join(tmpdir(),'dc-member-')),dbFile=join(folder,'db.sqlite');
const env=fixture(database(dbFile,false)), origin=env.MEMBER_ORIGIN;
env.MODE='invitation';env.PILOT_ORIGIN=origin;env.PILOT_INVITES='a@example.invalid,b@example.invalid,c@example.invalid';
Object.assign(env,{ADMIN_READ_ENABLED:'1',ADMIN_WRITE_ENABLED:'1',ADMIN_USER_ID:'12345678-0000-0000-0000-000000000000',ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'});
const db=env.MEMBERS.db;
db.exec(readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8'));
const tickets=[],messages=[], originalFetch=globalThis.fetch, realNow=Date.now;
let now=realNow(),providerFailure=false;
Date.now=()=>now;
const advance=seconds=>{now+=seconds*1000;};
globalThis.fetch=async(url,init)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:env.ADMIN_USER_ID,role:'authenticated',is_anonymous:false});
  assert.equal(url,'https://api.resend.com/emails');
  const data=JSON.parse(init.body);
  assert(env.PILOT_INVITES.split(',').includes(data.to[0]));
  if(providerFailure) return new Response('',{status:503});
  assert.match(data.from,/Support|サポート/);
  const ticket=data.html.match(/account-check\/#fill=([0-9a-f]{72})"/)[1];
  assert.ok(data.text.includes('#fill='+ticket));
  tickets.push(ticket);
  messages.push(data.text.match(/[0-9]{8}/)[0]);
  return new Response('{}',{status:200});
};
after(()=>{Date.now=realNow;globalThis.fetch=originalFetch;env.MEMBERS.db.close();rmSync(folder,{recursive:true});});
function client(other={}) {
  const jar={...other};
  return {jar,async call(route,data={},status=200,changes={}) {
    const pending=[];
    const req=new Request(origin+'/member-api/'+route,{
      method:'POST', headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',
       Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; '),...changes},
      body:JSON.stringify(data)});
    const response=await worker.fetch(req,env,{waitUntil(p){pending.push(p);}});
    await Promise.all(pending);
    const result=await response.json();
    assert.equal(response.status,status,route+' returned '+response.status+' '+(result.error||''));
    for(const value of response.headers.getSetCookie()){
      assert.match(value,/Path=\/; Secure; HttpOnly; SameSite=Strict/);
      const [k,v]=value.split(';')[0].split('=');
      if(v) jar[k]=v; else delete jar[k];
    }
    assert.equal(response.headers.get('Cache-Control'),'private, no-store');
    return result;
  }};
}
async function send(c,mail=env.OWNER_EMAIL) {
  advance(61);
  await c.call('request',{email:mail,lang:'ja',consent:true});
  return messages.at(-1);
}
async function login(c,mail) {
  const code=await send(c,mail);
  await c.call('verify',{code});
  return c.call('me');
}

async function admin(input,status=200){
 const response=await worker.fetch(new Request(origin+'/admin/members',{method:input?'POST':'GET',headers:{Origin:'https://denkicontrol.com',Authorization:'Bearer abcdef12345678900000','Content-Type':'application/json'},body:JSON.stringify(input)}),env,{});
 assert.equal(response.status,status,JSON.stringify(input));return response.json();
}
async function decide(action,number='',ticket=0){
 return admin({action,number,ticket,version:(await admin()).version,reason:'test'});
}
const a=client(),b=client(),c=client(),mail='a@example.invalid',other='b@example.invalid';
let first,second;
test('closed by default, approved address only, no account before verification',async()=>{
 await a.call('request',{email:mail,lang:'ja'},400);
 await send(a,mail);assert.equal(messages.length,0);
 await decide('受付を再開');
 await send(b,'guest@example.invalid');assert.equal(messages.length,0);
 const code=await send(a,mail);assert.equal(messages.length,1);
 await decide('受付を停止');await a.call('verify',{code},401);
 assert.equal((await admin()).total,0);
 await decide('受付を再開');
 first=await login(a,mail);assert.equal(first.number,'0000000010');
 second=await login(b,other);assert.equal(second.number,'0000000011');
 await a.call('switch',{scope:first.scope},403);
 assert.equal((await admin()).total,2);
});
const profile=(r,name,revision=0,photo='')=>{
 const {earned,...editable}=r.profile;
 return {scope:r.scope,revision,profile:{...editable,name,photo}};
};
test('normalized uniqueness, holds, first rename and cooldown',async()=>{
 await a.call('profile',profile(first,'Ｓａｋｕｒａ'));
 await b.call('profile',profile(second,'sakura'),409);
 await a.call('profile',profile(first,'あおぞら',1));
 await b.call('profile',profile(second,'sakura'),409);
 await a.call('profile',profile(first,'変更',2),409);
 const third=await login(c,'c@example.invalid');
 await c.call('profile',profile(third,'テスト組'));
 assert.equal((await admin()).total,3);
});
test('pilot sign-in never transfers browser saves, even on a second device',async()=>{
 await decide('受付を停止');
 const slot={game:'factory-tycoon',slot:1};
 await a.call('save',{scope:first.scope,...slot,revision:0,payload:{lv:24}},403);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_save').get().n,0);
 const y=client(),r=await login(y,mail);
 assert.equal(r.number,first.number);
 await y.call('load',{scope:r.scope,...slot},403);
 assert.deepEqual(r.saves,[]);
 await y.call('save',{scope:r.scope,...slot,revision:0,payload:{lv:1}},403);
 const copy=await y.call('export',{scope:r.scope});
 assert.equal(copy.number,first.number);
 assert.ok(copy.profile.name);
 assert.deepEqual(Object.keys(copy).sort(),['exportedAt','format','number','profile']);
 assert.doesNotMatch(JSON.stringify(copy),/mail_key|subject|normalized|holds|example\.invalid/);
 await y.call('export',{scope:second.scope},409);
 await y.call('export',{scope:r.scope,subject:'other'},400);
 assert.equal((await admin()).sync,0);
 assert.equal((await admin()).total,3);
});
test('old picture cannot be approved, new picture and reports enter separate queues',async()=>{
 await b.call('profile',profile(second,'ひまわり',0,Buffer.alloc(65536,1).toString('base64')));
 const old=(await admin()).queue[0].id;
 await b.call('profile',profile(second,'ひまわり',1,Buffer.alloc(65536,2).toString('base64')));
 await admin({version:(await admin()).version,action:'承認',number:second.number,ticket:old,reason:'test'},409);
 await decide('承認',second.number,(await admin()).queue[0].id);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_picture').get().n,1);
 await a.call('report',{scope:first.scope,number:second.number,reason:'report'});
 const state=await admin();assert.equal(state.pending,1);
 await decide('7日間停止',second.number,state.queue[0].id);
 await b.call('me',{},401);
 await admin({version:state.version,action:'停止解除',number:second.number,ticket:0,reason:'stale'},409);
 await decide('停止解除',second.number);
 second=await login(b,other);
 assert.equal(second.profile.name,'ひまわり');
});
test('closure protects private profile, undo and mail metrics',async()=>{
 assert.equal((await b.call('export',{scope:second.scope})).saves,undefined);
 await b.call('close',{scope:second.scope});
 assert.ok((await b.call('me')).closedAt);
 await b.call('export',{scope:second.scope},403);
 await b.call('name-check',{scope:second.scope,name:'別名'},403);
 await b.call('restore',{scope:second.scope});
 assert.equal((await b.call('me')).profile.name,'ひまわり');
 const state=await admin();assert.equal(state.monthly,messages.length);assert.equal(state.failed,1);
});

test('revoked invites cannot register and mail reserve keeps existing logins available',async()=>{
 const client4=client(),mail4='d@example.invalid';
 await decide('受付を再開');
 env.PILOT_INVITES+=','+mail4;
 const code=await send(client4,mail4);
 env.PILOT_INVITES=env.PILOT_INVITES.replace(','+mail4,'');
 await client4.call('verify',{code},401);
 env.PILOT_INVITES+=','+mail4;
 db.exec("UPDATE dc_meter SET attempts=80");
 const prev=messages.length;await send(client4,mail4);
 assert.equal(messages.length,prev);
 await login(client(),mail);assert.equal(messages.length,prev+1);
});
test('pilot form is bilingual and requires consent',async()=>{
 for(const prefix of ['','/en']){
   const res=await worker.fetch(new Request(origin+prefix+'/account-check/'),env,{});
   assert.equal(res.status,200);
   const html=await res.text();assert.match(html,/"pilot":true/);assert.ok(html.includes("type:'checkbox',required:true"));
   new Function(html.match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/)[1]);
 }
});
import {weekly,readProgress} from './pilot-backup.mjs';
test('verified weekly recovery excludes closed IDs, tampered copies fail, 84-day rotation',async()=>{
 const files=new Map();
 const stamp=Math.floor(now/1000);
 assert.equal(await weekly(env,stamp),'off');
 Object.assign(env,{PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:'a'.repeat(64),PRIVATE_PILOT_BACKUPS:{
  put:(k,v)=>files.set(k,v),get:k=>({arrayBuffer:()=>files.get(k).buffer}),delete:k=>files.delete(k)
 }});
 assert.equal(await weekly(env,stamp),'verified');
 assert.equal(await weekly(env,stamp+60),'fresh');
 const [id,file]=[...files][0];
 const restored=await readProgress(file,env.PILOT_BACKUP_KEY,new Set([first.number]));
 assert.equal(restored.profiles.length,1);assert.deepEqual(restored.saves,[]);
 assert.equal((await readProgress(file,env.PILOT_BACKUP_KEY,new Set())).saves.length,0);
 assert.ok(!JSON.stringify(restored).includes('mail_key'));
 file[31]^=1;await assert.rejects(readProgress(file,env.PILOT_BACKUP_KEY,new Set()));
 assert.equal(await weekly(env,stamp+84*86400),'verified');assert.equal(files.has(id),false);
});
test('download requires recent verification',async()=>{
 advance(601);
 const current=await b.call('me');
 await b.call('export',{scope:current.scope},403);
});
