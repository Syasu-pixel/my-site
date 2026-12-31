import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {database,fixture} from '../sqlite-test.mjs';import {service,origin} from './service.mjs';import {collectAppearance} from '../appearance-service.mjs';
const migration=readFileSync(new URL('./migrations/reset-two-test-members.sql',import.meta.url),'utf8');
const sqlfile=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function setup(t){
 const store=database(':memory:',false),db=store.db;
 db.exec(sqlfile('../pilot/schema.sql').replace('ordinal BETWEEN 1 AND 1099511627774','ordinal BETWEEN 16 AND 1099511627774'));
 for(const p of ['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.exec(sqlfile(p));
 db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY CHECK(length(id)=32 AND id NOT GLOB '*[^0-9a-f]*'), consumed_at INTEGER NOT NULL) STRICT");
 t.after(()=>db.close());const add=(n)=>{const sub='synthetic-qa-'+n,mail='qa-mail-'+n;db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,'member-v1')").run(n,n,sub,mail);db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(sub,mail);db.prepare("INSERT INTO dc_profile(subject,details) VALUES(?,'{\"name\":\"QA\",\"photo\":\"\"}')").run(sub);db.prepare("INSERT INTO dc_address VALUES(?,'synthetic-box','ja')").run(sub);db.prepare("INSERT INTO dc_session VALUES(?,?,?,1,0,2000000000)").run('session-'+n,'scope-'+n,sub);db.prepare("INSERT INTO dc_save VALUES(?,'test',1,1,1,'{}')").run(sub);db.prepare("INSERT INTO dc_support_thread(subject,changed) VALUES(?,1)").run(sub);db.prepare("INSERT INTO dc_support_message(subject,sender,body,created) VALUES(?,'member','qa',1)").run(sub);db.prepare("INSERT INTO dc_software_owner_test(id,subject,product,version,created,status) VALUES(?,?,'softvt','2.36',1,'unsubscribed')").run('test-'+n,sub);db.prepare("INSERT INTO dc_appearance VALUES(?,1,?,? ,1)").run(sub,JSON.stringify({key:'member-appearance/qa-'+n+'.jpg'}),JSON.stringify('blue'));};
 add(16);add(17);
 db.exec("INSERT INTO dc_software_snapshot VALUES(1,1,'snapshot','{}'); INSERT INTO dc_meter VALUES('2026-12-31',4,0,0,4);");
 const run=()=>{db.exec('BEGIN');try{db.exec(migration);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e;}};
 const count=table=>db.prepare('SELECT count(*) n FROM '+table).get().n;
 return {store,db,add,run,count};
}
test('exact two QA records removed atomically; foreign keys, nonmember metrics and audit snapshot preserved, no lifecycle email',t=>{
 const {db,run,count}=setup(t);run();
 for(const tbl of ['dc_number','dc_account','dc_identity','dc_profile','dc_address','dc_session','dc_save','dc_support_thread','dc_support_message','dc_software_owner_test','dc_appearance','dc_delivery'])assert.equal(count(tbl),0,tbl);
 assert.equal(count('dc_appearance_gc'),2);assert.equal(count('dc_software_snapshot'),1);assert.equal(count('dc_meter'),1);assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined);
 assert.equal(db.prepare('SELECT opened FROM dc_gate').get().opened,0);
 assert.throws(()=>db.exec("INSERT INTO dc_number VALUES(0,'0000000000','regular','bad','bad','member-v1')"));
 assert.throws(()=>db.exec("INSERT INTO dc_number VALUES(1099511627775,'FFFFFFFFFF','regular','bad','bad','member-v1')"));
 assert.throws(run);assert.equal(count('dc_number'),0);
});
test('abort with third user, open gate, missing QA record, or existing backup, retain all data and triggers',t=>{
 const scenarios=[
  ({add})=>add(18),({db})=>db.exec('UPDATE dc_gate SET opened=1'),({db})=>db.exec("INSERT INTO dc_backup VALUES('old',1,1)"),({db})=>db.exec("UPDATE dc_number SET mail_key=NULL WHERE ordinal=17")
 ];
 for(const mutate of scenarios){const x=setup(t);mutate(x);const before=x.count('dc_number');assert.throws(x.run);assert.equal(x.count('dc_number'),before);assert.equal(x.count('dc_account'),before);assert.equal(x.count('dc_delivery'),0);assert.equal(x.db.prepare("SELECT count(*) n FROM sqlite_schema WHERE type='trigger' AND name IN('dc_request_notice','dc_complete_notice','create_account')").get().n,3);}
});
test('real service entry mock mail: after reset first two ordinary registrations 1/2; re-login preserves 1; owner mailbox not enrolled as ordinary',async t=>{
 const {store,db,run,count}=setup(t);run();const old=globalThis.fetch,messages=[];t.after(()=>{globalThis.fetch=old});
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');messages.push(JSON.parse(opts.body));return Response.json({id:'synthetic'})};
 const env={...fixture(store),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1'};
 const svc=service({});
 function client(){const jar={};return async(route,body)=>{const pending=[];const r=await svc.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}
 async function login(mail,expected){db.exec('DELETE FROM dc_limit');const c=client(),n=messages.length;assert.equal((await c('request',{email:mail,lang:'ja',consent:true})).status,200);assert.equal(messages.length,n+1);assert.equal((await c('verify',{code:messages.at(-1).text.match(/\b[0-9]{8}\b/)[0],device:'shared'})).status,200);const me=await c('me',{});assert.equal(me.status,200);assert.equal(me.body.number,expected);return c}
 const stopped=client();await stopped('request',{email:'user1@example.invalid',lang:'ja',consent:true});assert.equal(messages.length,0);
 db.exec('UPDATE dc_gate SET opened=1');
 await login('user1@example.invalid','0000000001');await login('user2@example.invalid','0000000002');await login('user1@example.invalid','0000000001');
 const owner=client();db.exec('DELETE FROM dc_limit');await owner('request',{email:env.OWNER_EMAIL,lang:'ja',consent:true});assert.equal(messages.length,3);assert.equal(count('dc_number'),2);assert.equal(count('dc_delivery'),0);
});
