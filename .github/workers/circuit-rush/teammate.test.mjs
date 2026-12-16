// node build.mjs && node teammate.test.mjs
// Simulate time in the compiled shift. Tests never open an administrative
// command in the live worker. Only the in-memory test module exposes fixtures.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
let source=readFileSync(new URL('./build/worker.mjs',import.meta.url),'utf8');
source=source.replace('return {command,move,snapshot,step,takeover,request}',
 'return {command,move,snapshot,step,takeover,request,game,all,interact,pressBuild,take}');
const {makeShift,WorkshopHub}=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {makeShift}').toString('base64'));
const advance=(sim,ms)=>{
 for(let n=ms;n>0;n-=100)if(sim.step(Math.min(100,n)))break
};
const one=(sim,k)=>sim.all(k)[0];
const runTo=(sim,predicate,max=15000)=>{
 for(let n=0;n<max&&!predicate();n+=50)sim.step(50);
 assert(predicate(),String(predicate))
};
const rnd=Math.random;
let seed=4390;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
try{
 for(let stage=0;stage<24;stage++){
  for(const seat of [0,1]){
   const sim=makeShift(stage),g=sim.game;
   sim.takeover(seat);
   advance(sim,g.time*1000+500);
   assert.equal(g.time,0);
   assert(g.sent>=3,'stalled on '+stage+' / '+seat);
   assert.equal(g.defects,0);
   if(stage===5||stage===23)for(const k of ['S','K','J'])assert(g.repairs[k]>0,k)
  }
 }
 console.log('Both seats on all 24 stages, no premature builds, fire/power/belt repairs OK');
}finally{Math.random=rnd}
{
 const s=makeShift(6),[human]=s.game.crew,A=one(s,'A'),B=one(s,'B');
 s.take(human,'R');s.interact(human,A);
 s.takeover(1);s.request(1);advance(s,2300);
 assert.equal(A.items,'R');assert(!A.run&&!A.item);
 assert(B.items||B.run||B.item);
 s.take(human,'R');s.interact(human,A);
 assert.equal(A.items,'RR');assert(s.pressBuild(human,A));
 assert.equal(A.run.output.r,'RR');
 console.log('Human R to RR protected while bot works B');
}
{
 const s=makeShift(4),[human,bot]=s.game.crew,T=one(s,'T');
 s.take(human,{kind:'U',who:1,r:'IMS',order:1});s.interact(human,T);
 advance(s,1400);
 s.command(0,{op:'walk',x:T.x,y:T.y});s.command(0,{op:'walk',x:5,y:0});
 s.interact(bot,one(s,'E'));
 assert.equal(s.game.alert.carrier,bot);s.takeover(1);
 runTo(s,()=>s.game.sent===1);
 assert.equal(s.game.repairs.S,1);assert.equal(s.game.team,1);
 assert.equal(s.game.crew[0].tasks.length,0);
 console.log('Extinguisher retained, human test and shipment queue preserved');
}
{
 const s=makeShift(8),p=s.game.crew[0],A=one(s,'A');
 s.take(p,'C');s.interact(p,one(s,'W'));advance(s,600);
 const job=p.job;s.takeover(0);assert.equal(p.job,job);
 advance(s,400);assert(p.job);advance(s,200);assert(!p.job);
 runTo(s,()=>s.game.sent>0);
 assert(!A.run||A.run.output.kind!=='Z');
 const u=makeShift(6),q=u.game.crew[1];
 u.take(q,{kind:'Z',who:2,r:'L'});u.takeover(1);
 runTo(u,()=>u.game.discarded===1);assert.equal(u.game.sent,0);
 console.log('Partial crimp keeps its timing, defects safely discarded');
}
{
 const hub=new WorkshopHub(),now=Date.now();
 const room=()=>({people:[{seat:0,offline:now,token:'one'},{seat:1,offline:now+1200,token:'two'}],
  phase:'hold',deadline:now+15000,sim:makeShift(6),stage:6});
 const empty=room();hub.rooms.add(empty);
 hub.update(empty,now+15000);assert.equal(empty.phase,'hold');
 hub.update(empty,now+16200);assert(!hub.rooms.has(empty));assert(!empty.sim.game.bot);
 const r=room();hub.rooms.add(r);hub.update(r,now+15000);
 const c={ws:{send(){},close(){}}};hub.resume(c,'two',now+15200);
 assert.equal(r.phase,'play');assert.equal(r.bot,0);assert.equal(c.peer.seat,1);
 assert.equal(r.sim.game.elapsed,0);
 console.log('Overlapping disconnects, independent grace periods, no bot-only rooms');
}
