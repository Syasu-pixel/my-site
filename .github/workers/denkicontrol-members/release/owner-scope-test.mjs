import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';import {service,origin,mirrorOwnerSnapshot} from './service.mjs';
import {ownerStoreSchema} from './owner-store-schema.mjs';
import {migrateOwners,ownerMigrationReadiness} from './owner-store-migrate.mjs';
import {tokenFor,unsubscribe} from '../software-notices/dispatch.mjs';
import {memberOperations} from '../admin-members.mjs';
const legacyMail=env=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(['mail',env.OWNER_EMAIL])).digest('hex');
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function setup(t){
 const primary=database(':memory:',false),owner=database(':memory:',false),schema=file('../pilot/schema.sql');
 const special=schema.replace("ordinal BETWEEN 1 AND 1099511627774","ordinal IN(0,1099511627775)").replace("kind TEXT NOT NULL CHECK(kind='regular')","kind TEXT NOT NULL CHECK((ordinal=0 AND kind='personal') OR (ordinal=1099511627775 AND kind='official'))");
 assert.notEqual(schema,special);
 owner.db.exec(ownerStoreSchema());
 for(const [store,sql] of [[primary,schema]]) {
  store.db.exec(sql);
  for(const p of ['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])store.db.exec(file(p));
  store.db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT");
 }
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner};
 const h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex');
 for(const [n,kind,key] of [[0,'personal',h('mail',env.OWNER_EMAIL)],[1099511627775,'official',h('owner-mail','official',env.OWNER_EMAIL)]]){
  const subject='synthetic-'+kind;
  owner.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),?,?,?,'member-v1')").run(n,n,kind,subject,key);
  owner.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,key);
 }
 primary.db.exec('UPDATE dc_gate SET opened=1');
 const messages=[],old=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');messages.push(JSON.parse(opts.body));return Response.json({id:'synthetic'})};
 t.after(()=>{globalThis.fetch=old;primary.db.close();owner.db.close()});
 const svc=service({});
 function client(){const jar={};return {jar,call:async(route,body={})=>{const pending=[];const r=await svc.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}}
 async function login(c,mail,expected){primary.db.exec('DELETE FROM dc_limit');owner.db.exec('DELETE FROM dc_limit');const n=messages.length;assert.equal((await c.call('request',{email:mail,lang:'ja',consent:true})).status,200);assert.equal(messages.length,n+1);assert.equal((await c.call('verify',{code:messages.at(-1).text.match(/\b[0-9]{8}\b/)[0],device:'shared'})).status,200);const me=await c.call('me');assert.equal(me.status,200);assert.equal(me.body.number,expected);return me.body}
 return {primary,owner,env,client,login,messages};
}
test('owner OTP defaults to zero, switches to F and back; external regular ID remains 1 and cannot switch',async t=>{
 const {primary,owner,env,client,login}=setup(t);
 const regular=client(),r=await login(regular,'user@example.invalid','0000000001');
 assert.equal((await regular.call('switch',{scope:r.scope})).status,403);
 const c=client(),p=await login(c,env.OWNER_EMAIL,'0000000000');
 const old=c.jar['__Host-dcOwner'];assert.ok(old);
 assert.equal((await c.call('switch',{scope:p.scope})).status,200);
 const f=(await c.call('me')).body;assert.equal(f.number,'FFFFFFFFFF');assert.notEqual(f.scope,p.scope);
 assert.equal((await c.call('switch',{scope:p.scope})).status,409);
 const forged=client();forged.jar['__Host-dcOwner']=old;assert.equal((await forged.call('me')).status,401);
 assert.equal((await c.call('switch',{scope:f.scope})).status,200);
 assert.equal((await c.call('me')).body.number,'0000000000');
 assert.equal((await regular.call('me')).body.number,'0000000001');
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 assert.equal((await c.call('close',{scope:(await c.call('me')).body.scope})).status,403);
});
test('owner profiles are separated, persisted, and logout everywhere invalidates both; tampered session cannot enter owner',async t=>{
 const {primary,owner,env,client,login}=setup(t);
 const person=client(),p=await login(person,env.OWNER_EMAIL,'0000000000');
 const fields=name=>({name,icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[]});
 assert.equal((await person.call('profile',{scope:p.scope,revision:p.revision,profile:fields('PersonalQA')})).status,200);
 assert.equal((await person.call('switch',{scope:p.scope})).status,200);
 const official=(await person.call('me')).body;
 assert.equal(official.profile.name,'');
 assert.equal((await person.call('profile',{scope:official.scope,revision:official.revision,profile:fields('OfficialQA')})).status,200);
 assert.equal((await person.call('switch',{scope:official.scope})).status,200);
 assert.equal((await person.call('me')).body.profile.name,'PersonalQA');
 const second=client(),p2=await login(second,env.OWNER_EMAIL,'0000000000');
 assert.equal(p2.profile.name,'PersonalQA');
 await second.call('switch',{scope:p2.scope});
 assert.equal((await second.call('me')).body.profile.name,'OfficialQA');
 const other=client(),r=await login(other,'regular@example.invalid','0000000001');
 const tamper=client();tamper.jar['__Host-dcOwner']=other.jar['__Host-dcMember'];
 assert.equal((await tamper.call('me')).status,401);
 assert.equal((await second.call('logout-all',{scope:(await second.call('me')).body.scope})).status,200);
 assert.equal((await person.call('me')).status,401);
 assert.equal((await second.call('me')).status,401);
 assert.equal((await other.call('me')).body.number,r.number);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});
test('no owner enrollment with alias, bad code, recovery or closed public intake; exact owner remains private',async t=>{
 const {primary,owner,env,client,login,messages}=setup(t);
 primary.db.exec('UPDATE dc_gate SET opened=0');
 const c=client();await c.call('request',{email:'owner+test@example.invalid',lang:'ja',consent:true});assert.equal(messages.length,0);
 await c.call('request',{email:env.OWNER_EMAIL,lang:'ja',consent:true,purpose:'recovery'});assert.equal(messages.length,0);
 await c.call('request',{email:env.OWNER_EMAIL,lang:'ja',consent:true});assert.equal(messages.length,1);
 const real=messages.at(-1).text.match(/\b[0-9]{8}\b/)[0],bad=real==='00000000'?'11111111':'00000000';
 assert.equal((await c.call('verify',{code:bad,device:'shared'})).status,401);
 assert.equal((await c.call('me')).status,401);
 assert.equal((await c.call('verify',{code:real,device:'shared'})).status,200);
 assert.equal((await c.call('me')).body.number,'0000000000');
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});
test('isolated legacy migration keeps both original verified owner subjects, profile and save; public number one unaffected',async t=>{
 const legacy=database(),target=database(':memory:',false),primary=database(':memory:',false);
 t.after(()=>[legacy,target,primary].forEach(s=>s.db.close()));
 target.db.exec(ownerStoreSchema());primary.db.exec(file('../pilot/schema.sql'));
 const originals=legacy.db.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all();
 const fields=name=>({name,icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]});
 for(const r of originals){
  legacy.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(r.subject,legacyMail(fixture(primary)));
  legacy.db.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(r.subject,JSON.stringify(fields(r.kind==='personal'?'PersonalOld':'電気コントロール')));
 }
 legacy.db.prepare("INSERT INTO dc_save VALUES(?,'shiwake-line',1,1,1,'{}')").run(originals[0].subject);
 primary.db.exec("INSERT INTO dc_number VALUES(1,'0000000001','regular','ordinary','synthetic-mail','member-v1'); INSERT INTO dc_identity VALUES('ordinary','synthetic-mail',1);");
 const result=await migrateOwners(legacy,target,primary,fixture(primary));assert.deepEqual(result,{owners:2,profiles:2,saves:1});
 assert.deepEqual(target.db.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all(),originals);
 assert.equal(legacy.db.prepare('SELECT count(*) n FROM dc_save').get().n,1);
 assert.equal(target.db.prepare('SELECT count(*) n FROM dc_save').get().n,1);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_hold').get().n,2);
 assert.throws(()=>target.db.exec("UPDATE dc_gate SET opened=1"));
 assert.throws(()=>target.db.exec("DELETE FROM dc_number"));
 assert.throws(()=>target.db.exec("UPDATE dc_account SET closed_at=1"));
 await assert.rejects(migrateOwners(legacy,target,primary,fixture(primary)));
});
test('migration rejects pre-existing ordinary name collision without mutating either owner DB',async t=>{
 const legacy=database(),target=database(':memory:',false),primary=database(':memory:',false);
 t.after(()=>[legacy,target,primary].forEach(s=>s.db.close()));
 target.db.exec(ownerStoreSchema());primary.db.exec(file('../pilot/schema.sql'));
 for(const {subject} of legacy.db.prepare('SELECT subject FROM dc_number').all())legacy.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,legacyMail(fixture(primary)));
 const p=legacy.db.prepare("SELECT subject FROM dc_number WHERE kind='personal'").get().subject;
 legacy.db.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').run(p,JSON.stringify({name:'InUse',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}));
 primary.db.exec("INSERT INTO dc_number VALUES(1,'0000000001','regular','ordinary','mail','member-v1'); INSERT INTO dc_identity VALUES('ordinary','mail',1); INSERT INTO dc_profile(subject,details) VALUES('ordinary','{\"name\":\"InUse\",\"normalized\":\"inuse\",\"photo\":\"\"}');");
 await assert.rejects(migrateOwners(legacy,target,primary,fixture(primary)),/duplicate/);
 assert.equal(target.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(legacy.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_profile').get().n,1);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_hold').get().n,0);
});
test('owner contact and name holds are correctly separated, opaque challenge headers, existing ordinary verification tolerates owner DB issue',async t=>{
 const {primary,owner,env,client,login}=setup(t);
 const c=client();const p=await login(c,env.OWNER_EMAIL,'0000000000');
 assert.equal(owner.db.prepare("SELECT count(*) n FROM dc_address").get().n,2);
 const fields=name=>({name,icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[]});
 assert.equal((await c.call('profile',{scope:p.scope,revision:p.revision,profile:fields('UniqueOwner')})).status,200);
 const u=client(),r=await login(u,'ordinary@example.invalid','0000000001');
 assert.equal((await u.call('name-check',{scope:r.scope,name:'UniqueOwner'})).body.available,false);
 assert.equal((await u.call('profile',{scope:r.scope,revision:r.revision,profile:fields('UniqueOwner')})).status,409);
 assert.equal((await u.call('profile',{scope:r.scope,revision:r.revision,profile:fields('OrdinaryQA')})).status,200);
 assert.equal((await c.call('name-check',{scope:p.scope,name:'OrdinaryQA'})).body.available,false);
 const scope=c.jar['__Host-dcOwner'];assert.ok(scope);
 const w=client();await w.call('request',{email:'other@example.invalid',lang:'ja',consent:true});
 assert.deepEqual(Object.keys(w.jar),['__Host-dcChallenge']);
});
test('owner software snapshot mirroring rejects conflicting digest; token namespace prevents cross-store unsubscribe',async t=>{
 const {primary,owner,env}=setup(t);
 const ownerEnv={...env,OWNER_SCOPE:true,MEMBERS:owner,SHARED_CATALOG_DB:primary,SOFTWARE_UNSUBSCRIBE_KEY:'3'.repeat(64)};
 env.SOFTWARE_UNSUBSCRIBE_KEY='3'.repeat(64);
 const stamp=Math.floor(Date.now()/1000);
 primary.db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').run(stamp,'digest','{}');
 assert.equal(await mirrorOwnerSnapshot(ownerEnv),true);
 assert.deepEqual(owner.db.prepare('SELECT * FROM dc_software_snapshot').get(),primary.db.prepare('SELECT * FROM dc_software_snapshot').get());
 const id='4'.repeat(32),p='synthetic-personal';
 owner.db.prepare("INSERT INTO dc_software_delivery(id,subject,product,release_key,version,source,adapter,created,status) VALUES(?,?, 'softvt','key','2.36','source','adapter',?,'sent')").run(id,p,stamp);
 const token=await tokenFor(ownerEnv,id),regularToken=await tokenFor(env,id);
 assert.ok(token.startsWith('owner.'));
 assert.equal(await unsubscribe(env,token),false);
 assert.equal(await unsubscribe(ownerEnv,regularToken),false);
 assert.equal(await unsubscribe(ownerEnv,token),true);
 primary.db.prepare('UPDATE dc_software_snapshot SET digest=?').run('different');
 await assert.rejects(mirrorOwnerSnapshot(ownerEnv),/mismatch/);
});
test('owner challenge response has exactly same cookie field as ordinary; owner store outage does not block established ordinary OTP',async t=>{
 const {primary,owner,env,client,messages}=setup(t);
 const a=client(),b=client();
 await a.call('request',{email:env.OWNER_EMAIL,lang:'ja',consent:true});
 await b.call('request',{email:'public@example.invalid',lang:'ja',consent:true});
 assert.deepEqual(Object.keys(a.jar),['__Host-dcChallenge']);
 assert.deepEqual(Object.keys(b.jar),['__Host-dcChallenge']);
 const code=messages.at(-1).text.match(/\b[0-9]{8}\b/)[0];
 env.OWNER_MEMBERS={prepare(){throw new Error('synthetic unavailable')}};
 assert.equal((await b.call('verify',{code,device:'shared'})).status,200);
 assert.equal((await b.call('me')).body.number,'0000000001');
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,1);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});
test('admin support can read and reply to owner only after operator identity check path; common list remains distinct',async t=>{
 const {primary,owner,env,client,login}=setup(t);
 env.MEMBER_SUPPORT_ENABLED='1';env.ADMIN_SUPPORT_WRITE_ENABLED='1';
 const c=client(),p=await login(c,env.OWNER_EMAIL,'0000000000'),u=client(),r=await login(u,'regular@example.invalid','0000000001');
 assert.equal((await c.call('support-send',{scope:p.scope,body:'Owner synthetic'})).status,200);
 assert.equal((await u.call('support-send',{scope:r.scope,body:'Regular synthetic'})).status,200);
 const call=async(path,body=null)=>{const request=new Request(origin+'/admin/members/support'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});return await memberOperations(request,env,new Headers(),async()=>body,{id:'synthetic-operator'},true,false)};
 const list=await (await call('')).json();
 assert.deepEqual(new Set(list.threads.map(x=>x.code)),new Set(['0000000000','0000000001']));
 const personal=await (await call('?number=0000000000')).json();
 assert.equal(personal.messages[0].body,'Owner synthetic');
 await call('',{number:'0000000000',revision:personal.thread.revision,action:'reply',body:'Owner response'});
 assert.equal((await c.call('support',{scope:p.scope,before:null})).body.messages.at(-1).body,'Owner response');
 assert.equal((await u.call('support',{scope:r.scope,before:null})).body.messages.length,1);
});
test('migration fails closed for wrong legacy owner digest, no holds, target or source mutation',async t=>{
 const legacy=database(),target=database(':memory:',false),primary=database(':memory:',false);
 t.after(()=>[legacy,target,primary].forEach(s=>s.db.close()));
 target.db.exec(ownerStoreSchema());primary.db.exec(file('../pilot/schema.sql'));
 for(const {subject} of legacy.db.prepare('SELECT subject FROM dc_number').all())legacy.db.prepare("INSERT INTO dc_identity VALUES(?,'unrelated-verified-digest',1)").run(subject);
 assert.equal(await ownerMigrationReadiness(legacy,target,primary,fixture(primary)),'legacy-identity');
 await assert.rejects(migrateOwners(legacy,target,primary,fixture(primary)),/closed/);
 assert.equal(target.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_hold').get().n,0);
 assert.equal(legacy.db.prepare('SELECT count(*) n FROM dc_identity').get().n,2);
});
test('one-shot migration requires enabled flag, actual existing operator role, exact request confirmation, and is replay-safe',async t=>{
 const primary=database(':memory:',false),owner=database(':memory:',false),legacy=database();
 t.after(()=>[primary,owner,legacy].forEach(s=>s.db.close()));
 primary.db.exec(file('../pilot/schema.sql'));owner.db.exec(ownerStoreSchema());
 for(const {subject} of legacy.db.prepare('SELECT subject FROM dc_number').all())legacy.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,legacyMail(fixture(primary)));
 const id='11111111-2222-3333-4444-555555555555';
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,OWNER_LEGACY:legacy,ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:id,ADMIN_PUBLISHABLE_KEY:'sb_publishable_synthetic'};
 const old=globalThis.fetch;let role=false;
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname==='/auth/v1/user')return Response.json({id,is_anonymous:false,role:'authenticated'});if(u.pathname==='/rest/v1/rpc/dc_comment_d1_operator_self')return Response.json(role);throw Error('unknown test URL')};
 t.after(()=>{globalThis.fetch=old});const svc=service({});
 async function call(body,auth=true,site='https://denkicontrol.com'){
  const headers={Origin:site,'Content-Type':'application/json'};if(auth)headers.Authorization='Bearer synthetic-fake-operator-token';
  return svc.fetch(new Request(origin+'/admin/members/owner-migrate',{method:'POST',headers,body:JSON.stringify(body)}),env,{waitUntil:()=>{}});
 }
 const correct={confirm:'preserve-verified-owners-v1'};
 assert.equal((await call(correct)).status,405);
 env.OWNER_MIGRATION_ENABLED='1';
 assert.equal((await call(correct,false)).status,401);
 assert.equal((await call(correct,true,'https://other.example.invalid')).status,403);
 assert.equal((await call(correct)).status,403);
 role=true;
 assert.equal((await call({confirm:'wrong'})).status,400);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(await ownerMigrationReadiness(legacy,owner,primary,env),'ready');
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_hold').get().n,0);
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 const receipt=await call(correct);assert.equal(receipt.status,200);assert.deepEqual(await receipt.json(),{owners:2,profiles:0,saves:0});
 assert.equal((await call(correct)).status,503);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(legacy.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});

test('authenticated member read exposes only fixed owner diagnostic states without enabling writes',async t=>{
 const primary=database(':memory:',false),owner=database(':memory:',false),legacy=database();
 t.after(()=>[primary,owner,legacy].forEach(s=>s.db.close()));
 primary.db.exec(file('../pilot/schema.sql')); owner.db.exec(ownerStoreSchema());
 for(const {subject} of legacy.db.prepare('SELECT subject FROM dc_number').all())legacy.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(subject,legacyMail(fixture(primary)));
 const id='11111111-2222-3333-4444-555555555555';
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,OWNER_LEGACY:legacy,ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:id,ADMIN_PUBLISHABLE_KEY:'sb_publishable_synthetic',OWNER_MIGRATION_ENABLED:'0'};
 const old=globalThis.fetch;let role=false;
 globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname==='/auth/v1/user')return Response.json({id,is_anonymous:false,role:'authenticated'});if(u.pathname==='/rest/v1/rpc/dc_comment_d1_operator_self')return Response.json(role);throw Error('unexpected')};
 t.after(()=>{globalThis.fetch=old});const svc=service({});
 const read=()=>svc.fetch(new Request(origin+'/admin/members',{headers:{Origin:'https://denkicontrol.com',Authorization:'Bearer synthetic-fake-operator-token'}}),env,{waitUntil(){}}); 
 assert.equal((await read()).status,403);role=true;
 const stage=async(expected)=>{const r=await read();assert.equal(r.status,200);const b=await r.json();assert.equal(b.ownerDiagnosticRevision,'owner-readiness-v4');assert.equal(b.ownerMigrationStage,expected);assert.equal(b.ownerMigrationAvailable,false);return b};
 await stage('ready');
 const post=await svc.fetch(new Request(origin+'/admin/members/owner-migrate',{method:'POST',headers:{Origin:'https://denkicontrol.com',Authorization:'Bearer synthetic-fake-operator-token','Content-Type':'application/json'},body:JSON.stringify({confirm:'preserve-verified-owners-v1'})}),env,{waitUntil(){}});
 assert.equal(post.status,405);
 env.OWNER_SCOPE_ENABLED='0';await stage('scope-disabled');env.OWNER_SCOPE_ENABLED='1';
 delete env.OWNER_MEMBERS;await stage('target-unbound');env.OWNER_MEMBERS=primary;await stage('target-alias');
 env.OWNER_MEMBERS={prepare(){throw Error('secret synthetic failure')}};const error=await stage('target-read');assert.equal(error.owners,null);assert(!JSON.stringify(error).includes('secret synthetic failure'));env.OWNER_MEMBERS=owner;
 delete env.OWNER_LEGACY;await stage('legacy-unbound');env.OWNER_LEGACY=legacy;
 env.LEGACY_MEMBER_KEY='e'.repeat(64);await stage('legacy-identity');delete env.LEGACY_MEMBER_KEY;
 assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.equal(primary.db.prepare('SELECT count(*) n FROM dc_hold').get().n,0);
 assert.equal(legacy.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});

const freshRecoveryFile=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function freshRecoverySetup(t){
 const primary=database(':memory:',false),owner=database(':memory:',false),legacy=database();
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])primary.db.exec(freshRecoveryFile(p));
 primary.db.exec("CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT; UPDATE dc_gate SET opened=1");
 owner.db.exec(ownerStoreSchema());
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,OWNER_MIGRATION_ENABLED:'0'};
 const mail=[],original=globalThis.fetch;globalThis.fetch=async(u,opt)=>{assert.equal(u,'https://api.resend.com/emails');mail.push(JSON.parse(opt.body));return Response.json({id:'synthetic'})};
 t.after(()=>{globalThis.fetch=original;[primary,owner,legacy].forEach(s=>s.db.close())});
 const svc=service({});
 function client(){const jar={};return{jar,call:async(route,body={})=>{const pending=[],r=await svc.fetch(new Request(origin+'/member-api/'+route,{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.50',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}}
 const req=(c,email=env.OWNER_EMAIL,lang='ja',extra={})=>c.call('request',{email,lang,consent:true,...extra});
 const sent=()=>mail.at(-1)?.text.match(/\b[0-9]{8}\b/)[0];
 const clearLimits=()=>{owner.db.exec('DELETE FROM dc_limit');primary.db.exec('DELETE FROM dc_limit')};
 const enable=()=>{env.OWNER_FRESH_ENROLLMENT='1';env.OWNER_FRESH_ENROLLMENT_UNTIL=String(Math.floor(Date.now()/1000)+600)};
 const counts=()=>[...['dc_number','dc_identity','dc_profile','dc_save','dc_session'].map(x=>owner.db.prepare('SELECT count(*) n FROM '+x).get().n)];
 return {primary,owner,legacy,env,mail,client,req,sent,clearLimits,enable,counts};
}
test('fresh owner only: flag off, invalid/expired window and legacy attached never issue owner mail or IDs',async t=>{
 const x=freshRecoverySetup(t),c=x.client();
 for(const change of [()=>{},()=>{x.env.OWNER_FRESH_ENROLLMENT='1';x.env.OWNER_FRESH_ENROLLMENT_UNTIL='garbage'},()=>{x.env.OWNER_FRESH_ENROLLMENT_UNTIL=String(Math.floor(Date.now()/1000)-60)},()=>{x.env.OWNER_FRESH_ENROLLMENT_UNTIL=String(Math.floor(Date.now()/1000)+1801)},()=>{x.enable();x.env.OWNER_LEGACY=x.legacy},()=>{delete x.env.OWNER_LEGACY;x.env.OWNER_MIGRATION_ENABLED='1'}]){
  change();x.clearLimits();assert.equal((await x.req(c)).status,200);assert.equal(x.mail.length,0);assert.deepEqual(x.counts(),[0,0,0,0,0]);
 }
});
test('valid configured-mail OTP creates both reserved codes atomically; ordinary #1, old database and owner isolation unchanged',async t=>{
 const x=freshRecoverySetup(t);x.enable();const o=x.client();
 assert.equal((await x.req(o)).status,200);assert.equal(x.mail.length,1);assert.deepEqual(x.mail[0].to,[x.env.OWNER_EMAIL]);assert.deepEqual(x.counts(),[0,0,0,0,0]);
 const pin=x.sent(),wrong=pin==='00000000'?'11111111':'00000000';
 assert.equal((await o.call('verify',{code:wrong,device:'shared'})).status,401);assert.deepEqual(x.counts(),[0,0,0,0,0]);
 const oldJar={...o.jar};const verify=await o.call('verify',{code:pin,device:'shared'});assert.equal(verify.status,200);assert.equal(verify.body.newAccount,true);
 assert.deepEqual(x.counts(),[2,2,0,0,1]);assert.equal(x.owner.db.prepare("SELECT COUNT(*) n FROM dc_owner_check_receipt WHERE id='owner-fresh-v1'").get().n,1);
 assert.equal((await o.call('me')).body.number,'0000000000');let me=await o.call('me');assert.equal((await o.call('switch',{scope:me.body.scope})).status,200);assert.equal((await o.call('me')).body.number,'FFFFFFFFFF');
 const replay=x.client();Object.assign(replay.jar,oldJar);assert.equal((await replay.call('verify',{code:pin,device:'shared'})).status,401);
 assert.equal(x.owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 assert.equal(x.legacy.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 assert.equal(x.primary.db.prepare('SELECT opened FROM dc_gate').get().opened,1);
 x.env.OWNER_FRESH_ENROLLMENT='0';x.clearLimits();const r=x.client();await x.req(r,'ordinary@example.invalid');assert.equal((await r.call('verify',{code:x.sent(),device:'shared'})).status,200);assert.equal((await r.call('me')).body.number,'0000000001');assert.equal(x.owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 // Configured owner continues normal OTP after one-time flag removed.
 x.clearLimits();const o2=x.client();await x.req(o2);assert.equal((await o2.call('verify',{code:x.sent(),device:'shared'})).status,200);assert.equal((await o2.call('me')).body.number,'0000000000');assert.equal(x.owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});
test('enrollment disabled between issuance and verification; no ID or session',async t=>{
 const x=freshRecoverySetup(t);x.enable();const c=x.client();await x.req(c);assert.equal(x.mail.length,1);
 x.env.OWNER_FRESH_ENROLLMENT='0';assert.equal((await c.call('verify',{code:x.sent(),device:'shared'})).status,401);assert.deepEqual(x.counts(),[0,0,0,0,0]);
});
test('wrong or ordinary mailbox, owner alias, and recovery cannot bootstrap owner',async t=>{
 const x=freshRecoverySetup(t);x.enable();const c=x.client();await x.req(c,x.env.OWNER_EMAIL,'ja',{purpose:'recovery'});assert.equal(x.mail.length,0);x.clearLimits();
 await x.req(c,'owner+alias@example.invalid');assert.equal(x.mail.length,1);assert.equal((await c.call('verify',{code:x.sent(),device:'shared'})).status,200);assert.equal((await c.call('me')).body.number,'0000000001');assert.deepEqual(x.counts(),[0,0,0,0,0]);
});
test('if primary already has current owner identity or dedicated target not empty, fail closed',async t=>{
 const x=freshRecoverySetup(t);x.enable();const digest=createHmac('sha256',x.env.MEMBER_KEY).update(JSON.stringify(['mail',x.env.OWNER_EMAIL])).digest('hex');
 x.primary.db.prepare("INSERT INTO dc_number VALUES(1,'0000000001','regular','synthetic-owner-identity',?,'member-v1')").run(digest);
 x.primary.db.prepare("INSERT INTO dc_identity VALUES('synthetic-owner-identity',?,1)").run(digest);
 const c=x.client();await x.req(c);assert.equal(x.mail.length,0);assert.deepEqual(x.counts(),[0,0,0,0,0]);
});

test('fresh enrollment rechecks dedicated marker, target and primary identity before any creation',async t=>{
 const x=freshRecoverySetup(t);x.enable();const c=x.client();await x.req(c);assert.equal(x.mail.length,1);const pin=x.sent();
 // A newly discovered primary identity must prevent enrollment even after code issue.
 const digest=createHmac('sha256',x.env.MEMBER_KEY).update(JSON.stringify(['mail',x.env.OWNER_EMAIL])).digest('hex');
 x.primary.db.prepare("INSERT INTO dc_number VALUES(1,'0000000001','regular','synthetic-conflict-owner',?,'member-v1')").run(digest);
 x.primary.db.prepare("INSERT INTO dc_identity VALUES('synthetic-conflict-owner',?,1)").run(digest);
 assert.equal((await c.call('verify',{code:pin,device:'shared'})).status,401);assert.deepEqual(x.counts(),[0,0,0,0,0]);
});
test('fresh owner proof cannot create records after the fixed enrollment window expires',async t=>{
 const x=freshRecoverySetup(t);x.enable();const c=x.client();await x.req(c);assert.equal(x.mail.length,1);
 x.env.OWNER_FRESH_ENROLLMENT_UNTIL=String(Math.floor(Date.now()/1000)-1);
 assert.equal((await c.call('verify',{code:x.sent(),device:'shared'})).status,401);assert.deepEqual(x.counts(),[0,0,0,0,0]);
});
test('partially populated owner store cannot begin fresh enrollment',async t=>{
 const x=freshRecoverySetup(t);x.enable();const c=x.client();
 // No data repair or replacement: a pre-existing number is a hard blocker.
 x.owner.db.exec("INSERT INTO dc_number VALUES(0,'0000000000','personal','synthetic-partial','partial','member-v1')");
 await x.req(c);assert.equal(x.mail.length,0);assert.deepEqual(x.counts(),[1,0,0,0,0]);
});
test('fresh owner proof issued for prior nonce cannot replay or create duplicate pair after first success',async t=>{
 const x=freshRecoverySetup(t);x.enable();const a=x.client(),b=x.client();
 await x.req(a);const first=x.sent();x.clearLimits();await x.req(b);const second=x.sent();assert.equal(x.mail.length,2);
 assert.equal((await a.call('verify',{code:first,device:'shared'})).status,200);
 assert.equal((await b.call('verify',{code:second,device:'shared'})).status,401);
 assert.equal(x.owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
 assert.equal(x.owner.db.prepare('SELECT count(*) n FROM dc_identity').get().n,2);
});

test('missing dedicated marker blocks fresh enrollment without touching regular DB',async t=>{
 const x=freshRecoverySetup(t);x.enable();x.owner.db.exec('DELETE FROM dc_owner_store_marker');const c=x.client();
 await x.req(c);assert.equal(x.mail.length,0);assert.deepEqual(x.counts(),[0,0,0,0,0]);assert.equal(x.primary.db.prepare('SELECT opened FROM dc_gate').get().opened,1);
});
