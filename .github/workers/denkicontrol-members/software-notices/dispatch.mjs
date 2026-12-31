import {eligibleDelivery} from './queue.mjs';
import {openAddress,reserveMessage} from '../release/notice.mjs';
import {qualified} from './qualified-data.mjs';
const enc=new TextEncoder(),hex=x=>Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,'0')).join('');
async function tokenKey(env){
 const s=env.SOFTWARE_UNSUBSCRIBE_KEY;
 if(!/^[a-f0-9]{64}$/.test(s)||[env.SOFTWARE_AUDIT_KEY,env.NOTICE_KEY,env.MEMBER_KEY,env.PILOT_BACKUP_KEY].includes(s))throw Error('unsubscribe key');
 return crypto.subtle.importKey('raw',Uint8Array.from(s.match(/../g),x=>parseInt(x,16)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function tokenFor(env,id){
 if(!/^[a-f0-9]{32}$/.test(id))throw Error('delivery id');
 const prefix=env.OWNER_SCOPE===true?'owner.':'';
 return prefix+id+'.'+hex(await crypto.subtle.sign('HMAC',await tokenKey(env),enc.encode('software-optout-v1:'+prefix+id)));
}
export async function unsubscribe(env,token){
 const owner=env.OWNER_SCOPE===true;
 const m=typeof token==='string'&&token.match(owner?/^owner\.([a-f0-9]{32})\.([a-f0-9]{64})$/:/^([a-f0-9]{32})\.([a-f0-9]{64})$/);
 if(!m||!await crypto.subtle.verify('HMAC',await tokenKey(env),Uint8Array.from(m[2].match(/../g),x=>parseInt(x,16)),enc.encode('software-optout-v1:'+(owner?'owner.':'')+m[1])))return false;
 const db=env.MEMBERS,row=await db.prepare('SELECT subject,product FROM dc_software_delivery WHERE id=? AND status IN(\'sent\',\'pending\',\'cancelled\')').bind(m[1]).first();
 if(!row||!Object.hasOwn(qualified,row.product))return false;
 // Product key is allowlisted, never injected into the JSON path or a query.
 const path='$.software.'+row.product+'.notify';
 await db.batch([
  db.prepare(`UPDATE dc_profile SET details=json_set(details,?,json('false')),revision=revision+1
    WHERE subject=? AND json_type(details,?)='true'`).bind(path,row.subject,path),
  db.prepare("UPDATE dc_software_delivery SET status='cancelled' WHERE subject=? AND product=? AND status='pending'").bind(row.subject,row.product),
  db.prepare("UPDATE dc_software_owner_test SET status='unsubscribed' WHERE id=? AND status='sent'").bind(m[1])
 ]);
 return true;
}
export async function message(env,row,lang,name){
 const token=await tokenFor(env,row.id),base=env.MEMBER_ORIGIN;
 if(base!=='https://members.denkicontrol.com')throw Error('origin');
 const url=base+'/software-unsubscribe?token='+token;
 const en=lang==='en';
 return {
  subject:en?'Denki Control | Software update: '+name:'電気コントロール｜ソフト更新：'+name,
  text:en?name+' has a newer version available: '+row.version+'\nOfficial update information: '+row.source+'\nManage your software: '+base+'/en/mypage/\nStop update emails for this software: '+url:name+' の登録バージョンより新しいバージョン '+row.version+' が公開されています。\n公式更新情報：'+row.source+'\nソフト管理：'+base+'/mypage/\nこのソフトのメール通知を解除：'+url,
  headers:{'List-Unsubscribe':'<'+url+'>'}
 };
}
export async function dispatchSoftware(env,now,transport=fetch){
 if(env.SOFTWARE_NOTICES_ENABLED!=='1'||env.SOFTWARE_MAIL_ENABLED!=='1')return {sent:0};
 const db=env.MEMBERS,quota=env.SHARED_CATALOG_DB||db;
 async function currentSnapshot(){
  if(quota===db)return true;
  const [a,b]=await Promise.all([db.prepare('SELECT stamp,digest FROM dc_software_snapshot WHERE id=1').first(),quota.prepare('SELECT stamp,digest FROM dc_software_snapshot WHERE id=1').first()]);
  return !!a&&a.stamp===b?.stamp&&a.digest===b?.digest;
 }
 let sent=0;
 // Provider idempotency keys are time-bounded; no retry beyond the 24h window.
 await db.prepare("UPDATE dc_software_delivery SET status='cancelled' WHERE status='pending' AND (created<=? OR attempts>=6)").bind(now-82800).run();
 for(let i=0;i<5;i++){
  const row=await db.prepare(`UPDATE dc_software_delivery SET retry=?,attempts=attempts+1 WHERE id=(
  SELECT id FROM dc_software_delivery WHERE status='pending' AND retry<=? AND attempts<6 ORDER BY created,id LIMIT 1)
  RETURNING *`).bind(now+1200,now).first();
  if(!row)break;
  if(!await currentSnapshot())break;
  const current=await eligibleDelivery(db,row,now);
  if(!current){
   await db.prepare("UPDATE dc_software_delivery SET status='cancelled' WHERE id=? AND status='pending'").bind(row.id).run();continue;
  }
  const to=await openAddress(env,current.box);
  const date=new Date(now*1000).toISOString().slice(0,10);
  const body=await message(env,row,current.lang,current.name);
  if(!await reserveMessage(quota,date,true)){
   await db.prepare("UPDATE dc_software_delivery SET retry=?,attempts=attempts-1 WHERE id=? AND status='pending'").bind(now+3600,row.id).run();break;
  }
  // Recheck the member's preference and release after quota reservation.
  if(!await currentSnapshot())break;
  if(!await eligibleDelivery(db,row,now)){
   await db.prepare("UPDATE dc_software_delivery SET status='cancelled' WHERE id=? AND status='pending'").bind(row.id).run();continue;
  }
  try{
   const response=await transport('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'software-'+row.id},
    body:JSON.stringify({from:env.MAIL_FROM,to:[to],...body})});
   if(!response.ok||!(await response.json()).id)continue;
   await db.batch([
    db.prepare("UPDATE dc_software_delivery SET status='sent' WHERE id=? AND status='pending'").bind(row.id),
    ...(quota===db?[db.prepare('UPDATE dc_meter SET sent=sent+1 WHERE day=?').bind(date)]:[])
   ]);if(quota!==db)await quota.prepare('UPDATE dc_meter SET sent=sent+1 WHERE day=?').bind(date).run();sent++;
  }catch{}
 }
 return {sent};
}
