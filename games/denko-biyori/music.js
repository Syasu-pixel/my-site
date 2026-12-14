"use strict";
// Native playback keeps the track in time while the foreground puzzles run.
let track=null,trackId='',fader=0,canPlay=false;
function tune(){
 if(!canPlay||!options.on||!options.music||document.hidden){
   if(track)track.pause();return
 }
 const wanted=themeName();
 if(wanted!==trackId){
   const previous=track;
   trackId=wanted;track=new Audio('music/'+wanted+'.mp3');track.loop=true;
   track.volume=0;
   if(previous)previous.pause();
 }
 const vol=(options.volume??45)/100*(mini?.type===1?.18:.52);
 if(track.paused)track.play().catch(()=>{});
 cancelAnimationFrame(fader);
 const current=track,start=performance.now(),from=track.volume;
 function fade(t){
  if(current!==track)return;
  const u=Math.min(1,Math.max(0,(t-start)/420));
  current.volume=from+u*(vol-from);
  if(u<1)fader=requestAnimationFrame(fade)
 }
 fader=requestAnimationFrame(fade);
}
document.addEventListener('visibilitychange',tune);
window.addEventListener('pagehide',()=>track?.pause());
window.addEventListener('pageshow',()=>{if(canPlay)tune()});
document.addEventListener('input',ev=>{
 if(ev.target.id==='cup-volume'){options.volume=Number(ev.target.value);save('audio',options);tune()}
});
function controlsAudio(){
 return '<label class="musicLevel">'+bilingual('BGM音量','Music volume')+'<input id="cup-volume" type="range" min="0" max="100" value="'+(options.volume??45)+'"></label>'
}
