import {createShift,sort,advance,ranks,PRACTICE_GOAL,DURATION,FEVER,CHARGE,COMBO_STEP,comboMultiplier,shipmentPoints} from './shift.js?v=combo-1';
import {copy} from './locales.js?v=keys-1';
import {Line} from './line.js?v=fever-1';
import {unlock,sfx,stopSong,playSong,songVolume} from './sound.js?v=score-music';
import {rankingUI} from './ranking.js?v=gate1';
import {keySettings} from './controls.js?v=keys-1';

const $=id=>document.getElementById(id);
const docks=[...document.querySelectorAll('.dock')];
const board=new Line($('board'),docks,$('hud'));
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
let text=copy[document.documentElement.lang];
const format=n=>n.toLocaleString(text.lang);
let lastResult;
const storage={
 get(key,def){try{return localStorage.getItem('denki.line.v1.'+key)??def}catch{return def}},
 set(key,value){try{localStorage.setItem('denki.line.v1.'+key,value);return true}catch{return false}}
};
let best=Number(storage.get('best','0'))||0,soundOn=storage.get('sound','on')!=='off';
const scores=rankingUI(storage,()=>text);
const controls=keySettings(storage,()=>text);
let feverEffects=storage.get('feverEffects','on')!=='off';
const effectButtons=document.querySelectorAll('[data-fever-effects]');
function syncEffects(){
  for(const button of effectButtons){
    button.setAttribute('aria-pressed',String(feverEffects));
    button.title=text.effectsHint;
    button.querySelector('b').textContent=feverEffects?'ON':'OFF';
  }
}
for(const button of effectButtons){
  button.onclick=event=>{
    feverEffects=!feverEffects;
    storage.set('feverEffects',feverEffects?'on':'off');
    syncEffects();
    if(state==='pauseInfo'){
      render();
      if(event.detail)$('mainAction').focus({preventScroll:true});
    }
  };
}
let volume=Math.min(100,Math.max(0,Number(storage.get('volume','45'))));
let audition=false,waiting=false;
function musicLabels(){
  $('listen').setAttribute('aria-pressed',String(audition));
  $('listen').setAttribute('aria-label',audition?text.stop:text.listen);
  $('listen').title=(audition?text.stop:text.listen)+' · Parcel Express';
  $('musicLevel').value=String(volume);
  $('volumeLabel').textContent=volume+'%';
}
function silence(){
  stopSong();audition=false;musicLabels();
}
function playLine(){
  if(state==='active'&&soundOn&&volume)playSong(shift.elapsed,volume);
}
$('listen').onclick=()=>{
  if(audition){silence();return}
  audition=true;musicLabels();
  playSong(0,volume||45,()=>{audition=false;musicLabels()});
};
$('musicLevel').oninput=()=>{
  volume=Number($('musicLevel').value);storage.set('volume',String(volume));
  musicLabels();songVolume(volume);
};
$('ranking').onclick=()=>{silence();scores.open(false)};
let state='title',shift,origin=0,frame=0,first=true,previousSecond;
const gauge=Array.from({length:CHARGE},()=>$('gauge').appendChild(document.createElement('i')));
const ring=$('timeBubble').querySelector('circle');
const write=(e,str)=>{if(e.textContent!==String(str))e.textContent=str};
const beep=(...args)=>{if(soundOn)sfx(...args)};
function activate(){if(soundOn)unlock()}
function audioButton(){
  $('sound').innerHTML=icon(soundOn?'volume':'silent');
  $('sound').setAttribute('aria-pressed',String(soundOn));
  $('sound').setAttribute('title',soundOn?text.mute:text.unmute);
}
$('sound').onclick=()=>{
  silence();soundOn=!soundOn;playLine();storage.set('sound',soundOn?'on':'off');activate();beep('tap');audioButton();$('sound').blur();
};
audioButton();
for(const [x,y,s] of [[31,23,3.5],[77,24,2.3],[61,8,4],[41,48,3],[74,55,3],[20,80,2],[82,76,2],[9,12,2.6],[28,65,3],[57,54,2]]){
  const star=document.createElement('i');
  star.style.cssText='left:'+x+'%;top:'+y+'%;width:'+s+'%;animation-delay:-'+(x%14*.27)+'s';
  $('stars').append(star);
}
function changeScreen(name){
  if(name!=='active')silence();
  state=name;$('game').dataset.screen=name;
  const title=name==='title';
  $('home').hidden=!title;$('floor').hidden=title;
  if(title)write($('record'),format(best));
}
function close(){if($('overlay').open)$('overlay').close()}
function modal(name,title){
  cancelAnimationFrame(frame);
  changeScreen(name);
  $('home').hidden=name!=='guide';$('floor').hidden=name==='guide';
  write($('dialogTitle'),title);
  for(const id of ['guide','report','pauseInfo'])$(id).hidden=name!==id;
  $('closeGuide').hidden=name!=='guide';
  $('backHome').hidden=name==='guide';
  $('secondAction').hidden=name==='report'&&!shift.practice;
  if(!$('overlay').open)$('overlay').showModal();
  $('mainAction').focus({preventScroll:true});
  $('overlay').scrollTop=0;
}
function home(){
  cancelAnimationFrame(frame);close();changeScreen('title');shift=null;scores.reset();first=true;
  $('floor').classList.remove('hot');
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function guide(){
  activate();beep('tap');modal('guide',text.how);
  guideActions();
}
function guideActions(){
  write($('dialogTitle'),text.how);
  $('mainAction').innerHTML=icon('practice')+text.tryPractice;
  $('secondAction').innerHTML=icon('timer')+text.challenge;
}
async function start(practice){
  if(waiting)return;
  silence();activate();close();cancelAnimationFrame(frame);
  scores.reset();
  if(practice)shift=createShift(true);
  else{
    waiting=true;shift=null;state='loading';$('game').dataset.screen=state;
    $('floor').hidden=true;$('home').hidden=false;
    $('home').inert=true;write($('challenge').querySelector('span'),text.wait);
    shift=await scores.start();
    waiting=false;$('home').inert=false;write($('challenge').querySelector('span'),text.challenge);
  }
  beep('start');first=true;previousSecond=60;
  changeScreen('ready');
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  board.reset();board.resize();
  for(const btn of docks)btn.classList.remove('pressed','hint');
  render();
}
function render(){
  const s=shift,t=s.elapsed;
  const hot=t<s.feverUntil,wrong=t<s.lockedUntil;
  const remain=Math.ceil((DURATION-t)/1000),countdown=(s.feverUntil-t)/FEVER;
  const tr=s.practice?(PRACTICE_GOAL-s.hits)/PRACTICE_GOAL:(DURATION-t)/DURATION;
  const time=s.practice?PRACTICE_GOAL-s.hits:remain;
  write($('score'),format(s.score));write($('combo'),s.combo);
  $('score').classList.toggle('longScore',s.score>=100000);
  $('score').classList.toggle('million',s.score>=1000000);
  write($('time'),time);
  write($('timerLabel'),s.practice?text.practiceClock:text.clock);
  $('timeBubble').classList.toggle('urgent',!s.practice&&remain<=10);
  ring.style.strokeDashoffset=100*(1-tr);
  $('floor').classList.toggle('hot',hot&&feverEffects);
  const fill=hot?Math.ceil(countdown*CHARGE):s.charge;
  gauge.forEach((bar,i)=>bar.classList.toggle('lit',i<fill));
  if(!s.practice&&remain!==previousSecond&&remain<=5&&remain>0)beep('tick');
  previousSecond=remain;
  const next=s.queue[0];
  const tip=$('tip');
  write($('target'),text.target(text.shapes[next]));
  const note=$('announcement');
  if(wrong){
    write(note,text.wrong(text.shapes[next]));note.className='warn';
  }else if(first){
    write(note,s.practice?text.training(PRACTICE_GOAL):text.ready);note.className='';
  }else write(note,'');
  // Keep the earned multiplier visible beside the belt, even after Fever expires.
  const showCombo=s.combo>=COMBO_STEP;
  const toNext=COMBO_STEP-s.combo%COMBO_STEP;
  write($('comboValue'),'×'+comboMultiplier(s.combo));
  if(hot&&feverEffects)write($('feverTime'),text.feverTime((Math.ceil((s.feverUntil-t)/100)/10).toFixed(1)));
  $('comboNotice').toggleAttribute('hidden',!showCombo);
  $('feverNotice').toggleAttribute('hidden',!hot||!feverEffects);
  for(let n=0;n<3;n++)docks[n].classList.toggle('hint',n===next&&(wrong||first||(s.practice&&s.hits<4)));
  write(tip,first?text.tip:
    hot?text.bonus(format(shipmentPoints(s.combo+1,hot))):
    s.practice?text.left(PRACTICE_GOAL-s.hits):
    text.shipped(s.hits,toNext,comboMultiplier(s.combo+toNext)));
  board.paint(s,t,first,text.next,feverEffects);
}
function update(now){
  if(state!=='active')return;
  advance(shift,now-origin);
  if(shift.done){end();return}
  render();frame=requestAnimationFrame(update);
}
function tap(lane){
  if(state!=='active'&&state!=='ready')return;
  const now=performance.now();activate();
  if(first){
    origin=now;changeScreen('active');first=false;playLine();
    frame=requestAnimationFrame(update);
  }
  const res=sort(shift,lane,now-origin);
  if(!res){if(shift.done)end();return}
  if(!shift.practice)scores.record(lane,shift.elapsed);
  const key=docks[lane];key.classList.add('pressed');
  clearTimeout(key.release);key.release=setTimeout(()=>key.classList.remove('pressed'),95);
  board.dispatch(res,shift.elapsed);
  if(res.wrong)beep('miss');
  else{
    beep(res.triggered?'bonus':'ship',lane,shift.combo);
    if(shift.combo%COMBO_STEP===0&&!board.reduced&&(feverEffects||shift.elapsed>=shift.feverUntil)){
      $('comboValue').animate([{transform:'scale(1)'},{transform:'scale(1.16)',color:'#fff'}, {transform:'scale(1)'}],{duration:260,easing:'ease-out'});
    }
  }
  if(shift.done){end();return}
  render();
}
function end(){
  const s=shift;
  if(state==='report')return;
  cancelAnimationFrame(frame);
  render();
  const old=best,fresh=!s.practice&&s.score>best;
  if(fresh){best=s.score;storage.set('best',String(best))}
  lastResult={fresh,old};
  if(!s.practice)scores.finish(s);
  showResults();
  modal('report',s.practice?text.practiceResult:text.report);
  beep('end');
}
// Redrawing a translated result must not recalculate the saved score.
function showResults(){
  const s=shift,{fresh,old}=lastResult;
  scores.showEntry(s.practice);
  const rank=ranks.findLastIndex(v=>s.score>=v);
  const next=ranks[rank+1];
  write($('dialogTitle'),s.practice?text.practiceResult:text.report);
  $('honor').innerHTML=icon('trophy')+(s.practice?text.complete:text.ranks[rank]);
  write($('total'),format(s.score));
  const stamp=$('better');stamp.classList.toggle('fresh',fresh);
  write(stamp,s.practice?text.unranked:fresh?(old?text.newBest(format(s.score-old)):text.firstBest):text.personal(format(best)));
  write($('sent'),text.count(s.hits));
  const accuracy=s.hits/(s.hits+s.misses||1);
  write($('accuracy'),(accuracy===1?100:Math.floor(accuracy*1000)/10)+'%');
  write($('streak'),s.top);
  write($('peakBoost'),'×'+comboMultiplier(s.top));
  write($('feedback'),s.practice?text.nextGame:
    next?text.nextRank(format(next-s.score),text.ranks[rank+1]):text.topRank);
  $('mainAction').innerHTML=s.practice?icon('timer')+text.challenge:icon('again')+text.playAgain;
  $('secondAction').innerHTML=icon('practice')+text.repeat;
}
function pause(){
  if(state!=='active'&&state!=='ready')return;
  if(!first){
    advance(shift,performance.now()-origin);
    if(shift.done){end();return}
  }
  pauseActions();
  modal('pauseInfo',text.pause);
}
function pauseActions(){
  write($('dialogTitle'),text.pause);
  write($('soFar'),text.paused(shift.practice,Math.ceil((DURATION-shift.elapsed)/1000),format(shift.score)));
  $('mainAction').textContent=text.resume;
  $('secondAction').innerHTML=icon('again')+text.restart;
}
function resume(){
  activate();beep('tap');close();
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  origin=performance.now()-shift.elapsed;
  changeScreen(first?'ready':'active');board.resize();render();playLine();
  if(!first)frame=requestAnimationFrame(update);
}
$('mainAction').onclick=()=>state==='pauseInfo'?resume():start(state==='guide');
$('secondAction').onclick=()=>start(state==='guide'?false:shift.practice);
$('backHome').onclick=$('closeGuide').onclick=home;
$('instructions').onclick=guide;
$('training').onclick=()=>start(true);
$('challenge').onclick=()=>start(false);
$('pauseGame').onclick=pause;
$('keySettings').addEventListener('close',()=>{
  if(state==='pauseInfo'&&$('overlay').open)$('mainAction').focus({preventScroll:true});
});
$('overlay').addEventListener('cancel',ev=>{ev.preventDefault();state==='pauseInfo'?resume():home()});
docks.forEach((btn,i)=>{
  btn.addEventListener('pointerdown',ev=>{
    if(drawerOpen()||ev.button!==0||!ev.isPrimary)return;
    ev.preventDefault();tap(i);
  });
  btn.onclick=ev=>{if(!drawerOpen()&&ev.detail===0)tap(i)};
});
// Opening a site drawer suspends the run without covering the search field
// with a modal. Closing the last drawer brings up the normal resume dialog.
const drawers=[...parent.document.querySelectorAll('.dc-shell .dc-drawer, .game-help')];
const drawerOpen=()=>drawers.some(el=>el.matches('dialog')?el.open:!el.hidden);
const watchDrawers=new MutationObserver(()=>{
  if(drawerOpen()){
    if(state==='active'){
      cancelAnimationFrame(frame);
      advance(shift,performance.now()-origin);
      if(shift.done){end();return}
      changeScreen('browsing');
    }
  }else if(state==='browsing'){
    origin=performance.now()-shift.elapsed;
    changeScreen('active');
    pause();
  }
});
for(const drawer of drawers)watchDrawers.observe(drawer,{attributes:true,attributeFilter:['hidden','open']});
window.addEventListener('keydown',ev=>{
  if(controls.open||ev.defaultPrevented||ev.isComposing||drawerOpen()||ev.target.closest?.('header,footer,input,textarea,select,[contenteditable]'))return;
  if(ev.metaKey||ev.altKey||ev.ctrlKey)return;
  const action=controls.action(ev.code);
  if(action===-1)return;
  const activatesButton=(ev.code==='Space'||ev.code==='Enter'||ev.code==='NumpadEnter')&&document.activeElement.tagName==='BUTTON';
  if(state==='pauseInfo'&&action===3&&(!activatesButton||document.activeElement===$('mainAction'))){
    ev.preventDefault();if(!ev.repeat)resume();return;
  }
  if(state!=='ready'&&state!=='active')return;
  if(activatesButton)return;
  ev.preventDefault();
  if(ev.repeat)return;
  if(action===3)pause();
  else tap(action);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='active')pause();if(audition)silence()}});
window.addEventListener('blur',()=>{if(state==='active')pause();if(audition)silence()});
window.addEventListener('pagehide',silence);
const resize=new ResizeObserver(()=>{if(shift){board.resize();render()}});
resize.observe($('game'));resize.observe($('docks'));resize.observe($('hud'));
window.addEventListener('storage',ev=>{if(ev.key==='denki.line.v1.best'){best=Math.max(best,Number(ev.newValue)||0);write($('record'),format(best))}});

// Translate the view in place so switching never discards an active shipment.
function localize(){
  const lang=parent.gamePref.current();
  const root=document.documentElement;
  text=copy[lang];
  root.lang=lang;
  document.title=copy[lang].title;
  for(const node of document.querySelectorAll('[data-t]'))write(node,text[node.dataset.t]);
  for(const node of document.querySelectorAll('[data-html]'))node.innerHTML=text[node.dataset.html];
  for(const attr of ['aria-label','href','placeholder','content']){
    for(const node of document.querySelectorAll('[data-'+attr+']')){
      node.setAttribute(attr,text[node.getAttribute('data-'+attr)]);
    }
  }
  for(const btn of document.querySelectorAll('[data-switch]'))btn.lang=text.other;
  controls.refresh();syncEffects();audioButton();musicLabels();
  if(waiting)write($('challenge').querySelector('span'),text.wait);
  write($('record'),format(best));
  if(shift){board.resize();render()}
  if(state==='pauseInfo')pauseActions();
  if(state==='guide')guideActions();
  if(state==='report')showResults();
  document.dispatchEvent(new CustomEvent('game-language',{detail:lang}));
}
for(const btn of document.querySelectorAll('[data-switch]')){
  btn.onclick=()=>parent.gamePref.select(text.other);
}
window.addEventListener('arcade-language',localize);
home();
localize();
