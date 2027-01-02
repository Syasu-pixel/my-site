import {commentStoreDomain} from './comment-bridge.mjs';
import {LIMITS} from './comment-admission.mjs';
import {commentRetryReady} from './comment-authoritative.mjs';
// Called only from existing verified adminMembers role gate. Aggregates only: no
// number, subject, actor, body, token, request ID or exception text.
export async function commentDeliverySummary(env){
 const read=async(db,namespace)=>{
  try{
   if(!db||!await commentStoreDomain(db,namespace))return {state:'unavailable'};
   const table=await db.prepare("SELECT 1 present FROM sqlite_schema WHERE type='table' AND name='dc_member_comment_admission_v3'").first();if(!table)return {state:'unavailable'};
   const r=await db.prepare(`SELECT count(*) FILTER(WHERE projected=0) AS queued,
    count(*) FILTER(WHERE projected=0 AND next_attempt<=unixepoch() AND attempts<?) AS due,
    count(*) FILTER(WHERE projected=3) AS held,
    count(*) FILTER(WHERE projected=2) AS rejected,
    count(*) FILTER(WHERE last_failure IS NOT NULL AND projected IN(0,3)) AS failed,
    count(*) FILTER(WHERE accepted_at>=((CAST((unixepoch()+32400)/86400 AS INTEGER)*86400)-32400)) AS today,
    max(last_attempt) AS lastAttempt,max(last_success) AS lastSuccess,
    min(accepted_at) FILTER(WHERE projected IN(0,3)) AS oldestAccepted,
    min(next_attempt) FILTER(WHERE projected=0) AS nextAttempt
   FROM dc_member_comment_admission_v3`).bind(LIMITS.maxAttempts).first();
   if(!r||!['queued','due','held','rejected','failed','today'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))return {state:'unavailable'};
   for(const k of ['lastAttempt','lastSuccess','oldestAccepted','nextAttempt'])if(r[k]!==null&&(!Number.isSafeInteger(r[k])||r[k]<0))return {state:'unavailable'};
   const sweep=await db.prepare('SELECT checked_at,failures FROM dc_member_comment_delivery_sweep_v1 WHERE id=1').first();
   return {state:'ready',...r,sweepChecked:sweep?.checked_at??null,sweepFailures:sweep?.failures??null,sweepHealthy:await commentRetryReady(db,env),dayLimit:namespace==='regular'?LIMITS.regularDay:LIMITS.ownerDay,queueLimit:namespace==='regular'?LIMITS.regularQueued:LIMITS.ownerQueued};
  }catch{return {state:'unavailable'}}
 };
 const regular=await read(env.MEMBERS,'regular');
 const owners=env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MEMBERS&&env.OWNER_MEMBERS!==env.MEMBERS?await read(env.OWNER_MEMBERS,'owner'):{state:'unavailable'};
 return {regular,owners,checkedAt:Math.floor(Date.now()/1000)};
}
