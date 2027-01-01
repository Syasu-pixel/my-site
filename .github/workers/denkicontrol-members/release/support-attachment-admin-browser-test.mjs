// Real dedicated admin page against exact isolated Worker/D1. No real credentials/transport.
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {chromium} from 'playwright';
import {database,fixture} from '../sqlite-test.mjs';import {ownerStoreSchema} from './owner-store-schema.mjs';import worker from './owner-worker.generated.mjs';import {attachmentCleanupCron} from './service.mjs';
const pub='https://denkicontrol.com',origin='https://members.denkicontrol.com',operator='12345678-1234-4000-a000-123456789abc',token='synthetic-admin-token-for-isolated-test';
const file=p=>readFileSync(new URL(p,import.meta.url));
test('dedicated questions real operator attachment reply, retry, file expiry, scope and responsive controls',async t=>{
 const db=database(':memory:',false),owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());
 for(const p of ['../pilot/schema.sql','notifications.sql','../pilot/leaderboard.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(file(p).toString());
 for(const store of [db,owner])store.db.exec(file('../support/attachment-schema.sql').toString());
 const objects=new Map(),bucket={async put(k,b,opts){const bytes=new Uint8Array(b),result={key:k,size:bytes.length,httpMetadata:opts?.httpMetadata,customMetadata:opts?.customMetadata,checksums:{sha256:Uint8Array.from(Buffer.from(opts?.sha256||'','hex')).buffer}};objects.set(k,{...result,bytes});return result},async get(k){const o=objects.get(k);return o?{...o,arrayBuffer:async()=>o.bytes.buffer}:null},async head(k){return objects.get(k)||null},async delete(k){objects.delete(k)},async list(){return {objects:[],truncated:false}}};
 const now=Math.floor(Date.now()/1000),env={MEMBER_SUPPORT_ATTACHMENTS_ENABLED:'1',MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'1',MEMBER_SUPPORT_TEMP_BUCKET:bucket,...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake',MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1'};
 function add(store,n,kind,label,changed){const code=n.toString(16).toUpperCase().padStart(10,'0');store.db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').run(n,code,kind,label,'mail-'+label,'test');store.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(label,'mail-'+label,now);store.db.prepare('INSERT INTO dc_support_thread(subject,changed) VALUES(?,?)').run(label,changed);store.db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member',?,?)").run(label,'Private synthetic '+label,changed)}
 for(let i=1;i<=2;i++)add(db,i,'regular','regular-'+i,now+Math.floor(i/3));
 add(owner,0,'personal','owner0',now+2);add(owner,1099511627775,'official','ownerF',now+2);
 let authorized=true;const old=globalThis.fetch;globalThis.fetch=async(url,init)=>{assert.equal(init.headers.Authorization,'Bearer '+token);if(url.endsWith('/auth/v1/user'))return Response.json({id:operator,role:'authenticated',is_anonymous:false});assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(authorized)};
 t.after(()=>{globalThis.fetch=old;db.db.close();owner.db.close()});
 await worker.scheduled({cron:attachmentCleanupCron,scheduledTime:Date.now()},env);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});t.after(()=>browser.close());
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',acceptDownloads:true});
 await ctx.addInitScript(({operator,token})=>{
  let current={user:{id:operator},access_token:token,expires_at:Math.floor(Date.now()/1000)+600};const watchers=[];
  window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:current}}),onAuthStateChange:fn=>{watchers.push(fn)},signOut:async()=>{current=null;for(const fn of watchers)fn('SIGNED_OUT',null)}}})};
  // Synthetic fixture event, never in production source.
  window.syntheticSignOut=()=>{current=null;for(const fn of watchers)fn('SIGNED_OUT',null)};
 },{operator,token});
 const routes={'/admin/member-questions.html':['member-questions.html','text/html'],'/admin/member-questions.mjs':['member-questions.mjs','text/javascript'],'/admin/member-questions-nav.mjs':['member-questions-nav.mjs','text/javascript'],'/admin/member-support.mjs':['member-support.mjs','text/javascript'],'/admin/support-files.mjs':['support-files.mjs','text/javascript'],'/admin/admin-shell.css':['admin-shell.css','text/css'],'/admin/members.css':['members.css','text/css']};
 const requests=[],operations=[];let lose=true,releaseGc=null;await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===pub&&routes[u.pathname]){const [name,type]=routes[u.pathname];let body=file('../../../../admin/'+name);if(name==='member-questions.html')body=body.toString().replace(/<script defer src="https:\/\/cdn\.jsdelivr\.net[^>]+><\/script>/,'');return route.fulfill({status:200,contentType:type,body})}
  if(u.origin===pub&&u.pathname==='/assets/images/common/site-logo-dcl.png')return route.fulfill({status:200,contentType:'image/png',body:file('../../../../assets/images/common/site-logo-dcl.png')});
  if(u.origin===origin){requests.push([req.method(),u.pathname,u.search]);const r=await worker.fetch(new Request(req.url(),{method:req.method(),headers:await req.allHeaders(),...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}),env,{});if(u.pathname.endsWith('/support-attachment')&&req.method()==='POST'&&JSON.parse(req.postData()).action==='status'&&releaseGc===null)await new Promise(resolve=>{releaseGc=resolve});if(u.pathname.endsWith('/support-attachment')&&req.method()==='POST'&&JSON.parse(req.postData()).action==='send'){operations.push(JSON.parse(req.postData()));if(lose){lose=false;assert.equal(r.status,200);return route.fulfill({status:503,headers:{...Object.fromEntries(r.headers),'content-type':'application/json'},body:'{"error":"unavailable"}'})}}return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())})}
  return route.fulfill({status:404,body:''});
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pub+'/admin/member-questions.html?lang=en');
 const list=page.locator('.member-support-list');await list.getByRole('button',{name:/0000000001/}).waitFor();await list.getByRole('button',{name:/0000000001/}).click();await page.locator('#admin-support-files:enabled').waitFor({state:'attached'});assert.ok(releaseGc);releaseGc();await page.getByText('Attachment storage and cleanup: Expired or awaiting cleanup 0',{exact:true}).waitFor();await page.locator('.member-support-cleanup summary').click();await page.getByText('Automatic cleanup setting: enabled (last results below)',{exact:true}).waitFor();assert.equal(await page.getByText('Last cleanup check: Unknown',{exact:true}).count(),0);
 await page.locator('#admin-support-files:enabled').waitFor({state:'attached'});const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Choose files',exact:true}).click();await (await chooser).setFiles({name:'operator.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic operator attachment')});
 await page.getByLabel('Reply to member').fill('Private reply fixture');await page.getByRole('button',{name:'Send reply',exact:true}).click();await page.getByRole('button',{name:'Retry identical submission'}).waitFor();
 await page.getByRole('button',{name:'Retry identical submission'}).click();
 await page.locator('.member-support-messages').getByText('Private reply fixture',{exact:true}).waitFor();assert.deepEqual(operations[0],operations[1]);assert.equal(await page.locator('.member-support-messages').getByText('Private reply fixture',{exact:true}).count(),1);
 const link=page.getByRole('button',{name:/operator.txt.*Download/});const dl=page.waitForEvent('download');await link.click();assert.equal((await dl).suggestedFilename(),'operator.txt');
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='0';await list.getByRole('button',{name:/0000000001/}).click();
 await page.getByText(/New attachments are paused pending cleanup verification/).waitFor();assert.equal(await page.locator('#admin-support-files').isDisabled(),true);
 assert.equal(await link.isVisible(),true);const pausedDownload=page.waitForEvent('download');await link.click();assert.equal((await pausedDownload).suggestedFilename(),'operator.txt');
 await page.getByLabel('Reply to member').fill('Text only while cleanup paused');await page.getByRole('button',{name:'Send reply',exact:true}).click();await page.getByText('Text only while cleanup paused',{exact:true}).waitFor();
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='1';await worker.scheduled({cron:attachmentCleanupCron,scheduledTime:Date.now()},env);await list.getByRole('button',{name:/0000000001/}).click();await page.locator('#admin-support-files:enabled').waitFor({state:'attached'});
 const row=db.db.prepare("SELECT id FROM dc_support_attachment WHERE filename='operator.txt'").get();db.db.prepare('UPDATE dc_support_attachment SET expires=? WHERE id=?').run(now-1,row.id);await list.getByRole('button',{name:/0000000001/}).click();await page.getByText('Attachment expired',{exact:true}).waitFor();assert.equal(await link.count(),0);
 for(const width of [320,390,768,1363]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)}
 await page.locator('#admin-support-files').setInputFiles({name:'private-pending.txt',mimeType:'text/plain',buffer:Buffer.from('Not sent')});
 await page.evaluate(()=>window.syntheticSignOut());await page.waitForFunction(()=>!document.querySelector('#operatorBox').textContent.includes('Private synthetic'));assert.equal(await page.locator('.member-support-list').count(),0);assert.equal(await page.getByText(/private-pending.txt/).count(),0);
 assert.deepEqual(errors,[]);
});
