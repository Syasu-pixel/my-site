// ONE-SHOT MIGRATION HELPER. Only invoked after existing separately authenticated admin gate + explicit migration flag.
// Caller must independently verify distinct legacy, empty owner, and live bindings; backup and lock legacy writers.
// Returns counts only. Never writes to legacy. Never returns profile contents, IDs, HMACs or credentials.
import {email,check} from '../auth.mjs';
const enc=new TextEncoder(), hex=data=>Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('');
const normal=name=>name.normalize('NFKC').toLowerCase();
const codes=['0000000000','FFFFFFFFFF'];
async function planOwners(legacy,target,primary,env,stage=()=>{}){
 stage("binding");
 check(legacy&&target&&primary&&legacy!==target&&target!==primary&&legacy!==primary,503,'closed');
 stage("config");
 const owner=email(env.OWNER_EMAIL);
 check(owner&&/^[a-f0-9]{64}$/.test(env.MEMBER_KEY),503,'closed');
 const keyFor=async secret=>crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const digestWith=async (key,...v)=>hex(await crypto.subtle.sign('HMAC',key,enc.encode(JSON.stringify(v))));
 const legacySecret=env.LEGACY_MEMBER_KEY||env.MEMBER_KEY;
 check(/^[0-9a-f]{64}$/.test(legacySecret),503,'closed');
 const expected=await digestWith(await keyFor(legacySecret),'mail',owner);
 stage("target-marker");
 check(await target.prepare("SELECT 1 FROM dc_owner_store_marker WHERE id=1 AND scope='owner-v1'").first(),503,'closed');
 stage("primary-marker");
 check(!(await primary.prepare("SELECT 1 FROM sqlite_schema WHERE name='dc_owner_store_marker'").first())&&
  await primary.prepare('SELECT 1 FROM dc_gate WHERE id=1').first(),503,'closed');
 stage("legacy-query");
 const old=await legacy.batch([
  legacy.prepare("SELECT n.code,n.kind,n.subject,i.verified_at FROM dc_number n JOIN dc_account a USING(subject) JOIN dc_identity i USING(subject) WHERE a.state='reserved' AND i.mail_key=? ORDER BY n.code").bind(expected),
  legacy.prepare('SELECT count(*) n FROM dc_number'),
  legacy.prepare("SELECT p.subject,p.revision,p.renamed_at,p.details FROM dc_profile p JOIN dc_number n USING(subject) WHERE n.kind IN ('personal','official')"),
  legacy.prepare("SELECT p.subject,p.game,p.slot,p.revision,p.written_at,p.payload FROM dc_save p JOIN dc_number n USING(subject) WHERE n.kind IN ('personal','official')")
 ]);
 stage("legacy-identity");
 const rows=old[0].results;
 check(old[1].results[0].n===2&&rows.length===2&&rows.every((r,i)=>r.code===codes[i]&&r.kind===(i===0?'personal':'official')&&typeof r.subject==='string'&&/^[\w-]{16,128}$/.test(r.subject)&&Number.isSafeInteger(r.verified_at)&&r.verified_at>0),503,'closed');
 stage("primary-conflict");
 for(const r of rows)check(!await primary.prepare('SELECT 1 FROM dc_number WHERE subject=?').bind(r.subject).first(),409,'duplicate');
 const newOwnerKey=await digestWith(await keyFor(env.MEMBER_KEY),'mail',owner);
 check(!await primary.prepare('SELECT 1 FROM dc_number WHERE mail_key=?').bind(newOwnerKey).first(),409,'duplicate');
 stage("target-empty");
 check(await target.prepare("SELECT 1 WHERE (SELECT count(*) FROM dc_number)=0 AND (SELECT count(*) FROM dc_identity)=0 AND (SELECT count(*) FROM dc_account)=0 AND (SELECT count(*) FROM dc_session)=0 AND (SELECT count(*) FROM dc_profile)=0 AND (SELECT opened FROM dc_gate WHERE id=1)=0").first(),503,'closed');
 stage("legacy-profile");
 const profiles=old[2].results.map(p=>{
  check(rows.some(r=>r.subject===p.subject)&&Number.isSafeInteger(p.revision)&&p.revision>=0,503,'closed');
  const d=JSON.parse(p.details),name=d.name;
  check(typeof name==='string'&&(name===''||/^[\p{L}\p{M}\p{N}_ー・－-]{2,16}$/u.test(name.normalize('NFC')))&&
   typeof d.photo==='string'&&Array.isArray(d.stars)&&Array.isArray(d.favorites)&&d.software&&typeof d.software==='object'&&Array.isArray(d.display)&&Array.isArray(d.earned),503,'closed');
  return {...p,details:JSON.stringify({...d,normalized:normal(name)}),norm:normal(name)};
 });
 const names=profiles.filter(p=>p.norm);
 check(new Set(names.map(p=>p.norm)).size===names.length,503,'closed');
 // Reserve only owner's existing names in the regular DB. Check against existing public names and holds.
 // A failure here leaves the target unchanged; a later target error retains only owner name reservations, safe retry.
 stage("name-conflict");
 for(const p of names){
  const conflict=await primary.prepare("SELECT 1 FROM dc_profile WHERE json_extract(details,'$.normalized')=? UNION ALL SELECT 1 FROM dc_hold WHERE name=? AND subject<>? AND until_at>unixepoch() LIMIT 1").bind(p.norm,p.norm,p.subject).first();
  check(!conflict,409,'duplicate');
 }
 stage("legacy-saves");
 for(const p of old[3].results)check(rows.some(r=>r.subject===p.subject),503,"closed");
 return {old,rows,profiles,names,owner,keyFor,digestWith};
}
export async function ownerMigrationReadiness(legacy,target,primary,env){
 let stage="binding";
 try{await planOwners(legacy,target,primary,env,s=>{stage=s});return "ready"}catch{return stage}
}
export async function migrateOwners(legacy,target,primary,env){
 const {old,rows,profiles,names,owner,keyFor,digestWith}=await planOwners(legacy,target,primary,env);
 if(names.length){
  const reserved=await primary.batch(names.map(p=>primary.prepare(`INSERT INTO dc_hold(name,subject,until_at)
    SELECT ?,?,253402300799 WHERE NOT EXISTS(SELECT 1 FROM dc_profile WHERE json_extract(details,'$.normalized')=?)
    ON CONFLICT(name) DO UPDATE SET subject=excluded.subject,until_at=excluded.until_at
    WHERE dc_hold.subject=excluded.subject OR dc_hold.until_at<=unixepoch() RETURNING subject`).bind(p.norm,p.subject,p.norm)));
  check(reserved.every(r=>r.results.length===1),409,'duplicate');
 }
 const key=await keyFor(env.MEMBER_KEY);
 const digest=async(...v)=>digestWith(key,...v);
 const statements=[];
 for(const [i,r] of rows.entries()){
  const mail=i===0?await digest('mail',owner):await digest('owner-mail','official',owner);
  statements.push(target.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(i===0?0:1099511627775,r.code,r.kind,r.subject,mail,'member-v1'));
  statements.push(target.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(r.subject,mail,r.verified_at));
 }
 for(const p of profiles)statements.push(target.prepare('INSERT INTO dc_profile(subject,revision,renamed_at,details) VALUES(?,?,?,?)').bind(p.subject,p.revision,p.renamed_at,p.details));
 for(const p of old[3].results){
  check(rows.some(r=>r.subject===p.subject),503,'closed');
  statements.push(target.prepare('INSERT INTO dc_save VALUES(?,?,?,?,?,?)').bind(p.subject,p.game,p.slot,p.revision,p.written_at,p.payload));
 }
 await target.batch(statements);
 const receipt=await target.batch([
  target.prepare('SELECT count(*) n FROM dc_number n JOIN dc_identity i USING(subject) JOIN dc_account a USING(subject) WHERE i.mail_key=n.mail_key AND a.closed_at IS NULL'),
  target.prepare('SELECT count(*) n FROM dc_profile'),target.prepare('SELECT count(*) n FROM dc_save'),target.prepare('PRAGMA foreign_key_check')
 ]);
 check(receipt[0].results[0].n===2&&receipt[1].results[0].n===profiles.length&&receipt[2].results[0].n===old[3].results.length&&receipt[3].results.length===0,503,'closed');
 return {owners:2,profiles:profiles.length,saves:old[3].results.length};
}
