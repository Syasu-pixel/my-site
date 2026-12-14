"use strict";
let frameTime=.016,lastFrame=performance.now();
const pointers=new Map();
let mouseControls=false;
function canClickBuild(p,s){
 return !!(s&&isBench(s)&&s.items&&!s.item&&!s.run&&!p.item&&!p.job&&!p.tasks.length&&p!==bottleOwner()&&(!net.active()||!net.walkPending()||p.transfers?.some(q=>q.s===s)))
}
function shiftHeld(){return input.has('ShiftLeft')||input.has('ShiftRight')}
function resume(){input.clear();$('#pop').hidden=true;state='play';lastFrame=performance.now();resize()}
function action(go){
 unlock();sfx('tap');
 if(net.act(go))return;
 if(go.startsWith('parts')){catalog(Number(go.slice(5)));return}
 if(go.startsWith('zone')){level=6*Number(go.slice(4));choose();return}
 if(go.startsWith('ticket')){ticketView(Number(go.slice(6)));return}
 if(go.startsWith('lv')){level=Number(go.slice(2));choose();return}
 switch(go){
  case 'home':title();break;
  case 'solo':case 'duo':players=go==='solo'?1:2;choose();break;
  case 'boy':case 'girl':prefs.solo=solo=go==='girl'?1:0;save();choose();break;
  case 'catalog':catalog();break;
  case 'map':choose();break;
  case 'start':case 'practice':openShift(go==='practice');break;
  case 'retry':openShift(practice);break;
  case 'next':level=Math.min(missions.length-1,level+1);choose();break;
  case 'buildA':case 'buildB':
   if(state==='play')pressBuild(game.crew[game.active],all(go.at(-1))[0]);
   break;
  case 'assist':assist();break;
  case 'p0':case 'p1':game.active=Number(go[1]);break;
  case 'pause':pause();break;
  case 'resume':resume();break;
  case 'help':help();break;
  case 'return':if(fromHelp==='play')resume();else if(fromHelp==='pause')pause();else if(fromHelp==='map')choose();else title();break;
  case 'render':prefs.low=!prefs.low;save();pause();break;
  case 'guide':prefs.guide=guide=!guide;save();pause();break;
  case 'audio':prefs.mute=!prefs.mute;save();if(!prefs.mute)unlock();if(bus)bus.gain.value=prefs.mute?0:.55;
   if(state==='pause')pause();else title();break;
  case 'lang':switchLanguage();break;
  case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(!b)return;b.blur();action(b.dataset.go)});
document.addEventListener('keydown',e=>{
 const k=e.code;
 if(k==='Escape'||k==='KeyP'){
  if(e.repeat)return;
  if(state==='lobby')net.leave();else if(state==='play')pause();else if(state==='pause'||state==='ticket'||state==='radio')resume();else if(state==='catalog')choose();else if(state==='help')action('return');else if(state==='map')title();return
 }
 if(state!=='play'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','Enter','NumpadEnter','ShiftLeft','ShiftRight','Slash','KeyQ','KeyF','KeyG','Comma','Period'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 input.add(k);
 // On an actionable bench Shift changes the click to removal. Keep movement dashes.
 if(k.startsWith('Shift')&&canClickBuild(game.crew[game.active],hover)&&
    !['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].some(key=>input.has(key)))return;
 if(net.active()){net.key(k);return}
 const id=players===2&&(/Arrow|Enter|Right|Slash|Comma|Period/.test(k))?1:0,p=game.crew[id];
 if(['Space','KeyE','Enter','NumpadEnter'].includes(k))control(p);
 else if(k==='KeyF'||k==='Comma')pressBuild(p,all('A')[0]);
 else if(k==='KeyG'||k==='Period')pressBuild(p,all('B')[0]);
 else if(k.startsWith('Shift'))dash(p);
 else if(k==='KeyQ'||k==='Slash')handoff(p)
});
document.addEventListener('keyup',e=>{input.delete(e.code);if(net.active())net.motion()});
window.addEventListener('blur',()=>{if(net.online()){net.stopKeys();return}input.clear();pointers.clear();if(state==='play'&&game.started)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'){if(net.online())net.stopKeys();else pause()}});
window.addEventListener('resize',resize);
new ResizeObserver(resize).observe(sky);
field.addEventListener('pointermove',e=>{if(state==='play'&&e.pointerType==='mouse'){mouseControls=true;const s=hit(e);hover=s?.k?s:null;field.style.cursor=hover?'pointer':'crosshair'}});
field.addEventListener('pointerleave',()=>hover=null);
field.addEventListener('pointerdown',e=>{
 if(state!=='play'||e.button!==0)return;
 e.preventDefault();const s=hit(e);if(!s)return;
 field.setPointerCapture(e.pointerId);
 const p=players===2&&!s.k&&game.crew.find(p=>(!net.active()||p.id===net.me())&&dist(p,s)<.8);
 if(p)game.active=p.id;
 mouseControls=e.pointerType==='mouse';
 if(!mouseControls)hover=null;
 // Station taps are unambiguous. Keep pointer-up for dragging a worker,
 // choosing the floor and committing a mouse build.
 if(net.active()&&e.pointerType==='touch'&&s.k){
  pointers.delete(e.pointerId);net.walk(s);return
 }
 const worker=game.crew[game.active];
 const build=mouseControls&&!p&&!e.shiftKey&&canClickBuild(worker,s)?s.items:null;
 pointers.set(e.pointerId,{p:worker,start:s,drag:!!p,build});
});
field.addEventListener('pointerup',e=>{
 const a=pointers.get(e.pointerId);pointers.delete(e.pointerId);
 if(!a||state!=='play'||!game.crew.includes(a.p))return;
 const s=hit(e);if(!s)return;
 if(a.drag&&!s.k&&s.x===a.start.x&&s.y===a.start.y)return;
 if(a.drag&&!s.k&&dist(game.crew[1-a.p.id],s)<.8){if(net.active())net.cmd('pass');else handoff(a.p);return}
 // Reuse the Build button command. Never commit a changed batch or a drag.
 if(a.build&&s===a.start&&!e.shiftKey){
  if(game.crew[game.active]===a.p&&canClickBuild(a.p,s)&&s.items===a.build)action('build'+s.k);
  return
 }
 if(net.active())net.walk(s);else orderWalk(a.p,s)
});
field.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
function frame(now){
 const elapsed=now-lastFrame;
 if(state==='play'&&net.active()){
  // Cap work on high refresh screens. Never delay event processing.
  if(elapsed>0&&elapsed<(lowResolution?30:14)){requestAnimationFrame(frame);return}
  sampleRoom(now,elapsed)
 }
 let dt=Math.min(.15,Math.max(0,elapsed/1000));lastFrame=now;frameTime=dt;
 if(state==='play'){
  tm+=dt;
  if(net.active())net.render(dt);
  else while(dt>0&&state==='play'){const part=Math.min(1/90,dt);tick(part);dt-=part}
  if(state==='play'){painter();music()}
 }
 requestAnimationFrame(frame)
}
$('.shines').innerHTML=Array.from({length:15},(_,i)=>'<i style="left:'+((7+31*i)%97)+'%;top:'+((19+51*i)%92)+'%;animation-delay:-'+(i*.37)+'s"></i>').join('');
title();document.fonts.load('900 24px Sky').then(()=>{logo();base=null});requestAnimationFrame(frame);
