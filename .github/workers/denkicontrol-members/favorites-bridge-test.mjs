import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';import {service,origin} from './release/service.mjs';import {ownerStoreSchema} from './release/owner-store-schema.mjs';
import {sealAddress} from './release/notice.mjs';
import {favoriteRoute,favoritePublicOrigin} from './favorites-bridge.mjs';
const now=Math.floor(Date.now()/1000);
const fields=name=>({name,icon:'helmet',photo:'',stars:['plc-basic','input-output-basic'],favorites:['factory-tycoon'],software:{softvt:{ver:'2.36',notify:true}},display:[],earned:[],normalized:name.toLowerCase()});
function setup(t){
 const publicDB=database(':memory:',false),ownerDB=database(':memory:',false);
 for(const name of ['pilot/schema.sql','pilot/leaderboard.sql','release/notifications.sql','appearance-schema.sql','software-notices/schema.sql','support/schema.sql'])publicDB.db.exec(readFileSync(new URL(name,import.meta.url),'utf8'));
 ownerDB.db.exec(ownerStoreSchema());
 const env={...fixture(publicDB),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:ownerDB,MEMBER_FAVORITE_BRIDGE_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'};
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
 const call=async(data,{key='a',cookie=cookies(key),headers={},method='POST',path=favoriteRoute,config=env}={})=>{
  const r=await app.fetch(new Request(origin+path,{method,headers:{Origin:favoritePublicOrigin,'Sec-Fetch-Site':'same-site','Content-Type':'application/json','X-DC-Favorite':'1',Cookie:cookie,...headers},...(method==='POST'?{body:JSON.stringify(data)}:{})}),config,{});return {status:r.status,headers:r.headers,body:r.status===204?null:await r.json()};
 };
 const inspect=(store,subject)=>{const r=store.db.prepare('SELECT revision,details FROM dc_profile WHERE subject=?').get(subject);return {revision:r.revision,profile:JSON.parse(r.details)}};
 return {env,publicDB,ownerDB,app,call,cookies,tokens,scopes,inspect};
}
test('exact CORS preflight only; no cross-origin access to original APIs or anonymous state',async t=>{
 const {env,call,publicDB,inspect}=setup(t),before=inspect(publicDB,'ordinary-a'),status={op:'status',ids:['plc-basic']};
 const pre=await call(null,{method:'OPTIONS',key:null,headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-dc-favorite'}});
 assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),favoritePublicOrigin);assert.equal(pre.headers.get('Access-Control-Allow-Credentials'),'true');assert.equal(pre.headers.get('Access-Control-Allow-Headers'),'Content-Type, X-DC-Favorite');
 for(const headers of [{Origin:'https://evil.invalid'},{Origin:'https://other.denkicontrol.com'},{Origin:'null'},{Origin:''},{'Sec-Fetch-Site':'cross-site'},{'X-DC-Favorite':'0'},{'Content-Type':'text/plain'}]){
  const r=await call(status,{headers});assert.equal(r.status,403);assert(!('items' in r.body));if(headers.Origin!==undefined)assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 }
 assert.equal((await call(null,{method:'OPTIONS',key:null,headers:{'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'content-type,x-dc-favorite'}})).status,403);
 assert.equal((await call(null,{method:'OPTIONS',key:null,headers:{'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-dc-favorite,authorization'}})).status,403);
 assert.equal((await call(status,{key:null})).status,401);
 assert.equal((await call(status,{path:'/member-api/me'})).status,403);
 assert.equal((await call(status,{path:favoriteRoute+'?anything'})).status,404);
 assert.equal((await call(status,{config:{...env,MEMBER_FAVORITE_BRIDGE_ENABLED:'0'}})).status,404);
 assert.deepEqual(inspect(publicDB,'ordinary-a'),before);
});
test('read minimal status; idempotent article and game writes share My Page data, preserve retired favorites and award earned badges',async t=>{
 const {env,publicDB,call,inspect,app,cookies}=setup(t),before=inspect(publicDB,'ordinary-a');
 const status=await call({op:'status',ids:['plc-basic','torque-screwdriver-comparison','volt-rush']});
 assert.equal(status.status,200);assert.deepEqual(Object.keys(status.body).sort(),['items','scopeTag','state']);assert.equal(status.headers.get('Cache-Control'),'private, no-store');assert.equal(status.headers.get('Access-Control-Allow-Origin'),favoritePublicOrigin);
 assert.deepEqual(status.body.items.map(x=>x.selected),[true,false,false]);
 const set=(id,selected)=>call({op:'set',id,selected,scopeTag:status.body.scopeTag});
 assert.equal((await set('torque-screwdriver-comparison',true)).status,200);
 let r=inspect(publicDB,'ordinary-a');assert.equal(r.revision,before.revision+1);assert.equal(r.profile.stars.length,3);assert(r.profile.earned.includes('shelf'));assert(r.profile.earned.includes('founder'));
 assert.equal((await set('torque-screwdriver-comparison',true)).status,200);assert.equal(inspect(publicDB,'ordinary-a').revision,r.revision);
 assert.equal((await set('volt-rush',true)).status,200);assert.equal((await set('torque-screwdriver-comparison',false)).status,200);
 r=inspect(publicDB,'ordinary-a');assert.deepEqual(r.profile.stars,before.profile.stars);assert.deepEqual(r.profile.favorites,['volt-rush','factory-tycoon']);assert(r.profile.earned.includes('shelf'));
 for(const k of ['name','normalized','photo','icon','software','display'])assert.deepEqual(r.profile[k],before.profile[k]);
 const me=await app.fetch(new Request(origin+'/member-api/me',{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:cookies('a')},body:'{}'}),env,{});assert.equal(me.status,200);assert.deepEqual((await me.json()).profile.favorites,r.profile.favorites);
 assert.equal(publicDB.db.prepare('SELECT count(*) n FROM dc_save').get().n,1);assert.equal(publicDB.db.prepare('SELECT opened FROM dc_gate').get().opened,1);
 for(const id of ['factory-tycoon','unknown','../plc-basic','https://denkicontrol.com/articles/plc-basic.html'])assert.equal((await set(id,true)).status,400);
 assert.equal((await call({op:'status',ids:['plc-basic','plc-basic']})).status,400);assert.equal((await call({op:'status',ids:['plc-basic'],profile:{}})).status,400);
 assert.equal((await call({op:'set',id:'plc-basic',selected:false,scopeTag:'0'.repeat(64)})).status,409);
});
test('no setup, closed account or changed owner account can mutate favorites; owner slots remain separate',async t=>{
 const {env,publicDB,ownerDB,call,inspect,app,cookies,scopes}=setup(t);
 const empty=await call({op:'status',ids:['plc-basic']},{key:'b'});assert.deepEqual(empty.body,{state:'setup'});
 const p=await call({op:'status',ids:['volt-rush']},{key:'p'});assert.equal(p.status,200);
 assert.equal((await call({op:'set',id:'volt-rush',selected:true,scopeTag:p.body.scopeTag},{key:'p'})).status,200);
 const sw=await app.fetch(new Request(origin+'/member-api/switch',{method:'POST',headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:cookies('p')},body:JSON.stringify({scope:scopes.p})}),env,{});assert.equal(sw.status,200);
 const newCookie=sw.headers.getSetCookie().find(x=>x.startsWith('__Host-dcOwner=')).split(';')[0];
 assert.equal((await call({op:'set',id:'volt-rush',selected:false,scopeTag:p.body.scopeTag},{cookie:newCookie})).status,409);
 const f=await call({op:'status',ids:['volt-rush']},{cookie:newCookie});assert.equal(f.body.items[0].selected,false);assert.notEqual(f.body.scopeTag,p.body.scopeTag);
 assert(inspect(ownerDB,'owner-personal').profile.favorites.includes('volt-rush'));assert(!inspect(ownerDB,'owner-official').profile.favorites.includes('volt-rush'));
 const prior=await call({op:'status',ids:['plc-basic']});publicDB.db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run('ordinary-a',await sealAddress({...env,MEMBER_ORIGIN:origin},'a@example.invalid'),'en');publicDB.db.exec("UPDATE dc_account SET closed_at=unixepoch() WHERE subject='ordinary-a'");
 assert.equal((await call({op:'set',id:'plc-basic',selected:false,scopeTag:prior.body.scopeTag})).status,401);
 assert.equal((await call({op:'status',ids:['plc-basic']})).status,401);
 assert(inspect(publicDB,'ordinary-a').profile.stars.includes('plc-basic'));
});
test('CAS retry preserves a concurrent unrelated My Page profile edit',async t=>{
 const {publicDB,call,inspect}=setup(t),lookup=await call({op:'status',ids:['volt-rush']});
 const original=publicDB.prepare.bind(publicDB);let overtaken=false;
 publicDB.prepare=(sql)=>{const q=original(sql);if(sql.startsWith('UPDATE dc_profile SET revision=revision+1,details=?')){const first=q.first.bind(q);q.first=()=>{if(!overtaken){overtaken=true;publicDB.db.prepare("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.icon','bolt') WHERE subject='ordinary-a'").run()}return first()}}return q};
 const result=await call({op:'set',id:'volt-rush',selected:true,scopeTag:lookup.body.scopeTag});
 assert.equal(result.status,200);assert(overtaken);
 const r=inspect(publicDB,'ordinary-a');assert.equal(r.revision,3);assert.equal(r.profile.icon,'bolt');assert(r.profile.favorites.includes('volt-rush'));
});
