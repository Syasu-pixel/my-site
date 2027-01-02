import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';import {database,fixture} from '../sqlite-test.mjs';import worker from './owner-worker.generated.mjs';
import {decorateFavorites,sitemapArticlePaths} from '../../../../scripts/member-favorites-presentation.mjs';
const read=p=>readFileSync(new URL('../../../../'+p,import.meta.url),'utf8'),publicPaths=new Set(sitemapArticlePaths(read('sitemap.xml')));
const root='https://denkicontrol.com',member='https://members.denkicontrol.com',token='b'.repeat(64),scope='a'.repeat(64);
test('isolated real Chromium public pages: same-site HttpOnly cookie, two language articles, four active game cards, login guidance and My Page state',async t=>{
 const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_FAVORITE_BRIDGE_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'},h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex'),now=Math.floor(Date.now()/1000);
 db.db.prepare("INSERT INTO dc_number VALUES(1,'0000000001','regular','synthetic',?,'member-v1')").run(h('mail','person@example.invalid'));
 db.db.prepare("INSERT INTO dc_identity VALUES('synthetic',?,?)").run(h('mail','person@example.invalid'),now);
 db.db.prepare("INSERT INTO dc_session VALUES(?,?,'synthetic',?,0,?)").run(h('session',token),scope,now,now+600);
 db.db.prepare("INSERT INTO dc_profile(subject,revision,details) VALUES('synthetic',1,?)").run(JSON.stringify({name:'Test',normalized:'test',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}));
 const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,serviceWorkers:'block'});
 t.after(async()=>{await browser.close();db.db.close()});
 const old=globalThis.fetch;globalThis.fetch=()=>{assert.fail('external communication')};t.after(()=>{globalThis.fetch=old});
 const pages=['articles/plc-basic.html','en/articles/plc-basic.html','games/index.html','en/games/index.html'];
 const html=Object.fromEntries(pages.map(p=>['/'+p.replace(/index\.html$/,''),decorateFavorites(p,read(p),publicPaths)]));
 let credentialed=0,changes=0,heldStatus=null,pausedRead=null;
 const pauses=[];
 const pauseNextStatus=()=>{let start,release,done;const p={started:new Promise(r=>start=r),start:()=>start(),pending:new Promise(r=>release=r),release:()=>release(),done:new Promise(r=>done=r),finish:()=>done()};pausedRead=p;pauses.push(p);return p};
 t.after(()=>{heldStatus?.release();for(const p of pauses)p.release()});
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===root){
   if(html[u.pathname])return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html[u.pathname]});
   if(u.pathname==='/assets/js/member-favorites.js')return route.fulfill({status:200,contentType:'text/javascript',body:read('assets/js/member-favorites.js')});
   if(u.pathname==='/assets/css/member-favorites.css')return route.fulfill({status:200,contentType:'text/css',body:read('assets/css/member-favorites.css')});
   if(u.pathname==='/games/arcade.css')return route.fulfill({status:200,contentType:'text/css',body:read('games/arcade.css')});
  }
  if(u.origin===member&&u.pathname==='/member-api/favorites-bridge'){
   const headers=await req.allHeaders();let statusRead=false;if(req.method()==='POST'){
    if(headers.cookie?.includes('__Host-dcMember='+token))credentialed++;
    const body=JSON.parse(req.postData());if(body.op==='set')changes++;statusRead=body.op==='status';
    if(body.op==='status'&&heldStatus){const h=heldStatus;h.started++;await h.pending;}
   }
   const result=await worker.fetch(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postData()}: {})}),env,{});
   const payload={status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()};
   if(statusRead&&pausedRead){const p=pausedRead;pausedRead=null;p.start();await p.pending;await route.fulfill(payload);p.finish();return}
   return route.fulfill(payload);
  }
  return route.fulfill({status:404,body:''}); // no other network requests
 });
 await context.addCookies([{name:'__Host-dcMember',value:token,url:member+'/',httpOnly:true,secure:true,sameSite:'Strict'}]);
 const page=await context.newPage(),button=()=>page.locator('button[data-dc-favorite="plc-basic"]');
 // Browser hit-testing, not a forced click: the stretched launch must not cover
 // hearts, status text or How to Play. Card art must still launch as before.
 async function hit(locator,selector){
  await locator.scrollIntoViewIfNeeded();
  const result=await locator.evaluate((el,sel)=>{
   const r=el.getBoundingClientRect(),top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return {ok:!!top?.closest(sel),target:top?.className?.baseVal||top?.className||top?.tagName};
  },selector);assert(result.ok,'Unexpected hit target '+JSON.stringify(result)+' for '+selector);
 }
 async function arcadeHits(){
  const cards=page.locator('#games .cab:visible');
  assert.equal(await cards.count(),4);
  for(const card of await cards.all()){
   await hit(card.locator('button[data-dc-favorite]'), 'button[data-dc-favorite]');
   await hit(card.locator('.how'),'.how');
   await hit(card.locator('.screen'),'.launch');
  }
 }
 async function arcadeWidths(){
  for(const width of [390,1280]){
   await page.setViewportSize({width,height:844});
   await arcadeHits();
  }
  await page.setViewportSize({width:390,height:844});
 }

 // First-ever state is unknown: no click or write until authenticated status returns.
 const firstRead=pauseNextStatus();await page.goto(root+'/articles/plc-basic.html');await firstRead.started;
 try{assert.equal(await button().isDisabled(),true);const firstPoint=await button().boundingBox();assert(firstPoint);await page.mouse.click(firstPoint.x+firstPoint.width/2,firstPoint.y+firstPoint.height/2);assert.equal(changes,0)}
 finally{firstRead.release()}
 await firstRead.done;await button().getByText('お気に入り登録',{exact:true}).waitFor();assert.equal(await button().count(),1);
 // Let startup pageshow settle; hold a genuine background status result after
 // the Worker read (old selection=false), then click while that result is pending.
 await page.waitForTimeout(350);await button().and(page.locator(':enabled')).waitFor();
 const background=pauseNextStatus();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await background.started;
 try{
  assert.equal(await button().isEnabled(),true,'a ready favorite must accept clicks during a background read');
  await button().getByText('お気に入り登録',{exact:true}).waitFor();await button().click();
  await button().getByText('お気に入り解除',{exact:true}).waitFor();assert.equal(changes,1);
 }finally{background.release()}
 await background.done;await page.waitForTimeout(150);
 await button().getByText('お気に入り解除',{exact:true}).waitFor();assert.equal(await button().getAttribute('aria-pressed'),'true');assert.equal(changes,1,'stale background reply must not overwrite or duplicate the accepted write');
 // The same account and canonical ID through another language URL must display the same state.
 await page.goto(root+'/en/articles/plc-basic.html');await button().getByText('Remove favorite',{exact:true}).waitFor();
 // A scheduled background status refresh must not disable a native button
 // between pointerdown and pointerup: Chromium then suppresses its click.
 // Let the page's initial pageshow refresh settle; simulate a focus change
 // during a real press, and hold any incorrectly started status response.
 await page.waitForTimeout(350);await button().and(page.locator(':enabled')).waitFor();await button().scrollIntoViewIfNeeded();
 let release;const held={started:0,pending:new Promise(r=>release=r),release:()=>release()};heldStatus=held;
 const point=await button().boundingBox();assert(point);
 await page.mouse.move(point.x+point.width/2,point.y+point.height/2);await page.mouse.down();
 try{
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(300);assert.equal(held.started,0,'background refresh must wait while favorite is pressed');
  assert.equal(await button().isEnabled(),true,'real favorite press stays enabled until pointerup');
 }finally{await page.mouse.up();heldStatus=null;held.release();}
 await button().getByText('Add favorite',{exact:true}).waitFor();
 await page.goto(root+'/games/');const game=page.locator('button[data-dc-favorite="volt-rush"]');
 await game.getByText('お気に入り登録',{exact:true}).waitFor();assert.equal(await page.locator('button[data-dc-favorite]:visible').count(),4);
 await arcadeWidths();
 await game.click();await game.getByText('お気に入り解除',{exact:true}).waitFor();
 await hit(page.locator('[data-dc-favorite-control="volt-rush"] [data-dc-favorite-note]'),'[data-dc-favorite-note]');
 // The real Japanese arcade contains the inert English template. Exercise DOM replacement, as locale change does.
 await page.evaluate(()=>{const alternate=document.querySelector('template#en').content.querySelector('main').cloneNode(true);document.querySelector('main').replaceWith(alternate);document.documentElement.lang='en'});
 await game.getByText('Remove favorite',{exact:true}).waitFor();assert.equal(await page.locator('button[data-dc-favorite]:visible').count(),4);
 await arcadeWidths();
 assert.equal(await page.evaluate(()=>document.cookie.includes('__Host-dcMember')),false);
 assert(credentialed>=5);assert.equal(changes,3);
 const profile=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='synthetic'").get().details);assert.deepEqual(profile.stars,[]);assert.deepEqual(profile.favorites,['volt-rush']);
 // No cookie: no state disclosure, no auto-save. A sign-in click only navigates to members.
 await context.clearCookies();await page.goto(root+'/en/games/');await game.getByText('Sign in to save',{exact:true}).waitFor();
 await arcadeWidths();
 await page.evaluate(()=>{window.open=(url,target,features)=>{window.__favoriteLogin={url,target,features};return null}});await game.click();
 const link=await page.evaluate(()=>window.__favoriteLogin);assert.equal(link.url,member+'/en/mypage/#login');assert.match(link.features,/noopener/);assert.equal(changes,3);
 // A real account-cookie switch while a background read is held must never
 // apply a click made in the previous account to the new account.
 const otherToken='c'.repeat(64),otherScope='d'.repeat(64);
 db.db.prepare("INSERT INTO dc_number VALUES(2,'0000000002','regular','other',?,'member-v1')").run(h('mail','other@example.invalid'));
 db.db.prepare("INSERT INTO dc_identity VALUES('other',?,?)").run(h('mail','other@example.invalid'),now);
 db.db.prepare("INSERT INTO dc_session VALUES(?,?,'other',?,0,?)").run(h('session',otherToken),otherScope,now,now+600);
 db.db.prepare("INSERT INTO dc_profile(subject,revision,details) VALUES('other',1,?)").run(JSON.stringify({name:'Other',normalized:'other',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}));
 const setCookie=value=>context.addCookies([{name:'__Host-dcMember',value,url:member+'/',httpOnly:true,secure:true,sameSite:'Strict'}]);
 await setCookie(token);await page.goto(root+'/en/articles/plc-basic.html');await button().getByText('Add favorite',{exact:true}).waitFor();
 await page.waitForTimeout(350);await button().and(page.locator(':enabled')).waitFor();
 const accountRead=pauseNextStatus();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await accountRead.started;
 try{
  await setCookie(otherToken);await button().click();
  await page.locator('[data-dc-favorite-note]').getByText('Your account changed. Check the updated state before continuing.',{exact:true}).waitFor();
  await button().getByText('Add favorite',{exact:true}).waitFor();assert.equal(changes,4,'one rejected scope-guarded attempt, no retry mutation');
 }finally{accountRead.release()}
 await accountRead.done;await page.waitForTimeout(150);
 const oldProfile=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='synthetic'").get().details),otherProfile=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='other'").get().details);
 assert.deepEqual(oldProfile.stars,[]);assert.deepEqual(oldProfile.favorites,['volt-rush']);assert.deepEqual(otherProfile.stars,[]);assert.deepEqual(otherProfile.favorites,[]);assert.equal(await button().getAttribute('aria-pressed'),'false');assert.equal(changes,4);
});
