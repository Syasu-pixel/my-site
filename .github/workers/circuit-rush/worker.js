// Both languages use the same queue. No credentials in the URL, no chat,
// no client scores, no persistent player IDs or database of matches.
const PATH='/v1/workshop', MAX_SOCKETS=48, MAX_ROOMS=5, FRAME=65, GRACE=15000;
const validStage=n=>Number.isInteger(n)&&n>=0&&n<24;
const deny=(status=403)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname!==PATH){
   if(!env.ASSETS)return deny(404);
   const asset=await env.ASSETS.fetch(req);
   const res=new Response(asset.body,asset);
   res.headers.set('X-Robots-Tag','noindex, nofollow');
   return res
  }
  if(req.method!=='GET'||url.search||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return deny(400);
  if(req.headers.get('Origin')!==(env.WEB_ORIGIN==='self'?url.origin:env.WEB_ORIGIN))return deny();
  return env.HUB.getByName('public-v1').fetch(req)
 }
};

function send(peer,m){
 if(!peer?.socket)return;
 try{peer.socket.send(typeof m==='string'?m:JSON.stringify(m))}catch{}
}
function close(ws){
 try{ws.close(1000,'closed')}catch{}
}
// Count only active shifts as playing. A held shift still owns its room.
export function roomSummary(phases,queued=0){
 const count=phase=>phases.filter(p=>p===phase).length;
 return {type:'capacity',limit:MAX_ROOMS,used:phases.length,playing:count('play'),
  waiting:count('wait'),ready:count('ready')+count('count'),hold:count('hold'),
  results:count('result'),queued}
}
export class WorkshopHub {
 constructor(){
  this.rooms=new Set();this.connections=new Set();this.buckets=new Map();
  this.timer=null;this.lastSweep=0;this.line=[]
 }
 fetch(req){
  const now=Date.now(),key=req.headers.get('CF-Connecting-IP')||'local';
  // Short-lived, per-source open limit. The address stays in this isolate
  // and is never sent to either player or saved.
  let b=this.buckets.get(key);
  if(!b||b.until<=now){b={until:now+30000,count:0};this.buckets.set(key,b)}
  if(++b.count>30||this.connections.size>=MAX_SOCKETS+8)return deny(429);
  const pair=new WebSocketPair(),ws=pair[1];
  const c={ws,peer:null,seen:now,budget:40,window:now};
  this.connections.add(c);
  ws.accept();
  ws.addEventListener('message',e=>this.receive(c,e.data));
  ws.addEventListener('close',()=>this.lost(c));
  ws.addEventListener('error',()=>this.lost(c));
  if(!this.timer)this.timer=setInterval(()=>this.loop(),FRAME);
  return new Response(null,{status:101,webSocket:pair[0]})
 }
 reject(c,why){
  try{c.ws.send(JSON.stringify({type:'end',why}))}catch{}
  this.lost(c,true);close(c.ws)
 }
 receive(c,raw){
  if(!this.connections.has(c))return;
  const now=Date.now();
  if(now-c.window>=1000){c.window=now;c.budget=40}
  if(typeof raw!=='string'||raw.length>256||--c.budget<0)return this.reject(c,'limit');
  let m;try{m=JSON.parse(raw)}catch{return this.reject(c,'invalid')}
  if(!m||typeof m.op!=='string'||Array.isArray(m))return this.reject(c,'invalid');
  if(m.op==='capacity'){
   c.seen=now;c.ws.send(JSON.stringify(this.summary()));return
  }
  const p=c.peer;
  if(!p){
   if(m.op==='resume')return this.resume(c,m.token,now);
   if(m.op!=='join'||!validStage(m.stage))return this.reject(c,'invalid');
   if(this.connections.size>MAX_SOCKETS||this.rooms.size>MAX_SOCKETS/2)return this.reject(c,'busy');
   c.peer={socket:c.ws,token:crypto.randomUUID(),stage:m.stage,room:null,seat:0,offline:0,ready:false};
   return this.match(c.peer,now)
  }
  if(p.socket!==c.ws)return;
  c.seen=now;
  const r=p.room;
  if(!r){
   if(m.op==='leave'||m.op==='away'){this.lost(c,true);close(c.ws)}
   else if(m.op==='ping')send(p,{...this.summary(),position:this.line.indexOf(p)+1});
   return
  }
  if(m.op==='leave'){this.lost(c,true);close(c.ws);return}
  if(m.op==='away'){this.lost(c);close(c.ws);return}
  if(m.op==='ping'){
   send(p,{type:'pong'});
   if(r.phase==='wait'||r.phase==='ready')send(p,this.summary());
   return
  }
  if(r.phase==='ready'&&m.op==='ready'&&typeof m.yes==='boolean'){
   p.ready=m.yes;
   if(r.people.every(q=>q.ready)){
    r.phase='count';r.deadline=now+3000;r.number=3
   }
   return this.status(r,now)
  }
  if(r.phase==='result'&&m.op==='again'&&r.bot==null){
   p.ready=true;
   if(r.people.every(q=>q.ready)){
    r.phase='ready';r.deadline=now+45000;r.round++;r.stage=(r.stage+1)%24;
    for(const q of r.people)q.ready=false;
    r.sim=null
   }
   return this.status(r,now)
  }
  if(r.phase!=='play')return;
  if(m.op==='signal'&&Number.isInteger(m.code)&&m.code>=0&&m.code<4&&now-(p.lastSignal||0)>1600){
   p.lastSignal=now;
   if(r.bot!=null)r.sim.request(m.code);
   return this.broadcast(r,{type:'signal',code:m.code,seat:p.seat})
  }
  r.sim.command(p.seat,m)
 }
 summary(){return roomSummary([...this.rooms].map(r=>r.phase),this.line.length)}
 notifyLine(){
  if(!this.line.length)return;
  const summary=this.summary();
  this.line.forEach((p,i)=>send(p,{...summary,position:i+1}))
 }
 fill(now){
  while(this.line.length){
   if(this.rooms.size>=MAX_ROOMS&&![...this.rooms].some(r=>r.phase==='wait'&&r.deadline>now&&r.people[0].socket?.readyState===1))break;
   const p=this.line.shift();
   if(p.socket?.readyState===1)this.match(p,now,true)
  }
  this.notifyLine()
 }
 match(p,now,fromQueue=false){
  const waiting=[...this.rooms].find(r=>r.phase==='wait'&&r.deadline>now&&r.people[0].socket?.readyState===1);
  if(!waiting&&this.rooms.size>=MAX_ROOMS){
   p.room=null;this.line.push(p);this.notifyLine();return
  }
  const r=waiting||{key:crypto.randomUUID().slice(0,6).toUpperCase(),people:[],stage:p.stage,phase:'wait',deadline:now+180000,round:1};
  p.room=r;p.seat=r.people.length;p.ready=false;p.offline=0;r.people.push(p);
  if(waiting){r.phase='ready';r.deadline=now+45000}
  this.rooms.add(r);this.status(r,now);
  if(!fromQueue)this.fill(now)
 }
 status(r,now){
  const ready=r.people.map(p=>p.ready);
  for(const p of r.people)send(p,{type:'room',phase:r.phase,room:r.key,stage:r.stage,round:r.round,
   seat:p.seat,ready,token:p.token,bot:r.bot??null,left:Math.max(0,r.deadline-now)})
  if(this.timer&&['wait','ready','count'].includes(r.phase)){
   const current=this.summary();for(const p of r.people)send(p,current)
  }
 }
 broadcast(r,m){
  const line=JSON.stringify(m);
  for(const p of r.people)send(p,line)
 }
 lost(c,explicit=false){
  if(!this.connections.delete(c))return;
  const p=c.peer;if(!p||p.socket!==c.ws)return;
  const r=p.room,now=Date.now();
  p.socket=null;
  if(!r){
   this.line=this.line.filter(q=>q!==p);this.fill(now);return
  }
  if(!this.rooms.has(r))return;
  if(!explicit&&(r.phase==='play'||r.phase==='hold')){
   p.offline=now;r.sim.move(0,0);r.sim.move(1,0);
   r.phase='hold';
   r.deadline=Math.min(...r.people.filter(q=>q.offline).map(q=>q.offline+GRACE));
   this.status(r,now);return
  }
  this.rooms.delete(r);
  for(const other of r.people)if(other!==p&&other.socket){
   if(['ready','count'].includes(r.phase))this.match(other,now);
   else this.finishPeer(other,'left')
  }
  this.fill(now)
 }
 resume(c,token,now){
  if(typeof token!=='string'||!token)return this.reject(c,'expired');
  for(const r of this.rooms)if(['play','hold'].includes(r.phase)){
   const p=r.people.find(p=>!p.bot&&p.token===token);
   if(!p||p.offline&&now>=p.offline+GRACE)continue;
   if(p.socket)close(p.socket);
   c.peer=p;p.socket=c.ws;p.offline=0;p.token=crypto.randomUUID();
   r.sim.move(p.seat,0);
   const waiting=r.people.find(q=>q.offline);
   if(!waiting){r.phase='play';r.tick=now}
   else{
    r.deadline=waiting.offline+GRACE;
    if(now>=r.deadline)return this.recover(r,now)
   }
   this.status(r,now);
   if(r.phase==='play')this.publish(r);
   return
  }
  this.reject(c,'expired')
 }
 recover(r,now){
  // Each disconnected human has their own grace period. Never run a
  // simulation without a human, even when both sockets drop in one tick.
  if(!r.people.some(p=>p.socket)){
   r.deadline=Math.max(...r.people.filter(p=>p.offline).map(p=>p.offline+GRACE));
   if(now>=r.deadline)this.end(r,'expired');
   return
  }
  const absent=r.people.find(p=>p.offline&&now>=p.offline+GRACE);
  if(!absent)return;
  const seat=absent.seat;
  r.sim.takeover(seat);
  // Retire the old seat token. A delayed resume must not reclaim the bot.
  r.people[seat]={seat,bot:true,ready:false};
  r.bot=seat;r.phase='play';r.tick=now;
  this.status(r,now);this.publish(r)
 }
 finishPeer(p,why){
  send(p,{type:'end',why});
  const ws=p.socket;p.socket=null;close(ws)
 }
 end(r,why){
  this.rooms.delete(r);
  for(const p of r.people)this.finishPeer(p,why);
  this.fill(Date.now())
 }
 publish(r,done=false){
  this.broadcast(r,{type:'frame',round:r.round,stage:r.stage,done,bot:r.bot??null,data:r.sim.snapshot()})
 }
 update(r,now){
  if(r.phase==='play'){
   const done=r.sim.step(now-r.tick);r.tick=now;
   this.publish(r,done);
   if(done){
    r.phase='result';r.deadline=now+60000;
    for(const p of r.people)p.ready=false;
    this.status(r,now)
   }
   return
  }
  if(r.phase==='count'){
   const n=Math.ceil((r.deadline-now)/1000);
   if(n>0){
    if(r.number!==n){r.number=n;this.status(r,now)}
    return
   }
   r.phase='play';r.tick=now;r.sim=makeShift(r.stage);
   this.status(r,now);this.publish(r);return
  }
  if(now<r.deadline)return;
  if(r.phase==='hold')return this.recover(r,now);
  if(r.phase==='ready'&&r.people.some(p=>p.ready)){
   this.rooms.delete(r);
   for(const p of r.people)if(p.ready)this.match(p,now);else this.finishPeer(p,'timeout');
   this.fill(now);
   return
  }
  this.end(r,'timeout')
 }
 loop(){
  const now=Date.now();
  if(now-this.lastSweep>=1000){
   this.lastSweep=now;
   for(const [key,b] of this.buckets)if(now>=b.until)this.buckets.delete(key);
   for(const c of this.connections)if(now-c.seen>(c.peer?12500:5000)){
    this.lost(c);close(c.ws)
   }
  }
  for(const r of [...this.rooms])if(this.rooms.has(r)){
   try{this.update(r,now)}catch{this.end(r,'error')}
  }
  if(!this.rooms.size&&!this.connections.size){
   clearInterval(this.timer);this.timer=null
  }
 }
}
