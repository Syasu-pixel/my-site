import {createHmac} from 'node:crypto';import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import {chromium} from 'playwright';
import {database,fixture} from '../sqlite-test.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';
import {migrateOwners} from './owner-store-migrate.mjs';
import {v39Assets} from './v39-build.mjs';
import {service,origin} from './service.mjs';
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('actual isolated Chromium JP/EN owner switch UI, no data mixing, regular member never sees switch',async t=>{
 const primary=database(':memory:',false),owner=database(':memory:',false),legacy=database();
 t.after(()=>[primary,owner,legacy].forEach(s=>s.db.close()));
 primary.db.exec(file('../pilot/schema.sql'));
 for(const p of ['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])primary.db.exec(file(p));
 primary.db.exec("CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT; UPDATE dc_gate SET opened=1;");
 owner.db.exec(ownerStoreSchema());
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_SUPPORT_ENABLED:'1'};
 for(const {subject,kind} of legacy.db.prepare('SELECT subject,kind FROM dc_number').all()){
  legacy.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(['mail',env.OWNER_EMAIL])).digest('hex'));
  legacy.db.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(subject,JSON.stringify({name:kind==='personal'?'PersonalQA':'OfficialQA',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}));
 }
 await migrateOwners(legacy,owner,primary,env);
 primary.db.exec("INSERT INTO dc_number VALUES(1,'0000000001','regular','regular-qa','unused','member-v1')");
 // Verify normal user through real service too; set its preexisting record key by using a synthetic hash.
 const mail='ordinary@example.invalid',h=createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(['mail',mail])).digest('hex');
 primary.db.prepare('UPDATE dc_number SET mail_key=? WHERE subject=?').run(h,'regular-qa');
 primary.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run('regular-qa',h);
 primary.db.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run('regular-qa',JSON.stringify({name:'RegularQA',normalized:'regularqa',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}));
 const oldFetch=globalThis.fetch,messages=[];
 globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');messages.push(JSON.parse(init.body));return Response.json({id:'synthetic'})};
 t.after(()=>{globalThis.fetch=oldFetch});
 const site=service(v39Assets());
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string'&&!['host','connection','content-length','origin'].includes(k))headers.set(k,v);
   if(req.method==='POST'){if(!req.headers.origin||new URL(req.headers.origin).hostname!=='127.0.0.1'){res.writeHead(403);res.end();return}headers.set('Origin',origin)}
   const pending=[],r=await site.fetch(new Request(origin+url.pathname+url.search,{method:req.method,headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);
   const out=Object.fromEntries(r.headers.entries());delete out['set-cookie'];const cookies=r.headers.getSetCookie();if(cookies.length)out['set-cookie']=cookies;
   res.writeHead(r.status,out);res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){res.writeHead(500);res.end('isolated test error')}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 async function newPage(width){const c=await browser.newContext({viewport:{width,height:850}});await c.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());return c.newPage()}
 async function login(page,lang,mail){
  await page.goto(base+(lang==='en'?'/en':'')+'/mypage/#login');
  await page.locator('#mail').fill(mail);await page.locator('#consent').check();
  await page.locator('#request button[type=submit],#request button.primary').click();
  await page.locator('#samplePin').waitFor();const latest=messages.at(-1);assert.deepEqual(latest.to,[mail]);
  await page.locator('#samplePin').fill(latest.text.match(/\b[0-9]{8}\b/)[0]);await page.locator('#deviceKind').selectOption('shared');await page.locator('#pin-demo button').click();
  await page.locator('.member-number-text').waitFor();
 }
 async function checkPolicy(page,lang){
  const en=lang==='en',target='https://denkicontrol.com/'+(en?'en/':'')+'privacy-policy/#member-terms';
  await page.getByRole('link',{name:en?'Account':'アカウント',exact:true}).click();
  const terms=page.getByRole('link',{name:en?/Membership terms & privacy/:/会員規約とプライバシー/});
  assert.equal(await terms.getAttribute('href'),target);
  let requests=0;await page.route(/^https:\/\/denkicontrol\.com\/(?:en\/)?privacy-policy\/$/,route=>{
   requests++;return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><h2 id="member-terms">Local policy target</h2>'});
  });
  await Promise.all([page.waitForURL(target),terms.click()]);
  assert.equal(await page.locator('#member-terms').textContent(),'Local policy target');assert.equal(requests,1);
  await page.goto(base+(en?'/en':'')+'/mypage/#home');
  await page.locator('.member-number-text').waitFor();
 }
 const a=await newPage(1365);
 await login(a,'ja',env.OWNER_EMAIL);
 assert.equal(await a.locator('.member-number-text').textContent(),'0000000000');
 assert.match(await a.locator('.review-name').textContent(),/PersonalQA/);
 await checkPolicy(a,'ja');
 assert.equal(await a.locator('.owner-switch .owner-choice').count(),2);
 assert.match(await a.locator('.owner-switch .current').textContent(),/0.*個人.*利用中/);
 await a.getByRole('button',{name:'運営アカウントへ切替'}).click();
 await a.getByRole('button',{name:'個人アカウントへ切替'}).waitFor();
 assert.match(await a.locator('.owner-switch .current').textContent(),/F.*運営.*利用中/);
 assert.equal(await a.locator('.member-number-text').textContent(),'FFFFFFFFFF');
 assert.match(await a.locator('.review-name').textContent(),/OfficialQA/);
 await a.getByRole('link',{name:'バッジ図鑑',exact:true}).click();
 const tiles=a.locator('.review-medal-tile');await tiles.first().waitFor();
 assert.equal(await tiles.count(),6);
 assert.equal(await a.getByRole('button',{name:'会員証に飾る',exact:true}).count(),6);
 assert.equal(await a.locator('.badge-tier.reached').count(),9);
 const officialRush=tiles.filter({hasText:'電工サバイバー'});await officialRush.getByRole('button',{name:'会員証に飾る'}).click();
 await officialRush.getByRole('button',{name:'会員証から外す'}).waitFor();
 await a.reload();await officialRush.getByRole('button',{name:'会員証から外す'}).waitFor();
 await a.setViewportSize({width:390,height:850});
 await a.goto(base+'/en/mypage/#home');await a.getByRole('button',{name:'Switch to Personal account'}).waitFor();
 assert.equal(await a.locator('.owner-switch').count(),1);
 assert.ok(await a.locator('.owner-switch button').evaluate(el=>el.getBoundingClientRect().height>=44&&el.getBoundingClientRect().right<=innerWidth));
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await a.locator('.member-number-text').textContent(),'FFFFFFFFFF');
 await a.getByRole('button',{name:'Switch to Personal account'}).click();await a.getByRole('button',{name:'Switch to Official account'}).waitFor();
 assert.equal(await a.locator('.member-number-text').textContent(),'0000000000');
 assert.match(await a.locator('.review-name').textContent(),/PersonalQA/);
 await a.getByRole('link',{name:'Badges',exact:true}).click();
 const ownerFounder=a.locator('#commemorative-badges .review-medal-tile');await ownerFounder.waitFor();
 assert.match(await ownerFounder.textContent(),/separate from the first 15 regular members/);
 assert.equal(await a.getByRole('button',{name:'Add to card',exact:true}).count(),1);
 await ownerFounder.getByRole('button',{name:'Add to card'}).click();await ownerFounder.getByRole('button',{name:'Remove from card'}).waitFor();
 const b=await newPage(390);await login(b,'en',mail);
 assert.equal(await b.locator('.member-number-text').textContent(),'0000000001');
 assert.equal(await b.locator('[data-act="switchOwner"]').count(),0);
 assert.match(await b.locator('.review-name').textContent(),/RegularQA/);
 await checkPolicy(b,'en');
 await b.getByRole('link',{name:'Badges',exact:true}).click();
 const founder=b.locator('#commemorative-badges .review-medal-tile');await founder.waitFor();assert.match(await founder.textContent(),/Earned/);await founder.getByRole('button',{name:'Add to card'}).click();await founder.getByRole('button',{name:'Remove from card'}).waitFor();
 assert.equal(await b.locator('.owner-switch').count(),0);
});

test('actual isolated Chromium owner-migration confirmation is in-page, cancel-safe and one-shot',async t=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:390,height:850}}),posts=[];
 let completed=false,fail=true,dialogs=0,release,readiness='legacy-identity',revision=null,enabled=false;
 const adminHtml=file('../../../../admin/members.html'),adminModule=file('../../../../admin/members.mjs'),questionsNav=file('../../../../admin/member-questions-nav.mjs'),appearanceModule=file('../../../../admin/member-appearance.mjs'),supportFilesModule=file('../../../../admin/support-files.mjs');
 const snapshot=()=>({total:0,today:0,active:0,owners:completed?2:0,open:true,people:[],queue:[],games:[],log:[],daily:0,monthly:0,mb:0,backup:null,sync:0,failed:0,ownerDiagnosticRevision:revision,ownerMigrationAvailable:!completed&&enabled&&readiness==='ready',ownerMigrationStage:completed?'target-not-empty':readiness});
 const cors={'access-control-allow-origin':'https://denkicontrol.com','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
 await context.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/members.html')return r.fulfill({contentType:'text/html',body:adminHtml});
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/members.mjs')return r.fulfill({contentType:'application/javascript',body:adminModule});
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/member-appearance.mjs')return r.fulfill({contentType:'application/javascript',body:appearanceModule});
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/member-questions-nav.mjs')return r.fulfill({contentType:'application/javascript',body:questionsNav});
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/support-files.mjs')return r.fulfill({contentType:'application/javascript',body:supportFilesModule});
  if(u.origin==='https://denkicontrol.com'&&u.pathname==='/admin/member-support.mjs')return r.fulfill({contentType:'application/javascript',body:'export function mountMemberSupport(){}'});
  if(u.origin==='https://cdn.jsdelivr.net'&&u.pathname.includes('@supabase/supabase-js'))return r.fulfill({contentType:'application/javascript',body:"window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'synthetic'},access_token:'synthetic-token',expires_at:Math.floor(Date.now()/1000)+600}}}),onAuthStateChange(){},signOut:async()=>{}}})}"});
  if(u.origin==='https://members.denkicontrol.com'&&u.pathname.startsWith('/admin/members')){
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
   if(req.method()==='GET'&&u.pathname==='/admin/members/support'&&u.searchParams.get('summary')==='1')return r.fulfill({json:{pendingCount:0},headers:cors});
   if(req.method()==='GET'&&u.pathname==='/admin/members')return r.fulfill({json:snapshot(),headers:cors});
   if(req.method()==='POST'&&u.pathname==='/admin/members/owner-migrate'){
    posts.push(req.postDataJSON());
    if(fail)return r.fulfill({status:503,json:{error:'closed'},headers:cors});
    await new Promise(resolve=>release=resolve);
    completed=true;return r.fulfill({json:{owners:2,profiles:1,saves:0},headers:cors});
   }
  }
  if(u.origin==='https://denkicontrol.com'&&u.pathname.endsWith('.css'))return r.fulfill({contentType:'text/css',body:''});
  return r.abort();
 });
 const page=await context.newPage();page.on('dialog',async d=>{dialogs++;await d.dismiss()});
 await page.goto('https://denkicontrol.com/admin/members.html');
 const start=page.getByRole('button',{name:'本人確認済みの2枠を接続する'}),confirm=page.getByRole('button',{name:'本人2枠の移行を確定する'});
 await page.getByText('診断応答が未確認',{exact:true}).waitFor();assert.equal(await start.count(),0);
 revision='owner-readiness-v4';
 for(const [stage,label] of [['scope-disabled','本人枠の接続が停止中'],['target-unbound','専用DBが未接続'],['target-alias','専用DBの分離未確認'],['target-read','専用DBの読取失敗'],['legacy-unbound','旧DBが未接続'],['target-not-empty','専用DBに本人枠あり'],['legacy-identity','旧本人認証の照合'],['ready','事前照合合格']]){
  readiness=stage;await page.getByRole('button',{name:'最新の状態に更新'}).click();await page.getByText(label,{exact:true}).waitFor();assert.equal(await start.count(),0);
 }
 await page.getByText(/実移行は停止中です/).waitFor();assert.equal(posts.length,0);
 enabled=true;await page.getByRole('button',{name:'最新の状態に更新'}).click();
 await start.waitFor();await start.click();await confirm.waitFor();assert.equal(posts.length,0);
 await page.getByRole('button',{name:'戻る',exact:true}).click();await start.waitFor();assert.equal(posts.length,0);
 await start.click();await page.getByRole('button',{name:'容量・料金'}).click();await page.getByRole('button',{name:'概要',exact:true}).click();await start.waitFor();assert.equal(await confirm.count(),0);
 await start.click();await confirm.click();await page.getByText('運営者枠の移行を停止しました。対象データと本人確認の照合が必要です。').waitFor();
 assert.equal(posts.length,1);assert.equal(await confirm.count(),0);
 fail=false;await start.click();await confirm.click();await page.getByText('移行を実行中です。操作を重ねずにお待ちください。').waitFor();
 assert.equal(await confirm.count(),0);assert.equal(await start.count(),0);
 await page.waitForFunction(()=>document.querySelector('#panel').textContent.includes('移行を実行中'));
 for(let attempt=0;attempt<20&&!release;attempt++)await new Promise(resolve=>setTimeout(resolve,50));
 assert.equal(posts.length,2);assert.equal(typeof release,'function');release();
 await page.getByText('運営者2枠の移行を確認しました。通常のメールで本人確認してください。').waitFor();
 assert.deepEqual(posts,[{confirm:'preserve-verified-owners-v1'},{confirm:'preserve-verified-owners-v1'}]);assert.equal(dialogs,0);assert.equal(await start.count(),0);
});
