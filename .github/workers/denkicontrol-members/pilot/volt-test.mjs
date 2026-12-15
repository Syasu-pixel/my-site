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
 const db=database(':memory:',false),env=fixture(db),origin=env.MEMBER_ORIGIN;
 t.after(()=>db.db.close());
 for(const k of ['schema','leaderboard','volt'])db.db.exec(readFileSync(new URL(k+'.sql',import.meta.url),'utf8'));
 db.db.exec('UPDATE dc_gate SET opened=1');
 Object.assign(env,{MODE:'invitation',PILOT_ORIGIN:origin,PILOT_GAME_ENABLED:'1',PILOT_EVIDENCE_ENABLED:'1',PILOT_VOLT_ENABLED:'1',VOLT_ENGINE:engine});
 let code,now=Date.UTC(2026,11,15,1),posts=0;
 t.mock.method(Date,'now',()=>now);
 const worker=createWorker({mail:async(_,init)=>{code=JSON.parse(init.body).text.match(/[0-9]{8}/)[0];return Response.json({})}});
 const jar=new Map();
 t.mock.method(globalThis,'fetch',async(path,opt)=>{
  assert.ok(path.startsWith('/member-api/'));
  if(path.endsWith('/finish')){posts++;assert.deepEqual(Object.keys(JSON.parse(opt.body)).sort(),['id','log','scope','score'])}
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
 await api('request',{email:'test@example.invalid',lang:'en',consent:true});
 await api('verify',{code,device:'personal'});
 const {scope,profile:{earned,...profile}}=await api('me');
 await api('profile',{scope,revision:0,profile:{...profile,name:'TrialVolt'}});
 db.db.exec('UPDATE dc_gate SET opened=0');
 for(const mode of [0,1,2,3,4,5])for(const speed of [1,2]){
  const ticket=await startVolt(mode,speed,0,2),{run,log}=play(ticket,mode);
  now+=Math.max(65000,Math.ceil(run.ticks*1000/(engine.FPS*speed)));
  assert.deepEqual(await finishVolt(ticket,run,log),{status:'ok',place:1});
  const top=await topVolt(mode,speed);
  assert.deepEqual(top.results,[{nickname:'TrialVolt',score:run.points,mine:1,place:1}]);
  await assert.rejects(finishVolt(ticket,run,log));
  const next=await startVolt(mode,speed,0,2),count=posts;
  assert.equal((await finishVolt(next,run,log)).status,'old');assert.equal(posts,count);
  assert.equal((await finishVolt(next,{retired:true},log)).status,'local');
  await assert.rejects(finishVolt(next,{points:run.points+1},'0'));
 }
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM dc_best').get().n,12);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
 await api('logout',{scope});await assert.rejects(topVolt(1,1),/login/);
});