import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {service,origin} from './service.mjs';
import {database,fixture} from '../sqlite-test.mjs';

test('operator rehearsal requires a single verified non-reserved address and an explicit database gate',async t=>{
 const db=database(':memory:',false),app=service({}),saved=globalThis.fetch,messages=[];
 t.after(()=>{globalThis.fetch=saved;db.db.close()});
 for(const path of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql'])db.db.exec(readFileSync(new URL(path,import.meta.url),'utf8'));
 const target='operator-test@example.invalid';
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0',CHECK_ADDRESS:target};
 globalThis.fetch=async(url,init)=>{
  assert.equal(url,'https://api.resend.com/emails');
  messages.push(JSON.parse(init.body));return Response.json({id:'test'});
 };
 let cookie='';
 async function post(route,body,options=env){
  const pending=[];
  const res=await app.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-DC-Account':'1',Cookie:cookie},body:JSON.stringify(body)}),options,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  if(route==='request'&&res.ok)cookie=res.headers.getSetCookie()[0].split(';')[0];
  return res;
 }
 const request=(email,e)=>post('request',{email,lang:'ja',consent:true},e);
 for(const extra of [{CHECK_ADDRESS:env.OWNER_EMAIL},{PUBLIC_SIGNUP:'1'},{CHECK_ADDRESS:target+',other@example.invalid'}])
  assert.equal((await request(target,{...env,...extra})).status,503);
 assert.equal((await request(target)).status,200);
 db.db.exec('UPDATE dc_gate SET opened=1');
 for(const email of [env.OWNER_EMAIL,'other@example.invalid'])assert.equal((await request(email)).status,200);
 assert.equal(messages.length,0);
 const first=await request(target);
 assert.deepEqual(await first.json(),{accepted:true});
 assert.equal(messages.length,1);
 assert.deepEqual(messages[0].to,[target]);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 const code=messages[0].text.match(/\b[0-9]{8}\b/)[0];
 const verify=await post('verify',{code,device:'shared'});
 assert.equal(verify.status,200);
 assert.equal((await verify.json()).newAccount,true);
 assert.equal(db.db.prepare('SELECT ordinal FROM dc_number').get().ordinal,16);
 db.db.exec('UPDATE dc_gate SET opened=0');
 delete env.CHECK_ADDRESS;
 await request('other@example.invalid');
 assert.equal(messages.length,1);
});
