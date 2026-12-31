import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin} from './service.mjs';
function setup(t){
 const db=database(':memory:',false),app=service({}),msgs=[],before=globalThis.fetch;
 for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 db.db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY CHECK(length(id)=32 AND id NOT GLOB '*[^0-9a-f]*'), consumed_at INTEGER NOT NULL) STRICT");
 const now=Math.floor(Date.now()/1000),target='test@example.invalid',invite={email:target,id:'b'.repeat(32),start:now-5,end:now+600};
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0',OWNER_CHECK_INVITE:JSON.stringify(invite)};
 globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');const body=JSON.parse(init.body);assert.deepEqual(body.to,[target]);msgs.push(body);return Response.json({id:'synthetic'})};
 t.after(()=>{globalThis.fetch=before;db.db.close()});
 function client(ip='192.0.2.1'){
  const jar={};async function call(route,body,patch={}){const pending=[];const res=await app.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-DC-Account':'1',...(ip?{'CF-Connecting-IP':ip}:{}),Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),{...env,...patch},{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const v of res.headers.getSetCookie()){const [k,val]=v.split(';')[0].split('=');if(val)jar[k]=val;else delete jar[k]}return {status:res.status,result:await res.json()}}
  return {call,request:(email=target,patch={},more={})=>call('request',{email,lang:'ja',consent:true,...more},patch),verify:code=>call('verify',{code,device:'shared'})};
 }
 const count=table=>db.db.prepare('SELECT count(*) n FROM '+table).get().n;
 return {env,invite,target,client,msgs,count,db};
}
test('deployed one-use owner invite retained: only exact mailbox, closed gate, same time window, atomic receipt',async t=>{
 const {env,invite,target,client,msgs,count,db}=setup(t);
 await client().request('other@example.invalid');await client('').request();await client('2a06:98c0:3600::103').request();await client().request(target,{}, {purpose:'recovery'});
 await client().request(target,{OWNER_CHECK_INVITE:JSON.stringify({...invite,end:invite.start+1})});
 await client().request(target,{OWNER_CHECK_INVITE:JSON.stringify({...invite,end:invite.start+1801})});
 await client().request(target,{OWNER_CHECK_INVITE:JSON.stringify({...invite,email:env.OWNER_EMAIL})});
 assert.equal(msgs.length,0);assert.equal(count('dc_number'),0);
 const c=client();assert.equal((await c.request()).status,200);assert.equal(msgs.length,1);assert.equal(count('dc_number'),0);
 const code=msgs[0].text.match(/\b[0-9]{8}\b/)[0];const accepted=await c.verify(code);assert.equal(accepted.status,200);assert.equal(accepted.result.newAccount,true);
 assert.equal(count('dc_number'),1);assert.equal(count('dc_owner_check_receipt'),1);assert.equal(db.db.prepare('SELECT id FROM dc_owner_check_receipt').get().id,invite.id);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate WHERE id=1').get().opened,0);assert.equal((await c.verify(code)).status,401);
});
test('already consumed invite with no account and open gate both fail closed',async t=>{
 const {invite,client,msgs,count,db}=setup(t);
 db.db.exec('UPDATE dc_gate SET opened=1');await client().request();assert.equal(msgs.length,0);
 db.db.exec('UPDATE dc_gate SET opened=0');db.db.prepare('INSERT INTO dc_owner_check_receipt VALUES(?,unixepoch())').run(invite.id);
 await client().request();assert.equal(msgs.length,0);assert.equal(count('dc_number'),0);
});
test('one-use invitation is rechecked in the atomic challenge insert after preflight',async t=>{
 const {invite,client,msgs,count,db}=setup(t),prepare=db.prepare.bind(db);
 let intercepted=false;
 db.prepare=(sql)=>{
  if(!intercepted&&sql.startsWith('INSERT INTO dc_challenge(')){
   intercepted=true;
   db.db.prepare('INSERT INTO dc_owner_check_receipt VALUES(?,unixepoch())').run(invite.id);
  }
  return prepare(sql);
 };
 await client().request();
 assert.equal(intercepted,true);assert.equal(msgs.length,0);assert.equal(count('dc_challenge'),0);assert.equal(count('dc_pending_address'),0);assert.equal(count('dc_number'),0);
});
