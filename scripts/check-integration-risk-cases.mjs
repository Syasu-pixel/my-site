import {chromium} from 'playwright';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {resolve} from 'node:path';
const out=resolve(process.argv[2]||'../integration-build'),selection=JSON.parse(await readFile('.github/article-components/sidebar/browser-test-selection.json','utf8')),origin='http://127.0.0.1:'+(process.env.REVIEW_PORT||8768);
await mkdir(resolve(out,'risk-evidence'),{recursive:true});const browser=await chromium.launch(),checks=[],failures=[];
const assert=(v,m)=>{if(!v)throw Error(m)},overlap=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
// Verify real scrolling rather than assuming that scrollIntoView necessarily moves
// the drawer: its last control may already fit while only bottom padding overflows.
async function verifyDrawerScroll(p,drawer,last){
 const state=await drawer.evaluate(e=>({overflow:e.scrollHeight-e.clientHeight,style:getComputedStyle(e).overflowY}));
 if(state.overflow>1){
  assert(['auto','scroll'].includes(state.style),'overflowing drawer is not user-scrollable');
  await drawer.evaluate(e=>{e.scrollTop=0;});
  const m=await drawer.boundingBox();assert(m&&m.width>0&&m.height>0,'drawer not visible');
  await p.mouse.move(m.x+m.width/2,m.y+m.height/2);
  await p.mouse.wheel(0,Math.max(1000,state.overflow+20));
  await p.waitForFunction(()=>{const e=document.getElementById('dc-menu-drawer');return e&&e.scrollTop>=e.scrollHeight-e.clientHeight-1;},null,{timeout:3000});
  await p.mouse.wheel(0,-Math.max(1000,state.overflow+20));
  await p.waitForFunction(()=>{const e=document.getElementById('dc-menu-drawer');return e&&e.scrollTop<=1;},null,{timeout:3000});
 }
 await last.scrollIntoViewIfNeeded();
 const a=await last.boundingBox(),m=await drawer.boundingBox();
 assert(a&&m&&a.y>=m.y-1&&a.y+a.height<=m.y+m.height+1,'last control not inside scrollable drawer');
 assert(await last.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(hit===e||e.contains(hit));}),'last drawer control obscured');
 if(await last.getAttribute('href'))await last.click({trial:true});
}
async function open(path,width,height=1000,colorScheme='light'){const c=await browser.newContext({viewport:{width,height},colorScheme,reducedMotion:'reduce',serviceWorkers:'block'});await c.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());const p=await c.newPage();await p.goto(origin+'/'+path,{waitUntil:'networkidle'});return{c,p};}
try{
 for(const spec of selection.recommendedAdditionalPages)for(const width of spec.boundaryWidths){let c,p;try{
  ({c,p}=await open(spec.path,width));await p.locator('.dc-toc-button').click();assert(await p.locator('.dc-toc-button').evaluate(e=>e.parentElement.tagName==='DIALOG')===(width<=spec.compactMaxWidth),'incorrect breakpoint');
  for(const key of ['Shift+Tab','Tab']){await p.keyboard.press(key);assert(await p.locator('#dc-toc-dialog').evaluate(e=>e.contains(document.activeElement)),'focus escaped dialog');}
  await p.keyboard.press('Escape');assert(await p.locator('.dc-toc-button').evaluate(e=>document.activeElement===e),'Escape focus return');checks.push({test:'additional-breakpoint',path:spec.path,width,status:'passed'});
 }catch(e){failures.push({test:'additional-breakpoint',path:spec.path,width,error:e.message});}finally{await c?.close();}}
 const risks=new Map();for(const key of ['longestToc','generatedAnchorCases','fixedBottomControls','fixedSearchPanels'])for(const p of selection[key])risks.set(p.path,p);
 for(const spec of risks.values()){let c,p;try{
  ({c,p}=await open(spec.path,320,568));await p.locator('#dc-search-toggle').click();await p.locator('#site-search-input').fill('PLC');await p.locator('#site-search-results li').first().waitFor();await p.waitForTimeout(80);assert(!overlap(await p.locator('.dc-toc-button').boundingBox(),await p.locator('#site-search-panel').boundingBox()),'small-screen search overlap');
  await p.locator('#dc-menu-toggle').click();assert(await p.locator('#dc-search-drawer').isHidden(),'search/menu both open');await p.waitForTimeout(50);assert(!overlap(await p.locator('.dc-toc-button').boundingBox(),await p.locator('#dc-menu-drawer').boundingBox()),'small-screen menu overlap');
  // The longer country menu still needs all of its real controls, not clipped content.
  const drawer=p.locator('#dc-menu-drawer'),country=p.locator('#dc-country-select'),language=p.locator('.dc-language .dc-alternative').or(p.locator('.dc-language .dc-current')).last();
  const withinMenu=async control=>{await control.scrollIntoViewIfNeeded();const item=await control.boundingBox(),menu=await drawer.boundingBox();assert(item&&menu&&item.y>=menu.y-1&&item.y+item.height<=menu.y+menu.height+1&&item.y>=-1&&item.y+item.height<=569,'menu control not reachable by scrolling');};
  assert(await country.locator('option:not([disabled])').count()===12,'country menu options lost');await withinMenu(country);assert((await country.boundingBox()).height>=44,'country menu touch target too small');
  const account=p.locator('#dc-country-account-disclosure summary');await withinMenu(account);await account.click();assert(await p.locator('#dc-country-account-disclosure').evaluate(e=>e.open),'account disclosure did not open');await withinMenu(p.locator('#dc-country-account-read'));
  await withinMenu(language);await verifyDrawerScroll(p,drawer,language);await withinMenu(language);
  assert(!overlap(await p.locator('.dc-toc-button').boundingBox(),await drawer.boundingBox()),'expanded menu overlaps fixed TOC');await p.keyboard.press('Escape');
  await p.locator('.dc-toc-button').click();const links=p.locator('.dc-toc-list a'),n=await links.count();assert(n===spec.tocCount,'TOC items lost');
  const unresolved=await links.evaluateAll(es=>es.filter(a=>!document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a=>a.hash));assert(!unresolved.length,'TOC target missing');
  for(let i=0;i<n+3;i++){await p.keyboard.press('Tab');assert(await p.locator('#dc-toc-dialog').evaluate(e=>e.contains(document.activeElement)),'long TOC Tab escaped');}
  await links.last().scrollIntoViewIfNeeded();const visible=await links.last().boundingBox();assert(visible.y>=0&&visible.y+visible.height<=568,'last TOC entry not reachable');
  const id=decodeURIComponent((await links.last().getAttribute('href')).slice(1));await links.last().click();assert(!await p.locator('#dc-toc-dialog').evaluate(e=>e.open),'jump failed to close');
  const target=await p.evaluate(id=>{const t=document.getElementById(id),h=t.matches('h2,h3')?t:t.querySelector('h2,h3')||t;return{focus:document.activeElement===h,clearance:h.getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom};},id);assert(target.focus&&target.clearance>=15,'jump focus/header occlusion');
  await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(150);
  const intersections=await p.evaluate(()=>{const b=document.querySelector('.dc-toc-button').getBoundingClientRect();return [...document.querySelectorAll('a,button')].filter(e=>!e.closest('.dc-shell,#dc-toc-dialog')&&!e.classList.contains('dc-toc-button')&&getComputedStyle(e).position==='fixed').filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&Number(getComputedStyle(e).opacity)>0&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top;}).map(e=>e.id||e.className);});assert(!intersections.length,'fixed controls overlap '+intersections.join(','));
  if(selection.recommendedAdditionalPages.some(x=>x.path===spec.path))await p.screenshot({path:resolve(out,'risk-evidence',spec.path.replaceAll('/','__')+'--320.png')});
  checks.push({test:'long-generated-fixed-small-screen',path:spec.path,width:320,tocItems:n,status:'passed'});
 }catch(e){failures.push({test:'risk-small-screen',path:spec.path,error:e.message});if(p)await p.screenshot({path:resolve(out,'risk-evidence',spec.path.replaceAll('/','__')+'--failure.png')});}finally{await c?.close();}}
 // Explicit responsive acceptance: real shared article shell, both locales and
 // themes, four width families plus the short-overflow boundary. Read button is reached but never invokes live API.
 for(const path of ['articles/plc-basic.html','en/articles/plc-basic.html'])
 for(const [width,height] of [[320,568],[390,844],[390,918],[768,1000],[1440,1000]])
 for(const colorScheme of ['light','dark']){let c,p;try{
  ({c,p}=await open(path,width,height,colorScheme));
  await p.evaluate(()=>localStorage.setItem('dc-country-language-v1','GB'));
  await p.reload({waitUntil:'networkidle'});assert(new URL(p.url()).pathname==='/'+path,'stored country overrode explicit locale');
  const menu=p.locator('#dc-menu-drawer'),toggle=p.locator('#dc-menu-toggle'),toc=p.locator('.dc-toc-button'),field=p.locator('#dc-country-select');
  await toggle.click();if(await p.locator('html').getAttribute('data-dc-theme')!==colorScheme)await p.locator('#dc-theme-toggle').click();
  assert(await p.locator('html').getAttribute('data-dc-theme')===colorScheme,'theme did not match responsive case');
  const within=async control=>{await control.scrollIntoViewIfNeeded();const a=await control.boundingBox(),m=await menu.boundingBox();assert(a&&m&&a.x>=m.x-1&&a.x+a.width<=m.x+m.width+1&&a.y>=m.y-1&&a.y+a.height<=m.y+m.height+1&&a.y>=-1&&a.y+a.height<=height+1,'responsive menu control inaccessible');};
  const clear=async()=>{await p.waitForTimeout(80);assert(!overlap(await toc.boundingBox(),await menu.boundingBox()),'responsive menu overlaps fixed TOC');};
  await clear();await within(field);
  const selected=await field.evaluate(e=>({value:e.value,text:e.selectedOptions[0]?.textContent?.trim(),options:e.options.length,width:e.getBoundingClientRect().width,parent:e.parentElement.clientWidth}));
  assert(selected.value==='GB'&&selected.options===13&&selected.text===(path.startsWith('en/')?'United Kingdom':'イギリス')&&selected.width<=selected.parent+1,'long selected country or layout changed');
  assert((await field.boundingBox()).height>=44,'responsive country target too small');
  const account=p.locator('#dc-country-account-disclosure summary');await within(account);await account.click();await within(p.locator('#dc-country-account-read'));
  const language=p.locator('.dc-language .dc-alternative').or(p.locator('.dc-language .dc-current')).last();await within(language);await clear();
  await verifyDrawerScroll(p,menu,language);await within(language);await clear();
  await p.keyboard.press('Escape');assert(await menu.isHidden()&&await toggle.getAttribute('aria-expanded')==='false','responsive Escape did not close menu');assert(await toggle.evaluate(e=>e===document.activeElement),'responsive close lost focus');
  await toggle.click();assert(await menu.isVisible()&&await field.inputValue()==='GB','responsive reopen lost country');await within(language);await clear();
  await toggle.click();assert(await menu.isHidden(),'responsive toggle did not close menu');
  checks.push({test:'country-menu-responsive',path,width,height,colorScheme,status:'passed'});
 }catch(e){failures.push({test:'country-menu-responsive',path,width,height,colorScheme,error:e.message});if(p)await p.screenshot({path:resolve(out,'risk-evidence',path.replaceAll('/','__')+'--'+width+'--'+colorScheme+'--menu-failure.png')});}finally{await c?.close();}}
}finally{await browser.close();}
await writeFile(resolve(out,'risk-checks.json'),JSON.stringify({checks,failures,productionRequestsSent:0},null,2));console.log(JSON.stringify({riskCases:checks.length,failures}));if(failures.length)process.exitCode=1;
