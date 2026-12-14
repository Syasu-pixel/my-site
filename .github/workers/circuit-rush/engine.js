// Compiled together with world.js by build.mjs. Each call owns its own game,
// random order bag, inputs, temporary discoveries, effects and scoreboard.
function makeShift(stage) {
 const window={parent:{}},navigator={language:'ja'},localStorage={getItem(){return null},setItem(){}};
 const sounds=new Set(), sparks=[];
 function sfx(code){ sounds.add(code) }
 function endShift(){ state='result' }
 function serverSpark(p,col,n){ if(sparks.length<12)sparks.push([p.x,p.y,col,n]) }
 /* SHARED RULES */
 /* TEAMMATE */
 level=stage; players=2; practice=false; state='play'; newShift(); game.started=true;
 const keys=[['KeyA','KeyD','KeyW','KeyS'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']];
 function move(i,mask){
  for(const [bit,code] of keys[i].entries())if(mask&(1<<bit))input.add(code);else input.delete(code)
 }
 // A player can click Build as their last delivery lands on this client.
 // Remember the click only for that worker's already queued trip. The client
 // never creates parts, chooses a result, or changes a machine's duration.
 function commit(i,m){
  const p=game.crew[i],s=(m.bench==='A'||m.bench==='B')&&all(m.bench)[0];
  if(!s||s.run||s.item||typeof m.parts!=='string'||!/^[LRIMSC]{1,6}$/.test(m.parts))return;
  if(m.after&&p.tasks.at(-1)===s){
   if(p.commit||m.before!==s.items||p.tasks.filter(q=>q===s).length!==1)return;
   p.commit={s,before:s.items,parts:m.parts,expires:game.elapsed+2.75};
  }else if(s.items===m.parts)pressBuild(p,s)
 }
 // Validate a real hand-to-bench transfer on the very same simulation tick.
 // A teammate reaching the expected recipe cannot substitute for this trip.
 function checkHands(){
  for(const p of game.crew){
   const c=p.commit;if(!c)continue;
   if(game.bot?.seat===p.id){p.commit=null;continue}
   const h=held(p);
   c.ready=p.tasks[0]===c.s&&c.before===c.s.items&&
    (h?'LRMSci'.includes(h)&&c.parts===c.before+h.toUpperCase():c.parts===c.before.slice(0,-1))
  }
 }
 function finishClicks(){
  for(const p of game.crew){
   const click=p.commit;if(!click)continue;
   const s=click.s;
   if(p.tasks.includes(s)&&!s.item&&!s.run&&game.elapsed<click.expires&&s.items===click.before)continue;
   p.commit=null;
   if(state==='play'&&game.bot?.seat!==p.id&&game.elapsed<click.expires&&
      click.ready&&!p.tasks.includes(s)&&dist(p,s)<=1.48&&s.items===click.parts&&
      (click.parts.length>click.before.length?!p.item:held(p).toUpperCase()===click.before.at(-1)))pressBuild(p,s)
  }
 }
 function command(i,m){
  if(state!=='play')return;
  const p=game.crew[i];
  if(m.op==='cancel'||m.op==='action'||m.op==='move'||m.op==='pass'||m.op==='walk')p.commit=null;
  if(m.op==='pass')game.crew[1-i].commit=null;
  switch(m.op){
   case 'commit':commit(i,m);break;
   case 'move': if(Number.isInteger(m.keys)&&m.keys>=0&&m.keys<=15)move(i,m.keys);break;
   case 'walk': {
    const {x,y}=m;
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>10||y<0||y>6)return;
    orderWalk(p,cell(x,y)||{x,y});break
   }
   case 'build': if(m.bench==='A'||m.bench==='B')pressBuild(p,all(m.bench)[0]);break;
   case 'action':control(p);break;
   case 'dash':dash(p);break;
   case 'pass':handoff(p);break;
   case 'cancel':p.route=[];p.tasks=[];p.saved=null;break;
  }
 }
 const round=n=>Math.round(n*1000)/1000;
 // Encode graph edges as indices. The browser reconnects them to its own
 // board/crew objects, including jobs and interrupted inspections.
 function snapshot(){
  const g=game,id=s=>g.stations.indexOf(s),a=g.alert;
  const station=[];
  for(const [i,s] of g.stations.entries()){
   if(s.item||s.items||s.pulse||s.run||s.busy||s.progress)
    station.push([i,s.items,s.item,round(s.pulse),round(s.progress),s.busy?.id,
     s.run&&[round(s.run.left),s.run.duration,s.run.operator.id,s.run.output]])
  }
  const crew=g.crew.map(p=>[round(p.x),round(p.y),round(p.dx),round(p.dy),round(p.step),+p.moving,p.item,
   round(p.hop),+p.acted,+p.pointer,p.tasks.map(s=>s.k?id(s):[s.x,s.y]),p.route.map(q=>[q.x,q.y]),
   p.job&&[id(p.job.s),round(p.job.left),p.job.duration,!!p.job.rescue],round(p.dash),round(p.cool)]);
  const stats={};
  for(const k of ['time','score','sent','combo','top','team','boost','motor','elapsed','miss','defects','discarded','hearts','passCount'])
   stats[k]=round(g[k]);
  const data={guardedBuild:true,stats,crew,station,repairs:g.repairs,flights:g.flights,queue:g.queue,
   alert:a&&[a.kind,id(a.at),round(a.age),a.phase,a.carrier?.id,a.worker?.id],
   recovery:g.recovery&&[id(g.recovery.s),g.recovery.left,g.recovery.kind],
   note:g.msg&&[g.msg.ja,g.msg.en,g.msg.bad],sounds:[...sounds],sparks:sparks.splice(0),
   made:Object.keys(prefs).filter(k=>k.startsWith('made.')).map(k=>k.slice(5))};
  sounds.clear();return data
 }
 function step(ms){
  // A scheduler delay cannot skip an interaction or run a runaway catch-up loop.
  for(let left=Math.min(ms,300);left>0&&state==='play';){
   const seconds=Math.min(1/90,left/1000);
   if(game.bot)runTeammate();
   checkHands();tick(seconds);finishClicks();left-=seconds*1000;
   if(left<1e-6)break
  }
  return state==='result'
 }
 return {command,move,snapshot,step,takeover,request}
}
