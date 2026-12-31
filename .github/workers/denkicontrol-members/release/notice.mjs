const utf=new TextEncoder();
async function key(env){
 const s=env.NOTICE_KEY;
 if(!/^[a-f0-9]{64}$/.test(s)||s===env.MEMBER_KEY||s===env.PILOT_BACKUP_KEY)throw Error('notice key');
 return crypto.subtle.importKey('raw',Uint8Array.from(s.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt','decrypt']);
}
function params(env,iv){return {name:'AES-GCM',iv,additionalData:utf.encode('member-contact-v1:'+env.MEMBER_ORIGIN)}}
export async function sealAddress(env,to){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt(params(env,iv),await key(env),utf.encode(to));
 return btoa(String.fromCharCode(...iv,...new Uint8Array(bytes)));
}
export async function openAddress(env,box){
 const bytes=Uint8Array.from(atob(box),c=>c.charCodeAt(0));
 return new TextDecoder().decode(await crypto.subtle.decrypt(params(env,bytes.slice(0,12)),await key(env),bytes.slice(12)));
}
function content(r){
 const en=r.lang==='en',date=r.deadline?new Date(r.deadline*1000).toISOString():'';
 const jp=date?new Date((r.deadline+32400)*1000).toISOString().slice(0,16).replace('T',' ')+'（日本時間）':'';
 const text=(en?{
  requested:'We received your account closure request. Sign in and cancel before '+date+' to keep your account.',
  cancelled:'Your account closure request was cancelled.',
  purged:'Your account was closed. Browser saves remain on your device. Encrypted copies may remain for up to 91 days.'
 }:{
  requested:'退会申請を受け付けました。取り消す場合は'+jp+'までに再ログインして、退会を取り消してください。',
  cancelled:'退会申請を取り消しました。',
  purged:'退会処理が完了しました。ブラウザ内のゲーム記録は残ります。暗号化したコピーは最長91日間残る場合があります。'
 })[r.kind];
 if(!text)throw Error('notice kind');
 return {subject:en?'Denki Control | Account closure':'電気コントロール｜退会手続きのお知らせ',text};
}
// Count attempts before transport, including retries. New signups stop earlier
// so returning members and closure notices can share the remaining allowance.
export async function reserveMessage(db,date,existing){
 return db.prepare(`INSERT INTO dc_meter(day,attempts) SELECT ?,1 WHERE
  (SELECT COALESCE(sum(attempts),0) FROM dc_meter WHERE day>=?)<?
  ON CONFLICT(day) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING day`)
  .bind(date,date.slice(0,8)+'01',existing?3000:2400,existing?100:80).first();
}
export async function dispatch(env,now,transport=fetch){
 const db=env.MEMBERS,k=await key(env);
 const expired=await db.prepare('DELETE FROM dc_delivery WHERE created<=? RETURNING id').bind(now-86400).all();
 let failed=expired.results.length;
 for(let i=0;i<10;i++){
  const row=await db.prepare(`UPDATE dc_delivery SET retry=?,attempts=attempts+1 WHERE id=(
   SELECT d.id FROM dc_delivery d WHERE retry<=? AND attempts<10 AND NOT EXISTS(
    SELECT 1 FROM dc_delivery older WHERE older.recipient=d.recipient AND older.rowid<d.rowid)
   ORDER BY d.rowid LIMIT 1) RETURNING *`).bind(now+600,now).first();
  if(!row)break;
  try{
   const bytes=Uint8Array.from(atob(row.box),c=>c.charCodeAt(0));
   const to=new TextDecoder().decode(await crypto.subtle.decrypt(params(env,bytes.slice(0,12)),k,bytes.slice(12)));
   const date=new Date(now*1000).toISOString().slice(0,10);
   if(!await reserveMessage(db,date,true)){
    // A budget wait is not a delivery failure. Keep the original receipt deadline.
    await db.prepare('UPDATE dc_delivery SET retry=?,attempts=attempts-1 WHERE id=? AND retry=?')
     .bind((Math.floor(now/86400)+1)*86400,row.id,now+600).run();
    throw Error('mail limit');
   }
   const response=await transport('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'closure-'+row.id},
    body:JSON.stringify({from:env.MAIL_FROM,to:[to],...content(row)})});
   if(!response.ok||!(await response.json()).id)throw Error('delivery');
   await db.batch([db.prepare('DELETE FROM dc_delivery WHERE id=?').bind(row.id),
    db.prepare('UPDATE dc_meter SET sent=sent+1 WHERE day=?').bind(date)]);
  }catch{failed++}
 }
 if(failed)throw Error('membership delivery incomplete');
}
