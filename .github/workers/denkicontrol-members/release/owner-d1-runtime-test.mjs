import {createHmac} from 'node:crypto';import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {ownerStoreSchema} from './owner-store-schema.mjs';import {migrateOwners} from './owner-store-migrate.mjs';
import {fixture} from '../sqlite-test.mjs';
import {pathToFileURL} from 'node:url';
const exact=(await import(process.env.OWNER_TEST_BUNDLE?pathToFileURL(process.env.OWNER_TEST_BUNDLE).href:new URL('./owner-worker.generated.mjs',import.meta.url).href)).default;
const f=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const statements=sql=>JSON.parse(execFileSync('python3',['-c',`import sqlite3,sys,json
s=sys.stdin.read()
result=[];buf=''
for c in s:
 buf+=c
 if c==';' and sqlite3.complete_statement(buf):
  result.append(buf.strip());buf=''
if buf.strip(): result.append(buf.strip())
print(json.dumps(result))
`],{input:sql,encoding:'utf8'}));
async function apply(db,sql){await db.batch(statements(sql).map(s=>db.prepare(s)))}
test('exact bundled Worker through real local D1 bindings: preserves legacy owners, ordinary number 1, role switch, logout, backup namespace and denied forged scope',async t=>{
 const mf=new Miniflare(convertV4MiniflareOptions({cf:false,modules:true,script:'export default {fetch(){return new Response(null)}}',compatibilityDate:'2026-11-01',d1Databases:['PRIMARY','OWNERS','LEGACY'],r2Buckets:['BACKUPS']}));
 t.after(()=>mf.dispose());
 const [primary,owner,legacy,backup]=await Promise.all([mf.getD1Database('PRIMARY'),mf.getD1Database('OWNERS'),mf.getD1Database('LEGACY'),mf.getR2Bucket('BACKUPS')]);
 await apply(primary,[f('../pilot/schema.sql'),...['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'].map(f),"CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT;"].join('\n'));
 await apply(owner,ownerStoreSchema());await apply(legacy,f('../migrations/0001_two_owners.sql')+'\n'+f('../migrations/0002_verified_access.sql'));
 const originals=(await legacy.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all()).results;
 for(const {subject,kind} of originals){
  await legacy.prepare('INSERT INTO dc_identity VALUES(?,?,1)').bind(subject,createHmac('sha256',fixture(primary).MEMBER_KEY).update(JSON.stringify(['mail',fixture(primary).OWNER_EMAIL])).digest('hex')).run();
  await legacy.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').bind(subject,JSON.stringify({name:kind==='personal'?'PersonalD1':'OfficialD1',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]})).run();
 }
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:backup,PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner};
 assert.deepEqual(await migrateOwners(legacy,owner,primary,env),{owners:2,profiles:2,saves:0});
 await primary.prepare('UPDATE dc_gate SET opened=1').run();
 const mail=[],oldFetch=globalThis.fetch;globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');mail.push(JSON.parse(init.body));return Response.json({id:'synthetic'})};t.after(()=>{globalThis.fetch=oldFetch});
 function client(){const jar={};return async(route,body={})=>{const pending=[];const r=await exact.fetch(new Request('https://members.denkicontrol.com/member-api/'+route,{method:'POST',headers:{Origin:'https://members.denkicontrol.com','X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}
 async function login(c,address){const n=mail.length;assert.equal((await c('request',{email:address,lang:'ja',consent:true})).status,200);assert.equal(mail.length,n+1);const code=mail.at(-1).text.match(/\b[0-9]{8}\b/)[0];assert.equal((await c('verify',{code,device:'shared'})).status,200);return (await c('me')).body}
 const c=client(),p=await login(c,env.OWNER_EMAIL);assert.equal(p.number,'0000000000');assert.equal(p.profile.name,'PersonalD1');
 assert.equal((await c('switch',{scope:p.scope})).status,200);const o=(await c('me')).body;assert.equal(o.number,'FFFFFFFFFF');assert.equal(o.profile.name,'OfficialD1');
 assert.equal((await c('switch',{scope:p.scope})).status,409);
 const u=client(),r=await login(u,'ordinary@example.invalid');assert.equal(r.number,'0000000001');assert.equal((await u('switch',{scope:r.scope})).status,403);
 assert.equal((await c('logout-all',{scope:o.scope})).status,200);assert.equal((await c('me')).status,401);assert.equal((await u('me')).body.number,'0000000001');
 assert.deepEqual((await legacy.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all()).results,originals);
 assert.equal((await owner.prepare('SELECT count(*) n FROM dc_address').first()).n,2);
 const now=Math.floor(Date.now()/1000);await exact.scheduled({cron:'0 18 * * SUN',scheduledTime:now*1000},env);
 const keys=(await backup.list()).objects.map(o=>o.key).sort();
 assert.equal(keys.length,2);assert.ok(keys[0].startsWith('owner-progress-v1/'));assert.ok(keys[1].startsWith('progress-v1/'));
 assert.equal((await primary.prepare('SELECT count(*) n FROM dc_backup').first()).n,1);
 assert.equal((await owner.prepare('SELECT count(*) n FROM dc_backup').first()).n,1);
});

test('exact fresh enrollment bundle through isolated real D1: one OTP creates owner pair, legacy untouched, ordinary #1, switching and backups',async t=>{
 const mf=new Miniflare(convertV4MiniflareOptions({cf:false,modules:true,script:'export default {fetch(){return new Response(null)}}',compatibilityDate:'2026-11-01',d1Databases:['PRIMARY','OWNERS','LEGACY'],r2Buckets:['BACKUPS']}));
 t.after(()=>mf.dispose());
 const [primary,owner,legacy,backup]=await Promise.all([mf.getD1Database('PRIMARY'),mf.getD1Database('OWNERS'),mf.getD1Database('LEGACY'),mf.getR2Bucket('BACKUPS')]);
 await apply(primary,[f('../pilot/schema.sql'),...['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'].map(f),"CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT;"].join('\n'));
 await apply(owner,ownerStoreSchema());await apply(legacy,f('../migrations/0001_two_owners.sql')+'\n'+f('../migrations/0002_verified_access.sql'));
 const originals=(await legacy.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all()).results;
 for(const {subject,kind} of originals){
  await legacy.prepare('INSERT INTO dc_identity VALUES(?,?,1)').bind(subject,createHmac('sha256',fixture(primary).MEMBER_KEY).update(JSON.stringify(['mail',fixture(primary).OWNER_EMAIL])).digest('hex')).run();
  await legacy.prepare('INSERT INTO dc_profile(subject,details) VALUES(?,?)').bind(subject,JSON.stringify({name:kind==='personal'?'PersonalD1':'OfficialD1',icon:'helmet',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]})).run();
 }
 const env={...fixture(primary),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:backup,PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner};
 env.OWNER_MIGRATION_ENABLED='0';env.OWNER_FRESH_ENROLLMENT='1';env.OWNER_FRESH_ENROLLMENT_UNTIL=String(Math.floor(Date.now()/1000)+600);assert.equal((await owner.prepare('SELECT count(*) n FROM dc_number').first()).n,0);
 await primary.prepare('UPDATE dc_gate SET opened=1').run();
 const mail=[],oldFetch=globalThis.fetch;globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');mail.push(JSON.parse(init.body));return Response.json({id:'synthetic'})};t.after(()=>{globalThis.fetch=oldFetch});
 function client(){const jar={};return async(route,body={})=>{const pending=[];const r=await exact.fetch(new Request('https://members.denkicontrol.com/member-api/'+route,{method:'POST',headers:{Origin:'https://members.denkicontrol.com','X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}
 async function login(c,address){const n=mail.length;assert.equal((await c('request',{email:address,lang:'ja',consent:true})).status,200);assert.equal(mail.length,n+1);const code=mail.at(-1).text.match(/\b[0-9]{8}\b/)[0];assert.equal((await c('verify',{code,device:'shared'})).status,200);return (await c('me')).body}
 const c=client(),p=await login(c,env.OWNER_EMAIL);assert.equal(p.number,'0000000000');assert.equal((await owner.prepare('SELECT count(*) n FROM dc_number').first()).n,2);assert.equal((await owner.prepare('SELECT count(*) n FROM dc_identity').first()).n,2);assert.equal((await owner.prepare('SELECT count(*) n FROM dc_profile').first()).n,0);assert.equal((await owner.prepare("SELECT count(*) n FROM dc_owner_check_receipt WHERE id='owner-fresh-v1'").first()).n,1);env.OWNER_FRESH_ENROLLMENT='0';
 assert.equal((await c('switch',{scope:p.scope})).status,200);const o=(await c('me')).body;assert.equal(o.number,'FFFFFFFFFF');assert.equal((await owner.prepare('SELECT count(*) n FROM dc_profile').first()).n,0);
 assert.equal((await c('switch',{scope:p.scope})).status,409);
 const u=client(),r=await login(u,'ordinary@example.invalid');assert.equal(r.number,'0000000001');assert.equal((await u('switch',{scope:r.scope})).status,403);
 assert.equal((await c('logout-all',{scope:o.scope})).status,200);assert.equal((await c('me')).status,401);assert.equal((await u('me')).body.number,'0000000001');
 assert.deepEqual((await legacy.prepare('SELECT subject,kind FROM dc_number ORDER BY code').all()).results,originals);
 assert.equal((await owner.prepare('SELECT count(*) n FROM dc_address').first()).n,2);assert.equal((await legacy.prepare('SELECT count(*) n FROM dc_profile').first()).n,2);
 const now=Math.floor(Date.now()/1000);await exact.scheduled({cron:'0 18 * * SUN',scheduledTime:now*1000},env);
 const keys=(await backup.list()).objects.map(o=>o.key).sort();
 assert.equal(keys.length,2);assert.ok(keys[0].startsWith('owner-progress-v1/'));assert.ok(keys[1].startsWith('progress-v1/'));
 assert.equal((await primary.prepare('SELECT count(*) n FROM dc_backup').first()).n,1);
 assert.equal((await owner.prepare('SELECT count(*) n FROM dc_backup').first()).n,1);
});
