// Signature is restricted to the independent audit producer; no public ingestion endpoint.
import {qualified} from './qualified-data.mjs';
import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
const enc=new TextEncoder(),hex=x=>Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,'0')).join('');
const sane=ok=>{if(!ok)throw Error('audit snapshot rejected')};
async function key(env){
 const s=env.SOFTWARE_AUDIT_KEY;
 sane(/^[a-f0-9]{64}$/.test(s)&&![env.MEMBER_KEY,env.NOTICE_KEY,env.PILOT_BACKUP_KEY].includes(s));
 return crypto.subtle.importKey('raw',Uint8Array.from(s.match(/../g),x=>parseInt(x,16)),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
// Internal scheduled producer only; never called by a public route.
export async function signNativeSnapshot(env,raw){
 sane(typeof raw==='string'&&raw.length<=180000);
 return hex(await crypto.subtle.sign('HMAC',await key(env),enc.encode(raw)));
}
const fields=['version','released_on','source','checked_at','adapter','source_status'];
export async function validateSnapshot(env,raw,signature,now,existing=null){
 sane(typeof raw==='string'&&raw.length<=180000&&/^[a-f0-9]{64}$/.test(signature));
 sane(await crypto.subtle.verify('HMAC',await key(env),Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),enc.encode(raw)));
 const data=JSON.parse(raw);
 sane(data&&Object.keys(data).length===2&&Number.isSafeInteger(data.stamp)&&data.stamp<=now+60&&data.stamp>=now-86400&&data.records&&typeof data.records==='object'&&!Array.isArray(data.records));
 const digest=hex(await crypto.subtle.digest('SHA-256',enc.encode(raw)));
 if(existing){sane(data.stamp>=existing.stamp);if(data.stamp===existing.stamp){sane(existing.digest===digest);return {stamp:data.stamp,digest,records:data.records,repeated:true}}}
 const previous=existing?JSON.parse(existing.payload):{};
 sane(Object.keys(data.records).length===Object.keys(qualified).length);
 for(const [id,q] of Object.entries(qualified)){
  const r=data.records[id];
  sane(r&&(Object.keys(r).length===fields.length||(Object.keys(r).length===fields.length+1&&r.lifecycle==='discontinued'))&&fields.every(f=>Object.hasOwn(r,f))&&r.source===q.source&&r.adapter===q.adapter&&['ok','blocked','error'].includes(r.source_status));
  const date=Date.parse(r.checked_at)/1000;
  sane(typeof r.checked_at==='string'&&Number.isFinite(date)&&date<=data.stamp+60&&date>0);
  sane(typeof r.version==='string'&&r.version.length<=48&&parseVersion(r.version,r.adapter));
  sane(r.released_on===null||(typeof r.released_on==='string'&&/^\d{4}-\d{2}(?:-\d{2})?$/.test(r.released_on)&&Number.isFinite(Date.parse(r.released_on))&&Date.parse(r.released_on)<=now*1000+86400000));
  if(r.source_status==='ok')sane(date>=data.stamp-86400);
  if(previous[id]){
   const p=previous[id],comparison=compareQualifiedVersions(r.version,p.version,r.adapter);
   sane(comparison!==null&&comparison>=0&&date>=Date.parse(p.checked_at)/1000);
   if(r.source_status!=='ok')sane(r.version===p.version&&r.checked_at===p.checked_at);
  }
 }
 return {stamp:data.stamp,digest,records:data.records,repeated:false};
}
export async function acceptSnapshot(env,raw,signature,now){
 const db=env.MEMBERS;
 const old=await db.prepare('SELECT stamp,digest,payload FROM dc_software_snapshot WHERE id=1').first();
 const v=await validateSnapshot(env,raw,signature,now,old);
 if(v.repeated)return v;
 const result=await db.prepare(`INSERT INTO dc_software_snapshot(id,stamp,digest,payload) VALUES(1,?,?,?)
 ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,digest=excluded.digest,payload=excluded.payload WHERE dc_software_snapshot.stamp<? RETURNING stamp`)
 .bind(v.stamp,v.digest,JSON.stringify(v.records),v.stamp).first();
 sane(result);return v;
}
export function needsUpdate(id,record,installed,now){
 if(!Object.hasOwn(qualified,id)||!record||record.source_status!=='ok'||record.lifecycle==='discontinued'||record.adapter!==qualified[id].adapter||record.source!==qualified[id].source||installed?.notify!==true)return false;
 const age=now-Date.parse(record.checked_at)/1000;
 return Number.isFinite(age)&&age>=-60&&age<=86400&&compareQualifiedVersions(record.version,installed.ver,record.adapter)===1;
}
export function releaseKey(record){
 let p=parseVersion(record.version,record.adapter);
 if(!p)return null;
 while(p.length>1&&p.at(-1)===0)p.pop();
 return record.adapter+':'+p.join('.');
}
