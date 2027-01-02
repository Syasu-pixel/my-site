import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';
import {acceptMemberOperation,ownMemberRecords,LIMITS} from './comment-admission.mjs';
import {deliverReceipt,dispatchAdmissions} from './comment-authoritative.mjs';
import {commentDeliverySummary} from './comment-delivery-admin.mjs';
import {actorFor} from './comment-protocol.mjs';
import {signedReply,PROJECT} from './comment-admission-wire.mjs';
const path='/articles/plc-basic.html',release='a'.repeat(64),actorKey='b'.repeat(64),admissionKey='e'.repeat(64);
function setup(t,{owner=false}={}){
 const db=new DatabaseSync(':memory:');t.after(()=>db.close());
 db.exec(`PRAGMA foreign_keys=ON;CREATE TABLE dc_account(subject TEXT PRIMARY KEY,closed_at INTEGER,until_at INTEGER);
 CREATE TABLE dc_session(session_key TEXT PRIMARY KEY,scope TEXT,subject TEXT,expires INTEGER);
 CREATE TABLE dc_profile(subject TEXT PRIMARY KEY,revision INTEGER,details TEXT);
 CREATE TABLE dc_number(subject TEXT PRIMARY KEY,code TEXT,kind TEXT);`);
 if(owner)db.exec("CREATE TABLE dc_owner_store_marker(id INTEGER PRIMARY KEY,scope TEXT);INSERT INTO dc_owner_store_marker VALUES(1,'owner-v1')");
 db.exec(readFileSync(new URL('./comment-admission-schema.sql',import.meta.url),'utf8'));
 // 23:59:59 JST on an arbitrary test date, deterministic SQL clock.
 let now=Math.floor(Date.UTC(2027,0,1,14,59,59)/1000);
 db.function('unixepoch',()=>now);
 const adapter={db,prepare(q){const make=(args=[])=>{const run=()=>{const st=db.prepare(q);if(/^(SELECT|WITH)\b/i.test(q.trim())||/RETURNING\b/i.test(q))return{success:true,results:st.all(...args)};return{success:true,meta:{changes:st.run(...args).changes}}};return{bind:(...args)=>make(args),run,all:async()=>run(),first:async()=>run().results?.[0]??null}};return make()},batch:async ss=>{db.exec('BEGIN');try{const r=ss.map(s=>s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const seed=async(n,kind='regular')=>{
  const subject='fixture-'+n,code=kind==='personal'?'0000000000':kind==='official'?'FFFFFFFFFF':n.toString(16).toUpperCase().padStart(10,'0'),name='Member '+n;
  const sessionKey='session-'+n,scope='scope-'+n;
  db.prepare('INSERT INTO dc_account VALUES(?,NULL,0)').run(subject);
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?)').run(sessionKey,scope,subject,now+365*86400);
  db.prepare('INSERT INTO dc_profile VALUES(?,1,?)').run(subject,JSON.stringify({name}));
  db.prepare('INSERT INTO dc_number VALUES(?,?,?)').run(subject,code,kind);
  return {subject,sessionKey,scope,name,number:code,kind,profileRevision:1,actor:await actorFor(actorKey,owner?'owner':'regular',subject)};
 };
 const env={MEMBERS:adapter,MODE:'invitation',OWNER_SCOPE:owner,MEMBER_COMMENT_BRIDGE_ENABLED:'1',MEMBER_COMMENT_AUTHORITATIVE_READY:'1',MEMBER_COMMENT_RETIRE_READY:'1',MEMBER_COMMENT_ACTOR_KEY:actorKey,MEMBER_COMMENT_WIRE_KEY:'a'.repeat(64),MEMBER_COMMENT_RETIRE_KEY:'c'.repeat(64),MEMBER_COMMENT_ADMISSION_KEY:admissionKey};
 return {db,adapter,seed,env,advance:n=>now+=n,clock:()=>now};
}
const action=()=>({article:path,release,action:{action:'post',requestId:crypto.randomUUID(),body:'synthetic sample',consent:false,parent:null}});
const limited=err=>err.status===429;
test('atomic per-user daily threshold, same-ID retry, concurrent final slot, JST midnight and held queue count',async t=>{
 const x=setup(t),id=await x.seed(1);
 for(let n=0;n<LIMITS.perDay-1;n++)await acceptMemberOperation(x.adapter,id,action());
 x.db.exec('UPDATE dc_member_comment_admission_v3 SET projected=1');
 const a=action(),b=action(),last=await Promise.allSettled([acceptMemberOperation(x.adapter,id,a),acceptMemberOperation(x.adapter,id,b)]);
 assert.equal(last.filter(r=>r.status==='fulfilled').length,1);assert.equal(last.find(r=>r.status==='rejected').reason.status,429);
 const accepted=last[0].status==='fulfilled'?a:b;
 const again=await acceptMemberOperation(x.adapter,id,accepted);assert.equal(again.op_id,last.find(r=>r.status==='fulfilled').value.op_id);
 assert.equal(x.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3').get().n,LIMITS.perDay);
 await assert.rejects(acceptMemberOperation(x.adapter,id,action()),limited);x.advance(1);
 await acceptMemberOperation(x.adapter,id,action());assert.equal(x.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3').get().n,LIMITS.perDay+1);
 // Queue cap is independent of new day; held operations occupy the pending quota.
 x.advance(86400);x.db.exec('UPDATE dc_member_comment_admission_v3 SET projected=3 WHERE projected=0');
 for(let n=0;n<LIMITS.perQueued-2;n++)await acceptMemberOperation(x.adapter,id,action());
 await assert.rejects(acceptMemberOperation(x.adapter,id,action()),limited);
 assert.equal(x.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3 WHERE projected IN(0,3)').get().n,LIMITS.perQueued);
});
test('regular-domain day total and pending domain ceilings; owner reserved domain separate',async t=>{
 const x=setup(t);
 for(let n=1;n<=10;n++){
  const id=await x.seed(n);for(let k=0;k<20;k++)await acceptMemberOperation(x.adapter,id,action());
  x.db.exec('UPDATE dc_member_comment_admission_v3 SET projected=1');
 }
 const extra=await x.seed(11);await assert.rejects(acceptMemberOperation(x.adapter,extra,action()),limited);
 assert.equal(x.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3').get().n,LIMITS.regularDay);
 x.advance(1);
 for(let n=20;n<25;n++){const id=await x.seed(n);for(let k=0;k<20;k++)await acceptMemberOperation(x.adapter,id,action());}
 const extra2=await x.seed(26);await assert.rejects(acceptMemberOperation(x.adapter,extra2,action()),limited);
 assert.equal(x.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3 WHERE projected=0').get().n,LIMITS.regularQueued);
 const o=setup(t,{owner:true}),a=await o.seed(0,'personal'),b=await o.seed(999,'official');
 for(const id of[a,b])for(let k=0;k<20;k++)await acceptMemberOperation(o.adapter,id,action());
 assert.equal(o.db.prepare('SELECT count(*) n FROM dc_member_comment_admission_v3').get().n,LIMITS.ownerDay);
 await assert.rejects(acceptMemberOperation(o.adapter,b,action()),limited);
});
test('own cursor covers >100 with stable ties, no other-owner cursor/expired session access',async t=>{
 const x=setup(t),id=await x.seed(1),other=await x.seed(2);
 for(let day=0;day<6;day++){
  for(let n=0;n<(day===5?10:20);n++)await acceptMemberOperation(x.adapter,id,action());
  x.db.exec('UPDATE dc_member_comment_admission_v3 SET projected=1');
  x.advance(86400);
 }
 const seen=new Set();let cursor=null,firstCursor=null,pages=0;
 do{const p=await ownMemberRecords(x.adapter,id,path,{cursor});pages++;assert(p.rows.length<=LIMITS.page);for(const r of p.rows){assert(!seen.has(r.id));seen.add(r.id)}cursor=p.next;if(!firstCursor)firstCursor=cursor;}while(cursor);
 assert.equal(seen.size,110);assert.equal(pages,5);
 await assert.rejects(ownMemberRecords(x.adapter,other,path,{cursor:firstCursor}),err=>err.status===409);
 x.db.prepare('UPDATE dc_session SET expires=? WHERE subject=?').run(x.clock()-1,id.subject);
 await assert.rejects(ownMemberRecords(x.adapter,id,path,{cursor:firstCursor}),err=>err.status===401);
});
test('20 failed head receipts do not starve a healthy later item; lease dedupe, finite retries and aggregates',async t=>{
 const x=setup(t),ids=[];
 for(let i=1;i<=21;i++){const id=await x.seed(i);ids.push(await acceptMemberOperation(x.adapter,id,action()));}
 // Stable due ordering: first 20 become backoff, the 21st remains eligible.
 const order=x.db.prepare('SELECT op_id,fingerprint,entry_id,member_rev FROM dc_member_comment_admission_v3 ORDER BY accepted_at,entry_id,member_rev').all();
 const good=order.at(-1).op_id;let calls=0;
 const fetcher=async(url,opts)=>{assert.equal(url,PROJECT);calls++;const req=JSON.parse(opts.body);const row=order.find(r=>r.op_id===req.opId);if(req.opId!==good)throw Error('synthetic transport failure');return signedReply(admissionKey,{opId:row.op_id,fingerprint:row.fingerprint,entryId:row.entry_id,memberRev:row.member_rev,outcome:'projected'})};
 let r=await dispatchAdmissions(x.env,fetcher);assert.equal(r.failed,20);assert.equal(r.projected,0);
 r=await dispatchAdmissions(x.env,fetcher);assert.equal(r.projected,1);assert.equal(r.failed,0);assert.equal(calls,21);
 const failed=order[0];let attempts=x.db.prepare('SELECT attempts FROM dc_member_comment_admission_v3 WHERE op_id=?').get(failed.op_id).attempts;assert.equal(attempts,1);
 for(let n=attempts;n<LIMITS.maxAttempts;n++){const next=x.db.prepare('SELECT next_attempt FROM dc_member_comment_admission_v3 WHERE op_id=?').get(failed.op_id).next_attempt;x.advance(next-x.clock());await assert.rejects(deliverReceipt(x.adapter,x.env,'regular',failed,fetcher));}
 const held=x.db.prepare('SELECT attempts,projected,body,last_failure FROM dc_member_comment_admission_v3 WHERE op_id=?').get(failed.op_id);
 assert.equal(held.attempts,LIMITS.maxAttempts);assert.equal(held.projected,3);assert.equal(held.body,'synthetic sample');const before=calls;
 assert.equal(await deliverReceipt(x.adapter,x.env,'regular',failed,fetcher),'deferred');assert.equal(calls,before);
 const another=order[1],next=x.db.prepare('SELECT next_attempt FROM dc_member_comment_admission_v3 WHERE op_id=?').get(another.op_id).next_attempt;if(next>x.clock())x.advance(next-x.clock());
 let releaseNetwork;const network=new Promise(resolve=>releaseNetwork=resolve);let networkCalls=0;
 const slow=async()=>{networkCalls++;await network;throw Error('synthetic')};
 const p1=deliverReceipt(x.adapter,x.env,'regular',another,slow);const p2=deliverReceipt(x.adapter,x.env,'regular',another,slow);await new Promise(resolve=>setTimeout(resolve,10));releaseNetwork();
 const pair=await Promise.allSettled([p1,p2]);assert.equal(networkCalls,1);assert(pair.some(r=>r.status==='fulfilled'&&r.value==='deferred'));
 const summary=await commentDeliverySummary(x.env);assert.equal(summary.regular.state,'ready');assert.equal(summary.regular.held,1);assert.equal(summary.owners.state,'unavailable');assert(summary.regular.lastAttempt>0&&summary.regular.lastSuccess>0);assert(!JSON.stringify(summary).includes('fixture-'));
});
