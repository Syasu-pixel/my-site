// Operator-only review of the existing displayed appearance. No database writes.
import {check} from './auth.mjs';
import {decodeImage} from './appearance-service.mjs';
import {storedCountries as countries} from './release/v39-assets/country-preference.mjs';
const production='https://members.denkicontrol.com',publicOrigin='https://denkicontrol.com';
const covers=new Set(['panel','dinrail','hmi','plc','badge','gold','crystal','copper','terminal','circuit','plain']);
const backgrounds=new Set(['plain','circuit','graphite','violet','bronze','teal']);
const icons=new Set(['helmet','bolt','chip','tool','games']);
const objectKey=/^member-appearance\/[0-9a-f]{32}\.jpg$/;
const regularCode=/^(?!0000000000$|FFFFFFFFFF$)[A-F0-9]{10}$/;
const bytes=new TextEncoder();
const hex=arr=>Array.from(new Uint8Array(arr),b=>b.toString(16).padStart(2,'0')).join('');
export async function appearanceReadReady(env){
 if(!(env.MEMBER_ORIGIN===production&&env.PILOT_OPERATOR_AUTH!=='staging'&&env.ADMIN_READ_ENABLED==='1'&&
  env.ADMIN_APPEARANCE_READ_ENABLED==='1'&&env.MEMBER_APPEARANCE_ENABLED==='1'&&env.MEMBER_APPEARANCE_BUCKET&&
  env.OWNER_SCOPE_ENABLED==='1'&&env.MEMBERS&&env.OWNER_MEMBERS&&env.OWNER_MEMBERS!==env.MEMBERS))return false;
 // A distinct binding object alone does not prove a distinct database. Require the
 // dedicated owner marker and absence in primary, and successful private appearance
 // table/number-domain reads. Never reveal any count or diagnostic detail.
 try{
  const marker=await env.OWNER_MEMBERS.prepare("SELECT 1 ok FROM dc_owner_store_marker WHERE id=1 AND scope='owner-v1'").first();
  const primaryMarker=await env.MEMBERS.prepare("SELECT 1 ok FROM sqlite_schema WHERE name='dc_owner_store_marker'").first();
  const ownerDomain=await env.OWNER_MEMBERS.prepare("SELECT count(*) n FROM dc_number WHERE NOT ((kind='personal' AND code='0000000000' AND ordinal=0) OR (kind='official' AND code='FFFFFFFFFF' AND ordinal=1099511627775))").first();
  const primaryDomain=await env.MEMBERS.prepare("SELECT 1 bad FROM dc_number WHERE kind NOT IN ('regular','founder') OR code IN ('0000000000','FFFFFFFFFF') LIMIT 1").first();
  const ownerTable=await env.OWNER_MEMBERS.prepare("SELECT 1 ok FROM dc_appearance LIMIT 1").first();
  const primaryTable=await env.MEMBERS.prepare("SELECT 1 ok FROM dc_appearance LIMIT 1").first();
  return marker?.ok===1&&!primaryMarker&&ownerDomain?.n===0&&!primaryDomain&&(ownerTable===null||ownerTable?.ok===1)&&(primaryTable===null||primaryTable?.ok===1);
 }catch{return false}
}
const get=db=>db.prepare(
 `SELECT n.subject,n.code number,a.until_at,p.revision profileRevision,
        json_extract(p.details,'$.name') name,json_extract(p.details,'$.icon') icon,
        CASE WHEN i.verified_at>0 THEN date(i.verified_at,'unixepoch','+9 hours') ELSE NULL END registeredDate,
        json_extract(p.details,'$.country') countryPreference,
        coalesce(length(json_extract(p.details,'$.photo')),0) photoLength,
        coalesce(v.revision,0) appearanceRevision,v.cover,v.background
 FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject)
 LEFT JOIN dc_profile p USING(subject) LEFT JOIN dc_appearance v USING(subject)
 WHERE n.code=? AND n.kind IN ('regular','founder') AND a.state='active' AND a.closed_at IS NULL`);
function metadata(row,kind){
 if(row[kind]===null)return {kind:'preset',value:kind==='cover'?'panel':'plain'};
 let v;try{v=JSON.parse(row[kind])}catch{check(false,503,'image')}
 check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===1,503,'image');
 if(Object.hasOwn(v,'preset')){check((kind==='cover'?covers:backgrounds).has(v.preset),503,'image');return {kind:'preset',value:v.preset}}
 check(objectKey.test(v.key||''),503,'image');return {kind:'custom',key:v.key};
}
async function imageKey(env,action='sign'){return crypto.subtle.importKey('raw',bytes.encode(env.MEMBER_KEY),{name:'HMAC',hash:'SHA-256'},false,[action])}
const payload=(row,operator,expiry)=>bytes.encode(JSON.stringify(['dc-admin-appearance-v1',operator,row.subject,row.number,row.profileRevision,row.appearanceRevision,row.until_at,expiry]));
async function ticket(env,row,operator,expiry){return expiry+'.'+hex(await crypto.subtle.sign('HMAC',await imageKey(env),payload(row,operator,expiry)))}
async function validTicket(env,row,operator,now,value){
 const match=/^([0-9]{10})\.([0-9a-f]{64})$/.exec(value||'');if(!match)return false;
 const expiry=Number(match[1]);if(expiry<now||expiry>now+120)return false;
 return crypto.subtle.verify('HMAC',await imageKey(env,'verify'),Uint8Array.from(match[2].match(/../g),b=>parseInt(b,16)),payload(row,operator,expiry));
}
function asBase64(raw){let s='';for(let i=0;i<raw.length;i+=8192)s+=String.fromCharCode(...raw.subarray(i,i+8192));return btoa(s)}
async function ownedKey(env,row,kind,key){
 const sql="SELECT count(*) n FROM dc_appearance WHERE json_extract(cover,'$.key')=? OR json_extract(background,'$.key')=?";
 const hit=await env.MEMBERS.prepare(sql).bind(key,key).first();
 check(hit?.n===1,409,'stale');
 // The same private bucket can also contain owner images. Never resolve a key
 // belonging to an owner by following an inconsistent ordinary-member row.
 check(env.OWNER_SCOPE_ENABLED==='1'&&env.OWNER_MEMBERS&&env.OWNER_MEMBERS!==env.MEMBERS,503,'closed');
 const ownerHit=await env.OWNER_MEMBERS.prepare(sql).bind(key,key).first();check(ownerHit?.n===0,409,'stale');
 const current=await get(env.MEMBERS).bind(row.number).first();
 check(current&&current.subject===row.subject&&current.appearanceRevision===row.appearanceRevision&&metadata(current,kind).key===key,409,'stale');
}
async function customImage(env,row,kind,key){
 await ownedKey(env,row,kind,key);
 const obj=await env.MEMBER_APPEARANCE_BUCKET.get(key);
 check(obj&&obj.httpMetadata?.contentType==='image/jpeg'&&Number.isSafeInteger(obj.size)&&obj.size>20&&obj.size<=315000,503,'image');
 const raw=new Uint8Array(await obj.arrayBuffer());check(raw.length===obj.size,503,'image');
 try{decodeImage('data:image/jpeg;base64,'+asBase64(raw))}catch{check(false,503,'image')}
 await ownedKey(env,row,kind,key);
 return raw;
}
function presetImage(env,kind,value){
 check(kind==='cover'&&value!=='plain',404,'missing');
 const encoded=env.ADMIN_APPEARANCE_PRESET_ASSETS?.['/mypage/appearance/'+kind+'-'+value+'.webp'];
 check(typeof encoded==='string'&&encoded.length<=1400000&&/^[A-Za-z0-9+/]+={0,2}$/.test(encoded),503,'image');
 let raw;try{raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))}catch{check(false,503,'image')}
 check(raw.length>=20&&raw.length<=1050000&&String.fromCharCode(...raw.subarray(0,4))==='RIFF'&&String.fromCharCode(...raw.subarray(8,12))==='WEBP',503,'image');
 return raw;
}
const selectedRegion=value=>{const found=countries.find(([code])=>code===value&&code!=='GLOBAL');return !found?null:value==='JP'?'日本':'海外（'+found[1]+'）'};
export async function operatorAppearance(request,env,headers,operator,now,reauthorize){
 check(typeof reauthorize==='function'&&await appearanceReadReady(env)&&request.method==='GET'&&request.headers.get('Origin')===publicOrigin&&
   !request.headers.has('Cookie')&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(operator||''),403,'access');
 const url=new URL(request.url),image=url.pathname==='/admin/members/appearance-image';
 const keys=[...url.searchParams.keys()];check(keys.length===(image?2:1)&&keys.includes('number')&&(!image||keys.includes('kind')),400,'invalid');
 const number=url.searchParams.get('number'),kind=url.searchParams.get('kind');
 check(regularCode.test(number||'')&&(!image||['avatar','cover','background'].includes(kind)),400,'invalid');
 const db=env.MEMBERS,row=await get(db).bind(number).first();check(row,404,'missing');
 check(row.name===null||typeof row.name==='string'&&row.name.length<=64,503,'closed');
 check(row.icon===null||icons.has(row.icon),503,'image');
 check(row.photoLength===0||row.photoLength===87384,503,'image');
 const cover=metadata(row,'cover'),background=metadata(row,'background');
 const avatar=row.photoLength?{kind:'custom'}:{kind:'preset',value:row.icon||'helmet'};
 if(!image){
  const publicImage=v=>v.kind==='custom'?{kind:'custom'}:v;
  const expires=Math.floor(Date.now()/1000)+120,signed=await ticket(env,row,operator,expires);
  await reauthorize();
  const after=await get(db).bind(number).first();
  check(after&&after.subject===row.subject&&await validTicket(env,after,operator,Math.floor(Date.now()/1000),signed),409,'stale');
  const registeredDate=typeof row.registeredDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(row.registeredDate)?row.registeredDate:null;
  return Response.json({number,name:row.name||'',status:row.until_at>now?'停止中':'利用中',registeredDate,registeredRegion:selectedRegion(row.countryPreference),avatar,
   cover:publicImage(cover),background:publicImage(background),ticket:signed,expiresIn:120},{headers});
 }
 check(await validTicket(env,row,operator,now,request.headers.get('X-DC-Appearance')),409,'stale');
 let raw,type;
 if(kind==='avatar'){
  check(row.photoLength===87384,404,'missing');
  const photo=(await db.prepare("SELECT json_extract(p.details,'$.photo') photo FROM dc_profile p JOIN dc_number n USING(subject) JOIN dc_account a USING(subject) WHERE n.code=? AND n.subject=? AND p.revision=? AND a.closed_at IS NULL AND a.state='active'").bind(row.number,row.subject,row.profileRevision).first())?.photo;
  check(typeof photo==='string'&&photo.length===87384&&/^[A-Za-z0-9+/]+==$/.test(photo),503,'image');
  try{raw=Uint8Array.from(atob(photo),c=>c.charCodeAt(0))}catch{check(false,503,'image')}
  check(raw.length===65536,503,'image');type='application/octet-stream';
 }else{
  const value=kind==='cover'?cover:background;
  raw=value.kind==='custom'?await customImage(env,row,kind,value.key):presetImage(env,kind,value.value);
  type=value.kind==='custom'?'image/jpeg':'image/webp';
 }
 await reauthorize();
 const after=await get(db).bind(number).first();
 check(after&&after.subject===row.subject&&await validTicket(env,after,operator,Math.floor(Date.now()/1000),request.headers.get('X-DC-Appearance')),409,'stale');
 headers.set('Content-Type',type);headers.set('Content-Length',String(raw.length));
 return new Response(raw,{headers});
}
