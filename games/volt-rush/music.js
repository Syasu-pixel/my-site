// Each original arrangement lasts 32 bars. Loop inside
// the padded audio to keep MP3 encoder silence out of the rhythm.
export const tracks=[
  ['Switch On',128],['Belt Runner',148],['Voltage Heart',140],
  ['Frost Signal',112],['Spare Parts Shuffle',118],
  ['Breaker Roar',158],['Overdrive Zero',174]
].map(([title,bpm],i)=>({title,bpm,url:'./music/'+i+'.mp3?v=7',length:32*240/bpm}));

export const theme=(game,hasBoss)=>hasBoss?((game.survival?game.enemies.some(e=>e.finalBoss&&e.hp>0):game.wave===10)?6:5):game.map;

export class Soundtrack {
  constructor(context,status=()=>{}){
    this.ctx=context;this.status=status;
    this.cache=new Map();this.positions=new Map();
    this.id=-1;this.request=0;this.live=null;this.level=.45;
  }
  buffer(id){
    const cache=this.cache;
    if(cache.has(id)){
      const hit=cache.get(id);cache.delete(id);cache.set(id,hit);return hit
    }
    const job=fetch(tracks[id].url).then(r=>{
      if(!r.ok)throw Error('BGM '+r.status);
      return r.arrayBuffer()
    }).then(bytes=>this.ctx.decodeAudioData(bytes)).then(buf=>{
      if(buf.duration<tracks[id].length+.1)throw Error('Truncated loop');
      return buf
    }).catch(err=>{
      if(cache.get(id)===job)cache.delete(id);
      throw err
    });
    // Keep at most a map and a boss in the decoded cache.
    cache.set(id,job);
    if(cache.size>2)cache.delete(cache.keys().next().value);
    return job
  }
  prepare(id){this.buffer(id).catch(()=>{})}
  volume(value){
    if(this.level===value)return;
    this.level=value;
    const g=this.live?.gain.gain,t=this.ctx.currentTime;
    if(g){g.cancelScheduledValues(t);g.setTargetAtTime(value,t,.06)}
  }
  previewCue(star){
    if(!this.live?.preview)return;
    const g=this.live.gain.gain,t=this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.level*.43,t,.035);
    g.setTargetAtTime(this.level,t+(star ? .66 : .48),.08)
  }
  fade(seconds){
    const live=this.live;if(!live)return;
    const t=this.ctx.currentTime;
    if(!live.preview)this.positions.set(live.id,(live.offset+t-live.start)%tracks[live.id].length);
    const param=live.gain.gain;
    const current=param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(current,t);
    param.linearRampToValueAtTime(0,t+seconds);
    live.source.stop(t+seconds+.01);
    this.live=null
  }
  reset(){this.select(-1);this.positions.clear()}
  async select(id,preview=false){
    if(this.id===id&&this.preview===preview)return;
    const token=++this.request;
    this.id=id;this.preview=preview;
    if(id<0){this.fade(.055);return}
    if(preview){this.fade(.075);this.status('loading')}
    try{
      const buffer=await this.buffer(id);
      // A pause, a fast second selection or a boss kill can beat the download.
      if(token!==this.request)return;
      if(this.live?.id===id&&this.live.preview===preview)return;
      const c=this.ctx,source=c.createBufferSource(),gain=c.createGain();
      const len=tracks[id].length,offset=preview?0:this.positions.get(id)||0;
      source.buffer=buffer;
      source.loop=true;
      source.loopStart=.1;
      source.loopEnd=.1+len;
      source.connect(gain);gain.connect(c.destination);
      const duration=this.live ? .32 : .065;
      this.fade(duration);
      const start=c.currentTime;
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(this.level,start+duration);
      source.start(start,.1+offset);
      this.live={id,source,gain,start,offset,preview};
      if(preview)this.status('playing')
    }catch{
      if(token!==this.request)return;
      if(preview)this.status('error');
      // Keep a working map theme during a network failure. Retry on the
      // next transition, never in a per-frame retry loop.
      else if(this.live?.id>=5)this.fade(.15)
    }
  }
}

// A single, reusable stereo buffer per cue. No timers or per-note audio
// nodes in the last wave. The master pitch follows each track's key.
const steps=[-3,2,0,-4,5,-2,0]; // F major to D, G, F, Db, Bb, Eb, F
export function renderLevelCue(c,kind){
  const rate=24000,short=kind==='siege',star=kind==='star';
  const size=Math.round(rate*(short ? .205 : star ? .89 : .68));
  const buffer=c.createBuffer(2,size,rate),l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  const tau=Math.PI*2;
  function bell(start,note,gain,life,pan){
    const begin=Math.round(start*rate),hz=349.228*2**(note/12);
    const end=Math.min(size,begin+Math.ceil(life*5*rate));
    for(let n=begin;n<end;n++){
      const t=(n-begin)/rate;
      const phase=tau*hz*(t-.00085*(1-Math.exp(-t*230)));
      const env=gain*Math.min(1,t*510,(end-n)/310)*Math.exp(-t/life);
      const ring=Math.sin(phase)+.27*Math.sin(phase*1.004)+
        (.36*Math.sin(phase*2)+.19*Math.sin(phase*3.01))*Math.exp(-t*32);
      l[n]+=env*ring*(1-pan);r[n]+=env*ring*(1+pan)
    }
  }
  // Tactile downward pop under the ascending glass notes.
  for(let n=0;n<rate*.139;n++){
    const t=n/rate;
    const f=105*t+2.35*(1-Math.exp(-92*t));
    const hit=(short ? .059 : .142)*Math.min(1,t*900)*Math.exp(-t*45)*
      (Math.sin(tau*f)+.19*Math.sin(2*tau*f));
    l[n]=r[n]=hit
  }
  if(short){
    bell(0,7,.057,.033,-.12);bell(.048,12,.078,.045,.1)
  }else{
    const ladder=star?[0,4,7,12,16,19]:[0,4,7,12];
    ladder.forEach((note,i)=>{
      const time=i*(star ? .046 : .054),pan=i%2 ? .19 : -.19;
      bell(time,note,.087,.057,pan);
      bell(time+.096,note,.021,.073,-pan)
    });
    const land=star ? .334 : .237;
    bell(land,-12,.096,.102,0);
    bell(land,4,.054,.086,-.23);
    bell(land+.008,12,.12,.118,.1);
    bell(land+.073,19,.043,.098,-.24);
    if(star){
      bell(land+.133,16,.046,.079,.28);
      bell(land+.203,24,.048,.086,-.18)
    }
  }
  return buffer
}
export class LevelCue {
  constructor(c){this.ctx=c;this.buffers=new Map();this.last=-1}
  stop(){
    if(!this.voice)return;
    const t=this.ctx.currentTime,{src,amp}=this.voice;
    amp.gain.setTargetAtTime(0,t,.006);
    src.stop(t+.035);this.voice=null
  }
  play(kind,id){
    const c=this.ctx;
    if(kind==='siege'&&c.currentTime-this.last<.14)return;
    if(!this.buffers.has(kind))this.buffers.set(kind,renderLevelCue(c,kind));
    this.stop();
    const src=c.createBufferSource(),amp=c.createGain();
    src.buffer=this.buffers.get(kind);
    src.playbackRate.value=2**((steps[id]??0)/12);
    src.connect(amp);amp.connect(c.destination);
    const voice=this.voice={src,amp};
    src.onended=()=>{if(this.voice===voice)this.voice=null};
    this.last=c.currentTime;src.start(this.last)
  }
}
