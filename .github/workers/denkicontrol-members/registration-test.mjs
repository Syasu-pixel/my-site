import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import normal,{createWorker} from './worker.mjs';
import {database,fixture} from './sqlite-test.mjs';
import {articles} from './catalog.mjs';

function setup(t){
 const store=database(':memory:',false),db=store.db,env=fixture(store);
 db.exec(readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8'));
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:env.MEMBER_ORIGIN});
 const real=Date.now,network=globalThis.fetch;
 let time=real(),requests=0;
 Date.now=()=>time;
 globalThis.fetch=async()=>{requests++;throw Error('external requests disabled')};
 t.after(()=>{Date.now=real;globalThis.fetch=network;db.close();assert.equal(requests,0)});
 const sent=[];
 const worker=createWorker({mail:async(url,init)=>{
   const body=JSON.parse(init.body);
   sent.push({to:body.to[0],code:body.text.match(/[0-9]{8}/)[0],subject:body.subject});
   return new Response('{}');
 }});
 function client(ip='192.0.2.5',instance=worker,seed={}){
  const jar={...seed};
  async function call(route,body={},expected=200){
   const pending=[];
   const res=await instance.fetch(new Request(env.MEMBER_ORIGIN+'/member-api/'+route,{
     method:'POST',headers:{Origin:env.MEMBER_ORIGIN,'X-DC-Account':'1','Content-Type':'application/json',
       'CF-Connecting-IP':ip,Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},
     body:JSON.stringify(body)
   }),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);
   for(const cookie of res.headers.getSetCookie()){
     const [k,v]=cookie.split(';')[0].split('=');
     if(v)jar[k]=v;else delete jar[k];
   }
   const result=await res.json();if(expected===null)return {status:res.status,result};
   assert.equal(res.status,expected,route+' '+(result.error||''));return result;
  }
  return {call,jar,request:(email,lang='ja')=>call('request',{email,lang,consent:true}),
    verify:(code=sent.at(-1).code,status=200)=>call('verify',{code,device:'personal'},status)};
 }
 const open=value=>db.prepare('UPDATE dc_gate SET opened=?').run(+value);
 return {db,env,client,open,sent,advance:n=>{time+=1000*n}};
}
const mail='user@service.invalid';
const draft=(me,name,photo='')=>{
 const {earned,...editable}=me.profile;
 return {scope:me.scope,revision:me.revision,profile:{...editable,name,photo}};
};
test('normal entry stays invitation-only; local rehearsal refuses external destinations and real credentials',async t=>{
 const {client,open,env,sent,db}=setup(t);open(true);
 await client(undefined,normal).request(mail);
 await client().request('nobody@example.org');
 assert.equal(sent.length,0);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_challenge').get().n,0);
 env.RESEND_API_KEY='not-a-test-fixture';
 await client().call('request',{email:mail,lang:'ja',consent:true},503);
});
test('no invite rehearsal: gate, consent, code, new profile and favorites, second language, sign-out',async t=>{
 const {client,open,sent,db,advance}=setup(t),first=client();
 assert.deepEqual(await first.request(mail),{accepted:true});assert.equal(sent.length,0);
 open(true);
 await first.call('request',{email:mail,lang:'ja',consent:false},400);
 await first.request(mail);assert.equal(sent.length,1);assert.match(sent[0].subject,/確認コード/);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 const auth=await first.verify();assert.equal(auth.newAccount,true);
 const me=await first.call('me');assert.equal(me.profile.name,'');
 const profile=draft(me,'初回テスト');profile.profile.stars=[articles[0]];profile.profile.favorites=['factory-tycoon'];
 await first.call('profile',profile);
 await first.call('logout',{scope:me.scope});await first.call('me',{},401);
 open(false);advance(61);
 const second=client('192.0.2.8');await second.request(mail,'en');
 assert.match(sent.at(-1).subject,/sign-in code/i);assert.equal((await second.verify()).newAccount,false);
 const saved=await second.call('me');
 assert.equal(saved.number,me.number);assert.equal(saved.profile.name,'初回テスト');
 assert.deepEqual(saved.profile.stars,[articles[0]]);assert.deepEqual(saved.profile.favorites,['factory-tycoon']);
 assert.deepEqual(saved.saves,[]);assert.equal(db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
});
test('intake can pause between code and verification without issuing an ID',async t=>{
 const {open,client,db}=setup(t);open(true);const c=client();await c.request(mail);open(false);
 await c.verify(undefined,401);assert.equal(db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
});
test('four new destinations in 15 minutes, old member can still sign in and counters recover',async t=>{
 const {client,open,sent,advance,db}=setup(t);open(true);
 const a=client();await a.request(mail);await a.verify();
 for(let i=0;i<6;i++)assert.deepEqual(await client().request('new'+i+'@service.invalid'),{accepted:true});
 assert.equal(sent.length,4);advance(61);await client().request(mail);assert.equal(sent.length,5);
 assert.equal(db.prepare("SELECT hits FROM dc_limit WHERE bucket='total'").get().hits,5);
 advance(900);await client().request('later@service.invalid');assert.equal(sent.length,6);
});
test('resend invalidates the earlier same-browser challenge and verification is single use',async t=>{
 const {client,open,sent,advance}=setup(t);open(true);
 const c=client();await c.request(mail);
 const old=client(undefined,undefined,c.jar);advance(61);await c.request(mail);
 await old.verify(sent[0].code,401);
 const duplicate=client(undefined,undefined,c.jar);
 await c.verify();await duplicate.verify(undefined,401);
});
test('profile photo limit leaves the last picture intact and allows removal',async t=>{
 const {client,open}=setup(t);open(true);const c=client();await c.request(mail);await c.verify();
 const photo=i=>Buffer.alloc(65536,i).toString('base64');
 for(let i=1;i<=5;i++)await c.call('profile',draft(await c.call('me'),'画像試験',photo(i)));
 const me=await c.call('me');
 assert.equal((await c.call('profile',draft(me,'画像試験',photo(6)),429)).error,'limited');
 assert.equal((await c.call('me')).profile.photo,photo(5));
 await c.call('profile',draft(me,'画像試験'));assert.equal((await c.call('me')).profile.photo,'');
});
test('name checks are bounded per member and recover after a minute',async t=>{
 const {client,open,advance}=setup(t);open(true);const c=client();await c.request(mail);await c.verify();
 const {scope}=await c.call('me'),query={scope,name:'名前確認'};
 for(let i=0;i<30;i++)await c.call('name-check',query);
 await c.call('name-check',query,429);advance(60);await c.call('name-check',query);
});

import {memberDesk} from './member-desk.mjs';
test('account UI adapter separates games from articles; never seeds demo badges, saves or sample names',async t=>{
 const {client,open}=setup(t);open(true);
 const c=client();await c.request(mail);await c.verify();
 const ui=memberDesk(c.call);
 const empty=await ui.refresh();
 assert.equal(empty.screen,'setup');assert.deepEqual(empty.stars,[]);assert.deepEqual(empty.earned,[]);
 const saved=await ui.save({name:'会員テスト',stars:[articles[0],'factory-tycoon'],software:{gx3:{ver:'1.130L',notify:true}}});
 assert.equal(saved.screen,'home');assert.equal(saved.name,'会員テスト');
 const raw=await c.call('me');assert.deepEqual(raw.profile.favorites,['factory-tycoon']);
 assert.deepEqual(raw.profile.stars,[articles[0]]);
 assert.equal(saved.software.gx3.notify,true);
 await assert.rejects(ui.save({number:'FFFFFFFFFF'}),/changed/);
 await assert.rejects(ui.save({earned:['official']}),/changed/);
 await assert.rejects(ui.save({stars:['unlisted-game']}),/changed/);
 saved.stars.length=0;
 assert.equal(ui.view().stars.length,2);
 await ui.logout();assert.equal(ui.view(),null);
 await c.call('me',{},401);
});
test('a late response cannot refill a signed-out screen',async()=>{
 let finish;
 const ui=memberDesk(()=>new Promise(resolve=>{finish=resolve}));
 const late=ui.refresh();const respond=finish;
 const current=ui.refresh();finish({closedAt:60,scope:'second'});
 assert.deepEqual(await current,{screen:'closure',closedAt:60});
 await assert.rejects(ui.save({name:'変更'}),/changed/);
 const leave=ui.logout();finish({signedOut:true});await leave;
 respond({closedAt:10,scope:'first'});await assert.rejects(late,/changed/);
 assert.equal(ui.view(),null);
});
test('concurrent verification issues a single membership number and one live session',async t=>{
 const {client,open,sent,db}=setup(t);open(true);
 const a=client();await a.request(mail);const b=client(undefined,undefined,a.jar);
 const body={code:sent[0].code,device:'personal'};
 const result=await Promise.all([a,b].map(c=>c.call('verify',body,null)));
 assert.deepEqual(result.map(r=>r.status).sort(),[200,401]);
 assert.equal(result.find(r=>r.status===401).result.error,'code');
 assert.equal(db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_session').get().n,1);
});

test('five wrong attempts invalidate the code without issuing a new member number',async t=>{
 const {client,open,sent,db}=setup(t);open(true);
 const c=client();await c.request(mail);
 const wrong=sent[0].code==='00000000'?'00000001':'00000000';
 for(let i=0;i<5;i++)await c.verify(wrong,401);
 await c.verify(sent[0].code,401);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
});
test('new signups stop at the monthly reserve while returning members can still sign in',async t=>{
 const {client,open,sent,db,advance}=setup(t);open(true);
 const first=client();await first.request(mail);await first.verify();
 advance(Math.floor((Date.UTC(new Date(Date.now()).getUTCFullYear()+1,0,27,12)-Date.now())/1000));
 const day=new Date(Date.now()).toISOString().slice(0,8);
 for(let i=1;i<=24;i++)db.prepare('INSERT OR REPLACE INTO dc_meter(day,attempts) VALUES(?,100)').run(day+String(i).padStart(2,'0'));
 const today=new Date(Date.now()).toISOString().slice(0,10);
 db.prepare('INSERT OR REPLACE INTO dc_meter(day,attempts) VALUES(?,10)').run(today);
 db.prepare('INSERT OR REPLACE INTO dc_meter(day,attempts) VALUES(?,100)').run(day+'25');
 await client().request('other@service.invalid');assert.equal(sent.length,1);
 advance(61);const returning=client();await returning.request(mail);assert.equal(sent.length,2);
 assert.equal((await returning.verify()).newAccount,false);
});


test('real request and verify routes: new members 1–15 earn Founder, 16 does not, no production mail',async t=>{
 const {client,open,sent,advance,db,env}=setup(t);env.MEMBER_BADGE_GROWTH_ENABLED='1';open(true);
 for(let i=1;i<=16;i++){
  const c=client('192.0.2.'+(i+10)),email='founder'+i+'@service.invalid';await c.request(email);
  assert.equal(sent.at(-1).to,email);assert.equal((await c.verify()).newAccount,true);
  const m=await c.call('me');assert.equal(m.number,i.toString(16).toUpperCase().padStart(10,'0'));
  assert.equal(m.profile.earned.includes('founder'),i<=15);assert.equal(m.profile.earned.includes('rush'),false);
  if(i===1||i===15){const {name,icon,photo,stars,favorites,software}=m.profile;await c.call('profile',{scope:m.scope,revision:m.revision,profile:{name:'Founder'+i,icon,photo,stars,favorites,software,display:['founder']}});
   assert.deepEqual((await c.call('me')).profile.display,['founder']);}
  await c.call('logout',{scope:m.scope});advance(901);
 }
 assert.equal(db.prepare("SELECT count(*) n FROM dc_number WHERE kind='regular'").get().n,16);assert.equal(sent.length,16);
 const first=client('192.0.2.99');await first.request('founder1@service.invalid');assert.equal((await first.verify()).newAccount,false);const m=await first.call('me');assert.deepEqual(m.profile.display,['founder']);assert.equal(m.profile.earned.includes('founder'),true);
});
