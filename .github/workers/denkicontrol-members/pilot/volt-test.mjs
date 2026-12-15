import {challenge,sort} from './shift-v2.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {createWorker} from '../worker.mjs';
import {verifierSource,voltAssets} from './build-volt.mjs';
import {startVolt,topVolt,finishVolt} from './volt-client.mjs';
const engine=(await import('data:text/javascript;base64,'+Buffer.from(verifierSource()+'export default voltEngine;').toString('base64'))).default;
function play(ticket,mode){
 const run=new engine.Run(ticket.seed,mode,0,0,undefined,2);
 let log='';
 while(!run.complete&&log.length<54000){
  if(run.phase==='run'){run.tick(0);log+='0'}
  else{assert.ok(run.choose(0));log+='q'}
 }
 assert.ok(run.complete&&run.points>0);
 return {run,log};
}
test('Volt trial has a closed local module graph and no external leaderboard',async()=>{
 const assets=voltAssets();
 for(const [path,src] of Object.entries(assets)){
  assert.doesNotMatch(src,/X-Volt-Player|chatgpt\.site|parent.gamePref/);
  for(const [,url] of src.matchAll(/from ['"](\.\/[^'"]+)['"]/g))assert.ok(assets[new URL(url,'https://example.invalid'+path).pathname],url);
 }
 assert.match(assets['/trial/volt/rush.js'],/Sign in to view trial rankings/);
 assert.match(assets['/trial/volt/rush.js'],/recordVolt\(s,session,log\)/);
});
test('sign up, play, verify, rank and sign out across all six Volt modes at both speeds',async t=>{
 const {db,api,readCode,advance,postCount}=setup(t);
 await api('request',{email:'test@example.invalid',lang:'en',consent:true});
 await api('verify',{code:readCode(),device:'personal'});
 const {scope,profile:{earned,...profile}}=await api('me');
 await api('profile',{scope,revision:0,profile:{...profile,name:'TrialVolt'}});
 db.db.exec('UPDATE dc_gate SET opened=0');
 for(const mode of [0,1,2,3,4,5])for(const speed of [1,2]){
  const ticket=await startVolt(mode,speed,0,2),{run,log}=play(ticket,mode);
  advance(Math.max(65000,Math.ceil(run.ticks*1000/(engine.FPS*speed))));
  assert.deepEqual(await finishVolt(ticket,run,log),{status:'ok',place:1});
  const top=await topVolt(mode,speed);
  assert.deepEqual(top.results,[{nickname:'TrialVolt',score:run.points,mine:1,place:1}]);
  await assert.rejects(finishVolt(ticket,run,log));
  const next=await startVolt(mode,speed,0,2),count=postCount();
  assert.equal((await finishVolt(next,run,log)).status,'old');assert.equal(postCount(),count);
  assert.equal((await finishVolt(next,{retired:true},log)).status,'local');
  await assert.rejects(finishVolt(next,{points:run.points+1},'0'));
 }
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM dc_best').get().n,12);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
 await api('logout',{scope});await assert.rejects(topVolt(1,1),/login/);
});
function setup(t){
 const db=database(':memory:',false),env=fixture(db),origin=env.MEMBER_ORIGIN;
 t.after(()=>db.db.close());
 for(const k of ['schema','leaderboard','volt','game','evidence'])db.db.exec(readFileSync(new URL(k+'.sql',import.meta.url),'utf8'));
 db.db.exec('UPDATE dc_gate SET opened=1');
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:origin,PILOT_GAME_ENABLED:'1',PILOT_EVIDENCE_ENABLED:'1',PILOT_VOLT_ENABLED:'1',VOLT_ENGINE:engine});
 let code,now=Date.UTC(2026,11,15,1),posts=0;
 t.mock.method(Date,'now',()=>now);
 const worker=createWorker({mail:async(_,init)=>{code=JSON.parse(init.body).text.match(/[0-9]{8}/)[0];return Response.json({})}});
 const jar=new Map();
 t.mock.method(globalThis,'fetch',async(path,opt)=>{
  assert.ok(path.startsWith('/member-api/'));
  if(path.endsWith('/volt/finish')){posts++;assert.deepEqual(Object.keys(JSON.parse(opt.body)).sort(),['id','log','scope','score'])}
  const headers={...opt.headers,Origin:origin,Cookie:[...jar].map(x=>x.join('=')).join('; ')};
  const pending=[];
  const res=await worker.fetch(new Request(origin+path,{...opt,headers}),env,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  for(const item of res.headers.getSetCookie()){const [k,v]=item.split(';')[0].split('=');if(v)jar.set(k,v);else jar.delete(k)}
  return res;
 });
 const api=async(route,input={})=>{
  const res=await fetch('/member-api/'+route,{method:'POST',body:JSON.stringify(input),headers:{'Content-Type':'application/json','X-DC-Account':'1'}});
  const json=await res.json();assert.equal(res.status,200,route+': '+json.error);return json;
 };
 return {db,api,readCode:()=>code,advance:ms=>now+=ms,postCount:()=>posts};
}

test('shared browser keeps both games separate across logout, ties and closed registration',async t=>{
 const {db,api,readCode,advance}=setup(t);
 const login=async(name,create=true)=>{
  advance(120000);
  await api('request',{email:name.toLowerCase()+'@example.invalid',lang:'ja',consent:true});
  await api('verify',{code:readCode(),device:'personal'});
  const {scope,profile:{earned,...profile}}=await api('me');
  if(create)await api('profile',{scope,revision:0,profile:{...profile,name}});
  else assert.equal(profile.name,name);
  return scope;
 };
 const shift=async(scope,n)=>{
  const {seed,token,best}=await api('game/start',{scope});
  const s=challenge(seed),events=[];
  for(let i=0;i<n;i++){
   const lane=s.queue[0];events.push([500*i,lane]);sort(s,lane,500*i);
  }
  advance(61000);
  return {best,payload:{scope,token,events,score:s.score}};
 };
 const scores=[];
 let stale,unfinished;
 for(const name of ['TrialFirst','TrialSecond','TrialThird']){
  const scope=await login(name);
  if(stale){
   await assert.rejects(api('game/finish',{...stale,scope}),/stale/);
   await assert.rejects(finishVolt(...unfinished),/unavailable/);
  }
  const {best,payload}=await shift(scope,name==='TrialThird'?3:5);
  assert.equal(best,0);
  assert.equal((await api('game/finish',payload)).status,'best');
  const ticket=await startVolt(0,1,0,2),{run,log}=play(ticket,0);
  assert.equal(ticket.best,0);
  advance(Math.max(65000,Math.ceil(run.ticks*1000/engine.FPS)));
  assert.equal((await finishVolt(ticket,run,log)).status,'ok');
  scores.push([name,payload.score,run.points]);
  if(name==='TrialFirst'){
   stale=(await shift(scope,6)).payload;
   const next=await startVolt(1,1,0,2),game=play(next,1);
   unfinished=[next,game.run,game.log];
  }
  await api('logout',{scope});
  await assert.rejects(topVolt(0,1),/login/);
 }
 db.db.exec('UPDATE dc_gate SET opened=0');
 for(const [name,score,points] of scores){
  const scope=await login(name,false);
  assert.equal((await shift(scope,1)).best,score);
  assert.equal((await startVolt(0,1,0,2)).best,points);
  const {results}=await api('game/top',{scope});
  assert.deepEqual(results,scores.map(([nickname,score],i)=>({nickname,score,mine:Number(name===nickname),place:i===2?3:1})));
  assert.deepEqual((await topVolt(0,1)).results.filter(x=>x.mine).map(x=>x.nickname),[name]);
  await api('logout',{scope});
 }
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_best').get().n,6);
});
