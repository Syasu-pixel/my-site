import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';import {database,fixture} from '../sqlite-test.mjs';import worker from './owner-worker.generated.mjs';
const member='https://members.denkicontrol.com',pub='https://denkicontrol.com',qaEmail='country@example.invalid',otherEmail='unset@example.invalid';
test('isolated Chromium optional country UI and explicit same-site account sync; no real mail or route redirection',async t=>{
 const db=database(':memory:',false);for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_COUNTRY_BRIDGE_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_SUPPORT_ENABLED:'1',MEMBER_APPEARANCE_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:{},SOFTWARE_AUDIT_KEY:'a'.repeat(64)};
 db.db.exec('UPDATE dc_gate SET opened=1');
 const mailbox=[],old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');const msg=JSON.parse(init.body);assert.ok([qaEmail,otherEmail].includes(msg.to[0]));mailbox.push(msg);return Response.json({id:'synthetic-'+mailbox.length})};
 t.after(()=>{globalThis.fetch=old;db.db.close()});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});
 t.after(()=>browser.close());
 const module=readFileSync(new URL('../../../../assets/js/member-country-sync.mjs',import.meta.url),'utf8');let bridgeCalls=0,credentialed=0;
 async function createContext(){const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===pub&&u.pathname==='/country-fixture')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset=utf-8><title>Isolated public country helper</title><p>Explicit choice only</p>'});
  if(u.origin===pub&&u.pathname==='/assets/js/member-country-sync.mjs')return route.fulfill({status:200,contentType:'text/javascript',body:module});
  if(u.origin===member){const headers=await req.allHeaders();if(u.pathname==='/member-api/country-bridge'&&req.method()==='POST'){bridgeCalls++;if(headers.cookie?.includes('__Host-dcMember='))credentialed++}
   headers['cf-connecting-ip']='192.0.2.1';const pending=[],response=await worker.fetch(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);const responseHeaders=Object.fromEntries(response.headers);delete responseHeaders['set-cookie'];const cookies=response.headers.getSetCookie();if(cookies.length)responseHeaders['set-cookie']=cookies.join('\n');return route.fulfill({status:response.status,headers:responseHeaders,body:Buffer.from(await response.arrayBuffer())});
  }
  return route.fulfill({status:404,body:''});
 });return ctx}
 async function signIn(page,lang,email){
  // All mail transport and both HTTPS origins are intercepted; no external connection allowed.
  db.db.exec('DELETE FROM dc_limit');
  await page.goto(member+(lang==='en'?'/en':'')+'/mypage/#login');
  await page.locator('#mail').fill(email);await page.locator('#consent').check();
  const count=mailbox.length;
  await page.locator('#request button.primary').click();
  await page.locator('#samplePin').waitFor();assert.equal(mailbox.length,count+1);assert.deepEqual(mailbox.at(-1).to,[email]);
  const code=mailbox.at(-1).text.match(/\b[0-9]{8}\b/)[0];
  await page.locator('#samplePin').fill(code);await page.locator('#deviceKind').selectOption('shared');await page.locator('#pin-demo button').click();
 }
 async function verifyCountryControl(page){
  const selector=page.locator('#country-preference');
  await selector.waitFor();const initial=await selector.inputValue();
  for(const width of [320,390,768,1363]){
   await page.setViewportSize({width,height:900});
   for(const theme of ['light','dark']){
    const before=await page.evaluate(value=>{const h=document.documentElement,old=h.getAttribute('data-dc-theme');h.setAttribute('data-dc-theme',value);return old},theme);
    await selector.selectOption('GB');await selector.focus();
    const info=await selector.evaluate(el=>{const r=el.getBoundingClientRect(),wrap=el.parentElement,w=wrap.getBoundingClientRect(),s=getComputedStyle(el),arrow=getComputedStyle(wrap,'::after');return {width:r.width,height:r.height,right:r.right,left:r.left,wrap:w.width,view:innerWidth,scheme:s.colorScheme,appearance:s.appearance,paddingInlineEnd:parseFloat(s.paddingInlineEnd),border:s.borderTopWidth,arrow:arrow.pointerEvents,option:el.selectedOptions[0].textContent,focus:document.activeElement===el,overflow:document.documentElement.scrollWidth>innerWidth}});
    assert.ok(info.height>=44&&info.width>150&&info.width<=430.5&&Math.abs(info.width-info.wrap)<1,'size '+theme+' '+width+': '+JSON.stringify(info));
    assert.ok(info.left>=0&&info.right<=info.view+1&&!info.overflow,'viewport containment '+theme+' '+width);
    assert.equal(info.scheme,theme);assert.equal(info.appearance,'none');assert.ok(info.paddingInlineEnd>=35&&info.focus);
    assert.equal(info.arrow,'none');assert.match(info.option,/United Kingdom|イギリス/);
    await page.evaluate(value=>{if(value===null)document.documentElement.removeAttribute('data-dc-theme');else document.documentElement.setAttribute('data-dc-theme',value)},before);
   }
  }
  await selector.selectOption(initial);
  await page.setViewportSize({width:390,height:844});
 }
 const failures=[],ctx=await createContext(),p=await ctx.newPage();p.on('pageerror',e=>failures.push(e.message));
 await signIn(p,'ja',qaEmail);
 await p.locator('#join-form').waitFor();assert.match(await p.locator('.formbox h2').textContent(),/プロフィールを設定/);
 assert.equal(await p.locator('#join-form #nickname').count(),1);assert.equal(await p.locator('#join-form #country-preference').count(),1);
 assert.equal(await p.locator('#join-form #country-preference').getAttribute('required'),null);await verifyCountryControl(p);

 await p.locator('#country-preference').waitFor();assert.equal(await p.locator('#country-preference option:not([disabled])').count(),12);assert.equal(await p.locator('#country-preference').inputValue(),'GLOBAL');
 await p.locator('#nickname').fill('CountryBrowserQA');await p.locator('#country-preference').selectOption('US');await p.locator('[data-review]:enabled').click();await p.locator('#review-dialog .primary').click();
 await p.waitForURL(member+'/en/mypage/#home');await p.getByText('CountryBrowserQA',{exact:true}).first().waitFor();
 await p.goto(member+'/en/mypage/#profile');await p.locator('#country-preference').waitFor();assert.equal(await p.locator('#country-preference').inputValue(),'US');await verifyCountryControl(p);
 await p.locator('#country-preference').selectOption('JP');await p.locator('[data-review]:enabled').click();await p.locator('#review-dialog .primary').click();await p.waitForURL(member+'/mypage/#home');await p.getByText('CountryBrowserQA',{exact:true}).first().waitFor();
 await p.goto(member+'/mypage/#profile');await p.locator('#country-preference').waitFor();assert.equal(await p.locator('#country-preference').inputValue(),'JP');
 for(const width of [320,390,768,1363]){await p.setViewportSize({width,height:900});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow '+width)}
 await p.goto(pub+'/country-fixture');
 const result=await p.evaluate(async()=>{const m=await import('/assets/js/member-country-sync.mjs'),sync=m.memberCountrySync();localStorage.setItem(m.countryPreferenceKey,'US');const cancelled=await sync.read(false),view=await sync.read(true);const before=localStorage.getItem(m.countryPreferenceKey);const saved=await sync.save({view,country:'CA',confirmed:true});const still=localStorage.getItem(m.countryPreferenceKey);const apply=sync.apply({view:saved,confirmed:true});return{cancelled,view,before,saved,still,apply,after:localStorage.getItem(m.countryPreferenceKey),path:location.pathname}});
 assert.equal(result.cancelled.state,'cancelled');assert.equal(result.view.country,'JP');assert.equal(result.before,'US');assert.equal(result.saved.country,'CA');assert.equal(result.still,'US');assert.equal(result.apply.state,'applied');assert.equal(result.after,'CA');assert.equal(result.path,'/country-fixture');assert.equal(bridgeCalls,2);assert.equal(credentialed,2);
 await p.goto(member+'/en/mypage/#profile');await p.locator('#country-preference').waitFor();assert.equal(await p.locator('#country-preference').inputValue(),'CA');
 const first=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE json_extract(details,'$.name')='CountryBrowserQA'").get().details);assert.equal(first.country,'CA');
 // New browser, separate cookie jar and real synthetic OTP: no reliance on previous localStorage or session.
 const second=await createContext(),q=await second.newPage();q.on('pageerror',e=>failures.push(e.message));
 await signIn(q,'en',qaEmail);await q.locator('.member-number-text').waitFor();assert.equal(await q.locator('.member-number-text').textContent(),'0000000001');
 await q.goto(member+'/en/mypage/#profile');await q.locator('#country-preference').waitFor();assert.equal(await q.locator('#country-preference').inputValue(),'CA');
 // Register second ordinary member without selecting region; verify omission and founding badge in exact UI.
 const third=await createContext(),r=await third.newPage();r.on('pageerror',e=>failures.push(e.message));
 await signIn(r,'en',otherEmail);await r.locator('#join-form #country-preference').waitFor();assert.match(await r.locator('.formbox h2').textContent(),/Set up your profile/);
 await r.locator('#nickname').fill('UnsetBrowserQA');await r.locator('[data-review]:enabled').click();await r.locator('#review-dialog .primary').click();
 await r.locator('.member-number-text').waitFor();assert.equal(await r.locator('.member-number-text').textContent(),'0000000002');
 const untouched=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE json_extract(details,'$.name')='UnsetBrowserQA'").get().details);assert.equal(untouched.country,undefined);
 // Historical account created before the market change. No new legacy value
 // may be picked; a normal profile save keeps that existing exact value.
 db.db.exec("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.country','IN') WHERE json_extract(details,'$.name')='UnsetBrowserQA'");
 await r.goto(member+'/en/mypage/#profile');await r.reload();await r.locator('#country-preference').waitFor();
 assert.equal(await r.locator('#country-preference').inputValue(),'LEGACY');
 assert.equal(await r.locator('#country-preference option:not([disabled])').count(),12);
 assert.equal(await r.locator('#country-preference option[value=IN]').count(),0);
 await r.locator('input[name=icon][value=chip]').check();await r.locator('[data-review]:enabled').click();await r.locator('#review-dialog .primary').click();
 await r.waitForURL(member+'/en/mypage/#home');await r.locator('.member-number-text').waitFor();
 const savedLegacy=JSON.parse(db.db.prepare("SELECT details FROM dc_profile WHERE json_extract(details,'$.name')='UnsetBrowserQA'").get().details);assert.equal(savedLegacy.country,'IN');assert.equal(savedLegacy.icon,'chip');
 
 await r.goto(member+'/en/mypage/#catalog');const founder=r.locator('#commemorative-badges .review-medal-tile');await founder.waitFor();assert.match(await founder.textContent(),/Earned/);
 assert.equal(mailbox.length,3);

 assert.deepEqual(failures,[]);
});
