import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import worker from '../worker.mjs';
import {latestRecovery} from '../pilot-backup.mjs';
import {drill} from './recovery-drill.mjs';

test('scheduled profile backups: local D1 and R2, boundaries, rotation and recovery',async t=>{
 const mf=new Miniflare(convertV4MiniflareOptions({cf:false,modules:true,script:'export default {fetch(){return new Response(null)}}',
  compatibilityDate:'2026-11-01',d1Databases:['MEMBERS'],r2Buckets:['PRIVATE_PILOT_BACKUPS']}));
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('MEMBERS'),bucket=await mf.getR2Bucket('PRIVATE_PILOT_BACKUPS');
 const schema=readFileSync(new URL('schema.sql',import.meta.url),'utf8').replace(/^--.*$/gm,'').trim();
 await db.batch(schema.split(/;\s*\n(?=CREATE|INSERT|SELECT)/).map(s=>db.prepare(s.trim())));
 await db.batch([
  db.prepare("INSERT INTO dc_number VALUES(16,'0000000010','regular','test','key','test')"),
  db.prepare("INSERT INTO dc_identity VALUES('test','key',1)"),
  db.prepare("INSERT INTO dc_profile(subject,details) VALUES('test','{}')")
 ]);
 const env={MODE:'invitation',MEMBERS:db,PRIVATE_PILOT_BACKUPS:bucket,MEMBER_KEY:'b'.repeat(64),PILOT_BACKUP_KEY:'a'.repeat(64)};
 const start=1800000000,week=604800;
 t.mock.timers.enable({apis:['Date'],now:start*1000});
 const run=async time=>{
  t.mock.timers.setTime((time+(time===start?8:0))*1000);
  await worker.scheduled({scheduledTime:time*1000},env);
 };
 await run(start);
 assert.equal((await bucket.list()).objects.length,0);
 env.PILOT_BACKUP_ENABLED='1';
 for(let i=0;i<=12;i++){
  const stamp=start+i*week,name='test'+i;
  await db.prepare('UPDATE dc_profile SET details=?').bind(JSON.stringify({name,normalized:'test',photo:''})).run();
  await run(stamp);
  assert.equal((await db.prepare("SELECT max(stamp) AS stamp FROM dc_backup").first()).stamp,stamp);
  await run(stamp+week-1);
  const rows=(await db.prepare('SELECT * FROM dc_backup ORDER BY stamp').all()).results;
  assert.equal(rows.length,Math.min(i+1,12));
  assert.equal(rows.at(-1).stamp,stamp);
  const objects=(await bucket.list()).objects;
  assert.deepEqual(objects.map(o=>o.key).sort(),rows.map(r=>r.id).sort());
  const copy=await latestRecovery(env,stamp+week-1);
  assert.deepEqual(JSON.parse(copy.profiles[0].details),{name});
  assert.deepEqual(await drill(env,stamp+week-1),{stamp,verified:1});
 }
 assert.equal((await db.prepare('SELECT opened FROM dc_gate').first()).opened,0);
});
