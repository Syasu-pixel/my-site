// Operator-only synthetic test. No access to D1, accounts or configured secrets.
// Caller supplies only the private pilot bucket.
import {weekly,latestRecovery} from '../pilot-backup.mjs';
export async function verifyStorage(bucket){
 return checkObject(bucket,Math.floor(Date.now()/1000),'synthetic-check/'+crypto.randomUUID()+'/');
}
async function checkObject(bucket,stamp,prefix){
 const profile={code:'00000000FE',revision:1,details:'{"name":"Synthetic"}'};
 let row;
 const memory={
  prepare(sql){
   if(sql.startsWith('SELECT n.code,p.revision'))return {profile};
   if(sql.startsWith('SELECT id FROM dc_backup'))return {bind:()=>({all:()=>({results:[]}),first:()=>null})};
   if(sql.startsWith('INSERT OR IGNORE INTO dc_backup'))return {bind:(id,stamp,bytes)=>({run(){row={id,stamp,bytes}}})};
   if(sql.startsWith('SELECT id,stamp,bytes'))return {first:()=>row};
   if(sql.startsWith('SELECT n.code FROM dc_number'))return {all:()=>({results:[{code:profile.code}]})};
   throw Error('unexpected query');
  },
  batch:([s])=>[{results:[s.profile]}]
 };
 const env={MODE:'invitation',PILOT_BACKUP_ENABLED:'1',MEMBERS:memory,
  PILOT_BACKUP_KEY:Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join(''),
  PRIVATE_PILOT_BACKUPS:{put:(k,v)=>bucket.put(prefix+k,v,{onlyIf:{etagDoesNotMatch:'*'}}),get:k=>bucket.get(prefix+k)}};
 const result=await weekly(env,stamp);
 const copy=await latestRecovery(env,stamp);
 if(result!=='verified'||copy.profiles.length!==1||copy.profiles[0].details!==profile.details||copy.saves.length)throw Error('mismatch');
 return {synthetic:true,verified:1,bytes:row.bytes};
}

async function digest(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}

// Pilot automation has no D1 handle. Only generated records can reach the scheduled rehearsal.
export const rehearsalCron='0 18 * * SUN';
export async function weeklyRehearsal(event,bucket){
 if(!bucket||event?.cron!==rehearsalCron||!Number.isSafeInteger(event.scheduledTime))throw Error('invalid pilot schedule');
 const stamp=Math.floor(event.scheduledTime/1000);
 if(stamp<=0||Math.abs(stamp-Date.now()/1000)>3600)throw Error('stale tick');
 // The 13 slots are exclusive to this synthetic rehearsal, separate from progress-v1/.
 const week=Math.floor((stamp+3*86400+9*3600)/604800);
 const manual=event.manual===true;
 const prefix=manual?'synthetic-manual/v2/'+Math.floor(stamp/3600)+'/':'synthetic-weekly/v1/';
 const slot=prefix+(manual?'latest':week%13)+'.bin';
 const label=manual?'manual':'scheduled';
 const previous=await bucket.head(slot);
 if(previous&&Number(previous.customMetadata?.week)>week)throw Error('newer object');
 if(previous&&Number(previous.customMetadata?.week)===week){
  const receipt=await bucket.get(prefix+'latest.json');
  const last=receipt&&await receipt.json();
  if(last?.source===label&&last.week===week&&last.etag===previous.etag&&last.verified===1&&last.bytes===previous.size&&
    last.synthetic===true&&String(last.stamp)===previous.customMetadata.stamp&&last.sha256){
   // Only compare ciphertext with the bytes verified on the original run.
   // The ephemeral rehearsal key is deliberately unavailable on retries.
   const stored=await bucket.get(slot);
   if(!stored||stored.etag!==last.etag||stored.size!==last.bytes||stored.size>4096)
    throw Error('unexpected synthetic object');
   const bytes=await stored.arrayBuffer();
   if(bytes.byteLength!==last.bytes||await digest(bytes)!==last.sha256)throw Error('synthetic checksum mismatch');
   return {...last,status:'already checked'};
  }
 }
 let etag,sha256;
 const target={
  async put(_,value){
   sha256=await digest(value);
   const saved=await bucket.put(slot,value,{onlyIf:previous?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'},
    customMetadata:{week:String(week),stamp:String(stamp)}});
   if(!saved)throw Error('concurrent run');
   etag=saved.etag;
  },
  get:()=>bucket.get(slot)
 };
 const check=await checkObject(target,stamp,'fixture/');
 const marker={source:label,stamp,week,bytes:check.bytes,etag,sha256,synthetic:true,verified:check.verified};
 await bucket.put(prefix+'latest.json',JSON.stringify(marker),{httpMetadata:{contentType:'application/json'}});
 return marker;
}
