import {Soundtrack,LevelCue,tracks,theme} from './music.js?v=12';
import {drawRadar} from './radar.js?v=12';
import {gearSummary,lootSummary,gearEffect} from './inventory.js?v=12';
import {botTier,botStats,botLevel,botThreshold,BOT_CAP,newTeam,loadout,stats,pilotLevel,threshold,LEVEL_CAP,COSTS,invest,refund,reward,assemble,partRound,partMask,collectPart,evolveRobot} from './training.js?v=12';
import {gameControls} from './controllerUI.js?v=12';
import {REVISION,BOX_CHANCE,BOX_MAGNET,BOX_WATCH,weaponPower,Run,replay,FPS,LIMITS,WAVE_TICKS,PART_POWER,LOCKS,KITS,PAIRS,dayJST,daySeed,loadDay,achievements} from './engine.js?v=12';
import {Painter,logo,icons,faces,colors,pickup,enemies,gearIcon,robotFace,robotMk2Face,robotMk3Face,foeIcons,mapPreviews,supplyIcon} from './art.js?v=12';
import {cards,kits,mods,mob,rosters,unlock,maps,training,pickups,hints,waves} from './data.js?v=12';
const $=q=>document.querySelector(q),root=$('#game'),ui=$('#ui'),arena=$('#arena'),art=new Painter(arena),brand=logo();
const preview=globalThis.location?.hostname?.endsWith('.pages.dev');
// The opt-in review link runs entirely in memory on this project's preview
// origin. It cannot load a player's profile, register scores or save over it.
const trialName=globalThis.location?.hostname?.endsWith('.denkicontrol-preview.pages.dev')&&
  new URLSearchParams(parent.location.search).get('trial');
// Reproducible review runs use the real crate roll and an untouched starter.
const crateSeed=trialName==='watch'?1125752713:trialName==='magnet'?2839053287:0;
const trial=crateSeed||['volta','mk3'].includes(trialName)?new Map():null;
if(trial&&!crateSeed){
  const demo=newTeam();
  for(const pilot of demo.pilots){pilot.xp=threshold(LEVEL_CAP);pilot.ranks.fill(COSTS.length)}
  demo.parts=31;assemble(demo);demo.botXP=botThreshold(BOT_CAP);demo.evoParts=31;
  if(trialName==='mk3'){evolveRobot(demo);demo.finalParts=31}
  trial.set('book',JSON.stringify({team:demo,mask:255,seen:[],evo:[],mobs:[],runs:0,history:[]}))
}
const read=(k,d)=>{try{return JSON.parse(trial?trial.get(k)??'null':localStorage.getItem('vr1.'+k))??d}catch{return d}};
const save=(k,v)=>{try{if(trial)trial.set(k,JSON.stringify(v));else localStorage.setItem('vr1.'+k,JSON.stringify(v));return true}catch{return false}};
const prefs=parent.gamePref;
let lang=prefs.current(),profile=read('book',{mask:0,seen:[],evo:[],mobs:[],runs:0,history:[]});
let sid=read('sid',null)||crypto.randomUUID();save('sid',sid);
let nick=read('nick','VOLT'+sid.slice(0,4).toUpperCase());
const team=profile.team??=newTeam();
let kit=read('pilot',0),map=read('map',2),trainFrom='home',robotFrom='home',payout=null,saveError=false;
if(!kits[kit]||kit===3&&!(profile.mask&2))kit=0;
if(!maps[map])map=2;
function storeTeam(){saveError=!save('book',profile)}
let miniOpen=read('radar',false);art.radarOpen=miniOpen;
let runRound=0,foeMap=map,partsPage=false;
let mode=1,view='',prev='home',book=0,rank=3,local=false,game=null,keys=new Set(),stick=null,log='',paused=false;
// Speed is fixed at launch. Simulation ticks, input logs and XP use game time.
let speed=read('speed',1)===2?2:1,boardSpeed=speed;
const secondsLeft=ticks=>Math.ceil(ticks/(FPS*speed));
const elapsed=s=>Math.floor(s.ticks/(FPS*speed));
let last=0,delta=0,session=null,submit='',fresh=[],best=false,menuTime=0;
let chainSound=-10,mastery=0,frameAt=0;
let evoUntil=0,evoId=-1;
let note='',noticeUntil=0,fast=false,locked=false,flash=0,goTime=0;
let bgm=read('music',true),sfx=read('sfx',true),reduce=read('reduced',matchMedia('(prefers-reduced-motion:reduce)').matches),audio,score;
let volume=read('volume',50),audition=-1,trackState='';
if(![25,50,75,100].includes(volume))volume=50;
const l=(a,b)=>lang==='ja'?a:b,T=(a,n=0)=>a[n+(lang==='ja'?0:1)],num=n=>Number(n).toLocaleString('en-US');
const time=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const modes=()=>[l('やさしい','Easy'),l('標準','Normal'),l('過酷','Extreme'),l('デイリー','Daily'),l('中ボスラッシュ','Boss Rush'),l('エンドレス','Endless')];
// The stored survival score is the exact simulation tick, never wall time.
const survivalTime=(ticks,rate=speed)=>time(Math.floor(ticks/(FPS*rate)))+'.'+String(Math.floor(ticks%(FPS*rate)*100/(FPS*rate))).padStart(2,'0');
const boardScore=n=>rank>=4?survivalTime(n,boardSpeed):num(n);
const modeTabs=(list,active,prefix)=>'<div class="tabs">'+list.map(i=>btn(prefix+i,modes()[i],active===i?'sel':'')).join('')+'</div>';
const I=(n,cl='')=>'<img class="icon '+cl+'" src="'+icons[n]+'" alt="">';
const pic=(src,cl='')=>'<img class="icon '+cl+'" alt="" src="'+src+'">';
const btn=(a,name,cl='',disabled=false)=>'<button type="button" data-do="'+a+'" class="btn '+cl+'" '+(disabled?'disabled':'')+'>'+name+'</button>';
const escape=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const path={
  pad:'M8 6h8q3 0 4 4l2 7q0 3-3 2l-4-4H9l-4 4q-3 1-3-2l2-7q1-4 4-4zM6 10.5h4M8 8.5v4m7-1h.1m2.4-2h.1',
  stop:'M5 5h14v14H5z',play:'M6 3v18l15-9z',pause:'M5 4h5v16H5zM14 4h5v16h-5z',
  close:'M5 5l14 14M19 5L5 19',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  restore:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  settings:'M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4',
  redo:'M4 10a8 8 0 1 1 2 8M4 4v6h6'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" stroke-linecap="square" stroke-linejoin="round" fill="'+(['play','pause','stop'].includes(k)?'currentColor':'none')+'"><path d="'+path[k]+'"/></svg>';
const small=(a,k,title)=>'<button type="button" class="tool" data-do="'+a+'" aria-label="'+title+'" title="'+title+'">'+(path[k]?svg(k):k)+'</button>';
function tone(freq=400,len=.09,kind='square',vol=.023,wait=0,end=0){
 if(!audio||audio.state!=='running'||!sfx||document.hidden)return;
 const t=audio.currentTime+wait,n=audio.createOscillator(),g=audio.createGain();
 n.type=kind;n.frequency.setValueAtTime(freq,t);if(end)n.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 n.connect(g);g.connect(audio.destination);n.start(t);n.stop(t+len+.01)
}
let cue;
function levelSound(kind,id){
 if(!audio||!sfx||document.hidden||audio.state==='closed')return;
 try{
   cue??=new LevelCue(audio);
   cue.play(kind,id)
 }catch{jingle()}
}
function wake(){
 try{
   audio??=new AudioContext();
   if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
   score??=new Soundtrack(audio,reportTrack)
 }catch{}
}
function syncMusic(){
 if(!score)return;
 score.volume(volume*.009*(view==='level'?.43:1));
 if(document.hidden){score.select(-1);return}
 if(view==='jukebox'){score.select(audition,true);return}
 if(!bgm||!game||!['run','level'].includes(view)||game.complete){score.select(-1);return}
 score.select(theme(game,game.enemies.some(e=>e.type===6&&e.hp>0)))
}
function trackInfo(){
 if(trackState==='error')return l('読み込めません。もう一度曲を選んでください。','Audio unavailable. Try selecting a track again.');
 if(audition<0)return l('曲を選んで試聴。もう一度押すと停止します。','Select a track to listen. Select again to stop.');
 return (trackState==='loading'?l('読込中','Loading'):l('再生中','Playing'))+'　♪ '+tracks[audition].title
}
function reportTrack(state){
 trackState=state;
 if(view!=='jukebox')return;
 if(state==='error'){audition=-1;score?.select(-1);draw();return}
 const el=$('#trackInfo');if(el)el.textContent=trackInfo()
}
function jingle(up=true){(up?[523,659,784,1047]:[523,392,330,196]).forEach((v,i)=>tone(v,.21,'square',.023,i*.076))}
function shell(){
 document.documentElement.lang=lang;document.title=l('電工サバイバー｜VOLT RUSH - 電気コントロール','VOLT RUSH | Denki Control Lab');
}
function locale(value){prefs.select(value)}
// The game frame stays mounted during language changes.
window.addEventListener('arcade-language',()=>{
 clear();suspend();lang=prefs.current();shell();draw()
});
function tools(){
 return '<div class="tools">'+small('lang',l('EN','日本語'),l('English','日本語'))+small('pad','pad',l('コントローラー','Controller'))+small('settings',sfx||bgm?'sound':'mute',l('サウンド・演出','Sound & effects'))+small('full',document.fullscreenElement||root.classList.contains('full')?'restore':'expand',l('全画面切替','Toggle full screen'))+'</div>'
}
async function full(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(root.requestFullscreen)await root.requestFullscreen();
   else root.classList.toggle('full')
 }catch{root.classList.toggle('full')}
 draw()
}
document.addEventListener('fullscreenchange',()=>{if(view!=='run')draw()});
function clear(){keys.clear();stick=null}
function switchTo(name){
 if(view==='jukebox'&&name!==view){cue?.stop();audition=-1;trackState=''}
 view=name;clear();menuTime=performance.now();draw();syncMusic()
}
function frame(title,body,cl='',exit='home',tag='VOLT RUSH'){
 return '<section class="panel '+cl+'"><div class="bar"><div><small>'+tag+'</small><h2>'+title+'</h2></div>'+(exit?small(exit,'close',l('閉じる','Close')):'')+'</div>'+body+'</section>'
}
function home(){
 const best=Math.max(0,...profile.history.filter(x=>x.mode<4).map(x=>x.points),...Object.values(profile.bests||{}));
 const has=read('run2',null);
 return tools()+'<div class="home"><div class="menuLogo"><img class="logo" src="'+brand+'" alt="VOLT RUSH"><h1><i></i>'+l('電工サバイバー','DENKI SURVIVOR')+'<i></i></h1></div>'+
 '<div class="menu">'+(has?btn('resumeSave',svg('play')+l('つづきから','Continue')+' <em>WAVE '+has.wave+(has.mode>=4?' · '+modes()[has.mode]:'')+(has.speed===2?' · ×2':'')+'</em>','primary'):'')+
 btn('setup',svg('play')+(has?l('新しく始める','New run'):l('ゲームスタート','Start Game')),has?'sub':'primary')+
 '<div class="quick">'+btn('workshop',I(8)+l('キャラ強化','Training')+coin(team.coins),'sub')+btn('daily',I(30)+l('デイリー','Daily'),'sub daily')+'</div>'+
 '<div class="shortcuts">'+robotButton()+btn('rank',I(27)+l('ランキング','Ranking'))+btn('book',I(28)+l('図鑑','Collection'))+btn('help',I(29)+l('遊び方','How to Play'))+'</div></div>'+
 (trial?'<div class="best">'+(crateSeed?l('試遊版 · 中央工場で右の資材箱へ · 保存なし','Trial · Move right in Central Factory · No save'):l('Lv.20 試遊版 · 再読み込みでリセット','Lv.20 trial · Reload to reset'))+'</div>':best?'<div class="best">BEST <b>'+num(best)+'</b></div>':'')+'</div>'
}
function info(){
 const guides=[
 [pic(faces[0]),l('動いてかわす','Keep moving'),l('左スティック、矢印キー・WASD、または画面をドラッグ。攻撃は自動です。赤い弾と突進の予告線を避けよう。','Use a controller, WASD, arrows or drag anywhere. Attacks are automatic. Dodge red orbs and dash lines.')],
 [I(42),l('ミニマップ','Minimap'),l('Mキー・画面右下のM・パッドのYで開閉。白は自分、赤は敵、黄は宝箱、オレンジは資材箱、水色はロボ部品。最初から方向と距離を表示します。','Press M, tap the M button or use Y. White marks you, red marks enemies, gold marks chests, orange marks cargo crates and cyan marks robot parts from the start.')],
 [pic(supplyIcon),l('オレンジの資材箱','Orange cargo crates'),l('近づくと自動で破壊。ほとんどは空です。救急キット（HP＋14）の出現率は、やさしい'+BOX_CHANCE[0]+'％・標準'+BOX_CHANCE[1]+'％・過酷'+BOX_CHANCE[2]+'％。全回収マグネットは'+BOX_MAGNET+'％、時計は'+BOX_WATCH+'％。箱は45秒後（2倍速は22.5秒後）に復活。','Move close to break a crate. Most are empty. First aid (+14 HP) drops on Easy ('+BOX_CHANCE[0]+'%), Normal ('+BOX_CHANCE[1]+'%) or Extreme ('+BOX_CHANCE[2]+'%). A magnet has a '+BOX_MAGNET+'% chance and a stopwatch '+BOX_WATCH+'%. Crates return after 45 seconds (22.5 at 2×).')],
 [pic(pickup[9]),l('ストップウォッチ','Stopwatch'),l('拾うとボスを含む敵と敵弾が2秒間（2倍速は1秒間）停止。移動と攻撃は続けられます。頭上の時計が消える前に逃げ道を確保しよう。','Stop enemies, bosses and their shots for 2 seconds (1 at 2×). Keep attacking or slip through a gap before the clock above you disappears.')],
 [pic(pickup[0]),l('結晶でレベルアップ','Collect crystals'),l('青い結晶に近づいて回収し、3枚のカードから1枚を選択。電力が満タンになると5秒間（2倍速は2.5秒間）、攻撃力と攻撃速度が上昇！','Collect blue crystals and pick one of three upgrades. A full charge boosts damage and attack speed for 5 seconds (2.5 seconds at 2×).')],
 [I(0),l('組み合わせて進化','Evolve your gear'),l('攻撃装備は4枠。Lv.4と対応する補助カードで自動進化します。王冠付きの精鋭が落とす宝箱でも装備を強化できます。','Take up to 4 attack modules. Pair a Lv.4 module with its matching support to evolve it. Crowned elites drop chests that upgrade equipped gear.')],
 [pic(enemies[6]),l('10ウェーブを生き残る','Survive 10 waves'),l('出撃前に通常（10分）か2倍速（5分）を選択。2倍速は1ウェーブ30秒。マップごとに第5波の中ボス、第10波のラスボスが変わります。カード選択中は時間が止まります。','Choose 1× (10 min) or 2× (5 min) before starting. At 2×, each wave lasts 30 seconds. Each map has its own wave 5 miniboss and wave 10 final boss. Card choices pause the clock.')],
 [pic(pickup[8]),l('紫の輪の精鋭を狙う','Look for violet rings'),l('第2波から現れる精鋭は、通常ガードの約8倍のHP。倒して紫の結晶を拾うと、戦闘経験値を28〜76獲得。','Elite guards appear from wave 2 with about 8× normal Guard HP. Their violet crystals give 28–76 combat XP.')],
 [pic(enemies[7]),l('最後の15秒を耐える','Survive the final 15 seconds'),l('精鋭の間から押し寄せる敵を倒し、道を開こう。ボスが残っても残り0秒でクリア。包囲中（2倍速は7.5秒）はレベルが上がると手持ち装備を自動強化。全て上限ならHPを5回復。','Cut through the foes streaming between elites. Survive until zero, even if the boss is alive. During the siege (7.5 seconds at 2×), each level automatically upgrades one equipped item or restores 5 HP if all are maxed.')],
 [pic(enemies[8]),l('ボーナスタイム','Bonus time'),l('第3・8波の最後の20秒（2倍速は10秒）は金色の敵が登場。倒してコインを集めよう。','Chase golden foes for coins in the last 20 seconds of waves 3 and 8 (10 seconds at 2×).')],
 [I(14),l('マグネットで回収','Magnetic pickups'),l('装備の「強力マグネット」は吸引距離を伸ばします。赤と青の「全回収マグネット」を拾うと3秒間（2倍速は1.5秒間）、マップ全域のアイテムを吸引。ロボ部品は直接取りに行こう。','Magnet gear extends your reach. Pick up a red and blue vacuum to collect drops everywhere for 3 seconds (1.5s at 2×). Robot parts require direct contact.')],
 [pic(robotFace),l('ロボを仲間にする','Build your companion'),l('水色の矢印が部品の方向です。結晶で電力を50集めたら、部品に近づいて回収。5マップ分をそろえて組み立てよう。','Follow the cyan arrow. Gather 50 energy from crystals, then approach the part to collect it. Assemble all five.')],
 [pic(robotMk2Face),robotName(2),l('組み立て後、同じ5種をもう一度集めて進化。レーザー威力＋20％、連鎖＋1体。磁力パルスが周囲の敵を攻撃し、ボス以外を押し返します。','Collect all five parts again to evolve. Gain 20% laser power, one extra chain target and a Magnetic Pulse that hits nearby enemies and pushes back non-bosses.')],
 [pic(robotMk3Face),robotName(3),l('3周目で最終進化。初代からレーザー威力＋40％、連鎖＋2体。双星ビットがボス・精鋭を優先して誘導弾を2発放ちます。各部品は3回集めると出なくなります。','The third set unlocks the final form. Gain 40% laser power and two more targets over the original. Twin Bits fire two homing shots, favoring bosses and elites. Each part retires after three recoveries.')],
 [pic(foeIcons[2][6]),l('生存時間を競う','Survival records'),l('中ボスラッシュは5体が順に登場し、同時に最大2体。エンドレスは2ウェーブごとに中ボスとラスボスが交互に登場。どちらも時間とともに敵が強くなり、倒れるまで続きます。休止中とカード選択中は計時を止め、途中帰還は記録対象外です。','Boss Rush rotates through five minibosses, up to two at once. Endless alternates minibosses and final bosses every two waves. Both get harder until defeat. Only active combat counts. Retiring is unranked.')],
 [I(27),l('次の挑戦へ','Progression'),l('戦闘レベルと装備は出撃ごとにリセット。敗北してもキャラ経験値とコインを獲得し、端末に保存。待機画面で基礎能力を上げよう。','Run levels and gear reset. Even in defeat, pilot XP and coins stay on this device. Spend coins in Training.')]
 ];
 return frame(l('遊び方','How to Play'),'<div class="guide">'+guides.map(([i,h,b])=>'<div>'+i+'<div><b>'+h+'</b><p>'+b+'</p></div></div>').join('')+'</div>'+btn('setup',l('出撃準備','Prepare to play'),'primary wide'),'help')
}
let controls=gameControls({root,ui,read,save,action,suspend,l,view:()=>view,playTone:tone}),padFrom='home',padState=null;
function padMenu(){
 return frame(l('コントローラー','Controller'),controls.controls()+btn('dead',l('スティックの遊び','Stick deadzone')+'<b>'+Math.round(controls.dead*100)+'%</b>','line')+
 btn('swap',l('決定ボタン','Confirm button')+'<b>'+(controls.swap?'B / ○':'A / ×')+'</b>','line')+
 btn('backPad',l('戻る','Back'),'wide primary'),'narrow','backPad');
}
function volumeButton(){
 return btn('volume',l('BGM音量','Music volume')+'<b>'+volume+'%</b>','line')
}
function settings(){
 const list=[['sfx',sfx,l('効果音','Sound FX')],['bgm',bgm,l('ゲーム中のBGM','Game music')],['reduce',reduce,l('画面の揺れを抑える','Reduce motion')]];
 return frame(l('サウンド・演出','Sound & effects'),btn('pad',svg('pad')+l('コントローラー設定','Controller setup'),'wide')+
   list.map(([key,v,name])=>btn(key,name+'<b>'+ (v?'ON':'OFF')+'</b>','line '+(v?'on':''))+
   (key==='bgm'?volumeButton()+btn('jukebox','♪　'+l('BGM試聴','Music player')+'<b>'+tracks.length+l('曲',' tracks')+'</b>','line sub'):'')).join('')+
   btn('lang',l('言語','Language')+'<b>'+l('English','日本語')+'</b>','line')+btn('return',l('戻る','Back'),'primary wide'),'narrow soundMenu','return')
}
function jukebox(){
 const song=(t,i)=>{
   const label=i<5?T(maps[i]):'WAVE '+(i===5?5:10)+' '+(i===5?l('中ボス','MINIBOSS'):l('ラスボス','FINAL BOSS'));
   return btn('track'+i,pic(i<5?mapPreviews[i]:enemies[i===5?6:9])+
     '<span><small>'+label+'</small><strong>'+t.title+'</strong></span><em>'+t.bpm+' BPM</em>'+
     svg(i===audition?'stop':'play'),'song '+(i===audition?'sel':''))
 };
 return frame(l('BGM試聴','Music player'),'<p id="trackInfo" aria-live="polite">'+trackInfo()+'</p>'+
   '<div class="actions" role="group" aria-label="'+l('レベルアップ音','Level-up sounds')+'">'+
   btn('tryLevel',l('♪ レベルアップ','♪ Level up'),'sub',!sfx)+
   btn('tryStar',l('♪ Lv.5・10…','♪ Lv.5, 10…'),'sub',!sfx)+
   btn('trySiege',l('♪ 最終包囲','♪ Siege'),'sub',!sfx)+'</div>'+
   (!sfx?'<small>'+l('試聴するには設定で効果音をオンにしてください。','Turn on Sound FX to hear the level-up sounds.')+'</small>':'')+
   '<div class="songs">'+tracks.map(song).join('')+'</div><div class="actions">'+volumeButton()+
   btn('backSound',l('設定に戻る','Settings'),'primary')+'</div>','jukebox','backSound','VOLT RUSH　/　SOUNDTRACK')
}
const pilotName=i=>T(kits[i])+' <em>Lv.'+pilotLevel(team.pilots[i].xp)+'</em>';
const coin=value=>'<span class="cash">'+I(25)+num(value)+'</span>';
const partCount=(mask=partMask(team))=>maps.filter((_,i)=>mask&(1<<i)).length;
const botIcon=b=>[robotFace,robotFace,robotMk2Face,robotMk3Face][botTier(b)];
const partTitle=()=>[l('組立部品','Assembly'),l('進化部品','Mk.II parts'),l('最終部品','Mk.III parts'),l('回収完了','Complete')][partRound(team)];
const formName=tier=>tier===3?'Mk.III':tier===2?'Mk.II':'';
const trained=i=>team.pilots[i].ranks.reduce((a,b)=>a+b,0);
const robotName=(tier=botTier(team))=>l('ボルタ','Volta')+(tier>1?' '+formName(tier):'');
const lockedKit=i=>i===3&&!(profile.mask&2);
function heroButtons(){
 return '<div class="kits">'+kits.map((o,i)=>btn('kit'+i,pic(faces[i])+'<span>'+T(o)+'</span><small>'+(lockedKit(i)?l('WAVE 4で解放','Wave 4'): 'Lv.'+pilotLevel(team.pilots[i].xp))+'</small>',i===kit?'sel':'',lockedKit(i))).join('')+'</div>'
}
function robotButton(){
 return btn('robot',pic(botIcon(team))+(team.bot&&!team.mk3&&partMask(team)===31?l('ロボ進化！','Evolve!'):team.bot?(formName(botTier(team))||robotName())+' Lv.'+botLevel(team.botXP)+(team.escort?'':' OFF'):l('ロボ組立','Assemble')+' '+partCount()+'/5'),'botBtn '+(partMask(team)===31&&!team.mk3?'sel':''))
}
function workshop(){
 const pilot=team.pilots[kit],n=pilotLevel(pilot.xp),max=n>=LEVEL_CAP,have=pilot.xp-threshold(n),need=threshold(n+1)-threshold(n);
 const total=stats(loadout(team,kit));
 const list=training.map(([ja,en,img,step,unit],i)=>{
    const rank=pilot.ranks[i],price=COSTS[rank];
    const amount=total[['hp','power','speed','rate','range','armor'][i]];
    return btn('train'+i,I(img)+'<span><strong>'+l(ja,en)+' <em>+'+amount+unit+'</em></strong>'+
     '<span class="pips">'+COSTS.map((_,j)=>'<i class="'+(j<rank?'lit':'')+'"></i>').join('')+'</span></span>'+
     '<span class="cost">'+(price?'+'+step+unit+coin(price):'MAX')+'</span>','statBtn',!price||team.coins<price)
 }).join('');
 return frame(l('キャラ強化','Training'),
  heroButtons()+'<div class="pilotXP">'+pic(faces[kit])+'<div><div class="row"><b>'+pilotName(kit)+'</b>'+coin(team.coins)+'</div>'+
   '<div class="gauge"><i style="width:'+(max?100:100*have/need)+'%"></i></div><div class="row"><small>'+l('1レベルごとにHP＋2・攻撃力＋1%','Each level adds 2 HP and 1% power')+'</small><small>'+(max?'MAX':have+'/'+need+' XP')+'</small></div></div></div>'+
  '<div class="training">'+list+'</div>'+
  '<p class="fine">'+l('生存時間と撃破数でキャラ経験値を獲得。コイン強化はこのキャラに次の出撃から適用されます。','Survive and get KOs for pilot XP. Coin upgrades apply to this pilot starting next run.')+'</p>'+
  '<div class="actions">'+btn('refund',l('振り直す','Refund'),'minor',!trained(kit))+robotButton()+btn('deploy',l('出撃準備','Loadout'),'primary')+'</div>',
  'workshop','backTrain','POWER UP')
}
function robotPanel(){
 const xp=team.botXP||0,n=botLevel(xp),tier=botTier(team),b=botStats(n,1,tier),amount=xp-botThreshold(n);
 const need=botThreshold(n+1)-botThreshold(n);
 const skills=[
   [l('連鎖レーザー','Chain laser'),l('威力 ','Power ')+b.power+' · '+(b.cooldown/FPS).toFixed(2)+'s · '+l('最大','Up to ')+b.targets+l('体',' targets')],
   [l('磁力パルス','Magnetic Pulse'),l('威力 ','Power ')+b.pulse+' · '+b.pulseSeconds+'s · '+l('範囲攻撃＋押し返し','Area damage + knockback')],
   [l('双星ビット','Twin Bits'),l('威力 ','Power ')+b.bitPower+' × 2 · '+b.bitSeconds+'s · '+l('ボス・精鋭優先','Boss and elite priority')]
 ];
 return '<div class="botLevel"><div class="row"><strong>'+robotName()+' Lv.'+n+'</strong><b>'+(n===BOT_CAP?'MAX':amount+' / '+need+' XP')+'</b></div>'+
   '<div class="gauge"><i style="width:'+(n===BOT_CAP?100:amount/need*100)+'%"></i></div>'+
   '<div class="botSkills">'+skills.slice(0,tier).map(([name,effect])=>'<div><b>'+name+'</b><span>'+effect+'</span></div>').join('')+'</div>'+
   '<p class="fine">'+l('第1波・通常速度の基礎値。レーザー射程 ','Wave 1 at 1×. Laser range ')+b.range+l('。同行時間と援護ダメージなどで成長。Lv.5と10で連鎖＋1体。','. Earn XP from time together and assist damage. Chain to one more foe at levels 5 and 10.')+'</p></div>'
}

function garage(){
 const ready=partMask(team)===31,on=team.bot,upgrade=on&&!team.mk3&&partsPage,tier=botTier(team),next=tier+1;
 const parts=maps.map((m,i)=>{
   const found=partMask(team)&(1<<i);
   return '<article class="part '+(found?'found':'')+'">'+I(42+i)+'<div><b>'+T(m,6)+'</b><p>'+T(m)+' · '+(found?l('回収済み','Found'):T(m,8))+'</p></div>'+
     (found?'<strong>✓</strong>':btn('hunt'+i,l('探す','Find')))+'</article>'
 }).join('');
 const tabs=on&&!team.mk3?'<div class="tabs">'+btn('botStats',l('育成','Training'),upgrade?'':'sel')+btn('botParts',partTitle()+' '+partCount()+'/5',upgrade?'sel':'')+'</div>':'';
 if(upgrade)return frame(l('ロボ進化','Robot evolution'),tabs+
   '<div class="blueprint online tier'+next+'">'+pic(next===3?robotMk3Face:robotMk2Face)+'<div><strong>'+robotName(next)+'</strong><p>'+
   (next===3?l('最終進化で双星ビットが加わり、磁力パルスも強化。初代比でレーザー威力＋40％、連鎖＋2体。','Unlock Twin Bits and stronger pulses. Gain 40% laser power and two chain targets over the original.'):l('磁力パルスで周囲の敵にダメージ。レーザー威力＋20％、連鎖＋1体。','Add Magnetic Pulse, 20% more laser power and one extra chain target.'))+
   l('電力50で回収。Lv.と経験値はそのまま。',' Collect at 50 energy. Keep your level and XP.')+'</p></div></div>'+
   '<div class="partList">'+parts+'</div>'+btn('evolveBot',l('進化する','Evolve')+'　'+partCount()+'/5','primary wide',!ready),'garage','backRobot','VOLT LAB　/　0'+next+' OF 03');
 return frame(on?l('ロボ育成','Robot training'):l('ロボット組立','Robot bay'),
   tabs+'<div class="blueprint '+(on?'online tier'+tier:'')+'">'+pic(botIcon(team))+'<div><strong>'+l('整備ロボ','Repair bot')+' · '+robotName()+'</strong><p>'+
   (team.mk3?l('最終形態。双星ビットがボスや精鋭に集中砲火。全マップの部品を回収済みです。','Final form. Twin Bits focus fire on bosses and elites. All parts recovered.'):
   team.mk2?l('磁力パルスで敵を押し返します。あと1周で最終形態に進化！','Magnetic Pulse pushes foes away. One more set unlocks the final form!'):
   on?l('装備枠を使わずに自動で援護。2周目の部品を集めて進化させよう。','Follows you without using a gear slot. Recover a second set to evolve.'):
   ready?l('全部そろった！ 組み立てて一緒に出撃しよう。','All parts collected! Assemble your new companion.'):
   l('出撃直後から水色の矢印とMの地図で部品を探せます。電力50で回収可能。倒れても部品は残ります。','Track parts from the start with the cyan arrow or M. Collect at 50 energy. Parts survive defeat.'))+
   '</p></div></div>'+(on?robotPanel():'<div class="partList">'+parts+'</div>')+
   (on?btn('escort',l('同行する（デイリーを除く）','Join non-daily runs')+'　'+(team.escort?'ON':'OFF'),'line '+(team.escort?'on':'')):
    btn('assemble',l('組み立てる','Assemble')+'　'+partCount()+'/5','primary wide',!ready))+
   (on?btn('deploy',l('出撃準備','Loadout'),'primary wide'):''),
   'garage','backRobot','VOLT LAB　/　'+(team.mk3?'03 OF 03　MAX':'0'+(tier+1)+' OF 03　·　'+partCount()+'/5'))
}
function speedPicker(value){
 const unlimited=(view==='rank'?rank:mode)>=4;
 return '<div class="pace" role="group" aria-label="'+l('プレイ速度','Game speed')+'">'+[1,2].map(x=>
   '<button type="button" data-do="speed'+x+'" class="btn'+(value===x?' sel':'')+'" aria-pressed="'+(value===x)+'">'+
   (x===1?l('通常','1×'):l('2倍速','2×'))+'<small>'+(unlimited?'∞':(10/x)+l('分',' min'))+'</small></button>').join('')+'</div>'
}
function setup(){
 const daily=mode===3,d=loadDay(daySeed(dayJST())),k=daily?d.kit:kit,stage=daily?d.map:map;
 const diff=[l('序盤の敵 HP14 ・ 回復多め','Starting foe HP 14 · More healing'),l('序盤の敵 HP22 ・ 挟み撃ちに注意','Starting foe HP 22 · Watch for crossfire'),l('序盤の敵 HP33 ・ 敵の移動が速い','Starting foe HP 33 · Faster foes')];
 const details='<div class="kitDetail">'+(daily?pic(faces[k]):I(KITS[k]))+'<div><b>'+(daily?T(kits[k])+' · ':'')+T(cards[KITS[k]])+'</b><p>'+T(kits[k],2)+'</p></div></div>';
 const mission='<div class="startBar">'+speedPicker(speed)+btn('start',svg('play')+l('出撃する','Start run'),'primary')+'</div>';
 if(daily)return frame(l('デイリーチャレンジ','Daily Challenge'),
  '<div class="day">'+dayJST()+' JST　·　'+l('毎日0時更新','Resets at midnight')+'</div><p>'+l('全員が同じマップと初期装備で挑戦。キャラ強化とロボ同行はお休み。全カードが出現します。','Fixed map and kit. All cards are available. Pilot upgrades and companions are disabled.')+'</p>'+
  '<div class="day">'+T(mods[d.mod])+'</div>'+details+'<div class="kitDetail">'+pic(mapPreviews[stage])+'<div><b>'+T(maps[stage])+'</b><p>'+T(maps[stage],4)+'</p></div></div>'+mission,'setup');
 const bestTime=profile.survival?.[mode+'.'+speed]||0;
 const special=mode>=4;
 const intro=mode===4?l('5マップの中ボスが順に襲来。同時に最大2体！','Fight all five minibosses in rotation, up to two at once.'):l('時間とともに敵のHP・速度・攻撃力が上昇。','Enemy HP, speed and damage rise over time.');
 const bosses=mode===4?maps.map((_,j)=>[(stage+j)%5,6]):[[stage,6],[stage,9]];
 const lineup='<div class="lineup">'+bosses.map(([m,i])=>'<span>'+pic(foeIcons[m][i])+(mode===4?'':T(rosters[m][i]))+'</span>').join('')+'</div>';
 return frame(l('出撃準備','Loadout'),
  '<div class="loadout"><div class="loadPilot">'+modeTabs([0,1,2],mode,'mode')+
   '<div class="challenge">'+modeTabs([4,5],mode,'mode')+'</div>'+
   '<p class="fine">'+(special?intro+'<br>'+l('倒れるまでの生存時間で勝負！','Survive until defeat!')+(bestTime?'　BEST '+survivalTime(bestTime):''):diff[mode])+'</p>'+heroButtons()+details+lineup+
   '<div class="actions">'+btn('workshop',I(8)+l('強化','Train')+coin(team.coins))+robotButton()+'</div></div>'+
   '<div class="mapList"><div class="row"><strong>'+l('マップ選択','Select a map')+'</strong><small>'+partTitle()+(team.mk3?'　3/3':' '+partCount()+'/5')+'</small></div>'+
   maps.map((m,i)=>btn('map'+i,pic(mapPreviews[i])+'<span>'+T(m)+'<small>'+T(m,2)+'</small></span>'+(partMask(team)&(1<<i)?'<b>✓</b>':I(42+i)),i===stage?'sel':'')).join('')+
   '<p class="fine">'+T(maps[stage],4)+'</p></div></div>'+mission,'setup loadPanel','home','VOLT RUSH')
}
function detail(i,gear){
 const c=cards[i],j=PAIRS[i];
 let sync=i<8?l('進化条件','Evolves with')+'  Lv.4 + '+T(cards[j]):PAIRS.includes(i)?l('進化対象','Pairs with')+' '+T(cards[PAIRS.indexOf(i)]):'';
 if(gear&&i<8&&gear[j])sync='✓ '+sync;
 if(gear&&i>=8&&gear[PAIRS.indexOf(i)])sync='✓ '+sync;
 return sync
}
function collection(){
 let arr=[];
 const entry=(img,name,desc,note,got)=>'<article class="entry '+(got?'got':'')+'">'+img+'<div><b>'+name+'</b><p>'+desc+'</p><small>'+note+'</small></div><em>'+(got?'✓':'')+'</em></article>';
 if(book<2){
   for(let i=0;i<(book?8:LIMITS.length);i++){
     const a=cards[i],seen=(book?profile.evo:profile.seen).includes(i);
     const secret=i>=32&&!(team.secret&(1<<(i-32)))&&!seen;
     const locked=i in LOCKS&&!(profile.mask&(1<<LOCKS[i]));
     arr.push(entry(I(locked||secret?31:gearIcon(i,book===1)),secret?'???':T(a,book?4:0),secret?T(hints[i-32]):T(a,book?6:2),
       secret?l('隠し装備','Secret gear'):locked?l('解放条件　','Unlock · ')+T(unlock[LOCKS[i]]):detail(i)||l('レベルアップで入手','Level-up reward'),seen))
   }
 }else if(book===2)arr=rosters[foeMap].map((m,i)=>entry(pic(foeIcons[foeMap][i]),T(m),T(m,2),'',profile.mobs.includes(foeMap*10+i)));
 else if(book===3)arr=pickups.map((m,i)=>entry(pic(pickup[i]),T(m),T(m,2),'',!!(profile.found&(1<<i))));
 else {
   arr=maps.map((m,i)=>entry(I(42+i),T(m,6),T(m)+' · '+T(m,8),(team.mk3?l('回収完了','Complete'):l('電力50で回収可能','Collect at 50 energy'))+' · '+[team.parts,team.evoParts,team.finalParts].filter(mask=>mask&(1<<i)).length+'/3',partMask(team)&(1<<i)));
   arr.push(entry(pic(robotFace),robotName(1),l('各地の部品を集めて組み立てると同行可能。','Assemble all five parts to recruit this bot.'),partCount(team.parts)+'/5',team.bot));
   arr.push(entry(pic(robotMk2Face),robotName(2),l('2周目で磁力パルスを獲得。','The second set unlocks Magnetic Pulse.'),partCount(team.evoParts||0)+'/5',team.mk2));
   arr.push(entry(pic(robotMk3Face),robotName(3),l('3周目で最終進化。双星ビットが加わる。','The third and final set unlocks Twin Bits.'),partCount(team.finalParts||0)+'/5',team.mk3));
   for(let i=0;i<2;i++){const seen=team.secret&(1<<i);arr.push(entry(I(seen?gearIcon(32+i):31),seen?T(cards[32+i]):'???',T(hints[i]),l('隠し装備','Secret gear'),seen))}
 }
 const titles=[l('装備','Gear')+' '+profile.seen.length+'/'+LIMITS.length,l('進化','Evolved')+' '+profile.evo.length+'/8',l('敵','Foes')+' '+profile.mobs.length+'/'+(mob.length*maps.length),l('拾得品','Drops'),l('秘密','Secrets')];
 return frame(l('収集図鑑','Collection'),'<div class="tabs">'+titles.map((v,i)=>btn('book'+i,v,book===i?'sel':'')).join('')+'</div>'+
 '<p class="fine">'+l('チェックは入手・遭遇済み。解放した装備は次のプレイから登場します。','Checks mark discoveries. Unlocked gear is available on your next run.')+'</p>'+
 (book===2?'<div class="tabs beastTabs">'+maps.map((m,i)=>btn('beast'+i,T(m),i===foeMap?'sel':'')).join('')+'</div>':'')+
 (book===4&&bookFrom!=='pause'?robotButton():'')+'<div class="entries">'+arr.join('')+'</div>','catalog','backBook')
}
function evolutionPair(i){
 return '<span class="evoPair">'+I(i)+'<span aria-hidden="true">››</span>'+I(gearIcon(i,true))+'</span>'
}
function belt(s,onlyAttack=false){
 const ids=s.active.filter(i=>!onlyAttack||i<8);
 return '<div class="belt">'+ids.map(i=>'<span class="'+(s.evolved(i)?'evo':'')+'" title="'+T(cards[i],s.evolved(i)?4:0)+'">'+I(gearIcon(i,s.evolved(i)))+'<em>'+(s.evolved(i)?'★':s.gear[i])+'</em></span>').join('')+'</div>'
}
const statsLine=s=>'<div class="statline"><b class="pink">HP '+s.hp+'/'+s.maxHP+'</b><b>LV '+s.level+'</b><b>'+l('撃破 ','KOs ')+num(s.kills)+'</b><b class="gold">'+I(25)+s.money+'</b></div>';
function upgrade(){
 const s=game,g=s.gear;
 const pick=s.hand.map((i,k)=>{
   const item=cards[i],l0=g[i]||0,n=l0+1,at=i<8;
   const evo=at&&n===4&&g[PAIRS[i]]>0||PAIRS.includes(i)&&!l0&&g[PAIRS.indexOf(i)]===4;
   const type=i>=LIMITS.length?l('特典','BONUS'):evo?l('進化','EVOLVE'):(i>=18&&i<24||i>=31)?l('レア','RARE'):at?l('攻撃','ATTACK'):l('補助','SUPPORT');
   const rel=at?i:PAIRS.indexOf(i);
   const synergy=detail(i,g);
   let effect=s.survival&&i>=LIMITS.length?l('HPを15回復','Restore 15 HP'):gearEffect(i,s.revision,l,T,speed);
   if(at&&i!==1&&i!==6){
    const dmg=weaponPower(i,n,s.revision);
    effect+=l(' 威力 ',' Power ')+dmg;
    if(i===0&&n>=3&&s.revision>=4)effect+=l('／追加 ',' / extra ')+weaponPower(i,n,s.revision,1);
   }
   if(at&&i===1)effect+=l(' 電球',' Orbs ')+(n+1);
   const intro=evo?'★ '+T(cards[rel],4)+'　'+T(cards[rel],6):synergy;
   return btn('pick'+k,'<div class="cardHead"><span>'+type+'</span><b>'+(LIMITS[i]===1?'★':(l0?'Lv.'+l0+' › '+n:'NEW'))+'</b></div>'+(evo?evolutionPair(rel):I(gearIcon(i),'itemArt'))+
     '<div class="cardCopy"><strong>'+T(item)+'</strong><p>'+effect+'</p></div><div class="comb '+(synergy.startsWith('✓')||evo?'combo':'')+'">'+intro+'</div>',
     'card '+(evo?'legend':i>=18&&i<24||i>=31?'rare':at?'atk':'support'))
 }).join('');
 let body=statsLine(s)+'<div class="rack">'+belt(s)+'<span>'+l('攻撃 ','ATK ')+s.load+'/4</span></div>';
 body+='<p class="reward">'+l('カードを1枚選んで強化','Choose one upgrade')+'</p><div class="cards">'+pick+'</div>';
 const reroll=btn('reroll',svg('redo')+l('引き直し','Reroll')+' ×'+s.rerolls,'minor',!s.rerolls);
 return frame(l('レベルアップ！','Level Up!'),body+'<div class="actions">'+reroll+'</div>','up','','LEVEL '+s.level)
}
function report(s){
 const dps=damage=>(damage*FPS/Math.max(1,s.ticks)).toFixed(1);
 const bot=s.robotDamage;
 const total=s.damage.reduce((v,n)=>v+n,0);
 const rows=s.damage.map((d,i)=>[d,i]).filter(([d])=>d>0).sort((a,b)=>b[0]-a[0]);
 return '<details class="report"><summary>'+l('戦闘レポート','Run stats')+'　'+l('最大','Max ')+s.maxCombo+' COMBO　＋</summary><div>'+
 '<div class="damageStats"><b>'+l('総合DPS','Total DPS')+' '+dps(total)+'</b>'+
 (s.base.bot?'<b>'+l('ロボDPS','Robot DPS')+' '+dps(s.damage[9])+'</b>':'')+'</div>'+
 (s.base.bot?'<div class="damageParts">'+l('レーザー ','Laser ')+num(bot.laser)+(s.bot.pulse?'　'+l('磁力パルス ','Pulse ')+num(bot.pulse):'')+(s.bot.bitPower?'　'+l('双星ビット ','Twin Bits ')+num(bot.bits):'')+'</div>':'')+
 l('電力','Energy')+' '+num(s.bolts)+'　'+l('ラッシュ','Rush')+' ×'+s.overloads+'　'+l('進化','Evolved')+' '+s.evos+
 (s.revision>=5?'<br>'+l('精鋭撃破 ','Elites ')+num(s.eliteKills)+'　'+l('精鋭結晶 ','Elite crystals ')+num(s.pickups[8])+'　+'+num(Math.floor(s.crystalXP/100))+' XP':'')+
 (s.siege&&s.revision>=6?'<br>'+l('最終包囲　撃破 ','Final siege　KOs ')+num(s.siegeKills)+l('体（うち精鋭 ',' (elites ')+num(s.siegeElites)+l('体）',')'):'')+
 (s.revision>=7?'<br>'+l('資材箱 ','Crates ')+s.boxesBroken+'　'+l('キット出現 ','Kits dropped ')+s.kitsDropped+'　HP +'+s.boxHealing:'')+
 (s.revision>=11?'<br>'+l('箱から出たマグネット ','Crate magnets ')+s.magnetsDropped+'　'+l('時計 ','Watches ')+s.watchesDropped:'')+
 (s.siegeLevels?'<br>'+l('包囲戦中のレベルアップ ','Siege levels ')+s.siegeLevels:'')+
 (view==='pause'&&s.bonus?'<br>'+l('金色の敵 ','Golden foes ')+s.gold:'')+
 rows.map(([d,i])=>'<div class="dmg">'+(i===9?pic(botIcon(s.base)):I(i===8?gearIcon(26):gearIcon(i,s.evolved(i))))+'<span>'+(i===9?robotName(botTier(s.base)):i===8?l('追加放電','Extra pulses'):T(cards[i],s.evolved(i)?4:0))+'</span><b>'+num(d)+'</b><i style="width:'+Math.round(100*d/rows[0][0])+'%;background:'+colors[i]+'"></i></div>').join('')+'</div></details>'
}
let itemTab=0,selectedItem=0;
function itemTile(i,drop=false,selected=false){
 const evolved=!drop&&game.evolved(i),name=T(drop?pickups[i]:cards[i],evolved?4:0);
 const level=drop?'×'+game.pickups[i]:evolved?'★':'Lv.'+game.gear[i];
 return '<button type="button" data-do="'+(drop?'loot':'gear')+i+'" title="'+name+'" aria-label="'+name+' '+level+'" class="slot '+(evolved?'evo ':'')+(selected?'chosen':'')+'">'+(drop?pic(pickup[i]):I(gearIcon(i,game.evolved(i))))+'<em>'+level+'</em></button>'
}
function inventory(){
 const s=game,drop=itemTab===1,found=s.pickups.flatMap((n,i)=>n?[i]:[]),ids=drop?found:s.active;
 if(!ids.includes(selectedItem))selectedItem=ids[0];
 const i=selectedItem;
 let body='<div class="tabs">'+btn('equipped',l('装備','Gear')+' '+s.active.length,drop?'':'sel')+btn('collected',l('拾得品','Pickups')+' '+found.length,drop?'sel':'')+'</div>';
 if(i==null)body+='<p>'+l('今回の出撃ではまだ拾得品がありません。','No pickups yet this run.')+'</p>';
 else {
   const d=drop?lootSummary(s,i,l,T,speed):gearSummary(s,i,l,T,speed);
   body+='<div class="slots">'+ids.map(id=>itemTile(id,drop,id===i)).join('')+'</div>'+
     '<article class="itemPage"><div class="row">'+(drop?pic(pickup[i]):I(gearIcon(i,game.evolved(i))))+'<h3>'+d.name+'</h3><b>'+d.rank+'</b></div>'+
     '<strong>'+d.value+'</strong><p>'+d.effect+'</p>'+
     (d.pair?'<p class="recipe">'+d.pair+'</p>':'')+(d.bonus?'<p class="gold">'+d.bonus+'</p>':'')+
     (d.damage!=null?'<div class="row"><span>'+l('累計ダメージ','Total damage')+'</span><b>'+num(d.damage)+'</b></div>':'')+'</article>'
 }
 return frame(l('取得アイテム','Run inventory'),body+btn('pauseMenu',l('一時停止に戻る','Back to pause'),'wide sub'),'inventory','pauseMenu',l('一時停止中','PAUSED')+'　·　WAVE '+s.wave)
}

function partBearing(s){
 const dx=s.world.bot.x-s.p.x,dy=s.world.bot.y-s.p.y;
 const dir='→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
 return dir+' '+s.partDistance+'m'
}
function pause(){
 return frame(l('一時停止','Paused'),statsLine(game)+'<div class="pauseGear">'+
  btn('equipped',l('取得アイテム詳細','Run inventory')+'　'+game.active.length,'inventoryLink')+
  '<div class="slots">'+game.active.map(i=>itemTile(i)).join('')+'</div></div>'+report(game)+
 '<p class="desc">'+T(maps[game.map])+'　·　'+(game.survival?l('生存 ','Survived ')+survivalTime(game.ticks):time(secondsLeft(game.left))+l(' 残り',' left'))+'<br>'+
 (game.part?T(maps[game.map],6)+l(' 回収済み',' recovered'):!game.partAvailable?l('このマップの部品は回収済みです','Part already collected here'):T(maps[game.map],6)+' '+partBearing(game)+' · '+T(maps[game.map],8)+'<br>'+(game.bolts>=PART_POWER?l('回収可能','Ready to collect'):l('回収に必要な電力 ','Energy to collect ')+game.bolts+'/'+PART_POWER))+'</p>'+
 btn('resume',svg('play')+l('再開する','Resume'),'primary wide')+
 '<div class="actions">'+btn('book',l('図鑑','Collection'))+btn('settings',l('設定','Settings'))+btn('full',l('全画面切替','Full screen'))+'</div>'+
 btn('leave',l('中断してタイトルへ','Save & return to title'),'wide')+btn('retire',l('報酬を受け取って終了','End run and collect rewards'),'wide minor'),'narrow','resume',(game.survival?modes()[game.mode]+' · W'+game.wave:'WAVE '+game.wave+' / 10')+(speed===2?' · ×2':''))
}
function miniMap(){
 return '<div id="radarPanel" '+(miniOpen?'':'hidden')+'><strong>'+T(maps[game.map])+'</strong><canvas id="radar" width="496" height="320" aria-label="'+l('ミニマップ','Minimap')+'"></canvas></div>'+
   '<button type="button" id="radarKey" class="tool" data-do="minimap" aria-pressed="'+miniOpen+'" aria-label="'+l('ミニマップ M','Minimap M')+'" title="'+l('ミニマップ','Minimap')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/></svg>M</button>'
}
function toggleMap(){
 if(view!=='run')return;
 miniOpen=!miniOpen;art.radarOpen=miniOpen;save('radar',miniOpen);
 $('#radarKey').setAttribute('aria-pressed',String(miniOpen));
 $('#radarPanel').hidden=!miniOpen;
 if(miniOpen)drawRadar($('#radar'),game)
}
function hud(){
 return '<div class="hud">'+miniMap()+'<div class="headHud"><div class="life"><div class="row"><b id="hp"></b><b id="lvl"></b></div><div class="gauge"><i id="hbar"></i></div><div class="gauge xp"><i id="xbar"></i></div></div>'+
 '<div class="clock"><strong id="wave"></strong><b id="clock"></b></div>'+
 '<div class="numHud"><b id="score"></b><div class="tally"><span id="combo"></span><span id="kills"></span></div></div>'+small('pause','pause',l('一時停止','Pause'))+'</div>'+
 '<div class="timeline"><i id="progress"></i></div><div id="buffs"></div><div id="partTracker">'+I(42+game.map)+'<span id="partStatus"></span></div><div id="bossbar"></div><div id="message"></div><div class="footHud"><div id="loadBelt">'+belt(game,true)+'</div><div class="power"><div id="rush"></div><div class="gauge"><i id="pbar"></i></div></div></div></div>'
}
function paintHUD(){
 if(view!=='run')return;let s=game;
 if(miniOpen)drawRadar($('#radar'),s);
 const text=(id,t)=>{let e=document.getElementById(id);if(e&&e.textContent!==t)e.textContent=t};
 text('hp','HP '+s.hp+'/'+s.maxHP);text('lvl','Lv.'+s.level);text('clock',time(s.survival?elapsed(s):secondsLeft(s.left)));
 $('#partTracker').hidden=!s.partAvailable;
 if(s.partAvailable){
   text('partStatus',(runRound?formName(runRound+1)+' ':l('部品 ','Part '))+partBearing(s)+'\n'+(s.bolts>=PART_POWER?l('回収可能！','Ready!'):l('回収条件　電力 ','Collect at ')+s.bolts+'/'+PART_POWER));
   $('#partTracker').classList.toggle('ready',s.bolts>=PART_POWER)
 }
 // Keep timed events in the existing clock and power slots, clear of the arena.
 text('wave',s.survival?(s.bossRush?'BOSS ':'∞ ')+'W'+s.wave+(speed===2?' ×2':''):s.siege?l('最終包囲','SURVIVE'):s.bonus?'W'+s.wave+' BONUS '+secondsLeft(WAVE_TICKS-s.clock)+'s':speed===2?'W'+s.wave+' / 10 ×2':'WAVE '+s.wave+' / 10');
 $('#wave').classList.toggle('bonus',s.bonus||s.siege);
 $('#progress').style.width=100*s.clock/WAVE_TICKS+'%';
 text('buffs',[s.stopTime?l('時止め ','STOP ')+secondsLeft(s.stopTime)+'s':'',s.magnetTime?l('吸引 ','PULL ')+secondsLeft(s.magnetTime)+'s':'',s.shield?l('バリア','SHIELD'):'',s.frost?l('凍結 ','ICE ')+secondsLeft(s.frost):'',s.sprint?l('加速 ','SPD ')+secondsLeft(s.sprint):''].filter(Boolean).join('  '));
 text('score',s.survival?l('ボス ','BOSS ')+s.elites:num(s.points));text('kills',l('撃破 ','KOs ')+num(s.kills));
 const chain=s.ticks-s.lastKill<24&&s.combo>=5?s.combo:0;
 text('combo',chain?chain+' COMBO':'');
 text('rush',s.boost?'RUSH '+secondsLeft(s.boost)+'s':'VOLT '+s.charge+'/'+s.capacity);
 $('#rush').classList.toggle('active',s.boost>0);
 $('#hbar').style.width=(100*s.hp/s.maxHP)+'%';$('#xbar').style.width=Math.min(100,100*s.xp/s.need)+'%';
 $('#pbar').style.width=100*(s.boost?s.boost/s.boostMax:s.charge/s.capacity)+'%';
 $('#clock').className=s.left<=6*FPS*speed?'pink':'';
 const bosses=s.enemies.filter(e=>e.type===6&&e.hp>0).sort((a,b)=>Number(b.finalBoss)-Number(a.finalBoss)),boss=bosses[0],b=$('#bossbar');
 if(bgm&&score&&!document.hidden&&!s.complete){
   const id=theme(s,!!boss);
   if(score.id!==id)score.select(id)
 }
 if(boss){
   const key=lang+bosses.map(e=>e.id).join('-');
   if(!b.firstChild||b.dataset.ids!==key){
     b.dataset.ids=key;
     b.innerHTML=bosses.map(e=>'<div data-enemy="'+e.id+'" class="'+(e.finalBoss?'king':'baron')+'"><b>'+bossTitle(e)+'</b><div class="gauge"><i></i></div></div>').join('')
   }
   for(const e of bosses)b.querySelector('[data-enemy="'+e.id+'"] i').style.width=100*e.hp/e.max+'%';
 }else if(b.firstChild)b.innerHTML='';
 let msg=s.siege?'':goTime>performance.now()?l('スタンバイ','Get ready'):s.clock<80&&s.wave===1?(controls.connected?l('左スティックで移動　攻撃は自動！','Left stick to move. Auto-attack!'):l('ドラッグ・矢印キーで移動　攻撃は自動！','Drag or use arrows to move. Auto-attack!')):noticeUntil>s.ticks?note:s.wave===1&&s.clock>105&&s.clock<203&&s.bolts<9?l('青い結晶を集めて強化！','Collect blue crystals to level up!'):'';
 const pop=$('#message');
 if(!s.siege&&evoId>=0&&s.ticks<evoUntil){
   const tag=lang+evoId;
   if(pop.dataset.evolution!==tag){
     pop.dataset.evolution=tag;
     pop.innerHTML=evolutionPair(evoId)+'<span><small>'+l('進化！','EVOLVED')+'</small>'+T(cards[evoId],4)+'</span>';
     pop.className='show evolveToast'
   }
 }else{
   if(pop.dataset.evolution){delete pop.dataset.evolution;pop.innerHTML=''}
   text('message',msg);pop.className=msg?'show':''
 }
}
function result(){
 let s=game,won=s.phase==='won';
 let text=won?l('工場を守り抜いた！','Factory secured!'):s.retired?l('帰還しました','Run ended'):l('ゲームオーバー','Game Over');
 return frame(text,'<div class="scoreBig"><small>'+(best?'NEW BEST':s.survival?l('生存時間','SURVIVAL TIME'):'SCORE')+'</small>'+(s.survival?survivalTime(s.ticks):num(s.points))+'</div>'+
 '<div class="earned">'+pic(faces[s.kit])+'<div><b>'+T(kits[s.kit])+'　Lv.'+payout.level+(payout.level>payout.old?'　LEVEL UP!':'')+'</b><p>'+T(maps[s.map])+'　·　+'+payout.xp+' XP'+(s.part?'　✓ '+T(maps[s.map],6):'')+'</p></div>'+coin(s.money)+'</div>'+
 (payout.robot?'<div class="earned botPay">'+pic(botIcon(s.base))+'<div><b>'+robotName(botTier(s.base))+' Lv.'+payout.robot.level+(payout.robot.level>payout.robot.old?'　LEVEL UP!':'')+'</b><p>'+l('援護ダメージ ','Assist damage ')+num(s.damage[9])+'</p></div><strong>+'+payout.robot.xp+' XP</strong></div>':'')+
 (s.gold||s.crates?'<p class="fine">'+l('金色の敵 ','Golden foes ')+s.gold+'　·　'+l('整備宝箱 ','Chests ')+s.crates+'</p>':'')+
 '<div class="statline"><b>WAVE '+s.wave+(s.survival?'':'/10')+'</b><b>'+(s.survival?l('ボス ','Bosses ')+s.elites:time(elapsed(s)))+(speed===2?' ×2':'')+'</b><b>Lv.'+s.level+'</b><b>'+l('撃破 ','KOs ')+num(s.kills)+'</b></div>'+belt(s)+report(s)+
 (fresh.length?'<div class="unlocks"><b>'+l('新しく解放','Unlocked')+'</b> '+fresh.map(i=>i===-1?T(kits[3]):T(cards[i])).join(' ・ ')+'</div>':'')+
 '<div class="reg">'+(s.retired?'<p>'+l('途中帰還はランキング対象外です。','Retired runs are unranked.')+'</p>':!session?.id?'<p>'+(trial?l('試遊記録は再読み込みでリセットされます。','Reloading resets this trial.'):preview?l('確認版の記録はこの端末のみです。','Preview runs are saved on this device.'):l('通信できなかったため端末にのみ記録しました。','Offline run. Saved on this device.'))+'</p>':
 (submit==='ok'||submit==='old')?'<p class="gold">'+(submit==='ok'?l('ランキング登録完了！','Score submitted!'):l('登録済みのベスト記録を維持しました','Your higher record stands.'))+'</p>':
 '<label for="nick">'+l('ランキング用の名前（本名は使わないでください）','Leaderboard nickname (avoid real names)')+'</label><div class="actions"><input id="nick" autocomplete="off" maxlength="10" value="'+escape(nick)+'">'+btn('send',submit==='pending'?l('送信中…','Sending…'):(s.survival?l('タイム登録','Submit time'):l('スコア登録','Submit score')),'sub',submit==='pending')+'</div><p class="fine">'+(submit==='invalid'?l('1〜10文字の文字・数字・「_」「-」「・」が使えます。','Use 1–10 letters, digits or _ - ・'):submit==='expired'?l('登録期限を過ぎました。','This entry has expired.'):submit==='error'?l('登録できませんでした。通信状態をご確認ください。','Could not register. Please check your connection.'):s.survival?l('任意登録。出撃から2時間以内に操作記録を送信し、名前・生存時間・装備を公開します。','Optional. Verify inputs within two hours to publish your nickname, survival time and build.'):l('登録は任意です。出撃から2時間以内に操作記録を送って得点を照合し、名前・得点・装備を公開します。','Optional. Submit within two hours to verify your inputs and publish your nickname, score and gear.'))+'</p>')+'</div>'+
 btn('retry',svg('redo')+l('もう一度挑戦','Play again'),'wide primary',submit==='pending')+
 '<div class="actions">'+btn('workshop',l('キャラ強化','Train'))+btn('rank',I(27)+l('ランキング','Ranking'))+btn('home',l('タイトルへ','Title screen'))+'</div>','narrow result','home',modes()[mode]+(speed===2?' · ×2':''))
}
async function api(body,suffix=''){
 if(crateSeed&&body?.action==='start'&&body.mode!==3)return {seed:crateSeed,day:dayJST()};
 if(preview||parent.arcadeAccess.preview)throw Error('offline');
 if(body)body={...body,permit:await parent.arcadeAccess.ticket()};
 let r=await fetch('https://denki-volt-rush.hushed-ridge-8788.chatgpt.site/api/board'+suffix,{credentials:'omit',referrerPolicy:'no-referrer',method:body?'POST':'GET',headers:{'X-Volt-Player':sid,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(body?.action==='post'?12000:4500)});
 const a=await r.json();if(!r.ok)throw Error(a.error||'offline');return a
}
function ranks(){
 return frame(l('ランキング','Leaderboard'),speedPicker(boardSpeed)+modeTabs([3,0,1,2],rank,'rank')+modeTabs([4,5],rank,'rank')+
 '<div class="actions filters">'+btn('online',l('全体ベスト','Top scores'),local?'':'sel',!!preview)+btn('local',l('この端末の履歴','My history'),local?'sel':'')+'</div>'+
 '<p class="fine">'+(rank===3?(local?l('過去の日替わり挑戦を含みます','Includes past daily runs'):dayJST()+' · '+l('毎日0時更新（日本時間）','Resets at midnight JST')):rank>=4?l('生存時間順・速度別（途中帰還は対象外）','Longest survival by speed. No retired runs.'):l('速度・難易度別のスコア','Scores by speed and difficulty'))+'</p><div id="scores">'+l('読込中…','Loading…')+'</div>','ranks','backRank')
}
let reqId=0;
async function loadBoard(){
 const el=$('#scores'),id=++reqId;
 try{
   const d=local?{results:profile.history.filter(o=>o.mode===rank&&(o.speed??1)===boardSpeed).map(o=>({...o,score:o.points})).sort((a,b)=>rank>=4?b.score-a.score:0)}:await api(null,'?mode='+rank+'&speed='+boardSpeed);
   if(id!==reqId||!el.isConnected)return;
   el.innerHTML=(d.mine?'<p class="mine">'+l('あなたの順位','Your best')+'　#'+d.mine.rank+'　'+boardScore(d.mine.score)+'</p>':'')+
   (d.results.length?'<p class="fine">'+l('記録をタップすると装備が見られます','Select a run to inspect gear')+'</p>': '<div class="empty">'+I(27)+'<p>'+(local?l('まだプレイ記録がありません。','You have no runs yet.'):l('まだ記録がありません。最初のスコアを登録しよう！','No entries yet. Set the first score!'))+'</p>'+btn('rankPlay',l('挑戦する','Play now'),'primary')+'</div>')+
   d.results.map((r,i)=>'<details '+(r.mine?'class="mine"':'')+'><summary><span>'+(local?'':'#'+(i+1))+'</span>'+pic(faces[r.kit])+'<strong>'+escape(local?r.day:r.nick)+'</strong><span>'+(r.won?'CLEAR':'W'+r.wave)+'</span><b>'+boardScore(r.score)+'</b></summary><div>'+time(r.time)+' · '+num(r.kills)+l('体撃破',' KOs')+' '+(maps[r.map]?T(maps[r.map])+' · ':'')+Array.from(r.build).map((n,j)=>+n?I(gearIcon(j,j<8&&+n===4&&+r.build[PAIRS[j]]>0))+' Lv.'+n:'').join(' ')+'</div></details>').join('')
 }catch{if(el.isConnected)el.innerHTML='<p>'+l('通信できませんでした。','Could not connect.')+'</p>'+btn('online',l('再読み込み','Retry'))}
}
function draw(){
 root.dataset.view=view;root.classList.toggle('calm',reduce);
 const live=['run','pause','level','result','inventory','retire'].includes(view);
 root.classList.toggle('live',live);ui.className=view==='home'?'title':view==='run'?'playing':'cover';
 let out='';
 switch(view){
  case 'home':out=home();break;
  case 'help':out=info();break;
  case 'setup':out=setup();break;
  case 'workshop':out=workshop();break;
  case 'robot':out=garage();break;
  case 'refund':out=frame(l('強化を振り直す？','Refund upgrades?'),'<p>'+T(kits[kit])+l('の強化に使ったコインが全額戻ります。キャラレベルは維持されます。',' gets all training coins back and keeps their level.')+'</p>'+btn('doRefund',l('全額戻す','Refund all'),'primary wide')+btn('cancelRefund',l('戻る','Back')),'narrow','cancelRefund');break;
  case 'retire':out=frame(l('今回の出撃を終えますか？','End this run?'),'<p>'+l('コインと経験値を受け取ります。再開とスコア登録はできません。','Keep coins and XP. This ends the run without submitting a score.')+'</p>'+btn('endRun',l('帰還する','Collect rewards'),'wide primary')+btn('pauseMenu',l('戻る','Back')),'narrow','pauseMenu');break;
  case 'jukebox':out=jukebox();break;
  case 'settings':out=settings();break;case 'controller':out=padMenu();break;
  case 'book':out=collection();break;
  case 'rank':out=ranks();break;
  case 'pause':out=pause();break;
  case 'inventory':out=inventory();break;
  case 'run':out=hud();break;
  case 'level':out=upgrade();break;
  case 'result':out=result();break;
  case 'replace':out=frame(l('新しく始めますか？','Start over?'),'<p>'+l('中断したプレイは上書きされます。','Your suspended run will be replaced.')+'</p>'+btn('force',l('新しく始める','New run'),'wide primary')+btn('resumeSave',l('つづきから','Continue'),'wide'),'narrow','setup');break;
  case 'loading':out='<div class="loading">VOLT RUSH</div>';break
 }
 ui.innerHTML=out+(saveError&&view!=='run'?'<div class="storageWarning">'+l('端末への保存に失敗しました。','Could not save on this device.')+'</div>':'');
 if(view==='rank')loadBoard();
 if(view==='run')paintHUD();
 if(live&&game)art.draw(game,stick,false,reduce);controls.render();
}
function bossTitle(e){
 return (e.finalBoss?l('ラスボス','FINAL BOSS'):l('中ボス','MINIBOSS'))+' · '+T(rosters[e.origin??game.map][e.finalBoss?9:6])
}
function fx(ev,a,b,c,d){
 const swarm=game?.siege&&game.revision>=6&&a?.type!==6;
 const crowded=game?.siege&&(a?.special===1||swarm);
 if(crowded&&ev==='hit')return;
 if(crowded&&ev==='kill'){
   if(swarm)art.event('swarmKO',a,game.boost)
 }else art.event(ev,a,ev==='kill'?game?.boost:ev==='heal'?game?.p:b,c,d);
 if(!game)return;
 const s=game,notify=(v,time=40)=>{note=v;noticeUntil=s.ticks+time};
 switch(ev){
 case 'stopwatch':tone(1568,.09,'sine',.055);tone(1175,.10,'sine',.05,.09);tone(784,.24,'triangle',.04,.18);break;
 case 'crack':tone(265,.08,'triangle',.055,0,95);break;
 case 'breakBox':tone(185,.13,'triangle',.073,0,58);if(b)tone(698,.15,'sine',.046,.06,987);break;
 case 'kit':tone(659,.14,'sine',.045);tone(988,.19,'sine',.043,.07);break;
 case 'magPulse':tone(240,.27,'triangle',.055,0,75);tone(760,.16,'sine',.024,.035,330);break;
 case 'bits':tone(890,.10,'sine',.026,0,1420);tone(1080,.13,'triangle',.019,.04,1710);break;
 case 'volta':if(!a.hop)tone(s.base.mk2?880:660,.12,'triangle',.033,0,270);break;
 case 'zap':if(s.ticks%3===0&&flash!==s.ticks){flash=s.ticks;tone(510,.07,'triangle',.022,0,125)}break;
 case 'kill':
   if(a.type===6&&!reduce&&!s.siege){goTime=performance.now()+72}
   if(s.ticks-chainSound>=3){
     chainSound=s.ticks;
     tone(155+Math.min(15,s.combo)*9,.115,'triangle',.077,0,45);
     tone(975+s.combo%6*70,.056,'square',.012,0,350)
   }
   if(s.combo%10===0){const z=Math.min(6,s.combo/10);tone(375+z*50,.12,'square',.027);tone(580+z*65,.18,'triangle',.075,.067)}
   if(a.type===6){notify(bossTitle(a)+l(' 撃破！',' down!'),70);jingle()}break;
 case 'hurt':tone(142,.24,'sawtooth',.033,0,48);break;
 case 'magnet':
   if(a){tone(255,.36,'triangle',.08,0,1350);tone(540,.26,'sine',.04,.11,1620)}
   break;
 case 'pickup':
   if(a.kind===8&&!s.siege)tone(1175,.21,'sine',.06);
   if(s.partAvailable&&s.bolts>=PART_POWER&&s.bolts-a.value<PART_POWER){notify(l('電力50！ ロボ部品を回収可能','50 energy! Robot part ready'),72);tone(880,.15,'sine',.048);tone(1320,.19,'sine',.044,.12)}
   if(s.ticks%3===1&&fast!==s.ticks){fast=s.ticks;tone(740+s.bolts%6*60,.08,'sine',.032)}break;
 case 'boss':notify(bossTitle(a)+l(' 出現！',' incoming!'),60);tone(140,.4,'sawtooth');break;
 case 'rush':notify(l('大群接近！','Swarm incoming!'));tone(220,.26);break;
 case 'boost':tone(210,.43,'triangle',.09,0,1180);break;
 case 'siege':tone(392,.22,'triangle',.09);tone(523,.36,'triangle',.09,.16);break;
 case 'siegeLevel':
   if($('#loadBelt'))$('#loadBelt').innerHTML=belt(s,true);
   levelSound('siege',score?.live?.id??s.map);break;
 case 'level':levelSound(s.level%5===0?'star':'normal',score?.live?.id??s.map);break;
 case 'part':notify((runRound?formName(runRound+1)+' ':'')+T(maps[a],6)+l('を回収！',' recovered!')+(runRound?' '+partCount(partMask(team,runRound)|1<<a)+'/5':''),85);jingle();break;
 case 'secret':notify('★ '+T(cards[a])+l(' 解放！',' unlocked!'),70);jingle();break;
 case 'bonus':jingle();break;
 case 'crate':notify((a<0?l('整備宝箱','Supply chest'):T(cards[a])+' Lv.'+s.gear[a])+'　+'+s.coins.chest,70);jingle();
   if($('#loadBelt'))$('#loadBelt').innerHTML=belt(s,true);break;
 case 'evolve':
   evoId=a;evoUntil=s.ticks+Math.round(1.6*FPS*speed);
   if($('#loadBelt'))$('#loadBelt').innerHTML=belt(s,true);
   jingle();break;
 case 'revive':notify(l('予備ヒューズ発動！','Spare fuse activated!'));jingle();break;
 case 'wave':notify('WAVE '+a+'　'+(s.survival?l('敵が強くなった！','Threat rising!'):s.boss?bossTitle({finalBoss:a===10}):T(waves[a-1])),55);jingle();break
 }
}
function unlockList(got){
 const ids=Object.entries(LOCKS).filter(([_,n])=>got&(1<<n)).map(([i])=>+i);if(got&2)ids.push(-1);return ids
}
function checkpoint(){
 if(!game||game.complete)return;
 updateBook();return save('run2',{log,session,speed,round:runRound,...(game.revision>=10?{ownedParts:game.ownedParts}:{}),revision:game.revision,legacyEnd:game.legacyEnd,map:game.map,base:game.base,mastery,kit:game.kit,mask:game.unlocks,mode,wave:game.wave})
}
function updateBook(){
 const s=game;
 const earn=achievements(s)&~profile.mask;
 if(earn){mastery|=earn;profile.mask|=earn}
 for(let i of s.active)if(!profile.seen.includes(i))profile.seen.push(i);
 for(let i=0;i<8;i++)if(s.evolved(i)&&!profile.evo.includes(i))profile.evo.push(i);
 const mark=id=>{if(!profile.mobs.includes(id))profile.mobs.push(id)};
 for(let i=0;i<mob.length;i++)if(i!==6&&i!==9&&(s.seen||0)&(1<<i))mark(s.map*10+i);
 for(let i=0;i<maps.length*2;i++)if(s.bossSeen&(1<<i))mark(Math.floor(i/2)*10+(i%2?9:6));
 if(s.part)collectPart(team,runRound,s.map);
 team.secret|=s.secrets;profile.found=(profile.found||0)|s.found;
 storeTeam()
}
function finish(){
 const s=game;updateBook();payout=reward(team,s);save('run2',null);
 fresh=unlockList(mastery);if(!s.daily)for(let i=0;i<2;i++)if((s.secrets&~s.base.secret)&(1<<i))fresh.push(i+32);
 const key='v2.'+(speed===2?'2x.':'')+(mode===3?session.day:mode);profile.bests??={};
 const records=s.survival?(profile.survival??={}):profile.bests,recordKey=s.survival?mode+'.'+speed:key;
 best=(!s.survival||!s.retired)&&s.points>(records[recordKey]||0);if(best)records[recordKey]=s.points;
 profile.runs++;if(!s.survival||!s.retired)profile.history.unshift({points:s.points,day:session.day,mode,speed,map:s.map,wave:s.wave,kit:s.kit,time:elapsed(s),kills:s.kills,won:s.phase==='won',build:s.gear.join('')});
 profile.history=profile.history.slice(0,100);storeTeam();
 submit='';jingle(s.phase==='won');switchTo('result')
}
function resume(delay=500){
 goTime=performance.now()+delay;delta=0;last=performance.now();paused=false;switchTo('run')
}
function suspend(){if(view==='run'){paused=true;checkpoint();switchTo('pause')}}
function after(){
 if(game.complete){finish();return}
 if(game.phase==='run'){if(game.clock===0)checkpoint();resume(game.clock===0?420:200);return}
 switchTo(game.phase);checkpoint()
}
async function start(saved=null){
 if(locked)return;locked=true;switchTo('loading');evoId=-1;evoUntil=0;note='';noticeUntil=0;game=null;log='';art.reset();score?.reset();chainSound=-10;
 try{
   mastery=0;runRound=saved?(saved.round??0):partRound(team);
   if(saved){
     mastery=saved.mastery||0;session=saved.session;speed=saved.speed===2?2:1;mode=saved.mode;kit=saved.kit;
     game=replay(session.seed,mode,kit,saved.mask,saved.log,saved.map,saved.base,true,saved.revision??2,saved.legacyEnd,saved.ownedParts);
     if(!game||game.complete)throw Error('incompatible save');
     map=saved.map;
     // A pre-upgrade save has no ownership snapshot. Keep its existing
     // rewards, but don't expose an already recovered part on resume.
     if(!game.part&&(runRound!==partRound(team)||partMask(team)&(1<<map)))game.ownedParts|=1<<map;
     log=saved.log;game.fx=fx;
   }else{
     try{session=await api({action:'start',mode,speed,revision:REVISION})}catch{session={seed:mode===3?daySeed(dayJST()):crypto.getRandomValues(new Uint32Array(1))[0],day:dayJST()}}
     game=new Run(session.seed,mode,kit,profile.mask,fx,map,loadout(team,kit),REVISION,partMask(team));checkpoint()
   }
   if(game.phase==='run')resume(400);else after();if(document.hidden)suspend();jingle()
 }catch{switchTo('home');$('.menu')?.insertAdjacentHTML('beforeend','<p class="fine">'+l('中断データを読み込めませんでした。データは保持しています。','Could not load this run. Your save was kept.')+'</p>')}finally{locked=false}
}
async function send(){
 if(submit==='pending')return;
 nick=$('#nick').value.trim();
 if(!/^[\p{L}\p{N}_ー・-]{1,10}$/u.test(nick)){submit='invalid';draw();return}
 save('nick',nick);submit='pending';draw();
 const run=game;
 try{
 const answer=await api({action:'post',mode,speed,nick,id:session.id,log,mask:run.unlocks,kit:run.kit,map:run.map,base:run.base,ownedParts:run.ownedParts,legacyEnd:run.legacyEnd,points:run.points});
 if(game!==run)return;submit=answer.best?'ok':'old'
 }catch(err){if(game!==run)return;submit=err.message==='expired'?'expired':'error'}
 if(view==='result')draw()
}
function choice(i){
 if(view!=='level'||!game.choose(i))return;
 log+=String.fromCharCode(113+i);tone(833,.09);after()
}
let bookFrom='home',rankFrom='home';
function action(a){
 if(!a||locked)return;
 if(['level','result'].includes(view)&&performance.now()-menuTime<150)return;
 wake();
 if(view==='jukebox'&&['tryLevel','tryStar','trySiege'].includes(a)){
   if(!sfx)return;
   if(a!=='trySiege')score?.previewCue(a==='tryStar');
   levelSound(a==='trySiege'?'siege':a==='tryStar'?'star':'normal',audition);
   return
 }
 tone(374,.07,'square',.018);
 if(/^track[0-6]$/.test(a)){
   const id=+a[5];
   audition=audition===id?-1:id;trackState=audition<0?'':'loading';
   const y=$('.panel').scrollTop;draw();$('.panel').scrollTop=y;
   if(!score)reportTrack('error');else syncMusic();
   return
 }
 if(/^(gear|loot)\d+$/.test(a)){
   itemTab=a.startsWith('loot')?1:0;selectedItem=Number(a.slice(4));switchTo('inventory');return
 }
 if(/^speed[12]$/.test(a)&&(view==='setup'||view==='rank')){
   const next=+a[5],panel=$('.panel'),y=panel.scrollTop;
   if(view==='rank'){if(boardSpeed===next)return;boardSpeed=next}
   else{if(speed===next)return;speed=next;save('speed',speed)}
   draw();$('.panel').scrollTop=y;return
 }
 if(/^mode\d$/.test(a)){const y=$('.panel').scrollTop;mode=+a[4];draw();$('.panel').scrollTop=y;return}
 if(/^kit\d$/.test(a)){const y=$('.panel').scrollTop;kit=+a[3];save('pilot',kit);draw();$('.panel').scrollTop=y;return}
 if(/^map[0-4]$/.test(a)){const y=$('.panel').scrollTop;map=+a[3];save('map',map);draw();$('.panel').scrollTop=y;return}
 if(/^hunt[0-4]$/.test(a)){map=+a[4];save('map',map);action('deploy');return}
 if(/^train[0-5]$/.test(a)){
   if(invest(team,kit,+a[5])){
    const y=$('.panel').scrollTop;storeTeam();tone(784,.2);draw();$('.panel').scrollTop=y
   }return
 }
 if(/^beast[0-4]$/.test(a)){foeMap=+a[5];draw();return}
 if(/^book\d$/.test(a)){book=+a[4];draw();return}
 if(/^rank\d$/.test(a)){rank=+a[4];draw();return}
 if(/^pick\d$/.test(a)){choice(+a[4]);return}
 switch(a){
 case 'home':switchTo('home');break;
 case 'deploy':if(mode===3)mode=1;if(lockedKit(kit))kit=0;switchTo('setup');break;
 case 'workshop':trainFrom=view;if(lockedKit(kit))kit=0;switchTo('workshop');break;
 case 'backTrain':switchTo(trainFrom);break;
 case 'robot':partsPage=!!team.bot&&partMask(team)===31;robotFrom=view;switchTo('robot');break;
 case 'backRobot':switchTo(robotFrom);break;
 case 'refund':switchTo('refund');break;
 case 'cancelRefund':switchTo('workshop');break;
 case 'doRefund':refund(team,kit);storeTeam();switchTo('workshop');break;
 case 'botParts':case 'botStats':partsPage=a==='botParts';draw();break;
 case 'evolveBot':if(evolveRobot(team)){partsPage=false;storeTeam();jingle();tone(1568,.4,'triangle',.045,.32);draw()}break;
 case 'assemble':if(assemble(team)){storeTeam();jingle();draw()}break;
 case 'escort':team.escort=!team.escort;storeTeam();draw();break;
 case 'retire':switchTo('retire');break;
 case 'pauseMenu':switchTo('pause');break;
 case 'endRun':game.retired=true;game.phase='lost';finish();break;
 case 'leave':if(checkpoint())switchTo('home');else $('.panel .desc').textContent=l('保存できません。端末の空き容量をご確認ください。','Save unavailable. Check storage on your device.');break;
 case 'book':foeMap=view==='pause'?game.map:map;bookFrom=view;book=0;switchTo('book');break;
 case 'backBook':switchTo(bookFrom);break;
 case 'rank':boardSpeed=speed;rankFrom=view;rank=view==='result'?mode:3;local=preview||view==='result'&&!session?.id;switchTo('rank');break;
 case 'backRank':switchTo(rankFrom);break;
 case 'rankPlay':speed=boardSpeed;mode=rank;if(kit===3&&!(profile.mask&2))kit=0;switchTo('setup');break;
 case 'online':case 'local':local=a==='local';draw();break;
 case 'send':send();break;
 case 'setup':case 'daily':mode=a==='daily'?3:1;if(kit===3&&!(profile.mask&2))kit=0;switchTo('setup');break;
 case 'help':switchTo('help');break;
 case 'start':if(read('run2',null)){switchTo('replace');break}start();break;
 case 'retry':case 'force':start();break;
 case 'resumeSave':start(read('run2',null));break;
 case 'pause':suspend();break;
 case 'minimap':toggleMap();break;
 case 'equipped':case 'collected':itemTab=+(a==='collected');selectedItem=-1;switchTo('inventory');break;
 case 'resume':resume();break;
 case 'reroll':choice(3);break;
 case 'pad':padFrom=view;switchTo('controller');break;
 case 'backPad':switchTo(padFrom);break;
 case 'dead':case 'swap':controls.set(a);draw();break;
 case 'settings':prev=view;switchTo('settings');break;
 case 'return':switchTo(prev);break;
 case 'full':full();break;
 case 'lang':locale(lang==='ja'?'en':'ja');break;
 case 'sfx':sfx=!sfx;if(!sfx)cue?.stop();save('sfx',sfx);draw();break;
 case 'jukebox':switchTo('jukebox');break;
 case 'backSound':switchTo('settings');break;
 case 'volume':volume=volume%100+25;save('volume',volume);draw();syncMusic();break;
 case 'bgm':bgm=!bgm;save('music',bgm);draw();syncMusic();break;
 case 'reduce':reduce=!reduce;save('reduced',reduce);draw();break;
 }
}
function dir(){
 let x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),
 y=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 if(!x&&!y&&padState){x=padState.x;y=padState.y}
 if(stick&&stick.u**2+stick.v**2>56){x=stick.u;y=stick.v}
 return x||y?((Math.round(Math.atan2(y,x)*32/Math.PI)+64)%64):64
}
function loop(now){
 padState=controls.poll(now);
 if(view==='run'&&!paused&&game){
   if(now>=goTime)delta+=speed*Math.min(165,Math.max(0,now-Math.max(last,goTime)));
   const v=dir();let moved=false;
   while(delta>=1000/FPS&&game.phase==='run'){
    delta-=1000/FPS;art.update();art.snapshot(game,v!==64);game.tick(v);log+=String.fromCharCode(48+v);moved=true;
    if(!game.complete&&(game.ticks%210===0||game.part&&runRound===partRound(team)&&!(partMask(team)&(1<<game.map))||game.secrets&~team.secret))checkpoint()
   }
   if(moved){
     paintHUD();
     if(bgm&&score){
       if(!game.survival&&(game.wave===4||game.wave===9)&&game.clock>=WAVE_TICKS-300&&game.clock<WAVE_TICKS-295)
         score.prepare(game.wave===4?5:6);
     }
   }
   if((moved||now-frameAt>11)&&now>=goTime){art.draw(game,stick,v!==64,reduce,delta*FPS/1000);frameAt=now}
   if(game.phase!=='run')after()
 }
 last=now;requestAnimationFrame(loop)
}
ui.addEventListener('click',e=>{let b=e.target.closest('button[data-do]');if(b&&!b.disabled)action(b.dataset.do)});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
 let k=e.key.toLowerCase();
 if(view==='run'&&['a','s','w','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.add(k);e.preventDefault();return}
 if(e.repeat)return;
 if((k==='m'||e.code==='KeyM')&&view==='run'){e.preventDefault();toggleMap();return}
 if(k==='escape'||k==='p'){
   if(view==='run')suspend();else if(view==='pause')resume();else if(k==='escape')$('.bar .tool')?.click()
 }else if(['1','2','3'].includes(k)&&view==='level')action('pick'+(Number(k)-1));
 else if(k==='enter'&&!e.target.matches('button,a,summary')){
  const a={home:'setup',setup:'start',pause:'resume'}[view];if(a){e.preventDefault();action(a)}
 }
});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
arena.addEventListener('pointerdown',e=>{
 if(view!=='run'||stick||e.button!==0)return;
 const b=arena.getBoundingClientRect();stick={id:e.pointerId,x:e.clientX-b.left,y:e.clientY-b.top,u:0,v:0};
 arena.setPointerCapture(e.pointerId)
});
arena.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId){const b=arena.getBoundingClientRect();stick.u=e.clientX-b.left-stick.x;stick.v=e.clientY-b.top-stick.y}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(ev,e=>{if(e.pointerId===stick?.id)stick=null});
window.addEventListener('blur',()=>{clear();suspend()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
   cue?.stop();suspend();
   if(view==='jukebox'){audition=-1;trackState='';draw()}
 }
 syncMusic()
});
window.addEventListener('pagehide',()=>{cue?.stop();score?.select(-1);if(['run','level','pause','inventory','retire'].includes(view))checkpoint()});
new ResizeObserver(()=>{if(game&&root.classList.contains('live'))art.draw(game,stick,false,reduce)}).observe(root);
shell();switchTo('home');requestAnimationFrame(loop);
