// Canonical HTTPS origins intercepted in isolated Chromium. No real account, network, service or mail.
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';import {database,fixture} from '../sqlite-test.mjs';import {fixtureImage} from '../appearance-test-fixture.mjs';
import worker from './owner-worker.generated.mjs';import {ownerStoreSchema} from './owner-store-schema.mjs';
const pub='https://denkicontrol.com',member='https://members.denkicontrol.com',operator='00000000-1111-2222-3333-444444444444',token='isolated-admin-token-fake-long';
const file=p=>readFileSync(new URL(p,import.meta.url));
test('isolated real admin members page: operator name click, current images, no controls, four widths and revocation',async t=>{
 const db=database(':memory:',false),owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());for(const p of ['../pilot/schema.sql','notifications.sql','../pilot/leaderboard.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql','../support/attachment-schema.sql'])db.db.exec(file(p).toString('utf8'));
 const now=Math.floor(Date.now()/1000),photo=Buffer.alloc(65536,120).toString('base64'),img=Buffer.from(fixtureImage.split(',')[1],'base64'),object='member-appearance/'+'a'.repeat(32)+'.jpg',secondBackground='member-appearance/'+'b'.repeat(32)+'.jpg';
 for(const [n,subject] of [[1,'first'],[2,'second']]){
  db.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'test')").run(n,n,subject,'mail-'+subject);
  db.db.prepare("INSERT INTO dc_identity VALUES(?,?,?)").run(subject,'mail-'+subject,now);
  db.db.prepare("INSERT INTO dc_profile(subject,revision,details) VALUES(?,1,?)").run(subject,JSON.stringify({name:'QA-'+subject,normalized:'qa-'+subject,icon:'helmet',photo:n===1?photo:'',country:n===1?'JP':'GLOBAL',software:{private:true},stars:['private'],favorites:['private'],display:['private']}));
 }
 db.db.prepare("INSERT INTO dc_appearance VALUES('first',1,?,?,?)").run(JSON.stringify({key:object}),JSON.stringify({preset:'teal'}),now);
 db.db.prepare("INSERT INTO dc_appearance VALUES('second',1,?,?,?)").run(JSON.stringify({preset:'panel'}),JSON.stringify({key:secondBackground}),now);
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake',ADMIN_APPEARANCE_READ_ENABLED:'1',MEMBER_APPEARANCE_ENABLED:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,MEMBER_APPEARANCE_BUCKET:{async get(key){assert.ok([object,secondBackground].includes(key));return {size:img.length,httpMetadata:{contentType:'image/jpeg'},arrayBuffer:async()=>img.buffer.slice(img.byteOffset,img.byteOffset+img.byteLength)}}}};
 let allowed=true;const oldFetch=globalThis.fetch;globalThis.fetch=async(url,init)=>{assert.equal(init.headers.Authorization,'Bearer '+token);if(url.endsWith('/auth/v1/user'))return Response.json({id:operator,role:'authenticated',is_anonymous:false});assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(allowed)};
 t.after(()=>{globalThis.fetch=oldFetch;db.db.close();owner.db.close()});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 const paths={'/admin/members.html':['members.html','text/html'],'/admin/members.mjs':['members.mjs','text/javascript'],'/admin/member-appearance.mjs':['member-appearance.mjs','text/javascript'],'/admin/member-support.mjs':['member-support.mjs','text/javascript'],'/admin/member-questions-nav.mjs':['member-questions-nav.mjs','text/javascript'],'/admin/support-files.mjs':['support-files.mjs','text/javascript'],'/admin/members.css':['members.css','text/css'],'/admin/admin-shell.css':['admin-shell.css','text/css']};
 let media=0;const requests=[],errors=[];
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());requests.push([req.method(),u.origin,u.pathname]);
  if(u.origin==='https://cdn.jsdelivr.net')return route.fulfill({status:200,contentType:'text/javascript',body:'window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'+JSON.stringify(operator)+'},access_token:'+JSON.stringify(token)+',expires_at:9999999999}}}),onAuthStateChange(){},signOut:async()=>{}}})};'});
  if(u.origin===pub&&paths[u.pathname]){const [name,type]=paths[u.pathname];return route.fulfill({status:200,contentType:type,body:file('../../../../admin/'+name)})}
  if(u.origin===pub&&u.pathname==='/assets/images/common/site-logo-dcl.png')return route.fulfill({status:200,contentType:'image/png',body:file('../../../../assets/images/common/site-logo-dcl.png')});
  if(u.origin===member){
   if(req.method()==='GET'&&u.pathname.endsWith('/appearance-image'))media++;
   const response=await worker.fetch(new Request(req.url(),{method:req.method(),headers:await req.allHeaders()}),env,{});
   return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  }
  return route.fulfill({status:404,body:''});
 });
 const p=await ctx.newPage();p.on('pageerror',error=>errors.push(error.message));
 await p.goto(pub+'/admin/members.html');await p.getByRole('button',{name:'会員一覧',exact:true}).click();
 await p.getByRole('button',{name:'QA-first の会員情報を確認'}).click();
 const dlg=p.locator('#appearance-review');await dlg.locator('canvas').waitFor();await dlg.locator('img').first().waitFor();await dlg.getByText('標準背景：ティール',{exact:true}).waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('#appearance-review img')].every(im=>im.complete&&im.naturalWidth>0));
 assert.equal(await dlg.locator('canvas').count(),1);assert.equal(await dlg.locator('img').count(),1);assert.match(await dlg.textContent(),/0000000001/);assert.match(await dlg.textContent(),/利用中/);assert.match(await dlg.textContent(),/国・地域（本人設定）：日本/);assert.match(await dlg.textContent(),/登録日（日本時間）：\d{4}-\d{2}-\d{2}/);
 assert.equal(await dlg.getByRole('button').count(),1);assert.doesNotMatch(await dlg.textContent(),/メール|country|private|承認する|削除する/);
 assert.equal(media,2);
 for(const width of [320,390,768,1363]){await p.setViewportSize({width,height:850});assert.equal(await dlg.evaluate(e=>e.getBoundingClientRect().width<=innerWidth&&e.scrollWidth<=e.clientWidth+1),true,'dialog width '+width)}
 await dlg.getByRole('button',{name:'閉じる'}).click();assert.equal(await dlg.locator('img,canvas').count(),0);
 await p.getByRole('button',{name:'QA-second の会員情報を確認'}).click();await dlg.locator('img').nth(1).waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('#appearance-review img')].every(im=>im.complete&&im.naturalWidth>0));assert.match(await dlg.textContent(),/0000000002/);assert.equal(await dlg.locator('canvas').count(),0);assert.match(await dlg.textContent(),/国・地域（本人設定）：未設定/);
 await dlg.getByRole('button',{name:'閉じる'}).click();allowed=false;
 await p.getByRole('button',{name:'QA-first の会員情報を確認'}).click();await dlg.getByText(/会員情報を確認できませんでした/).waitFor();assert.equal(await dlg.locator('img,canvas').count(),0);
 assert.ok(requests.every(([method])=>['GET','OPTIONS'].includes(method)));assert.deepEqual(errors,[]);
});
