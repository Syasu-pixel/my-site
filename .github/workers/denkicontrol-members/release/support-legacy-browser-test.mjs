import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';
import {v39Assets} from './v39-build.mjs';
import {origin,service} from './service.mjs';
import {operatorSupport} from '../support/service.mjs';
import {memberDesk} from '../member-desk.mjs';
async function legacyFixture(t){
 const now=Math.floor(Date.now()/1000),db=database(':memory:',false);
 t.after(()=>db.db.close());
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PILOT_BACKUP_KEY:'2'.repeat(64),PUBLIC_SIGNUP:'0',MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1'};
 const tks=['a'.repeat(64),'b'.repeat(64)];
 function seed(i){
  const subject='fixture-member-'+i,code=(16+i).toString(16).padStart(10,'0');
  db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(16+i,code,'regular',subject,subject,'fixture').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(subject,subject,now).run();
  const hash=createHmac('sha256',Buffer.from(env.MEMBER_KEY,'utf8')).update(JSON.stringify(['session',tks[i]])).digest('hex');
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind(hash,'scope-'+i,subject,now,0,now+600).run();
  db.prepare('INSERT INTO dc_profile VALUES(?,0,NULL,?)').bind(subject,JSON.stringify({name:'Fixture '+i,icon:'bolt',normalized:'fixture '+i,photo:'',stars:[],favorites:[],display:[],software:{},earned:[]})).run();
  return {subject,code};
 }
 const [one,two]=[seed(0),seed(1)];
 for(const account of [one,two])db.prepare('INSERT INTO dc_support_thread(subject,changed,revision) VALUES(?,?,1)').bind(account.subject,now).run();
 db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').bind(one.subject,'member','登録したソフトの更新通知はどこで確認できますか？',now).run();
 db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').bind(two.subject,'member','Account two must not appear in account one.',now).run();
 // Fixture exercises the same existing operator endpoint below the existing authenticated guard.
 const reply=async (revision,body)=>operatorSupport(new Request(origin+'/admin/members/support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({number:one.code,revision,action:'reply',body})}),env,new Headers(),r=>r.json());
 await reply(1,'「ソフト管理」で登録済みの機種と更新日を確認できます。');
 const site=service(v39Assets());
 // Prove the fixture's real profile hydration and consultation contract before starting
 // Chromium; otherwise a malformed seeded profile only looks like a selector timeout.
 for(const i of [0,1]){
  const call=async(route,fields={})=>{
   const pending=[],res=await site.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:'__Host-dcMember='+tks[i]},body:JSON.stringify(fields)}),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);assert.equal(res.status,200,route);return res.json();
  };
  const desk=memberDesk(call),view=await desk.refresh();
  assert.equal(view.screen,'home');assert.equal(view.name,'Fixture '+i);assert.deepEqual(view.stars,[]);assert.deepEqual(view.earned,[]);
  const support=await desk.support();assert.equal(support.thread.blocked,0);assert.equal(support.messages[0].sender,'member');
  assert.equal(support.messages[0].body,i===0?'登録したソフトの更新通知はどこで確認できますか？':'Account two must not appear in account one.');
 }
 return {site,env,tks,reply};
}
test('Legacy fixture hydration before Chromium',async t=>{await legacyFixture(t)});
test('Reviewed JA/EN Home and Support consultation: send, reply after reload, separation and disabled route',async t=>{
 const {site,env,tks,reply}=await legacyFixture(t);
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox']});
 t.after(()=>browser.close());
 async function context(i){
  const c=await browser.newContext({viewport:{width:390,height:820},serviceWorkers:'block'});
  await c.route('**/*',async route=>{
   const req=route.request();if(new URL(req.url()).origin!==origin)return route.fulfill({status:404,body:''});
   const headers=await req.allHeaders();headers['cf-connecting-ip']='192.0.2.19';
   const pending=[],response=await site.fetch(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);
   const rh=Object.fromEntries(response.headers);delete rh['set-cookie'];const ck=response.headers.getSetCookie();if(ck.length)rh['set-cookie']=ck.join('\n');
   await route.fulfill({status:response.status,headers:rh,body:Buffer.from(await response.arrayBuffer())});
  });
  if(i!==null)await c.addCookies([{name:'__Host-dcMember',value:tks[i],url:origin+'/',secure:true,httpOnly:true,sameSite:'Strict'}]);
  return c;
 }
 const c=await context(0),a=await c.newPage();const errors=[];a.on('pageerror',e=>errors.push(e.message));
 await a.goto(origin+'/mypage/#home');await a.locator('#support-input:enabled').waitFor({timeout:10000});
 assert.equal(await a.locator('a[href="#support"]').count(),1);assert.equal(await a.locator('#support-older,#support-refresh').count(),2);
 assert.match(await a.locator('#support-messages').innerText(),/更新通知.*[\s\S]*登録済み/);
 assert.equal(await a.locator('#support-messages').getByText('Account two must not appear in account one.').count(),0);
 assert.equal(await a.locator('#support-form').count(),1);
 const msg='<img onerror=alert(1)> A & B';
 await a.locator('#support-input').fill(msg);await a.locator('#support-send').click();
 await a.getByText('送信しました。返信はここで確認できます。',{exact:true}).waitFor();
 assert.equal(await a.locator('#support-messages img').count(),0);
 assert.equal(await a.locator('#support-messages').getByText(msg,{exact:true}).count(),1);
 await reply(3,'確認用の追加返信');await a.reload();await a.getByText('確認用の追加返信',{exact:true}).waitFor();
 for(const language of ['ja','en']){
  await a.goto(origin+(language==='en'?'/en':'')+'/mypage/#home');await a.locator('#support-input').waitFor();
  await a.getByRole('heading',{name:language==='en'?'Contact the operator':'運営に相談',exact:true}).waitFor();
  assert.equal(await a.locator('a[href="#support"]').count(),1);
  for(const width of [320,390,768,1366])for(const theme of ['light','dark']){
   await a.setViewportSize({width,height:820});await a.emulateMedia({colorScheme:theme});
   const info=await a.locator('#support-send').evaluate(el=>{const r=el.getBoundingClientRect();return [r.left,r.right,r.height,innerWidth,document.documentElement.scrollWidth]});
   assert.ok(info[0]>=0&&info[1]<=width+1&&info[2]>=44&&info[4]<=width+1,JSON.stringify([language,width,theme,info]));
  }
 }
 const b=await(await context(1)).newPage();await b.goto(origin+'/en/mypage/#home');await b.getByText('Account two must not appear in account one.',{exact:true}).waitFor();
 assert.equal(await b.locator('#support-messages').getByText(msg,{exact:true}).count(),0);
 const sessionless=await(await context(null)).newPage();await sessionless.goto(origin+'/mypage/#home');await sessionless.locator('#mail').waitFor();
 assert.equal(await sessionless.locator('#support-form').count(),0);
 env.MEMBER_SUPPORT_ENABLED='0';await a.reload();await a.getByText('Conversation unavailable. Check replies to retry.',{exact:true}).waitFor();
 assert.equal(await a.locator('#support-send').isDisabled(),true);assert.equal(await a.locator('#support-messages').getByText(msg,{exact:true}).count(),0);
 assert.deepEqual(errors,[]);
});
