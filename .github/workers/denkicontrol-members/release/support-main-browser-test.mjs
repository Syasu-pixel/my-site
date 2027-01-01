import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {database,fixture} from '../sqlite-test.mjs';
import {v39Assets} from './v39-build.mjs';
import {origin,service} from './service.mjs';
import {memberDesk} from '../member-desk.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';

// Real Worker, real isolated auth, synthetic D1/mails only. No network access.
test('private support main card and tab share the real JA/EN conversation, including response loss and account isolation',async t=>{
 const owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());
 const db=database(':memory:',false),now=Math.floor(Date.now()/1000);
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 db.db.exec("UPDATE dc_gate SET opened=1; CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT");
 const target=['sidebar-browser-a@example.invalid','sidebar-browser-b@example.invalid'],mails=[],operator='12345678-1234-4000-a000-123456789abc',auth='Bearer isolated-sidebar-browser-operator';
 const env={...fixture(db),OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1',ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fixture_only'};
 const old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  if(url==='https://api.resend.com/emails'){const m=JSON.parse(init.body);assert.ok(m.to.every(x=>target.includes(x)));mails.push(m);return Response.json({id:'fixture-only'})}
  assert.equal(init.headers.Authorization,auth);
  if(url.endsWith('/auth/v1/user'))return Response.json({id:operator,role:'authenticated',is_anonymous:false});
  assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(true);
 };
 t.after(()=>{globalThis.fetch=old;db.db.close();owner.db.close()});
 const worker=service(v39Assets());
 const run=async(req)=>{const pending=[],res=await worker.fetch(req,env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);return res};
 async function seed(i){
  const jar={};
  async function call(route,data){
   const res=await run(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.31',Cookie:Object.entries(jar).map(x=>x.join('=')).join('; ')},body:JSON.stringify(data||{})}));
   for(const c of res.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}
   const result=await res.json();assert.equal(res.status,200,route);return result;
  }
  db.db.exec('DELETE FROM dc_limit');await call('request',{email:target[i],lang:'ja',consent:true});await call('verify',{code:mails.at(-1).text.match(/\b\d{8}\b/)[0],device:'shared'});
  const me=await call('me');await call('profile',{scope:me.scope,revision:me.revision,profile:{name:'SidebarQA'+i,icon:'bolt',photo:'',stars:[],favorites:[],software:{},display:[]}});
  const current=await call('me'),subject=db.db.prepare('SELECT subject FROM dc_number WHERE code=?').get(current.number).subject;
  const desk=memberDesk(call),view=await desk.refresh();assert.equal(view.screen,'home');assert.equal(view.name,'SidebarQA'+i);assert.ok(Array.isArray(view.stars)&&Array.isArray(view.earned));
  return {number:current.number,subject};
 }
 const a=await seed(0),b=await seed(1);db.db.exec('DELETE FROM dc_limit');
 for(const acc of [a,b])db.db.prepare('INSERT INTO dc_support_thread(subject,changed,revision) VALUES(?,?,1)').run(acc.subject,now);
 for(let i=0;i<52;i++)db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(a.subject,'member','History fixture '+i,now-90000+i);
 db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(a.subject,'member','更新通知はどこで確認できますか？',now);
 db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(b.subject,'member','Only second account',now);
 const reply=async body=>{
  const revision=db.db.prepare('SELECT revision FROM dc_support_thread WHERE subject=?').get(a.subject).revision;
  const r=await run(new Request(origin+'/admin/members/support',{method:'POST',headers:{Origin:'https://denkicontrol.com',Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({number:a.number,revision,action:'reply',body})}));
  assert.equal(r.status,200);
 };
 await reply('「ソフト管理」で確認できます。');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox']});
 t.after(()=>browser.close());
 let dropNextSend=false,failRoute='',failError='',failStatus=409,scopeAfter=false;
 async function context(){
  const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});t.after(()=>c.close().catch(()=>{}));
  await c.route('**/*',async route=>{
   const req=route.request();if(new URL(req.url()).origin!==origin)return route.fulfill({status:404,body:''});
   const headers=await req.allHeaders();headers['cf-connecting-ip']='192.0.2.31';
   const path=new URL(req.url()).pathname; if((failRoute===path)||(scopeAfter&&path==='/member-api/session-check')){failRoute='';scopeAfter=false;return route.fulfill({status:failStatus,contentType:'application/json',body:JSON.stringify({error:failError})});}
   const response=await run(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}));
   if(dropNextSend&&new URL(req.url()).pathname==='/member-api/support-send'){dropNextSend=false;assert.equal(response.status,200);return route.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'})}
   const h=Object.fromEntries(response.headers);delete h['set-cookie'];const ck=response.headers.getSetCookie();if(ck.length)h['set-cookie']=ck.join('\n');
   await route.fulfill({status:response.status,headers:h,body:Buffer.from(await response.arrayBuffer())});
  });return c;
 }
 async function login(page,i,lang){
  db.db.exec('DELETE FROM dc_limit');await page.goto(origin+(lang==='en'?'/en':'')+'/mypage/#home');
  await page.locator('#mail').waitFor();assert.equal(await page.locator('#member-support').count(),0);
  await page.locator('#mail').fill(target[i]);await page.locator('#consent').check();await page.locator('#request button[type=submit],#request button.primary').first().click();
  await page.locator('#samplePin').waitFor();assert.deepEqual(mails.at(-1).to,[target[i]]);
  await page.locator('#samplePin').fill(mails.at(-1).text.match(/\b\d{8}\b/)[0]);await page.locator('#deviceKind').selectOption('shared');await page.locator('#pin-demo button').first().click();
  await page.locator('#support-input:enabled').waitFor();
 }
 async function placement(page){
  // Hash changes precede the asynchronous render. Await the intended, active view
  // and its exact structural boundary, then retain the strict assertions below.
  const hash=new URL(page.url()).hash;assert.ok(hash==='#home'||hash==='#support');
  await page.waitForFunction(hash=>{
   const active=document.querySelector('.side nav a[aria-current="page"]'),cards=document.querySelectorAll('#member-support'),card=cards[0];
   return active?.getAttribute('href')===hash&&cards.length===1&&card.parentElement.matches('.content')&&(hash==='#home'?card.previousElementSibling?.matches('.workbook'):card.parentElement.children.length===1);
  },hash,{timeout:10000});
  assert.equal(await page.locator('#member-support').count(),1);
  assert.equal(await page.locator('.layout .content #member-support').count(),1);
  assert.equal(await page.locator('a[href="#support"]').count(),1);
  assert.equal(await page.locator('#member-support').evaluate(e=>e.parentElement.matches('.content')&&(location.hash==='#home'?e.previousElementSibling.matches('.workbook'):e.parentElement.children.length===1)),true);
 }
 const p=await(await context()).newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await login(p,0,'ja');await placement(p);
 assert.equal(new URL(p.url()).hash,'#home');assert.equal(await p.locator('#support-send').isDisabled(),true);
 await p.getByText('「ソフト管理」で確認できます。',{exact:true}).waitFor();assert.equal(await p.getByText('Only second account',{exact:true}).count(),0);
 await p.locator('#support-older').click();await p.getByText('History fixture 0',{exact:true}).waitFor();assert.equal(await p.locator('#support-older').isHidden(),true);
 const draft='<img onerror=alert(1)> A & B';
 await p.locator('#support-input').fill(draft);await p.locator('.side nav a[href="#support"]').click();await p.waitForURL('**/#support');await placement(p);assert.equal(await p.locator('#support-input').inputValue(),draft);
 await p.locator('.side nav a[href="#software"]').click();await p.waitForURL('**/#software');await p.locator('.side nav a[href="#software"][aria-current="page"]').waitFor({timeout:10000});await p.locator('#member-support').waitFor({state:'detached',timeout:10000});assert.equal(await p.locator('#member-support').count(),0);
 await p.locator('.side nav a[href="#home"]').click();await p.waitForURL('**/#home');await placement(p);assert.equal(await p.locator('#support-input').inputValue(),draft);
 await p.locator('#support-send').click();await p.getByText('送信しました。返信はここで確認できます。',{exact:true}).waitFor();assert.equal(new URL(p.url()).hash,'#home');
 assert.equal(await p.locator('#support-messages img').count(),0);assert.equal(await p.locator('#support-messages').getByText(draft,{exact:true}).count(),1);
 dropNextSend=true;const uncertain='Response lost fixture';await p.locator('#support-input').fill(uncertain);await p.locator('#support-send').click();await p.getByText('送信を確認できませんでした。最新の返信を確認し、送信済みか確かめてください。',{exact:true}).waitFor();
 assert.equal(await p.locator('#support-send').isDisabled(),true);assert.equal(await p.locator('#support-input').inputValue(),uncertain);
 await p.locator('#support-refresh').click();await p.locator('#support-messages').getByText(uncertain,{exact:true}).waitFor();assert.equal(await p.locator('#support-messages').getByText(uncertain,{exact:true}).count(),1);assert.equal(await p.locator('#support-send').isDisabled(),true);assert.equal(await p.locator('#support-review').isVisible(),true);await p.locator('#support-discard').click();assert.equal(await p.locator('#support-input').inputValue(),'');
 await reply('確認用の追加返信');await p.locator('#support-refresh').click();await p.getByText('確認用の追加返信',{exact:true}).waitFor();
 await p.reload();await p.getByText('確認用の追加返信',{exact:true}).waitFor();
 for(const lang of ['ja','en']){
  await p.goto(origin+(lang==='en'?'/en':'')+'/mypage/#home');await p.locator('#support-input').waitFor();await placement(p);
  await p.getByRole('heading',{name:lang==='en'?'Contact the operator':'運営に相談',exact:true}).waitFor();
  await p.locator('.side nav a[href="#support"]').click();await p.waitForURL('**/#support');await placement(p);
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const theme of ['light','dark']){
   await p.setViewportSize({width,height});await p.emulateMedia({colorScheme:theme});await p.waitForFunction(theme=>document.documentElement.dataset.dcTheme===theme,theme);
   const info=await p.locator('#member-support').evaluate(el=>{
    const rail=document.querySelector('.layout .side').getBoundingClientRect(),c=document.querySelector('.layout .content').getBoundingClientRect(),chat=el.getBoundingClientRect(),field=document.querySelector('#support-input').getBoundingClientRect(),send=document.querySelector('#support-send').getBoundingClientRect(),thread=document.querySelector('#support-messages');
    return {rail:{right:rail.right,bottom:rail.bottom},content:{left:c.left,top:c.top,width:c.width},chat:{left:chat.left,right:chat.right},field:{left:field.left,right:field.right},send:{left:send.left,right:send.right,height:send.height},client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,historyScrollable:thread.scrollHeight>thread.clientHeight};
   });
   assert.ok(info.chat.left>=0&&info.chat.right<=width+1&&info.field.left>=0&&info.field.right<=width+1&&info.send.left>=0&&info.send.right<=width+1&&info.send.height>=44&&info.scroll<=width+1&&info.historyScrollable,JSON.stringify({lang,width,theme,info}));
   if(width>965)assert.ok(info.rail.right<=info.content.left+1);else assert.ok(info.rail.bottom<=info.content.top+1&&info.content.width>=width*.85);assert.ok(info.chat.right-info.chat.left>=info.content.width-2);
  }
 }
 for(const [route,error,status] of [['support','changed',409],['support','login',401],['support-send','changed',409],['support-send','login',401],['older','changed',409],['older','login',401],['scope-after','changed',409],['scope-after','unavailable',503]]){
  const stale=await(await context()).newPage();await login(stale,0,'ja');await stale.locator('#support-input').fill('private stale draft');failError=error;failStatus=status;
  if(route==='scope-after'){scopeAfter=true;await stale.locator('#support-refresh').click();}else{failRoute='/member-api/'+(route==='older'?'support':route);await stale.locator(route==='older'?'#support-older':route==='support-send'?'#support-send':'#support-refresh').click();}
  await stale.locator('#mail').waitFor();assert.equal(await stale.locator('#member-support').count(),0);assert.equal(await stale.getByText('private stale draft',{exact:true}).count(),0);assert.equal(await stale.getByText('確認用の追加返信',{exact:true}).count(),0);await stale.close();
 }
 const q=await(await context()).newPage();await login(q,1,'en');await placement(q);await q.getByText('Only second account',{exact:true}).waitFor();assert.equal(await q.getByText(uncertain,{exact:true}).count(),0);
 env.MEMBER_SUPPORT_ENABLED='0';await p.locator('#support-refresh').click();await p.getByText('Not loaded',{exact:true}).waitFor();assert.equal(await p.locator('#support-send').isDisabled(),true);assert.equal(await p.getByText(uncertain,{exact:true}).count(),0);
 await q.locator('.side nav a[href="#settings"]').click();await q.waitForURL('**/#settings');await q.locator('[data-act="logout"]').click();const signout=q.locator('.dc-signout-dialog');await signout.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await q.locator('#mail').count(),0);await q.locator('[data-act="logout"]').click();await signout.getByRole('button',{name:'Sign out',exact:true}).click();await q.locator('#mail').waitFor();assert.equal(await q.locator('#member-support').count(),0);
 assert.deepEqual(errors,[]);
});
