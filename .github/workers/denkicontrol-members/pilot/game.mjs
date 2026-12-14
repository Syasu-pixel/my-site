import {check,shape} from '../auth.mjs';
import {capture,comboBoard} from '../evidence.mjs';
const eligible="a.state='active' AND a.closed_at IS NULL AND a.until_at<=unixepoch() AND json_extract(p.details,'$.name')<>''";
async function standings(c,row){
 const {results}=await c.stmt(`WITH ranked AS (
   SELECT b.subject,score,received_ms,json_extract(p.details,'$.name') nickname,
    rank() OVER(ORDER BY score DESC) place,row_number() OVER(ORDER BY score DESC,received_ms,b.subject) pos
   FROM dc_best b JOIN dc_profile p USING(subject) JOIN dc_account a USING(subject)
   WHERE board=? AND ${eligible})
   SELECT score,nickname,place,subject=? mine FROM ranked WHERE pos<=10 OR subject=? ORDER BY pos`,
   comboBoard,row.subject,row.subject).all();
 return {results};
}
export async function gameAction(c,row,route,data){
 check(row.kind==='regular',403,'access');
 const now=Date.now();
 if(route==='/game/top'){
  shape(data,['scope']);await c.throttle(row.subject,'top',60,30);
  return standings(c,row);
 }
 if(route==='/game/start'){
  shape(data,['scope']);await c.throttle(row.subject,'start',60,12);
  const token=crypto.randomUUID(),seed=crypto.getRandomValues(new Uint32Array(1))[0];
  const result=await c.stmt(`INSERT INTO dc_line_run(subject,scope,id,seed,started)
   SELECT a.subject,?,?,?,? FROM dc_account a JOIN dc_profile p USING(subject)
   WHERE a.subject=? AND ${eligible}
   ON CONFLICT(subject) DO UPDATE SET scope=excluded.scope,id=excluded.id,seed=excluded.seed,started=excluded.started
   RETURNING id`,row.scope,token,seed,now,row.subject).first();
  check(result,403,'access');
  const best=await c.stmt('SELECT score FROM dc_best WHERE board=? AND subject=?',comboBoard,row.subject).first();
  return {token,seed,best:best?.score||0};
 }
 check(route==='/game/finish',404,'missing');
 shape(data,['scope','token','score','events']);
 check(typeof data.token==='string'&&data.token.length===36);
 const run=await c.stmt(`DELETE FROM dc_line_run WHERE id=? AND subject=? AND scope=? AND started<=?
  RETURNING seed,started`,data.token,row.subject,row.scope,now-60000).first();
 check(run&&now-run.started<=1800000,409,'stale');
 const {events,score}=data;
 check(Array.isArray(events)&&events.length<=1200);
 // Dense repeated bursts are reviewed, never an account sanction.
 const risk=events.some((e,i)=>i>=9&&Array.isArray(e)&&e[0]-events[i-9]?.[0]<600)?'review':'clear';
 const status=await capture(c.db,{id:data.token,subject:row.subject,seed:run.seed,startedMs:run.started,receivedMs:now,risk},{events,score},2);
 check(status!=='invalid');
 return {status,...await standings(c,row)};
}
