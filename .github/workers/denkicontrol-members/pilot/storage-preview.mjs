// Operator-only synthetic test. No access to D1, accounts or configured secrets.
// Caller supplies only the private pilot bucket.
import {weekly,latestRecovery} from '../pilot-backup.mjs';
export async function verifyStorage(bucket){
 const stamp=Math.floor(Date.now()/1000);
 const prefix='synthetic-check/'+crypto.randomUUID()+'/';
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
