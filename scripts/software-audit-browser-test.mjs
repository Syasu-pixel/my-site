import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {chromium} from 'playwright';
const now=Date.parse('2027-01-02T08:00:00Z'),old=new Date(now-72*3600000).toISOString(),recent=new Date(now-1000).toISOString();
const source='https://example.invalid/official',root='https://denkicontrol.com',member='https://members.denkicontrol.com';
const row=(id,status,extra={})=>({id,name:id,maker:'Synthetic',status,source,version:'1.0.0',last_success:old,last_checked:old,...extra});
const saved={captured_at:old,records:[row('normal','ok'),row('changed','ok'),row('failed','ok'),row('gx3','blocked'),row('legacy-failure','exception',{reason:'HTTP 403'}),...Array.from({length:208},(_,i)=>row('unsupported'+i,'unqualified',{version:null,last_success:null,last_checked:null,source:null}))]};
const ev=(id,observation,extra={})=>({id,source,version:'1.0.0',last_success:recent,last_attempt:recent,observation,observedAt:recent,ruleSupported:true,baselineVersion:'1.0.0',versionChangedFromBaseline:false,...extra});
const actual={mode:'native',nativeRules:37,activeFresh:2,observationSchema:1,daily:{rules:37,completedRules:3,interruptedRules:1,lastCompletedAt:recent},records:[ev('normal','success'),ev('changed','success',{version:'2.0.0',versionChangedFromBaseline:true}),ev('failed','failure',{last_success:old}),...Array.from({length:34},(_,i)=>ev('fixture'+i,'not_attempted',{observedAt:null}))]};
const staticHealth={status:'ok',generatedAt:recent,summary:{browserCases:1,browserPassed:1},issues:[]};
function file(path){return readFileSync(new URL('..'+path,import.meta.url));}
const approvedPaths=new Set(['/admin/software-audit.html','/admin/software-audit.mjs','/admin/software-audit-state.mjs','/admin/software-audit.css','/admin/health.html','/admin/software-audit-health.mjs','/admin/health-unread.js','/admin/admin-shell.css','/admin/members.css','/admin/member-questions-nav.mjs','/admin/support-files.mjs','/assets/images/common/site-logo-dcl.png']);
async function setup(t,role=true,mode='native'){
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>b.close());
 const ctx=await b.newContext({viewport:{width:1280,height:850},serviceWorkers:'block'}),requests=[];
 await ctx.addInitScript(({saved,role,now})=>{
  const RealDate=Date;class MockDate extends RealDate{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}};window.Date=MockDate;
  const session={user:{id:'synthetic-operator',email:'qa@example.invalid'},access_token:'synthetic-not-real'};
  const listeners=[];let roleChecks=0;
  const sb={auth:{getSession:async()=>({data:{session},error:null}),onAuthStateChange(fn){listeners.push(fn);return {data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({})},rpc:async n=>({data:n==='dc_comment_d1_operator_self'?(role==='revoked'?++roleChecks===1:role):0,error:null}),from:n=>({select(){return this},eq(){return this},maybeSingle:async()=>{if(n!=='dc_software_audit_snapshot')throw Error('unexpected synthetic table');return {data:saved,error:null}}})};
  window.supabase={createClient:()=>sb};window.__switchSynthetic=()=>listeners.forEach(fn=>fn('SIGNED_OUT',null));
 },{saved,role,now});
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url());requests.push([route.request().method(),u.origin,u.pathname]);
  if(u.origin===member&&u.pathname==='/admin/members/software-audit'){
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':root,'Access-Control-Allow-Headers':'authorization','Access-Control-Allow-Methods':'GET'}});
   assert.equal(route.request().method(),'GET');assert.equal((await route.request().allHeaders()).authorization,'Bearer synthetic-not-real');
   return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':root,'Access-Control-Allow-Headers':'authorization'},body:JSON.stringify({...actual,mode})});
  }
  if(u.origin===root&&u.pathname==='/assets/data/site-health.json')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(staticHealth)});
  if(u.origin===root&&approvedPaths.has(u.pathname)){
   const ext=u.pathname.split('.').at(-1),type={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',js:'text/javascript',png:'image/png'}[ext];
   return route.fulfill({status:200,contentType:type,body:file(u.pathname)});
  }
  // Unrelated admin modules and external CDN are intentionally not called.
  return route.fulfill({status:404,body:''});
 });
 return {ctx,requests};
}
test('actual software audit admin entry: counts, last known states, warning, filters, responsive widths and session clear',async t=>{
 const {ctx,requests}=await setup(t);const page=await ctx.newPage();await page.goto(root+'/admin/software-audit.html');
 await page.locator('#board').waitFor({state:'visible'});let stats=await page.locator('#stats>div').allTextContents();
 assert.deepEqual(stats,['全製品213','正常1','更新あり1','取得異常2','休止1','初回未実施0','未対応208']);
 assert.match(await page.locator('#notice').textContent(),/日次監査が未完了/);assert.match(await page.locator('#notice').textContent(),/保存済み全体監査記録/);
 assert.equal(await page.locator('#audit-state option').allTextContents().then(x=>x.some(v=>v.includes('再確認待ち'))),false);
 await page.locator('#audit-state').selectOption('exception');assert.equal(await page.locator('#audit-rows tr').count(),2);
 assert.match(await page.locator('#audit-rows').textContent(),/最終正常取得/);assert.match(await page.locator('#audit-rows').textContent(),/失敗/);
 await page.locator('#audit-state').selectOption('updated');assert.match(await page.locator('#audit-rows').textContent(),/2\.0\.0/);
 for(const w of [320,390,768,1280]){await page.setViewportSize({width:w,height:850});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'page width '+w)}
 assert.ok(requests.some(x=>x[1]===member&&x[2]==='/admin/members/software-audit'));assert.ok(requests.every(x=>['GET','OPTIONS'].includes(x[0])));
 await page.evaluate(()=>window.__switchSynthetic());await page.locator('#board').waitFor({state:'hidden'});
});
test('actual site-health entry aggregates only authorized confirmed failures, not paused, unknown or delay',async t=>{
 const {ctx}=await setup(t);const page=await ctx.newPage();await page.goto(root+'/admin/health.html');
 await page.locator('#software-health-panel').waitFor({state:'visible'});assert.equal(await page.locator('#software-health-count').textContent(),'2件');
 const box=page.locator('#software-health-issues');assert.equal(await box.locator('.issue').count(),2);
 assert.match(await box.textContent(),/failed/);assert.match(await box.textContent(),/legacy-failure/);assert.doesNotMatch(await box.textContent(),/gx3|unsupported/);
 assert.equal(await page.locator('#overall').textContent(),'要確認');
 assert.equal(await box.getByRole('link',{name:'ソフト監査を確認'}).first().getAttribute('href'),'./software-audit.html?state=exception');
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
});
test('nonoperator site-health cannot query or show software records',async t=>{
 const {ctx,requests}=await setup(t,false);const page=await ctx.newPage();await page.goto(root+'/admin/health.html');await page.waitForTimeout(800);
 assert.equal(await page.locator('#software-health-panel').isVisible(),false);assert.equal(await page.locator('#software-health-count').textContent(),'—');assert.equal(requests.some(x=>x[1]===member),false);
});

test('operator revocation after software read clears both dashboard and health result before display',async t=>{
 const {ctx,requests}=await setup(t,'revoked');const page=await ctx.newPage();await page.goto(root+'/admin/software-audit.html');await page.getByText('管理者権限または監査記録の取得を確認できませんでした。',{exact:true}).waitFor();
 assert.equal(await page.locator('#board').isVisible(),false);assert.equal(await page.locator('#audit-rows tr').count(),0);
 const h=await ctx.newPage();await h.goto(root+'/admin/health.html');await h.waitForTimeout(1000);assert.equal(await h.locator('#software-health-panel').isVisible(),false);assert.equal(await h.locator('#software-health-count').textContent(),'—');
 assert.ok(requests.some(x=>x[1]===member&&x[2]==='/admin/members/software-audit'));
});
