// One deterministic simulation shared by the browser and the score verifier.
// Fixed time steps. Input is one of 64 directions or idle, plus menu choices.
import {createWorld,W,H,MAP_COUNT} from './world.js';
import {baseline,stats,botStats,botTier} from './training.js?v=12';
export {W,H};
export const FPS=30,WAVE_TICKS=60*FPS,TOTAL_TICKS=10*WAVE_TICKS,
  KITS=[0,1,2,5], PAIRS=[9,10,16,17,8,14,11,12],
  LOCKS={4:0,5:1,6:2,7:3,18:4,19:5,20:6,23:7},
  LIMITS=[4,4,4,4,4,4,4,4,4,4,3,3,4,3,3,3,4,3,1,1,1,1,1,1,2,3,3,2,2,2,2,1,1,1],
  GOLD_START=40*FPS, PART_POWER=50;
export const clamp=(a,b,c)=>Math.min(c,Math.max(a,b)), sq=(a,b)=>a*a+b*b;
export function random(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
const sine=Array.from({length:256},(_,i)=>Math.round(Math.sin(i*Math.PI/128)*1e6)/1e6);
export const cos=i=>sine[(i+64)&255], sin=i=>sine[i&255];
export function bitPosition(x,y,t,side){
  return {x:x+side*(32+cos(t*3)*4),y:y-15+side*sin(t*3)*9}
}
export const dayJST=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
export const daySeed=day=>Math.imul(+day.replaceAll('-',''),2654435761)>>>0;
export function loadDay(seed){return {kit:seed%4,mod:(seed>>>10)%4,map:(seed>>>15)%MAP_COUNT}}
const noop=()=>{};
export const REVISION=11, SIEGE_TICKS=15*FPS;
export const BOX_RESPAWN=45*FPS, STOP_TICKS=2*FPS;
export const BOX_CHANCE=[10,7,4], BOX_MAGNET=12, BOX_WATCH=8;
const LEGACY_KITS=[35,25,15];
// One roll per crate. Zero is an empty crate, not an energy crystal.
function crateDrop(roll,d,revision){
  if(revision<11)return roll<LEGACY_KITS[d]?1:0;
  const heal=BOX_CHANCE[d];
  if(roll<heal)return 1;
  if(roll<heal+BOX_MAGNET)return 2;
  if(roll<heal+BOX_MAGNET+BOX_WATCH)return 9;
  return 0
}
export const MAGNET_STEP=80, VACUUM_TICKS=3*FPS;
const SIEGE_START=WAVE_TICKS-SIEGE_TICKS, GATE_TICKS=20, RING_INTERVAL=75;
const CAPTAINS=[2,4,7,9];
const SWARM_CAP=[170,218,248], PACK_INTERVAL=9;
// These amounts are also used by the item details and the pickup toast.
export const lootCoins=revision=>revision>=5?{coin:1,chest:8,gold:2,part:10,clear:40}:{coin:5,chest:20,gold:3,part:25,clear:100};
export const eliteXP=wave=>16+wave*6;
const START_POWER=[16,19,14,34,19,18,10,36], ORIGINAL=[19,19,16,34,19,20,10,36];
const GROWTH=[6,5,5,12,6,8,4,14];
export function weaponPower(i,n,revision=REVISION,secondary=0){
  // Keep the original damage curves for replays and unfinished older runs.
  if(i===0&&revision>=4){
    const power=14+(n-1)*3;
    return secondary?Math.round(power*.65):power
  }
  const reduction=revision===2?0:Math.round((ORIGINAL[i]-START_POWER[i])*(4-n)/3);
  return ORIGINAL[i]+GROWTH[i]*(n-1)-reduction
}
export class Run {
  constructor(seed,mode=1,kit=0,unlocks=0,fx=noop,map=0,base=baseline(),revision=REVISION,ownedParts=0){
    this.seed=seed;this.mode=mode;this.fx=fx;this.daily=mode===3;
    this.survival=revision>=9&&(mode===4||mode===5);
    this.bossRush=this.survival&&mode===4;
    this.bossCount=0;this.nextBoss=3*FPS;this.bossSeen=0;
    this.d=this.daily||this.survival?1:mode;this.kit=this.daily?loadDay(seed).kit:kit;this.mod=this.daily?loadDay(seed).mod:-1;
    this.unlocks=this.daily?255:unlocks;
    this.map=this.daily?loadDay(seed).map:map;
    this.revision=revision;this.world=createWorld(this.map,revision);this.base=this.daily?baseline():base;this.perks=stats(this.base);
    // The run keeps its launch state when the player collects a part and saves.
    // The coordinates stay reserved in world generation, even after collection.
    this.ownedParts=revision>=10?(base.mk3?31:ownedParts):0;
    this.robotDamage={laser:0,pulse:0,bits:0};
    this.nextPulse=0;this.nextBits=0;this.bitShots=[];
    this.speed=[.86,1.09,1.21][this.d];this.tough=[.78,1.12,1.32][this.d];
    this.count=[.81,1.08,1.25][this.d]*(this.mod===2?1.16:1);
    this.p={x:W/2,y:H/2,face:1,blink:0};this.wave=0;this.ticks=0;
    this.combo=0;this.maxCombo=0;this.lastKill=-100;this.level=1;this.xp=0;this.kills=0;this.score=0;this.money=0;this.bolts=0;
    // 'elites' in old saves and achievements counts bosses only.
    this.eliteKills=0;this.crystalXP=0;this.coins=lootCoins(revision);
    this.siegeLevels=0;this.siegeKills=0;this.siegeElites=0;
    this.elites=0;this.found=0;this.pickups=Array(revision>=11?10:9).fill(0);this.overloads=0;this.boost=0;this.charge=0;this.rerolls=3;this.evos=0;this.used=false;this.damage=Array(10).fill(0);
    this.gear=Array(LIMITS.length).fill(0);this.gear[KITS[this.kit]]=1;
    this.hp=this.maxHP;this.hand=[];this.uid=0;
    this.boxes=[];this.boxesBroken=0;this.kitsDropped=0;this.boxHealing=0;
    this.magnetsDropped=0;this.watchesDropped=0;this.stopTime=0;
    if(revision>=7){
      // Position and loot streams never advance the combat RNG.
      this.boxRoll=random(seed^0x72bb6e91);
      this.boxCells=new Map();this.updateBoxes()
    }
    this.vacuumUntil=0;this.part=false;this.secrets=0;this.gold=0;this.crates=0;this.shield=0;this.frost=0;
    this.bonus=false;this.sprint=0;this.xpRemainder=0;this.boostMax=150;this.barrierCD=0;
    this.enemies=[];this.drops=[];this.hazards=[];this.trails=[];this.orbs=[];this.gates=[];
    this.cd=Array(8).fill(0);this.left=this.survival?Infinity:TOTAL_TICKS;this.p.blink=24;
    this.helper={x:this.p.x-45,y:this.p.y+36};this.draw=0;this.phase='run';this.next();
  }
  get partAvailable(){return !this.part&&!(this.ownedParts&(1<<this.map))}
  get partDistance(){return Math.round(Math.hypot(this.world.bot.x-this.p.x,this.world.bot.y-this.p.y)/40)}
  get pickupRadius(){return 116+this.perks.range+(this.revision>=8?MAGNET_STEP:48)*this.gear[14]+(this.kit===3?50:0)}
  get magnetTime(){return Math.max(0,this.vacuumUntil-this.ticks)}
  get siege(){return !this.survival&&this.revision>=5&&this.wave===10&&this.clock>=SIEGE_START}
  get maxHP(){return [130,100,85][this.d]+[0,30,-10,5][this.kit]+25*this.gear[12]+this.perks.hp}
  get need(){const n=this.level-1;if(!n&&this.revision>=3)return [5,4,3][this.d];return 5+n*4+Math.floor(n*n*.38)}
  get capacity(){return 25-3*this.gear[17]-(this.mod===0?6:0)}
  get boss(){return this.wave===5||this.wave===10}
  get load(){return this.gear.slice(0,8).filter(Boolean).length}
  get points(){return this.survival?this.ticks:this.score+Math.floor(this.ticks/30)*5}
  get complete(){return this.phase==='lost'||this.phase==='won'}
  get elapsed(){return Math.floor(this.ticks/30)}
  get active(){return this.gear.map((n,i)=>n?i:-1).filter(i=>i>=0)}
  unlocked(i){if(i>=32)return this.daily||((this.base.secret|this.secrets)&(1<<(i-32)));return !(i in LOCKS)||(this.unlocks&(1<<LOCKS[i]))}
  evolved(i){return i<8&&this.gear[i]>=4&&this.gear[PAIRS[i]]>0}
  next(){
    this.wave++;this.clock=0;
    if(this.base.bot)this.bot=this.revision===2?{power:15+this.wave*3,range:310,cooldown:28,targets:1}:botStats(this.base.botLevel,Math.min(10,this.wave),botTier(this.base),this.revision);
    this.spawn=0;this.waveKills=0;
    this.rng=random(this.seed+this.wave*998244353);this.chance=random(this.seed+this.wave*98731);
    if(this.wave===1){
      const a=Math.floor(this.rng()*256);
      const size=this.revision===2?8:[8,6,5][this.d];
      for(let j=0;j<size;j++){
        const k=a+Math.floor(j*256/size);
        this.create(0,W/2+cos(k)*198,H/2+sin(k)*182)
      }
    }
    this.fx('wave',this.wave);
  }
  options(){
    const rng=random(this.seed+this.wave*10777+this.level*109+this.draw++*9137);
    const g=this.gear,b=this.load,pool=[];
    for(let i=0;i<LIMITS.length;i++){
      if(g[i]>=LIMITS[i]||!this.unlocked(i)||(i<8&&!g[i]&&b>=4))continue;
      const match=PAIRS.some((p,j)=>p===i&&g[j]&&!g[i]);
      const weight=i<8?(g[i]?4:2.5):match?3:g[i]?1.5:i>=32?1.6:i>=18&&i<24?.48:.95;
      pool.push([i,rng()**(1/weight)]);
    }
    pool.sort((a,b)=>b[1]-a[1]);this.hand=pool.slice(0,3).map(r=>r[0]);
    if(this.level<=3&&!this.hand.some(i=>i<8&&!g[i])){
      const extra=pool.find(r=>r[0]<8&&!g[r[0]]);if(extra)this.hand[2]=extra[0]
    }else if(!this.hand.some(i=>i<8||g[i])){
      const useful=pool.find(([i])=>i<8||g[i]);if(useful)this.hand[2]=useful[0]
    }
    while(this.hand.length<3)this.hand.push(LIMITS.length+this.hand.length);
  }
  add(i){
    if(i>=LIMITS.length){this.score+=200;this.heal(15);return}
    if(i===24){this.shield=1;this.barrierCD=0}
    const old=this.maxHP;this.gear[i]++;this.hp+=this.maxHP-old;
    const prev=this.evos;this.evos=PAIRS.filter((_,k)=>this.evolved(k)).length;
    if(this.evos>prev)this.fx('evolve',PAIRS.findIndex((p,n)=>this.evolved(n)&&(i===p||i===n)));
  }
  levelUp(){this.xp-=this.need;this.level++;this.phase='level';this.options();this.fx('level')}
  siegeLevel(){
    // Keep the countdown continuous. Reuse collected gear only, never fill
    // a free slot or change the player's build with an unchosen item.
    this.xp-=this.need;this.level++;this.siegeLevels++;
    const up=this.active.filter(i=>this.gear[i]<LIMITS[i]);
    if(up.length)this.add(up[((this.seed+this.level)>>>0)%up.length]);
    else this.heal(5);
    this.fx('siegeLevel')
  }
  choose(c){
    if(this.phase!=='level')return false;
    if(c===3){
      if(!this.rerolls)return false;
      this.rerolls--;this.options();return true
    }
    if(c<0||c>=3||!Number.isInteger(c))return false;
    this.add(this.hand[c]);
    if(this.xp>=this.need)this.levelUp();
    else {this.phase='run';this.p.blink=Math.max(12,this.p.blink)}
    return true
  }
  heal(n){const amt=Math.min(n,this.maxHP-this.hp);if(amt>0){this.hp+=amt;this.fx('heal',amt)}}
  hurt(n){
    const p=this.p;if(p.blink||this.phase!=='run')return;
    const g=this.gear;
    if(this.shield){this.shield=0;this.barrierCD=0;p.blink=30;this.fx('ring',{...p,k:0,r:95});return}
    if(g[29])this.frost=Math.max(this.frost,18*g[29]);
    if(this.survival)n*=1+this.pressure*.09+Math.max(0,this.pressure-8)**2*.019;
    const loss=Math.max(1,Math.round(n*[.65,1.08,1.25][this.d]*(g[18]?1.22:1)*(1-g[13]*.14)*(1-this.perks.armor/100)));
    this.hp=Math.max(0,this.hp-loss);p.blink=21;this.fx('hurt',loss);
    if(!this.hp){if(g[19]&&!this.used){this.used=true;this.heal(Math.ceil(this.maxHP*.55));p.blink=90;this.fx('revive')}
      else this.phase='lost'}
  }
  create(type,x,y,special=0,captain=false){
    const w=this.wave,r=this.rng,boss=type===6;
    const hp=boss?(w===5?3550:10500):[10,6,32,16,19,9][type]*(1+.23*(w-1)+(.085+Math.max(0,w-4)*.007*this.d)*(w-1)**2);
    // Higher enemy floors keep early card choices relevant. Blend back into
    // the late-game curve once the player has enough gear to evolve.
    const early=this.revision===2||boss?0:[6,10,19][this.d]*[1,.65,1.65,1.1,1.2,.9][type]*
      (w<=2?1:w===3?.85:w===4?.55:w===5?.28:0);
    const late=this.revision===2?1:boss?[1.35,1.85,2.25][this.d]:
      1+Math.min(1,Math.max(0,(w-2)/6))*[0,.30,.52][this.d];
    const e={type,x,y,r:special===1?24:[13,10,19,13,15,10,36][type],id:++this.uid,special,
      hp:Math.ceil((hp*this.tough*late+early)*(special===1?8:special===2?.63:1)),
      speed:[1.64,3.14,1.01,1.48,1.77,2.22,1.35][type]*this.speed*(.92+r()*.24)*(1+w*.044),
      hit:0,slow:0,phase:Math.floor(r()*256),age:0,delay:45+Math.floor(r()*50),dash:0,dx:0,dy:0,orbit:0,fire:0};
    if(this.world.inside(x,y,e.r)){
      for(let i=1;i<20;i++){
        const a=i*97;
        e.x=x+cos(a)*i*14;e.y=y+sin(a)*i*14;
        if(!this.world.inside(e.x,e.y,e.r))break;
      }
      if(this.world.inside(e.x,e.y,e.r))return;
    }
    if(special===1&&this.revision>=5){
      e.captain=captain;
      // More durable than the same wave's Guard. Pressure comes from
      // closing the ring, not from multiplying contact damage.
      e.speed*=this.siege?[1.58,1.86,2.06][this.d]:1.28;
    }
    // The final crowd closes faster as the countdown approaches zero.
    if(this.revision>=6&&this.siege&&!boss){
      const progress=(this.clock-SIEGE_START)/SIEGE_TICKS;
      e.speed*=1+progress*(special===1?[.24,.60,.75]:[.19,.39,.52])[this.d]
    }
    if(this.survival){
      const u=this.pressure;
      // Continuous growth between waves, with a steeper curve after minute 7.
      // Keep top speeds below collision radii. Damage and health have no cap.
      if(boss){
        e.hp=Math.ceil(this.bossRush?720+u*900+u*u*205:2100+u*860+u*u*142);
      }else e.hp=Math.ceil(e.hp*(1+.044*u+.055*Math.max(0,u-8)**2));
      e.speed=Math.min(10,e.speed*(1+.045*u+Math.max(0,u-8)*.052))
    }
    if(boss){
      e.finalBoss=this.bossRush?false:this.survival?w%4===0:w===10;
      e.origin=this.bossRush?(this.map+this.bossCount)%MAP_COUNT:this.map;
      this.bossCount++;this.bossSeen|=1<<(e.origin*2+Number(e.finalBoss))
    }
    e.max=e.hp;this.seen=(this.seen||0)|(1<<(special?6+special:e.finalBoss?9:type));this.enemies.push(e);
    if(boss)this.fx('boss',e)
  }
  gate(type,a,range=380,special=0,captain=false){
    const p=this.p,m=this.world;
    for(let i=0;i<16;i++,a+=41){
      const x=clamp(p.x+range*cos(a),m.left+42,m.right-42),y=clamp(p.y+range*sin(a),m.top+42,m.bottom-42);
      if(sq(x-p.x,y-p.y)<185**2||m.inside(x,y,40))continue;
      this.gates.push({x,y,type,special,captain,ttl:type===6?45:GATE_TICKS});return
    }
  }
  patrols(w,t){
    if(w<2)return;
    const a=(this.seed+this.wave*73+this.ticks*7)&255;
    if(t===15*FPS){
      this.gate(2,a,335,1,CAPTAINS.includes(w));
      if(w>=7)this.gate(2,a+128,350,1)
    }
    if(t===36*FPS||(w>=6&&w<10&&t===52*FPS))this.gate(2,a,315,1)
  }
  swarm(lead){
    // Each packet fans out in small groups. New spawns replace KOs between
    // the six elite rings, including on maps with blocked or narrow edges.
    const d=this.d,p=this.p,m=this.world;
    const reserve=[10,14,18][d];
    const space=SWARM_CAP[d]-reserve-this.enemies.length-this.gates.length;
    const packet=lead/PACK_INTERVAL;
    const amount=[10,15,19][d]+Math.floor(lead/60);
    const n=Math.min(space,packet===0?amount*3:amount);
    for(let i=0;i<n;i++){
      const lane=Math.floor(i/4),slot=i%4;
      // A small group comes from ahead so a straight sprint still requires dodging.
      const leadAngle=lane===0&&this.heading!==undefined&&packet%2===1?this.heading-8:this.seed+packet*53+lane*97;
      const a=(leadAngle+slot*5)&255;
      const fast=(i+packet)%3===0||lane===0&&packet%2===1;
      for(let j=0;j<9;j++){
        const angle=a+41*j,range=280+slot*24+(lane*19+packet*11+j*17)%88;
        const x=p.x+cos(angle)*range,y=p.y+sin(angle)*range;
        if(m.inside(x,y,16))continue;
        this.gates.push({x,y,type:fast?1:0,special:0,ttl:GATE_TICKS,ring:true});break
      }
    }
  }
  surround(round){
    // A rotating break gives moving pilots a way out. Reserve the live
    // enemy budget before placing gates, including those still opening.
    const p=this.p,m=this.world,d=this.d;
    const mixed=this.revision>=6;
    const size=mixed?[4,7,10][d]+round*(d===0?1:2):[19,27,35][d]+round*3;
    const budget=(mixed?SWARM_CAP:[104,148,174])[d]-this.enemies.length-this.gates.length;
    // The first ring takes priority even when many ordinary foes survived.
    const n=round?Math.min(size,budget):size;
    const arc=[214,226,234][d],start=(this.seed+round*93)&255;
    for(let i=0;i<n;i++){
      const a=start+Math.round(i*arc/Math.max(1,n-1));
      for(let j=0;j<7;j++){
        const angle=a+[0,0,4,-4,8,-8,0][j],range=258+(i%2)*56+[0,86,32,32,105,105,174][j];
        const x=p.x+cos(angle)*range,y=p.y+sin(angle)*range;
        if(m.inside(x,y,26)||this.gates.some(q=>q.special===1&&sq(x-q.x,y-q.y)<40*40))continue;
        this.gates.push({x,y,type:2,special:1,ttl:GATE_TICKS,ring:true});break
      }
    }
  }
  get pressure(){return this.ticks/WAVE_TICKS*(this.bossRush?1.14:.93)}
  survivalSpawns(w,t){
    const u=this.pressure,r=this.rng;
    // Keep at most two legible HP bars, counting gates still opening.
    if(this.bossRush?this.ticks>=this.nextBoss:w%2===0&&t===30){
      const alive=this.enemies.filter(e=>e.type===6&&e.hp>0).length+this.gates.filter(e=>e.type===6).length;
      if(alive<2){
        const before=this.gates.length;
        this.gate(6,192+this.bossCount*93,310);
        if(this.gates.length>before)this.nextBoss=this.ticks+Math.round(FPS*Math.max(9,26-2*u));
      }
      if(this.bossRush&&this.nextBoss<=this.ticks)this.nextBoss=this.ticks+FPS;
    }
    if(t>=this.spawn){
      const limit=Math.min(190,68+Math.floor(11*u));
      const n=Math.min(limit-this.enemies.length-this.gates.length,
        Math.floor((2.4+u*.9)*(this.bossRush?.78:1)+r()));
      this.spawn=t+Math.max(10,30-Math.floor(2.1*u));
      for(let i=0;i<n;i++){
        const v=r(),type=w>=5&&v<.075?5:w>=3&&v<.15?4:w>=2&&v<.23?3:v<.34&&w>1?2:v>.77?1:0;
        const a=i===0&&this.heading!==undefined?this.heading+Math.floor(r()*42)-21:Math.floor(r()*256);
        this.gate(type,a,320+r()*125)
      }
    }
    if(w>=2&&t%Math.max(125,600-w*42)===60&&this.enemies.length<195){
      const a=(this.seed+this.ticks*37)&255;
      for(let j=0;j<Math.min(4,1+Math.floor(u/4));j++)this.gate(2,a+71*j,350,1,j===0&&t===60)
    }
    if(w>=4&&t%Math.max(135,370-18*w)===85){
      const a=(this.heading??0)+64;
      for(let j=-2;j<=2;j++){
        const x=this.p.x+cos(a)*300+sin(a)*j*96,y=this.p.y+sin(a)*300-cos(a)*j*96;
        if(!this.world.inside(x,y,10))this.hazards.push({x,y,dx:-cos(a)*4.6,dy:-sin(a)*4.6,ttl:156,wait:28,r:10})
      }
    }
  }
  population(){
    const w=this.wave,r=this.rng,t=this.clock;
    if(this.legacy)restoreOldEvents(this,w,r,t);
    if(this.survival)this.survivalSpawns(w,t);
    else this.arcadeSpawns(w,r,t);
    for(let i=this.gates.length-1;i>=0;i--){
      const q=this.gates[i];if(--q.ttl>0)continue;
      if(!q.ring||sq(q.x-this.p.x,q.y-this.p.y)>=66*66)this.create(q.type,q.x,q.y,q.special,q.captain);
      this.gates.splice(i,1)
    }
  }
  arcadeSpawns(w,r,t){
    if(t===30&&this.boss)this.gate(6,192,290);
    const finale=this.revision>=5&&w===10;
    // Telegraphed gates mature on the first tick of the last 15 seconds.
    const lead=t-SIEGE_START+GATE_TICKS-1;
    if(this.revision>=5){
      if(finale&&t===SIEGE_START)this.fx('siege');
      this.patrols(w,t);
      if(finale&&lead>=0&&lead<SIEGE_TICKS){
        if(lead%RING_INTERVAL===0)this.surround(lead/RING_INTERVAL);
        if(this.revision>=6&&lead%PACK_INTERVAL===0)this.swarm(lead)
      }
    }else if(t===450&&CAPTAINS.includes(w))this.gate(2,0,345,1);
    if((w===3||w===8)&&t===GOLD_START){this.bonus=true;this.fx('bonus')}
    if(this.bonus&&t<WAVE_TICKS-18&&t%15===0)this.gate(1,Math.floor(r()*256),272,2);
    if(t>=this.spawn&&this.enemies.length<150&&(!finale||lead < -2*FPS)){
      const ramp=this.revision===2||!this.d?1:w===1?(this.d===1?.54:.39)+.40*t/WAVE_TICKS:w===2?1-(this.d===1?.06:.21)*(1-t/WAVE_TICKS):1;
      const count=Math.min(12,Math.floor((2.7+w*.46+1.4*t/WAVE_TICKS)*this.count*ramp+r()));
      this.spawn=t+Math.max(14,33-w*2-Math.floor(4*t/WAVE_TICKS));
      const group=r()<.35,side=Math.floor(r()*256);
      for(let i=0;i<count;i++){
        const v=r();
        let k=w>=6&&v<.075?5:w>=4&&v<.155&&v>=.075?4:w>=3&&v<.245&&v>=.155?3:w>=2&&v<.39&&v>=.245?2:v>.76?1:0;
        if(w===1&&t<300)k=0;
        // Surround players on long routes too, including a pack ahead of them.
        const front=i===0&&this.heading!==undefined;
        this.gate(k,front?this.heading+Math.floor(r()*42)-21:group?side+i*6:Math.floor(r()*256),front?465:335+r()*152)
      }
    }
    if(w>=6&&t%320===150&&!this.siege){
      // A slow crossfire from the perimeter. The orange gates telegraph each lane.
      const a=(this.heading??0)+64;
      for(let j=-2;j<=2;j++){
        const x=this.p.x+cos(a)*300+sin(a)*j*96,y=this.p.y+sin(a)*300-cos(a)*j*96;
        if(!this.world.inside(x,y,10))this.hazards.push({x,y,dx:-cos(a)*4.2,dy:-sin(a)*4.2,ttl:156,wait:28,r:10})
      }
    }
    if(t===850||(w>=6&&t===1510&&!finale)){
      this.fx('rush');const n=8+w;
      for(let i=0;i<n;i++){
        const a=w%3===1?Math.floor(256*i/n):w%3===2?(i%2)*128+6*i:64+(i%2)*128+5*i;
        this.gate(w>=4&&i%4===0?4:1,a,415)
      }
    }
  }
  hit(e,n,color,slow=0){
    if(e.hp<=0)return;
    const g=this.gear,crit=this.chance()<(.04+g[16]*.115+(this.kit===2?.11:0));
    const dmg=Math.round(n*(1+.21*g[8]+.55*g[18]+this.perks.power/100+(this.boost?.5:0)+
      (g[31]&&this.hp<=this.maxHP*.35?.55:0))*(crit?2+g[27]*.4:1)*((e.type===6||e.special===1)?1+.34*g[30]:1));
    this.damage[color]+=Math.min(dmg,e.hp);e.hp-=dmg;e.hit=3;e.slow=Math.max(e.slow,slow);this.fx('hit',e,dmg,color,crit);
    if(e.hp>0)return;
    const k=e.type,boss=k===6;this.kills++;this.waveKills++;
    if(boss)this.elites++;
    if(this.siege){this.siegeKills++;if(e.special===1)this.siegeElites++}
    if(e.special===2){this.gold++;this.money+=this.coins.gold;if(this.gold===8)this.discover(0)}
    if(g[26]&&this.kills%30===0)this.discharge=true;
    this.score+=boss?2000:[10,12,20,22,24,15][k];
    this.combo=this.ticks-this.lastKill<24?this.combo+1:1;this.lastKill=this.ticks;
    this.maxCombo=Math.max(this.maxCombo,this.combo);
    if(this.combo%10===0)this.score+=Math.min(120,this.combo);
    this.fx('kill',e);
    const rng=this.chance();
    if(this.revision>=5&&e.special===1){
      this.eliteKills++;
      // Separate combat XP from charge, robot-part progress and permanent XP.
      this.drops.push({x:e.x,y:e.y,value:2,xp:eliteXP(this.wave),kind:8,fly:false});
      if(!e.captain)return
    }
    const chest=boss||e.special===1;
    const kind=chest?3:e.special===2?7:rng<.0025?1:rng<.004?2:rng<.005?4:rng<.007?5:rng<.01?6:rng<.016?7:0;
    this.drops.push({x:e.x,y:e.y,value:boss?36:chest?14:k===2?2:1,kind,fly:false});
    if(k===5&&this.enemies.length<150)for(let i=-1;i<=1;i+=2)this.create(1,e.x+12*i,e.y)
  }
  discover(bit){
    this.secrets|=1<<bit;if(!(this.base.secret&(1<<bit)))this.fx('secret',32+bit)
  }
  treasure(){
    this.crates++;if(this.crates===3)this.discover(1);
    this.money+=this.coins.chest;this.heal(12);
    const up=this.active.filter(i=>this.gear[i]<LIMITS[i]);
    if(up.length){
      const i=up[Math.floor(this.chance()*up.length)];
      this.add(i);this.fx('crate',i)
    }else this.fx('crate',-1)
  }
  rush(){
    this.charge=0;this.boost=this.boostMax=150+30*this.gear[28];this.overloads++;this.fx('boost');
    if(this.gear[21])this.heal(this.revision===2?12:5)
  }
  collect(q){
    const g=this.gear,v=q.value;this.found|=1<<q.kind;this.pickups[q.kind]++;
    if(q.boxExpiry&&q.kind===1){
      const hp=this.hp;this.heal(14);this.boxHealing+=this.hp-hp;
      this.fx('kit');return
    }
    const gained=(q.xp??v)*(100+15*g[25]);
    if(q.kind===8)this.crystalXP+=gained;
    this.xpRemainder+=gained;
    this.xp+=Math.floor(this.xpRemainder/100);this.xpRemainder%=100;this.bolts+=v;this.score+=v*3;
    if(q.kind===1)this.heal(14);
    if(q.kind===2||q.kind===3){
      // Treasure sweeps once. A vacuum also catches newly dropped loot.
      if(this.revision>=8){
        if(q.kind===2)this.vacuumUntil=this.ticks+VACUUM_TICKS;
        this.fx('magnet',q.kind===2)
      }
      for(const o of this.drops){o.fly=true;if(this.revision>=8)o.sweep=true}
    }
    if(q.kind===3)this.treasure();
    if(q.kind===4)this.shield=1;
    if(q.kind===5)this.frost=105;
    if(q.kind===9){this.stopTime=STOP_TICKS;this.fx('stopwatch')}
    if(q.kind===6)this.sprint=210;
    if(q.kind===7)this.money+=this.coins.coin;
    if(!this.boost&&(this.charge+=v)>=this.capacity)this.rush();
    this.fx('pickup',q)
  }
  nearest(x,y,r,skip){
    let best=null,d=r*r;
    for(const e of this.enemies){if(e.hp<=0||skip?.includes(e))continue;
      let z=sq(e.x-x,e.y-y);if(e.type===6&&z<r*r*.61)return e;if(z<d){d=z;best=e}}
    return best
  }
  // Rebuild a local window only on cell changes. Cells are stable even
  // on the endless conveyor. Only visited cells need state for respawns.
  updateBoxes(){
    const p=this.p,m=this.world,now=this.ticks;
    const cell=this.revision>=11?840:480,offset=this.revision>=11?300:178;
    const a=Math.round((p.x-W/2)/cell),b=Math.round((p.y-H/2)/cell);
    if(this.boxX!==a||this.boxY!==b){
      this.boxX=a;this.boxY=b;this.boxes.length=0;
      for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
        const key=i+','+j;
        if(!this.boxCells.has(key)){
          const rng=random(this.seed^Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(this.map+1,83492791));
          let box=null;
          for(let k=0;k<16;k++){
            const start=!i&&!j,angle=Math.floor(rng()*256);
            const x=W/2+i*cell+Math.round(start?cos(angle)*offset:rng()*320-160);
            const y=H/2+j*cell+Math.round(start?sin(angle)*offset:rng()*320-160);
            if(m.inside(x,y,45)||sq(x-m.bot.x,y-m.bot.y)<100**2)continue;
            box={x,y,hp:2,next:0,ready:0};break
          }
          this.boxCells.set(key,box)
        }
        const q=this.boxCells.get(key);
        if(q)this.boxes.push(q)
      }
    }
    for(const q of this.boxes){
      if(!q.hp&&now>=q.ready){q.hp=2;q.next=q.ready+9}
      if(q.hp&&now>=q.next&&sq(q.x-p.x,q.y-p.y)<=108**2){
        // A dedicated short arc always works, even with an orbit-only build.
        // It never redirects a combat attack or changes its cooldown.
        this.fx('zap',{x:p.x,y:p.y,x2:q.x,y2:q.y,k:9});
        this.hitBox(q)
      }
    }
  }
  hitBox(q){
    if(!q.hp||this.ticks<q.next)return;
    q.next=this.ticks+6;
    if(--q.hp){this.fx('crack',q);return}
    this.boxesBroken++;q.ready=this.ticks+BOX_RESPAWN;
    const kind=crateDrop(this.boxRoll()*100,this.d,this.revision);
    this.fx('breakBox',q,!!kind);
    if(!kind)return;
    if(kind===1)this.kitsDropped++;
    if(kind===2)this.magnetsDropped++;
    if(kind===9)this.watchesDropped++;
    this.drops.push({x:q.x,y:q.y,kind,value:0,fly:false,boxExpiry:q.ready})
  }
  ring(x,y,r,dmg,k,slow=0){
    this.fx('ring',{x,y,r,k});
    for(const q of this.boxes)if(q.hp&&sq(q.x-x,q.y-y)<(r+20)**2)this.hitBox(q);
    for(const e of this.enemies)if(sq(e.x-x,e.y-y)<(r+e.r)**2)this.hit(e,dmg,k,slow)
  }
  // All three attacks feed the same companion XP and assist total.
  robotHit(e,power,kind){
    const before=this.damage[9];
    this.hit(e,power,9);
    this.robotDamage[kind]+=this.damage[9]-before
  }
  magneticPulse(){
    const p=this.p,b=this.bot;
    if(!b.pulse||this.ticks<this.nextPulse)return;
    const targets=this.enemies.filter(e=>e.hp>0&&sq(e.x-p.x,e.y-p.y)<(b.radius+e.r)**2);
    if(!targets.length)return;
    this.nextPulse=this.ticks+b.pulseSeconds*FPS;
    this.fx('magPulse',{x:p.x,y:p.y,fromX:this.helper.x,fromY:this.helper.y,r:b.radius});
    for(const e of targets){
      this.robotHit(e,b.pulse,'pulse');
      if(this.stopTime||e.hp<=0||e.type===6)continue;
      const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
      const push=e.special===1?12:42;
      // Short steps keep even the smallest targets on their side of a wall.
      for(let j=0;j<3;j++)this.world.move(e,(d?dx/d:1)*push/3,(d?dy/d:0)*push/3,e.r)
    }
  }
  bitTarget(skip){
    let best=null,weight=Infinity;
    for(const e of this.enemies){
      if(e.hp<=0||e===skip)continue;
      const d=sq(e.x-this.helper.x,e.y-this.helper.y);
      if(d>420**2)continue;
      const w=d+(e.type===6?0:e.special===1?1:2)*420**2;
      if(w<weight){best=e;weight=w}
    }
    return best
  }
  twinBits(){
    const b=this.bot;
    if(!b.bitPower)return;
    // The two tracking bolts arrive after seven ticks. If the first destroys
    // a target, the second can still seek another live target within range.
    for(let i=this.bitShots.length-1;i>=0;i--){
      const q=this.bitShots[i];
      if(q.target.hp<=0||sq(q.target.x-this.helper.x,q.target.y-this.helper.y)>500**2)q.target=this.bitTarget();
      if(!q.target){this.bitShots.splice(i,1);continue}
      if(++q.age<7)continue;
      this.fx('bitHit',{x:q.target.x,y:q.target.y});
      this.robotHit(q.target,q.power,'bits');this.bitShots.splice(i,1)
    }
    if(this.ticks<this.nextBits)return;
    const first=this.bitTarget();
    if(!first)return;
    this.nextBits=this.ticks+Math.round(b.bitSeconds*FPS);
    const second=first.type===6||first.special===1?first:this.bitTarget(first)||first;
    for(const side of [-1,1]){
      const {x,y}=bitPosition(this.helper.x,this.helper.y,this.ticks,side);
      this.bitShots.push({x,y,side,age:0,power:b.bitPower,target:side===1?first:second})
    }
    this.fx('bits')
  }
  auto(){
    const p=this.p,g=this.gear,t=this.ticks,rad=1+g[10]*.16;
    const rate=(1+this.perks.rate/100+g[9]*.17+(this.boost?.62:0)+(this.mod===1?.15:0));
    if(this.discharge){this.discharge=false;this.ring(p.x,p.y,182*rad,36*g[26],8,24)}
    if(g[32]&&t%240===0)for(const o of this.drops)if(sq(p.x-o.x,p.y-o.y)<420**2)o.fly=true;
    if(g[33]&&this.boost&&t%24===0)this.ring(p.x,p.y,145*rad,56,8,10);
    if(this.base.bot){
      const h=this.helper;
      h.x+=(p.x-48*p.face-h.x)*.15;h.y+=(p.y+32+sin(t*3)*8-h.y)*.15;
      const {power,range,cooldown,targets}=this.bot;
      if(t%cooldown===0){
        const seen=[];let source=h;
        for(let j=0;j<targets;j++){
          const e=this.nearest(source.x,source.y,j?145:range,seen);
          if(!e)break;
          this.fx('volta',{x:source.x,y:source.y,x2:e.x,y2:e.y,hop:j});
          this.robotHit(e,j?Math.round(power*.6):power,'laser');seen.push(e);source=e
        }
      }
      if(this.bot.pulse)this.magneticPulse();
      if(this.bot.bitPower)this.twinBits()
    }
    for(let k=0;k<8;k++){
      const n=g[k];if(!n)continue;
      const evo=this.evolved(k);
      if(k===1){
        this.orbs.length=0;const qty=n+1+(evo?2:0);
        for(let j=0;j<qty;j++){
          const a=t*(evo?4:3)+Math.floor(j*256/qty);
          const x=p.x+cos(a)*72*rad,y=p.y+sin(a)*72*rad;
          this.orbs.push({x,y});
          for(const e of this.enemies)if(t>=e.orbit&&sq(e.x-x,e.y-y)<(e.r+18*rad)**2){this.hit(e,14+n*5,1,this.revision>=3&&this.kit===1&&this.load===1?18:0);e.orbit=t+Math.round(12/rate)}
        }
        if(!evo||t%39)continue;
        this.ring(p.x,p.y,75*rad,36,1);continue
      }
      if(this.cd[k]>0){this.cd[k]--;continue}
      const wrench=k===0&&this.revision>=4;
      const reach=(k===3?101:wrench?310:410)*rad;
      let target=this.nearest(p.x,p.y,reach);
      if(!target&&k!==6)continue;
      const interval=[wrench?15:13,0,31,53,20,this.revision>=3&&this.kit===5&&this.load===1?26:42,9,30][k];
      this.cd[k]=Math.max(2,Math.round(interval/rate/(1+n*.068)))-1;
      if(k===0||k===2||k===4){
        let x=p.x,y=p.y;const seen=[];
        if(k===4){x+=cos(t*2)*49;y+=sin(t*2)*49}
        const hops=k===2?n+2+(evo?5:0):k===4?(evo?4:1+Math.floor(n/2)):(evo?3:n>=3?2:1);
        for(let i=0;i<hops&&target;i++){
          this.fx('zap',{x,y,x2:target.x,y2:target.y,k});
          this.hit(target,weaponPower(k,n,this.revision,i),k);
          if(k===2){x=target.x;y=target.y}
          if(evo&&k===4)this.ring(target.x,target.y,55*rad,21,4);
          seen.push(target);target=this.nearest(x,y,k===2?175*rad:reach,seen)
        }
      }
      if(k===3)this.ring(p.x,p.y,(110+n*10)*rad,22+n*12,3,evo?54:0);
      if(k===5)this.ring(target.x,target.y,(60+n*10)*rad,weaponPower(k,n,this.revision),5,evo?105:55);
      if(k===6)this.trails.push({x:p.x,y:p.y,born:t,heading:this.heading??0,ttl:45+n*9,r:(26+n*4)*rad*(evo?1.65:1)});
      if(k===7){
        this.fx('zap',{x:target.x,y:target.y-450,x2:target.x,y2:target.y,k});
        this.ring(target.x,target.y,(54+8*n)*rad,22+n*14,7);if(evo)this.heal(1)
      }
    }
    for(let i=this.trails.length-1;i>=0;i--){
      const q=this.trails[i];if(--q.ttl<0){this.trails.splice(i,1);continue}
      for(const e of this.enemies)if(t>=e.fire&&sq(q.x-e.x,q.y-e.y)<(q.r+e.r)**2){this.hit(e,6+g[6]*4,6);e.fire=t+9}
    }
  }
  moveEnemies(){
    const p=this.p,t=this.ticks,w=this.wave,g=this.gear;
    for(let i=this.enemies.length-1;i>=0;i--){
      const e=this.enemies[i],k=e.type;
      if(e.hp<=0){this.enemies.splice(i,1);continue}
      // Keep the wave schedule and player attacks running. New arrivals are
      // held too. Death cleanup and the short hit flash still run as usual.
      if(this.stopTime){if(e.hit)e.hit--;continue}
      if(sq(p.x-e.x,p.y-e.y)>910**2){
        this.enemies.splice(i,1);
        if(k===6||(e.special===1&&(!this.siege||e.captain))){
          const n=this.gates.length;this.gate(k,this.heading??0,405,e.special);
          const q=this.gates[n];if(q){e.x=q.x;e.y=q.y;e.oldX=e.x;e.oldY=e.y;this.gates.pop();this.enemies.push(e)}
          else this.enemies.push(e)
        }
        continue
      }
      if(this.frost&&k!==6)continue;
      const ox=e.x,oy=e.y;
      e.age++;if(e.hit)e.hit--;if(e.slow)e.slow--;
      const d=Math.sqrt(sq(p.x-e.x,p.y-e.y))||.001,x=(p.x-e.x)/d,y=(p.y-e.y)/d;
      const slow=e.slow?(this.evolved(5)?.16:.47):1;
      let speed=e.speed*slow*(g[22]?.84:1),side=(k===1?.35:.17)*sin(t*3+e.phase);
      if(e.special===2){speed*=d<128?-.55:.76;side=.7;if(e.age>300){this.enemies.splice(i,1);continue}}
      if(k===3){
        speed*=d<163?-.6:d>229?1:.06;
        if(--e.delay<=0){
          e.delay=this.revision===2?90:[90,74,64][this.d];this.hazards.push({x:e.x,y:e.y,dx:x*4.6,dy:y*4.6,ttl:108,wait:12,r:7})
        }
      }
      if(k===4||k===6){
        if(--e.delay===19){e.dx=x;e.dy=y}
        if(e.delay<20&&e.delay>0){speed=0;side=0}
        if(!e.delay){e.dash=k===6?19:14;e.delay=k===6?115:116}
        if(e.dash>0){e.dash--;speed=0;e.x+=e.dx*11*slow;e.y+=e.dy*11*slow}
        const final=this.survival?e.finalBoss:w===10;
        if(k===6&&e.age%(this.survival?Math.max(45,(final?64:85)-w*3):final?64:80)===25){
          const count=this.survival?Math.min(18,(final?12:7)+Math.floor(w/2)):w===10?14:10;
          if(this.legacy&&w===10&&e.hp<e.max*.5){
            this.legacy.push({x:p.x,y:p.y,r:80,ttl:37});
          }
          for(let j=0;j<count;j++){
            const a=e.age+Math.round(j*256/count);
            this.hazards.push({x:e.x,y:e.y,dx:cos(a)*4.1,dy:sin(a)*4.1,ttl:175,wait:15,r:8})
          }
        }
      }
      e.x+=(x-y*side)*speed;e.y+=(y+x*side)*speed;
      // Spread small packs instead of stacking their silhouettes.
      for(let j=1;j<=5&&i>=j;j++){
        const b=this.enemies[i-j],dx=e.x-b.x,dy=e.y-b.y,z=dx*dx+dy*dy;
        if(z<((e.r+b.r)*.83)**2&&z>0){const a=1.4/Math.sqrt(z);e.x+=dx*a;e.y+=dy*a}
      }
      const dx=e.x-ox,dy=e.y-oy;e.x=ox;e.y=oy;
      this.world.move(e,dx,dy,e.r,p);
      if(d<e.r+10&&!p.blink){this.hurt([10,8,16,9,15,13,22][k]+Math.floor(w*.78));this.world.move(e,-x*25,-y*25,e.r)}
    }
    if(this.stopTime)return;
    if(this.legacy)restoreOldDamage(this,w,p);
    for(let i=this.hazards.length-1;i>=0;i--){
      const h=this.hazards[i];if(h.wait>0){h.wait--;continue}
      h.x+=h.dx;h.y+=h.dy;
      if(this.world.inside(h.x,h.y,4)){this.hazards.splice(i,1);continue}
      const hit=sq(p.x-h.x,p.y-h.y)<(h.r+9)**2;
      if(hit)this.hurt(9+Math.floor(w*.65));
      if(hit||--h.ttl<1)this.hazards.splice(i,1)
    }
  }
  tick(dir){
    if(this.phase!=='run')return;
    const p=this.p,g=this.gear;
    this.clock++;this.ticks++;if(p.blink)p.blink--;if(this.boost)this.boost--;
    if(this.sprint)this.sprint--;if(this.frost)this.frost--;
    if(g[24]&&!this.shield&&++this.barrierCD>=(g[24]===1?40:25)*FPS){this.shield=1;this.barrierCD=0}
    if(dir!==64){
      this.heading=dir*4;
      const x=cos(dir*4),y=sin(dir*4),v=(5.65+g[11]*.55+(this.kit===0?.55:0))*(this.mod===3?1.14:1)*(1+this.perks.speed/100+(this.sprint?.25:0));
      if(x)p.face=x>0?1:-1;
      this.world.move(p,x*v,y*v,18)
    }
    if(g[15]&&this.ticks%150===0)this.heal(g[15]*2);
    if(this.revision>=7)this.updateBoxes();
    this.population();this.auto();this.moveEnemies();
    // Pickups occur below. A fresh watch protects the next 60 full ticks.
    if(this.stopTime)this.stopTime--;
    if(this.complete)return;
    const pickup=this.pickupRadius;
    for(let i=this.drops.length-1;i>=0;i--){
      let o=this.drops[i],z=sq(p.x-o.x,p.y-o.y);
      if(o.boxExpiry){
        if(this.ticks>=o.boxExpiry){this.drops.splice(i,1);continue}
        // Leave a kit at its drop site while HP is full. Show the drop
        // briefly even if the pilot is already within pickup range.
        if((o.kind===1&&this.hp>=this.maxHP)||this.ticks<o.boxExpiry-BOX_RESPAWN+10){o.fly=false;o.pull=0;continue}
      }
      if(z<21*21){this.drops.splice(i,1);this.collect(o)}
      else if(o.fly||this.magnetTime||z<pickup*pickup){
        // Use the same pull on every screen. A moving pilot cannot outrun it.
        const magnetic=this.revision>=8&&(o.pull||this.magnetTime||g[14]||o.sweep);
        let h;
        if(magnetic){
          o.pull=(o.pull||0)+1;
          const speed=14+3*o.pull;
          h=Math.min(1,Math.max(speed/Math.sqrt(z),.09+.009*o.pull,1/Math.max(1,20-o.pull)))
        }else h=Math.max(16/Math.sqrt(z),.09);
        o.fly=true;o.x+=(p.x-o.x)*h;o.y+=(p.y-o.y)*h
      }
    }
    const b=this.world.bot;
    if(this.partAvailable&&this.bolts>=PART_POWER&&sq(b.x-p.x,b.y-p.y)<=74**2){
      this.part=true;this.money+=this.coins.part;this.fx('part',this.map)
    }
    // Consolidate unclaimed crystals instead of discarding XP on long routes.
    if(this.drops.length>300&&this.ticks%30===0){
      let bank=null;
      this.drops=this.drops.filter(o=>{
        if(o.fly||o.kind||sq(p.x-o.x,p.y-o.y)<320**2)return true;
        if(!bank){bank=o;return true}
        bank.value+=o.value;return false
      })
    }
    if(!this.survival)this.left--;
    if(this.clock===WAVE_TICKS){
      if(this.bonus)this.enemies=this.enemies.filter(e=>e.special!==2);
      this.score+=this.wave*95+this.hp*2;
      const pay=this.revision>=5?6+2*Math.min(4,Math.floor(this.waveKills/100)):12+Math.min(26,this.waveKills*.06);
      this.money+=Math.floor(pay*(g[20]?1.5:1));
      this.bonus=false;
      if(!this.left){this.score+=3000;this.money+=this.coins.clear;this.phase='won';return}
      this.heal([12,3,0][this.d]+(g[23]?20:0));
      this.next()
    }
    if(this.siege){
      while(this.xp>=this.need)this.siegeLevel()
    }else if(this.xp>=this.need)this.levelUp()
  }
}
// Reconstruct only the already-played prefix of a v2 save. These events
// never exist in a live run, even when a save was made during a warning.
function restoreOldEvents(s,w,r,t){
    if(w>=3&&t%(s.boss?93:s.d===2?126:151)===60){
      const n=1+(w>=7?1:0)+(s.d===2?1:0);
      if(w>=5&&s.d&&s.heading!==undefined&&(s.d===2||w>=8||t%4===0)){
        const a=s.heading+Math.floor(r()*35)-17;
        s.legacy.push({x:s.p.x+cos(a)*172,y:s.p.y+sin(a)*172,r:76,ttl:s.d===2?28:36})
      }
      for(let j=0;j<n;j++){
        const a=Math.floor(r()*256);let x=s.p.x+(j?cos(a)*140:0),y=s.p.y+(j?sin(a)*140:0);
        s.legacy.push({x,y,r:(s.boss?94:68)+w*2,ttl:s.d===2?31:39});
      }
    }
}
function restoreOldDamage(s,w,p){
    for(let i=s.legacy.length-1;i>=0;i--){
      const f=s.legacy[i];if(--f.ttl===0){
        s.legacy.splice(i,1);
        if(sq(p.x-f.x,p.y-f.y)<f.r*f.r)s.hurt(18+w)
      }
    }
}
export function replay(seed,mode,kit,mask,log,map=0,base=baseline(),partial=false,revision=REVISION,legacyEnd=log.length,ownedParts=0){
  const r=new Run(seed,mode,kit,mask,noop,map,base,revision,ownedParts);
  if(revision===2){
    if(!Number.isInteger(legacyEnd)||legacyEnd<0||legacyEnd>log.length)return null;
    r.legacyEnd=legacyEnd;
    if(legacyEnd)r.legacy=[]
  }
  for(let i=0;i<log.length;i++){
    if(i===r.legacyEnd)delete r.legacy;
    const v=log.charCodeAt(i)-48;
    if(r.phase==='run'){if(v<0||v>64)return null;r.tick(v)}
    else if(r.complete||v<65||v>68||!r.choose(v-65))return null
  }
  delete r.legacy;
  return partial||r.complete?r:null
}
export function achievements(r){
  return [r.kills>=65,r.wave>=4,r.overloads>=6,r.elites>0,r.evos>0,r.wave>=7,r.bolts>=150,r.phase==='won']
    .reduce((m,v,i)=>v?m|(1<<i):m,0);
}
