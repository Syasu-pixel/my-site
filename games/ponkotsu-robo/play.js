'use strict';
const yard=new Image(),atlas=new Image();yard.src='yard.webp';atlas.src='worlds.webp';
let activeSpeed=1,effects=[],vibrate=0,focusX=565,field,ctx,held=null,tipEnd=0,warningEnd=0,tipText='',tutorial=true,accum=0,previous=0,lastMini=0,viewW=0,viewH=0,pixel=1;
const reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
const bar=id=>'<div class="bar"><i id="'+id+'"></i></div>';
function life(id,name){
 return '<div class="life '+id+'"><label><strong>'+name+'</strong><span id="'+id+'HP"></span></label>'+bar(id+'Meter')+'</div>'
}
function start(n,h=false,endless=false){
 dismiss();G=battle(n,h,endless);paused=false;activeSpeed=1;
 tutorial=!P.guide&&!endless&&n===0;
 field=null;effects=[];vibrate=0;focusX=365;held=null;tipEnd=0;warningEnd=0;tipText='';accum=0;previous=performance.now();lastMini=0;
 mountBattle(n,h,endless);
}
function mountBattle(n,h,endless){
 const team=P.team.map((i,k)=>button('deploy:'+k,'<b>'+L(bots[i])+'</b>'+pic(i)+'<span>'+icon('bolt')+deployCost(G,i)+'</span><i class="wait" id="wait'+k+'"></i>','card',false,L(bots[i])+'　'+deployCost(G,i))).join('');
 app.innerHTML='<div class="battle screen"><div class="arena"><canvas id="field" aria-label="'+T('戦闘フィールド','Battlefield')+'"></canvas><div class="hud"><div class="hudline"><div class="hudTitle">'+
 (endless?T('無限防衛','Survival'):'<span>'+code(n)+(h?' H':'')+'</span>'+L(names[n]))+'</div><div class="group">'+button('speed','×1','square',false,T('速度切替','Speed'))+sq('pause','pause',T('一時停止','Pause'))+'</div></div>'+
 '<div class="lives">'+life('friend',T('自工場','Our base'))+'<div class="time"><b id="timer"></b><small id="target"></small></div>'+life('rival',endless?T('転送ゲート','Portal'):T('敵工場','Rival base'))+'</div>'+
 '<div id="tip" class="tip"></div><div id="minimap"></div><div id="chief"></div></div></div>'+
 '<div class="dock"><div class="power"><span>'+icon('bolt')+' <b id="power"></b></span>'+bar('battery')+'<small id="rate"></small><small id="squad"></small></div>'+
 '<div class="cards">'+button('boost','<b id="gen"></b>'+icon('gear','bigicon')+'<span id="costGen"></span>','ability')+team+
 button('pulse','<i id="charge"></i><b>'+T('全体放電','Pulse')+'</b>'+icon('burst','bigicon')+'<span id="pulse"></span>','ability special')+'</div></div></div>';
 field=$('field');ctx=field.getContext('2d');resize();
 document.querySelectorAll('.card').forEach((b,k)=>{
   b.oncontextmenu=e=>e.preventDefault();
   b.onpointerdown=e=>{if(e.button!==0)return;audio();b.setPointerCapture(e.pointerId);send(k);held={k,t:G.time+.53,id:e.pointerId}};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{if(held?.id===e.pointerId)held=null};
   b.onclick=e=>{if(e.detail===0)send(k)}
 });
 if(!tutorial&&!endless&&n>0&&n%6===0&&!P.stars[n]&&!h)hint(worlds[G.w][2+Number(P.en)],7);
 else if(!tutorial&&!endless)hint(boss(n)?T('ボスを倒して敵工場を止めよう！','Defeat the boss and shut down the rival factory!'):T('敵工場の耐久を0にしよう！','Destroy the rival base!'),2.5);
 updateHUD();draw(G);
}
function resize(){
 if(!field||!G||!field.isConnected)return;
 viewW=field.clientWidth;viewH=field.clientHeight;pixel=Math.min(devicePixelRatio||1,1.7,Math.sqrt(1800000/Math.max(1,viewW*viewH)));
 field.width=Math.max(1,Math.round(viewW*pixel));field.height=Math.max(1,Math.round(viewH*pixel));if(paused)draw(G)
}
window.addEventListener('resize',resize);
function hint(t,d=2){tipText=t;tipEnd=G.time+d}
function send(k,quiet=false){
 if(!G||paused||G.won!==null)return;
 if(deploy(G,k)){
   sfx('deploy');
   if(tutorial&&G.sent===1){P.guide=true;save()}
 }else if(!quiet&&G.cd[k]<=0){
   hint(G.power<deployCost(G,P.team[k])?T('電力がたまるまで待とう','Wait for more power'):T('出撃は25体まで','Team limit reached'),1.2)
 }
}
function updateHUD(){
 const g=G;
 const set=(id,str)=>{const e=$(id);if(e.textContent!==String(str))e.textContent=str};
 const width=(id,x)=>{const v=(x*100).toFixed(1)+'%';if($(id).style.width!==v)$(id).style.width=v};
 const live=g.boss&&g.boss.hp>0,foe=live?g.boss:g.enemy;
 for(let [k,u] of [['friend',g.friend],['rival',foe]]){
  set(k+'HP',k==='rival'&&g.endless&&!live?'∞':u.hp+' / '+u.max);width(k+'Meter',u.hp/u.max)
 }
 const label=$('rivalHP').previousElementSibling;
 const newLabel=live?L(foes[g.boss.i]):g.endless?T('転送ゲート','Portal'):T('敵工場','Rival base');
 if(label.textContent!==newLabel)label.textContent=newLabel;
 const sec=Math.floor(g.time);
 set('timer',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'));
 set('target',g.endless?'WAVE '+g.wave:'★ '+limit(g.n,g.h)+'s');
 const s=g.units.filter(u=>u.s===1).length;
 set('power',Math.floor(g.power)+' / '+capacity(g));width('battery',g.power/capacity(g));
 set('rate','+'+income(g.level).toFixed(1).replace(/\.0$/,'')+T('/秒','/s'));set('squad',s+'/25'+T('体',''));
 set('gen',T('発電機','Power')+' Lv.'+(g.level+1));set('costGen',g.level===4?'MAX':'⚡ '+costGen(g.level));
 $('gen').parentNode.classList.toggle('empty',g.power<costGen(g.level));
 set('pulse',g.pulse===100?T('発動！','GO!'):Math.floor(g.pulse)+'%');
 $('charge').style.height=g.pulse+'%';$('pulse').parentNode.classList.toggle('charged',g.pulse>=100);
 P.team.forEach((i,k)=>{
  set('wait'+k,g.cd[k]>0?(Math.ceil(g.cd[k]*10)/10).toFixed(1):'');
  $('wait'+k).parentNode.classList.toggle('empty',g.power<deployCost(G,i)||s>=25);
 });
 let txt='';
 if(tutorial&&g.time<40){
  if(!g.sent)txt=T('下の「ボル太」をタップして出撃！','Tap Bolt below to deploy!');
  else if(g.sent<3)txt=T('続けて仲間を出そう！ 長押しで連続出撃','Send more bots! Hold a card to repeat.');
  else if(!g.level&&g.time<15)txt=T('発電機を強化すると電力の回復が速くなるよ','Upgrade your generator to earn power faster.');
  else if(g.pulse===100&&!g.uses)txt=T('全体放電で敵を押し戻そう！','Use Pulse to knock enemies back!');
 }
 if(!g.endless&&g.time>=110)txt=T('両軍の攻撃力アップ！ 残り','Overdrive! Time left · ')+Math.ceil(180-g.time)+'s';
 if(tipEnd>g.time)txt=tipText;
 const danger=live&&g.boss.special<4.5;
 if(danger)txt='⚠ '+L(specials[g.boss.i-12])+'　'+Math.ceil(g.boss.special)+'s'+(g.pulse>=100?T('　全体放電で阻止！',' · Pulse to cancel!'):'');
 set('tip',txt);$('tip').classList.toggle('warn',danger||!g.endless&&g.time>=110);
 if(g.time>warningEnd)set('chief','');
 if(viewW<=innerHeight&&g.time>=lastMini){
  lastMini=g.time+.2;$('minimap').innerHTML=g.units.map(u=>'<i class="'+(u.s<0?'redpin':'')+'" style="left:'+u.x/MAX*100+'%"></i>').join('')
 }
}
function particles(g){
 for(const e of g.events){
  if(e.type==='cancel'){hint(T('ボスの大技を阻止！','Boss move cancelled!')+(e.a?' +'+e.a+'%':''));continue}
  if(e.type==='skill'){hint(L(specials[e.a])+'！',1.8);vibrate=9;sfx('boss');effects.push({...e,age:0,d:.56});continue}
  if(e.type==='wave'){hint('WAVE '+e.a+(e.a>1&&P.defense[2]?T('　自動修復',' · Repair'):''),1.65);continue}
  if(e.type==='boss'){sfx('boss');warningEnd=g.time+1.7;$('chief').textContent='BOSS　'+L(foes[e.a]);vibrate=11;continue}
  if(e.type==='upgrade'){sfx('level');hint(T('発電機 Lv.','Generator Lv.')+(e.a+1)+'　+'+Math.round(income(e.a))+T(' 電力/秒',' power/s'));continue}
  if(e.type==='pop'){sfx('pop');vibrate=Math.max(vibrate,e.b?12:2);
   for(let j=0;j<(e.b?21:9);j++){
    let angle=Math.random()*6.28,s=(Math.random()+.3)*160;
    effects.push({...e,type:'bit',vx:Math.cos(angle)*s,vy:Math.sin(angle)*s-112,d:.55,age:0})
   }
  }
  if(e.type==='damage')sfx('hit');
  if(e.type==='pulse'){vibrate=12;sfx('pulse')}
  effects.push({...e,age:0,d:({pop:.29,line:.16,damage:.59,pulse:.73,heal:.7,dust:.38,smash:.35})[e.type]||.3})
 }
 g.events.length=0;
 if(effects.length>230)effects.splice(0,effects.length-230)
}
function backdrop(g,W,H,offset,floor){
 const w=g.endless?Math.floor(Math.max(0,g.wave-1)/4)%6:g.w;
 const plain=w===0||w===3,im=plain?yard:atlas,idx=[0,0,1,0,2,2][w];
 c.fillStyle=['#50bbff','#fc986b','#79dcff','#addefe','#414bb3','#a1314f'][w];c.fillRect(0,0,W,H);
 let groundH=(H-floor)*1.53;
 if(im.complete&&im.naturalWidth){
   let ih=im.naturalHeight/(plain?1:3),iw=im.naturalWidth;
   const scale=Math.max(W/iw,(floor-groundH*.26)/(ih*(plain?.77:.82)));
   let sw=Math.min(iw,W/scale),sx=(iw-sw)*clamp(.5+offset/MAX,.03,.97);
   c.drawImage(im,sx,idx*ih+2,sw,ih-5,0,0,W,ih*scale);
 }
 if(w===3){c.fillStyle='#b4dcff85';c.fillRect(0,0,W,H)}
 if(w===5){c.fillStyle='#a10c19aa';c.fillRect(0,0,W,H);
  for(let j=0;j<6;j++){
   const x=(j+.3)*W/6;
   box(x-9,0,18,H,0,'#55273d');box(x-4,0,8,H,0,'#ff8748');box(x-3,0,6,H,0,'#ffd35c93');
  }
 }
 if(!reduce)for(let i=0;i<(w===3||w===5?75:13);i++){
  let x=(i*281+g.time*(12+i%7))%W,y=((i*73+g.time*(w===5?-70:22+i%5))%H+H)%H;
  dot(x,y,1+i%3,w===5?'#ffc63bcc':w===2?'#ddff66c7':'#ffffffa1')
 }
 let top=floor-groundH*.5;
 const grad=c.createLinearGradient(0,top,0,H);grad.addColorStop(0,['#b4aba7','#79667b','#c8bdab','#d5ecf8','#434078','#623548'][w]);grad.addColorStop(1,['#f2e0cc','#c18777','#f1ebcf','#e8ffff','#7873a3','#bb5b40'][w]);
 c.fillStyle=grad;c.fillRect(0,top,W,H-top);
 box(0,top-4,W,5,0,'#29324c');box(0,top+1,W,3,0,'#f4fbff');
 for(let x=-offset*.65%110-120;x<W+120;x+=110){stroke([x,top,x+(.5*W-x)*-.14,H],'#19203e44',2);box(x,top+10,60,4,0,'#ffffff87')}
 stroke([0,H-10,W,H-10],black,4);box(0,H-9,W,12,0,'#ffcd26');
 for(let x=-12;x<W+15;x+=24)path([x,H,x+7,H-9,x+19,H-9,x+12,H],black)
}
function draw(g){
 const W=viewW,H=viewH;if(W<5||H<5)return;
 c=ctx;c.setTransform(pixel,0,0,pixel,0,0);c.lineJoin=c.lineCap='round';
 let s=Math.min(W/MAX,(H-47)/229);
 const mobile=W/H<1.44;
 if(mobile)s=Math.min(Math.max(s,W/505),H/392);
 s=Math.max(.25,s);
 let allies=g.units.filter(u=>u.s===1),foesLive=g.units.filter(u=>u.s<0);
 let front=Math.max(LBASE,...allies.map(u=>u.x)),right=Math.min(RBASE,...foesLive.map(u=>u.x));
 let goal=clamp(front+Math.min(115,(right-front)*.5),W/(2*s),MAX-W/(2*s));
 focusX+=(goal-focusX)*(1-Math.exp(-5.4*(g.time-(g.focusTime||0))));g.focusTime=g.time;
 const off=mobile?clamp(focusX,Math.min(MAX/2,W/(2*s)),Math.max(MAX/2,MAX-W/(2*s))):MAX/2;
 const floor=H-clamp(.17*H,28,93);
 backdrop(g,W,H,off-MAX/2,floor);
 const shake=reduce||!P.shake?0:vibrate;
 c.save();c.translate(W/2-off*s+(Math.random()-.5)*shake,floor+(Math.random()-.5)*shake);c.scale(s,s);
 factory(c,false,LBASE-6,0,g.time,g.friend.flash);factory(c,true,RBASE+6,0,g.time,g.enemy.flash,g.endless);
 const ordered=g.units.slice().sort((a,b)=>a.y-b.y||a.sz-b.sz);
 for(const u of ordered){
  c.beginPath();c.ellipse(u.x,u.y+1,u.sz*.49,u.sz*.093,0,0,Math.PI*2);c.fillStyle='#14274747';c.fill();
 }
 const stacked=[];
 for(const u of ordered){
  let count=0;for(const f of stacked)if(f.s===u.s&&Math.abs(f.x-u.x)<24)count++;
  stacked.push(u);const x=u.x-u.s*Math.min(48,count*8);
  robot(c,u.i,u.s===-1,x,u.y,u.sz,g.time,u,u.s>0?P.lv[u.i]:1);
  if(u.hp<u.max||u.chief){
   const w=u.sz*.7;
   box(x-w/2,u.y-u.sz*1.14,w,6,3,black);box(x-w/2+1,u.y-u.sz*1.14+1,(w-2)*u.hp/u.max,4,2,u.s===1?'#18f3f6':'#ff6257')
  }
  if(u.slow>0||u.buff||u.stun>0)letter(u.stun>0?'★':u.slow>0?'❄':'×1.35',x,u.y-u.sz*1.29,15,u.slow>0?blue:'#fff182')
 }
 for(let e of effects){
  const p=e.age/e.d,t=e.age,x=e.x,y=e.y;c.globalAlpha=Math.min(1,(1-p)*2);
  if(e.type==='bit'){box(x+e.vx*t,y+e.vy*t+400*t*t,7,7,1,e.a,1.6)}
  if(e.type==='dust')for(let i=-1;i<2;i++)dot(x+i*23*p,y-10*p,10+p*5,'#ffffed91');
  if(e.type==='pop'||e.type==='smash'){
    c.save();c.translate(x,y);c.scale(1,e.type==='smash'?.38:1);
    dot(0,0,19+46*p,'#fff74d44',5,'#fffbde');dot(0,0,14+33*p,'#ff9d1744',5,e.a);c.restore()
  }
  if(e.type==='line'){
    const pts=[x,y,(x+e.a.x)/2,(y+(e.a.y||0)-(e.a.sz||80)*.5)/2+Math.sin(p*12)*9,e.a.x,(e.a.y||0)-(e.a.sz||80)*.5];
    stroke(pts,e.b,8);stroke(pts,'white',3)
  }
  if(e.type==='damage'||e.type==='heal'){
    if(p<.31)for(let j=0;j<6;j++){const a=j*1.047;stroke([x+Math.cos(a)*6,y+Math.sin(a)*6,x+Math.cos(a)*22,y+Math.sin(a)*22],'#fff39e',4)}
    letter((e.type==='heal'?'+':'')+e.a,x+Math.sin(e.a)*14,y-19-64*p,19,e.type==='heal'?'#5bff9f':e.b===1?'#ff9189':'#fff382',4)
  }
  if(e.type==='skill'){
    const col=['#ff754f','#ee9c28','#8dff91','#65eafa','#df4cd9','#f34242'][e.a];
    dot(x,-40,48+p*650,'#ffffff21',6,col);dot(x,-40,28+p*530,'#ffffff02',5,col)
  }
  if(e.type==='pulse'){
    c.globalAlpha=(1-p)*.85;c.fillStyle='#b2ffff';c.fillRect(0,-H/s,MAX,H/s+100);
    for(let j=0;j<14;j++){let a=90+j*80;stroke([a,-H/s,a-35,-124,a+10,-138,a-28,0],j%2?'#05daff':'white',7)}
  }
 }
 c.globalAlpha=1;c.restore()
}

function pauseGame(){
 if(!G||G.won!==null)return;paused=true;held=null;
 sheet(T('一時停止','Paused'),'<div class="stack centered"><h3>'+(G.endless?'WAVE '+G.wave:titleStage(G.n,G.h))+'</h3><div class="crew">'+P.team.map(i=>'<div>'+pic(i)+'<small>'+(G.endless?'Lv.'+defenseLevel(i)+'<br>':'')+L(skills[bots[i][3]])+'</small></div>').join('')+'</div>'+
 '<div class="actions">'+button('help',T('遊び方','Help'))+button('silent',icon(P.fx||P.music?'sound':'mute')+T('音','Audio'))+(document.fullscreenEnabled?sq('full','full',T('全画面','Fullscreen')):'')+'</div>'+
 button('resume',icon('play')+T('再開','Resume'),'gold big')+'<div class="actions">'+button('retry',T('最初から','Restart'))+button('quit',T('撤退する','Retreat'))+'</div></div>',resume,'pause',true)
}
function resume(){paused=false;dismiss();previous=performance.now();resize();draw(G)}
function outcome(g){
 const r=finish(g),n=g.n;
 paused=true;held=null;sfx(g.won?'win':'lose');
 let msg=g.endless?(r.best?T('自己ベスト更新！','New record!'):'BEST　'+P.wave):g.won?
  (n===35?T('町に明かりが戻った。工場長は今、ボル太と一緒に壊れた仲間を修理している。','Light returns to town. The Chief now works beside Bolt to rebuild the lost crew.'):
   r.first&&boss(n)?T('次の章とこの章のハードを解放！','Next act and Hard unlocked!')+(n===5?T(' 無限防衛にも挑戦できます。',' Survival is ready.'):''):
   n===0?worlds[0][2+Number(P.en)]+' '+T('整備室でナットを使ってロボを強化しよう！','Upgrade your robots with nuts in the garage!'):
   r.best?T('最速記録！','New best time!'):T('ステージクリア！','Stage clear!')):
   (g.time>=180?T('時間切れ。範囲攻撃や突破が得意なロボを試そう。','Time up. Try area damage or a siege bot.'):g.level<2?T('カベ吉で工場を守りながら発電機を強化しよう。','Use Brick to defend while upgrading the generator.'):T('整備室で味方を強化し、範囲攻撃や修理を組み合わせよう。','Upgrade your team. Combine area attacks with repairs.'));
 if(g.endless&&g.wave===25&&owned(12)&&!P.team.includes(12)){
  msg+='<br>'+T('次はガッタイを前衛に。範囲攻撃で集まった敵を押し戻せます。','Try Atlas up front. Its stomp pushes groups of enemies back.');
 }
 const next=n<35&&available(n+1,g.h)&&g.won;
 let html='<div class="stack centered"><h3>'+(g.endless?'WAVE '+Math.max(0,g.wave-1)+T(' 突破',' cleared'):titleStage(n,g.h))+'</h3>'+
 (g.won?'<div class="row center reward">'+stars(r.star)+'</div><div class="sub">'+T('勝利　','Win · ')+(g.friend.hp>=g.friend.max*.7?'✓':'×')+' HP 70%　'+(Math.ceil(g.time)<=limit(n,g.h)?'✓':'×')+' '+limit(n,g.h)+'s</div>':'')+
 '<div class="item row center">'+money(r.gold)+'<span>'+Math.ceil(g.time)+'s</span><b>'+T('撃破 ','KOs ')+g.kills+'</b></div><p>'+msg+'</p>'+
 r.unlock.map(i=>'<div class="panel group center">'+pic(i)+L(bots[i])+T('が仲間になった！',' joined!')+'</div>').join('')+
 (g.endless?labButton(2):'')+
 (g.won?'':button('retry',T('再挑戦','Retry'),'gold big'))+
 (next?button('next',T('次のステージ','Next stage')+' '+code(n+1),'gold big'):g.won?button('map',labelMap(),'gold big'):'')+
 '<div class="actions">'+button('home',T('ホーム','Home'))+button('garage',labelGarage())+(g.won?button('retry',T('再挑戦','Replay')):'')+(missions.some((_,i)=>ready(i))?button('cup',T('報酬','Rewards')+alertBadge()):'')+'</div></div>';
 sheet(g.endless?T('防衛終了','Run complete'):g.won?T('勝利！','Victory!'):T('敗北…','Defeat'),html,null,g.won?'cup':'garage',true)
}
Object.assign(actions,{
 speed(){activeSpeed=activeSpeed===1?1.5:activeSpeed===1.5?2:1;document.querySelector('[data-do=speed]').textContent='×'+activeSpeed},
 pause:pauseGame,resume,quit(){sheet(T('撤退しますか？','Retreat?'),'<div class="stack centered"><p>'+T('この戦闘の報酬は受け取れません。','No rewards for this battle.')+'</p>'+button('home',T('撤退してホームに戻る','Return home'),'red')+button('back',T('キャンセル','Cancel'))+'</div>',pauseGame,'',true)},
 silent(){P.fx=P.music=!(P.fx||P.music);save();pauseGame()},
 retry(){start(G.n,G.h,G.endless)},
 next(){P.stage=G.n+1;P.hard=G.h;save();start(P.stage,P.hard)},
 boost(){if(!paused&&!boost(G))hint(G.level===4?T('発電機は最大レベルです','Generator maxed'):T('強化に必要な電力が足りません','Not enough power'))},
 pulse(){if(!paused&&!pulse(G))hint(T('充電中。100% で発動できます。','Charging. Ready at 100%.'))}
});
function frame(now){
 requestAnimationFrame(frame);
 if(!G||paused){previous=now;return}
 const g=G;
 let dt=clamp((now-previous)/1000,0,1.1)*activeSpeed;previous=now;
 accum+=dt;
 while(accum>=1/40&&g.won===null){
   if(held&&g.time>=held.t){send(held.k,true);held.t=g.time+.1}
   tick(g,1/40);accum-=1/40
 }
 for(let e of effects)e.age+=dt;
 vibrate*=.87;effects=effects.filter(e=>e.age<e.d);particles(g);updateHUD();draw(g);
 if(g.won!==null)outcome(g)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!paused)pauseGame()});
requestAnimationFrame(frame);

// The arcade language switch keeps the current battle, timer and rewards intact.
if(arcade){
 window.addEventListener('arcade-language',()=>{
   const en=arcade.current()==='en';
   if(P.en===en)return;
   P.en=en;save();
   document.documentElement.lang=T('ja','en');
   document.title=T('ポンコツロボ大戦争','Ponkotsu Robo Wars');
   if(!G){home();return}
   if(G.won!==null)return;
   held=null;
   mountBattle(G.n,G.h,G.endless);
   document.querySelector('[data-do=speed]').textContent='×'+activeSpeed;
   if(paused)pauseGame();
 });
 parent.document.querySelector('.game-bar')?.addEventListener('click',e=>{
   if(e.target.closest('[data-help]')&&G&&!paused)pauseGame();
 });
}
