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
  if(url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self'))return Response.json(true);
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
  return {jar,cookies:[],async call(route,data={},status=200,changes={}) {
    const pending=[];
    const req=new Request(origin+'/member-api/'+route,{
      method:'POST', headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',
       Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; '),...changes},
      body:JSON.stringify(data)});
    const response=await worker.fetch(req,env,{waitUntil(p){pending.push(p);}});
    await Promise.all(pending);
    const result=await response.json();
    assert.equal(response.status,status,route+' returned '+response.status+' '+(result.error||''));
    this.cookies=response.headers.getSetCookie();
    for(const value of this.cookies){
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
 const approval=(await b.call('me')).notices;
 assert.deepEqual(approval.map(x=>x.action),['承認']);
 assert.deepEqual(Object.keys(approval[0]).sort(),['action','stamp']);
 assert.deepEqual((await a.call('me')).notices,[]);
 await decide('警告',second.number,state.queue[0].id);
 assert.deepEqual((await b.call('me')).notices.map(x=>x.action),['警告','承認']);
 await a.call('report',{scope:first.scope,number:second.number,reason:'report2'});
 await decide('7日間停止',second.number,(await admin()).queue[0].id);
 await b.call('me',{},401);
 await admin({version:state.version,action:'停止解除',number:second.number,ticket:0,reason:'stale'},409);
 await decide('停止解除',second.number);
 second=await login(b,other);
 assert.equal(second.profile.name,'ひまわり');
 assert.deepEqual(second.notices.map(x=>x.action),['停止解除','7日間停止','警告','承認']);
});
test('closure protects private profile, undo and mail metrics',async()=>{
 assert.equal((await b.call('export',{scope:second.scope})).saves,undefined);
 await b.call('close',{scope:second.scope});
 const closed=await b.call('me');assert.ok(closed.closedAt);assert.equal(closed.notices,undefined);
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
test('verified weekly recovery excludes closed IDs, tampered copies fail, 91-day rotation',async()=>{
 const files=new Map();
 const stamp=Math.floor(now/1000);
 assert.equal(await weekly(env,stamp),'off');
 Object.assign(env,{PILOT_BACKUP_ENABLED:'1',PILOT_BACKUP_KEY:'a'.repeat(64),PRIVATE_PILOT_BACKUPS:{
  put:(k,v)=>files.set(k,v),get:k=>({size:files.get(k).length,arrayBuffer:()=>files.get(k).buffer}),delete:k=>files.delete(k)
 }});
 assert.equal(await weekly(env,stamp),'verified');
 assert.equal(await weekly(env,stamp+60),'fresh');
 const [id,file]=[...files][0];
 const restored=await readProgress(file,env.PILOT_BACKUP_KEY,new Set([first.number]));
 assert.equal(restored.profiles.length,1);assert.deepEqual(restored.saves,[]);
 assert.equal((await readProgress(file,env.PILOT_BACKUP_KEY,new Set())).saves.length,0);
 assert.ok(!JSON.stringify(restored).includes('mail_key'));
 file[31]^=1;await assert.rejects(readProgress(file,env.PILOT_BACKUP_KEY,new Set()));
 assert.equal(await weekly(env,stamp+91*86400),'verified');assert.equal(files.has(id),false);
});
test('download requires recent verification',async()=>{
 advance(601);
 const current=await b.call('me');
 await b.call('export',{scope:current.scope},403);
});

const daySeconds=86400;
test('personal: day 5 renews to day 95 without refreshing sensitive access',async()=>{
 advance(daySeconds);
 const device=client(),code=await send(device,mail);
 await device.call('verify',{code,device:'personal'});
 assert.ok(device.cookies.some(x=>x.startsWith('__Host-dcMember=')&&x.endsWith('Max-Age=7776000')));
 const {scope}=await device.call('me');
 const session=()=>db.prepare('SELECT * FROM dc_session WHERE scope=?').get(scope);
 const start=session().signed_at;
 assert.equal(session().expires,start+90*daySeconds);
 advance(5*daySeconds);
 await device.call('profile',{scope:'wrong'},409);
 assert.equal(session().expires,start+90*daySeconds);
 await device.call('me');
 assert.ok(device.cookies.some(x=>x.endsWith('Max-Age=7776000')));
 assert.equal(session().expires,start+95*daySeconds);
 assert.equal(session().signed_at,start);
 await device.call('export',{scope},403);
 await device.call('close',{scope},403);
 advance(90*daySeconds);
 await device.call('me',{},401);
 assert.equal(device.cookies.length,0);
});
test('shared: no persistent cookie, no extension and strict device options',async()=>{
 const d=client(),code=await send(d,mail);
 await d.call('verify',{code,device:'forever'},400);
 await d.call('verify',{code,device:'shared'});
 assert.ok(d.cookies.some(x=>x.startsWith('__Host-dcMember=')&&!/Max-Age|Expires/.test(x)));
 advance(43199);await d.call('me');assert.equal(d.cookies.length,0);
 advance(1);await d.call('me',{},401);
});
test('logout all invalidates renewed sessions across devices',async()=>{
 const x=client(),y=client();
 for(const d of [x,y])await d.call('verify',{code:await send(d,other),device:'personal'});
 advance(86400);
 const {scope}=await x.call('me');
 const stale=client(x.jar);
 await y.call('me');
 await x.call('logout-all',{scope});
 await y.call('me',{},401);await stale.call('me',{},401);
});
test('planned and completed notices in both languages expire and never sign anyone out',async()=>{
 const d=client();
 await d.call('verify',{code:await send(d,mail),device:'personal'});
 const page=async(lang)=> (await worker.fetch(new Request(origin+lang+'/account-check/'),env,{})).text();
 const when=new Date(now+60000).toISOString();
 Object.assign(env,{SIGN_OUT_NOTICE:'planned',SIGN_OUT_AT:when,SIGN_OUT_NOTICE_END:new Date(now+120000).toISOString()});
 assert.match(await page(''),/全員がログアウト/);
 assert.match(await page('/en'),/Everyone will be signed out/);
 advance(61);
 assert.doesNotMatch(await page(''),/全員がログアウト|全員のログインを解除/);
 env.SIGN_OUT_NOTICE='completed';
 assert.match(await page(''),/全員のログインを解除/);
 assert.match(await page('/en'),/Everyone was signed out/);
 advance(60);
 assert.doesNotMatch(await page('/en'),/Everyone was signed out/);
 await d.call('me');
});

test('a renewed personal cookie works beyond its original expiry, but not as a recent code',async()=>{
 const d=client();
 await d.call('verify',{code:await send(d,other),device:'personal'});
 const {scope}=await d.call('me');
 advance(600);
 await d.call('restore',{scope},403);
 await d.call('close',{scope},403);
 await d.call('export',{scope},403);
 advance(5*daySeconds-600);await d.call('me');
 advance(86*daySeconds);assert.equal((await d.call('me')).scope,scope);
 await d.call('export',{scope},403);
 await d.call('logout',{scope});
 assert.ok(d.cookies.some(x=>x.startsWith('__Host-dcMember=')&&x.endsWith('Max-Age=0')));
 await d.call('me',{},401);
});

test('manual sign-out ends just this device and requires a fresh code',async()=>{
 const a=client(),b=client();
 const first=await send(a,mail);
 await a.call('verify',{code:first,device:'personal'});
 await b.call('verify',{code:await send(b,mail),device:'personal'});
 const {scope,number}=await a.call('me');
 const stale=client(a.jar);
 await a.call('logout',{scope});
 await a.call('me',{},401);
 await stale.call('me',{},401);
 await a.call('verify',{code:first,device:'personal'},401);
 assert.equal((await b.call('me')).number,number);
 await a.call('verify',{code:await send(a,mail),device:'personal'});
 const next=await a.call('me');
 assert.equal(next.number,number);
 assert.notEqual(next.scope,scope);
});

import {challenge as gameStart,sort as gameSort} from './pilot/shift-v2.mjs';
import {inspect as replayRun} from './evidence.mjs';
test('signed in game, leaderboard ties, one use, score review and logout',async()=>{
 const sql=env.MEMBERS.db;
 for(const name of ['leaderboard','evidence','game'])sql.exec(readFileSync(new URL('./pilot/'+name+'.sql',import.meta.url),'utf8'));
 const x=client(),y=client();
 const x1=await login(x,mail),y1=await login(y,other);
 const scope=x1.scope;
 await x.call('game/start',{scope},404);
 Object.assign(env,{PILOT_GAME_ENABLED:'1',PILOT_EVIDENCE_ENABLED:'1'});
 const prepare=async(cli,scope,count=5,delay=125)=>{
  const {token,seed}=await cli.call('game/start',{scope});
  const run=gameStart(seed),events=[];
  for(let i=0;i<count;i++){const lane=run.queue[0];events.push([delay*i,lane]);gameSort(run,lane,delay*i)}
  return {scope,token,events,score:run.score};
 };
 const a=await prepare(x,scope);assert.equal(a.score,550);
 await x.call('game/finish',a,409);advance(61);
 await y.call('game/finish',{...a,scope:y1.scope},409);
 const ok=await x.call('game/finish',a);assert.equal(ok.status,'best');
 assert.equal(ok.results[0].place,1);
 await x.call('game/finish',a,409);
 const b=await prepare(y,y1.scope);advance(61);
 const tie=await y.call('game/finish',b);
 assert.deepEqual(tie.results.map(r=>[r.place,r.mine]),[[1,0],[1,1]]);
 const forged=await prepare(x,scope);advance(61);
 await x.call('game/finish',{...forged,score:999999},400);
 const held=await prepare(x,scope,10,60);advance(61);
 assert.equal((await x.call('game/finish',held)).status,'pending');
 const proof=await replayRun(env.MEMBERS,held.token,now);
 assert.equal(proof.consistent,true);assert.equal(proof.timeline.at(-1).total,held.score);
 assert.equal((await x.call('game/top',{scope})).results[0].score,550);
 const last=await prepare(x,scope);await x.call('logout',{scope});advance(61);
 await x.call('game/finish',last,401);
 assert.equal(sql.prepare('SELECT count(*) n FROM dc_line_run').get().n,0);
});
