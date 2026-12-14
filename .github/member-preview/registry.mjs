// Private persistence layer only. Do not import this module into a public bundle.
// verifiedPrincipal() must validate a server session on each call. No default
// identity provider, no owner assignment or role escalation in public paths.
const guard = `(SELECT count(*) FROM dc_number WHERE kind IN ('official','personal') AND subject IS NOT NULL)=2
  AND (SELECT count(*) FROM dc_number WHERE kind='founder')=15`;
const one = 'SELECT code FROM dc_number WHERE subject=?1';
const early = `UPDATE dc_number SET subject=?1
   WHERE code=(SELECT min(code) FROM dc_number WHERE kind='founder' AND subject IS NULL)
   AND kind='founder' AND subject IS NULL AND NOT EXISTS (${one}) AND ${guard}`;
const regular = `INSERT INTO dc_number (code,kind,subject)
 SELECT ?2,'regular',?1 WHERE NOT EXISTS (${one}) AND ${guard}
   AND NOT EXISTS (SELECT 1 FROM dc_number WHERE code=?2)
   AND NOT EXISTS (SELECT 1 FROM dc_number WHERE kind='founder' AND subject IS NULL)`;
function randomCode(){
  return Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function registry({db,verifiedPrincipal}){
 async function identity(){
   const principal=await verifiedPrincipal();
   const id=principal?.subject;
   if(principal?.verified!==true || principal.active!==true || typeof id!=='string' || !/^[A-Za-z0-9_-]{16,128}$/.test(id))throw Error('verified session required');
   return id;
 }
 const sql=(statement,...args)=>db.prepare(statement).bind(...args);
 return Object.freeze({
   async saveDisplayName(input){
     const id=await identity();
     if(!input || Object.keys(input).join()!=='name'||typeof input.name!=='string')throw Error('invalid request');
     const name=input.name.trim().normalize('NFC');
     if(!/^[\p{L}\p{M}\p{N}_ー・－-]{1,12}$/u.test(name))throw Error('invalid name');
     // All operations, including the time check, run in one DB transaction.
     const result=await db.batch([
       sql('INSERT INTO dc_profile_name(subject,label) SELECT ?1,?2 WHERE NOT EXISTS(SELECT 1 FROM dc_profile_name WHERE subject=?1)',id,name),
       sql('UPDATE dc_profile_name SET label=?2,changed_at=unixepoch() WHERE subject=?1 AND label<>?2',id,name),
       sql('SELECT label AS name,changed_at+259200 AS nextChange FROM dc_profile_name WHERE subject=?1',id)
     ]);
     return result[2].results[0];
   },
   async enroll(){
     const id=await identity();
     for(let retry=0;retry<6;retry++){
       // Each transaction assigns at most one badge + code. Registration retries
       // for the same subject return the original allocation without consuming a slot.
       const result=await db.batch([
         sql(early,id),sql(regular,id,randomCode()),sql(one,id),
         sql('SELECT '+guard+' AS ready WHERE ?1 IS NOT NULL',id)
       ]);
       if(!result[3].results[0]?.ready)throw Error('enrollment closed');
       const row=result[2].results[0];
       if(row)return row.code;
     }
     throw Error('number unavailable');
   },
   async mine(){
     const id=await identity();
     const results=await db.batch([sql(one,id),sql('SELECT badge FROM dc_badge_view WHERE subject=?1 ORDER BY slot',id)]);
     if(!results[0].results.length)throw Error('not enrolled');
     return {number:results[0].results[0].code,badges:results[1].results.map(row=>row.badge)};
   },
   async setBadges(input){
     const id=await identity();
     if(!input || Object.keys(input).join()!=='badges'||!Array.isArray(input.badges))throw Error('invalid request');
     const selected=[...input.badges];
     if(selected.length>3 || new Set(selected).size!==selected.length ||
        selected.some(b=>typeof b!=='string'||!/^[a-z]{1,24}$/.test(b)))throw Error('invalid selection');
     // An ineligible badge must roll back the full replacement.
     await db.batch([sql('DELETE FROM dc_badge_view WHERE subject=?1',id),
       ...selected.map((b,i)=>sql('INSERT INTO dc_badge_view(subject,slot,badge) VALUES(?1,?2,?3)',id,i+1,b))]);
   }
 });
}
