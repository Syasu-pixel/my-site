import {test} from 'node:test';
import assert from 'node:assert/strict';
import {weeklyRehearsal,rehearsalCron} from './storage-preview.mjs';
test('synthetic weekly schedule verifies, handles retries, rotates thirteen slots without D1',async t=>{
 const items=new Map(),start=Date.UTC(2026,11,20,18);
 t.mock.timers.enable({apis:['Date'],now:start});
 const bucket={head:k=>items.get(k),get:k=>items.get(k),async put(k,v,o){
  assert.ok(k.startsWith('synthetic-weekly/v1/'));
  const before=items.get(k);
  if(k.endsWith('.bin'))assert.deepEqual(o.onlyIf,before?{etagMatches:before.etag}:{etagDoesNotMatch:'*'});
  const obj={etag:crypto.randomUUID(),customMetadata:o.customMetadata,size:v.length,arrayBuffer:()=>v.buffer,json:()=>JSON.parse(v)};
  items.set(k,obj);return obj;
 }};
 await assert.rejects(weeklyRehearsal({cron:'wrong',scheduledTime:start},bucket));
 for(let n=0;n<14;n++){
  const tick={cron:rehearsalCron,scheduledTime:start+n*604800000};
  t.mock.timers.setTime(tick.scheduledTime+5000);
  assert.equal((await weeklyRehearsal(tick,bucket)).verified,1);
  assert.equal((await weeklyRehearsal(tick,bucket)).status,'already checked');
  assert.equal(items.size,Math.min(n+1,13)+1);
 }
 await assert.rejects(weeklyRehearsal({cron:rehearsalCron,scheduledTime:start},bucket));
});
test('manual check never suppresses scheduled verification or overwrites its receipt',async()=>{
 const items=new Map(),tick={cron:rehearsalCron,scheduledTime:Date.now()};
 const bucket={head:k=>items.get(k),get:k=>items.get(k),async put(k,v,o){
  const obj={etag:crypto.randomUUID(),customMetadata:o.customMetadata,size:v.length,arrayBuffer:()=>v.buffer,json:()=>JSON.parse(v)};
  items.set(k,obj);return obj;
 }};
 const manual={...tick,manual:true};
 assert.equal((await weeklyRehearsal(manual,bucket)).source,'manual');
 assert.equal(items.has('synthetic-weekly/v1/latest.json'),false);
 const auto=await weeklyRehearsal(tick,bucket);
 assert.equal(auto.source,'scheduled');assert.equal(auto.verified,1);assert.equal(auto.status,undefined);
 assert.equal((await weeklyRehearsal(manual,bucket)).status,'already checked');
 const key='synthetic-weekly/v1/latest.json';
 assert.deepEqual(await items.get(key).json(),auto);
 items.get(key).json=()=>({...auto,verified:0});
 const repaired=await weeklyRehearsal(tick,bucket);
 assert.equal(repaired.verified,1);assert.notEqual(repaired.etag,auto.etag);
});
