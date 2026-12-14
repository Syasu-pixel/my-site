let ctx;
export function unlock(){
  try {
    if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
}
function bell(freq,at,duration,level=.065,wave='sine',end=freq){
  if(!ctx||ctx.state!=='running')return;
  const time=ctx.currentTime+at, osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=wave;osc.frequency.setValueAtTime(freq,time);osc.frequency.exponentialRampToValueAtTime(end,time+duration);
  gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(level,time+.007);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(time);osc.stop(time+duration+.01);
}
export function sfx(name,lane=0,combo=0){
  if(name==='ship'){
    const freq=[523.25,659.26,783.99][lane]*(combo>=10?1.25:1);
    bell(145,0,.09,.07,'triangle',42);bell(freq,0,.135,.075,'sine',freq*1.01);bell(freq*1.5,.038,.12,.035);
  }else if(name==='miss'){
    bell(194,0,.23,.065,'triangle',98);bell(126,.09,.25,.05,'triangle',69);
  }else if(name==='tick')bell(880,0,.09,.045);
  else{
    const melody={start:[392,523,659,784],bonus:[784,988,1175,1568],end:[523,659,784,1046,784,1046],tap:[554,830]}[name]||[];
    melody.forEach((f,i)=>bell(f,i*(name==='end'?.106:.063),i===melody.length-1?.42:.18,.058,'triangle'));
  }
}

// One transport for the jukebox and the line, on the same unlocked clock as SFX.
let track,source,bus,request=0;
export function stopSong(){
  request++;
  if(!source)return;
  source.onended=null;
  source.stop();
  source.disconnect();
  source=null;
}
export function songVolume(percent){
  if(bus)bus.gain.setTargetAtTime(percent*.005,ctx.currentTime,.012);
}
export async function playSong(offset,percent,onEnd){
  stopSong();unlock();
  if(!ctx){onEnd?.();return}
  const id=request,started=performance.now();
  try{
    if(!bus){bus=ctx.createGain();bus.connect(ctx.destination)}
    songVolume(percent);
    track??=fetch('./express.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(a=>ctx.decodeAudioData(a));
    const buffer=await track;
    if(request!==id)return;
    source=ctx.createBufferSource();
    source.buffer=buffer;
    source.loop=!onEnd;
    source.connect(bus);
    source.onended=()=>{if(request===id){source=null;onEnd?.()}};
    source.start(0,onEnd?0:((offset+performance.now()-started)/1000)%buffer.duration);
  }catch{track=null;if(request===id)onEnd?.()}
}
