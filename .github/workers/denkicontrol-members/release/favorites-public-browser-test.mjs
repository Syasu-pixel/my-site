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
 let credentialed=0,changes=0,pauseStatus=null;
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===root){
   if(html[u.pathname])return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html[u.pathname]});
   if(u.pathname==='/assets/js/member-favorites.js')return route.fulfill({status:200,contentType:'text/javascript',body:read('assets/js/member-favorites.js')});
   if(u.pathname==='/assets/css/member-favorites.css')return route.fulfill({status:200,contentType:'text/css',body:read('assets/css/member-favorites.css')});
   if(u.pathname==='/games/arcade.css')return route.fulfill({status:200,contentType:'text/css',body:read('games/arcade.css')});
  }
  if(u.origin===member&&u.pathname==='/member-api/favorites-bridge'){
   const headers=await req.allHeaders();if(req.method()==='POST'){
    if(headers.cookie?.includes('__Host-dcMember='+token))credentialed++;
    const operation=JSON.parse(req.postData()).op;
    if(operation==='set')changes++;
    if(operation==='status'&&pauseStatus)await pauseStatus;
   }
   const result=await worker.fetch(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postData()}: {})}),env,{});
   return route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:await result.text()});
  }
  return route.fulfill({status:404,body:''}); // no other network requests
 });
 await context.addCookies([{name:'__Host-dcMember',value:token,url:member+'/',httpOnly:true,secure:true,sameSite:'Strict'}]);
 const page=await context.newPage(),button=()=>page.locator('button[data-dc-favorite="plc-basic"]');
 // A focus/pageshow refresh deliberately revokes the prior display snapshot while
 // the account is rechecked. Observe the label, pressed state and availability
 // in one DOM query, not across two independent polling/action round trips.
 async function favoriteState(control,label,pressed){
  await control.and(page.locator('[aria-pressed="'+String(pressed)+'"]:not([disabled])')).getByText(label,{exact:true}).waitFor();
 }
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

 await page.goto(root+'/articles/plc-basic.html');
 await favoriteState(button(),'お気に入り登録',false);assert.equal(await button().count(),1);
 await button().click();await favoriteState(button(),'お気に入り解除',true);
 // Exercise the race explicitly: focus must revoke stale state until a new
 // credentialed status arrives, then restore the committed favorite.
 let resumeStatus;pauseStatus=new Promise(resolve=>{resumeStatus=resolve});
 try{
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await button().and(page.locator('[aria-pressed="false"][disabled]')).getByText('お気に入りを確認中…',{exact:true}).waitFor();
 }finally{pauseStatus=null;resumeStatus();}
 await favoriteState(button(),'お気に入り解除',true);
 // The same account and canonical ID through another language URL must display the same state.
 await page.goto(root+'/en/articles/plc-basic.html');await favoriteState(button(),'Remove favorite',true);await button().click();await favoriteState(button(),'Add favorite',false);
 await page.goto(root+'/games/');const game=page.locator('button[data-dc-favorite="volt-rush"]');
 await favoriteState(game,'お気に入り登録',false);assert.equal(await page.locator('button[data-dc-favorite]:visible').count(),4);
 await arcadeWidths();
 await game.click();await favoriteState(game,'お気に入り解除',true);
 await hit(page.locator('[data-dc-favorite-control="volt-rush"] [data-dc-favorite-note]'),'[data-dc-favorite-note]');
 // The real Japanese arcade contains the inert English template. Exercise DOM replacement, as locale change does.
 await page.evaluate(()=>{const alternate=document.querySelector('template#en').content.querySelector('main').cloneNode(true);document.querySelector('main').replaceWith(alternate);document.documentElement.lang='en'});
 await favoriteState(game,'Remove favorite',true);assert.equal(await page.locator('button[data-dc-favorite]:visible').count(),4);
 await arcadeWidths();
 assert.equal(await page.evaluate(()=>document.cookie.includes('__Host-dcMember')),false);
 assert(credentialed>=5);assert.equal(changes,3);
 const profile=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE subject='synthetic'").get().details);assert.deepEqual(profile.stars,[]);assert.deepEqual(profile.favorites,['volt-rush']);
 // No cookie: no state disclosure, no auto-save. A sign-in click only navigates to members.
 await context.clearCookies();await page.goto(root+'/en/games/');await favoriteState(game,'Sign in to save',false);
 await arcadeWidths();
 await page.evaluate(()=>{window.open=(url,target,features)=>{window.__favoriteLogin={url,target,features};return null}});await game.click();
 const link=await page.evaluate(()=>window.__favoriteLogin);assert.equal(link.url,member+'/en/mypage/#login');assert.match(link.features,/noopener/);assert.equal(changes,3);
});
