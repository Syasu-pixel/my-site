// Offline drill only. Construct an independent, disposable target with no login or save tables.
import {DatabaseSync} from 'node:sqlite';
import {latestRecovery} from '../pilot-backup.mjs';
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
    Object.keys(data).some(k=>!['name','icon','stars','favorites','software','display','earned'].includes(k)))throw Error('unexpected profile');
   insert.run(code,revision,details);
  }
  target.exec('COMMIT');
  const rows=target.prepare('SELECT code,revision,details FROM recovered ORDER BY code').all();
  if(rows.length!==profiles.length||rows.some((r,i)=>r.code!==profiles[i].code||r.revision!==profiles[i].revision||r.details!==profiles[i].details))throw Error('restore mismatch');
  return {stamp,verified:rows.length};
 }finally{target.close()}
}
