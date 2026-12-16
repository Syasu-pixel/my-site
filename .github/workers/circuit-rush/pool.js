// HTTPS transport. One compare-and-swap row per pair, no shared game ticks.
import {WorkshopHub,makeShift,roomSummary} from './game.js';
function pack(root){
 const seen=new Map(),rows=[];
 function write(value){
  if(value===null||typeof value!=='object')return value;
  if(seen.has(value))return [seen.get(value)];
  const i=rows.length;seen.set(value,i);const copy=Array.isArray(value)?[]:{};
  rows.push(copy);
  for(const key of Object.keys(value))copy[key]=write(value[key]);
  return [i]
 }
 write(root);return JSON.stringify(rows)
}
function unpack(data){
 const rows=JSON.parse(data);
 for(const row of rows)for(const k of Object.keys(row))if(Array.isArray(row[k]))row[k]=rows[row[k][0]];
 return rows[0]
}
function storeHub(hub){
 const rooms=[...hub.rooms].map(r=>({...r,sim:r.sim?.dump()||null}));
 for(const r of rooms)for(const p of r.people)p.room=null;
 return pack({rooms,connections:[...hub.connections]})
}
class Mailbox{
 constructor(key){this.key=key;this.readyState=1;this.out=[]}
 send(line){
  const m=JSON.parse(line);
  if(m.type==='pong')return;
  if(m.type==='frame'){
   const index=this.out.findIndex(raw=>JSON.parse(raw).type==='frame'&&!JSON.parse(raw).done);
   if(index!==-1){
    const old=JSON.parse(this.out.splice(index,1)[0]);
    m.data.sounds=[...new Set([...old.data.sounds,...m.data.sounds])].slice(-10);
    m.data.sparks=[...old.data.sparks,...m.data.sparks].slice(-14);
    line=JSON.stringify(m)
   }
  }
  this.out.push(line);if(this.out.length>24)this.out.shift()
 }
 close(){this.readyState=3}
}
function loadHub(raw){
 const hub=new WorkshopHub();
 if(!raw)return hub;
 const data=unpack(raw);
 for(const c of data.connections){
  Object.setPrototypeOf(c.ws,Mailbox.prototype);hub.connections.add(c);
 }
 for(const r of data.rooms){
  if(r.sim){const saved=r.sim;r.sim=makeShift(r.stage);r.sim.load(saved)}
  for(const p of r.people)p.room=r;
  hub.rooms.add(r);
 }
 return hub
}
function exchange(raw,key,lines,now){
 const hub=loadHub(raw);
 let c=[...hub.connections].find(x=>x.ws.key===key);
 // Stop simulation at loss of either heartbeat before advancing.
 for(const q of hub.connections)if(now-q.seen>9400)hub.lost(q);
 for(const r of [...hub.rooms]){
  if(!hub.rooms.has(r))continue;
  if(r.phase==='play'){
   const delta=now-r.tick;
   for(let ms=delta;ms>300&&r.phase==='play';ms-=300){
    if(r.sim.step(300))break;
   }
   r.tick=now-Math.min(300,delta)
  }
  hub.update(r,now)
 }
 if(!c){
  if(hub.connections.size>=4||!lines.length)return {reply:{closed:true,messages:[]}};
  c={ws:new Mailbox(key),peer:null,window:now,budget:40,seen:now};
  hub.connections.add(c)
 }
 c.seen=now;
 for(const line of lines)hub.receive(c,line);
 if(c.peer?.room?.phase==='play'&&lines.length&&c.ws.readyState===1)hub.publish(c.peer.room);
 const reply={messages:c.ws.out.splice(0),closed:c.ws.readyState!==1||!hub.connections.has(c)};
 for(const other of hub.connections)if(other.ws.readyState===3&&(other===c||now-other.seen>9000))hub.connections.delete(other);
 const room=[...hub.rooms][0];
 const waiting=room?.phase==='wait'&&room.people[0]?.socket?.readyState===1;
 const empty=!hub.connections.size&&!room;
 return {state:empty?'':storeHub(hub),waiting,empty,reply,phase:room?.phase}
}

// Old clients may still need to rejoin a room created before the five-room limit.
const LEGACY_MAX=24,TTL=38000;
const allowed='https://denkicontrol.com';
const throttles=new Map();
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const end=why=>({closed:true,messages:[JSON.stringify({type:'end',why})]});
function limited(ip,opening){
 const now=Date.now();
 if(throttles.size>1024)for(const [key,item] of throttles)if(now>=item.until)throttles.delete(key);
 const bucket=throttles.get(ip);
 const item=bucket&&now<bucket.until?bucket:{until:now+10000,count:0,opens:0};
 if(!bucket&&throttles.size>4096)return true;
 throttles.set(ip,item);
 return ++item.count>1500||opening&&++item.opens>24
}
// Slot zero is a short FIFO of anonymous connection hashes and preferred stages.
// Game traffic stays on its own row. Only matching consults this index.
// Positive values retain the original single-player waiting timestamp.
const CLOSED=-5,marks={play:0,ready:-1,count:-2,hold:-3,result:-4};
function live(row,now){
 return row&&row.updated>now-(row.waiting>0?9400:TTL)
}
async function lobby(db,now){
 const [rows,record]=await Promise.all([
  db.prepare('SELECT id,updated,waiting FROM sessions WHERE id BETWEEN 1 AND ? ORDER BY id').bind(LEGACY_MAX).all(),
  db.prepare('SELECT * FROM sessions WHERE id=?').bind(0).first()
 ]);
 const rooms=rows.results.filter(row=>row.waiting!==CLOSED&&live(row,now));
 const entries=record?.payload?JSON.parse(record.payload):[];
 const line=entries.filter(t=>t.seen>now-17000);
 const phases=rooms.map(r=>r.waiting>0?'wait':Object.keys(marks).find(k=>marks[k]===r.waiting)||'play');
 const summary=roomSummary(phases,line.length);
 // During upgrades allow existing sessions above the new limit to finish.
 const waiting=rooms.find(r=>r.waiting>0);
 let available=waiting?.id;
 if(!available&&rooms.length<summary.limit){
  for(let id=1;id<=summary.limit;id++)if(!rooms.some(r=>r.id===id)){available=id;break}
 }
 return {record,line,available,summary,stale:entries.length!==line.length}
}
async function saveLine(db,record,line,now){
 const body=line.length?JSON.stringify(line):'';
 const q=record?db.prepare('UPDATE sessions SET revision=revision+1,updated=?,payload=? WHERE id=0 AND revision=?')
  .bind(now,body,record.revision):
  db.prepare('INSERT OR IGNORE INTO sessions(id,revision,updated,waiting,payload) VALUES (0,1,?,0,?)').bind(now,body);
 return (await q.run()).meta.changes
}
async function removeTicket(db,key){
 for(let i=0;i<10;i++){
  const row=await db.prepare('SELECT * FROM sessions WHERE id=?').bind(0).first();
  if(!row?.payload)return;
  const line=JSON.parse(row.payload),n=line.findIndex(t=>t.key===key);
  if(n<0)return;
  line.splice(n,1);
  if(await saveLine(db,row,line,Date.now()))return
 }
}
async function admission(db,key,first,slot,now){
 const {record,line,available,summary,stale}=await lobby(db,now);
 if(first?.op==='capacity')return {reply:{messages:[JSON.stringify(summary)]}};
 let pos=line.findIndex(t=>t.key===key);
 const returning=slot===0;
 if(returning&&pos<0)return {reply:end('queueExpired')};
 if(available&&(pos===0||!line.length)){
  return {slot:available,stage:pos===0?line[0].stage:first.stage,ticket:pos===0}
 }
 // Older browsers do not know about slot zero. Never strand one there.
 if(!returning&&!first.queue)return {reply:end('busy')};
 let changed=stale;
 if(pos<0){
  if(line.length>=40)return {reply:end('busy')};
  pos=line.push({key,stage:first.stage,seen:now})-1;changed=true
 }else if(now-line[pos].seen>=5200){line[pos].seen=now;changed=true}
 if(changed&&!await saveLine(db,record,line,now))return {retry:true};
 return {reply:{slot:0,messages:[JSON.stringify({...summary,queued:line.length,position:pos+1})]}}
}
async function route(db,key,lines,slot,first){
 const join=first?.op==='join',resume=first?.op==='resume';
 if(join&&(!Number.isInteger(first.stage)||first.stage<0||first.stage>=24||lines.length!==1||slot!=null))return end('invalid');
 if(resume){
  if(lines.length!==1||typeof first.token!=='string')return end('expired');
  const [room,token]=first.token.split('.');
  if(!idPattern.test(token))return end('expired');
  slot=Number(room);first.token=token;lines=[JSON.stringify(first)]
 }
 const queued=slot===0;
 if(first?.op==='capacity'&&slot==null)return (await admission(db,key,first,slot,Date.now())).reply;
 if(queued&&(first?.op==='leave'||first?.op==='away')){
  await removeTicket(db,key);return {closed:true,messages:[]}
 }
 if(queued&&lines.length)return end('invalid');
 if(!join&&!queued&&(!Number.isInteger(slot)||slot<1||slot>LEGACY_MAX))return end('expired');
 for(let attempt=0;attempt<10;attempt++){
  let ticket=false;
  if(join||queued){
   const gate=await admission(db,key,first,queued?0:undefined,Date.now());
   if(gate.retry)continue;
   if(gate.reply)return gate.reply;
   slot=gate.slot;ticket=gate.ticket;
   lines=[JSON.stringify({op:'join',stage:gate.stage})]
  }
  const row=await db.prepare('SELECT * FROM sessions WHERE id=?').bind(slot).first();
  const now=Date.now(),alive=live(row,now)&&(!(join||queued)||row.waiting!==CLOSED);
  if((join||queued)&&alive&&row.waiting<=0)continue;
  if(!join&&!queued&&!alive)return end('expired');
  const raw=alive?row.payload:null;
  if(!join&&!queued&&!resume&&!raw.includes('"key":"'+key+'"'))return end('expired');
  const {state,waiting,empty,reply,phase}=exchange(raw,key,lines,now);
  if(!state&&state!=='')return reply;
  if((join||queued||resume)&&reply.closed)return reply;
  const wait=waiting?(row?.waiting>0?row.waiting:now):(marks[phase]??CLOSED);
  const write=row?db.prepare('UPDATE sessions SET revision=revision+1,updated=?,waiting=?,payload=? WHERE id=? AND revision=?')
   .bind(empty?0:now,wait,state,slot,row.revision):
    db.prepare('INSERT OR IGNORE INTO sessions(id,revision,updated,waiting,payload) VALUES (?,1,?,?,?)').bind(slot,now,wait,state);
  if((await write.run()).meta.changes){
   if(ticket)await removeTicket(db,key);
   reply.slot=slot;
   if(join||queued||(['wait','ready'].includes(phase)&&reply.messages.length)){
    reply.messages.push(JSON.stringify((await lobby(db,Date.now())).summary))
   }
   reply.messages=reply.messages.map(line=>{
    if(!line.startsWith('{"type":"room"'))return line;
    const m=JSON.parse(line);m.token=slot+'.'+m.token;return JSON.stringify(m)
   });
   return reply
  }
 }
 return {retry:true}
}
export async function serve(req,db){
 const origin=req.headers.get('Origin');
 const headers={'Cache-Control':'no-store','Vary':'Origin','X-Robots-Tag':'noindex, nofollow'};
 const reject=status=>new Response(null,{status,headers});
 if(origin!==allowed)return reject(403);
 headers['Access-Control-Allow-Origin']=origin;
 if(req.method==='OPTIONS'){
  headers['Access-Control-Allow-Methods']='POST, OPTIONS';
  headers['Access-Control-Allow-Headers']='Content-Type';
  headers['Access-Control-Max-Age']='3600';return reject(204)
 }
 if(req.method!=='POST')return reject(405);
 if(!req.headers.get('Content-Type')?.startsWith('text/plain'))return reject(415);
 const size=Number(req.headers.get('Content-Length'));
 if(!req.body||size>5600)return reject(413);
 let body,first;
 try{
  const reader=req.body.getReader(),buffer=new Uint8Array(5600);
  let pos=0;
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   if(pos+value.length>buffer.length){reader.cancel();return reject(413)}
   buffer.set(value,pos);pos+=value.length
  }
  body=JSON.parse(new TextDecoder().decode(buffer.subarray(0,pos)));
  if(!idPattern.test(body?.key)||!Array.isArray(body.lines)||body.lines.length>18||
    !body.lines.every(line=>typeof line==='string'&&line.length<=256))return reject(400);
  if(body.lines.length)first=JSON.parse(body.lines[0])
 }catch{return reject(400)}
 if(limited(req.headers.get('CF-Connecting-IP')||'unknown',first?.op==='join'||first?.op==='resume'))return reject(429);
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body.key));
 const key=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
 try{return Response.json(await route(db,key,body.lines,body.slot,first),{headers})}
 catch{return reject(503)}
}
