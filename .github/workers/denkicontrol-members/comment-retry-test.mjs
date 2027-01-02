import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import {ownerStoreSchema} from './release/owner-store-schema.mjs';
import {service,origin,commentDeliveryCron} from './release/service.mjs';
import {commentRetryReady} from './comment-authoritative.mjs';
const read=n=>readFileSync(new URL('./'+n,import.meta.url),'utf8');
const envFor=(db,owners)=>({...fixture(db),RELEASE_VERSION:'member-v1',MEMBER_ORIGIN:origin,NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owners,MEMBER_COMMENT_BRIDGE_ENABLED:'0',MEMBER_COMMENT_RETRY_ENABLED:'0',MEMBER_COMMENT_AUTHORITATIVE_READY:'1',MEMBER_COMMENT_RETIRE_READY:'1',MEMBER_COMMENT_WIRE_KEY:'a'.repeat(64),MEMBER_COMMENT_ACTOR_KEY:'b'.repeat(64),MEMBER_COMMENT_RETIRE_KEY:'c'.repeat(64),MEMBER_COMMENT_ADMISSION_KEY:'e'.repeat(64),MEMBER_CLOSURE_MAIL_ENABLED:'1',RETIRE_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'1',SOFTWARE_NOTICES_ENABLED:'1',MEMBER_APPEARANCE_GC_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:{delete(){assert.fail('image cleanup outside scope')}},MEMBER_SUPPORT_TEMP_CLEANUP_ENABLED:'1',MEMBER_SUPPORT_TEMP_BUCKET:{list(){assert.fail('attachment cleanup outside scope')}}});
test('dedicated comment retry cron proves own-store liveness and does not run mail, closure, images, audit, backup or attachment jobs',async t=>{
 const regular=database(':memory:',false),owner=database(':memory:',false);
 t.after(()=>{regular.db.close();owner.db.close()});
 regular.db.exec(read('pilot/schema.sql'));owner.db.exec(ownerStoreSchema());
 for(const db of [regular,owner])db.db.exec(read('comment-admission-schema.sql'));
 const oldFetch=globalThis.fetch;globalThis.fetch=()=>assert.fail('unexpected external request');t.after(()=>globalThis.fetch=oldFetch);
 const env=envFor(regular,owner),tick=()=>service({}).scheduled({cron:commentDeliveryCron,scheduledTime:Date.now()},env);
 const queries=[];for(const [scope,db] of [['regular',regular],['owner',owner]]){
  const actual=db.prepare;db.prepare=sql=>{queries.push([scope,sql]);return actual.call(db,sql)};
 }
 await tick();assert.deepEqual(queries,[]);assert.equal(await commentRetryReady(regular,env),false);
 env.MEMBER_COMMENT_RETRY_ENABLED='1';assert.equal(await commentRetryReady(regular,env),false);
 queries.length=0;await tick();
 assert(await commentRetryReady(regular,env));assert(await commentRetryReady(owner,env));
 for(const [scope,sql] of queries.filter(([,s])=>/^\s*(INSERT|UPDATE|DELETE)\b/i.test(s)))assert.match(sql,/^\s*UPDATE dc_member_comment_(?:delivery_sweep_v1|admission_v3)\b/i,scope);
 regular.db.exec('UPDATE dc_member_comment_delivery_sweep_v1 SET checked_at=unixepoch()-1801');assert.equal(await commentRetryReady(regular,env),false);assert(await commentRetryReady(owner,env));
 regular.db.exec('UPDATE dc_member_comment_delivery_sweep_v1 SET checked_at=unixepoch()+10');assert.equal(await commentRetryReady(regular,env),false);
 regular.db.exec('UPDATE dc_member_comment_delivery_sweep_v1 SET checked_at=unixepoch(),failures=1');assert.equal(await commentRetryReady(regular,env),false);
 env.MEMBER_COMMENT_AUTHORITATIVE_READY='0';assert.equal(await commentRetryReady(owner,env),false);await assert.rejects(tick(),/comment retry incomplete: member, owner/);
 env.MEMBER_COMMENT_AUTHORITATIVE_READY='1';env.OWNER_MEMBERS=regular;await assert.rejects(tick(),/comment retry configuration/);
});
