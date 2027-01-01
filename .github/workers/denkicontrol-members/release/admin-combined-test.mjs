// All combined operations use exact isolated source or generated Worker, synthetic mail, D1 and R2 only.
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHmac} from 'node:crypto';
import {database,fixture} from '../sqlite-test.mjs';import {ownerStoreSchema} from './owner-store-schema.mjs';import {service,origin} from './service.mjs';import {v39Assets} from './v39-build.mjs';import {fixtureImage} from '../appearance-test-fixture.mjs';
const pub='https://denkicontrol.com',operator='12345678-1234-4000-a000-123456789abc',auth='Bearer isolated-combined-operator';
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('combined real signup/existing profile favorites/appearance/support, 0/F isolation and operator route boundaries',async t=>{
 const db=database(':memory:',false),owner=database(':memory:',false);owner.db.exec(ownerStoreSchema());
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(file(p));
 db.db.exec("UPDATE dc_gate SET opened=1; CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT");
 const media=new Map(),bucket={async put(key,raw){media.set(key,raw.slice())},async get(key){const v=media.get(key);return v?{size:v.length,httpMetadata:{contentType:'image/jpeg'},arrayBuffer:async()=>v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)}:null},async delete(key){media.delete(key)}};
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake',ADMIN_SUPPORT_WRITE_ENABLED:'1',ADMIN_APPEARANCE_READ_ENABLED:'1',MEMBER_APPEARANCE_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:bucket,MEMBER_SUPPORT_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'};
 const h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex');
 for(const [n,kind,key] of [[0,'personal',h('mail',env.OWNER_EMAIL)],[1099511627775,'official',h('owner-mail','official',env.OWNER_EMAIL)]]){
  const sub='fixture-'+kind;owner.db.prepare('INSERT INTO dc_number VALUES(?,printf(\'%010X\',?),?,?,?,?)').run(n,n,kind,sub,key,'member-v1');owner.db.prepare('INSERT INTO dc_identity VALUES(?,?,1)').run(sub,key);
 }
 const mails=[],old=globalThis.fetch;let role=true;
 globalThis.fetch=async(url,init)=>{
  if(url==='https://api.resend.com/emails'){const message=JSON.parse(init.body);assert.ok(message.to.every(v=>v.endsWith('@example.invalid')));mails.push(message);return Response.json({id:'fixture-only'})}
  assert.equal(init.headers.Authorization,auth);if(url.endsWith('/auth/v1/user'))return Response.json({id:operator,role:'authenticated',is_anonymous:false});assert.ok(url.endsWith('/rpc/dc_comment_d1_operator_self'));return Response.json(role)
 };
 t.after(()=>{globalThis.fetch=old;db.db.close();owner.db.close()});
 const app=process.env.DC_COMBINED_EXACT==='1'?(await import('./owner-worker.generated.mjs')).default:service(v39Assets());
 const handle=async(path,method,headers,data)=>{const pending=[],r=await app.fetch(new Request(origin+path,{method,headers,...(data!==undefined?{body:JSON.stringify(data)}:{})}),env,{waitUntil:p=>pending.push(p)});await Promise.all(pending);return r};
 function client(){const jar={};return {call:async(route,data={})=>{const r=await handle('/member-api/'+route,'POST',{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(x=>x.join('=')).join('; ')},data);for(const c of r.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}return {status:r.status,body:await r.json()}}}}
 async function login(c,mail,number){db.db.exec('DELETE FROM dc_limit');owner.db.exec('DELETE FROM dc_limit');assert.equal((await c.call('request',{email:mail,lang:'ja',consent:true})).status,200);assert.equal((await c.call('verify',{code:mails.at(-1).text.match(/\b\d{8}\b/)[0],device:'shared'})).status,200);const m=await c.call('me');assert.equal(m.status,200);assert.equal(m.body.number,number);return m.body}
 const admin=(route,query='',method='GET',data,extra={})=>handle('/admin/members'+route+query,method,{Origin:pub,Authorization:auth,'Content-Type':'application/json',...extra},data);
 const a=client(),b=client(),o=client();
 let me=await login(a,'combined@example.invalid','0000000001');const fields={name:'CombinedQA',icon:'chip',photo:'',stars:['plc-basic'],favorites:['volt-rush'],software:{softvt:{ver:'2.35',notify:true}},display:['founder']};
 assert.equal((await a.call('profile',{scope:me.scope,revision:me.revision,profile:fields})).status,200);me=(await a.call('me')).body;
 assert.equal((await a.call('appearance-save',{scope:me.scope,revision:0,cover:fixtureImage,background:'teal'})).status,200);
 assert.equal((await a.call('support-send',{scope:me.scope,body:'ordinary synthetic help'})).status,200);
 const two=await login(b,'second@example.invalid','0000000002');assert.deepEqual((await b.call('support',{scope:two.scope,before:null})).body.messages,[]);
 const zero=await login(o,env.OWNER_EMAIL,'0000000000');assert.equal((await o.call('profile',{scope:zero.scope,revision:zero.revision,profile:{...fields,name:'OwnerQA',stars:[],favorites:[],software:{},display:[]}})).status,200);
 assert.equal((await o.call('support-send',{scope:zero.scope,body:'owner synthetic help'})).status,200);
 const current=(await o.call('me')).body;assert.equal((await o.call('switch',{scope:current.scope})).status,200);
 const f=(await o.call('me')).body;assert.equal(f.number,'FFFFFFFFFF');assert.deepEqual((await o.call('support',{scope:f.scope,before:null})).body.messages,[]);
 let r=await admin('/support','?summary=1');assert.equal(r.status,200);assert.deepEqual(await r.json(),{pendingCount:2});
 r=await admin('/appearance','?number=0000000001');assert.equal(r.status,200);const appearance=await r.json();assert.equal(appearance.name,'CombinedQA');assert.doesNotMatch(JSON.stringify(appearance),/country|software|favorites|owner synthetic|IN/);
 const image=await admin('/appearance-image','?number=0000000001&kind=cover','GET',undefined,{'X-DC-Appearance':appearance.ticket});assert.equal(image.status,200);assert.deepEqual(Buffer.from(await image.arrayBuffer()),Buffer.from(fixtureImage.split(',')[1],'base64'));
 assert.equal((await admin('/appearance','?number=0000000000')).status,400);
 assert.equal((await admin('/appearance-image','?number=0000000002&kind=cover','GET',undefined,{'X-DC-Appearance':appearance.ticket})).status,409);
 assert.equal((await admin('/appearance','?number=0000000001','POST',{},{})).status,405);
 const thread=await (await admin('/support','?number=0000000001')).json();assert.equal(thread.messages[0].body,'ordinary synthetic help');
 assert.equal((await admin('/support','','POST',{number:'0000000001',revision:thread.thread.revision,action:'reply',body:'operator synthetic response'})).status,200);
 assert.deepEqual(await (await admin('/support','?summary=1')).json(),{pendingCount:1});
 const latest=(await a.call('me')).body;assert.equal(latest.profile.country,undefined);assert.deepEqual(latest.profile.stars,fields.stars);assert.deepEqual(latest.profile.favorites,fields.favorites);assert.equal(latest.profile.software.softvt.notify,true);assert.ok(latest.profile.earned.includes('founder'));
 assert.equal((await a.call('support',{scope:latest.scope,before:null})).body.messages.at(-1).body,'operator synthetic response');
 const restored=client();const again=await login(restored,'combined@example.invalid','0000000001');assert.equal(again.profile.country,undefined);assert.deepEqual(again.profile.stars,fields.stars);assert.deepEqual(again.profile.favorites,fields.favorites);
 role=false;assert.equal((await admin('/support','?summary=1')).status,403);assert.equal((await admin('/appearance','?number=0000000001')).status,403);
 role=true;env.OWNER_SCOPE_ENABLED='0';assert.equal((await admin('/support','?summary=1')).status,503);assert.equal((await admin('/appearance','?number=0000000001')).status,403);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);assert.equal(owner.db.prepare('SELECT count(*) n FROM dc_number').get().n,2);
});
