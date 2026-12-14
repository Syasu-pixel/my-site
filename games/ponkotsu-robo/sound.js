'use strict';
let ac=null,beat=0,nextNote=0,theme=-1,lastHit=0;
function audio(){
 try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();nextNote=ac.currentTime}
 if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}
}
function tone(f,d,v=.035,w='triangle',start=0,end=0){
 if(!ac||!f)return;
 let t=ac.currentTime+start,o=ac.createOscillator(),a=ac.createGain();o.type=w;o.frequency.value=f;
 if(end)o.frequency.exponentialRampToValueAtTime(end,t+d);
 a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+d+.02)
}
function sfx(id){
 if(!P.fx||!ac)return;
 if(id==='hit'){if(ac.currentTime-lastHit<.14)return;lastHit=ac.currentTime;tone(155,.095,.045,'triangle',0,40);return}
 if(id==='deploy')return tone(260,.135,.038,'square',0,545);
 if(id==='pop')return tone(140,.21,.05,'sawtooth',0,36);
 if(id==='pulse'){tone(200,.6,.058,'sawtooth',0,1230);tone(120,.9,.13,'triangle',.22,42);return}
 const notes={tap:[550,774],level:[523,659,784,1046],win:[392,493,587,784,0,784,987,1175,1568],lose:[370,330,294,220],boss:[120,0,120,0,90]}[id]||[];
 notes.forEach((f,i)=>tone(f,.25,.068,'triangle',i*(id==='tap'?.05:.106)));
}
const tunes=[
[0,4,7,12,11,7,4,7,2,5,9,5,7,4,2,4],
[7,7,4,0,2,4,7,9,12,9,12,11,7,4,5,2],
[0,3,7,10,8,7,3,2,0,3,5,7,10,12,10,7],
[12,7,9,4,5,7,4,0,2,5,7,9,11,7,9,7],
[0,7,12,14,15,12,10,7,8,5,3,0,2,5,7,10],
[12,0,7,3,10,0,7,3,8,5,3,0,2,7,5,2],
[0,12,7,3,0,12,8,3,2,10,7,0,3,5,7,8],
[0,0,7,0,6,0,7,0,12,10,8,7,6,3,2,0]];
function music(){
 if(!ac||!P.music||document.hidden||paused||ac.state!=='running')return;
 let m=!G?0:G.boss&&G.boss.hp>0?7:G.w+1;
 if(theme!==m){theme=m;beat=0;nextNote=ac.currentTime}
 if(ac.currentTime<nextNote)return;
 const b=beat++,d=[.192,.144,.166,.147,.162,.13,.134,.112][m],root=[261,293,246,293,261,220,233,220][m];
 nextNote=ac.currentTime+d;
 const f=n=>root*2**(n/12);
 if(b%8!==7)tone(f(tunes[m][(b+(b%64>=32?8:0))%16]+(b%32>=16?5:0)),d*1.4,m===7?.015:.028,m===7?'square':'triangle');
 if(!(b%2))tone(f([-12,-17,-19,-14][(b>>3)%4]+(b%4?7:0)),d*2,.018,'square');
 if(b%4===0)tone(118,.15,.065,'sine',0,37);
 if(b%4===2)tone(1600,.05,.009,'triangle',0,230);
}
setInterval(music,35);
