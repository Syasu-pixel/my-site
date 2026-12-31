import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {memberDesk} from '../member-desk.mjs';
import {checkRegistration} from '../pilot/check-registration.mjs';
import {assets,policy} from './build.mjs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin} from './service.mjs';
import {readFileSync} from 'node:fs';
test('rendered registration opens the correct membership section in each language',async()=>{
 const a=assets(),forms=[],pages=[];
 for(const lang of ['ja','en']){
  const root={addEventListener(){},querySelector(){return null}};
  const ctx={memberDesk,location:{pathname:(lang==='en'?'/en':'')+'/mypage/',hash:''},structuredClone,console,
   history:{replaceState(){}},setTimeout(){},clearTimeout(){},window:{addEventListener(){}},
   fetch:async()=>Response.json({error:'login'},{status:401}),
   document:{documentElement:{lang},getElementById:()=>root,addEventListener(){},querySelector:()=>({classList:{add(){}}})}};
  runInNewContext(a['/mypage/data.js']+'\n'+a['/mypage/linked.mjs'].replace(/^import .+$/m,'').replace('perform(startAccount);','globalThis.started=perform(startAccount);'),ctx);
  await ctx.started;forms.push(root.innerHTML);
  pages.push(policy('<section class="policy-card" id="article-comments"></section><li><a href="#article-comments"></a></li>',lang));
 }
 assert.deepEqual(checkRegistration(...forms,...pages),[]);
});
test('normal operator sign-in requires verified operator role and disables writes',async t=>{
 const db=database(':memory:',false),app=service({}),original=globalThis.fetch;
 t.after(()=>{globalThis.fetch=original;db.db.close()});
 db.db.exec(readFileSync(new URL('../pilot/schema.sql',import.meta.url),'utf8'));
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},
 ADMIN_USER_ID:'00000000-1111-2222-3333-444444444444',ADMIN_READ_ENABLED:'1',ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'};
 let admin=false;
 globalThis.fetch=async url=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:env.ADMIN_USER_ID,role:'authenticated',is_anonymous:false});
  assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(admin);
 };
 const call=(method='GET',Authorization='Bearer mock-test-only-token')=>app.fetch(new Request(origin+'/admin/members',{method,headers:{Origin:'https://denkicontrol.com',Authorization}}),env,{});
 assert.equal((await call('GET','')).status,401);
 assert.equal((await call()).status,403);admin=true;
 const res=await call();assert.equal(res.status,200);assert.equal((await res.json()).total,0);
 assert.equal((await call('POST')).status,405);
 assert.equal((await app.fetch(new Request(origin+'/ops/members.html'),env,{})).status,404);
});
