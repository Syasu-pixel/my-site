import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin} from '../release/service.mjs';
import {ownerStoreSchema} from '../release/owner-store-schema.mjs';
const pub='https://denkicontrol.com';
test('actual Worker routes reject crossing identities and origins; owner reply and exact pending count',async t=>{
 const now=Math.floor(Date.now()/1000),db=database(':memory:',false),owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());
 t.after(()=>{db.db.close();owner.db.close()});
 for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','../release/notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','schema.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 const adminID='12345678-1234-4000-a000-123456789abc',auth='Bearer fixture-owner-session-token';
 const env={...fixture(db),ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:adminID,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fixture_only',
  MEMBER_SUPPORT_ENABLED:'1',ADMIN_SUPPORT_WRITE_ENABLED:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0'};
 let role=true;
 const oldFetch=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  assert.equal(new URL(url).hostname,'pavitnsnmoaiospswiys.supabase.co');
  if(init.headers.Authorization!==auth)return new Response(null,{status:403});
  if(new URL(url).pathname==='/auth/v1/user')return Response.json({id:adminID,is_anonymous:false,role:'authenticated'});
  assert.equal(new URL(url).pathname,'/rest/v1/rpc/dc_comment_d1_operator_self');
  return Response.json(role);
 };
 t.after(()=>{globalThis.fetch=oldFetch;});
 function seed(i,expires=now+900){
  const sub='fixture-'+i,code=(i+16).toString(16).toUpperCase().padStart(10,'0'),token=i.toString(16).padStart(64,'0'),scope='scope-'+i;
  const key=createHmac('sha256',Buffer.from(env.MEMBER_KEY,'utf8')).update(JSON.stringify(['session',token])).digest('hex');
  db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(i+16,code,'regular',sub,sub,'fixture').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(sub,sub,now).run();
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind(key,scope,sub,now,0,expires).run();
  return {sub,code,token,scope};
 }
 const a=seed(1),b=seed(2),expired=seed(3,now-1);
 const worker=service({});
 const handle=(p,o)=>worker.fetch(new Request(origin+p,o),env,{waitUntil:()=>{}});
 const member=(k,route,body,changes={})=>handle('/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Sec-Fetch-Site':'same-origin','Content-Type':'application/json',
  ...(k?{Cookie:'__Host-dcMember='+k.token}:{}),...changes},body:JSON.stringify({scope:k?.scope,...body})});
 const admin=(query='',body,extra={})=>handle('/admin/members/support'+query,{method:body?'POST':'GET',headers:{Origin:pub,Authorization:auth,...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify(body)}:{})});
 const json=async (res,status=200)=>{assert.equal(res.status,status);return res.json()};
 assert.equal((await member(null,'support',{before:null})).status,401);
 assert.equal((await member(expired,'support',{before:null})).status,401);
 assert.equal((await member(a,'support-send',{body:'foreign'},{Origin:'https://example.invalid'})).status,403);
 assert.equal((await member(a,'support-send',{body:'CSRF'},{'X-DC-Account':'0'})).status,403);
 assert.equal((await member(b,'support',{before:null,scope:a.scope})).status,409);
 const msg='<script>alert("fixture")</script>\n& text';
 const mailed=await json(await member(a,'support-send',{body:msg}));
 assert.equal(mailed.messages[0].body,msg);
 assert.deepEqual((await json(await member(b,'support',{before:null}))).messages,[]);
 const memberRead=await member(a,'support',{before:null});assert.match(memberRead.headers.get('cache-control'),/no-store/);
 assert.equal((await admin('?summary=1',null,{Authorization:''})).status,401);
 assert.equal((await admin('?summary=1',null,{Origin:'https://example.invalid'})).status,403);
 assert.equal((await admin('?summary=1',null,{Authorization:'Bearer fixture-other-session-token'})).status,403);
 role=false;assert.equal((await admin('?summary=1')).status,403);role=true;
 const summary=await admin('?summary=1');assert.equal(summary.headers.get('cache-control'),'private, no-store');
 assert.equal(summary.headers.get('vary'),'Origin, Authorization');assert.deepEqual(await json(summary),{pendingCount:1});
 assert.equal((await json(await admin('?view=resolved'))).threads.length,0);
 assert.equal((await json(await admin('?view=pending'))).threads[0].code,a.code);
 assert.equal((await admin('?summary=1&view=latest')).status,400);
 const read=await json(await admin('',{number:a.code,revision:mailed.thread.revision,action:'read',body:''}));
 assert.equal((await json(await admin('?summary=1'))).pendingCount,1);
 const input={number:a.code,revision:read.thread.revision,action:'reply',body:'Private operator reply'};
 const tries=await Promise.all([admin('',input),admin('',input)]);
 assert.deepEqual(tries.map(r=>r.status).sort(),[200,409]);
 const seen=await json(await member(a,'support',{before:null}));assert.equal(seen.messages.length,2);assert.equal(seen.messages[1].body,input.body);
 assert.equal((await json(await admin('?summary=1'))).pendingCount,0);
 const resolved=await json(await admin('',{number:a.code,revision:seen.thread.revision,action:'resolve',body:''}));
 assert.equal(resolved.thread.status,'resolved');
 assert.equal((await json(await admin('?view=resolved'))).threads[0].code,a.code);
 const reopened=await json(await member(a,'support-send',{body:'Another question'}));
 assert.equal(reopened.thread.status,'open');
 for(let i=4;i<=109;i++){
  const x=seed(i);
  db.prepare('INSERT INTO dc_support_thread(subject,changed) VALUES(?,?)').bind(x.sub,now+i).run();
  db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member','fixture',?)").bind(x.sub,now+i).run();
 }
 const capped=await json(await admin('?view=latest'));
 assert.equal(capped.threads.length,100);assert.equal(capped.pendingCount,107);
 assert.equal(capped.threads[0].changed,now+109);
 assert.equal((await json(await admin('?summary=1'))).pendingCount,107);
 // Exact global keyset with two independent owner rows, including equal timestamps
 // and an ordinary thread crossing the first-page boundary.
 for(const [ordinal,code,kind,subject] of [[0,'0000000000','personal','qa-owner0'],[1099511627775,'FFFFFFFFFF','official','qa-ownerF']]){
  owner.db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').run(ordinal,code,kind,subject,subject,'fixture');
  owner.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(subject,subject,now);
  owner.db.prepare('INSERT INTO dc_support_thread(subject,changed) VALUES(?,?)').run(subject,now+9);
  owner.db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member','owner fixture',?)").run(subject,now+9);
 }
 const first=await json(await admin('?view=pending'));assert.equal(first.pendingCount,109);assert.equal(first.threads.length,100);assert.equal(first.hasMore,true);assert.ok(first.next);
 const next=await json(await admin('?view=pending&beforeChanged='+first.next.changed+'&beforeCode='+first.next.code));
 assert.equal(next.pendingCount,109);assert.equal(next.threads.length,9);assert.equal(next.hasMore,false);assert.equal(next.next,null);
 const merged=[...first.threads,...next.threads];assert.equal(new Set(merged.map(t=>t.code)).size,109);assert.ok(merged.some(t=>t.code==='0000000000'));assert.ok(merged.some(t=>t.code==='FFFFFFFFFF'));
 for(let i=1;i<merged.length;i++){const [a,b]=[merged[i-1],merged[i]];assert.ok(a.changed>b.changed||a.changed===b.changed&&a.code<b.code)}
 const search=await json(await admin('?view=pending&q=FFFF'));assert.equal(search.pendingCount,109);assert.deepEqual(search.threads.map(t=>t.code),['FFFFFFFFFF']);assert.equal(search.next,null);
 assert.equal((await admin('?view=pending&beforeChanged=1')).status,400);
 assert.equal((await admin('?view=pending&q=%25')).status,400);
 assert.equal((await admin('?view=pending&beforeChanged=1&beforeCode=FFFFFFFFFF&beforeCode=FFFFFFFFFF')).status,400);
 // Owner-scope fallback/alias/marker/table failure is prohibited for all admin operations.
 for(const [k,v] of [['OWNER_SCOPE_ENABLED','0'],['OWNER_MEMBERS',undefined],['OWNER_MEMBERS',db],['OWNER_MEMBERS',{prepare:db.prepare.bind(db)}],['OWNER_MEMBERS',{prepare(){throw Error('failed store')}}]]){
  const old=env[k];env[k]=v;assert.equal((await admin('?summary=1')).status,503);assert.equal((await admin('?number='+a.code)).status,503);assert.equal((await admin('',{number:a.code,revision:reopened.thread.revision,action:'read',body:''})).status,503);env[k]=old;
 }
 owner.db.exec('DELETE FROM dc_owner_store_marker');assert.equal((await admin('?summary=1')).status,503);owner.db.exec("INSERT INTO dc_owner_store_marker VALUES(1,'owner-v1')");
 // Both message tables must be readable even for summary/detail in the other store.
 for(const store of ['MEMBERS','OWNER_MEMBERS']){
  const real=env[store];env[store]={prepare(sql){if(sql.includes('dc_support_message'))throw Error('message storage unavailable');return real.prepare(sql)},batch:real.batch.bind(real)};
  assert.equal((await admin('?summary=1')).status,503);assert.equal((await admin('?number='+a.code)).status,503);env[store]=real;
 }
 // Member history has exact 50-item pages and no other member messages.
 for(let i=0;i<52;i++)db.db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member',?,?)").run(a.sub,'past-'+i,now);
 const h1=await json(await member(a,'support',{before:null}));assert.equal(h1.messages.length,50);assert.equal(h1.more,true);
 const h2=await json(await member(a,'support',{before:h1.messages[0].id}));assert.equal(h2.more,false);assert.ok(h2.messages.length>0);
 assert.equal(new Set([...h1.messages,...h2.messages].map(m=>m.id)).size,h1.messages.length+h2.messages.length);
 assert.deepEqual((await json(await member(b,'support',{before:h1.messages[0].id}))).messages,[]);
 env.MEMBER_SUPPORT_ENABLED='0';assert.equal((await admin('?summary=1')).status,503);
});
