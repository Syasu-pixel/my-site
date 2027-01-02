import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';import {database,fixture} from '../sqlite-test.mjs';import worker from './owner-worker.generated.mjs';
import {decorateFavorites,sitemapArticlePaths} from '../../../../scripts/member-favorites-presentation.mjs';
const read=p=>readFileSync(new URL('../../../../'+p,import.meta.url),'utf8'),root='https://denkicontrol.com',member='https://members.denkicontrol.com';
const article='/articles/plc-basic.html',publicPaths=new Set(sitemapArticlePaths(read('sitemap.xml')));
const routeHTML=decorateFavorites(article.slice(1),read(article.slice(1)),publicPaths);
test('real Chromium across public heart and already-open My Page: route entry, focus, visibility, no reload, preserves other favorites and guest isolation',async t=>{
 const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_FAVORITE_BRIDGE_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'},h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex'),now=Math.floor(Date.now()/1000);
 const seed=(n,token,scope,name,stars,favorites)=>{const subject='synthetic-'+n;
  db.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'member-v1')").run(n,n,subject,h('mail',subject+'@example.invalid'));
  db.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(subject,h('mail',subject+'@example.invalid'),now);
  db.db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').run(h('session',token),scope,subject,now,0,now+600);
  db.db.prepare('INSERT INTO dc_profile(subject,revision,details) VALUES(?,1,?)').run(subject,JSON.stringify({name,normalized:name.toLowerCase(),icon:'helmet',photo:'',stars,favorites,software:{},display:[],earned:[]}));
 };
 const token='b'.repeat(64),other='c'.repeat(64);seed(1,token,'a'.repeat(64),'SyntheticOne',[],['volt-rush','ponkotsu-robo']);seed(2,other,'d'.repeat(64),'SyntheticTwo',['relay-basic'],[]);
 const old=globalThis.fetch;globalThis.fetch=()=>{assert.fail('external communication')};t.after(()=>{globalThis.fetch=old;db.db.close()});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});let refresh=0,profileWrites=0,fullReads=0,bridgeWrites=0,held=null;
 const releaseHeld=()=>{if(held){held.resolve();held=null}};
 t.after(releaseHeld);
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===root){
   if(u.pathname===article)return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:routeHTML});
   if(u.pathname==='/assets/js/member-favorites.js')return route.fulfill({status:200,contentType:'text/javascript',body:read('assets/js/member-favorites.js')});
   if(u.pathname==='/assets/css/member-favorites.css')return route.fulfill({status:200,contentType:'text/css',body:read('assets/css/member-favorites.css')});
  }
  if(u.origin===member){
   const headers=await req.allHeaders();headers['cf-connecting-ip']='192.0.2.1';const pending=[];
   if(u.pathname==='/member-api/profile')profileWrites++;
   if(u.pathname==='/member-api/me')fullReads++;
   if(u.pathname==='/member-api/favorites-refresh')refresh++;
   if(u.pathname==='/member-api/favorites-bridge'&&req.method()==='POST'&&JSON.parse(req.postData()).op==='set')bridgeWrites++;
   const result=await worker.fetch(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);
   if(u.pathname==='/member-api/favorites-refresh'&&held){const pause=held;pause.started();await pause.promise;}
   const rh=Object.fromEntries(result.headers);delete rh['set-cookie'];const cookies=result.headers.getSetCookie();if(cookies.length)rh['set-cookie']=cookies.join('\n');
   return route.fulfill({status:result.status,headers:rh,body:Buffer.from(await result.arrayBuffer())});
  }
  return route.fulfill({status:404,body:''});
 });
 const cookie=value=>ctx.addCookies([{name:'__Host-dcMember',value,url:member+'/',httpOnly:true,secure:true,sameSite:'Strict'}]);await cookie(token);
 const mp=await ctx.newPage();await mp.goto(member+'/mypage/#home');await mp.locator('.member-number-text').waitFor();
 assert.equal(await mp.locator('.member-number-text').textContent(),'0000000001');
 const initialFull=fullReads;
 const web=await ctx.newPage(),heart=web.locator('button[data-dc-favorite="plc-basic"]');await web.goto(root+article);
 const state=(label,pressed)=>heart.and(web.locator('[aria-pressed="'+String(pressed)+'"]:not([disabled])')).getByText(label,{exact:true}).waitFor();
 await state('お気に入り登録',false);await heart.click();await state('お気に入り解除',true);
 const articles=()=>mp.locator('button[data-act="favs:articles"]'),games=()=>mp.locator('button[data-act="favs:games"]');
 const count=async (locator,label)=>locator.getByText(label,{exact:true}).waitFor({timeout:5000});
 await mp.locator('.side nav a[href="#favorites"]').click();
 // The old source fails here: same already-open My Page still showed articles 0.
 await count(articles(),'記事 1');await count(games(),'ゲーム 2');
 await mp.locator('#list a[href="https://denkicontrol.com/articles/plc-basic.html"]').waitFor();
 assert.equal(fullReads,initialFull,'no general reload');assert.equal(profileWrites,0);
 await heart.click();await state('お気に入り登録',false);
 await mp.evaluate(()=>window.dispatchEvent(new Event('focus')));await count(articles(),'記事 0');await count(games(),'ゲーム 2');
 await heart.click();await state('お気に入り解除',true);
 await mp.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await count(articles(),'記事 1');
 // The member-side remove uses the fresh revision and only removes this
 // article. Public heart rechecks the same ID on focus; game favorites persist.
 await mp.locator('#list button[data-act="star:plc-basic"]').click();await count(articles(),'記事 0');await count(games(),'ゲーム 2');
 await web.evaluate(()=>window.dispatchEvent(new Event('focus')));await state('お気に入り登録',false);
 await heart.click();await state('お気に入り解除',true);await mp.evaluate(()=>window.dispatchEvent(new Event('focus')));await count(articles(),'記事 1');
 // Concurrent delayed result from previous session cannot hydrate a switched
 // account. Trigger actual recheck then cookie switch and session signal while held.
 let start,resolve;
 const started=new Promise(r=>start=r),promise=new Promise(r=>resolve=r);held={started:start,promise,resolve};
 await mp.evaluate(()=>window.dispatchEvent(new Event('focus')));await started;assert.equal(await mp.locator('#desk').evaluate(el=>el.hidden),true);
 await cookie(other);
 await mp.evaluate(()=>{const channel=new BroadcastChannel('dc-members-session');channel.postMessage('changed');channel.close()});
 releaseHeld();await mp.locator('#mail').waitFor({timeout:5000});assert.equal(await mp.locator('.member-number-text').count(),0);
 // Guest cannot read favorite snapshot even with a known old scope.
 await ctx.clearCookies();const unauthorized=await mp.evaluate(async()=>{const r=await fetch('/member-api/favorites-refresh',{method:'POST',headers:{'Content-Type':'application/json','X-DC-Account':'1'},body:JSON.stringify({scope:'a'.repeat(64),revision:1})});return r.status;});assert.equal(unauthorized,401);
 assert.equal(bridgeWrites,4);assert.equal(profileWrites,1);assert(refresh>=3);
 const one=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='synthetic-1'").get().details),two=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='synthetic-2'").get().details);
 assert.deepEqual(one.stars,['plc-basic']);assert.deepEqual(one.favorites,['volt-rush','ponkotsu-robo']);assert.deepEqual(two.stars,['relay-basic']);assert.deepEqual(two.favorites,[]);
});
