// Explicit single-recipient production acceptance. No fabricated release data and no global queue.
import {check,shape,email} from '../auth.mjs';
import {openAddress,reserveMessage} from '../release/notice.mjs';
import {needsUpdate,releaseKey} from './snapshot.mjs';
import {eligibleDelivery} from './queue.mjs';
import {message} from './dispatch.mjs';
export async function ownerSoftwareTest(c,row,data,env,transport=fetch){
 shape(data,['scope','product']);
 check(env.SOFTWARE_OWNER_TEST_ENABLED==='1'&&env.PUBLIC_SIGNUP==='0'&&env.SOFTWARE_MAIL_ENABLED!=='1'&&env.SOFTWARE_NOTICES_ENABLED!=='1',403,'closed');
 const {stmt,now}=c,subject=row.subject,id=data.product;
 check(typeof id==='string'&&id.length<=64&&email(env.CHECK_ADDRESS),403,'access');
 const p=await stmt(`SELECT p.details,d.box,d.lang,s.payload,s.stamp FROM dc_profile p JOIN dc_account a USING(subject)
 JOIN dc_address d USING(subject) CROSS JOIN dc_software_snapshot s JOIN dc_gate g ON g.id=1 AND g.opened=0
 WHERE p.subject=? AND a.closed_at IS NULL AND a.until_at<=? AND s.id=1 AND EXISTS(
 SELECT 1 FROM dc_session WHERE subject=p.subject AND scope=? AND session_key=? AND expires>?)`,subject,now,row.scope,c.sessionKey,now).first();
 check(p&&email(await openAddress(env,p.box))===email(env.CHECK_ADDRESS),403,'access');
 check(p.stamp>=now-86400&&p.stamp<=now+60,409,'audit');
 const r=JSON.parse(p.payload)[id];check(needsUpdate(id,r,JSON.parse(p.details).software?.[id],now),409,'no-update');
 const release=releaseKey(r);
 // Reserve exactly one lifetime acceptance test total, even if the UI is clicked again or the operator changes product.
 const attempt=await stmt(`INSERT INTO dc_software_owner_test(subject,product,version,created)
 SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM dc_software_owner_test)
 RETURNING id`,subject,id,r.version,now).first();
 check(attempt,409,'already-tested');
 const testId=attempt.id;
 try{
  const out=await stmt(`INSERT INTO dc_software_delivery(id,subject,product,release_key,version,source,adapter,created,retry,attempts)
  SELECT ?,?,?,?,?,?,?,?,?,1 WHERE EXISTS(SELECT 1 FROM dc_profile WHERE subject=? AND details=?)
  AND EXISTS(SELECT 1 FROM dc_gate WHERE id=1 AND opened=0) RETURNING *`,testId,subject,id,release,r.version,r.source,r.adapter,now,now+86400,subject,p.details).first();
  check(out,409,'stale');
  const verified=await eligibleDelivery(c.db,out,now);
  check(verified&&email(await openAddress(env,verified.box))===email(env.CHECK_ADDRESS),403,'access');
  const date=new Date(now*1000).toISOString().slice(0,10);
  const body=await message(env,out,verified.lang,verified.name);
  check(await reserveMessage(c.db,date,true),429,'mail-limit');
  const response=await transport('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
   headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'software-'+testId},
   body:JSON.stringify({from:env.MAIL_FROM,to:[email(env.CHECK_ADDRESS)],...body})});
  check(response.ok&&(await response.json()).id,503,'mail');
  await c.db.batch([stmt("UPDATE dc_software_delivery SET status='sent' WHERE id=? AND status='pending'",testId),stmt("UPDATE dc_software_owner_test SET status='sent' WHERE id=?",testId),stmt("UPDATE dc_meter SET sent=sent+1 WHERE day=?",date)]);
  return {accepted:true};
 }catch(error){
  await c.db.batch([stmt("UPDATE dc_software_delivery SET status='cancelled' WHERE id=? AND status='pending'",testId),stmt("UPDATE dc_software_owner_test SET status='failed' WHERE id=? AND status='pending'",testId)]);
  throw error;
 }
}
