import {commentStoreDomain} from './comment-bridge.mjs';
import {actorFor,sign,verify,exact,shaRE,uuid4} from './comment-protocol.mjs';
import {RETIRE,keyOK,markerFor,requestSigning,responseSigning} from './comment-retire-protocol.mjs';
// Reuses existing regular-member maintenance invocation; no new cron, account access or mail.
export async function retireLinkedMembers(env,now,fetcher=fetch){
 if(env.MODE!=='invitation'||env.OWNER_SCOPE===true||env.PILOT_RETIRE_ENABLED!=='1'||env.MEMBER_COMMENT_RETIRE_READY!=='1'||!keyOK(env)||!shaRE.test(env.MEMBER_COMMENT_ACTOR_KEY??''))throw Error('comment retirement unavailable');
 const db=env.MEMBERS,st=(sql,...args)=>db.prepare(sql).bind(...args);
 if(!await commentStoreDomain(db,'regular'))throw Error('retirement domain');
 if((await st('SELECT enabled FROM dc_comment_retire_policy_v3 WHERE id=1').first())?.enabled!==1)throw Error('retirement protection missing');
 const due=await st(`SELECT a.subject,a.closed_at,n.code FROM dc_account a JOIN dc_number n USING(subject)
 WHERE n.kind='regular' AND a.closed_at IS NOT NULL AND a.closed_at<=? AND a.closed_at<=unixepoch()-2592000
 ORDER BY a.closed_at,a.subject LIMIT 20`,now-2592000).all();
 let retired=0,failed=0;
 for(const r of due.results){
  try{
   await st(`INSERT INTO dc_comment_retire_outbox_v3(subject,closed_at,job_id,state)
    SELECT a.subject,a.closed_at,?,'queued' FROM dc_account a JOIN dc_number n USING(subject)
    WHERE a.subject=? AND a.closed_at=? AND a.closed_at<=unixepoch()-2592000 AND n.kind='regular' AND n.code=?
    ON CONFLICT(subject) DO NOTHING`,crypto.randomUUID(),r.subject,r.closed_at,r.code).run();
   const row=await st(`SELECT o.job_id,o.state,o.marker FROM dc_comment_retire_outbox_v3 o JOIN dc_account a USING(subject) JOIN dc_number n USING(subject)
     WHERE o.subject=? AND o.closed_at=? AND a.closed_at=o.closed_at AND a.closed_at<=unixepoch()-2592000 AND n.kind='regular' AND n.code=?`,r.subject,r.closed_at,r.code).first();
   if(!row||!uuid4.test(row.job_id))throw Error('retirement state changed');
   const actor=await actorFor(env.MEMBER_COMMENT_ACTOR_KEY,'regular',r.subject),marker=await markerFor(env.MEMBER_COMMENT_RETIRE_KEY,actor,r.code);
   if(row.state==='queued'){
    const issued=Math.floor(Date.now()/1000),payload={version:3,aud:RETIRE,jobId:row.job_id,actor,number:r.code,closedAt:r.closed_at,issued,expires:issued+15};
    const body=JSON.stringify(payload),signature=await sign(env.MEMBER_COMMENT_RETIRE_KEY,requestSigning(body));
    const response=await fetcher(RETIRE,{method:'POST',headers:{'Content-Type':'application/json','X-DC-Retirement-Signature':signature},body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw Error('retirement peer unavailable');
    const raw=await response.text();if(raw.length>1024||!await verify(env.MEMBER_COMMENT_RETIRE_KEY,responseSigning(raw),response.headers.get('X-DC-Retirement-Ack')))throw Error('invalid retirement proof');
    const ack=JSON.parse(raw);if(!exact(ack,['version','jobId','marker','complete'])||ack.version!==3||ack.jobId!==row.job_id||ack.marker!==marker||ack.complete!==true)throw Error('invalid retirement proof');
    // Acknowledgement and durable opaque marker must coexist before account delete.
    await db.batch([
     st(`INSERT INTO dc_comment_retire_marker_v3(marker,job_id,completed_ms) VALUES(?,?,?) ON CONFLICT(marker) DO NOTHING`,marker,row.job_id,Date.now()),
     st(`UPDATE dc_comment_retire_outbox_v3 SET state='confirmed',marker=? WHERE subject=? AND closed_at=? AND job_id=? AND state='queued'
       AND EXISTS(SELECT 1 FROM dc_comment_retire_marker_v3 WHERE marker=? AND job_id=?)`,marker,r.subject,r.closed_at,row.job_id,marker,row.job_id)
    ]);
   }else if(row.state!=='confirmed'||row.marker!==marker)throw Error('invalid retirement state');
   // Existing BEFORE DELETE guard and retirement/notification triggers remain in control.
   const removed=await st(`DELETE FROM dc_account WHERE subject=? AND closed_at=? AND closed_at<=unixepoch()-2592000
     AND EXISTS(SELECT 1 FROM dc_comment_retire_outbox_v3 o JOIN dc_comment_retire_marker_v3 m USING(marker,job_id)
     WHERE o.subject=dc_account.subject AND o.closed_at=dc_account.closed_at AND o.job_id=? AND o.marker=? AND o.state='confirmed') RETURNING 1 AS removed`,r.subject,r.closed_at,row.job_id,marker).all();
   if(removed.results?.length!==1)throw Error('retirement not finalized');retired++;
  }catch{failed++;}
 }
 // Only aggregate state; no subject or number logged.
 return {retired,failed};
}
