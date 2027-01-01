import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {database,fixture} from '../sqlite-test.mjs';
import {v39Assets} from './v39-build.mjs';
import {origin,service,attachmentCleanupCron} from './service.mjs';
import {memberDesk} from '../member-desk.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';
import {fixtureImage} from '../appearance-test-fixture.mjs';

// Real Worker, real isolated auth, synthetic D1/mails only. No network access.
test('real member attachments share Home and Support: private download, same-ID retry, expiry and scope',async t=>{
 const owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());owner.db.exec(readFileSync(new URL('../support/attachment-schema.sql',import.meta.url),'utf8'));
 const db=database(':memory:',false),now=Math.floor(Date.now()/1000);
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql','../support/attachment-schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 db.db.exec("UPDATE dc_gate SET opened=1; CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT");
 const target=['sidebar-browser-a@example.invalid','sidebar-browser-b@example.invalid'],mails=[],operator='12345678-1234-4000-a000-123456789abc',auth='Bearer isolated-sidebar-browser-operator';
 const objects=new Map(),bucket={async put(k,b,opts){const bytes=new Uint8Array(b);const result={key:k,size:bytes.length,httpMetadata:opts?.httpMetadata,customMetadata:opts?.customMetadata,checksums:{sha256:Uint8Array.from(Buffer.from(opts?.sha256||'','hex')).buffer}};objects.set(k,{...result,bytes});return result;},async get(k){const o=objects.get(k);return o?{...o,arrayBuffer:async()=>o.bytes.buffer}:null},async head(k){return objects.get(k)||null},async delete(k){objects.delete(k)},async list(){return {objects:[],truncated:false}}};
 const env={...fixture(db),MEMBER_SUPPORT_ATTACHMENTS_ENABLED:'1',MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'1',MEMBER_SUPPORT_TEMP_BUCKET:bucket,OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1',ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fixture_only'};
 const old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  if(url==='https://api.resend.com/emails'){const m=JSON.parse(init.body);assert.ok(m.to.every(x=>target.includes(x)));mails.push(m);return Response.json({id:'fixture-only'})}
  assert.equal(init.headers.Authorization,auth);
  if(url.endsWith('/auth/v1/user'))return Response.json({id:operator,role:'authenticated',is_anonymous:false});
  assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(true);
 };
 t.after(()=>{globalThis.fetch=old;db.db.close();owner.db.close()});
 const worker=service(v39Assets());
 await worker.scheduled({cron:attachmentCleanupCron,scheduledTime:Date.now()},env);
 const run=async(req)=>{const pending=[],res=await worker.fetch(req,env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);return res};
 async function seed(i){
  const jar={};
  async function call(route,data){
   const res=await run(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.31',Cookie:Object.entries(jar).map(x=>x.join('=')).join('; ')},body:JSON.stringify(data||{})}));
   for(const c of res.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}
   const result=await res.json();assert.equal(res.status,200,route);return result;
  }
  db.db.exec('DELETE FROM dc_limit');await call('request',{email:target[i],lang:'ja',consent:true});await call('verify',{code:mails.at(-1).text.match(/\b\d{8}\b/)[0],device:'shared'});
  const me=await call('me');await call('profile',{scope:me.scope,revision:me.revision,profile:{name:'SidebarQA'+i,icon:'bolt',photo:'',stars:[],favorites:[],software:{},display:[]}});
  const current=await call('me'),subject=db.db.prepare('SELECT subject FROM dc_number WHERE code=?').get(current.number).subject;
  const desk=memberDesk(call),view=await desk.refresh();assert.equal(view.screen,'home');assert.equal(view.name,'SidebarQA'+i);assert.ok(Array.isArray(view.stars)&&Array.isArray(view.earned));
  return {number:current.number,subject};
 }
 const a=await seed(0),b=await seed(1);db.db.exec('DELETE FROM dc_limit');
 for(const acc of [a,b])db.db.prepare('INSERT INTO dc_support_thread(subject,changed,revision) VALUES(?,?,1)').run(acc.subject,now);
 for(let i=0;i<52;i++)db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(a.subject,'member','History fixture '+i,now-90000+i);
 db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(a.subject,'member','更新通知はどこで確認できますか？',now);
 db.db.prepare('INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,?,?,?)').run(b.subject,'member','Only second account',now);
 const reply=async body=>{
  const revision=db.db.prepare('SELECT revision FROM dc_support_thread WHERE subject=?').get(a.subject).revision;
  const r=await run(new Request(origin+'/admin/members/support',{method:'POST',headers:{Origin:'https://denkicontrol.com',Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({number:a.number,revision,action:'reply',body})}));
  assert.equal(r.status,200);
 };
 await reply('「ソフト管理」で確認できます。');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox']});
 t.after(()=>browser.close());
 // Independent browser control: same HTTPS origin and exact Worker CSP, but
 // no member application or private state. Demonstrates disk-download support
 // without replacing the mandatory real member save below.
 const control=await browser.newContext({acceptDownloads:true,serviceWorkers:'block'});
 try{
  const security=await run(new Request(origin+'/mypage/'));const csp=security.headers.get('content-security-policy');assert.ok(csp?.includes("default-src 'none'"));
  await control.route(/^https?:\/\//,async route=>{
   const url=new URL(route.request().url());if(url.origin!==origin)return route.fulfill({status:404,body:''});
   if(url.pathname==='/synthetic-blob-control')return route.fulfill({contentType:'text/html',headers:{'content-security-policy':csp},body:'<!doctype html><meta charset="utf-8"><title>Isolated save control</title><a id="control-save">Save synthetic control</a><script src="/synthetic-blob-control.mjs"></script>'});
   if(url.pathname==='/synthetic-blob-control.mjs')return route.fulfill({contentType:'text/javascript',body:"const a=document.getElementById('control-save');a.href=URL.createObjectURL(new Blob(['Synthetic control'],{type:'application/octet-stream'}));a.download='control.txt';"});
   return route.fulfill({status:404,body:''});
  });
  const cp=await control.newPage();await cp.bringToFront();await cp.goto(origin+'/synthetic-blob-control');
  await cp.locator('#control-save[download="control.txt"]').waitFor();const event=cp.waitForEvent('download',{timeout:10000});await cp.locator('#control-save').click();const file=await event;assert.equal(file.suggestedFilename(),'control.txt');assert.equal(readFileSync(await file.path(),'utf8'),'Synthetic control');
 }finally{await control.close();}
 let dropNextSend=false,failRoute='',failError='',failStatus=409,scopeAfter=false;const operations=[],downloadResponses=[],uploads=[];
 async function context(){
  const c=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',acceptDownloads:true});t.after(()=>c.close().catch(()=>{}));
  await c.addInitScript(()=>{
   const real=URL.revokeObjectURL.bind(URL),create=URL.createObjectURL.bind(URL);window.syntheticRevokedUrls=[];window.syntheticCreatedUrls=[];window.syntheticSaveEvents=[];window.syntheticSecurityViolations=[];window.syntheticRevokeTrace=[];
   URL.revokeObjectURL=url=>{window.syntheticRevokedUrls.push(url);window.syntheticRevokeTrace.push({url,at:performance.now(),stack:String(new Error().stack).split('\n').slice(2,5).join(' | ')});return real(url);};
   URL.createObjectURL=blob=>{const url=create(blob);window.syntheticCreatedUrls.push({url,size:blob.size,type:blob.type});return url;};
   document.addEventListener('click',event=>{const link=event.target.closest?.('#support-download-ready a');if(!link)return;const entry={url:link.href,at:performance.now(),trusted:event.isTrusted,visibility:document.visibilityState,focused:document.hasFocus(),inert:!!document.querySelector('#desk')?.inert,preventedAtCapture:event.defaultPrevented};window.syntheticSaveEvents.push(entry);setTimeout(()=>{entry.preventedAfterDispatch=event.defaultPrevented;entry.connectedAfter=link.isConnected;entry.revokedAfter=window.syntheticRevokedUrls.includes(entry.url);},0);},true);
   document.addEventListener('securitypolicyviolation',e=>{window.syntheticSecurityViolations.push({directive:e.effectiveDirective,blocked:e.blockedURI,disposition:e.disposition});});
  });
  // Intercept only network HTTP(S) requests. Blob URLs are browser-owned
  // capabilities, not Worker routes. All external network requests are still denied.
  await c.route(/^https?:\/\//,async route=>{
   const req=route.request();if(new URL(req.url()).origin!==origin)return route.fulfill({status:404,body:''});
   const headers=await req.allHeaders();headers['cf-connecting-ip']='192.0.2.31';
   const path=new URL(req.url()).pathname; if((failRoute===path)||(scopeAfter&&path==='/member-api/session-check')){failRoute='';scopeAfter=false;return route.fulfill({status:failStatus,contentType:'application/json',body:JSON.stringify({error:failError})});}
   const response=await run(new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body:req.postDataBuffer()}: {})}));
   if(path==='/member-api/support-attachment-send')operations.push(JSON.parse(req.postData()));
   if(path==='/member-api/support-attachment-upload')uploads.push(path);
   if(dropNextSend&&path==='/member-api/support-attachment-send'){dropNextSend=false;assert.equal(response.status,200);return route.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'})}
   const h=Object.fromEntries(response.headers);delete h['set-cookie'];const ck=response.headers.getSetCookie();if(ck.length)h['set-cookie']=ck.join('\n');
   const payload=Buffer.from(await response.arrayBuffer());
   if(path==='/member-api/support-attachment-download'&&response.ok){
    // Verify the exact authenticated Worker response before the mock bridge,
    // then give Chromium an unambiguous byte length. CDP response.body() can
    // omit intercepted binary content; the actual browser Blob and saved file
    // are verified independently below, so an empty browser payload still fails.
    assert.equal(response.status,200);assert.equal(h['content-type'],'application/octet-stream');
    assert.match(h['content-disposition'],/filename\*=UTF-8''fixture\.txt/);
    assert.deepEqual(payload,Buffer.from('Synthetic attachment'));downloadResponses.push(payload);
    delete h['transfer-encoding'];h['content-length']=String(payload.byteLength);
   }
   await route.fulfill({status:response.status,headers:h,body:payload});
  });return c;
 }
 async function login(page,i,lang){
  db.db.exec('DELETE FROM dc_limit');await page.goto(origin+(lang==='en'?'/en':'')+'/mypage/#home');
  await page.locator('#mail').waitFor();assert.equal(await page.locator('#member-support').count(),0);
  await page.locator('#mail').fill(target[i]);await page.locator('#consent').check();await page.locator('#request button[type=submit],#request button.primary').first().click();
  await page.locator('#samplePin').waitFor();assert.deepEqual(mails.at(-1).to,[target[i]]);
  await page.locator('#samplePin').fill(mails.at(-1).text.match(/\b\d{8}\b/)[0]);await page.locator('#deviceKind').selectOption('shared');await page.locator('#pin-demo button').first().click();
  await page.locator('#support-input:enabled').waitFor();
 }
 async function placement(page){
  // Hash changes precede the asynchronous render. Await the intended, active view
  // and its exact structural boundary, then retain the strict assertions below.
  const hash=new URL(page.url()).hash;assert.ok(hash==='#home'||hash==='#support');
  await page.waitForFunction(hash=>{
   const active=document.querySelector('.side nav a[aria-current="page"]'),cards=document.querySelectorAll('#member-support'),card=cards[0];
   return active?.getAttribute('href')===hash&&cards.length===1&&card.parentElement.matches('.content')&&(hash==='#home'?card.previousElementSibling?.matches('.workbook'):card.parentElement.children.length===1);
  },hash,{timeout:10000});
  assert.equal(await page.locator('#member-support').count(),1);
  assert.equal(await page.locator('.layout .content #member-support').count(),1);
  assert.equal(await page.locator('a[href="#support"]').count(),1);
  assert.equal(await page.locator('#member-support').evaluate(e=>e.parentElement.matches('.content')&&(location.hash==='#home'?e.previousElementSibling.matches('.workbook'):e.parentElement.children.length===1)),true);
 }
 const p=await(await context()).newPage();await login(p,0,'ja');await placement(p);
 await p.setViewportSize({width:1366,height:900});await p.locator('#support-files:enabled').waitFor({state:'attached'});
 const desktop=p.locator('#support-picker .support-picker-drop');await desktop.getByText('ここにファイルをドロップ',{exact:true}).waitFor();assert.equal(await p.locator('[data-attachment-source="photos"]').isVisible(),false);
 // A real keyboard activation opens the native file chooser, then a desktop
 // DataTransfer drop takes the same selection path. Neither sends anything yet.
 const choose=p.getByRole('button',{name:'ファイルを選択',exact:true});await choose.focus();const native=p.waitForEvent('filechooser');await choose.press('Enter');await (await native).setFiles({name:'keyboard.txt',mimeType:'text/plain',buffer:Buffer.from('Selection only')});
 await p.locator('#support-selected').getByText(/keyboard.txt/).waitFor();assert.equal(uploads.length,0);await p.getByRole('button',{name:'外す：keyboard.txt',exact:true}).click();assert.equal(await p.locator('#support-selected').getByText(/keyboard.txt/).count(),0);
 const data=await p.evaluateHandle(()=>{const dt=new DataTransfer();dt.items.add(new File(['Synthetic attachment'],'fixture.txt',{type:'text/plain'}));return dt;});
 await desktop.dispatchEvent('dragover',{dataTransfer:data});assert.equal(await desktop.evaluate(e=>e.classList.contains('support-picker-over')),true);await desktop.dispatchEvent('drop',{dataTransfer:data});await data.dispose();assert.equal(await desktop.evaluate(e=>e.classList.contains('support-picker-over')),false);assert.equal(uploads.length,0);
 await p.locator('#support-selected').getByText(/fixture.txt/).waitFor();await desktop.getByText('選択済み 1 / 3',{exact:true}).waitFor();await p.locator('#support-input').fill('Attachment receipt fixture');
 await p.locator('.side nav a[href="#support"]').click();await p.waitForURL('**/#support');await placement(p);
 await p.locator('#support-selected').getByText(/fixture.txt/).waitFor();assert.equal(await p.locator('#support-input').inputValue(),'Attachment receipt fixture');
 dropNextSend=true;await p.locator('#support-send').click();await p.locator('#support-file-retry').waitFor();
 assert.equal(await p.locator('#support-send').isDisabled(),true);await p.locator('#support-file-retry').click();
 await p.locator('#support-messages').getByText('Attachment receipt fixture',{exact:true}).waitFor();assert.deepEqual(operations[0],operations[1]);
 assert.equal(await p.locator('#support-messages').getByText('Attachment receipt fixture',{exact:true}).count(),1);
 await p.bringToFront();await p.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus()&&!document.querySelector('#desk').inert,{},{timeout:10000});
 const link=p.locator('#support-messages [data-support-download]').first();await link.waitFor();
 const bytesResponse=p.waitForResponse(r=>new URL(r.url()).pathname==='/member-api/support-attachment-download');await link.click();const raw=await bytesResponse;assert.equal(raw.status(),200);assert.equal(raw.headers()['content-type'],'application/octet-stream');assert.equal(raw.headers()['content-length'],String(Buffer.byteLength('Synthetic attachment')));assert.equal(downloadResponses.length,1);assert.deepEqual(downloadResponses[0],Buffer.from('Synthetic attachment'));
 const ready=p.locator('#support-download-ready a[download="fixture.txt"]');await ready.waitFor({timeout:10000});const readyUrl=await ready.getAttribute('href');assert.match(readyUrl,/^blob:/);
 const actualBlob=await p.evaluate(url=>window.syntheticCreatedUrls.find(x=>x.url===url),readyUrl);assert.equal(actualBlob?.size,Buffer.byteLength('Synthetic attachment'));assert.equal(actualBlob?.type,'application/octet-stream');
 await p.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus()&&!document.querySelector('#desk').inert,{},{timeout:10000});
 let downloaded;
 try{[downloaded]=await Promise.all([p.waitForEvent('download',{timeout:10000}),ready.click({timeout:10000})]);}catch(error){
  const diagnostic=await p.evaluate(url=>({clicks:window.syntheticSaveEvents.filter(e=>e.url===url),revokes:window.syntheticRevokeTrace.filter(e=>e.url===url),violations:window.syntheticSecurityViolations,visibility:document.visibilityState,focused:document.hasFocus(),inert:!!document.querySelector('#desk')?.inert,href:document.querySelector('#support-download-ready a')?.getAttribute('href')}),readyUrl);
  assert.fail('Actual member file save did not occur: '+error.message+'; synthetic diagnostic '+JSON.stringify(diagnostic));
 }
 assert.equal(downloaded.suggestedFilename(),'fixture.txt');assert.equal(readFileSync(await downloaded.path(),'utf8'),'Synthetic attachment');
 assert.equal(p.url(),origin+'/mypage/#support');await p.waitForFunction(url=>window.syntheticSaveEvents.some(e=>e.url===url&&e.trusted===true&&e.preventedAfterDispatch===false),readyUrl,{timeout:5000});
 await ready.waitFor({state:'detached',timeout:5000});
 assert.equal(await p.locator('#support-messages img,#support-messages iframe').count(),0);
 await link.click();await ready.waitFor();const prepared=await ready.getAttribute('href');await p.locator('.side nav a[href="#software"]').click();await p.locator('.side nav a[href="#software"][aria-current="page"]').waitFor();assert.equal(await ready.count(),0);await p.locator('.side nav a[href="#support"]').click();await p.waitForURL('**/#support');await placement(p);assert.equal(await ready.count(),0);assert.equal(await p.evaluate(url=>window.syntheticRevokedUrls.includes(url),prepared),true);
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='0';
 await p.locator('#support-refresh').click();
 await p.getByText(/自動削除の確認が取れないため新規添付は停止中/).waitFor();assert.equal(await p.locator('#support-files').isDisabled(),true);
 assert.equal(await link.isVisible(),true);await link.click();await ready.waitFor();assert.equal(await ready.isVisible(),true);
 await p.locator('#support-input').fill('Text only during cleanup pause');await p.locator('#support-send').click();await p.getByText('Text only during cleanup pause',{exact:true}).waitFor();
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='1';await worker.scheduled({cron:attachmentCleanupCron,scheduledTime:Date.now()},env);
 await p.locator('#support-refresh').click();await p.locator('#support-files:enabled').waitFor({state:'attached'});
 const row=db.db.prepare('SELECT id FROM dc_support_attachment WHERE filename=?').get('fixture.txt');db.db.prepare("UPDATE dc_support_attachment SET expires=? WHERE id=?").run(now-1,row.id);
 await p.locator('#support-refresh').click();await p.getByText('添付の保存期限が終了',{exact:true}).waitFor();assert.equal(await p.locator('#support-messages [data-support-download]').count(),0);
 await p.locator('.side nav a[href="#home"]').click();await p.waitForURL('**/#home');await placement(p);await p.getByText('添付の保存期限が終了',{exact:true}).waitFor();
 await p.goto(origin+'/en/mypage/#support');await p.getByText('Attachment expired',{exact:true}).waitFor();await p.locator('#support-files:enabled').waitFor({state:'attached'});
 for(const width of [320,390,768,1366]){await p.setViewportSize({width,height:844});const r=await p.locator('#support-picker').evaluate(e=>({left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,scroll:document.documentElement.scrollWidth,buttons:[...e.querySelectorAll('button')].filter(x=>getComputedStyle(x).display!=='none').map(x=>({source:x.dataset.attachmentSource,left:x.getBoundingClientRect().left,right:x.getBoundingClientRect().right,width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height,minHeight:getComputedStyle(x).minHeight}))}));assert.ok(r.left>=0&&r.right<=width+1&&r.scroll<=width+1&&r.buttons.length>0&&r.buttons.every(b=>b.left>=0&&b.right<=width+1&&b.width>=44&&b.height>=44),'Attachment picker geometry at width '+width+': '+JSON.stringify(r));}
 await p.setViewportSize({width:390,height:844});const mobile=p.locator('#support-picker');const photo=p.getByRole('button',{name:'Choose photos',exact:true}),camera=p.getByRole('button',{name:'Take photo (supported devices)',exact:true});await photo.waitFor();await camera.waitFor();
 assert.equal(await p.locator('#support-files-camera').getAttribute('capture'),'environment');assert.equal(await p.locator('#support-files-photos').getAttribute('capture'),null);assert.equal(await p.locator('#support-files-camera').getAttribute('multiple'),null);assert.match(await p.locator('#support-files-photos').getAttribute('accept'),/image\/jpeg,image\/png,image\/webp/);
 // Native capture is a hint: desktop Chromium tests the triggered file chooser
 // and selected bytes, not a physical phone camera or Photos app.
 const beforeSelection=uploads.length;let selection=p.waitForEvent('filechooser');await photo.click();await (await selection).setFiles({name:'photo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')});await p.locator('#support-selected').getByText(/photo.png/).waitFor();
 selection=p.waitForEvent('filechooser');await camera.click();await (await selection).setFiles({name:'camera.jpg',mimeType:'image/jpeg',buffer:Buffer.from(fixtureImage.split(',')[1],'base64')});await p.locator('#support-selected').getByText(/camera.jpg/).waitFor();
 selection=p.waitForEvent('filechooser');await photo.click();await (await selection).setFiles({name:'unsupported.heic',mimeType:'image/heic',buffer:Buffer.from('unsupported')});await p.getByText('Photos and camera support JPEG, PNG and WebP only. Convert HEIC/HEIF to JPEG.',{exact:true}).waitFor();
 selection=p.waitForEvent('filechooser');await p.getByRole('button',{name:'Choose files',exact:true}).click();await (await selection).setFiles({name:'third.txt',mimeType:'text/plain',buffer:Buffer.from('Third')});await mobile.getByText('Selected 3 / 3',{exact:true}).waitFor();
 await p.locator('#support-files').setInputFiles({name:'fourth.txt',mimeType:'text/plain',buffer:Buffer.from('Fourth')});await p.getByText('Choose at most three files.',{exact:true}).waitFor();assert.equal(await p.locator('#support-selected').getByText(/fourth.txt/).count(),0);assert.equal(uploads.length,beforeSelection);
 for(const name of ['photo.png','camera.jpg','third.txt'])await p.getByRole('button',{name:'Remove: '+name,exact:true}).click();await mobile.getByText('Selected 0 / 3',{exact:true}).waitFor();
 await p.locator('#support-files').setInputFiles({name:'oversize.txt',mimeType:'text/plain',buffer:Buffer.alloc(512*1024+1)});await p.getByText('Photos/PDF: up to 5 MiB. TXT: up to 512 KiB.',{exact:true}).waitFor();assert.equal(await p.locator('#support-selected').getByText(/oversize/).count(),0);
 await p.locator('#support-files').setInputFiles({name:'pending.txt',mimeType:'text/plain',buffer:Buffer.from('private draft')});await p.locator('#support-input').fill('private draft');failRoute='/member-api/support';failError='changed';failStatus=409;
 await p.locator('#support-refresh').click();await p.locator('#mail').waitFor();assert.equal(await p.locator('#member-support').count(),0);
 const q=await(await context()).newPage();await login(q,1,'en');await q.locator('#support-files:enabled').waitFor({state:'attached'});assert.equal(await q.getByText('Attachment receipt fixture',{exact:true}).count(),0);assert.equal(await q.locator('#support-selected').getByText(/pending.txt/).count(),0);
 await q.locator('.side nav a[href="#settings"]').click();await q.locator('[data-act="logout"]').click();await q.locator('.dc-signout-dialog').getByRole('button',{name:'Sign out',exact:true}).click();await q.locator('#mail').waitFor();await login(q,1,'en');await placement(q);assert.equal(await q.getByText('Attachment receipt fixture',{exact:true}).count(),0);assert.equal(await q.locator('#support-download-ready a').count(),0);
 env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED='0';await q.locator('#support-refresh').click();await q.getByText('Attachments unavailable. Text-only messages remain available.',{exact:true}).waitFor();assert.equal(await q.locator('#support-files').isDisabled(),true);await q.locator('#support-input').fill('Text-only after attachment disabled');await q.locator('#support-send').click();await q.getByText('Text-only after attachment disabled',{exact:true}).waitFor();
});
