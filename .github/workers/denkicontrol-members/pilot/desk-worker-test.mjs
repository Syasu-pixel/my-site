import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext,Script} from 'node:vm';
import {readFileSync} from 'node:fs';
import {memberDesk} from '../member-desk.mjs';
import {database,fixture} from '../sqlite-test.mjs';
import {buildAssets} from './build-desk.mjs';
import {withDesk} from './desk-worker.mjs';
import {attachNotices} from './notice-rehearsal.mjs';
const assets=buildAssets(),site=withDesk(assets);
function setup(t){
 const db=database(':memory:',false);
 db.db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
 db.db.exec('UPDATE dc_gate SET opened=1');
 const env=fixture(db),origin=env.MEMBER_ORIGIN;
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:origin,PILOT_DESK_ENABLED:'1',PILOT_INVITES:'tester@example.invalid'});
 const jar=new Map(),sent=[],original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original;db.db.close()});
 globalThis.fetch=async(url,options)=>{
   assert.equal(url,'https://api.resend.com/emails');
   const mail=JSON.parse(options.body);assert.deepEqual(mail.to,['tester@example.invalid']);
   sent.push(mail);return Response.json({});
 };
 async function request(path,options={}){
  const pending=[];
  const headers={...options.headers,Origin:origin,Cookie:[...jar].map(x=>x.join('=')).join('; ')};
  const res=await site.fetch(new Request(origin+path,{...options,headers}),env,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  for(const line of res.headers.getSetCookie()){
    const [k,v]=line.split(';')[0].split('=');if(v)jar.set(k,v);else jar.delete(k);
  }
  if(path==='/member-api/request'&&res.ok)assert.deepEqual(await res.clone().json(),{accepted:true});
  return res;
 }
 return {request,env,sent,db};
}
test('private entry serves only pinned UI assets and only on the enabled invitation origin',async t=>{
 const {request,env}=setup(t);
 new Script(assets['/mypage/header.js']);
 for(const path of ['/mypage/','/en/mypage/','/account-check/','/en/account-check/']){
  const res=await request(path),html=await res.text();
  assert.equal(res.status,200);
  const nonce=res.headers.get('Content-Security-Policy').match(/nonce-([0-9a-f]{32})/)[1];
  for(const tag of html.match(/<script[^>]*>/g))assert.ok(tag.includes(nonce));
  assert.doesNotMatch(html,/__DC_NONCE__|\/mypage\/desk\.js/);
  for(const [,src] of html.matchAll(/<script[^>]* src="([^"]+)"/g))assert.equal((await request(src)).status,200);
 }
 assert.equal((await request('/')).headers.get('Location'),'/mypage/');
 assert.equal((await request('/pilot/local-server.mjs')).status,404);
 assert.equal((await request('/mypage/desk.js')).status,404);
 assert.equal((await request('/mypage/engineers.webp')).headers.get('Content-Type'),'image/webp');
 env.SIGN_OUT_NOTICE='planned';env.SIGN_OUT_AT=new Date(Date.now()+3600000).toISOString();
 env.SIGN_OUT_NOTICE_END=new Date(Date.now()+7200000).toISOString();
 assert.match(await (await request('/en/mypage/')).text(),/Everyone will be signed out/);
 assert.match(await (await request('/mypage/')).text(),/全員がログアウト/);
 env.PILOT_DESK_ENABLED='0';assert.equal((await request('/mypage/')).status,404);
 env.PILOT_DESK_ENABLED='1';env.MODE='owners';
 assert.equal((await request('/mypage/')).status,404);
 assert.doesNotMatch(await (await request('/account-check/')).text(),/linked\.mjs/);
});
for(const lang of ['ja','en'])for(const retire of [false,true])test(lang+(retire?' verified sign-in, closure notice, undo and scheduled purge':' invitation uses normal Worker without an inbox in the API'),async t=>{
 const {request,env,sent,db}=setup(t);
 const source=await (await request('/mypage/linked.mjs')).text();
 assert.doesNotMatch(source,/localCode|localLink|fake-only/);
 async function screen(path){
  const [pathname,fragment]=path.split('#'),location={pathname,hash:fragment?'#'+fragment:''};
  const channel={},events={},pin={},button={},listeners={},root={querySelector:k=>k==='#samplePin'?pin:k.includes('sendDemo')?button:null,addEventListener(k,fn){listeners[k]=fn}};
  const ctx={memberDesk,location,fetch:request,structuredClone,console,
   history:{replaceState(a,b,v){location.hash='#'+v.split('#')[1]}},
   setTimeout(){},clearTimeout(){},window:{BroadcastChannel:class{constructor(){return channel}},addEventListener(k,fn){(events[k]??=[]).push(fn)}},
   document:{documentElement:{lang},getElementById:()=>root,addEventListener(){},querySelector:()=>({classList:{add(){}}})}};
  runInNewContext(assets['/mypage/data.js']+'\n'+source.replace(/^import .+$/m,'').replace('perform(startAccount);','globalThis.started=perform(startAccount);')+
    '\nglobalThis.ui={sendTo:async v=>{address=v;await send()},desk,verify:async code=>{await call("verify",{code,device:"personal"});await refresh("home")}}',ctx);
  await ctx.started;return {...ctx.ui,signal:()=>channel.onmessage(),focus:()=>Promise.all(events.focus.map(fn=>fn())),pin,button,listeners,root,location};
 }
 const prefix=lang==='en'?'/en':'';
 const first=await screen(prefix+'/mypage/');
 assert.match(first.root.innerHTML,/privacy-policy\/#member-terms/);
 const terms=first.root.innerHTML.match(/href="([^"]+\/privacy-policy\/#member-terms)"/g);
 assert.equal(terms?.length,1);
 assert.equal(terms[0], 'href="https://9d381f81.denkicontrol-preview.pages.dev'+prefix+'/privacy-policy/#member-terms"');
 await first.sendTo('unlisted@example.invalid');
 assert.equal(sent.length,0);assert.match(first.root.innerHTML,/one-time-code/);
 const accepted=await screen(prefix+'/mypage/');await accepted.sendTo(env.PILOT_INVITES);
 assert.equal(accepted.button.disabled,true);
 await assert.rejects(accepted.sendTo(env.PILOT_INVITES),/limited/);
 const input={id:'samplePin'};
 accepted.listeners.paste({target:input,clipboardData:{getData:()=> '０１２３ ４５６７'},preventDefault(){}});
 assert.equal(input.value,'01234567');
 assert.equal(sent.length,1);
 const link=new URL(sent[0].html.match(/href="([^"]+)"/)[1]);
 assert.equal(link.origin,env.MEMBER_ORIGIN);assert.equal(link.pathname,prefix+'/account-check/');
 const code=sent[0].text.match(/\b\d{8}\b/)[0];
 assert.ok(!accepted.root.innerHTML.includes(code));
 const next=await screen(link.pathname+link.hash);
 assert.ok(next.root.innerHTML.includes(lang==='en'?'>Sign in<':'>ログイン<'));
 assert.equal(next.pin.value,code);assert.equal(next.location.hash,'#login');
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_identity').get().n,0);
 await next.verify(code);assert.match(next.root.innerHTML,/join-form/);
 assert.equal(db.db.prepare("SELECT terms FROM dc_number WHERE kind='regular'").get().terms,'pilot-20261215-9d381f81');
 await next.desk.save({name:'DeskTester',icon:'bolt'});
 const home=await screen(prefix+'/mypage/');
 assert.match(home.root.innerHTML,/DeskTester/);
 if(retire){
  const sql=db.db;
  const deliver=attachNotices(sql,lang),receipts=new Map();
  const inbox=async event=>{receipts.set(event.id,event);return true};
  const count=table=>sql.prepare('SELECT count(*) AS n FROM '+table).get().n;
  const clock=Date.now;t.after(()=>{Date.now=clock});
  env.PILOT_RETIRE_ENABLED='1';
  await home.desk.closure(true);
  assert.equal(await deliver(async e=>{await inbox(e);return false}),false);
  assert.equal(await deliver(inbox),true);
  assert.equal(receipts.size,1);
  const pending=await screen(prefix+'/mypage/');
  assert.match(pending.root.innerHTML,lang==='en'?/We received your closure request/:/退会申請を受け付けました/);
  assert.doesNotMatch(pending.root.innerHTML,/DeskTester/);
  await pending.desk.closure(false);
  await deliver(inbox);
  assert.match([...receipts.values()][1].text,lang==='en'?/cancelled/:/取り消しました/);
  assert.match((await screen(prefix+'/mypage/')).root.innerHTML,/DeskTester/);
  await site.scheduled({},env);
  assert.equal(count('dc_profile'),1);
  const active=await screen(prefix+'/mypage/');
  await active.desk.closure(true);
  const until=sql.prepare('SELECT closed_at FROM dc_account').get().closed_at+2592000;
  Date.now=()=>(until-1)*1000;
  await site.scheduled({},env);
  await deliver(inbox);
  assert.equal(receipts.size,3);
  assert.ok([...receipts.values()][2].text.endsWith(new Date(until*1000).toISOString()));
  assert.equal(count('dc_identity'),1);
  Date.now=()=>until*1000;
  await site.scheduled({},env);
  for(const table of ['dc_session','dc_identity','dc_profile','dc_account','dc_save','dc_challenge'])assert.equal(count(table),0,table);
  assert.equal(sql.prepare('SELECT count(*) n FROM dc_number WHERE mail_key IS NOT NULL').get().n,0);
  assert.equal(sent.length,1);
  await site.scheduled({},env);
  await deliver(inbox);await deliver(inbox);
  assert.deepEqual([...receipts.values()].map(e=>e.kind),['requested','cancelled','requested','purged']);
  assert.match([...receipts.values()][3].text,lang==='en'?/Game progress/:/ゲーム記録/);
  assert.doesNotMatch(JSON.stringify([...receipts.values()]),/DeskTester|@|mail_key|scope/);
  assert.match((await screen(prefix+'/mypage/')).root.innerHTML,/id="request"/);
  return;
 }
 const other=await screen(prefix+'/mypage/');
 const stale=await screen(prefix+'/mypage/');
 const previous=db.db.prepare('SELECT scope FROM dc_session').get().scope;
 db.db.exec("UPDATE dc_session SET scope='other'");
 await stale.signal();assert.equal(stale.desk.view(),null);
 assert.doesNotMatch(stale.root.innerHTML,/DeskTester/);
 db.db.prepare('UPDATE dc_session SET scope=?').run(previous);
 const before=db.db.prepare('SELECT expires FROM dc_session').get().expires;
 await other.focus();assert.match(other.root.innerHTML,/DeskTester/);
 assert.equal(db.db.prepare('SELECT expires FROM dc_session').get().expires,before);
 await home.desk.logout();
 await other.focus();
 assert.equal(other.desk.view(),null);
 assert.doesNotMatch(other.root.innerHTML,/DeskTester/);
 assert.match(other.root.innerHTML,/id="request"/);
 assert.match((await screen(prefix+'/mypage/')).root.innerHTML,/id="request"/);
});
