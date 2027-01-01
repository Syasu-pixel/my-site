// Reconstructed against the exact live schema; not approved for deployment.
import {check,shape} from './auth.mjs';
const coverPresets=new Set(['panel','dinrail','hmi','plc','badge','gold','crystal','copper','terminal','circuit','plain']);
const backgroundPresets=new Set(['plain','circuit','graphite','violet','bronze','teal']);
const defaults={cover:{preset:'panel'},background:{preset:'plain'}};
const keyPattern=/^member-appearance\/[0-9a-f]{32}\.jpg$/;
const guard="EXISTS(SELECT 1 FROM dc_session s JOIN dc_account a USING(subject) WHERE s.session_key=? AND s.scope=? AND s.subject=? AND s.expires>? AND a.closed_at IS NULL AND a.until_at<=?)";
export function decodeImage(value){
 check(typeof value==='string'&&value.length<=420000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value),400,'image');
 const raw=Uint8Array.from(atob(value.slice(23)),x=>x.charCodeAt(0));
 check(raw.length<=315000&&raw.length>20&&raw[0]===255&&raw[1]===216&&raw.at(-2)===255&&raw.at(-1)===217,400,'image');
 let p=2,w=0,h=0,scan=false;
 while(p+4<raw.length){
  check(raw[p++]===255,400,'image');while(raw[p]===255)p++;
  const marker=raw[p++]; if(marker===0xda){scan=true;break}
  check(marker!==0xe1&&marker!==0xe2&&marker!==0xed&&marker!==0xfe,400,'image'); // No EXIF, ICC, IPTC, comments.
  const len=(raw[p]<<8)|raw[p+1];check(len>=2&&p+len<=raw.length,400,'image');
  if(marker===0xc0||marker===0xc2){check(len>=8&&raw[p+2]===8&&!w,400,'image');h=(raw[p+3]<<8)|raw[p+4];w=(raw[p+5]<<8)|raw[p+6]}
  p+=len;
 }
 check(scan&&w>=64&&h>=64&&w<=1920&&h<=1440&&w*h<=2600000,400,'image');
 return raw;
}
function scopeKey(){return 'member-appearance/'+crypto.randomUUID().replaceAll('-','')+'.jpg'}
function b64(raw){let s='';for(let i=0;i<raw.length;i+=8192)s+=String.fromCharCode(...raw.subarray(i,i+8192));return btoa(s)}
async function display(bucket,value,kind){
 const presets=kind==='cover'?coverPresets:backgroundPresets;
 if(value?.preset&&presets.has(value.preset))return value.preset;
 check(keyPattern.test(value?.key||''),503,'image');
 const obj=await bucket.get(value.key);check(obj&&obj.size<=315000,503,'image');
 let raw=new Uint8Array(await obj.arrayBuffer());check(raw.length===obj.size,503,'image');
 return 'data:image/jpeg;base64,'+b64(raw)
}
export async function appearance(c,row,route,data,env){
 check(env.MEMBER_APPEARANCE_ENABLED==='1'&&env.MEMBER_APPEARANCE_BUCKET,503,'closed');
 const bucket=env.MEMBER_APPEARANCE_BUCKET,{stmt,db,now,sessionKey}=c,subject=row.subject,scope=row.scope;
 const g=[sessionKey,scope,subject,now,now];
 const existing=await stmt('SELECT revision,cover,background FROM dc_appearance WHERE subject=? AND '+guard,subject,...g).first();
 const old=existing?{cover:JSON.parse(existing.cover),background:JSON.parse(existing.background)}:defaults;
 const revision=existing?.revision||0;
 if(route==='/appearance'){
  shape(data,['scope']);check(await stmt('SELECT 1 WHERE '+guard,...g).first(),403,'access');
  return {revision,cover:await display(bucket,old.cover,'cover'),background:await display(bucket,old.background,'background')};
 }
 check(route==='/appearance-save',404,'missing');
 shape(data,['scope','revision','cover','background']);check(Number.isSafeInteger(data.revision)&&data.revision===revision,409,'stale');
 await c.throttle(subject,'appearance',3600,12);
 const uploaded=[],next={};
 try{
  for(const k of ['cover','background']){
   const v=data[k],presets=k==='cover'?coverPresets:backgroundPresets;
   if(presets.has(v)){next[k]={preset:v};continue}
   const raw=decodeImage(v),key=scopeKey();
   await bucket.put(key,raw,{httpMetadata:{contentType:'image/jpeg'}});uploaded.push(key);
   next[k]={key};
  }
  const result=await stmt(`INSERT INTO dc_appearance(subject,revision,cover,background,updated_at)
    SELECT ?,?,?,?,? WHERE ${guard} AND (?=0 OR EXISTS(SELECT 1 FROM dc_appearance WHERE subject=?))
    ON CONFLICT(subject) DO UPDATE SET revision=excluded.revision,cover=excluded.cover,background=excluded.background,updated_at=excluded.updated_at
    WHERE dc_appearance.revision=? RETURNING revision`,
    subject,revision+1,JSON.stringify(next.cover),JSON.stringify(next.background),now,...g,revision,subject,revision).first();
  check(result,409,'stale');
  return {revision:result.revision,cover:data.cover,background:data.background};
 }catch(e){
  // A timed-out database request may have committed. Never delete referenced media.
  for(const key of uploaded)try{
   const used=await stmt("SELECT 1 FROM dc_appearance WHERE json_extract(cover,'$.key')=? OR json_extract(background,'$.key')=?",key,key).first();
   if(!used)await bucket.delete(key);
  }catch{}
  throw e;
 }
}
export async function collectAppearance(env,now){
 if(env.MEMBER_APPEARANCE_GC_ENABLED!=='1'||!env.MEMBER_APPEARANCE_BUCKET)return;
 const db=env.MEMBERS,b=env.MEMBER_APPEARANCE_BUCKET;
 const rows=await db.prepare("SELECT key FROM dc_appearance_gc WHERE queued_at<=? AND NOT EXISTS(SELECT 1 FROM dc_appearance WHERE json_extract(cover,'$.key')=dc_appearance_gc.key OR json_extract(background,'$.key')=dc_appearance_gc.key) LIMIT 20").bind(now-86400).all();
 for(const {key} of rows.results)if(keyPattern.test(key))try{await b.delete(key);await db.prepare("DELETE FROM dc_appearance_gc WHERE key=? AND NOT EXISTS(SELECT 1 FROM dc_appearance WHERE json_extract(cover,'$.key')=? OR json_extract(background,'$.key')=?)").bind(key,key,key).run()}catch{}
}
