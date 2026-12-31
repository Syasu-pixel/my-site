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
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_SUPPORT_ENABLED:'1'};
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
 const a=await newPage(1365);
 await login(a,'ja',env.OWNER_EMAIL);
 assert.equal(await a.locator('.member-number-text').textContent(),'0000000000');
 assert.match(await a.locator('.review-name').textContent(),/PersonalQA/);
 await a.getByRole('button',{name:'公式アカウントに切替'}).click();
 await a.getByRole('button',{name:'個人アカウントに切替'}).waitFor();
 assert.equal(await a.locator('.member-number-text').textContent(),'FFFFFFFFFF');
 assert.match(await a.locator('.review-name').textContent(),/OfficialQA/);
 await a.goto(base+'/en/mypage/#home');await a.getByRole('button',{name:'Switch to personal account'}).waitFor();
 assert.equal(await a.locator('.member-number-text').textContent(),'FFFFFFFFFF');
 await a.getByRole('button',{name:'Switch to personal account'}).click();await a.getByRole('button',{name:'Switch to official account'}).waitFor();
 assert.equal(await a.locator('.member-number-text').textContent(),'0000000000');
 assert.match(await a.locator('.review-name').textContent(),/PersonalQA/);
 const b=await newPage(390);await login(b,'en',mail);
 assert.equal(await b.locator('.member-number-text').textContent(),'0000000001');
 assert.equal(await b.locator('[data-act="switchOwner"]').count(),0);
 assert.match(await b.locator('.review-name').textContent(),/RegularQA/);
});
