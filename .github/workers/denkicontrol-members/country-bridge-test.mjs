import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';import {service,origin} from './release/service.mjs';import {ownerStoreSchema} from './release/owner-store-schema.mjs';
import {sealAddress} from './release/notice.mjs';
import {favoriteRoute,favoritePublicOrigin} from './favorites-bridge.mjs';
import {countryRoute} from './country-bridge.mjs';
const now=Math.floor(Date.now()/1000);
const fields=name=>({name,icon:'helmet',photo:'',stars:['plc-basic','input-output-basic'],favorites:['factory-tycoon'],software:{softvt:{ver:'2.36',notify:true}},display:[],earned:[],normalized:name.toLowerCase()});
function setup(t){
 const publicDB=database(':memory:',false),ownerDB=database(':memory:',false);
 for(const name of ['pilot/schema.sql','pilot/leaderboard.sql','release/notifications.sql','appearance-schema.sql','software-notices/schema.sql','support/schema.sql'])publicDB.db.exec(readFileSync(new URL(name,import.meta.url),'utf8'));
 ownerDB.db.exec(ownerStoreSchema());
 const env={...fixture(publicDB),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:ownerDB,MEMBER_FAVORITE_BRIDGE_ENABLED:'1',MEMBER_COUNTRY_BRIDGE_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'};
 const h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex');
 const seed=(store,n,kind,subject,key,token,scope,profile)=>{store.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),?,?,?,'member-v1')").run(n,n,kind,subject,key);store.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(subject,key,now-1);store.db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').run(h('session',token),scope,subject,now,0,now+600);if(profile)store.db.prepare('INSERT INTO dc_profile(subject,revision,details) VALUES(?,1,?)').run(subject,JSON.stringify(profile));};
 const tokens={a:'a'.repeat(64),b:'b'.repeat(64),p:'c'.repeat(64),f:'d'.repeat(64)},scopes={a:'1'.repeat(64),b:'2'.repeat(64),p:'3'.repeat(64),f:'4'.repeat(64)};
 seed(publicDB,1,'regular','ordinary-a',h('mail','a@example.invalid'),tokens.a,scopes.a,fields('Alpha'));
 seed(publicDB,2,'regular','ordinary-b',h('mail','b@example.invalid'),tokens.b,scopes.b,null);
 seed(ownerDB,0,'personal','owner-personal',h('mail',env.OWNER_EMAIL),tokens.p,scopes.p,fields('Personal'));
 seed(ownerDB,1099511627775,'official','owner-official',h('owner-mail','official',env.OWNER_EMAIL),tokens.f,scopes.f,fields('Official'));
 publicDB.db.exec("UPDATE dc_gate SET opened=1; INSERT INTO dc_save VALUES('ordinary-a','factory-tycoon',1,1,1,'{}')");
 const old=globalThis.fetch;globalThis.fetch=()=>{assert.fail('no external communication')};t.after(()=>{globalThis.fetch=old;publicDB.db.close();ownerDB.db.close()});
 const app=service({});
 const cookies=(key)=>key?'__Host-dc'+(['p','f'].includes(key)?'Owner':'Member')+'='+tokens[key]:'';
 const call=async(data,{key='a',cookie=cookies(key),headers={},method='POST',path=countryRoute,config=env}={})=>{
  const r=await app.fetch(new Request(origin+path,{method,headers:{Origin:favoritePublicOrigin,'Sec-Fetch-Site':'same-site','Content-Type':'application/json','X-DC-Country':'1',Cookie:cookie,...headers},...(method==='POST'?{body:JSON.stringify(data)}:{})}),config,{});return {status:r.status,headers:r.headers,body:r.status===204?null:await r.json()};
 };
 const inspect=(store,subject)=>{const r=store.db.prepare('SELECT revision,details FROM dc_profile WHERE subject=?').get(subject);return {revision:r.revision,profile:JSON.parse(r.details)}};
 return {env,publicDB,ownerDB,app,call,cookies,tokens,scopes,inspect};
}
test('country bridge exact preflight and explicit own-profile write only; favorite bridge tag/header cannot authorize country',async t=>{
 const {env,call,publicDB,inspect}=setup(t),before=inspect(publicDB,'ordinary-a');
 const pre=await call(null,{method:'OPTIONS',key:null,headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-dc-country'}});
 assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),favoritePublicOrigin);assert.equal(pre.headers.get('Access-Control-Allow-Headers'),'Content-Type, X-DC-Country');
 assert.equal((await call({op:'status'},{key:null})).status,401);
 for(const headers of [{Origin:'https://evil.invalid'},{Origin:'https://other.denkicontrol.com'},{'Sec-Fetch-Site':'cross-site'},{'X-DC-Country':'0'},{'Content-Type':'text/plain'}])assert.equal((await call({op:'status'},{headers})).status,403);
 assert.equal((await call({op:'status'},{config:{...env,MEMBER_COUNTRY_BRIDGE_ENABLED:'0'}})).status,404);
 assert.equal((await call({op:'status'},{path:'/member-api/me'})).status,403);
 assert.equal((await call({op:'status'},{path:'/member-api/profile'})).status,403);
 assert.equal((await call(null,{method:'OPTIONS',key:null,headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-dc-favorite'}})).status,403);
 const r=await call({op:'status'});assert.equal(r.status,200);assert.deepEqual(Object.keys(r.body).sort(),['canSave','country','scopeTag','state']);assert.equal(r.body.country,null);assert.equal(r.body.canSave,true);
 const favorite=await call({op:'status',ids:['plc-basic']},{path:favoriteRoute,headers:{'X-DC-Favorite':'1'}});assert.equal(favorite.status,200);assert.notEqual(favorite.body.scopeTag,r.body.scopeTag);
 const set={op:'set',country:'JP',expectedCountry:null,scopeTag:r.body.scopeTag,confirmed:true};
 assert.equal((await call({...set,scopeTag:favorite.body.scopeTag})).status,409);
 assert.equal((await call({...set,confirmed:false})).status,400);assert.equal((await call({...set,country:'XX'})).status,400);
 assert.equal((await call({...set,expectedCountry:'US'})).status,409);assert.deepEqual(inspect(publicDB,'ordinary-a'),before);
 assert.equal((await call(set)).status,200);const after=inspect(publicDB,'ordinary-a');assert.equal(after.revision,before.revision+1);assert.deepEqual(after.profile,{...before.profile,country:'JP'});
 assert.equal((await call(set)).status,200);assert.deepEqual(inspect(publicDB,'ordinary-a'),after);
 assert.equal((await call({...set,country:'GLOBAL',expectedCountry:'JP'})).body.country,'GLOBAL');
 assert.equal(publicDB.db.prepare('SELECT opened FROM dc_gate').get().opened,1);assert.equal(publicDB.db.prepare('SELECT count(*) n FROM dc_save').get().n,1);
});
test('stale recent authentication and stale country conflicts reject without automatic login or overwrite',async t=>{
 const {publicDB,call,inspect}=setup(t);const state=(await call({op:'status'})).body;
 publicDB.db.exec("UPDATE dc_session SET signed_at=unixepoch()-601 WHERE subject='ordinary-a'");
 const stale=(await call({op:'status'})).body;assert.equal(stale.canSave,false);assert.equal(stale.scopeTag,state.scopeTag);
 const before=inspect(publicDB,'ordinary-a'),set={op:'set',country:'CA',expectedCountry:null,scopeTag:state.scopeTag,confirmed:true};
 assert.equal((await call(set)).status,403);assert.deepEqual(inspect(publicDB,'ordinary-a'),before);
 // Simulate a new verified session scope: the old public tag can never apply it.
 publicDB.db.prepare("UPDATE dc_session SET signed_at=unixepoch(),scope=? WHERE subject='ordinary-a'").run('5'.repeat(64));
 assert.equal((await call(set)).status,409);
 const fresh=(await call({op:'status'})).body;assert.equal(fresh.canSave,true);
 assert.equal((await call({...set,scopeTag:fresh.scopeTag})).status,200);
 publicDB.db.exec("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.country','GB') WHERE subject='ordinary-a'");
 assert.equal((await call({...set,country:'AE',expectedCountry:'CA',scopeTag:fresh.scopeTag})).status,409);
 assert.equal(inspect(publicDB,'ordinary-a').profile.country,'GB');
});
test('favorite changes preserve country and country CAS preserves concurrent favorite changes; owner slots independent',async t=>{
 const {env,publicDB,ownerDB,call,inspect,app,cookies,scopes}=setup(t),state=(await call({op:'status'})).body;
 const original=publicDB.prepare.bind(publicDB);let overtaken=false;
 publicDB.prepare=(sql)=>{const q=original(sql);if(sql.startsWith('UPDATE dc_profile SET revision=revision+1,details=?')){const first=q.first.bind(q);q.first=()=>{if(!overtaken){overtaken=true;publicDB.db.prepare("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.favorites',json('[\"volt-rush\",\"factory-tycoon\"]')) WHERE subject='ordinary-a'").run()}return first()}}return q};
 assert.equal((await call({op:'set',country:'IN',expectedCountry:null,scopeTag:state.scopeTag,confirmed:true})).status,200);assert(overtaken);
 assert.deepEqual(inspect(publicDB,'ordinary-a').profile.favorites,['volt-rush','factory-tycoon']);assert.equal(inspect(publicDB,'ordinary-a').profile.country,'IN');
 const favorite=(await call({op:'status',ids:['torque-screwdriver-comparison']},{path:favoriteRoute,headers:{'X-DC-Favorite':'1'}})).body;
 assert.equal((await call({op:'set',id:'torque-screwdriver-comparison',selected:true,scopeTag:favorite.scopeTag},{path:favoriteRoute,headers:{'X-DC-Favorite':'1'}})).status,200);
 const changed=inspect(publicDB,'ordinary-a').profile;assert.equal(changed.country,'IN');assert(changed.stars.includes('torque-screwdriver-comparison'));assert(changed.earned.includes('shelf'));
 const p=(await call({op:'status'},{key:'p'})).body;
 assert.equal((await call({op:'set',country:'JP',expectedCountry:null,scopeTag:p.scopeTag,confirmed:true},{key:'p'})).status,200);
 const sw=await app.fetch(new Request(origin+'/member-api/switch',{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:cookies('p')},body:JSON.stringify({scope:scopes.p})}),env,{});assert.equal(sw.status,200);
 const cookie=sw.headers.getSetCookie().find(x=>x.startsWith('__Host-dcOwner=')).split(';')[0];
 assert.equal((await call({op:'set',country:'CA',expectedCountry:'JP',scopeTag:p.scopeTag,confirmed:true},{cookie})).status,409);
 const f=(await call({op:'status'},{cookie})).body;assert.equal(f.country,null);
 assert.equal((await call({op:'set',country:'US',expectedCountry:null,scopeTag:f.scopeTag,confirmed:true},{cookie})).status,200);
 assert.equal(inspect(ownerDB,'owner-personal').profile.country,'JP');assert.equal(inspect(ownerDB,'owner-official').profile.country,'US');
});
test('setup and closed members do not reveal country or allow mutations',async t=>{
 const {env,publicDB,call}=setup(t);
 assert.deepEqual((await call({op:'status'},{key:'b'})).body,{state:'setup'});
 const r=(await call({op:'status'})).body;
 publicDB.db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('ordinary-a',await sealAddress({...env,MEMBER_ORIGIN:origin},'a@example.invalid'),'en');
 publicDB.db.exec("UPDATE dc_account SET closed_at=unixepoch() WHERE subject='ordinary-a'");
 assert.equal((await call({op:'status'})).status,401);assert.equal((await call({op:'set',country:'JP',expectedCountry:null,scopeTag:r.scopeTag,confirmed:true})).status,401);
});
test('favorite CAS retry preserves a country update that wins the same profile revision',async t=>{
 const {publicDB,call,inspect}=setup(t);
 const favorite=(await call({op:'status',ids:['volt-rush']},{path:favoriteRoute,headers:{'X-DC-Favorite':'1'}})).body;
 const original=publicDB.prepare.bind(publicDB);let overtaken=false;
 publicDB.prepare=(sql)=>{const q=original(sql);if(sql.startsWith('UPDATE dc_profile SET revision=revision+1,details=?')){const first=q.first.bind(q);q.first=()=>{if(!overtaken){overtaken=true;publicDB.db.prepare("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.country','CA') WHERE subject='ordinary-a'").run()}return first()}}return q};
 assert.equal((await call({op:'set',id:'volt-rush',selected:true,scopeTag:favorite.scopeTag},{path:favoriteRoute,headers:{'X-DC-Favorite':'1'}})).status,200);
 const final=inspect(publicDB,'ordinary-a');assert(overtaken);assert.equal(final.revision,3);assert.equal(final.profile.country,'CA');assert(final.profile.favorites.includes('volt-rush'));
});
