// Small, isolated pilot only. Never include mail keys, credentials or auth tables.
// This is a progress export, not a full database clone.
const day=86400, enc=new TextEncoder();
const context=enc.encode('dc-pilot-progress-v1');
async function key(secret){
 if(!/^[0-9a-f]{64}$/.test(secret||''))throw Error('key');
 return crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),h=>parseInt(h,16)),'AES-GCM',false,['encrypt','decrypt']);
}
export async function readProgress(bytes,secret,active){
 const data=new Uint8Array(bytes);
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:context},await key(secret),data.slice(12));
 const parsed=JSON.parse(new TextDecoder().decode(raw));
 if(parsed.version!==1||!(active instanceof Set))throw Error('active members required');
 const filtered={...parsed,profiles:parsed.profiles.filter(p=>active.has(p.code)),saves:parsed.saves.filter(p=>active.has(p.code))};
 if(parsed.bests)filtered.bests=parsed.bests.filter(p=>active.has(p.code));
 return filtered;
}
export async function weekly(env,now){
 if(env.MODE!=='invitation'||env.PILOT_BACKUP_ENABLED!=='1')return 'off';
 const prefix=env.OWNER_SCOPE===true?'owner-progress-v1/':'progress-v1/';
 const db=env.MEMBERS,bucket=env.PRIVATE_PILOT_BACKUPS,secret=env.PILOT_BACKUP_KEY;
 if(!bucket||secret===env.MEMBER_KEY)throw Error('settings');
 const k=await key(secret);
 const prune=async()=>{
  const old=await db.prepare('SELECT id FROM dc_backup WHERE stamp<=?').bind(now-91*day).all();
  for(const {id} of old.results){
    if(!id.startsWith(prefix)||!/^\d+\.bin$/.test(id.slice(prefix.length)))throw Error('key prefix');
    await bucket.delete(id);await db.prepare('DELETE FROM dc_backup WHERE id=?').bind(id).run();
  }
 };
 if(await db.prepare('SELECT id FROM dc_backup WHERE stamp>?').bind(now-7*day).first()){
   // A SQL receipt alone cannot establish that the archive is still readable.
   await latestRecovery(env,now);
   await prune();
   return 'fresh';
 }
 const id=prefix+Math.floor(now/(7*day))+'.bin';
 const kinds=env.OWNER_SCOPE===true?"('personal','official')":"('regular')";
 const join=" JOIN dc_account a USING(subject) JOIN dc_number n USING(subject) WHERE a.closed_at IS NULL AND n.kind IN "+kinds;
 const full=env.MEMBER_PROGRESS==='1';
 const queries=[db.prepare("SELECT n.code,p.revision,json_remove(p.details,'$.photo','$.holds','$.normalized') details FROM dc_profile p"+join+" ORDER BY n.code")];
 if(full)queries.push(
   db.prepare("SELECT n.code,p.game,p.slot,p.revision,p.written_at,p.payload FROM dc_save p"+join+" ORDER BY n.code,p.game,p.slot"),
   db.prepare("SELECT n.code,p.board,p.score,p.received_ms FROM dc_best p"+join+" ORDER BY n.code,p.board"));
 const [profiles,saves,bests]=await db.batch(queries);
 const source={version:1,stamp:now,profiles:profiles.results,saves:[]};
 if(full)Object.assign(source,{saves:saves.results,bests:bests.results});
 const raw=enc.encode(JSON.stringify(source));
 if(raw.length>4000000)throw Error('pilot size limit');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},k,raw);
 const file=new Uint8Array(12+cipher.byteLength);file.set(iv);file.set(new Uint8Array(cipher),12);
 const written=await bucket.put(id,file,{onlyIf:{etagDoesNotMatch:'*'}});
 if(written===null)throw Error('archive conflict');
 const copy=await bucket.get(id);
 const active=new Set([...source.profiles,...source.saves,...(source.bests||[])].map(r=>r.code));
 const restored=await readProgress(await copy.arrayBuffer(),secret,active);
 if(JSON.stringify(restored)!==JSON.stringify(source))throw Error('verification');
 await db.prepare('INSERT OR IGNORE INTO dc_backup(id,stamp,bytes) VALUES(?,?,?)').bind(id,now,file.length).run();
 const confirmed=await db.prepare('SELECT id,stamp,bytes FROM dc_backup ORDER BY stamp DESC LIMIT 1').first();
 if(confirmed?.id!==id||confirmed.stamp!==now||confirmed.bytes!==file.length)throw Error('unregistered archive');
 await prune();
 return 'verified';
}
// For recovery review only. Never infer membership from the archived file.
export async function recoveryPreview(env,bytes){
 if(env.MODE!=='invitation'||!env.PILOT_BACKUP_KEY||env.PILOT_BACKUP_KEY===env.MEMBER_KEY)throw Error('settings');
 const rows=await env.MEMBERS.prepare(`SELECT n.code FROM dc_number n JOIN dc_account a USING(subject)
   JOIN dc_identity i USING(subject) WHERE n.kind IN ${env.OWNER_SCOPE===true?"('personal','official')":"('regular')"} AND a.state='active' AND a.closed_at IS NULL AND i.mail_key=n.mail_key`).all();
 const archive=await readProgress(bytes,env.PILOT_BACKUP_KEY,new Set(rows.results.map(r=>r.code)));
 if(env.MEMBER_PROGRESS==='1'){
   if(!Array.isArray(archive.bests))throw Error('incomplete backup');
   return archive;
 }
 return {version:archive.version,stamp:archive.stamp,profiles:archive.profiles,saves:[]};
}

// Read the latest registered object only. Never accept a path or target database from HTTP.
export async function latestRecovery(env,now=Math.floor(Date.now()/1000)){
 if(env.MODE!=='invitation'||env.PILOT_BACKUP_ENABLED!=='1'||!Number.isSafeInteger(now))throw Error('disabled');
 const row=await env.MEMBERS.prepare('SELECT id,stamp,bytes FROM dc_backup ORDER BY stamp DESC LIMIT 1').first();
 if(!row||row.stamp>now||row.stamp<=now-91*86400||row.id!==(env.OWNER_SCOPE===true?'owner-progress-v1/':'progress-v1/')+Math.floor(row.stamp/604800)+'.bin'||row.bytes>4000028)throw Error('archive unavailable');
 const obj=await env.PRIVATE_PILOT_BACKUPS.get(row.id);
 if(!obj||obj.size!==row.bytes)throw Error('archive length');
 const copy=await recoveryPreview(env,await obj.arrayBuffer());
 if(copy.stamp!==row.stamp)throw Error('archive date');
 return copy;
}
