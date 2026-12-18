// npm install --no-save miniflare@5.20261208.1 ws@8.23.1
// node build.mjs && node match.test.mjs
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {WebSocket} from 'ws';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
const scriptPath=fileURLToPath(new URL('./build/worker.mjs',import.meta.url));
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:'rush',modules:true,scriptPath,compatibilityDate:'2026-11-01',bindings:{WEB_ORIGIN:'self'},durableObjects:{HUB:{className:'WorkshopHub',useSQLite:true}}}],host:'127.0.0.1'}));
const origin=(await mf.ready).origin,addr=origin.replace('http:','ws:')+'/v1/workshop';
const sockets=[];
async function until(pred,time=5500){
 const limit=Date.now()+time;
 while(!pred()){if(Date.now()>limit)throw Error('timeout '+pred);await delay(20)}
}
function connect(stage,token){
 const ws=new WebSocket(addr,{origin});sockets.push(ws);
 const peer={ws,room:{},send:(op,fields={})=>ws.send(JSON.stringify({op,...fields}))};
 ws.on('message',raw=>{
  const m=JSON.parse(raw);
  if(m.type==='room')peer.room=m;
  if(m.type==='end')peer.why=m.why;
  if(m.type==='frame'){peer.data=m.data;peer.bot=m.bot;peer.done=m.done}
  if(m.type==='signal')peer.signal=m;
 });
 ws.on('open',()=>peer.send(token?'resume':'join',token?{token}:{stage}));
 const ping=setInterval(()=>{if(ws.readyState===1)peer.send('ping')},2000);
 ws.on('close',()=>clearInterval(ping));return peer
}
try{
 const bad=new WebSocket(addr,{origin:'https://invalid.example'});let rejected=false;
 bad.on('error',e=>{rejected=e.message.includes('403')});await until(()=>rejected);
 const malformed=connect(-1);await until(()=>malformed.why==='invalid');
 const a=connect(6);await until(()=>a.room.phase==='wait');
 const b=connect(22);await until(()=>a.room.phase==='ready'&&b.room.phase==='ready');
 assert.equal(a.room.room,b.room.room);assert.equal(b.room.stage,6);assert.equal(b.room.seat,1);assert.notEqual(b.room.token,a.room.token);
 const c=connect(3);await until(()=>c.room.phase==='wait');assert.notEqual(c.room.room,b.room.room);
 const d=connect(1);await until(()=>d.room.phase==='ready');d.send('leave');await until(()=>c.room.phase==='wait');c.send('leave');
 a.send('ready',{yes:true});await until(()=>b.room.ready[0]);assert.equal(a.room.phase,'ready');assert(!a.data);
 b.send('ready',{yes:true});await until(()=>b.room.phase==='count');await until(()=>a.data&&b.data);
 assert.deepEqual(a.data.queue,b.data.queue);console.log('Matched across preferences. Blocked third seat. Countdown OK');
 a.send('signal',{code:1});await until(()=>b.signal?.code===1&&b.signal.seat===0);
 b.send('move',{keys:2,seat:0});await until(()=>a.data.crew[1][0]>6.3);b.send('move',{keys:0});
 assert.equal(a.data.crew[0][0],4);
 const spots='D50 A43 B63 T21 P81 R01 L94 X06 P96 P46'.split(' ');
 const walk=(p,k)=>{const s=spots.find(x=>x[0]===k);p.send('walk',{x:+s[1],y:+s[2]})};
 walk(a,'R');walk(a,'A');
 await until(()=>b.data.station.some(s=>s[0]===1&&s[1]==='R'));
 b.send('build',{bench:'A',score:900});a.send('build',{bench:'A'});
 await until(()=>a.data.station.some(s=>s[6]));
 assert.equal(b.data.stats.score,0);
 await until(()=>a.data.station.some(s=>s[2]?.kind==='U')||a.data.crew[0][6]?.kind==='U');
 if(!a.data.crew[0][6])walk(a,'A');
 walk(a,'T');await until(()=>b.data.station.some(s=>s[0]===3&&s[4]>0));
 const ticket=b.room.token;b.ws.terminate();await until(()=>a.room.phase==='hold');
 const frozen=a.data.stats.time;await delay(450);assert.equal(a.data.stats.time,frozen);
 const e=connect(0,ticket);await until(()=>e.data&&a.room.phase==='play');
 assert.equal(e.room.seat,1);assert.notEqual(e.room.token,ticket);assert.equal(e.room.room,a.room.room);
 walk(e,'T');walk(e,'D');await until(()=>e.data.stats.sent===1&&a.data.stats.sent===1,8000);
 assert.equal(a.data.stats.score,e.data.stats.score);assert.equal(e.data.stats.team,1);
 console.log('Input ownership, simultaneous build, paused reconnect, team delivery:',e.data.stats.score);
 const rogue=connect(0,ticket);await until(()=>rogue.why==='expired');
 // Run a second room in parallel. The missing first player has a resistor,
 // while 2P remains connected. Use the actual server clock and close event.
 const missing=connect(6);await until(()=>missing.room.phase==='wait');
 const human=connect(6);await until(()=>human.room.phase==='ready');
 for(const u of [missing,human])u.send('ready',{yes:true});
 await until(()=>human.data&&missing.data);
 walk(missing,'R');await until(()=>human.data.crew[0][6]?.kind==='R');
 const oldToken=missing.room.token;
 missing.ws.terminate();await until(()=>human.room.phase==='hold');
 const started=Date.now(),paused=human.data;
 assert.equal(human.room.left,15000);
 await delay(14000);
 assert.equal(human.room.phase,'hold');assert.deepEqual(human.data,paused);
 await until(()=>human.room.phase==='play'&&human.bot===0);
 assert(Date.now()-started>=14900);
 assert.equal(human.room.seat,1);assert.equal(human.room.bot,0);
 assert.equal(human.data.crew[0][6]?.kind,'R');
 assert(Math.abs(paused.stats.time-human.data.stats.time)<.5);
 const late=connect(6,oldToken);await until(()=>late.why==='expired');
 human.send('signal',{code:1});await until(()=>human.signal?.code===1);
 await until(()=>human.data.stats.sent>=1,16000);
 assert.equal(human.data.stats.defects,0);
 console.log('15s grace, 1P bot, carried part, late resume denied, independent shipment',human.data.stats.score);
 const keep=human.room.token;
 human.ws.terminate();await until(()=>human.ws.readyState===3);await delay(350);
 const back=connect(6,keep);await until(()=>back.data);
 assert.equal(back.room.seat,1);assert.equal(back.bot,0);assert(back.data.stats.sent>=1);
 if(process.argv.includes('--full')){
  await until(()=>a.room.phase==='result'&&e.room.phase==='result',98000);
  assert.equal(e.data.stats.time,0);assert.deepEqual(a.data.stats,e.data.stats);
  a.send('again');await until(()=>e.room.ready[0]);e.send('again');await until(()=>a.room.phase==='ready'&&a.room.stage===7);
  console.log('Real-time finish and two-party next stage OK')
 }
 if(process.argv.includes('--full')){
  await until(()=>back.done&&back.room.phase==='result',32000);
  assert.equal(back.bot,0);assert.equal(back.room.bot,0);
  back.send('again');await delay(250);assert.equal(back.room.phase,'result');
  assert.equal(back.data.stats.defects,0);
  console.log('Bot flag retained at results, no automatic bot rematch',back.data.stats.sent)
 }
 back.send('leave');
 e.send('leave');await until(()=>a.why==='left'||a.room.phase==='wait');
 console.log('Departure OK')
 if(a.room.phase==='wait')a.send('leave');
 // Lesson 5 exercises the graph of the worker, interrupted tester,
 // extinguisher carrier and repair job without injecting any game state.
 const first=connect(4);await until(()=>first.room.phase==='wait');
 const second=connect(0);await until(()=>second.room.phase==='ready');
 first.send('ready',{yes:true});second.send('ready',{yes:true});
 await until(()=>first.data&&second.data);
 const at=(p,...cells)=>cells.forEach(xy=>p.send('walk',{x:Math.floor(xy/10),y:xy%10}));
 at(second,56,34);await until(()=>first.data.station.some(s=>s[0]===6&&s[1]==='M'));
 second.send('build',{bench:'A'});
 await until(()=>first.data.stats.defects===1&&second.data.crew[1][6]?.kind==='Z');
 at(second,41,50);await until(()=>second.data.crew[1][10].length>0);
 await until(()=>second.data.crew[1][10].length===0);
 assert.equal(second.data.crew[1][6].kind,'Z');assert.equal(first.data.stats.sent,0);
 at(second,6);await until(()=>first.data.stats.discarded===1);
 at(first,10,22,22,34);at(second,56,34,4,34);
 await until(()=>first.data.station.some(s=>s[0]===6&&s[1].length===3),12000);
 first.send('build',{bench:'A'});await until(()=>first.data.crew[0][6]?.kind==='U'||first.data.station.some(s=>s[2]?.kind==='U'));
 if(!first.data.crew[0][6])at(first,34);
 at(first,41,41,50);await until(()=>second.data.alert?.[3]==='alarm',6500);
 const frozenTest=first.data.station.find(s=>s[0]===8)[4];
 await delay(350);assert.equal(frozenTest,second.data.station.find(s=>s[0]===8)[4]);
 at(second,76,41);
 await until(()=>first.data.alert?.[4]===1);
 await until(()=>first.data.repairs.S===1&&second.data.repairs.S===1,7500);
 await until(()=>first.data.stats.sent===1&&second.data.stats.sent===1);
 console.log('Premature build, blocked test, discard, frozen fire, 2P spray and resumed 1P delivery OK');
 first.send('leave');await until(()=>second.why==='left')
}finally{
 for(const ws of sockets)if(ws.readyState===1)ws.close();
 await mf.dispose()
}
