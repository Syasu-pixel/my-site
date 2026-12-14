"use strict";
let audio,bus,noise,beat=0,when=0;
function unlock(){
 if(prefs.mute)return;
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   bus=audio.createGain();bus.connect(audio.destination);bus.gain.value=.55;
   noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.5),audio.sampleRate);
   const d=noise.getChannelData(0);for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
  }
  if(audio.state==='suspended')audio.resume()
 }catch{}
}
const hz=n=>440*2**((n-69)/12);
function tone(p,d=.13,vol=.11,kind='sine',delay=0,fall=0){
 if(!audio||prefs.mute||!bus)return;
 const tt=audio.currentTime+delay,amp=audio.createGain(),fx=kind==='noise';
 let osc;
 if(fx){
  osc=audio.createBufferSource();osc.buffer=noise;
  const f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=p;
  osc.connect(f);f.connect(amp)
 }else{
  osc=audio.createOscillator();osc.type=kind;osc.frequency.setValueAtTime(hz(p),tt);
  if(fall)osc.frequency.exponentialRampToValueAtTime(hz(p+fall),tt+d*.82);
  osc.connect(amp)
 }
 amp.connect(bus);amp.gain.setValueAtTime(.0001,tt);amp.gain.exponentialRampToValueAtTime(vol,tt+.008);amp.gain.exponentialRampToValueAtTime(.0001,tt+d);
 osc.start(tt);osc.stop(tt+d+.015)
}
function sfx(k){
 if(!audio||prefs.mute)return;
 if(k==='crackle'){for(let i=0;i<4;i++)tone(2400+i*690,.109,.13,'noise',i*.13);return}
 if(k==='spray'){for(let i=0;i<6;i++)tone(3600+i*300,.44,.15,'noise',i*.195);return}
 const phrase={fixed:[67,74,79,83],alarm:[83,76,83,76],fault:[69,64],sent:[72,76,79,84],bonus:[76,81,84,88,91],start:[60,67,72,76],order:[84,81],ready:[86,91],fail:[54,48],clear:[60,64,67,72,76,79,84],shine:[79,83],hurry:[79,79,79]};
 if(phrase[k]){phrase[k].forEach((n,i)=>tone(n,.29,.155,'triangle',i*.087));return}
 if(k==='spark')tone(4300,.48,.24,'noise');
 if(k==='dash')tone(900,.21,.19,'noise');
 if(k==='press')tone(1450,.065,.32,'noise');
 if(k==='test')tone(2600,.4,.2,'noise');
 if(k==='bin')tone(360,.26,.32,'noise');
 let fx={tap:[70,4],take:[69,11],put:[59,-5],press:[70,-12],clock:[82,-1],bubble:[73,12]}[k];
 if(fx)tone(fx[0],.12,k==='tap'?.052:.14,'sine',0,fx[1])
}
// An original sky-port synth loop. Schedule only the next fraction of a beat.
const bass=[48,45,41,43,48,45,50,43],chords=[[64,67,71],[60,64,67],[60,64,69],[59,62,65],[64,67,72],[60,64,69],[62,65,69],[59,62,67]];
const melody=[72,76,79,0,83,84,79,76,81,0,84,76,0,72,76,0,69,72,0,76,77,0,76,72,71,0,74,0,79,0,74,0,76,0,79,84,0,83,79,76,81,0,76,0,72,0,76,79,77,76,74,0,69,72,74,76,74,0,71,0,67,0,71,74];
function music(){
 if(!audio||prefs.mute||audio.state!=='running'||state!=='play')return;
 const now=audio.currentTime,z=district(),key=[0,2,-3,5][z],speed=[146,141,152,162][z];
 if(when<now-.1)when=now;
 while(when<=now+.075){
  const m=Math.floor(beat/8)%8,n=beat%8,delta=when-now,fast=game.boost>0||(game.time<20&&!practice),b=30/(fast?speed+20:speed);
  if(n%2===0){tone(bass[m]+key+(n===4?7:0),.27,.075,'triangle',delta);tone(46,.13,.09,'sine',delta,-16)}
  if(n===2||n===6)tone(1800,.116,.08,'noise',delta);
  if(n%2)tone(8000,.073,.064,'noise',delta);
  if([1,4,7].includes(n))chords[m].forEach(q=>tone(q+key,.19,.031,'triangle',delta));
  const note=melody[beat%64];if(note&&beat%128<96)tone(note+key+(beat%128>=64?12:0),.25,.034,'sine',delta);
  if(z===1&&n===6)tone(bass[m]+key+24,.46,.022,'sine',delta+b*.5);
  if(z===2&&[1,3,4,7].includes(n))tone(n===4?910:2400,.07,.058,'noise',delta+.02);
  if(z===3){tone(chords[m][[0,1,2,1][n%4]]+key+12,.12,.021,'triangle',delta+b*.5);if(n===7)tone(bass[m]+key,.14,.046,'triangle',delta)}
  when+=b*(beat%2?.96:1.04);beat++;
 }
}
