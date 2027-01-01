import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin,maintenanceCron,backupCron,attachmentCleanupCron} from './service.mjs';
import {sealAddress} from './notice.mjs';
import {weekly} from '../pilot-backup.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';
function create(t){
 const store=database(':memory:',false),db=store.db;
 for(const name of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql'])db.exec(readFileSync(new URL(name,import.meta.url),'utf8'));
 const deleted=[];const env={...fixture(store),RELEASE_VERSION:'member-v1',MEMBER_ORIGIN:origin,NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},MEMBER_APPEARANCE_GC_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:{delete:k=>deleted.push(k)}};
 const old=globalThis.fetch;t.after(()=>{globalThis.fetch=old;db.close()});
 return {db,store,env,deleted};
}
test('maintenance with unset closure mail gate sends no mail and cannot purge even if RETIRE_ENABLED accidentally set',async t=>{
 const {db,env}=create(t),now=Math.floor(Date.now()/1000);
 db.prepare('INSERT INTO dc_number VALUES(1,?,?,?,?,?)').run('0000000001','regular','test-member','mail','member-v1');
 db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('test-member',await sealAddress(env,'test@example.invalid'),'en');
 db.prepare('UPDATE dc_account SET closed_at=?').run(now-2592001);
 env.RETIRE_ENABLED='1';
 globalThis.fetch=()=>{assert.fail('unexpected network')};
 await service({}).scheduled({cron:maintenanceCron,scheduledTime:Date.now()},env);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_account').get().n,1);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_delivery').get().n,1);
});
test('closure provider failure does not prevent independent image cleanup; error contains only stage',async t=>{
 const {db,env,deleted}=create(t),now=Math.floor(Date.now()/1000),key='member-appearance/'+'a'.repeat(32)+'.jpg';
 db.prepare('INSERT INTO dc_delivery(recipient,box,lang,kind,deadline,created) VALUES (?,?,?,?,?,?)').run('test-member',await sealAddress(env,'test@example.invalid'),'en','requested',now+2592000,now);
 db.prepare('INSERT INTO dc_appearance_gc VALUES(?,?)').run(key,now-86401);
 env.MEMBER_CLOSURE_MAIL_ENABLED='1';
 globalThis.fetch=async()=>{throw Error('secret should never appear')};
 await assert.rejects(service({}).scheduled({cron:maintenanceCron,scheduledTime:Date.now()},env),e=>e.message==='maintenance incomplete: closure mail');
 assert.deepEqual(deleted,[key]);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_delivery').get().n,1);
});
test('failed new weekly backup retains previous archive and receipt (no early prune)',async t=>{
 const {db,env}=create(t),now=Math.floor(Date.now()/1000),old=now-91*86400,removed=[];
 const id='progress-v1/'+Math.floor(old/604800)+'.bin';
 db.prepare('INSERT INTO dc_backup VALUES(?,?,?)').run(id,old,29);
 const settings={...env,MODE:'invitation',PILOT_BACKUP_ENABLED:'1',MEMBER_PROGRESS:'1',PRIVATE_PILOT_BACKUPS:{put(){throw Error('mock storage failed')},delete:k=>removed.push(k)}};
 await assert.rejects(weekly(settings,now),/mock storage failed/);
 assert.deepEqual(removed,[]);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_backup').get().n,1);
});
test('retirement is fail-closed on missing required trigger or due contact, even when both flags enabled',async t=>{
 const {db,env}=create(t),now=Math.floor(Date.now()/1000);
 db.prepare('INSERT INTO dc_number VALUES(1,?,?,?,?,?)').run('0000000001','regular','test-member','mail','member-v1');
 db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('test-member',await sealAddress(env,'test@example.invalid'),'en');
 db.prepare('UPDATE dc_account SET closed_at=?').run(now-2592001);
 db.prepare('DELETE FROM dc_delivery').run();
 db.prepare('DELETE FROM dc_address').run();
 env.RETIRE_ENABLED='1';env.MEMBER_CLOSURE_MAIL_ENABLED='1';
 globalThis.fetch=()=>{assert.fail('unexpected network')};
 const tick=()=>service({}).scheduled({cron:maintenanceCron,scheduledTime:Date.now()},env);
 await assert.rejects(tick(),/maintenance incomplete: retirement preflight/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_account').get().n,1);
 db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('test-member',await sealAddress(env,'test@example.invalid'),'en');
 db.exec('DROP TRIGGER dc_complete_notice');
 await assert.rejects(tick(),/maintenance incomplete: retirement preflight/);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dc_account').get().n,1);
});

test('member backup failure still verifies owner backup independently; sanitized failure result',async t=>{const {env}=create(t),owner=create(t),objects=new Map(),keys=[];const bucket={put:async(k,b)=>{keys.push(k);if(k.startsWith('progress-v1/'))throw Error('confidential storage diagnostic');objects.set(k,b);return{}},get:async k=>{const b=objects.get(k);return b&&{size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}},delete:async k=>objects.delete(k)};env.OWNER_SCOPE_ENABLED='1';env.OWNER_MEMBERS=owner.store;env.PRIVATE_PILOT_BACKUPS=bucket;await assert.rejects(service({}).scheduled({cron:backupCron,scheduledTime:Date.now()},env),e=>e.message==='backup incomplete: member backup');assert.equal(keys.length,2);assert(keys[1].startsWith('owner-progress-v1/'));assert.equal(owner.db.prepare('SELECT COUNT(*) AS n FROM dc_backup').get().n,1);});

test('attachment-only cron performs only bounded attachment GC in both stores and preserves legacy maintenance',async t=>{
 const {db,store,env,deleted}=create(t),now=Math.floor(Date.now()/1000),owner=database(':memory:',false);t.after(()=>owner.db.close());
 owner.db.exec(ownerStoreSchema());db.exec(readFileSync(new URL('../support/schema.sql',import.meta.url),'utf8'));
 for(const x of [store,owner])x.db.exec(readFileSync(new URL('../support/attachment-schema.sql',import.meta.url),'utf8'));
 const image='member-appearance/'+'b'.repeat(32)+'.jpg';
 db.prepare('INSERT INTO dc_appearance_gc VALUES(?,?)').run(image,now-86401);
 db.prepare('INSERT INTO dc_number VALUES(1,?,?,?,?,?)').run('0000000001','regular','test-member','mail','member-v1');
 db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('test-member',await sealAddress(env,'test@example.invalid'),'en');
 db.prepare('UPDATE dc_account SET closed_at=?').run(now-2592001);
 const objects=new Set(['support-temp-v1/regular/'+'1'.repeat(32),'support-temp-v1/owner/'+'2'.repeat(32),'member-appearance/'+'3'.repeat(32)]);
 const touches=[],bucket={async list({prefix}){touches.push(['list',prefix]);return {objects:[...objects].filter(key=>key.startsWith(prefix)).map(key=>({key,uploaded:new Date((now-7200)*1000)})),truncated:false}},async delete(key){touches.push(['delete',key]);objects.delete(key)},async head(key){return objects.has(key)?{}:null}};
 Object.assign(env,{OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,MEMBER_SUPPORT_TEMP_BUCKET:bucket,MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'0',MEMBER_CLOSURE_MAIL_ENABLED:'1',RETIRE_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'1',SOFTWARE_NOTICES_ENABLED:'1'});
 globalThis.fetch=()=>assert.fail('unexpected native audit or mail');
 const tick=cron=>service({}).scheduled({cron,scheduledTime:Date.now()},env);
 const before=db.prepare('SELECT count(*) AS n FROM dc_account').get().n;
 await tick(attachmentCleanupCron);assert.deepEqual(touches,[]);
 assert.equal(db.prepare('SELECT last_checked FROM dc_support_temp_sweep').get().last_checked,null);
 env.MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED='1';await assert.rejects(tick('3 * * * *'),/unknown schedule/);assert.deepEqual(touches,[]);
 const queries=[];for(const [scope,target] of [['regular',store],['owner',owner]]){const actual=target.prepare;target.prepare=sql=>{queries.push([scope,sql]);return actual.call(target,sql)};}
 db.prepare("INSERT INTO dc_support_block_audit(subject,action,stamp) VALUES('test-member','block',?)").run(now-100*86400);
 await tick(attachmentCleanupCron);
 for(const [scope,sql] of queries){if(/^\s*(INSERT|UPDATE|DELETE)\b/i.test(sql))assert.match(sql,/^\s*(?:INSERT INTO|UPDATE|DELETE FROM) dc_support_(?:attachment|temp_sweep|orphan_gc)\b/i,scope+': '+sql)}
 assert.equal(db.prepare('SELECT count(*) n FROM dc_support_block_audit').get().n,1);
 assert.deepEqual(touches.map(x=>x[0]),['list','delete','list','delete']);
 assert.equal(objects.size,1);assert.ok(objects.has('member-appearance/'+'3'.repeat(32)));assert.deepEqual(deleted,[]);
 assert.equal(db.prepare('SELECT count(*) AS n FROM dc_account').get().n,before);
 assert.equal(db.prepare('SELECT count(*) AS n FROM dc_delivery').get().n,1);
 for(const x of [store,owner])assert.equal(x.db.prepare('SELECT last_failures FROM dc_support_temp_sweep').get().last_failures,0);
 // Historical maintenance branch still runs image GC, but no attachment query.
 const priorTouches=touches.length;env.MEMBER_CLOSURE_MAIL_ENABLED='0';env.RETIRE_ENABLED='0';env.SOFTWARE_NATIVE_AUDIT_ENABLED='0';env.SOFTWARE_NOTICES_ENABLED='0';
 await tick(maintenanceCron);assert.deepEqual(deleted,[image]);assert.equal(touches.length,priorTouches);
});
