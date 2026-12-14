// Run with: node build.mjs && node press.test.mjs
import {strict as assert} from 'node:assert';
import {makeShift} from './build/http/game.js';

function fixture(stage=6){
 const sim=makeShift(stage),g=sim.dump().game;
 const station=k=>g.stations.find(s=>s.k===k),s=station('A'),[p,q]=g.crew;
 const walk=k=>{const {x,y}=station(k);sim.command(0,{op:'walk',x,y})};
 const run=ms=>{for(let i=0;i<ms;i+=25)sim.step(Math.min(ms-i,25))};
 const press=(parts='R',before='',after=true)=>sim.command(0,{op:'commit',bench:'A',parts,before,after});
 assert(sim.snapshot().guardedBuild);
 return {sim,g,p,q,s,walk,run,press}
}

{
 const {p,s,walk,run,press}=fixture();
 walk('R');walk('A');press();
 assert(!s.run&&!s.items);
 run(1925);
 assert.equal(s.run?.output.r,'R');
 assert.equal(s.run.operator,p);
 assert.equal(s.run.output.kind,'U');
 assert.equal(s.run.duration,1.3);
 const job=s.run;
 press();assert.equal(s.run,job);
 run(1500);assert.equal(p.item?.kind,'U');
}
{
 const {sim,s,walk,run,press}=fixture();
 walk('R');walk('A');run(2000);
 press('RR','R',false);press('R?');assert(!s.run&&s.items==='R');
 press();assert.equal(s.run?.output.r,'R');
 // Existing clients keep the same build command.
 const b=sim.dump().game.stations.find(s=>s.k==='B');
 b.items='R';sim.command(1,{op:'build',bench:'B'});assert.equal(b.run?.output.kind,'U')
}
for(const issue of ['cancel','parts changed','invalid delivery','timeout','bot']){
 const {sim,p,q,s,walk,run,press}=fixture();
 walk('R');walk('A');press();run(1000);
 assert.equal(p.item?.kind,'R');
 assert(p.commit);
 if(issue==='cancel')sim.command(0,{op:'cancel'});
 if(issue==='parts changed'){
  // The other player places a matching R first. Do not build either R or RR.
  q.x=4;q.y=2;q.item={kind:'R',who:2};
  sim.command(1,{op:'action'});
  assert.equal(s.items,'R')
 }
 if(issue==='invalid delivery')p.item={kind:'C',who:1};
 if(issue==='timeout')p.job={s:{},left:4,duration:4};
 if(issue==='bot')sim.takeover(0);
 run(issue==='timeout'?2100:issue==='bot'?10:1000);
 assert(!p.commit&&!s.run,issue);
}
{
 const {s,walk,run,press}=fixture(0);
 walk('L');walk('A');run(2400);
 assert.equal(s.items,'L');
 press('L','',false);
 assert.equal(s.run?.output.kind,'Z','intentional early assembly still creates a defect');
}
console.log('Guarded build, duplicate, teammate conflict, cancellation, invalid/expired input, bot, legacy and defects OK');
