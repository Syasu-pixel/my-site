import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Script} from 'node:vm';
import {database} from '../sqlite-test.mjs';
import {operatorRequest} from './operator.mjs';
import {operatorUI} from './operator-ui.mjs';
const file=k=>readFileSync(new URL(k,import.meta.url),'utf8');
const dashboard=process.env.DC_TRIAL_FIXTURES==='1'?JSON.parse(file('../snapshot/dashboard.json')):
 ['members.html','members.mjs','admin-shell.css','members.css'].map(name=>execFileSync('git',['show','f4eb4bb716557507cc0d24db45a54c081dc518ed:admin/'+name],{encoding:'utf8',cwd:new URL('.',import.meta.url)}));
const assets=operatorUI(...dashboard);
const host='https://denkicontrol-members-pilot.syasuta0819.workers.dev';
function setup(t){
 const db=database(':memory:',false);
 t.after(()=>db.db.close());db.db.exec(file('schema.sql')+file('operator.sql'));
 db.db.exec(`INSERT INTO dc_number VALUES(16,'0000000010','regular','p1','hidden-email','test');
 INSERT INTO dc_identity VALUES('p1','hidden-email',1);
 INSERT INTO dc_profile VALUES('p1',1,NULL,'{"name":"Member","photo":"test"}');
 INSERT INTO dc_review(subject,kind,note,opened) VALUES('p1','通報','test',1);`);
 let cookie='member=member-only';
 const call=async(path='members',body,extra={})=>{
  const res=await operatorRequest(new Request(host+'/ops/'+path,{headers:{Origin:host,'Sec-Fetch-Site':'same-origin','X-Pilot-Desk':'1','Content-Type':'application/json',Cookie:cookie,...extra},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),db,assets);
  if(res.headers.has('Set-Cookie'))cookie=res.headers.get('Set-Cookie').split(';')[0];
  return res;
 };
 async function approve(){
  const {approval}=await (await call('session',{})).json();
  db.db.prepare('INSERT INTO dc_pilot_operator VALUES(?,unixepoch()+1750)').run(approval);
  return approval;
 }
 return {db,call,approve};
}
test('isolated dashboard requires D1 approval, not the displayed digest or a member cookie',async t=>{
 const {db,call,approve}=setup(t);
 assert.equal((await call()).status,401);
 assert.equal((await call('members.html')).status,200);
 assert.ok(!assets['/ops/members.mjs'].includes('Number(p.slots)'));
 assert.ok(assets['/ops/members.mjs'].includes('で確定しますか？'));
 new Script(await (await call('members.mjs')).text());
 const digest=await approve();
 assert.equal((await call('members',null,{Cookie:'__Host-dc-pilot-operator='+digest})).status,401);
 assert.equal((await call('members',null,{'Sec-Fetch-Site':'cross-site'})).status,403);
 const data=await (await call()).json();assert.equal(data.total,1);assert.equal(data.pending,2);
 assert.ok(!JSON.stringify(data).includes('hidden-email'));
 db.db.exec('UPDATE dc_pilot_operator SET expires=unixepoch()-1');
 assert.equal((await call()).status,401);
});
test('limited operations, stale review, gate protection, session revocation',async t=>{
 const {db,call,approve}=setup(t);await approve();
 const input={number:'0000000010',action:'承認',version:0,ticket:1,reason:'review'};
 assert.equal((await call('members',{...input,number:'',action:'受付を再開',ticket:0})).status,403);
 assert.equal((await call('members',input,{Origin:'https://denkicontrol.com'})).status,403);
 assert.equal((await call('members',input)).status,200);
 assert.equal((await call('members',input)).status,409);
 assert.equal((await call('members',{...input,ticket:2,action:'問題なし',version:1})).status,200);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
 assert.equal((await (await call()).json()).pending,0);
 await call('logout',{});
 assert.equal((await call()).status,401);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_pilot_operator').get().n,0);
});

import {capture} from '../evidence.mjs';
import {challenge,sort} from './shift-v1.mjs';
async function held(t){
 const ctx=setup(t),{db}=ctx;
 db.db.exec(file('leaderboard.sql')+file('evidence.sql'));
 const run=challenge(42),events=[],id=crypto.randomUUID(),received=Date.now();
 for(let i=0;i<6;i++){const lane=run.queue[0];events.push([i*100,lane]);sort(run,lane,i*100)}
 const score=run.score;
 assert.equal(await capture(db,{subject:'p1',id,seed:42,startedMs:received-60000,receivedMs:received,risk:'review'},{events,score}),'pending');
 return {...ctx,input:{id,score,received,code:'0000000010',action:'approve',reason:'再計算と操作を確認'}};
}
test('score desk requires approval and replays evidence before a single audited publication',async t=>{
 const {db,call,approve,input}=await held(t);
 assert.equal((await call('scores')).status,401);await approve();
 assert.ok(assets['/ops/members.html'].includes('id="queue"'));
 const data=await (await call('scores')).json();assert.equal(data.items[0].id,input.id);
 const detail=await (await call('scores',{id:input.id,action:'inspect'})).json();
 assert.equal(detail.consistent,true);assert.equal(detail.timeline.length,6);
 assert.ok(!JSON.stringify(detail).includes('hidden-email'));
 assert.equal((await call('scores',{...input,reason:'  '})).status,400);
 assert.equal((await call('scores',{...input,score:1})).status,409);
 assert.equal((await call('scores',input)).status,200);
 assert.equal((await call('scores',input)).status,409);
 assert.equal(db.db.prepare('SELECT score FROM dc_best').get().score,input.score);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_audit').get().n,1);
 assert.equal((await (await call('scores')).json()).items.length,0);
});
test('inconsistent result cannot publish or suspend a player, rejection leaves an audit',async t=>{
 const {db,call,approve,input}=await held(t);await approve();
 db.db.exec("UPDATE dc_proof SET events='[]'");
 assert.equal((await call('scores',input)).status,409);
 assert.equal((await call('scores',{...input,action:'reject',reason:'再計算不一致'})).status,200);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_best').get().n,0);
 assert.equal(db.db.prepare('SELECT until_at FROM dc_account').get().until_at,0);
 assert.equal(db.db.prepare('SELECT action FROM dc_audit').get().action,'記録却下');
});

import {managementAssets} from './management-assets.mjs';
import worker from '../worker.mjs';
import {fixture} from '../sqlite-test.mjs';
test('admin build reuses operator review with existing login, no pilot cookie',async t=>{
 const assets=managementAssets(...dashboard);
 assert.match(assets['members.html'],/id="scores"/);
 assert.doesNotMatch(assets['members.mjs'],/\/ops\/|dc_pilot_operator/);
 new Script(assets['members.mjs']);
 const {db,input}=await held(t);
 const env={...fixture(db),MODE:'invitation',PILOT_ORIGIN:fixture(db).MEMBER_ORIGIN,
  ADMIN_USER_ID:'11111111-1111-1111-1111-111111111111',ADMIN_READ_ENABLED:'1',ADMIN_PUBLISHABLE_KEY:'sb_publishable_trial',
  PILOT_EVIDENCE_ENABLED:'1',ADMIN_SCORE_ENABLED:'1'};
 let id='another';
 t.mock.method(globalThis,'fetch',async url=>{
  if(url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self'))return Response.json(true);
  assert.equal(new URL(url).pathname,'/auth/v1/user');
  return Response.json({id,role:'authenticated',is_anonymous:false});
 });
 const call=(body,origin='https://denkicontrol.com')=>worker.fetch(new Request(env.MEMBER_ORIGIN+'/admin/members/scores',{
  method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer simulated-test-token'},
  body:body?JSON.stringify(body):undefined}),env,{});
 assert.equal((await call()).status,403);
 id=env.ADMIN_USER_ID;
 assert.equal((await call(null,host)).status,403);
 assert.equal((await call(input)).status,405);
 env.ADMIN_WRITE_ENABLED='1';
 assert.equal((await (await call()).json()).items[0].id,input.id);
 const legacy=await worker.fetch(new Request(env.MEMBER_ORIGIN+'/admin/members/evidence',{method:'POST',
  headers:{Origin:'https://denkicontrol.com','Content-Type':'application/json',Authorization:'Bearer simulated-test-token'},
  body:JSON.stringify({id:input.id,action:'approve'})}),env,{});
 assert.equal(legacy.status,403);
 assert.equal((await call(input)).status,200);
 assert.equal((await call(input)).status,409);
 assert.equal(db.db.prepare('SELECT actor FROM dc_audit').get().actor,id);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});

test('assembled management screen clears pending results on signout and never requests pilot storage',async()=>{
 const out=managementAssets(...dashboard);
 assert.match(out['members.mjs'],/13世代/);
 assert.doesNotMatch(out['members.mjs']+out['members.html'],/storage-check|id="drill"|12世代/);
 const nodes={},requests=[],redirects=[];
 const node=()=>({children:[],value:'',style:{},close(){},append(n){this.children.push(n)},replaceChildren(){this.children=[]},querySelectorAll(){return []}});
 const get=id=>nodes[id]??=node();
 let authChange,finish,ctx;
 const auth={getSession:async()=>({data:{session:{user:{id:'fixture'},access_token:'fixture'}}}),
  onAuthStateChange(cb){authChange=cb}};
 ctx={document:{getElementById:get,createElement:node},AbortSignal,
  window:{supabase:{createClient:()=>({auth})},addEventListener(){}},
  location:{origin:'https://denkicontrol.com',hostname:'denkicontrol.com',replace:url=>redirects.push(url)},
  fetch:async(url,opt)=>{
   requests.push([new URL(url).pathname,opt.credentials,opt.redirect,opt.headers.Authorization]);
   return {ok:true,json:()=>url.endsWith('/scores')?new Promise(resolve=>finish=resolve):{...ctx.fixture,scoreDesk:true}};
  }
 };
 await new Script(out['members.mjs'].trim().replace(/refresh\(\);$/,'this.fixture=sample;refresh();')).runInNewContext(ctx);
 assert.equal(get('scores').hidden,false,get('notice').textContent);
 const pending=get('queue').onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(requests,['/admin/members','/admin/members/scores'].map(url=>[url,'omit','error','Bearer fixture']));
 authChange('SIGNED_OUT',null);
 finish({items:[{code:'fixture',score:500}]});await pending;
 assert.equal(get('scores').hidden,true);assert.equal(get('runs').children.length,0);
 assert.deepEqual(redirects,['./login.html']);
});
test('staging admin uses only staging Auth and RPC with no cookies, no writes and no production fallback',async t=>{
 const {db}=setup(t);
 const {fixture}=await import('../sqlite-test.mjs');
 const {default:worker}=await import('../worker.mjs');
 const uid='00000000-1111-2222-3333-444444444444';
 const env={...fixture(db),MODE:'invitation',MEMBER_ORIGIN:host,PILOT_ORIGIN:host,
  PILOT_OPERATOR_AUTH:'staging',PILOT_ADMIN_READ_ENABLED:'1',PILOT_ADMIN_USER_ID:uid,
  PILOT_ADMIN_PUBLISHABLE_KEY:'sb_publishable_trial',ADMIN_WRITE_ENABLED:'1',ADMIN_READ_ENABLED:'1',
  ADMIN_USER_ID:uid,ADMIN_PUBLISHABLE_KEY:'sb_publishable_other'};
 const stage='https://dtqwnhmpieruiufbodnz.supabase.co';
 const token=base=>'Bearer fake.'+Buffer.from(JSON.stringify({iss:base+'/auth/v1'})).toString('base64url')+'.sample';
 const get=(extra={},method='GET',overrides={})=>worker.fetch(new Request(host+'/admin/members',{method,
  headers:{'Sec-Fetch-Site':'same-origin',Authorization:token(stage),...extra}}),{...env,...overrides},{});
 let calls=0,allow=false,user=uid;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  calls++;
  assert.equal(init.headers.apikey,env.PILOT_ADMIN_PUBLISHABLE_KEY);
  assert.equal(init.headers.Authorization,token(stage));
  assert.equal(init.redirect,'error');
  if(url===stage+'/auth/v1/user')return Response.json({id:user,is_anonymous:false,role:'authenticated'});
  assert.equal(url,stage+'/rest/v1/rpc/dc_comment_d1_operator_self');
  return Response.json(allow);
 });
 for(const headers of [{Cookie:'member=fake'},{Origin:'https://denkicontrol.com'},{'Sec-Fetch-Site':'cross-site'}]){
  assert.equal((await get(headers)).status,403);
 }
 assert.equal((await get({},'POST')).status,403);
 assert.equal((await get({Authorization:token('https://other.example.invalid')})).status,401);
 assert.equal((await get({},'GET',{PILOT_ADMIN_USER_ID:undefined})).status,503);
 assert.equal(calls,0);
 assert.equal((await get()).status,403);
 allow=true;user='member';assert.equal((await get()).status,403);
 user=uid;
 const result=await get();
 assert.equal(result.status,200);
 const data=await result.json();
 assert.equal(data.people[0].name,'Member');assert.equal(data.write,false);
 assert.equal(data.open,false);assert.equal(db.db.prepare('SELECT count(*) n FROM dc_pilot_operator').get().n,0);
 allow=false;assert.equal((await get()).status,403);
});
