// Exact static shell and client, only synthetic auth and intercepted routes. No provider calls.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const pub='https://denkicontrol.com',members='https://members.denkicontrol.com';
const root=new URL('../../../../',import.meta.url), read=p=>readFileSync(new URL(p,root));
const types={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',png:'image/png'};
const allowed=/^\/admin\/[a-zA-Z0-9._-]+\.(?:html|css|js|mjs)$|^\/assets\/images\/common\/site-logo-dcl\.png$/;
const user={id:'12345678-1234-4000-a000-123456789abc',is_anonymous:false};
const summary={total:0,today:0,active:0,owners:0,open:true,people:[],queue:[],games:[],log:[],daily:0,monthly:0,mb:0,backup:'synthetic',sync:0,failed:0,appearanceReadAvailable:false};
async function harness(t){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await context.addInitScript(({user})=>{
  const mode=new URL(location.href).searchParams.get('fixture');
  let current=mode==='guest'?null:{user,access_token:'synthetic-browser-no-real-access',expires_at:Math.floor(Date.now()/1000)+1800};
  const listeners=[];let release;
  const barrier=mode==='hold'?new Promise(r=>{release=r}):Promise.resolve();
  const auth={getSession:async()=>({data:{session:current}}),getUser:async()=>{await barrier;return {data:{user:mode==='wrong'?{...user,id:'different'}:mode==='anon'?{...user,is_anonymous:true}:current?.user}}},onAuthStateChange(fn){listeners.push(fn);return {data:{subscription:{unsubscribe(){}}}}},signOut:async()=>{current=null;listeners.forEach(fn=>fn('SIGNED_OUT',null));return {}}};
  window.supabase={createClient:()=>({auth})};
  window.syntheticReleaseAuth=()=>release?.();
  window.syntheticSwitch=()=>{current={...current,user:{id:'different',is_anonymous:false}};listeners.forEach(fn=>fn('SIGNED_IN',current))};
 },{user});
 const cors={'access-control-allow-origin':pub,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, OPTIONS'};
 await context.route('**/*',async route=>{
  const r=route.request(),u=new URL(r.url());
  if(u.origin===pub&&allowed.test(u.pathname)){
   try{let body=read(u.pathname.slice(1));const ext=u.pathname.split('.').at(-1);
    if(ext==='html')body=Buffer.from(body.toString().replace(/<script[^>]+src="https:\/\/cdn\.jsdelivr\.net[^"]+"[^>]*><\/script>/g,''));
    return route.fulfill({status:200,contentType:types[ext],body});
   }catch{return route.fulfill({status:404,body:''});}
  }
  if(r.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  if(u.origin===members&&u.pathname==='/admin/members')return route.fulfill({status:200,headers:cors,json:summary});
  if(u.origin===members&&u.pathname==='/admin/members/support'&&u.search==='?summary=1')return route.fulfill({status:200,headers:cors,json:{pendingCount:3}});
  if(u.hostname==='gxworks2-support-api.syasuta0819.workers.dev')return route.fulfill({status:200,headers:cors,json:{ok:true,hasMore:false,inquiries:[]}});
  // No comment authority or data: any legacy backend read is denied. No external request escapes.
  return route.fulfill({status:403,headers:cors,body:'unavailable'});
 });
 return await context.newPage();
}
const measure=page=>page.evaluate(()=>{
 const rect=s=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10)};
 const keys=['.side','.brand','.brand img','.nav','.nav a[href="./articles.html"]','.topbar','.topbar h1','.mobile-admin-nav'];
 const result=Object.fromEntries(keys.map(k=>[k,rect(k)]));result.shell=rect('.shell')?.slice(0,3);result.theme=rect('#theme,#commentTheme');result.logout=rect('#logout,#commentLogout');
 result.links=[...document.querySelectorAll('.side .nav>a,.mobile-admin-nav>a')].map(e=>[e.getAttribute('href'),e.hidden]);
 result.questions=[rect('.side .member-questions-link'),rect('.mobile-admin-nav .member-questions-link')];
 return result;
});
test('comment management matches the current member shell on six widths and both themes',async t=>{
 const page=await harness(t);
 for(const dark of [false,true])for(const width of [320,390,768,900,901,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(pub+'/admin/members.html');
  await page.evaluate(d=>{localStorage.setItem('dc-theme',d?'dark':'light');document.documentElement.dataset.dcTheme=d?'dark':'light'},dark);
  await page.locator('#board').waitFor({state:'visible'});
  await page.waitForFunction(()=>[...document.querySelectorAll('.member-questions-link')].length===2&&[...document.querySelectorAll('.member-questions-link')].every(e=>!e.hidden));
  const a=await measure(page);
  await page.goto(pub+'/admin/comments.html');
  await page.locator('#commentProtectedContent').waitFor({state:'visible'});
  await page.waitForFunction(()=>[...document.querySelectorAll('.member-questions-link')].length===2&&[...document.querySelectorAll('.member-questions-link')].every(e=>!e.hidden));
  const b=await measure(page);
  assert.deepEqual(b,a,`shell mismatch at ${width}px ${dark?'dark':'light'}`);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`comment shell overflow at ${width}`);
  console.log(`PASS ${width}px ${dark?'dark':'light'}`);
 }
});
test('shell remains visible while protected content stays hidden until synthetic identity verified; guest and changed identity fail closed',async t=>{
 const page=await harness(t);
 await page.goto(pub+'/admin/comments.html?fixture=hold');
 assert.equal(await page.locator('#commentShell').isVisible(),true);
 assert.equal(await page.locator('#commentProtectedContent').isVisible(),false);
 assert.equal(await page.locator('#commentLogout').isDisabled(),true);
 await page.evaluate(()=>window.syntheticReleaseAuth());
 await page.locator('#commentProtectedContent').waitFor({state:'visible'});
 assert.equal(await page.locator('#commentLogout').isEnabled(),true);
 await page.evaluate(()=>window.syntheticSwitch());
 await page.locator('#commentProtectedContent').waitFor({state:'hidden'});
 assert.equal(await page.locator('#commentLogout').isDisabled(),true);
 for(const mode of ['wrong','anon']){
  await page.goto(pub+'/admin/comments.html?fixture='+mode);
  await page.waitForFunction(()=>document.getElementById('commentLoginCheck').textContent.includes('ログインを確認できませんでした'));
  assert.equal(await page.locator('#commentProtectedContent').isVisible(),false);
 }
 await page.goto(pub+'/admin/comments.html?fixture=guest');
 await page.waitForURL(pub+'/admin/login.html');
});
