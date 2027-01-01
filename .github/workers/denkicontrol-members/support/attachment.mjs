import {check,shape} from '../auth.mjs';
const MAX=5242880, TEXT_MAX=524288, day=86400, idRE=/^[a-f0-9]{32}$/, keyRE=/^support-temp-v1\/(regular|owner)\/[a-f0-9]{32}$/;
const fmt={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf','text/plain':'txt'};
const clock="CAST(strftime('%s','now') AS INTEGER)";
// A new attachment write is safe only after a fresh, complete real cleanup
// receipt in the same D1 scope. Read/list/download and text remain independent.
const intakeProof=`EXISTS(SELECT 1 FROM dc_support_temp_sweep WHERE id=1
 AND typeof(last_checked)='integer' AND last_checked BETWEEN ${clock}-1800 AND ${clock}
 AND typeof(last_failures)='integer' AND last_failures=0
 AND typeof(last_due)='integer' AND last_due>=0
 AND typeof(last_retrying)='integer' AND last_retrying=0
 AND typeof(last_persistent)='integer' AND last_persistent=0
 AND typeof(last_orphan_due)='integer' AND last_orphan_due BETWEEN 0 AND last_due)`;

const txt=new TextDecoder('utf-8',{fatal:true}), enc=new TextEncoder();
const hex=x=>Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const validId=x=>typeof x==='string'&&idRE.test(x);
const ascii=(b,i,n)=>String.fromCharCode(...b.subarray(i,i+n));
function validBytes(m,b){
 const starts=(...x)=>x.every((v,i)=>b[i]===v);
 if(m==='image/jpeg'){
  if(b.length<24||!starts(255,216,255)||b.at(-2)!==255||b.at(-1)!==217)return false;
  let pos=2,frame=false;const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  for(let n=0;n<256&&pos+4<b.length; n++){
   if(b[pos++]!==255)return false;while(pos<b.length&&b[pos]===255)pos++;
   const marker=b[pos++];if(marker===0xda)return frame&&pos+2<=b.length&&dv.getUint16(pos)>=6&&pos+dv.getUint16(pos)<b.length-2;
   if(marker===0xd8||marker===0xd9||marker===0x00||pos+2>b.length)return false;
   const len=dv.getUint16(pos);if(len<2||pos+len>b.length-2)return false;
   if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
    if(frame||len<8||!dv.getUint16(pos+3)||!dv.getUint16(pos+5))return false;frame=true;
   }
   pos+=len;
  }return false;
 }
 if(m==='image/png'){
  if(b.length<57||!starts(137,80,78,71,13,10,26,10))return false;
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);let pos=8,seen=false;
  for(let n=0;n<1024&&pos+12<=b.length;n++){
   const len=d.getUint32(pos),type=ascii(b,pos+4,4),next=pos+12+len;
   if(next>b.length||!/^[A-Za-z]{4}$/.test(type))return false;
   if(n===0&&(type!=='IHDR'||len!==13||!d.getUint32(pos+8)||!d.getUint32(pos+12)))return false;
   if(n!==0&&type==='IHDR')return false;
   if(type==='IDAT')seen=true;
   if(type==='IEND')return seen&&len===0&&next===b.length;
   if(type[0]===type[0].toUpperCase()&&!['IHDR','PLTE','IDAT','IEND'].includes(type))return false;
   pos=next;
  }return false;
 }
 if(m==='image/webp'){
  if(b.length<20||ascii(b,0,4)!=='RIFF'||ascii(b,8,4)!=='WEBP')return false;
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);if(d.getUint32(4,true)!==b.length-8)return false;
  let pos=12,primary=false;for(let n=0;n<1024&&pos+8<=b.length;n++){
   const type=ascii(b,pos,4),len=d.getUint32(pos+4,true),next=pos+8+len+(len&1);
   if(next>b.length||!/^[A-Z0-9 ]{4}$/.test(type)||!len)return false;
   if(type==='VP8 '||type==='VP8L'||type==='ANMF')primary=true;
   if(n===0&&!['VP8 ','VP8L','VP8X'].includes(type))return false;
   if(next===b.length)return primary;pos=next;
  }return false;
 }
 if(m==='application/pdf'){
  if(b.length<40||!/^%PDF-[12]\.[0-9]/.test(ascii(b,0,8)))return false;
  const tail=ascii(b,Math.max(0,b.length-4096),4096),end=/startxref[ \t\r\n]+(\d{1,8})[ \t\r\n]+%%EOF[ \t\r\n]*$/.exec(tail);
  if(!end)return false;const at=Number(end[1]);
  return at>8&&at<b.length-20&&/^(?:xref[ \t\r\n]|\d+ +\d+ +obj[ \t\r\n])/.test(ascii(b,at,64));
 }
  if(m==='text/plain') {try{const t=txt.decode(b);return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(t)&&!/^\s*(?:<\?xml|<!doctype|<html|<svg|<script|#!)/i.test(t)}catch{return false}}
 return false;
}
function validateMetadata(m,name){
 check(typeof m==='string'&&Object.hasOwn(fmt,m)&&typeof name==='string'&&name.length<=120&&name===name.normalize('NFC')&&!/[\u0000-\u001f\u007f\/\\:\u202a-\u202e\u2066-\u2069]/.test(name)&&name.trim()===name,400,'invalid');
 check(!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)&&!/(?:^|\.)(?:html?|svg|exe|com|bat|cmd|msi|js|jse|vbs|ps1|zip|rar|7z|scr|dll|lnk)(?:\.|$)/i.test(name),400,'invalid');
 const ext=name.split('.').at(-1).toLowerCase();
 check(ext===fmt[m]||(m==='image/jpeg'&&ext==='jpeg'),400,'invalid');
}
export function validateAttachment(m,name,raw){
 validateMetadata(m,name);
 check(raw instanceof Uint8Array&&raw.length>0&&raw.length<=(m==='text/plain'?TEXT_MAX:MAX)&&validBytes(m,raw),400,'invalid');return raw;
}
export function attachmentHeaders(request,operator=false){
 check(request.headers.get('Content-Type')==='application/octet-stream',403,'access');
 const h=request.headers,name=h.get('X-DC-Attachment-Name');let decoded;
 check(typeof name==='string'&&name.length<=1440,400,'invalid');
 try{decoded=decodeURIComponent(name)}catch{check(false,400,'invalid')}
 // Canonical one-pass header decoding; no additional URI decoding on storage/download.
 const id=h.get('X-DC-Attachment-Id'),mime=h.get('X-DC-Attachment-Mime');
 const scope=operator?null:h.get('X-DC-Scope');
 check(validId(id)&&typeof mime==='string'&&(!operator?typeof scope==='string'&&scope.length<=160:true),400,'invalid');
 return {scope,id,name:decoded,mime,request};
}
async function readAttachmentBinary(request,mime){
 check(typeof mime==='string'&&Object.hasOwn(fmt,mime),400,'invalid');
 const max=mime==='text/plain'?TEXT_MAX:MAX;
 const declared=request.headers.get('Content-Length');
 check(request.body&&(!declared||/^\d{1,7}$/.test(declared)&&Number(declared)>0&&Number(declared)<=max),413,'size');
 // A lying Content-Length does not increase allocation. No concatenation or base64.
 const limit=declared?Number(declared):max,buffer=new Uint8Array(limit),reader=request.body.getReader();let used=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;check(value instanceof Uint8Array&&value.byteLength<=limit-used,413,'size');buffer.set(value,used);used+=value.byteLength}
 check(used>0&&(!declared||used===limit),413,'size');return buffer.subarray(0,used)}
 catch(e){try{await reader.cancel()}catch{}throw e}finally{reader.releaseLock()}
}
export async function domain(db,owner){
 const m=await db.prepare("SELECT 1 ok FROM sqlite_schema WHERE name='dc_owner_store_marker'").first();
 if(owner)check(m?.ok===1&&(await db.prepare("SELECT 1 ok FROM dc_owner_store_marker WHERE id=1 AND scope='owner-v1'").first())?.ok===1,503,'closed');
 else check(!m,503,'closed');
 const bad=await db.prepare(owner?"SELECT 1 bad FROM dc_number WHERE NOT ((kind='personal' AND code='0000000000' AND ordinal=0) OR (kind='official' AND code='FFFFFFFFFF' AND ordinal=1099511627775)) LIMIT 1":"SELECT 1 bad FROM dc_number WHERE kind NOT IN ('regular','founder') OR code IN ('0000000000','FFFFFFFFFF') LIMIT 1").first();
 check(!bad,503,'closed');
}
function sessionGuard(c,row){
 return {sql:`EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject) JOIN dc_number n USING(subject) JOIN dc_identity i USING(subject) WHERE s.subject=? AND s.session_key=? AND s.scope=? AND s.expires>${clock} AND a.closed_at IS NULL AND a.until_at<=${clock} AND n.code=? AND n.kind=? AND i.mail_key=? AND n.mail_key=i.mail_key)`,args:[row.subject,c.sessionKey,row.scope,row.code,row.kind,row.mail_key]};
}
function operatorGuard(subject,number,kind){return {sql:`EXISTS(SELECT 1 FROM dc_account a JOIN dc_number n USING(subject) WHERE a.subject=? AND n.code=? AND n.kind=? AND a.closed_at IS NULL AND a.until_at<=${clock})`,args:[subject,number,kind]}}
const prefix=owner=>'support-temp-v1/'+(owner?'owner':'regular')+'/';
const digestRE=/^[a-f0-9]{64}$/;
const validKey=(key,owner)=>typeof key==='string'&&keyRE.test(key)&&key.startsWith(prefix(owner));
async function domains(db,env,owner){
 check(env.OWNER_SCOPE_ENABLED==='1'&&db===env.MEMBERS&&env.OWNER_MEMBERS,503,'closed');
 const other=owner?env.SHARED_CATALOG_DB:env.OWNER_MEMBERS;
 check(other&&other!==db&&(owner?db===env.OWNER_MEMBERS:env.MEMBERS!==env.OWNER_MEMBERS),503,'closed');
 await domain(db,owner);await domain(other,!owner);
}
function verifyRow(f,owner){
 check(f&&validId(f.id)&&validKey(f.object_key,owner)&&digestRE.test(f.digest)&&Number.isSafeInteger(f.bytes)&&f.bytes>0&&f.bytes<=(f.mime==='text/plain'?TEXT_MAX:MAX),503,'closed');
 try{validateMetadata(f.mime,f.filename)}catch{check(false,503,'closed')}
}
function verifyObject(obj,f,owner){
 check(obj&&obj.key===f.object_key&&obj.size===f.bytes&&obj.httpMetadata?.contentType==='application/octet-stream'&&obj.httpMetadata?.cacheControl==='private, no-store'&&
 obj.customMetadata?.attachmentId===f.id&&obj.customMetadata?.digest===f.digest&&obj.customMetadata?.domain===(owner?'owner':'regular')&&
 obj.checksums?.sha256 instanceof ArrayBuffer&&hex(obj.checksums.sha256)===f.digest,503,'closed');
}
const sameRow=(a,b)=>b&&['id','object_key','filename','mime','bytes','digest','message_id','sender'].every(k=>a[k]===b[k]);
function blocked(subject,sender){return sender==='member'?{sql:'NOT EXISTS(SELECT 1 FROM dc_support_thread WHERE subject=? AND blocked=1)',args:[subject]}:{sql:'1',args:[]}}
function safeBody(x){check(typeof x==='string'&&x.trim()&&x.length<=800&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x),400,'invalid');return x.trim()}
export async function attachmentAction({db,env,owner,subject,sender,g,action,data,headers,throttle,reauthorize=null}){
 check(env.MEMBER_SUPPORT_ENABLED==='1'&&env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED==='1'&&env.MEMBER_SUPPORT_TEMP_BUCKET,503,'closed');
 await domains(db,env,owner);
 check(sender!=='operator'||typeof reauthorize==='function',403,'access');
 const bucket=env.MEMBER_SUPPORT_TEMP_BUCKET,stmt=(q,...a)=>db.prepare(q).bind(...a),now=Math.floor(Date.now()/1000),bg=blocked(subject,sender),write=action==='upload'||action==='send';
 const safe=()=>stmt('SELECT 1 ok WHERE '+g.sql,...g.args).first();
 const intakeReady=async()=>{if(env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED!=='1')return false;try{return (await stmt('SELECT 1 ok WHERE '+intakeProof).first())?.ok===1}catch{return false}};
 const requireIntake=async()=>check(await intakeReady(),503,'cleanup');

 const live=async()=>{if(reauthorize)await reauthorize();check(await safe(),403,'access')};
 await live();
 if(write&&sender==='member')check(await stmt('SELECT 1 ok WHERE '+bg.sql,...bg.args).first(),403,'blocked');
 if(action==='upload'){
  await requireIntake();
  shape(data,['scope','id','name','mime','request']);check(validId(data.id)&&data.request instanceof Request);
  if(throttle)await throttle('support-upload',60,6);
  const bytes=validateAttachment(data.mime,data.name,await readAttachmentBinary(data.request,data.mime)),digest=await hash(bytes);
  const existing=await stmt('SELECT id,object_key,filename,mime,bytes,digest,state,expires FROM dc_support_attachment WHERE id=? AND subject=? AND sender=? AND '+g.sql,data.id,subject,sender,...g.args).first();
  if(existing){check(existing.state==='ready'&&existing.expires>now&&existing.digest===digest&&existing.filename===data.name&&existing.mime===data.mime&&existing.bytes===bytes.length,409,'stale');verifyRow(existing,owner);await live();verifyObject(await bucket.head(existing.object_key),existing,owner);await live();return {id:data.id,ready:true}}
  const key=prefix(owner)+crypto.randomUUID().replaceAll('-','');
  await live();
  await requireIntake();
  const reservation={id:data.id,object_key:key,filename:data.name,mime:data.mime,bytes:bytes.length,digest};
  // Quota and authorization are evaluated in the same serial D1 write; reserved/deleting count until actual cleanup.
  const inserted=await stmt(`INSERT INTO dc_support_attachment(id,subject,sender,object_key,filename,mime,bytes,digest,created,expires,state)
   SELECT ?,?,?,?,?,?,?,?,${clock},${clock}+3600,'reserved' WHERE ${g.sql} AND ${bg.sql} AND ${intakeProof}
   AND (SELECT count(*) FROM dc_support_attachment WHERE subject=? AND sender=? AND created>${clock}-86400)<9
   AND (SELECT coalesce(sum(bytes),0) FROM dc_support_attachment WHERE subject=? AND sender=? AND created>${clock}-86400)+?<=15728640
   AND (SELECT count(*) FROM dc_support_attachment WHERE subject=? AND sender=? AND state IN('reserved','ready'))<3
   AND (SELECT count(*) FROM dc_support_attachment WHERE created>${clock}-86400)<?
   AND (SELECT coalesce(sum(bytes),0) FROM dc_support_attachment WHERE state<>'expired')+?<=?
   ON CONFLICT(id) DO NOTHING RETURNING id`,data.id,subject,sender,key,data.name,data.mime,bytes.length,digest,...g.args,...bg.args,subject,sender,subject,sender,bytes.length,subject,sender,owner?30:150,bytes.length,owner?52428800:471859200).first();
  if(!inserted)await requireIntake();
  check(inserted,429,'limited');
  // No request may reuse this key. A failed write leaves durable reservation for GC.
  await live();await requireIntake();
  const obj=await bucket.put(key,bytes,{onlyIf:{etagDoesNotMatch:'*'},sha256:digest,httpMetadata:{contentType:'application/octet-stream',cacheControl:'private, no-store'},customMetadata:{attachmentId:data.id,digest,domain:owner?'owner':'regular'}});
  verifyObject(obj,reservation,owner);
  await live();
  await requireIntake();
  const ready=await stmt(`UPDATE dc_support_attachment SET state='ready' WHERE id=? AND state='reserved' AND expires>${clock} AND ${g.sql} AND ${bg.sql} AND ${intakeProof} RETURNING id`,data.id,...g.args,...bg.args).first();
  if(!ready)await requireIntake();
  check(ready,409,'stale');await live();return {id:data.id,ready:true};
 }
 if(action==='send'){
  shape(data,['scope','id','body','files','revision']);check(validId(data.id)&&Array.isArray(data.files)&&data.files.length>=1&&data.files.length<=3&&data.files.every(validId)&&new Set(data.files).size===data.files.length);
  check(sender==='member'?data.revision===null:Number.isSafeInteger(data.revision)&&data.revision>=0);
  const body=safeBody(data.body),files=JSON.stringify(data.files),fingerprint=await hash(enc.encode(JSON.stringify([body,data.files,data.revision])));
  const receipt=()=>stmt('SELECT fingerprint,message_id FROM dc_support_delivery WHERE id=? AND subject=? AND sender=? AND '+g.sql,data.id,subject,sender,...g.args).first();
  const prior=await receipt();
  if(prior){check(prior.fingerprint===fingerprint,409,'duplicate');await live();return {ok:true,messageId:prior.message_id,replayed:true}}
  await requireIntake();
  if(throttle){await throttle('support',60,3);await throttle('support-day',86400,20)}
  const revision=sender==='operator'?' AND EXISTS(SELECT 1 FROM dc_support_thread WHERE subject=? AND revision=?)':'';
  const args=sender==='operator'?[subject,data.revision]:[];
  const readyRows=(await stmt(`SELECT id,object_key,filename,mime,bytes,digest FROM dc_support_attachment WHERE subject=? AND sender=? AND state='ready' AND message_id IS NULL AND expires>${clock} AND id IN(SELECT value FROM json_each(?)) AND ${g.sql}`,subject,sender,files,...g.args).all()).results;
  if(readyRows.length!==data.files.length){const duplicate=await receipt();if(duplicate){check(duplicate.fingerprint===fingerprint,409,'duplicate');await live();return {ok:true,messageId:duplicate.message_id,replayed:true}}check(false,409,'stale')}
  for(const f of readyRows){verifyRow(f,owner);await live();verifyObject(await bucket.head(f.object_key),f,owner)}
  await live();
  const expected=JSON.stringify(readyRows.map(f=>[f.id,f.object_key,f.filename,f.mime,f.bytes,f.digest]));
  const out=await stmt(`INSERT INTO dc_support_delivery(id,subject,sender,fingerprint,body,created,files)
  SELECT ?,?,?,?,?,${clock},? WHERE ${g.sql} AND ${bg.sql}${revision} AND ${intakeProof}
  AND (SELECT count(*) FROM dc_support_attachment WHERE subject=? AND sender=? AND state='ready' AND message_id IS NULL AND expires>${clock} AND id IN(SELECT value FROM json_each(?)) AND EXISTS(SELECT 1 FROM json_each(?) x WHERE json_extract(x.value,'$[0]')=dc_support_attachment.id AND json_extract(x.value,'$[1]')=object_key AND json_extract(x.value,'$[2]')=filename AND json_extract(x.value,'$[3]')=mime AND json_extract(x.value,'$[4]')=bytes AND json_extract(x.value,'$[5]')=digest))=?
  AND (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender=? AND body=? AND created>${clock}-600)<2
  AND (?='operator' OR ((SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>${clock}-60)<3 AND (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>${clock}-86400)<20 AND (SELECT count(*) FROM dc_support_message WHERE sender='member' AND created>${clock}-86400)<?))
  ON CONFLICT(id) DO NOTHING RETURNING id`,data.id,subject,sender,fingerprint,body,files,...g.args,...bg.args,...args,subject,sender,files,expected,data.files.length,subject,sender,body,sender,subject,subject,owner?100:1000).first();
  const saved=await receipt();
  if(!saved){
   await live();await requireIntake();
   check(await stmt('SELECT 1 ok WHERE '+bg.sql,...bg.args).first(),403,'blocked');
   // Explicit rate diagnosis only if the same authorized sender presently hits a real configured threshold.
   const rate=await stmt(`SELECT 1 ok WHERE (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender=? AND body=? AND created>${clock}-600)>=2 OR (?='member' AND ((SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>${clock}-60)>=3 OR (SELECT count(*) FROM dc_support_message WHERE subject=? AND sender='member' AND created>${clock}-86400)>=20 OR (SELECT count(*) FROM dc_support_message WHERE sender='member' AND created>${clock}-86400)>=?))`,subject,sender,body,sender,subject,subject,owner?100:1000).first();
   if(rate)check(false,429,'limited');
   check(false,409,'stale');
  }
  check(saved.fingerprint===fingerprint,409,'duplicate');await live();
  return {ok:true,messageId:saved.message_id,replayed:!out};
 }
 if(action==='list'){
  shape(data,['scope','ids']);check(Array.isArray(data.ids)&&data.ids.length<=50&&data.ids.every(x=>Number.isSafeInteger(x)&&x>0)&&new Set(data.ids).size===data.ids.length);
  const rows=await stmt(`SELECT f.id,f.message_id,f.object_key,f.digest,f.sender,CASE WHEN f.state='attached' AND f.expires>${clock} THEN f.filename ELSE NULL END filename,
   CASE WHEN f.state='attached' AND f.expires>${clock} THEN f.mime ELSE NULL END mime,
   CASE WHEN f.state='attached' AND f.expires>${clock} THEN f.bytes ELSE NULL END bytes,f.expires,
   CASE WHEN f.state='attached' AND f.expires>${clock} THEN 0 ELSE 1 END expired
   FROM dc_support_attachment f JOIN dc_support_message m ON m.id=f.message_id AND m.subject=f.subject AND m.sender=f.sender
   WHERE f.subject=? AND f.message_id IN(SELECT value FROM json_each(?)) AND ${g.sql} ORDER BY f.message_id,f.id`,subject,JSON.stringify(data.ids),...g.args).all();
  for(const f of rows.results){check(validKey(f.object_key,owner),503,'closed');if(!f.expired)verifyRow(f,owner)}
  const intake=await intakeReady();await live();return {intakeReady:intake,attachments:rows.results.map(({object_key,digest,sender,...publicFields})=>publicFields)};
 }
 check(action==='download',404,'missing');shape(data,['scope','id']);check(validId(data.id));
 if(throttle)await throttle('support-download',60,12);
 const select=()=>stmt(`SELECT f.id,f.object_key,f.filename,f.mime,f.bytes,f.digest,f.message_id,f.sender FROM dc_support_attachment f JOIN dc_support_message m ON m.id=f.message_id AND m.subject=f.subject AND m.sender=f.sender WHERE f.id=? AND f.subject=? AND f.state='attached' AND f.expires>${clock} AND ${g.sql}`,data.id,subject,...g.args).first();
 const file=await select();check(file,404,'missing');verifyRow(file,owner);
 await live();const object=await bucket.get(file.object_key);verifyObject(object,file,owner);await live();
 const binary=await object.arrayBuffer();check(binary.byteLength===file.bytes&&await hash(binary)===file.digest,503,'closed');
 validateAttachment(file.mime,file.filename,new Uint8Array(binary));
 await live();const again=await select();check(sameRow(file,again),403,'access');
 // Recheck external operator authorization, then selected row again using database clock.
 // No await involving file bytes or another external service follows the final SQL.
 await live();check(sameRow(file,await select()),403,'access');
 const h=new Headers(headers);h.set('Content-Type','application/octet-stream');h.set('Content-Disposition',"attachment; filename=\"attachment."+fmt[file.mime]+"\"; filename*=UTF-8''"+encodeURIComponent(file.filename).replace(/['()*]/g,x=>'%'+x.charCodeAt(0).toString(16)));
 h.set('Cache-Control','private, no-store');h.set('X-Content-Type-Options','nosniff');h.set('X-Download-Options','noopen');
 return new Response(binary,{headers:h});
}
export function memberAttachment(c,row,route,data,env,headers){return attachmentAction({db:c.db,env,owner:c.ownerScope===true,subject:row.subject,sender:'member',g:sessionGuard(c,row),action:route.slice('/support-attachment-'.length),data,headers,throttle:(...args)=>c.throttle(row.subject,...args)})}
export async function operatorAttachment(request,env,headers,data,reauthorize){
 check(typeof reauthorize==='function',403,'access');
 check(env.ADMIN_SUPPORT_WRITE_ENABLED==='1'||!['upload','send'].includes(data.action),403,'access');
 shape(data,['number','action','payload']);check(/^[0-9A-F]{10}$/.test(data.number)&&['upload','send','list','download'].includes(data.action));
 const db=env.MEMBERS,owner=['0000000000','FFFFFFFFFF'].includes(data.number);
 await domain(db,owner);
 const row=await db.prepare('SELECT n.subject,n.kind FROM dc_number n JOIN dc_support_thread t USING(subject) JOIN dc_account a USING(subject) WHERE n.code=? AND a.closed_at IS NULL').bind(data.number).first();check(row,404,'missing');
 return attachmentAction({db,env,owner,subject:row.subject,sender:'operator',g:operatorGuard(row.subject,data.number,row.kind),action:data.action,data:data.payload,headers,reauthorize});
}
const gcBackoff=attempt=>attempt>=8?86400:Math.min(21600,600*2**Math.max(0,attempt-1));
const gcLease=()=>crypto.randomUUID().replaceAll('-','');
// Both healthy and failing work receive finite independent slots. No permanent
// abandon: at eight attempts a record remains visible and retries once per day.
async function fairDue(stmt,table,where,order,now,maximum,freshSlots){
 const get=(kind,lim)=>stmt(`SELECT * FROM ${table} WHERE (${where}) AND gc_next<=? AND gc_attempts${kind}0 ORDER BY ${order} LIMIT ?`,now,now,lim).all();
 const fresh=(await get('=',freshSlots)).results;
 const retry=(await get('>',maximum-fresh.length)).results;
 if(fresh.length+retry.length<maximum&&fresh.length===freshSlots){
  // The fresh reserve was filled; retries left space. Fetch only the bounded extra.
  const more=(await get('=',maximum-retry.length)).results;
  return [...more,...retry];
 }
 return [...fresh,...retry];
}
export async function collectSupportTemp(env,now,owner=false){
 if(env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED!=='1')return {off:true};
 const db=env.MEMBERS,bucket=env.MEMBER_SUPPORT_TEMP_BUCKET;check(bucket,503,'closed');await domain(db,owner);
 const stmt=(q,...a)=>db.prepare(q).bind(...a);
 const started=await stmt(`UPDATE dc_support_temp_sweep SET last_checked=?,last_failures=NULL,last_due=NULL,last_retrying=NULL,last_persistent=NULL,last_orphan_due=NULL
  WHERE id=1 AND (last_checked IS NULL OR last_checked<? OR (last_checked=? AND last_failures IS NOT NULL)) RETURNING id`,now,now,now).first();
 if(!started){check((await stmt('SELECT 1 ok FROM dc_support_temp_sweep WHERE id=1').first())?.ok===1,503,'cleanup');return {skipped:true};}
 const rowDue="(state='deleting' OR (state IN('reserved','ready','attached') AND expires<=?))";
 const due=await fairDue(stmt,'dc_support_attachment',rowDue,'expires,id',now,12,8);
 let failures=0,deleted=0;
 for(const row of due){
  const lease=gcLease();
  // CAS plus a bounded lease: concurrent maintenance cannot process the same row.
  // The deadline uses the scheduled wall time; never reactivate a deleting row.
  const marked=await stmt(`UPDATE dc_support_attachment SET state='deleting',gc_attempts=min(gc_attempts+1,8),gc_next=?,gc_lease=?,gc_last=?
   WHERE id=? AND object_key=? AND gc_attempts=? AND gc_next<=? AND ${rowDue} RETURNING gc_attempts`,now+gcBackoff(Math.min(8,row.gc_attempts+1)),lease,now,row.id,row.object_key,row.gc_attempts,now,now).first();
  if(!marked)continue;
  try{
   if(!validKey(row.object_key,owner))throw Error('key scope');
   await bucket.delete(row.object_key);
   if(await bucket.head(row.object_key))throw Error('delete not confirmed');
   const finished=await stmt("UPDATE dc_support_attachment SET state='expired',filename='',digest='',deleted_at=?,gc_next=0,gc_lease=NULL WHERE id=? AND object_key=? AND state='deleting' AND gc_lease=? RETURNING id",now,row.id,row.object_key,lease).first();
   if(finished)deleted++;
  }catch{
   failures++;
   await stmt("UPDATE dc_support_attachment SET gc_next=?,gc_lease=NULL WHERE id=? AND object_key=? AND state='deleting' AND gc_lease=?",now+gcBackoff(marked.gc_attempts),row.id,row.object_key,lease).run();
  }
 }
 if(typeof bucket.list!=='function')throw Error('temporary object enumeration unavailable');
 const ownPrefix=prefix(owner);
 try{
  const state=await stmt('SELECT cursor FROM dc_support_temp_sweep WHERE id=1').first(),page=await bucket.list({prefix:ownPrefix,limit:24,...(state.cursor?{cursor:state.cursor}:{})});
  for(const o of page.objects){
   if(!validKey(o.key,owner)||!(o.uploaded instanceof Date)||o.uploaded.getTime()>=(now-3600)*1000)continue;
   // An attached/reserved/deleting DB row belongs to the authoritative queue.
   // Only expired or missing rows may enter durable orphan GC. Never reset old backoff.
   await stmt(`INSERT INTO dc_support_orphan_gc(object_key,created)
    SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM dc_support_attachment WHERE object_key=? AND state<>'expired')
    ON CONFLICT(object_key) DO NOTHING`,o.key,now,o.key).run();
  }
  if(page.truncated&&!page.cursor)throw Error('invalid list');
  await stmt('UPDATE dc_support_temp_sweep SET cursor=? WHERE id=1',page.truncated?page.cursor:'').run();
 }catch{failures++}
 // Orphans have a separate small fixed budget so neither queue can starve the other.
 const orphanDue=await fairDue(stmt,'dc_support_orphan_gc','created<=?','created,object_key',now,4,2);
 for(const row of orphanDue){
  const lease=gcLease();
  const marked=await stmt(`UPDATE dc_support_orphan_gc SET gc_attempts=min(gc_attempts+1,8),gc_next=?,gc_lease=?,gc_last=?
   WHERE object_key=? AND gc_attempts=? AND gc_next<=? RETURNING gc_attempts`,now+gcBackoff(Math.min(8,row.gc_attempts+1)),lease,now,row.object_key,row.gc_attempts,now).first();
  if(!marked)continue;
  try{
   if(!validKey(row.object_key,owner))throw Error('key scope');
   const current=await stmt("SELECT 1 ok FROM dc_support_attachment WHERE object_key=? AND state<>'expired'",row.object_key).first();
   if(current){await stmt('DELETE FROM dc_support_orphan_gc WHERE object_key=? AND gc_lease=?',row.object_key,lease).run();continue}
   await bucket.delete(row.object_key);
   if(await bucket.head(row.object_key))throw Error('late object');
   await stmt('DELETE FROM dc_support_orphan_gc WHERE object_key=? AND gc_lease=?',row.object_key,lease).run();deleted++;
  }catch{
   failures++;
   await stmt('UPDATE dc_support_orphan_gc SET gc_next=?,gc_lease=NULL WHERE object_key=? AND gc_lease=?',now+gcBackoff(marked.gc_attempts),row.object_key,lease).run();
  }
 }
 // Only detached expired rows after actual absence; attached expiry label retains message linkage.
 await stmt("DELETE FROM dc_support_attachment WHERE id IN(SELECT id FROM dc_support_attachment WHERE state='expired' AND message_id IS NULL AND deleted_at<=? LIMIT 24)",now-86400).run();
 const remaining=await stmt(`SELECT count(*) n,coalesce(sum(gc_attempts>0),0) retrying,coalesce(sum(gc_attempts=8),0) persistent FROM dc_support_attachment WHERE ${rowDue}`,now).first();
 const orphans=await stmt('SELECT count(*) n,coalesce(sum(gc_attempts>0),0) retrying,coalesce(sum(gc_attempts=8),0) persistent FROM dc_support_orphan_gc').first();
 // Unrecovered records remain visible even on a run with no currently due retries.
 const totalDue=remaining.n+orphans.n,retrying=remaining.retrying+orphans.retrying,persistent=remaining.persistent+orphans.persistent;
 await stmt('UPDATE dc_support_temp_sweep SET last_checked=?,last_failures=?,last_due=?,last_retrying=?,last_persistent=?,last_orphan_due=? WHERE id=1 AND last_checked=? AND last_failures IS NULL',now,failures,totalDue,retrying,persistent,orphans.n,now).run();
 return {deleted,failures,remaining:totalDue,retrying,persistent,orphans:orphans.n};
}

export async function operatorAttachmentStatus(env){
 check(env.MEMBER_SUPPORT_ATTACHMENTS_ENABLED==='1'&&env.MEMBER_SUPPORT_TEMP_BUCKET,503,'closed');
 const statuses=[];
 for(const [db,owner] of [[env.MEMBERS,false],[env.OWNER_MEMBERS,true]]){
  await domain(db,owner);
  const state=await db.prepare('SELECT last_checked checked,last_failures failures,last_due due,last_retrying retrying,last_persistent persistentFailures,last_orphan_due orphanDue FROM dc_support_temp_sweep WHERE id=1').first();
  const stats=await db.prepare(`SELECT count(*) objects,coalesce(sum(bytes),0) bytes FROM dc_support_attachment WHERE state<>'expired'`).first();
  check(state&&Number.isSafeInteger(stats?.objects)&&Number.isSafeInteger(stats?.bytes),503,'closed');
  statuses.push({scope:owner?'owner':'regular',...state,...stats,cap:owner?52428800:471859200});
 }return {cleanupEnabled:env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED==='1',stores:statuses};
}
