// Each original arrangement lasts 32 bars. Loop inside
// the padded audio to keep MP3 encoder silence out of the rhythm.
export const tracks=[
  ['Switch On',128],['Belt Runner',148],['Voltage Heart',140],
  ['Frost Signal',112],['Spare Parts Shuffle',118],
  ['Breaker Roar',158],['Overdrive Zero',174]
].map(([title,bpm],i)=>({title,bpm,url:'./music/'+i+'.mp3',length:32*240/bpm}));

export const theme=(game,hasBoss)=>hasBoss?(game.wave===10?6:5):game.map;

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
    this.live?.gain.gain.setTargetAtTime(value,this.ctx.currentTime,.06)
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
