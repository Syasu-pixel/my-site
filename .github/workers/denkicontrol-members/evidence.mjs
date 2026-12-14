import * as legacy from './pilot/shift-v1.mjs';
import * as current from './pilot/shift-v2.mjs';
export const comboBoard='shiwake-line/60s/v2';
const board='shiwake-line/60s/v1',day=86400000;
const validKey=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const eligible=`a.state='active' AND a.closed_at IS NULL AND a.until_at<=unixepoch()
  AND json_extract(p.details,'$.name')<>''`;
// Internal only. The authenticated game server must bind run ID, seed, subject,
// start/finish and risk to a completed, single-use competitive run. Never spread client fields here.
export async function capture(db,{subject,id,seed,startedMs,receivedMs,risk},entry,version=1){
 if(version!==1&&version!==2)return 'invalid';
 const board=version===2?comboBoard:'shiwake-line/60s/v1';
 const {verify}=version===2?current:legacy;
 if(typeof subject!=='string'||!subject||!validKey(id)||!Number.isInteger(seed)||seed<0||seed>4294967295||
    !Number.isSafeInteger(startedMs)||!Number.isSafeInteger(receivedMs)||startedMs<=0||
    receivedMs-startedMs<60000||!['clear','review'].includes(risk)||
    !entry||Object.keys(entry).sort().join()!=='events,score'||!Number.isSafeInteger(entry.score))return 'invalid';
 const {events,score}=entry;
 if(!Array.isArray(events)||events.length>1200||events.some(e=>!Array.isArray(e)||e.length!==2||
    !Number.isFinite(e[0])||!Number.isInteger(e[1])))return 'invalid';
 const result=verify(seed,events);
 if(!result||result.score!==score)return 'invalid';
 const payload=JSON.stringify(events);
 if(payload.length>32768)return 'invalid';
 const held=risk==='review';
 const row=await db.prepare(`INSERT INTO dc_proof(id,subject,board,score,received_ms,seed,events,state,reason,expires_ms)
  SELECT ?,a.subject,?,?,?,?,?,?,?,? + 86400000 * CASE WHEN ? THEN 180 WHEN
    (SELECT count(*) FROM dc_best b JOIN dc_account a USING(subject) JOIN dc_profile p USING(subject)
      WHERE b.board=? AND b.score>? AND ${eligible})<10 THEN 90 ELSE 30 END
  FROM dc_account a JOIN dc_profile p USING(subject)
  WHERE a.subject=? AND ${eligible}
    AND NOT EXISTS(SELECT 1 FROM dc_best WHERE board=? AND subject=a.subject AND score>=?)
    AND NOT EXISTS(SELECT 1 FROM dc_proof WHERE board=? AND subject=a.subject AND state='pending' AND score=? AND expires_ms>?)
  ON CONFLICT(id) DO NOTHING RETURNING state`).bind(id,board,score,receivedMs,seed,payload,
    held?'pending':'best',held?'review':'',receivedMs,+held,board,score,subject,board,score,board,score,receivedMs).first();
 return row?.state??'unchanged';
}
export async function inspect(db,id,now=Date.now()){
 if(!validKey(id))return null;
 const item=await db.prepare(`SELECT id,board,score,received_ms,seed,events,state,reason,expires_ms,decided_ms,n.code
  FROM dc_proof JOIN dc_number n USING(subject) WHERE id=? AND expires_ms>?`).bind(id,now).first();
 if(!item)return null;
 if(item.board!==board&&item.board!==comboBoard)return null;
 const {challenge,sort,verify}=item.board===comboBoard?current:legacy;
 const {events,seed,...summary}=item,inputs=JSON.parse(events),result=verify(seed,inputs);
 const run=challenge(seed),timeline=[];
 if(result)for(const [ms,lane] of inputs){
   const action=sort(run,lane,ms);
   timeline.push({ms,lane,points:action.earned||0,total:run.score});
 }
 return {...summary,result,consistent:result?.score===summary.score,timeline};
}
export async function flagProof(db,id,now=Date.now()){
 if(!validKey(id))return false;
 return !!await db.prepare(`UPDATE dc_proof SET state='pending',reason='report',expires_ms=?
  WHERE id=? AND state='best' AND expires_ms>? RETURNING id`).bind(now+180*day,id,now).first();
}
export async function decideProof(db,id,approve,now=Date.now()){
 if(typeof approve!=='boolean')return false;
 const proof=await inspect(db,id,now);
 if(!proof||proof.state!=='pending'||(approve&&!proof.consistent))return false;
 return !!await db.prepare(`UPDATE dc_proof SET state=?,decided_ms=?,expires_ms=?
   WHERE id=? AND state='pending' AND expires_ms>? AND EXISTS(
    SELECT 1 FROM dc_account a JOIN dc_profile p USING(subject) WHERE a.subject=dc_proof.subject AND ${eligible})
   RETURNING id`).bind(approve?'approved':'rejected',now,now+180*day,id,now).first();
}
export async function expireEvidence(db,now=Date.now()){
 return db.prepare('DELETE FROM dc_proof WHERE expires_ms<=?').bind(now).run();
}
