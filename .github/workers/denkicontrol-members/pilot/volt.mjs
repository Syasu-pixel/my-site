import {check,shape} from '../auth.mjs';
const eligible="a.state='active' AND a.closed_at IS NULL AND a.until_at<=unixepoch() AND json_extract(p.details,'$.name')<>''";
async function standings(c,subject,board){
 const {results}=await c.stmt(`WITH ranks AS (
 SELECT score,json_extract(p.details,'$.name') nickname,b.subject=? mine,
 rank() OVER(ORDER BY score DESC) place,row_number() OVER(ORDER BY score DESC,received_ms,b.subject) pos
 FROM dc_best b JOIN dc_profile p USING(subject) JOIN dc_account a USING(subject)
 WHERE board=? AND ${eligible}) SELECT nickname,score,mine,place FROM ranks WHERE pos<=10 OR mine ORDER BY pos`,subject,board).all();
 return {results};
}
export async function volt(c,row,route,data,engine){
 check(c.pilot&&engine?.REVISION===11&&row.kind==='regular',404,'missing');
 const {subject,scope}=row,now=Date.now();
 check(data.scope===scope,409,'changed');
 if(route==='/game/volt/finish'){
  shape(data,['scope','id','log','score']);
  const {id,log,score}=data;
  check(typeof id==='string'&&id.length===36&&Number.isSafeInteger(score)&&score>0);
  check(typeof log==='string'&&log.length>0&&log.length<=54000&&!/[^0-t]/.test(log));
  await c.throttle(subject,'voltfinish',60,6);
  const r=await c.stmt('DELETE FROM dc_volt_run WHERE id=? AND subject=? AND scope=? RETURNING *',id,subject,scope).first();
  check(r&&now>=r.started&&now-r.started<=7200000,409,'stale');
  if(r.mode===3)check(r.board.endsWith('/'+engine.dayJST()),409,'stale');
  const run=engine.replay(r.seed,r.mode,r.kit,0,log,r.arena);
  check(run?.complete&&!run.retired&&run.points===score&&run.ticks*1000<=((now-r.started)+500)*engine.FPS*r.speed,400,'invalid');
  const saved=await c.stmt(`INSERT INTO dc_best(board,subject,score,received_ms)
   SELECT ?,a.subject,?,? FROM dc_account a JOIN dc_profile p USING(subject)
   JOIN dc_session s USING(subject) WHERE a.subject=? AND s.scope=? AND s.expires>unixepoch() AND ${eligible}
   ON CONFLICT(board,subject) DO UPDATE SET score=excluded.score,received_ms=excluded.received_ms
    WHERE excluded.score>dc_best.score OR (excluded.score=dc_best.score AND excluded.received_ms<dc_best.received_ms)
   RETURNING score`,r.board,score,now,subject,scope).first();
  return {best:!!saved,...await standings(c,subject,r.board)};
 }
 const start=route==='/game/volt/start';
 check(start||route==='/game/volt/top',404,'missing');
 shape(data,start?['scope','mode','speed','kit','map']:['scope','mode','speed']);
 const {mode,speed,kit,map}=data;
 check(Number.isInteger(mode)&&mode>=0&&mode<=5&&[1,2].includes(speed));
 await c.throttle(subject,start?'voltstart':'volttop',60,start?12:30);
 const day=engine.dayJST(),board='volt-rush/v11/'+mode+'/'+speed+(mode===3?'/'+day:'');
 if(!start)return standings(c,subject,board);
 check(Number.isInteger(kit)&&kit>=0&&kit<4&&Number.isInteger(map)&&map>=0&&map<5);
 const seed=mode===3?engine.daySeed(day):crypto.getRandomValues(new Uint32Array(1))[0],id=crypto.randomUUID();
 const ticket=await c.stmt(`INSERT INTO dc_volt_run(subject,scope,id,seed,started,board,mode,speed,kit,arena)
 SELECT a.subject,?,?,?,?,?,?,?,?,? FROM dc_account a JOIN dc_profile p USING(subject)
 WHERE a.subject=? AND ${eligible}
 ON CONFLICT(subject) DO UPDATE SET scope=excluded.scope,id=excluded.id,seed=excluded.seed,started=excluded.started,
 board=excluded.board,mode=excluded.mode,speed=excluded.speed,kit=excluded.kit,arena=excluded.arena RETURNING id`,
 scope,id,seed,now,board,mode,speed,kit,map,subject).first();
 check(ticket,403,'access');
 const best=await c.stmt('SELECT score FROM dc_best WHERE board=? AND subject=?',board,subject).first();
 return {id,seed,day,best:best?.score||0};
}