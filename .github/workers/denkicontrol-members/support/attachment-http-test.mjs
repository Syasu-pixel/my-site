import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin,attachmentCleanupCron,maintenanceCron} from '../release/service.mjs';
import {collectSupportTemp,validateAttachment} from './attachment.mjs';
import {ownerStoreSchema} from '../release/owner-store-schema.mjs';
const pub='https://denkicontrol.com';
test('actual Worker routes reject crossing identities and origins; owner reply and exact pending count',async t=>{
 const now=Math.floor(Date.now()/1000),db=database(':memory:',false),owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());
 t.after(()=>{db.db.close();owner.db.close()});
 for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','../release/notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','schema.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 for(const x of [db,owner])x.db.exec(readFileSync(new URL('attachment-schema.sql',import.meta.url),'utf8'));
 const objects=new Map(),metadata=new Map(),obj=(k,b)=>b?{key:k,size:b.length,...metadata.get(k),arrayBuffer:async()=>b.buffer}:null;
 const bucket={async put(k,b,opts){
  const digest=await crypto.subtle.digest('SHA-256',b);
  assert.equal(Buffer.from(digest).toString('hex'),opts.sha256);
  if(objects.has(k))return null;
  const copy=new Uint8Array(b);objects.set(k,copy);metadata.set(k,{httpMetadata:opts.httpMetadata,customMetadata:opts.customMetadata,checksums:{sha256:digest}});return obj(k,copy)
 },async get(k){return obj(k,objects.get(k))},async delete(k){objects.delete(k);metadata.delete(k)},async head(k){return obj(k,objects.get(k))},async list({prefix}){return {objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key,uploaded:new Date()})),truncated:false}}};

 const adminID='12345678-1234-4000-a000-123456789abc',auth='Bearer fixture-owner-session-token';
 const env={...fixture(db),ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:adminID,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fixture_only',
  MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0',MEMBER_SUPPORT_ATTACHMENTS_ENABLED:'1',MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'1',MEMBER_SUPPORT_TEMP_BUCKET:bucket};
 let role=true,identityLive=true;
 const oldFetch=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  assert.equal(new URL(url).hostname,'pavitnsnmoaiospswiys.supabase.co');
  if(init.headers.Authorization!==auth)return new Response(null,{status:403});
  if(new URL(url).pathname==='/auth/v1/user')return identityLive?Response.json({id:adminID,is_anonymous:false,role:'authenticated'}):new Response(null,{status:403});
  assert.equal(new URL(url).pathname,'/rest/v1/rpc/dc_comment_d1_operator_self');
  return Response.json(role);
 };
 t.after(()=>{globalThis.fetch=oldFetch;});
 function seed(i,expires=now+900){
  const sub='fixture-'+i,code=(i+16).toString(16).toUpperCase().padStart(10,'0'),token=i.toString(16).padStart(64,'0'),scope='scope-'+i;
  const key=createHmac('sha256',Buffer.from(env.MEMBER_KEY,'utf8')).update(JSON.stringify(['session',token])).digest('hex');
  db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(i+16,code,'regular',sub,sub,'fixture').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(sub,sub,now).run();
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind(key,scope,sub,now,0,expires).run();
  return {sub,code,token,scope};
 }
 const a=seed(1),b=seed(2),expired=seed(3,now-1);
 const worker=service({});
 const handle=(p,o)=>worker.fetch(new Request(origin+p,o),env,{waitUntil:()=>{}});
 const member=(k,route,body,changes={})=>handle('/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Sec-Fetch-Site':'same-origin','Content-Type':'application/json',
  ...(k?{Cookie:'__Host-dcMember='+k.token}:{}),...changes},body:JSON.stringify({scope:k?.scope,...body})});
 const admin=(query='',body,extra={})=>handle('/admin/members/support'+query,{method:body?'POST':'GET',headers:{Origin:pub,Authorization:auth,...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify(body)}:{})});
 const json=async (res,status=200)=>{assert.equal(res.status,status);return res.json()};

 const id=i=>i.toString(16).padStart(32,'0');
 const upload=(k,i,extra={})=>handle('/member-api/support-attachment-upload',{method:'POST',duplex:'half',headers:{Origin:origin,'X-DC-Account':'1','Sec-Fetch-Site':'same-origin','Content-Type':'application/octet-stream',...(k?{Cookie:'__Host-dcMember='+k.token,'X-DC-Scope':k.scope}:{}),'X-DC-Attachment-Id':id(i),'X-DC-Attachment-Name':encodeURIComponent(extra.name||'説明.txt'),'X-DC-Attachment-Mime':extra.mime||'text/plain',...extra.headers},body:extra.raw||new TextEncoder().encode('Test')});
 const send=(k,i,files,body='attachment fixture')=>member(k,'support-attachment-send',{id:id(i),files:files.map(id),body,revision:null});
 const list=(k,ids)=>member(k,'support-attachment-list',{ids});
 const download=(k,i)=>member(k,'support-attachment-download',{id:id(i)});
 const op=(number,action,payload,extra={})=>action==='upload'?handle('/admin/members/support-attachment-upload',{method:'POST',headers:{Origin:pub,Authorization:auth,'Content-Type':'application/octet-stream','X-DC-Attachment-Number':number,'X-DC-Attachment-Id':payload.id,'X-DC-Attachment-Name':encodeURIComponent(payload.name),'X-DC-Attachment-Mime':payload.mime,...extra},body:payload.raw||new TextEncoder().encode('Operator')}):handle('/admin/members/support-attachment',{method:'POST',headers:{Origin:pub,Authorization:auth,'Content-Type':'application/json',...extra},body:JSON.stringify({number,action,payload:{scope:null,...payload}})});
 // Freshness starts unknown. A real isolated dedicated tick is the only bootstrap.
 const tick=()=>worker.scheduled({cron:attachmentCleanupCron,scheduledTime:Date.now()},env);
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 assert.equal((await upload(a,140)).status,503);assert.equal(objects.size,0);
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='0';await tick();
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 assert.equal(db.db.prepare('SELECT last_checked FROM dc_support_temp_sweep').get().last_checked,null);
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='1';
 await assert.rejects(worker.scheduled({cron:'*/5 * * * *',scheduledTime:Date.now()},env),/unknown schedule/);
 assert.equal(db.db.prepare('SELECT last_checked FROM dc_support_temp_sweep').get().last_checked,null);
 await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);
 assert.equal(owner.db.prepare('SELECT last_failures FROM dc_support_temp_sweep').get().last_failures,0);

 assert.equal((await upload(null,1)).status,401);
 assert.equal((await upload(expired,1)).status,401);
 assert.equal((await upload(a,1,{headers:{Origin:'https://bad.invalid'}})).status,403);
 assert.equal((await member(a,'support-attachment-upload',{id:id(1),name:'a.txt',mime:'text/plain',base64:btoa('x')})).status,403);
 assert.equal((await upload(a,1,{name:'x.svg',mime:'image/svg+xml'})).status,400);
 const streamUser=seed(12);
 const tooLong=new ReadableStream({start(c){c.enqueue(new Uint8Array(3000000));c.enqueue(new Uint8Array(3000000));c.close()}});
 assert.equal((await upload(streamUser,100,{raw:tooLong,name:'too.pdf',mime:'application/pdf'})).status,413);
 assert.equal((await upload(streamUser,101,{raw:new TextEncoder().encode('ABC'),headers:{'Content-Length':'2'}})).status,413);
 assert.equal((await upload(streamUser,102,{raw:new TextEncoder().encode('ABC'),headers:{'Content-Length':'4'}})).status,413);
 assert.equal((await upload(streamUser,103,{name:'too.pdf',mime:'application/pdf',raw:new TextEncoder().encode('ABC'),headers:{'Content-Length':'5242881'}})).status,413);
 assert.equal((await handle('/admin/members/support-attachment-upload',{method:'OPTIONS',headers:{Origin:pub,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'Authorization,Content-Type,X-DC-Attachment-Number,X-DC-Attachment-Id,X-DC-Attachment-Name,X-DC-Attachment-Mime'}})).status,204);
 assert.equal((await upload(a,2)).status,200);
 assert.equal((await download(a,2)).status,404);
 assert.equal((await download(b,2)).status,404);
 assert.equal((await send(b,8,[2])).status,409);
 assert.equal((await upload(a,2)).status,200);
 assert.equal(objects.size,1);
 const sent=await json(await send(a,9,[2]));
 assert.equal(sent.ok,true);assert.equal(sent.replayed,false);
 const replay=await json(await send(a,9,[2]));assert.equal(replay.replayed,true);assert.equal(sent.messageId,replay.messageId);
 assert.equal((await send(a,9,[2],'changed')).status,409);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_support_message').get().n,1);
 const attachments=await json(await list(a,[sent.messageId]));assert.equal(attachments.attachments.length,1);
 assert.equal(attachments.attachments[0].filename,'説明.txt');
 assert.deepEqual((await json(await list(b,[sent.messageId]))).attachments,[]);
 const dl=await download(a,2);assert.equal(dl.status,200);assert.equal(await dl.text(),'Test');assert.match(dl.headers.get('content-disposition'),/^attachment;/);assert.equal(dl.headers.get('cache-control'),'private, no-store');
 assert.equal((await op(a.code,'download',{id:id(2)},{Authorization:''})).status,401);
 role=false;assert.equal((await op(a.code,'download',{id:id(2)})).status,403);role=true;
 assert.equal((await op(a.code,'download',{id:id(2)})).status,200);
 const keyOriginal=db.db.prepare('SELECT object_key FROM dc_support_attachment WHERE id=?').get(id(2)).object_key;

 // Intake must fail closed independently by scope; prior committed files remain readable.
 const healthy=db.db.prepare('SELECT * FROM dc_support_temp_sweep').get();
 const guardUser=seed(18);
 await json(await upload(guardUser,141)); // staging accepted after real tick.
 for(const [field,value] of [['last_checked',now-1801],['last_checked',now+60],['last_checked',null],['last_failures',1],['last_failures',null],['last_due',-1],['last_retrying',1],['last_persistent',1],['last_orphan_due',-1]]){
  db.db.prepare('UPDATE dc_support_temp_sweep SET '+field+'=?').run(value);
  assert.equal((await json(await list(a,[sent.messageId]))).intakeReady,false,field);
  const denied=await upload(guardUser,142);assert.equal(denied.status,503,field);assert.equal((await denied.json()).error,'cleanup');
  assert.equal((await send(guardUser,143,[141])).status,503,field);assert.equal(await(await op(a.code,'download',{id:id(2)})).text(),'Test');
  assert.equal(owner.db.prepare('SELECT last_failures FROM dc_support_temp_sweep').get().last_failures,0);
  db.db.prepare('UPDATE dc_support_temp_sweep SET '+field+'=?').run(healthy[field]);
 }
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='0';
 assert.equal((await json(await list(a,[sent.messageId]))).intakeReady,false);
 assert.equal((await send(guardUser,143,[141])).status,503);
 assert.equal((await member(guardUser,'support-send',{body:'Text only when attachment intake pauses'})).status,200);
 assert.equal(await(await download(a,2)).text(),'Test');
 assert.equal((await json(await send(a,9,[2]))).replayed,true); // receipt only, no new message.
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='1';
 // Fail an actual cleanup before completion; mark status unknown and retain safe file reads.
 const originalList=bucket.list;
 bucket.list=async({prefix})=>{if(prefix.startsWith('support-temp-v1/regular/'))throw Error('isolated list failure');return originalList({prefix})};
 await assert.rejects(tick(),e=>e.message==='attachment cleanup incomplete: member');
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 assert.equal(owner.db.prepare('SELECT last_failures FROM dc_support_temp_sweep').get().last_failures,0);
 assert.equal(await(await download(a,2)).text(),'Test');
 bucket.list=originalList;await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);
 // Failure before completion cannot leave a misleading recent successful status.
 bucket.list=undefined;await assert.rejects(tick(),/attachment cleanup incomplete/);
 assert.equal(db.db.prepare('SELECT last_failures FROM dc_support_temp_sweep').get().last_failures,null);
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 bucket.list=originalList;
 await new Promise(resolve=>setTimeout(resolve,1100));await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);
 // Missing receipt row is fail-closed. Recreate only empty schema row (never a success), then real tick.
 db.db.exec("DELETE FROM dc_support_temp_sweep WHERE id=1");
 await assert.rejects(tick(),/attachment cleanup incomplete: member/);
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 assert.equal((await send(guardUser,143,[141])).status,503);
 db.db.exec("INSERT INTO dc_support_temp_sweep(id,cursor) VALUES(1,'')");
 await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);
 // Race: status becomes unhealthy after R2 put or before attachment commit.
 const racePut=bucket.put;bucket.put=async(...args)=>{const result=await racePut(...args);db.db.exec('UPDATE dc_support_temp_sweep SET last_failures=1');return result};
 assert.equal((await upload(seed(19),144)).status,503);
 assert.equal(db.db.prepare('SELECT state FROM dc_support_attachment WHERE id=?').get(id(144)).state,'reserved');
 bucket.put=racePut;await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);
 const raceHead=bucket.head;bucket.head=async k=>{const result=await raceHead(k);db.db.exec('UPDATE dc_support_temp_sweep SET last_failures=1');return result};
 assert.equal((await send(guardUser,143,[141])).status,503);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_support_delivery WHERE id=?').get(id(143)).n,0);
 bucket.head=raceHead;await tick();assert.equal((await json(await list(a,[]))).intakeReady,true);

 assert.equal((await json(await send(guardUser,143,[141]))).ok,true);
 // Separate subsequent integrity/abuse cases from gate-specific reads. Synthetic fixture only.
 db.db.exec('DELETE FROM dc_limit');

 const savedBytes=objects.get(keyOriginal);objects.set(keyOriginal,new TextEncoder().encode('FAKE'));
 assert.equal((await download(a,2)).status,503);objects.set(keyOriginal,savedBytes);
 const normalGet=bucket.get;
 bucket.get=async k=>{const r=await normalGet(k);role=false;return r};
 assert.equal((await op(a.code,'download',{id:id(2)})).status,403);role=true;bucket.get=normalGet;
 bucket.get=async k=>{const r=await normalGet(k);return {...r,arrayBuffer:async()=>{identityLive=false;return r.arrayBuffer()}}};
 assert.equal((await op(a.code,'download',{id:id(2)})).status,403);identityLive=true;bucket.get=normalGet;
 const previousChecksum=metadata.get(keyOriginal);metadata.set(keyOriginal,{...previousChecksum,checksums:{sha256:new Uint8Array(32).buffer}});
 assert.equal((await download(a,2)).status,503);metadata.set(keyOriginal,previousChecksum);

 const savedMeta=metadata.get(keyOriginal);
 metadata.set(keyOriginal,{...savedMeta,httpMetadata:{contentType:'text/html',cacheControl:'private, no-store'}});
 assert.equal((await download(a,2)).status,503);metadata.set(keyOriginal,savedMeta);

 assert.equal((await op(b.code,'download',{id:id(2)})).status,404);
 const h=await json(await member(a,'support',{before:null}));
 assert.equal(h.messages.length,1);
 await json(await op(a.code,'upload',{id:id(22),name:'reply.txt',mime:'text/plain',base64:btoa('Operator')}));
 const reply=await json(await op(a.code,'send',{id:id(23),files:[id(22)],body:'Operator reply',revision:h.thread.revision}));
 assert.equal((await download(a,22)).status,200);
 const state=await json(await member(a,'support',{before:null}));
 await json(await admin('',{number:a.code,revision:state.thread.revision,action:'block',body:''}));
 assert.equal((await upload(a,33)).status,403);
 assert.equal((await download(a,2)).status,200);
 const old=now-1;db.db.prepare("UPDATE dc_support_attachment SET expires=? WHERE id=?").run(old,id(2));
 assert.equal((await download(a,2)).status,404);
 assert.notEqual((await handle('/member-api/support-attachment-download?id='+id(2),{method:'GET',headers:{Cookie:'__Host-dcMember='+a.token}})).status,200);
 assert.notEqual((await handle('/support-temp-v1/regular/'+id(2),{method:'GET',headers:{Cookie:'__Host-dcMember='+a.token}})).status,200);
 assert.equal((await json(await list(a,[sent.messageId]))).attachments[0].expired,1);
 const del=bucket.delete;bucket.delete=async()=>{throw Error('fixture failure')};
 assert.equal((await collectSupportTemp(env,Math.floor(Date.now()/1000))).failures,1);assert.equal(objects.size,4);
 bucket.delete=del;db.db.prepare("UPDATE dc_support_attachment SET gc_next=? WHERE id=?").run(now,id(2));assert.equal((await collectSupportTemp(env,Math.floor(Date.now()/1000))).deleted,1);assert.equal(objects.size,3);
 assert.equal((await json(await member(a,'support',{before:null}))).messages.length,2);
 assert.equal((await json(await list(a,[sent.messageId]))).attachments[0].filename,null);
 db.db.prepare('UPDATE dc_support_attachment SET expires=? WHERE id=?').run(now+3600,id(2));assert.equal((await download(a,2)).status,404);
 assert.throws(()=>validateAttachment('text/plain','a.txt',new TextEncoder().encode('<html>bad')));
 assert.throws(()=>validateAttachment('text/plain','../a.txt',new TextEncoder().encode('x')));
 assert.throws(()=>validateAttachment('application/pdf','fake.pdf',new TextEncoder().encode('hello')));
 assert.throws(()=>validateAttachment('image/jpeg','fake.jpg',new TextEncoder().encode('hello')));
 assert.throws(()=>validateAttachment('text/plain','bad.txt',new Uint8Array(3)));
 assert.equal(validateAttachment('text/plain','max.txt',Buffer.alloc(524288,65)).length,524288);
 assert.throws(()=>validateAttachment('text/plain','too-big.txt',Buffer.alloc(524289,65)));
 const pdf=Buffer.alloc(5242880,32);pdf.write('%PDF-1.7\n');pdf.write('xref\n0 1\n0000000000 65535 f\n',64);const trailer='startxref\n64\n%%EOF';pdf.write(trailer,pdf.length-trailer.length);assert.equal(validateAttachment('application/pdf','max.pdf',pdf).length,5242880);
 assert.throws(()=>validateAttachment('application/pdf','zip-polyglot.pdf',Buffer.concat([pdf.subarray(0,100),Buffer.from('startxref\n64\n%%EOF\nPK\x03\x04')]))); 
 assert.throws(()=>validateAttachment('application/pdf','broken.pdf',Buffer.from('%PDF-1.7\n'+ ' '.repeat(100) +'startxref\n9999\n%%EOF')));
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX8sAAAAASUVORK5CYII=','base64');
 assert.equal(validateAttachment('image/png','one.png',png).length,png.length);
 assert.throws(()=>validateAttachment('image/png','append.png',Buffer.concat([png,Buffer.from('<svg/>')])));
 assert.throws(()=>validateAttachment('image/png','broken.png',png.subarray(0,png.length-1)));
 assert.throws(()=>validateAttachment('image/jpeg','fake.jpg',Buffer.from([255,216,255,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,255,217])));
 assert.throws(()=>validateAttachment('image/webp','fake.webp',Buffer.from('RIFF0000WEBPVP8L0000')));

 const full=seed(15);assert.equal((await upload(full,110,{name:'max.pdf',mime:'application/pdf',raw:pdf})).status,200);
 assert.throws(()=>validateAttachment('text/plain','too-big.txt',Buffer.alloc(5242881,65)));
 const z=seed(9);
 const results=await Promise.all(Array.from({length:6},(_,i)=>member(z,'support-send',{body:'message '+i})));
 assert.equal(results.filter(x=>x.status===200).length,3);
 assert.equal(results.filter(x=>x.status===429).length,3);
 const dup=seed(10);
 const duplicated=await Promise.all(Array.from({length:3},()=>member(dup,'support-send',{body:'duplicate fixture'})));
 assert.equal(duplicated.filter(x=>x.status===200).length,2);
 assert.equal(duplicated.filter(x=>x.status===429).length,1);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_support_block_audit WHERE subject=?').get(a.sub).n,1);
 const gc=seed(11), u=await json(await upload(gc,44));assert.equal(u.ready,true);
 db.db.prepare('UPDATE dc_support_attachment SET expires=? WHERE id=?').run(now-1,id(44));
 assert.equal((await collectSupportTemp(env,Math.floor(Date.now()/1000))).deleted,1);
 assert.equal((await send(gc,45,[44])).status,409);
 // A late put after prior delete is detected by prefix-only bounded sweep.
 const key=db.db.prepare('SELECT object_key FROM dc_support_attachment WHERE id=?').get(id(44)).object_key;
 objects.set(key,new Uint8Array([1]));
 const savedList=bucket.list;bucket.list=async({prefix})=>({objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key,uploaded:new Date((now-7200)*1000)})),truncated:false});
 assert.equal((await collectSupportTemp(env,Math.floor(Date.now()/1000))).deleted,1);
 assert.equal(objects.has(key),false);bucket.list=savedList;
 // owner store scope: same key/id in ordinary and owner scope cannot leak.
 const ownerSub='fixture-private-owner',ownerToken='e'.repeat(64),ownerScope='owner-private-scope';
 const mail=createHmac('sha256',Buffer.from(env.MEMBER_KEY,'utf8')).update(JSON.stringify(['mail',env.OWNER_EMAIL])).digest('hex');
 const keyH=createHmac('sha256',Buffer.from(env.MEMBER_KEY,'utf8')).update(JSON.stringify(['session',ownerToken])).digest('hex');
 owner.db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').run(0,'0000000000','personal',ownerSub,mail,'fixture');
 owner.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(ownerSub,mail,now);
 owner.db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').run(keyH,ownerScope,ownerSub,now,0,now+900);
 const om=(route,data)=>member({token:ownerToken,scope:ownerScope},route,data,{Cookie:'__Host-dcOwner='+ownerToken});
 db.db.prepare('UPDATE dc_support_temp_sweep SET last_checked=?').run(now-1801);
 assert.equal((await json(await om('support-attachment-list',{ids:[]}))).intakeReady,true);
 assert.equal((await json(await list(a,[]))).intakeReady,false);
 await tick();

 const o=await json(await upload({token:ownerToken,scope:ownerScope},2,{name:'owner.txt',headers:{Cookie:'__Host-dcOwner='+ownerToken},raw:new TextEncoder().encode('Owner only')}));
 assert.equal(o.ready,true);
 const os=await json(await om('support-attachment-send',{id:id(90),body:'private owner',files:[id(2)],revision:null}));
 assert.equal(os.ok,true);
 assert.equal(await (await om('support-attachment-download',{id:id(2)})).text(),'Owner only');
 assert.equal((await download(a,2)).status,404);
 assert.equal(await (await op('0000000000','download',{id:id(2)})).text(),'Owner only');
 const ownerKey=owner.db.prepare('SELECT object_key FROM dc_support_attachment WHERE id=?').get(id(2)).object_key;
 // Exact prior audit reproduction: regular row references an owner object of a different domain.
 db.db.prepare("UPDATE dc_support_attachment SET object_key=?,state='attached',expires=?,filename='owner.txt',mime='text/plain',bytes=?,digest=? WHERE id=?").run(ownerKey,now+900,objects.get(ownerKey).length,metadata.get(ownerKey).customMetadata.digest,id(2));
 assert.equal((await download(a,2)).status,503);
 assert.equal((await op(a.code,'download',{id:id(2)})).status,503);
 db.db.prepare("UPDATE dc_support_attachment SET object_key=?,state='expired',expires=?,filename='',digest='' WHERE id=?").run(keyOriginal,now-1,id(2));

 // account closure is checked again, including already uploaded/during download.
 const ownerGone=env.OWNER_MEMBERS;env.OWNER_MEMBERS=db;
 assert.notEqual((await om('support-attachment-download',{id:id(2)})).status,200);assert.notEqual((await download(a,2)).status,200);env.OWNER_MEMBERS=ownerGone;
 db.db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run(gc.sub,'synthetic-sealed-box','ja');
 db.db.prepare('UPDATE dc_account SET closed_at=? WHERE subject=?').run(now,gc.sub);
 assert.notEqual((await list(gc,[sent.messageId])).status,200);
 const race=seed(13), originalPut=bucket.put;
 bucket.put=async(k,b,opts)=>{const r=await originalPut(k,b,opts);db.db.prepare('DELETE FROM dc_session WHERE subject=?').run(race.sub);return r};
 assert.equal((await upload(race,66)).status,403);bucket.put=originalPut;
 assert.equal(db.db.prepare('SELECT state FROM dc_support_attachment WHERE id=?').get(id(66)).state,'reserved');
 const dr=seed(14);await json(await upload(dr,67));await json(await send(dr,68,[67]));
 const originalGet=bucket.get;
 bucket.get=async k=>{const r=await originalGet(k);db.db.prepare('DELETE FROM dc_session WHERE subject=?').run(dr.sub);return r};
 assert.equal((await download(dr,67)).status,403);bucket.get=originalGet;
 const stat=await handle('/admin/members/support-attachment',{method:'POST',headers:{Origin:pub,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({action:'status'})});
 const status=await json(stat);assert.equal(status.stores.length,2);
 assert.equal(status.stores[0].failures,0);assert.ok(Number.isSafeInteger(status.stores[1].checked));
 assert.equal(/fixture-private-owner|説明|owner.txt/.test(JSON.stringify(status)),false);
 const revokeUpload=bucket.put;
 bucket.put=async(k,b,o)=>{const r=await revokeUpload(k,b,o);role=false;return r};
 assert.equal((await op(a.code,'upload',{id:id(111),name:'late.txt',mime:'text/plain'})).status,403);
 assert.equal(db.db.prepare('SELECT state FROM dc_support_attachment WHERE id=?').get(id(111)).state,'reserved');
 role=true;bucket.put=revokeUpload;
 await json(await op(a.code,'upload',{id:id(112),name:'cancel.txt',mime:'text/plain'}));
 const threadBefore=await json(await admin('?number='+a.code));
 const revokeHead=bucket.head;bucket.head=async k=>{const r=await revokeHead(k);role=false;return r};
 assert.equal((await op(a.code,'send',{id:id(113),files:[id(112)],body:'not sent after revocation',revision:threadBefore.thread.revision})).status,403);
 role=true;bucket.head=revokeHead;
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_support_delivery WHERE id=?').get(id(113)).n,0);
  const multi=seed(16);
 const parallel=await Promise.all([120,121,122,123].map(i=>upload(multi,i)));
 assert.equal(parallel.filter(x=>x.status===200).length,3);
 assert.equal(parallel.filter(x=>x.status===429).length,1);
 const readyIds=db.db.prepare("SELECT id FROM dc_support_attachment WHERE subject=? AND state='ready'").all(multi.sub).map(r=>r.id);
 const samePayload={id:id(124),files:readyIds,body:'three files',revision:null};
 const concurrent=await Promise.all([member(multi,'support-attachment-send',samePayload),member(multi,'support-attachment-send',samePayload)]);
 const paired=await Promise.all(concurrent.map(r=>json(r)));assert.equal(paired[0].messageId,paired[1].messageId);assert.equal(paired.filter(x=>x.replayed===false).length,1);
 const multiSent=paired[0];
 assert.equal((await json(await list(multi,[multiSent.messageId]))).attachments.length,3);
 assert.equal((await member(multi,'support-attachment-send',{id:id(125),files:readyIds,body:'reuse attempts',revision:null})).status,409);
 // Fill daily accepted global cap synthetically, not actual R2; operator replies still allowed.
 const beforeGlobal=db.db.prepare("SELECT count(*) n FROM dc_support_message WHERE sender='member' AND created>?").get(now-86400).n;
 const thread=db.db.prepare('INSERT OR IGNORE INTO dc_support_thread(subject,changed) VALUES(?,?)');const insert=db.db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member','synthetic cap row',?)");
 thread.run(multi.sub,now);for(let i=beforeGlobal;i<1000;i++)insert.run(multi.sub,now);
 const capped=seed(17);assert.equal((await member(capped,'support-send',{body:'global cap fixture'})).status,429);
 await json(await upload(capped,130));assert.equal((await send(capped,131,[130],'global cap attachment')).status,429);
 // Admin can send an ordinary reply despite member global cap.
 const th=await json(await admin('?number='+multi.code));
 assert.equal((await admin('',{number:multi.code,revision:th.thread.revision,action:'reply',body:'operator still accepts'})).status,200);
 const disabled=env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED;env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED='0';
 assert.notEqual((await upload(a,77)).status,200);assert.equal((await member(a,'support',{before:null})).status,200);env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED=disabled;


});

test('bounded GC retries never starve later expiry, persistent failures stay visible and recover',async t=>{
 const now=Math.floor(Date.now()/1000),db=database(':memory:',false);t.after(()=>db.db.close());
 for(const path of ['../pilot/schema.sql','schema.sql','attachment-schema.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 const objects=new Set(),fail=new Set(),calls=new Map(),id=i=>i.toString(16).padStart(32,'0'),key=i=>'support-temp-v1/regular/'+id(i);
 const bucket={async delete(k){calls.set(k,(calls.get(k)||0)+1);if(fail.has(k))throw Error('fixture fail');await new Promise(r=>setTimeout(r,1));objects.delete(k)},async head(k){return objects.has(k)?{}:null},async list({prefix}){return {objects:[...objects].filter(k=>k.startsWith(prefix)).map(key=>({key,uploaded:new Date((now-7200)*1000)})),truncated:false}}};
 const env={MEMBERS:db,MEMBER_SUPPORT_TEMP_BUCKET:bucket,MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'1'};
 const seed=(i,expires)=>{const k=key(i);objects.add(k);db.db.prepare("INSERT INTO dc_support_attachment(id,subject,sender,object_key,filename,mime,bytes,digest,created,expires,state) VALUES(?,?,'member',?,'fixture.txt','text/plain',1,?, ?,?,'ready')").run(id(i),'synthetic',k,'a'.repeat(64),now-7200,expires)};
 for(let i=1;i<=13;i++){seed(i,now-100+i);if(i<=12)fail.add(key(i))}
 let time=now,r=await collectSupportTemp(env,time);
 assert.deepEqual([r.deleted,r.failures,r.remaining,r.retrying,r.persistent],[0,12,13,12,0]);
 assert.equal(calls.has(key(13)),false);
 r=await collectSupportTemp(env,++time);assert.deepEqual([r.deleted,r.failures,r.remaining,r.retrying],[1,0,12,12]);
 assert.equal(objects.has(key(13)),false);assert.equal(db.db.prepare('SELECT state FROM dc_support_attachment WHERE id=?').get(id(13)).state,'expired');
 assert.equal(calls.get(key(1)),1);
 const next=()=>db.db.prepare("SELECT min(gc_next) n FROM dc_support_attachment WHERE state='deleting'").get().n;
 for(let i=2;i<=8;i++){time=next();r=await collectSupportTemp(env,time);assert.equal(r.failures,12);assert.equal(r.remaining,12)}
 assert.equal(r.persistent,12);
 const lastInfo=db.db.prepare('SELECT last_due,last_retrying,last_persistent,last_failures FROM dc_support_temp_sweep').get();
 assert.deepEqual(Object.values(lastInfo),[12,12,12,12]);
 const wait=r=await collectSupportTemp(env,time+1);assert.equal(wait.failures,0);assert.equal(wait.persistent,12);assert.equal(wait.remaining,12);
 assert.equal(db.db.prepare("SELECT count(*) n FROM dc_support_attachment WHERE state='deleting' AND gc_attempts=8 AND gc_next>?").get(time+86399).n,12);
 fail.delete(key(1));time=next();r=await collectSupportTemp(env,time);assert.equal(r.deleted,1);assert.equal(r.persistent,11);
 fail.clear();time=next();r=await collectSupportTemp(env,time);assert.equal(r.deleted,11);assert.equal(r.remaining,0);assert.equal(objects.size,0);
 // Separate orphan ledger: backoff still visible during empty retry run; recovery clears.
 const orphan=key(99);objects.add(orphan);fail.add(orphan);
 r=await collectSupportTemp(env,time);assert.equal(r.failures,1);assert.equal(r.orphans,1);assert.equal(r.retrying,1);
 r=await collectSupportTemp(env,time+1);assert.equal(r.failures,0);assert.equal(r.orphans,1);assert.equal(calls.get(orphan),1);
 fail.delete(orphan);time+=600;r=await collectSupportTemp(env,time);assert.equal(r.deleted,1);assert.equal(r.orphans,0);assert.equal(objects.has(orphan),false);
 // Cross-domain key and active current row must not be removed by listing.
 const ownerKey='support-temp-v1/owner/'+id(100);objects.add(ownerKey);seed(101,time+7200);
 await collectSupportTemp(env,time+1);assert.equal(objects.has(ownerKey),true);assert.equal(objects.has(key(101)),true);
 // Two contemporaneous maintenance invocations share the CAS lease.
 seed(102,time-1);
 await Promise.all([collectSupportTemp(env,time+2),collectSupportTemp(env,time+2)]);
 assert.equal(calls.get(key(102)),1);assert.equal(objects.has(key(102)),false);
 assert.equal(db.db.prepare("SELECT count(*) n FROM dc_support_attachment WHERE gc_lease IS NOT NULL").get().n,0);
 // Worker crash after eighth lease: no immediate retry storm; recovery uses same durable due date.
 seed(103,time-1);db.db.prepare("UPDATE dc_support_attachment SET state='deleting',gc_attempts=8,gc_next=?,gc_lease='abandoned-fixture',gc_last=? WHERE id=?").run(time+86400,time,id(103));
 r=await collectSupportTemp(env,time+3);assert.equal(r.persistent,1);assert.equal(calls.has(key(103)),false);
 r=await collectSupportTemp(env,time+86400);assert.equal(calls.get(key(103)),1);assert.equal(r.persistent,0);

});
