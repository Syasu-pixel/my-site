import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {database,fixture} from './sqlite-test.mjs';
const env=fixture(database());
const origin='https://denkicontrol.com',id='00000000-1111-2222-3333-444444444444';
const call=(method='GET',from=origin,token='Bearer fake-fake-fake-fake')=>worker.fetch(new Request(env.MEMBER_ORIGIN+'/admin/members',{method,headers:{Origin:from,Authorization:token}}),env,{});
const saved=globalThis.fetch;
after(()=>{globalThis.fetch=saved;env.MEMBERS.db.close()});
let user={id,role:'authenticated',is_anonymous:false};
globalThis.fetch=async url=>{if(url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self'))return Response.json(true);
  assert.equal(url,'https://pavitnsnmoaiospswiys.supabase.co/auth/v1/user');return Response.json(user)};
test('closed by default, no cross-origin preview access, no writes',async()=>{
 assert.equal((await call()).status,503);
 assert.equal((await call('GET','https://test.denkicontrol-preview.pages.dev')).status,403);
 assert.equal((await call('POST')).status,405);
 assert.equal((await call('OPTIONS')).status,204);
});
test('no session, wrong user and anonymous session rejected',async()=>{
 Object.assign(env,{ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:id,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'});
 assert.equal((await call('GET',origin,'')).status,401);
 user.id='another';assert.equal((await call()).status,403);
 user.id=id;user.is_anonymous=true;assert.equal((await call()).status,403);
});
test('two owner reservations never count as customers',async()=>{
 user.is_anonymous=false;
 const response=await call();assert.equal(response.status,200);
 assert.match(response.headers.get('cache-control'),/no-store/);
 const body=await response.json();
 assert.equal(body.total,0);assert.equal(body.owners,2);assert.deepEqual(body.people,[]);
 assert.equal(body.queue,null);assert.equal(body.daily,null);
});

test('role removal, unavailable role service and non-boolean verdicts fail closed',async t=>{
 const agent=globalThis.fetch;
 let verdict=false;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  if(url.endsWith('/auth/v1/user'))return agent(url);
  assert.equal(url,'https://pavitnsnmoaiospswiys.supabase.co/rest/v1/rpc/dc_comment_d1_operator_self');
  assert.equal(init.method,'POST');assert.equal(init.body,'{}');assert.equal(init.redirect,'error');
  assert.equal(init.headers.Authorization,'Bearer fake-fake-fake-fake');
  if(verdict===null)throw Error('offline');
  return Response.json(verdict);
 });
 for(const v of [false,'true',[true],null,true,false]){
  verdict=v;
  assert.equal((await call()).status,v===null?503:v===true?200:403);
 }
});
