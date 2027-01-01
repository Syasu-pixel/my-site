// Include scheduler regression cases in the existing formal acceptance entry.
import './schedule-safety-test.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin,backupCron,maintenanceCron} from './service.mjs';
import {latestRecovery} from '../pilot-backup.mjs';
import {dispatch} from './notice.mjs';
for(const lang of ['ja','en'])test(lang+' ordinary signup, verified notices, cancellation, scores, expiry and recovery',async t=>{
 const store=database(':memory:',false),db=store.db,files=new Map(),mail=[],site=service({});
 const env={...fixture(store),MEMBER_CLOSURE_MAIL_ENABLED:'1',RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),
 PRIVATE_PILOT_BACKUPS:{put(id,data){assert.match(id,/^progress-v1/);files.set(id,data)},get(id){let b=files.get(id);return {size:b.length,arrayBuffer:()=>b.buffer}},delete:id=>files.delete(id)}};
 const saved=globalThis.fetch;
 t.after(()=>{db.close();globalThis.fetch=saved});
 globalThis.fetch=async(url,init)=>{
  assert.equal(url,'https://api.resend.com/emails');
  mail.push(JSON.parse(init.body));return Response.json({id:'mock'});
 };
 for(const path of ['../pilot/schema','../pilot/leaderboard','notifications','../appearance-schema'])db.exec(readFileSync(new URL(path+'.sql',import.meta.url),'utf8'));
 const sql=s=>db.exec(s),one=s=>db.prepare(s).get();
 const jar={};
 async function call(path,data){
  const pending=[];
  const res=await site.fetch(new Request(origin+'/member-api/'+path,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(pair=>pair.join('=')).join('; ')},body:JSON.stringify(data)}),env,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  for(const line of res.headers.getSetCookie()){const [k,v]=line.split(';')[0].split('=');jar[k]=v}
  const body=await res.json();assert.equal(res.status,200,path+JSON.stringify(body.error));return body;
 }
 const start=Date.now(),now=Math.floor(start/1000);
 db.function('unixepoch',()=>Math.floor(Date.now()/1000));
 const email='member@example.invalid';
 const ask=()=>call('request',{email,lang,consent:true});
 await ask();assert.equal(mail.length,0);
 env.PUBLIC_SIGNUP='1';await ask();assert.equal(mail.length,0);
 sql('UPDATE dc_gate SET opened=1');await ask();assert.equal(mail.length,1);
 const {scope}=await call('verify',{code:mail[0].text.match(/[0-9]{8}/)[0],device:'shared'});
 assert.equal(one('SELECT terms FROM dc_number').terms,'member-v1');
 assert.ok(!one('SELECT box FROM dc_address').box.includes(email));
 assert.equal(one('SELECT count(*) n FROM dc_pending_address').n,0);
 sql(`INSERT INTO dc_profile(subject,details) SELECT subject,'{"name":"Test","photo":"private"}' FROM dc_account;
 INSERT INTO dc_save SELECT subject,'test',1,1,1,'{}' FROM dc_account;
 INSERT INTO dc_best SELECT 'board',subject,37,100 FROM dc_account;`);
 const run=cron=>site.scheduled({cron,scheduledTime:start},env);
 await run(backupCron);
 const restore=()=>latestRecovery({...env,MODE:'invitation',MEMBER_PROGRESS:'1',PILOT_BACKUP_ENABLED:'1'},now);
 const copy=await restore();
 assert.equal(copy.saves.length,1);assert.equal(copy.bests[0].score,37);
 assert.ok(!JSON.stringify(copy).includes('private'));
 const current=scope||(await call('me',{})).scope;
 await call('close',{scope:current});
 assert.equal((await restore()).bests.length,0);
 let id;
 await assert.rejects(dispatch({...env,MEMBER_ORIGIN:origin},now,async(u,i)=>{id=i.headers['Idempotency-Key'];return new Response('',{status:503})}));
 await dispatch({...env,MEMBER_ORIGIN:origin},now+601,async(u,i)=>{assert.equal(i.headers['Idempotency-Key'],id);return fetch(u,i)});
 await call('restore',{scope:current});
 await run(maintenanceCron);
 assert.equal((await restore()).saves.length,1);
 await call('close',{scope:current});await run(maintenanceCron);
 const deadline=one('SELECT closed_at FROM dc_account').closed_at+2592000;
 t.mock.timers.enable({apis:['Date'],now:deadline*1000-1000});
 const tick=()=>site.scheduled({cron:maintenanceCron,scheduledTime:Date.now()},env);
 env.RETIRE_ENABLED='1';await tick();assert.ok(one('SELECT subject FROM dc_account'));
 t.mock.timers.tick(1000);await tick();await tick();
 for(const table of ['account','identity','session','address','save','best','profile','delivery'])assert.equal(one('SELECT count(*) n FROM dc_'+table).n,0,table);
 assert.equal(mail.length,5);
 assert.match(mail.at(-1).text,lang==='ja'?/完了/:/was closed/);
 assert.ok(mail.every(m=>m.to[0]===email));
 assert.equal((await restore()).profiles.length,0);
});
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
 assert.equal(db.db.prepare('SELECT ordinal FROM dc_number').get().ordinal,1);
 db.db.exec('UPDATE dc_gate SET opened=0');
 delete env.CHECK_ADDRESS;
 await request('other@example.invalid');
 assert.equal(messages.length,1);
});
