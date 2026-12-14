import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from './sqlite-test.mjs';
import {recordBest,top} from './leaderboard.mjs';
const db=database(':memory:',false),sql=db.db;
after(()=>sql.close());
for(const f of ['schema','leaderboard','evidence'])sql.exec(readFileSync(new URL('./pilot/'+f+'.sql',import.meta.url),'utf8'));
for(const [i,id] of 'ABCDEFGHIJKLM'.split('').entries()){
 sql.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'test')").run(i+16,i+16,id,id);
 sql.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(id,id);
 sql.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(id,JSON.stringify({name:id+id}));
}
const board='shiwake-line/60s/v1';
import {capture,inspect,decideProof,flagProof,expireEvidence} from './evidence.mjs';
import {challenge,sort} from './pilot/shift-v1.mjs';
import {fixture} from './sqlite-test.mjs';
import worker from './worker.mjs';
const now=Date.now(),day=86400000;
function attempt(subject,n,risk='clear'){
 const run=challenge(42),events=[];
 for(let i=0;i<n;i++){
  const t=i*100,lane=run.queue[0];events.push([t,lane]);sort(run,lane,t);
 }
 const meta={subject,id:crypto.randomUUID(),startedMs:now-60000,receivedMs:now,seed:42,risk};
 const entry={score:run.score,events};
 return {id:meta.id,meta,entry,submit:()=>capture(db,meta,entry)};
}
const best=attempt('A',20),held=attempt('A',25,'review');
test('replay only stores new highs and rejects tampering or extra data',async()=>{
 const bad=attempt('B',20);bad.entry.score+=100;
 assert.equal(await bad.submit(),'invalid');
 const extra=attempt('B',20);extra.entry.save={};assert.equal(await extra.submit(),'invalid');
 assert.equal(await best.submit(),'best');
 assert.equal(await best.submit(),'unchanged');
 assert.equal(await attempt('A',19).submit(),'unchanged');
 assert.equal(sql.prepare('SELECT count(*) n FROM dc_proof').get().n,1);
 const proof=await inspect(db,best.id,now);
 assert.equal(proof.timeline.at(-1).total,3000);assert.equal(proof.result.combo,20);
 assert.equal(proof.expires_ms,now+90*day);
 assert.equal(await inspect(db,best.id,now+90*day),null);
});
test('pending record does not replace public best and review has a fixed retention period',async()=>{
 assert.equal(await held.submit(),'pending');
 assert.equal((await top(db,board))[0].score,3000);
 assert.equal(await decideProof(db,held.id,true,now+day),true);
 assert.equal(await decideProof(db,held.id,false,now+day),false);
 assert.equal((await top(db,board))[0].score,4000);
 assert.equal((await inspect(db,held.id,now+day)).expires_ms,now+181*day);
});
test('later report on published score restores previous unexpired result; rejection does not suspend player',async()=>{
 const high=attempt('A',30);await high.submit();
 assert.equal(await flagProof(db,high.id,now+day),true);
 assert.equal((await top(db,board))[0].score,4000);
 assert.equal(await decideProof(db,high.id,false,now+day),true);
 assert.equal((await top(db,board))[0].score,4000);
});
test('rank 11 expires at 30 days, no late flagging',async()=>{
 for(const id of 'BCDEFGHIJ')await attempt(id,15).submit();
 const a=attempt('K',1);await a.submit();
 assert.equal((await inspect(db,a.id,now)).expires_ms,now+30*day);
 assert.equal(await flagProof(db,a.id,now+30*day),false);
});
test('operator access requires feature flag and existing staff identity',async()=>{
 const env=fixture(db),uid='00000000-1111-2222-3333-444444444444';
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:env.MEMBER_ORIGIN,PILOT_INVITES:'a@example.invalid',ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:uid,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'});
 const fetch0=globalThis.fetch;let who='other';
 globalThis.fetch=async url=>url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self')?Response.json(true):Response.json({id:who,role:'authenticated',is_anonymous:false});
 try{
 const get=(query='',body)=>worker.fetch(new Request(env.MEMBER_ORIGIN+'/admin/members/evidence'+query,{headers:{Origin:'https://denkicontrol.com',Authorization:'Bearer fake-fake-fake-fake','Content-Type':'application/json'},method:body?'POST':'GET',body:body&&JSON.stringify(body)}),env,{});
 assert.equal((await get()).status,403);who=uid;assert.equal((await get()).status,503);
 env.PILOT_EVIDENCE_ENABLED='1';
 const list=await (await get('?number=0000000010')).json();
 assert.equal(list.records.length,3);assert.ok(!JSON.stringify(list).includes('events'));
 const item=await get('?id='+best.id);assert.equal(item.headers.get('Cache-Control'),'private, no-store');
 assert.equal((await item.json()).timeline.length,20);
 assert.equal((await get('',{action:'flag',id:best.id})).status,405);
 env.ADMIN_WRITE_ENABLED='1';assert.equal((await get('',{action:'flag',id:best.id})).status,200);
 }finally{globalThis.fetch=fetch0;}
});
test('expiration deletes evidence without deleting accepted scores',async()=>{
 await expireEvidence(db,now+182*day);
 assert.equal(sql.prepare('SELECT count(*) n FROM dc_proof').get().n,0);
 assert.equal((await top(db,board))[0].score,4000);
});
