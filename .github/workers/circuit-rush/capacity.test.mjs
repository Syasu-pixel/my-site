// node build.mjs && node capacity.test.mjs (Node 24, no external traffic)
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {serve} from './build/http/pool.js';
const database=new DatabaseSync(':memory:');
database.exec("CREATE TABLE sessions(id INTEGER PRIMARY KEY, revision INTEGER NOT NULL,updated INTEGER NOT NULL,waiting INTEGER NOT NULL,payload TEXT NOT NULL)");
const db={prepare(sql){const st=database.prepare(sql);return {bind(...args){return {
 async first(){return st.get(...args)},async run(){return {meta:st.run(...args)}},async all(){return {results:st.all(...args)}}
}}}}};
const peer=()=>({key:crypto.randomUUID()});
const clock=Date.now;
let now=clock();
Date.now=()=>now;
const call=async(p,...ops)=>{
 for(let n=0;n<10;n++){
  const req=new Request('https://test.example/v1/workshop',{method:'POST',
   headers:{Origin:'https://denkicontrol.com','Content-Type':'text/plain'},
   body:JSON.stringify({...p,lines:ops.map(m=>JSON.stringify(m))})});
  const r=await serve(req,db);
  assert.equal(r.status,200);
  const data=await r.json();if(data.retry)continue;
  if(data.slot!=null)p.slot=data.slot;
  return data.messages.map(JSON.parse)
 }
 assert.fail('no response')
};
const join={op:'join',stage:6,queue:true},ready={op:'ready',yes:true},leave={op:'leave'};
const status=async()=> (await call(peer(),{op:'capacity'}))[0];
const clear=p=>call(p,leave);
const seat=messages=>messages.find(m=>m.type==='room');
const frame=messages=>messages.findLast(m=>m.type==='frame')?.data;
const walk=(x,y)=>({op:'walk',x,y});
try{
 assert.equal((await status()).used,0);
 const players=Array.from({length:10},peer);
 const joined=await Promise.all(players.map(p=>call(p,join)));
 const rooms=new Set(joined.map(m=>seat(m).room));
 assert.equal(rooms.size,5);
 const groups=[...rooms].map(id=>players.filter((p,i)=>seat(joined[i]).room===id));
 assert(groups.every(g=>g.length===2));
 assert.equal((await status()).ready,5);assert.equal((await status()).playing,0);
 await Promise.all(players.map(p=>call(p,ready)));
 now+=3050;
 const started=await Promise.all(players.map(p=>call(p)));
 assert.equal((await status()).playing,5);
 const pairs=groups.map(g=>g.sort((a,b)=>seat(started[players.indexOf(a)]).seat-seat(started[players.indexOf(b)]).seat));
 const [a,b,third,exit]=Array.from({length:4},peer);
 for(const [i,p] of [a,b,third,exit].entries()){
  const m=(await call(p,join))[0];assert.equal(m.position,i+1);assert.equal(m.playing,5);assert.equal(p.slot,0)
 }
 await clear(exit);assert.equal((await status()).queued,3);
 assert.equal((await call(peer(),{op:'join',stage:6}))[0].why,'busy');
 for(const [p] of pairs)await call(p,walk(0,1),walk(4,3));
 now+=1950;
 for(const [p] of pairs)await call(p,{op:'commit',parts:'R',bench:'A'});
 now+=1500;
 for(const [p] of pairs)await call(p,walk(2,1));
 now+=1100;
 for(const [,q] of pairs)await call(q,walk(2,1),walk(5,0));
 now+=4400;
 for(const [p,q] of pairs){
  const x=frame(await call(p)),y=frame(await call(q));
  assert.equal(x.stats.sent,1);assert.equal(x.stats.score,y.stats.score)
 }
 console.log('5 separate pairs matched, assembled, tested, shipped, and agreed on score');
 for(const p of [a,b,third])await call(p);
 const [p,q]=pairs[0],token=seat(started[players.indexOf(p)]).token;
 await call(p,{op:'away'});assert.equal((await status()).hold,1);
 assert.equal((await call(a))[0].position,1);
 const back=peer();
 assert.equal(seat(await call(back,{op:'resume',token})).phase,'play');
 await clear(back);assert((await call(q)).some(m=>m.why==='left'));
 assert.equal((await call(b))[0].position,2);
 const entered=seat(await call(a));assert.equal(entered.phase,'wait');
 assert.equal((await call(third))[0].position,2);
 const paired=seat(await call(b));assert.equal(paired.room,entered.room);assert.equal(paired.phase,'ready');
 assert.equal((await call(third))[0].position,1);
 await clear(a);await clear(b);
 now+=17500;
 assert.equal((await status()).queued,0);
 assert.equal((await call(third))[0].why,'queueExpired');
 console.log('FIFO, cancellation, held seat, reconnection, auto-admission and stale entry cleanup passed')
}finally{Date.now=clock;database.close()}

// The optional persistent transport enforces the same limit and order.
{
 const {WorkshopHub}=await import('./build/worker.mjs');
 const hub=new WorkshopHub();
 const connect=()=>{
  const messages=[];
  const ws={readyState:1,send:s=>messages.push(JSON.parse(s)),close(){this.readyState=3}};
  const c={ws,peer:null,seen:Date.now(),budget:40,window:Date.now()};
  hub.connections.add(c);
  const send=m=>hub.receive(c,JSON.stringify(m));
  send(join);return {messages,send}
 };
 const occupants=Array.from({length:10},connect);
 assert.equal(hub.rooms.size,5);
 const first=connect(),cancel=connect(),next=connect();
 assert.equal(next.messages.at(-1).position,3);cancel.send(leave);
 assert.equal(next.messages.at(-1).position,2);
 occupants[0].send(leave);
 assert.equal(seat(first.messages).phase,'ready');
 assert.equal(next.messages.at(-1).position,1);
 occupants[1].send(leave);
 assert.equal(next.messages.at(-1).phase,'ready');
 assert.equal(hub.rooms.size,5);
 assert.equal(hub.line.length,0);
 console.log('Persistent transport keeps 5 rooms, first-in order and cancellation')
}
