"use strict";
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const range=n=>Array.from({length:n},(_,i)=>i);
const count=a=>a.filter(Boolean).length;
const ranks=['S','A','B','C'];
const bonus=[0,4,9,16],prices=[350,850,1550],spCosts=[1,2,3,4];
const months=m=>(m+3)%12+1;
const newYear=(last=null)=>({
  version:1, runID:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2), name:last?.name||'あおい', run:(last?.run||0)+1, history:last?.history||[],
  m:0,t:0,energy:100,stats:[10,8,7,9],xp:0,lv:1,sp:0,coin:last?1000:500,
  skills:[0,0,0,0], gear:[0,0,0,0],training:[0,0,0,0],drank:false,rests:0,
  just:null,phase:'home',log:[],jobs:{},main:[],choices:[],ending:null,best:0,streak:0,
  awards:[], gained:0
});
let g=newYear();
const mainJob=()=>story[g.m];
const effective=i=>g.stats[i]+bonus[g.gear[i]];
const total=()=>stats.map((_,i)=>effective(i));
const has=(k,l)=>g.skills[k]>=l;
const needed=()=>48+g.lv*2;
const rank=()=>['見習い電気工事士','駆け出し電気工事士','若手電気工事士','頼れる電気工事士','一人前の電気工事士','熟練電気工事士','電工マイスター'][Math.min(6,Math.floor((g.lv-1)/4))];
const week=()=>Math.min(4,Math.floor(g.t/2)+1);
const stamp=()=>months(g.m)+'月 '+(g.t>=8?'月末':'第'+week()+'週');
const target=m=>[14,26,40,54,69,84,100,116,133,150,168,186][m];
const goals=(id=-1)=>id<0?target(g.m):Math.round(target(id>>1)*.84);
const hot=()=>[0,1,2,3,1,3,0,2][(g.t+g.m*3)%8];
const learnAmt=i=>5+2*(i===hot())+has(1,2)*1+has(i,3)*3;
const learnCost=()=>16-3*has(0,1);
const jobCost=()=>22-5*has(0,2);
const price=amt=>Math.ceil(amt*(has(3,2)?.8:1));
const gotJobs=()=>Object.keys(g.jobs).length;
const available=()=>requests.map((_,i)=>i).filter(i=>i<2*(g.m+1)&&!g.jobs[i]);
const passed=()=>g.main.filter(x=>x.rank!=='C').length;
const perfect=()=>g.main.filter(x=>x.rank==='S').length;
const endingId=()=>passed()<6?5:Math.min(...total())>=140&&perfect()>=8&&gotJobs()>=18?4:total().indexOf(Math.max(...total()));
const badges=[
 ['初めての一歩','初めて研修する',()=>g.training.some(Boolean)],
 ['町の助っ人','町の依頼を1件完了',()=>gotJobs()>=1],
 ['顔なじみ','町の依頼を10件完了',()=>gotJobs()>=10],
 ['町じゅうの人気者','町の依頼を24件完了',()=>gotJobs()===24],
 ['初めての満点','現場で初のS評価',()=>perfect()||Object.values(g.jobs).some(x=>x.rank==='S')],
 ['絶好調','現場で3回連続S評価',()=>g.best>=3],
 ['マイ工具','初めての装備を購入',()=>g.gear.some(Boolean)],
 ['こだわりの道具','全装備を最高段階にする',()=>g.gear.every(i=>i===3)],
 ['得意分野','一つのスキルを極める',()=>g.skills.includes(4)],
 ['休息も仕事','5回休む',()=>g.rests>=5],
 ['半年の歩み','月末の仕事を6件完了',()=>g.main.length>=6],
 ['百花繚乱','全能力100以上',()=>Math.min(...total())>=100],
 ['一番星','一つの能力が150以上',()=>Math.max(...total())>=150],
 ['光の足跡','4種類のミニゲームで満点',()=>new Set([...g.main,...Object.values(g.jobs)].filter(x=>x.mini===35).map(x=>x.test)).size===4],
 ['皆勤賞','12か月の物語を終える',()=>g.main.length===12],
 ['伝説の一年','月末すべてS評価',()=>perfect()===12]
];
function award(){
  let news=[];
  badges.forEach(([title,,check],i)=>{if(check()&&!g.awards.includes(i)){news.push(title);g.awards.push(i);g.coin+=50}});
  return news;
}
function gain(xp,coins,hp,up={}){
  const diffs=[],before=g.lv;
  const delta=clamp(g.energy+hp,0,100)-g.energy;
  g.energy+=delta;g.coin+=coins; g.xp+=xp;
  for(const [id,n] of Object.entries(up)){
    if(n){g.stats[id]+=n;diffs.push(stats[id]+' +'+n)}
  }
  if(delta)diffs.push('体力 '+(delta>0?'+':'')+delta);
  if(xp)diffs.push('EXP +'+xp);
  if(coins)diffs.push('コイン +'+coins);
  while(g.xp>=needed()){g.xp-=needed();g.lv++;g.sp++}
  if(before!==g.lv&&[8,18].includes(g.lv)){g.suit=g.lv===8?1:2;diffs.push('仕事着を獲得！')}
  if(before!==g.lv)diffs.push('Lv.'+g.lv+' にアップ！ SP +'+(g.lv-before));
  return diffs;
}
function record(title,copy,diffs,extra={}){
  const awards=award();
  g.just={date:stamp(),title,copy,diffs,awards,...extra};
  g.log.unshift(g.just);g.phase='result';
}
function step(title,copy,diffs,extra){
  record(title,copy,diffs,extra);
  g.t++;if(g.t%2===0)g.drank=false;
}
function learn(i){
  if(g.phase!=='home'||g.energy<learnCost())return;
  const growth=has(1,4)?[1,1,1,1]:{};
  growth[i]=learnAmt(i);
  g.training[i]++;
  step(training[i][0],training[i][2+(g.training[i]-1)%3],gain(13+6*has(1,1),0,-learnCost(),growth),{icon:0});
}
const breaks=[
 ['工房でひと休み','あったかいコーヒーで、ほっと一息。',46,0,{}],
 ['喫茶店でランチ','先輩のおすすめは、鉄板ナポリタン！',75,100,{3:3}],
 ['町を散歩する','路地裏で新しいお店を見つけました！',32,0,{2:3}]
];
function rest(i){
  const [title,copy,hp,fee,up]=breaks[i];
  if(g.phase!=='home'||g.coin<fee)return;
  g.rests++;g.coin-=fee;
  const boosts=gain(0,0,hp+12*has(2,1),up);
  if(fee)boosts.push('コイン −'+fee);
  step(title,copy,boosts,{icon:2});
}
function choose(i){
  if(g.phase!=='episode')return;
  const [title,,a,b]=episodes[g.m];
  const [pick,k,line]=i?b:a;
  g.choices.push(i);
  record(title,line,gain(8,0,10,{[k]:5}),{episode:true,pick,photo:g.m%3===0?g.m/3:null});
}
function advance(){
  if(g.phase!=='result')return;
  if(g.just.finalJob){
    if(needCup())return;
    g.m++;g.t=0;g.drank=false;
  }
  g.phase=g.t===8?'required':g.t===4&&g.choices.length===g.m?'episode':'home';g.just=null;
}
function equip(i){
  const p=price(prices[g.gear[i]]);
  if(g.phase!=='home'||g.gear[i]>=3||g.coin<p)return false;
  g.coin-=p;g.gear[i]++;return true;
}
function drink(){
  if(g.phase!=='home'||g.drank||g.coin<price(180)||g.energy===100)return false;
  g.coin-=price(180);g.energy=Math.min(100,g.energy+30);g.drank=true;return true;
}
function study(i){
  const cost=spCosts[g.skills[i]];
  if(g.phase!=='home'||g.skills[i]>=4||g.sp<cost)return false;
  g.sp-=cost;g.skills[i]++;return true;
}
const contract=id=>id===-1?mainJob():requests[id];
function prep(id,choice){
  const [, ,a,b]=contract(id);
  const weight=[.5,.75,.25][choice];
  const apt=effective(a)*weight+effective(b)*(1-weight);
  return Math.min(80,Math.round(apt*65/goals(id)))+6*has(0,4);
}
const grade=p=>p>=100?'S':p>=82?'A':p>=60?'B':'C';
const reward=(id,r='S')=>Math.round(((id===-1?390:260)+25*(id<0?g.m:id>>1))*[1,.85,.7,.5][ranks.indexOf(r)]*(1+.25*has(3,1)));
const difficulty=id=>clamp(Math.floor((id<0?g.m:id>>1)/3)-has(2,2),0,3);
const helpScore=()=>has(3,4)?25:12;
function finish(id,plan,mini){
  const main=id===-1;
  if(main?g.phase!=='required':g.phase!=='home'||g.energy<jobCost()||!available().includes(id))return false;
  const [title,place,a,b,test,,ending]=contract(id),base=prep(id,plan);
  const extra=mini===35&&has(2,4)?10:0;
  const score=base+mini+extra,rank=grade(score),r=ranks.indexOf(rank);
  g.streak=r===0?g.streak+1:0;g.best=Math.max(g.best,g.streak);
  const meta={score,base,mini,extra,rank,test,place,plan,finalJob:main};
  if(main){delete g.jobPlan;g.main.push(meta);}else g.jobs[id]=meta;
  const currency=reward(id,rank);
  const gains=gain((main?35:26)-r*3,currency,main?30:-jobCost(),{[a]:(main?4:3)+(plan===1?1:0),[b]:(main?4:3)+(plan===2?1:0)});
  if(main&&r<=1){g.sp++;gains.push('月末特典 SP +1')}
  let line=['「見事だな。次も頼んだぞ！」','「いい仕事だったな！」','「おつかれ、よく粘ったな」','先輩が仕上げを手伝ってくれた。次はもっと準備しよう。'][r];
  (main?record:step)(title,(main?ending+' ':'')+line,gains,meta);
  return true;
}
function scoreYear(){
  return total().reduce((a,b)=>a+b,0)*3+[...g.main,...Object.values(g.jobs)].reduce((a,b)=>a+b.score,0)+g.awards.length*60;
}

function careerOptions(){
 const main=endingId();
 if(main===5)return [5];
 const top=Math.max(...total());
 return [...new Set([main,...range(4).filter(k=>effective(k)===top||effective(k)>=140)])];
}
function finishYear(choice=endingId()){
 if(g.phase==='end')return;
 g.phase='end';g.ending=choice;
 g.history.push({runID:g.runID,name:g.name,run:g.run,ending:g.ending,lv:g.lv,perfect:perfect(),stats:total(),side:gotJobs(),awards:g.awards,points:scoreYear(),medal:g.cup?.medal,partner:g.cup?.partner});
}
