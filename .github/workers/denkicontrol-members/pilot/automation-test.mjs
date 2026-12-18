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

test('a retry reads the encrypted object and detects same-size corruption without overwriting evidence',async()=>{
 const items=new Map(),tick={cron:rehearsalCron,scheduledTime:Date.now()};
 let writes=0;
 const bucket={head:k=>items.get(k),get:k=>items.get(k),async put(k,v,o){
  writes++;
  const obj={etag:crypto.randomUUID(),customMetadata:o.customMetadata,size:v.length,arrayBuffer:()=>v.buffer.slice(0),json:()=>JSON.parse(v)};
  items.set(k,obj);return obj;
 }};
 const receipt=await weeklyRehearsal(tick,bucket);
 assert.match(receipt.sha256,/^[a-f0-9]{64}$/);
 const key='synthetic-weekly/v1/'+receipt.week%13+'.bin';
 const object=items.get(key),read=object.arrayBuffer;
 object.arrayBuffer=()=>{const bytes=read();new Uint8Array(bytes)[14]^=1;return bytes};
 await assert.rejects(weeklyRehearsal(tick,bucket),/checksum mismatch/);
 object.arrayBuffer=()=>read().slice(1);
 await assert.rejects(weeklyRehearsal(tick,bucket),/checksum mismatch/);
 bucket.get=k=>k===key?null:items.get(k);
 await assert.rejects(weeklyRehearsal(tick,bucket),/unexpected synthetic object/);
 assert.equal(writes,2);
 assert.deepEqual(items.get('synthetic-weekly/v1/latest.json').json(),receipt);
});

test('manual checks at 19 and 21 JST read back independent copies without touching earlier or weekly files',async t=>{
 const start=Date.UTC(2026,11,15,10);
 t.mock.timers.enable({apis:['Date'],now:start});
 const files=new Map(),reads=[];
 const bucket={head:k=>files.get(k),get(k){reads.push(k);return files.get(k)},async put(k,v,o){
  assert.match(k,/^synthetic-manual\/v2\/[0-9]+\/latest\.(json|bin)$/);
  assert.ok(!files.has(k));
  const obj={etag:crypto.randomUUID(),customMetadata:o.customMetadata,size:v.length,arrayBuffer:()=>v.buffer.slice(0),json:()=>JSON.parse(v)};
  files.set(k,obj);return obj;
 }};
 for(const hours of [0,2]){
  const scheduledTime=start+hours*3600000;
  t.mock.timers.setTime(scheduledTime);
  const tick={manual:true,cron:rehearsalCron,scheduledTime};
  const result=await weeklyRehearsal(tick,bucket);
  assert.equal(result.verified,1);assert.equal(result.stamp,scheduledTime/1000);
  assert.equal(result.status,undefined);
  assert.ok(reads.filter(k=>k==='synthetic-manual/v2/'+Math.floor(scheduledTime/3600000)+'/latest.bin').length>=2);
  assert.equal((await weeklyRehearsal(tick,bucket)).status,'already checked');
 }
 assert.equal(files.size,4);
});
import {manualRecovery} from './storage-preview.mjs';
test('manual persistent read decrypts each time without rewriting corrupt or inaccessible objects',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,11,15,10)});
 const map=new Map(),key='a'.repeat(64);
 const b={head:k=>map.get(k),get:k=>map.get(k),put(k,v,o){
  assert.match(k,/^synthetic-manual\/v3\/[0-9]+\/latest.bin$/);
  assert.equal(o.onlyIf.etagDoesNotMatch,'*');assert.ok(!map.has(k));
  const row={etag:'one',customMetadata:o.customMetadata,size:v.length,arrayBuffer:()=>v.buffer.slice(0)};
  map.set(k,row);return row;
 }};
 await assert.rejects(manualRecovery(b),/settings/);
 assert.equal((await manualRecovery(b,key)).repeat,false);
 await assert.rejects(manualRecovery(b,'b'.repeat(64)));
 assert.equal((await manualRecovery(b,key)).repeat,true);
 const row=[...map.values()][0],read=row.arrayBuffer;
 row.arrayBuffer=()=>{const buf=read();new Uint8Array(buf)[16]^=1;return buf};
 await assert.rejects(manualRecovery(b,key));assert.equal(map.size,1);
 t.mock.timers.tick(7200000);assert.equal((await manualRecovery(b,key)).repeat,false);assert.equal(map.size,2);
});
