// Offline drill only. Construct an independent, disposable target with no login or save tables.
import {DatabaseSync} from 'node:sqlite';
import {latestRecovery} from '../pilot-backup.mjs';
import {validCountry} from '../release/v39-assets/country-preference.mjs';
import {growthFamilies} from '../growth-badges.mjs';
import {badges} from '../catalog.mjs';
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const validTiers=v=>plain(v)&&Object.entries(v).every(([k,n])=>['shelf','watcher','debut'].includes(k)&&Number.isInteger(n)&&n>=0&&n<=3);
const validBadgeAt=v=>plain(v)&&Object.entries(v).every(([k,n])=>(growthFamilies.has(k)||Object.hasOwn(badges,k))&&Number.isSafeInteger(n)&&n>=0);
export async function drill(env,now){
 const {profiles,stamp}=await latestRecovery(env,now);
 const target=new DatabaseSync(':memory:');
 try{
  target.exec(`CREATE TABLE recovered(code TEXT PRIMARY KEY,revision INTEGER NOT NULL CHECK(revision>=0),
   details TEXT NOT NULL CHECK(json_valid(details))) STRICT; BEGIN`);
  const insert=target.prepare('INSERT INTO recovered VALUES(?,?,?)');
  for(const {code,revision,details} of profiles){
   const data=JSON.parse(details);
   if(!/^[0-9A-F]{10}$/.test(code)||!data||Array.isArray(data)||typeof data.name!=='string'||
    Object.keys(data).some(k=>!['name','icon','stars','favorites','software','display','earned','country','tiers','badgeAt'].includes(k))||
    (Object.hasOwn(data,'country')&&!validCountry(data.country))||
    (Object.hasOwn(data,'tiers')&&!validTiers(data.tiers))||
    (Object.hasOwn(data,'badgeAt')&&!validBadgeAt(data.badgeAt)))throw Error('unexpected profile');
   insert.run(code,revision,details);
  }
  target.exec('COMMIT');
  const rows=target.prepare('SELECT code,revision,details FROM recovered ORDER BY code').all();
  if(rows.length!==profiles.length||rows.some((r,i)=>r.code!==profiles[i].code||r.revision!==profiles[i].revision||r.details!==profiles[i].details))throw Error('restore mismatch');
  return {stamp,verified:rows.length};
 }finally{target.close()}
}
