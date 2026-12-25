const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const {database,fixture}=await import('./sqlite-test.mjs');
 const {default:worker}=await import('./worker.mjs');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const [language,width,theme] of [['ja',390,'light'],['en',1280,'dark'],['ja',1024,'dark'],['en',360,'light']]){
  const env=fixture(database());
  const origin=env.MEMBER_ORIGIN;
  const page=await browser.newPage({viewport:{width,height:840},colorScheme:theme});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error' && !m.text().includes('401'))errors.push(m.text());});
  let code;
  globalThis.fetch=async(url,init)=>{
    assert.equal(url,'https://api.resend.com/emails');
    code=JSON.parse(init.body).text.match(/[0-9]{8}/)[0];return new Response('{}');
  };
  await page.route('**/*',async route=>{
    const req=route.request();
    if(new URL(req.url()).origin!==origin){errors.push('unexpected origin');return route.abort();}
    const pending=[];
    const res=await worker.fetch(new Request(req.url(),{method:req.method(),headers:await req.allHeaders(),body:req.postData()}),env,{waitUntil(p){pending.push(p);}});
    await Promise.all(pending);
    const headers=Object.fromEntries(res.headers);
    const cookies=res.headers.getSetCookie().filter(k=>!k.includes('Max-Age=0'));
    delete headers['set-cookie'];
    if(cookies.length)headers['set-cookie']=cookies[0];
    await route.fulfill({status:res.status,headers,body:await res.text()});
  });
  page.setDefaultTimeout(3500);
  await page.goto(origin+(language==='en'?'/en':'')+'/account-check/');
  const node=s=>page.locator(s);
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const waitCode=async id=>node('.hero code').filter({hasText:id}).waitFor();
  await fits();await node('input[type=email]').fill(env.OWNER_EMAIL);
  await node('form button').click();
  await node('[autocomplete=one-time-code]').waitFor();
  await node('[autocomplete=one-time-code]').fill(code);
  await node('form button').click();
  await waitCode('0000000000');
  await node('section:nth-of-type(2) input').first().fill('Test');
  await node('select').first().selectOption({index:2});
  await node('select').last().selectOption('factory-tycoon');
  await node('nav button').nth(1).click();await fits();
  await node('[placeholder="1.000A"]').first().fill('1.100A');
  await node('button.primary').click();
  await node('#status').filter({hasText:'0000000000'}).waitFor();
  await page.reload();
  await waitCode('0000000000');
  assert.equal(await node('section:nth-of-type(2) input').first().inputValue(),'Test');
  assert.equal(await node('section:nth-of-type(2) input:checked').count(),2);
  await fits();
  await node('section:first-child button').first().click();
  await waitCode('FFFFFFFFFF');
  assert.equal(await node('section:nth-of-type(2) input').first().inputValue(),'');
  await fits();
  const download=page.waitForEvent('download');
  await node('nav button').last().click();await fits();
  await node('.games button').click();
  const downloaded=JSON.parse(require('fs').readFileSync(await (await download).path(),'utf8'));
  assert.equal(downloaded.number,'FFFFFFFFFF');
  assert.ok(!('scope' in downloaded));
  await node('.meta button').last().click();
  await node('input[type=email]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('passed:',language,width,theme);
  await page.close();env.MEMBERS.db.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
