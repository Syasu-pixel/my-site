// Database-only scheduling, no transport. Never treat a blocked or old source as a new release.
import {qualified} from './qualified-data.mjs';
import {needsUpdate,releaseKey} from './snapshot.mjs';
export async function enqueueSoftware(env,now){
 if(env.SOFTWARE_NOTICES_ENABLED!=='1')return {scanned:0,queued:0};
 const db=env.MEMBERS,s=await db.prepare('SELECT stamp,digest,payload FROM dc_software_snapshot WHERE id=1').first();
 if(!s||s.stamp<now-86400||s.stamp>now+60)return {scanned:0,queued:0};
 const records=JSON.parse(s.payload);
 // Use a bounded page. Resume until complete. Repeated maintenance never duplicates releases.
 const progress=await db.prepare('INSERT INTO dc_software_scan(event_key,created) VALUES(?,?) ON CONFLICT(event_key) DO NOTHING RETURNING event_key').bind(s.digest,now).first();
 const scan=await db.prepare('SELECT cursor,completed FROM dc_software_scan WHERE event_key=?').bind(s.digest).first();
 if(scan.completed)return {scanned:0,queued:0};
 const rows=(await db.prepare(`SELECT p.subject,p.details FROM dc_profile p JOIN dc_account a USING(subject)
 JOIN dc_address d USING(subject) WHERE p.subject>? AND a.closed_at IS NULL AND a.until_at<=? ORDER BY p.subject LIMIT 20`).bind(scan.cursor,now).all()).results;
 let queued=0;
 for(const row of rows){
  const settings=JSON.parse(row.details).software||{};
  for(const [id,item] of Object.entries(settings)){
   const r=records[id];if(!needsUpdate(id,r,item,now))continue;
   const key=releaseKey(r);if(!key)continue;
   const result=await db.prepare(`INSERT INTO dc_software_delivery(subject,product,release_key,version,source,adapter,created)
     SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM dc_profile p JOIN dc_account a USING(subject) JOIN dc_address d USING(subject)
     WHERE p.subject=? AND p.details=? AND a.closed_at IS NULL AND a.until_at<=?)
     AND EXISTS(SELECT 1 FROM dc_software_snapshot WHERE id=1 AND digest=?)
     ON CONFLICT(subject,product,release_key) DO NOTHING RETURNING id`)
    .bind(row.subject,id,key,r.version,r.source,r.adapter,now,row.subject,row.details,now,s.digest).first();
   if(result)queued++;
  }
 }
 const cursor=rows.at(-1)?.subject||scan.cursor;
 await db.prepare('UPDATE dc_software_scan SET cursor=?,completed=? WHERE event_key=? AND cursor=?').bind(cursor,rows.length<20?1:0,s.digest,scan.cursor).run();
 return {scanned:rows.length,queued};
}
export async function eligibleDelivery(db,row,now){
 const current=await db.prepare(`SELECT p.details,d.box,d.lang,s.payload,s.stamp FROM dc_profile p
 JOIN dc_account a USING(subject) JOIN dc_address d USING(subject) CROSS JOIN dc_software_snapshot s
 WHERE p.subject=? AND a.closed_at IS NULL AND a.until_at<=? AND s.id=1`).bind(row.subject,now).first();
 if(!current||current.stamp<now-86400||current.stamp>now+60)return null;
 const record=JSON.parse(current.payload)[row.product];
 if(!needsUpdate(row.product,record,JSON.parse(current.details).software?.[row.product],now)||releaseKey(record)!==row.release_key||record.version!==row.version)return null;
 return {box:current.box,lang:current.lang,name:qualified[row.product].name};
}
