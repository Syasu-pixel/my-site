import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {chromium} from 'playwright';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),origin='https://denkicontrol.com';
const expected=['GLOBAL','JP','US','CA','GB','DE','FR','IT','ES','NL','PL','SE'];
test('real common menu: 11 confirmed markets, legacy choice retained, responsive JA/EN arcade head',async t=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),p=await c.newPage();
 await c.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin===origin&&['/games/','/en/games/'].includes(u.pathname))return route.fulfill({status:200,contentType:'text/html; charset=UTF-8',body:read(u.pathname.slice(1)+'index.html')});
  if(u.origin===origin&&u.pathname==='/assets/js/member-country-sync.mjs')return route.fulfill({status:200,contentType:'text/javascript',body:read('assets/js/member-country-sync.mjs')});
  if(u.origin===origin&&u.pathname==='/assets/js/country-purchase-market.mjs')return route.fulfill({status:200,contentType:'text/javascript',body:read('assets/js/country-purchase-market.mjs')});
  return route.fulfill({status:404,body:''});
 });
 for(const [path,lang] of [['/games/','ja'],['/en/games/','en']]){
  await p.goto(origin+path);await p.evaluate(()=>localStorage.setItem('dc-country-language-v1','IN'));await p.reload();assert.equal(new URL(p.url()).pathname,path);
  for(const width of [390,1366]){
   await p.setViewportSize({width,height:844});
   await p.locator('#dc-menu-toggle').click();
   const field=p.locator('#dc-country-select');await field.waitFor();
   const opts=await field.locator('option:not([disabled])').evaluateAll(a=>a.map(x=>x.value));assert.deepEqual(opts,expected);
   assert.equal(await field.inputValue(),'LEGACY');
   assert.equal(await p.evaluate(()=>localStorage.getItem('dc-country-language-v1')),'IN');
   assert.equal(await p.evaluate(()=>document.documentElement.dataset.purchaseCountry),'GLOBAL');
   const box=await field.boundingBox();assert(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.match(await p.locator('#dc-country-status').textContent(),lang==='ja'?/OneLink.*商品紹介のみ.*保持/:/OneLink.*information only.*retained/);
   await p.locator('#dc-menu-toggle').click();
  }
  await p.locator('#dc-menu-toggle').click();await p.locator('#dc-country-select').selectOption(lang==='ja'?'JP':'US');
  assert.equal(await p.evaluate(()=>localStorage.getItem('dc-country-language-v1')),lang==='ja'?'JP':'US');
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.purchaseCountry),lang==='ja'?'JP':'US');
 }
});
