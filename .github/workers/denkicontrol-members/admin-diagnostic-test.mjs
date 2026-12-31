import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import {service,origin} from './release/service.mjs';

test('production-only diagnostic is fixed-stage, authentication unchanged, no data in logging',async t=>{
 const db=database(':memory:',false);t.after(()=>db.db.close());
 db.db.exec(readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8'));
 const env={...fixture(db),MEMBER_ORIGIN:origin,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},ADMIN_USER_ID:'00000000-1111-2222-3333-444444444444',ADMIN_READ_ENABLED:'1',ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'};
 const app=service({}),original=globalThis.fetch,logs=[];t.after(()=>globalThis.fetch=original);t.mock.method(console,'warn',(...args)=>logs.push(args));
 let fetchPhase='ok';globalThis.fetch=async url=>{
  if(url.endsWith('/auth/v1/user')){if(fetchPhase==='identity')throw Error('must-not-log-sensitive-string');return Response.json({id:env.ADMIN_USER_ID,role:'authenticated',is_anonymous:false})}
  if(fetchPhase==='role')throw Error('must-not-log-sensitive-string');if(fetchPhase==='denied')return Response.json(false);return Response.json(true);
 };
 const call=(over={},method='GET',token='Bearer mock-test-only-token')=>app.fetch(new Request(origin+'/admin/members',{method,headers:{Origin:'https://denkicontrol.com',Authorization:token}}),{...env,...over},{});
 async function check(over,expected,code,stage){logs.length=0;const r=await call(over);assert.equal(r.status,expected);assert.deepEqual(await r.json(),{error:code});assert.deepEqual(logs,stage?[['dc-admin-read-failure',stage]]:[]);}
 await check({ADMIN_READ_ENABLED:'0'},503,'closed',null);
 await check({ADMIN_USER_ID:'INVALID'},503,'closed','user-id-config');
 await check({ADMIN_PUBLISHABLE_KEY:'bad'},503,'closed','publishable-key-config');
 fetchPhase='identity';await check({},503,'unavailable','identity-fetch');
 fetchPhase='role';await check({},503,'unavailable','role-fetch');
 fetchPhase='denied';await check({},403,'access',null);
 fetchPhase='ok';await check({MEMBERS:{prepare(){throw Error('private data must not escape')}}},503,'unavailable','member-data-query');
 let calls=0;const wrapped={prepare:db.prepare,batch(x){if(++calls===2)throw Error('private error');return db.batch(x)}};
 await check({MEMBERS:wrapped},503,'unavailable','member-operations-query');
 logs.length=0;const success=await call();assert.equal(success.status,200);assert.equal((await success.json()).total,0);assert.deepEqual(logs,[]);
 assert.equal((await call({},'POST')).status,405);assert.deepEqual(logs,[]);
 assert.equal((await call({},'GET','')).status,401);assert.deepEqual(logs,[]);
});
