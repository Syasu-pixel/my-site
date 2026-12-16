'use strict';
// Combat uses fixed time steps. Coordinates run from the workshop to the rival gate.
const LBASE=92,RBASE=1058,MAX=1150;
const crews=[
[[0],[0,0,1],[1,1,0],[2,0,0],[0,1,3,0],[0,1,0,2]],
[[2,0,1],[4,0,2],[1,3,1,0],[0,1,1,4],[2,3,0,4],[4,0,1,3]],
[[1,5,0],[2,6,1],[1,4,1,5],[2,0,6,3],[5,3,1,2],[0,2,5,1]],
[[7,0,1],[1,7,4],[8,1,0],[2,7,6,0],[4,1,7,8],[8,0,3,1]],
[[9,3,1],[10,1,4],[5,9,7,2],[3,6,8,1],[11,0,10,5],[9,1,7,4]],
[[8,6,11,0],[11,10,5,1],[4,8,9,3],[2,6,5,10,11],[10,8,6,7,9],[11,3,0,10,5]]];
const limit=(n,h)=> (boss(n)?89:62)+chapter(n)*3+(h?12:0);
const costGen=l=>[110,195,315,470,Infinity][l];
const income=(l,d=P)=>(18+l*8)*(1+d.tech[2]*.05);
const earning=(n,h,first,stars)=>Math.round((90+chapter(n)*20+(boss(n)?80:0))*(h?1.4:1)*(first?1:.38))+stars*28;
function battle(n,h=false,endless=false){
 const w=chapter(n),b=boss(n)&&!endless;
 const health=1280*(1+.15*P.tech[0]);
 const rival=(n===0?465:810+n*36+(b?380:0))*(h?1.6:1);
 const base=(s,x,hp)=>({s,x,hp:Math.round(hp),max:Math.round(hp),r:9,base:true,flash:0});
 return {n,w,h,b,endless,friend:base(1,LBASE,health),enemy:base(-1,RBASE,rival),units:[],events:[],time:0,cd:[0,0,0,0,0],level:0,power:200+P.tech[1]*25,
 pulse:0,spawn:1.1,spawned:0,serial:0,boss:null,wave:0,waveLeft:0,kills:0,sent:0,uses:0,newFoes:new Set(),won:null,break:1,first:true};
}
function emit(g,type,x,y,a,b){g.events.push({type,x,y,a,b})}
function capacity(g){return 600+g.level*200}
function addBot(g,i,s){
 const a=s===1?bots[i]:foes[i],chief=s<0&&i>=12;
 const f=g.endless?(.85+g.wave*.18+g.wave**2*.009):(g.n===0?.75:(1+g.n*.047+Math.max(g.n-12,0)*.012))*(g.h?1.93-g.n*.015:1);
 const {hp,atk}=s===1?(g.endless?defenseStats(i):stats(i)):{hp:Math.round(a[4]*f),atk:Math.round(a[5]*f**.83)};
 const [range,speed,delay,size]=a.slice(s===1?8:6);
 const id=++g.serial,r=size*.43;
 let u={i,s,id,hp,max:hp,atk,r,range,speed,delay,sz:size*1.3,paint:a[2],skill:a[3],chief,
 x:(s===1?LBASE:RBASE)+s*r*.6,y:((id*7)%5-2)*7,walk:0,cd:.17,hit:0,flash:0,slow:0,stun:0,action:0,step:0,buff:false};
 if(s<0&&!g.h&&!g.endless&&midPressure[g.w][g.n%6]<1){
   const factor=midPressure[g.w][g.n%6];
   u.atk=Math.round(u.atk*(1+(1-factor)*1.55));
 }
 g.units.push(u);
 if(s<0)g.newFoes.add(i);
 if(chief){
   g.boss=u;u.special=11;
   emit(g,'boss',u.x,0,i);
   for(const t of g.units)if(t.s>0){t.x=Math.max(LBASE,t.x-142);t.stun=.7}
 }
 emit(g,'dust',u.x,u.y);
 return u;
}
function deployCost(g,i){
 const cost=bots[i][4];
 return g.endless?Math.ceil(cost*(100-5*P.defense[4])/100):cost;
}
function deploy(g,k){
 const i=P.team[k],a=bots[i],cost=deployCost(g,i);
 if(g.won!==null||g.cd[k]>0||g.power<cost||g.units.filter(u=>u.s>0).length>=25)return false;
 g.power-=cost;g.cd[k]=a[5];g.sent++;addBot(g,i,1);return true;
}
function boost(g){
 let c=costGen(g.level);
 if(g.power<c||g.won!==null)return false;
 g.power-=c;g.level++;emit(g,'upgrade',LBASE,-125,g.level);return true;
}
function pulse(g){
 if(g.pulse<100||g.won!==null)return false;
 g.uses++;g.pulse=0;
 if(g.boss&&g.boss.hp>0&&g.boss.special<=4.5){g.boss.special=15;
   if(g.endless)g.pulse=P.defense[0]*2;
   emit(g,'cancel',g.boss.x,0,g.pulse)}
 for(const u of g.units){
   if(u.s<0){damage(g,g.friend,u,(110+g.level*40+g.n*2)*(g.h?1.4:1),true);knock(u,90,1.35)}
   else u.hp=Math.min(u.max,u.hp+Math.ceil(.18*u.max));
 }
 emit(g,'pulse',0,0);return true;
}
function knock(u,d,t){if(u.base)return;u.x=clamp(u.x-u.s*d*(u.chief?.18:1),LBASE,RBASE);u.stun=Math.max(u.stun,t*(u.chief?.29:1))}
function damage(g,src,t,a,special=false){
 if(t.hp<=0||t.base&&t.s<0&&g.endless)return;
 if(g.endless&&src.chief&&t.s===1&&!t.base)a*=1-.06*P.defense[1];
 let dam=Math.round(a*(t.skill==='guard'?.7:1));
 if(t.base&&t.s<0&&g.b&&(!g.boss||g.boss.hp>0))dam=Math.min(dam,t.hp-1);
 if(dam<=0)return;
 t.hp-=dam;t.flash=.14;
 emit(g,'damage',t.x,(t.y||0)-(t.sz||130)*.65,dam,t.s);
 if(!special&&t.skill==='shell'&&!src.base)src.hp-=Math.round(dam*.25);
 if(t.hp<=0){
  t.hp=0;
  if(!t.base){
   emit(g,'pop',t.x,t.y-t.sz*.5,t.paint,t.chief);
   if(t.s<0){g.power=Math.min(capacity(g),g.power+(t.chief?90:12));g.kills++;g.pulse=Math.min(100,g.pulse+1.6)}
  }
 }
}
function act(g,u,t,friends,enemies,repair){
 let k=u.skill;
 u.hit++;u.cd=u.delay;u.action=.24;
 if(repair){
   const a=Math.min(t.max-t.hp,u.atk);t.hp+=a;
   emit(g,'heal',t.x,t.y-t.sz*.6,a);emit(g,'line',u.x,u.y-u.sz*.5,t,'#2dda72');return
 }
 let amt=u.atk;if(!g.endless&&g.time>=110)amt=Math.round(amt*1.65);
 if(k==='rush'&&u.hit===1||k==='crit'&&u.hit%3===0)amt*=3;
 if(k==='siege'&&t.base)amt*=4;
 if(k==='heal')amt=Math.ceil(amt*.4);
 let targets=[t];
 if(!t.base){
  if(k==='beam'||k==='chain')targets=enemies.filter(o=>o.hp>0&&Math.abs(o.x-t.x)<(k==='chain'?205:126)).sort((a,b)=>(a.x-b.x)*u.s).slice(0,k==='chain'?5:3);
  if(k==='splash'||k==='stomp')targets=enemies.filter(o=>o.hp>0&&Math.abs(o.x-t.x)<(k==='stomp'?105:78));
 }
 for(let o of targets){
  damage(g,u,o,amt);
  if(k==='push'||k==='stomp')knock(o,k==='push'?47:29,.37);
  if(k==='slow')o.slow=2;
  if(k==='drain')u.hp=Math.min(u.max,u.hp+Math.ceil(.35*amt));
  if(u.range>72||k==='chain')emit(g,'line',u.x,u.y-u.sz*.5,o,u.s===1?(k==='slow'?'#b6ffff':'#16ddfa'):'#ff4977');
 }
 if(k==='stomp'||k==='splash')emit(g,'smash',t.x,t.y||0,u.paint);
}
// Extra reinforcements in the middle acts only. The rival gate and defeat timer stay the same.
const midPressure = [
  [1,1,1,1,1,1],
  [1,.94,.93,.90,.92,.91],
  [.94,.90,.94,.89,1,.96],
  [.90,.88,.95,.89,.94,.91],
  [1,.88,1,1,1,1],
  [1,1,1,1,1,1]
];
function spawnEnemies(g,dt){
 const {n,w,h}=g;
 if(g.endless){
  if(g.waveLeft===0&&!g.units.some(u=>u.s<0&&u.hp>0)){
    if((g.break-=dt)>0)return;
    // Only once, when the next wave actually starts. Reviving dead robots is excluded.
    const repair=P.defense[2];
    if(g.wave>0&&repair){
      g.friend.hp=Math.min(g.friend.max,g.friend.hp+Math.ceil(g.friend.max*repair/100));
      for(const u of g.units)if(u.s===1&&u.hp>0)u.hp=Math.min(u.max,u.hp+Math.ceil(u.max*repair*4/100));
    }
    g.wave++;g.waveLeft=Math.min(19,4+g.wave);g.spawn=.1;g.break=2;
    emit(g,'wave',0,0,g.wave);
  }
  if(g.waveLeft>0&&(g.spawn-=dt)<=0){
    let i=g.wave%4===0&&g.waveLeft===3?12+(g.wave/4-1)%6:(g.waveLeft*7+g.wave*5)%Math.min(12,2+g.wave);
    addBot(g,i,-1);g.waveLeft--;g.spawn=Math.max(.55,2.15-g.wave*.11);
  }
  return;
 }
 if(g.b&&!g.boss&&(g.enemy.hp<g.enemy.max*.76||g.time>29)){
   addBot(g,12+w,-1);g.spawn=3;
 }
 if((g.spawn-=dt)<=0&&g.units.filter(u=>u.s<0).length<23){
    const arr=crews[w][n%6];
    const i=arr[g.spawned%arr.length];addBot(g,i,-1);g.spawned++;
    let rush=(n%6===2||n%6===4)&&g.spawned%6>=4;
    g.spawn=rush?.74:Math.max(1.13,(n===0?5.3:3.72-n*.044)*(h?.91:1)*(g.time>65?.74:1));
    if(!h)g.spawn*=midPressure[w][n%6];
    if(!h && (g.spawned===3||g.spawned===8)){
      const reinforcements={8:1,9:4,11:4,13:2,15:2,18:7,19:4,21:2,23:8,25:4};
      if(n in reinforcements)addBot(g,reinforcements[n],-1);
    }
    if(n>4&&g.spawned%6===0)addBot(g,(n+g.spawned/6)%2,-1);
 }
}
function tick(g,dt){
 if(g.won!==null)return;
 g.time+=dt;
 g.power=Math.min(capacity(g),g.power+dt*income(g.level));
 g.pulse=Math.min(100,g.pulse+dt*3.55*(1+P.tech[3]*.1));
 g.cd=g.cd.map(t=>Math.max(0,t-dt));
 g.friend.flash-=dt;g.enemy.flash-=dt;
 spawnEnemies(g,dt);bossAction(g,dt);
 const left=g.units.filter(u=>u.s>0).sort((a,b)=>b.x-a.x),right=g.units.filter(u=>u.s<0).sort((a,b)=>a.x-b.x);
 for(const u of g.units){
  if(u.hp<=0)continue;
  const f=u.s>0?left:right,e=u.s>0?right:left;
  const near=e.find(o=>o.hp>0);
  const base=u.s>0?g.enemy:g.friend;
  let t=near||base;
  let repair=false;
  const dist=o=>(o.x-u.x)*u.s-u.r-o.r;
  if(u.skill==='heal'){
   const ally=f.find(o=>o!==u&&o.hp>0&&o.hp<o.max&&Math.abs(u.x-o.x)<u.range+o.r);
   if(ally){repair=true;t=ally}
  }
  u.slow-=dt;u.stun-=dt;u.flash-=dt;u.action-=dt;
  u.buff=f.some(o=>o!==u&&o.skill==='surge'&&o.hp>0&&Math.abs(u.x-o.x)<160);
  if(u.stun>0)continue;
  const mul=(u.slow>0?.5:1)*(u.skill==='spark'&&u.hp<u.max/2?2:1);
  u.cd-=dt*mul*(u.buff?1.35:1);
  let gap=dist(t)-u.range;
  if(gap<=0||repair){
    if(u.cd<=0&&!(g.endless&&t===g.enemy))act(g,u,t,f,e,repair);
  }else{
    const dx=Math.min(gap+.01,u.speed*dt*mul);
    u.x+=dx*u.s;u.step+=dx*.09;u.walk=1;
  }
  u.walk=Math.max(0,u.walk-dt*6);
 }
 g.units=g.units.filter(o=>o.hp>0);
 if(g.friend.hp<=0||(!g.endless&&g.time>=180))g.won=false;else if(g.enemy.hp<=0)g.won=true;
}
function finish(g){
 const before=bots.map((_,i)=>owned(i));
 let star=0,gold=0,best=false,first=false,extra=0;
 const idx=g.n+(g.h?36:0),sec=Math.ceil(g.time);
 P.wins+=+g.won;P.drops+=g.sent;P.kills+=g.kills;P.pulses+=g.uses;
 P.seen=Array.from(new Set([...P.seen,...g.newFoes]));
 if(g.endless){
   const survived=Math.max(0,g.wave-1);
   best=survived>P.wave;gold=survived*36+Math.min(500,g.kills*2);P.wave=Math.max(P.wave,survived);
 }else if(g.won){
   first=!P.stars[idx];star=1+Number(g.friend.hp>=g.friend.max*.7)+Number(sec<=limit(g.n,g.h));
   extra=Math.max(0,star-P.stars[idx]);gold=earning(g.n,g.h,first,extra);
   best=!P.times[idx]||sec<P.times[idx];
   if(best)P.times[idx]=sec;
   P.stars[idx]=Math.max(P.stars[idx],star);
   if(first&&g.n<35&&available(g.n+1,g.h))P.stage=g.n+1;
 }else gold=Math.min(90,g.kills*6);
 P.gold+=gold;
 const unlock=bots.map((_,i)=>i).filter(i=>!before[i]&&owned(i));
 save();return {gold,star,best,unlock,first,extra};
}
function bossAction(g,dt){
 const b=g.boss;
 if(!b||b.hp<=0)return;
 b.special-=dt;
 if(b.special>0)return;
 const m=b.i-12;
 for(const u of g.units){
  if(u.s<0)continue;
  if(m===1){u.x=Math.min(b.x-u.r-b.r,u.x+112);u.stun=1}
  if(m===2)knock(u,185,.55);
  if(m===3)u.slow=4;
  if(m===5){u.stun=2;damage(g,b,u,Math.round(b.atk*.45),true)}
 }
 if(m===0)for(let k=0;k<2;k++)addBot(g,1,-1);
 if(m===4)g.power=Math.max(0,g.power-150);
 emit(g,'skill',b.x,b.y,m);b.special=15;
}
