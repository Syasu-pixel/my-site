import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {attachNotices} from './notice-rehearsal.mjs';

for (const lang of ['ja','en']) test(lang+' closure notices serialize, retry and respect rollback',async t=>{
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec('CREATE TABLE dc_account(closed_at INTEGER); INSERT INTO dc_account VALUES(NULL)');
 const send=attachNotices(db,lang), events=[];
 const sink=async e=>{events.push(e);return true};
 db.exec('BEGIN; UPDATE dc_account SET closed_at=1');
 assert.equal(await send(sink),false);
 db.exec('ROLLBACK');
 assert.equal(await send(sink),true);
 assert.equal(events.length,0);
 db.exec('UPDATE dc_account SET closed_at=100');
 const first=send(async e=>{
  await sink(e);
  db.exec('UPDATE dc_account SET closed_at=NULL');
  return true;
 });
 assert.equal(await send(sink),false);
 assert.equal(await first,false);
 assert.equal(events.length,1);
 let failed;
 await assert.rejects(send(async e=>{failed=e.id;throw Error('offline')}),/offline/);
 assert.equal(await send(sink),true);
 assert.equal(events[1].id,failed);
 db.exec('UPDATE dc_account SET closed_at=101; DELETE FROM dc_account');
 assert.equal(await send(sink),true);
 assert.deepEqual(events.map(e=>e.kind),['requested','cancelled','requested','purged']);
 assert.equal(new Set(events.map(e=>e.id)).size,4);
});
