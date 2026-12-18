import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {assets,policy} from './build.mjs';
import {entrances} from './entrance.mjs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin} from './service.mjs';
import {memberDesk} from '../member-desk.mjs';
import {articles} from '../catalog.mjs';

const files=assets();
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('release terms rebuilt from both originals, no demo endpoints or preview sign-in labels',()=>{
 new Script(files['/mypage/header.js']);
 assert.doesNotMatch(files['/mypage/header.js'],/Sign-in preview|ログイン中・確認版|Signed in · Preview|sessionStorage/);
 assert.doesNotMatch(files['/mypage/linked.mjs'],/pages\.dev|previewUser\(|example\.invalid|会員規約・個人情報の取り扱い（案）/);
 for(const lang of ['ja','en']){
  const path='../../../../'+(lang==='en'?'en/':'')+'privacy-policy/index.html';
  const html=read(path);
  const prior=html.replace(read(lang+'.html'),'').replace(/<li><a href="#member-[a-z]+">[^<]+<\/a><\/li>/g,'');
  assert.equal(policy(prior,lang),html);
  assert.ok(files[lang].includes('href="https://denkicontrol.com/'+(lang==='en'?'en/':'')+'services/gxworks2-online-support.html"'));
  for(const [,href] of files[lang].matchAll(/href="(\/[^"]*)"/g))assert.match(href,/^\/(en\/)?mypage\//);
  assert.match(files[lang],/src="data:image\/png;base64,/);
  assert.match(files[lang],/href="https:\/\/denkicontrol.com\/(?:en\/)?privacy-policy\//);
 }
});
test('only the generated header changes, with working menu, language and consultation links',()=>{
 const header=lang=>'<header class="site-header dc-shell" data-lang="'+lang+'"><a class="dc-consult" href="/contact/">Consult</a><nav class="dc-drawer dc-menu-drawer"></nav></header>';
 const rest='<main>unchanged</main><footer class="dc-shared-footer"></footer>';
 for(const path of ['index.html','en/index.html','games/index.html','en/games/index.html','privacy-policy/index.html','en/privacy-policy/index.html']){
  const languages=path==='games/index.html'?['ja','en']:[path.startsWith('en/')?'en':'ja'];
  const html='<head></head>'+languages.map(header).join('')+rest;
  const after=entrances(path,html,files);
  assert.ok(after.endsWith(rest));
  for(const lang of languages){
   const href=origin+(lang==='en'?'/en':'')+'/mypage/';
   assert.equal(after.split('href="'+href+'"').length,3);
  }
  assert.equal(after.split('>Consult</a>').length,1+languages.length);
  assert.throws(()=>entrances(path,after,files));
  assert.throws(()=>entrances(path,rest,files));
 }
});
test('same account across languages, earned badge order, export scope and sign-out on two devices',async t=>{
 const store=database(':memory:',false),app=service(files),saved=globalThis.fetch,mail=[];
 t.after(()=>{globalThis.fetch=saved;store.db.close()});
 globalThis.fetch=async (url,init)=>{
  assert.equal(url,'https://api.resend.com/emails');
  const msg=JSON.parse(init.body);
  assert.deepEqual(msg.to,['viewer@example.invalid']);mail.push(msg);return Response.json({id:'test'});
 };
 const env={...fixture(store),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1'};
 for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql'])store.db.exec(read(path));
 store.db.exec('UPDATE dc_gate SET opened=1');
 const clock=Date.now;let seconds=0;Date.now=()=>clock()+1000*seconds;t.after(()=>{Date.now=clock});
 store.db.function('unixepoch',()=>Math.floor(Date.now()/1000));
 async function signIn(lang){
  const page=await app.fetch(new Request(origin+(lang==='ja'?'':'/en')+'/mypage/'),env,{});
  const nonce=page.headers.get('content-security-policy').match(/nonce-([0-9a-f]{32})/)[1];
  const html=await page.text();
  assert.ok(html.includes('<html lang="'+lang+'">'));
  for(const [tag,src] of html.matchAll(/<script[^>]*?src="([^"]+)"[^>]*>/g)){
    assert.ok(tag.includes(nonce));assert.equal((await app.fetch(new Request(origin+src),env,{})).status,200);
  }
  const jar=new Map();
  async function call(route,data={}){
   const pending=[];
   const res=await app.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{
    Origin:origin,'Content-Type':'application/json','X-DC-Account':'1',Cookie:[...jar].map(p=>p.join('=')).join('; ')
   },body:JSON.stringify(data)}),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);
   for(const line of res.headers.getSetCookie()){
    const [k,v]=line.split(';')[0].split('=');if(v)jar.set(k,v);else jar.delete(k);
   }
   const value=await res.json();if(!res.ok)throw Error(value.error);return value;
  }
  const count=mail.length;
  await call('request',{email:'viewer@example.invalid',lang,consent:true});
  assert.equal(mail.length,count+1);
  await call('verify',{code:mail.at(-1).text.match(/\b\d{8}\b/)[0],device:'shared'});
  return memberDesk(call);
 }
 const ja=await signIn('ja');
 assert.equal((await ja.refresh()).screen,'setup');
 await ja.save({name:'DemoViewer',icon:'bolt'});
 await assert.rejects(ja.save({display:['master']}));
 const software={gx2:{ver:'1.635M',notify:true},gx3:{ver:'1.125F',notify:false}};
 const home=await ja.save({software,stars:[...articles.slice(0,5),'volt-rush']});
 assert.ok(home.earned.includes('archive'));
 const order=['watcher','archive','shelf'];
 await ja.save({display:order});
 seconds+=65;
 store.db.exec('UPDATE dc_gate SET opened=0');
 env.PUBLIC_SIGNUP='0'; // Existing accounts can still use a fresh code.
 const en=await signIn('en');
 const after=await en.refresh();
 assert.equal(home.number,after.number);
 assert.deepEqual(after.display,order);
 assert.equal(after.stars.length,6);
 const report=await en.download();
 assert.equal(report.profile.name,'DemoViewer');
 assert.deepEqual(report.profile.display,order);
 assert.doesNotMatch(JSON.stringify(report),/viewer@|scope|mail_key|session_key/);
 await en.logout(true);
 await assert.rejects(ja.refresh(),/login/);
 await assert.rejects(en.refresh(),/login/);
});

test('new registration notice checks both gates, including while resuming a session',async t=>{
 const store=database(':memory:',false),app=service(files);
 t.after(()=>store.db.close());
 const env={...fixture(store),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{}};
 store.db.exec(read('../pilot/schema.sql'));
 for(const [flag,gate] of [['0',0],['1',0],['0',1],['1',1]]){
  store.db.exec('UPDATE dc_gate SET opened='+gate);
  for(const path of ['/mypage/','/en/mypage/','/account-check/','/en/account-check/']){
   const response=await app.fetch(new Request(origin+path),{...env,PUBLIC_SIGNUP:flag},{});
   assert.equal(response.status,200);
   const html=await response.text();
   assert.equal(html.includes('data-signup="paused"'),!(gate&&flag==='1'));
   assert.match(response.headers.get('cache-control'),/no-store/);
  }
 }
 store.db.exec('DROP TABLE dc_gate');
 assert.match(await (await app.fetch(new Request(origin+'/mypage/'),{...env,PUBLIC_SIGNUP:'1'},{})).text(),/data-signup="paused"/);
});
