import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import {ownerStoreSchema} from './release/owner-store-schema.mjs';
import {service,origin} from './release/service.mjs';
import {sealAddress} from './release/notice.mjs';
import {v39Assets} from './release/v39-build.mjs';
import {fixtureImage} from './appearance-test-fixture.mjs';
const operator='00000000-1111-2222-3333-444444444444',host='https://denkicontrol.com',token='Bearer test-operator-long-enough',num='0000000001',other='0000000002',key='member-appearance/'+'a'.repeat(32)+'.jpg',otherKey='member-appearance/'+'b'.repeat(32)+'.jpg';
const jpeg=Buffer.from(fixtureImage.split(',')[1],'base64'),rgba=Buffer.alloc(65536,128),photo=rgba.toString('base64');
async function setup(t){
 const db=database(':memory:',false),owner=database(':memory:',false);for(const name of ['pilot/schema.sql','pilot/leaderboard.sql','release/notifications.sql','appearance-schema.sql','software-notices/schema.sql','support/schema.sql','support/attachment-schema.sql'])db.db.exec(readFileSync(new URL(name,import.meta.url),'utf8'));owner.db.exec(ownerStoreSchema());
 const now=Math.floor(Date.now()/1000),items=new Map([[key,jpeg],[otherKey,jpeg]]),reads=[];
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},ADMIN_READ_ENABLED:'1',ADMIN_USER_ID:operator,ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake',ADMIN_APPEARANCE_READ_ENABLED:'1',MEMBER_APPEARANCE_ENABLED:'1',OWNER_SCOPE_ENABLED:'1',OWNER_MEMBERS:owner,
  MEMBER_APPEARANCE_BUCKET:{async get(k){reads.push(k);const data=items.get(k);return data?{size:data.length,httpMetadata:{contentType:'image/jpeg'},arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)}:null}}};
 for(const [subject,n,appearance] of [['first',1,{cover:{key},background:{preset:'teal'}}],['second',2,{cover:{key:otherKey},background:{preset:'plain'}}],['closed',3,{cover:{preset:'panel'},background:{preset:'plain'}}],['blank',4,null]]){
  db.db.prepare("INSERT INTO dc_number VALUES(?,printf('%010X',?),'regular',?,?,?)").run(n,n,subject,'mail-'+subject,'terms');
  db.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(subject,'mail-'+subject,Date.parse('2026-12-30T15:30:00Z')/1000);
  if(subject!=='blank')db.db.prepare('INSERT INTO dc_profile(subject,revision,details) VALUES(?,1,?)').run(subject,JSON.stringify({name:'QA-'+subject,normalized:'qa-'+subject,icon:'chip',photo:subject==='first'?photo:'',stars:['private'],software:{private:1},country:subject==='first'?'JP':'IN',email:'never expose',display:['private']}));
  if(appearance)db.db.prepare('INSERT INTO dc_appearance VALUES(?,1,?,?,?)').run(subject,JSON.stringify(appearance.cover),JSON.stringify(appearance.background),now);
 }
 for(const subject of ['first','second','closed','blank'])db.db.prepare('INSERT INTO dc_address VALUES(?,?,?)').run(subject,await sealAddress({...env,MEMBER_ORIGIN:origin},subject+'@example.invalid'),'ja');
 db.db.prepare("UPDATE dc_account SET closed_at=? WHERE subject='closed'").run(now);
 owner.db.prepare("INSERT INTO dc_number VALUES(0,'0000000000','personal','owner','mail-owner','terms')").run();
 owner.db.prepare("INSERT INTO dc_identity VALUES('owner','mail-owner',?)").run(now);
 let user={id:operator,role:'authenticated',is_anonymous:false},role=true;const authCalls=[],old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{authCalls.push(url);assert.equal(init.headers.Authorization,token);assert.equal(init.headers.apikey,env.ADMIN_PUBLISHABLE_KEY);if(url.endsWith('/auth/v1/user'))return Response.json(user);assert.ok(url.endsWith('/rest/v1/rpc/dc_comment_d1_operator_self'));return Response.json(role)};
 t.after(()=>{globalThis.fetch=old;db.db.close();owner.db.close()});
 const app=process.env.DC_ADMIN_DETAIL_EXACT==='1'?(await import('./release/owner-worker.generated.mjs')).default:service(v39Assets());
 const req=(query='',options={})=>app.fetch(new Request(origin+'/admin/members/'+(options.image?'appearance-image':'appearance')+'?'+query,{method:options.method||'GET',headers:{Origin:options.origin||host,...(options.auth===false?{}:{Authorization:token}),...(options.ticket?{'X-DC-Appearance':options.ticket}:{}),...(options.cookie?{Cookie:options.cookie}:{})}}),{...env,...options.env},{});
 const state=async(n=num)=>{const r=await req('number='+n);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/private, no-store/);assert.match(r.headers.get('vary'),/Authorization/);assert.equal(r.headers.get('access-control-allow-origin'),host);return r.json()};
 const media=(number,kind,ticket)=>req('number='+number+'&kind='+kind,{image:true,ticket});
 return {db,owner,env,app,items,reads,req,state,media,authCalls,user:v=>user=v,role:v=>role=v};
}
test('appearance endpoints authorize only verified exact operator; no cookie/other origin/write; normal member cannot view',async t=>{
 const s=await setup(t);const query='number='+num;
 const pre=await s.req(query,{method:'OPTIONS',auth:false});assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-methods'),'GET');assert.match(pre.headers.get('access-control-allow-headers'),/Authorization, X-DC-Appearance/);assert.equal(s.authCalls.length,0);
 assert.equal((await s.req(query,{auth:false,cookie:'__Host-dcMember=synthetic'})).status,401);
 assert.equal((await s.req(query,{origin:'https://example.invalid'})).status,403);
 assert.equal((await s.req(query,{method:'POST',env:{ADMIN_WRITE_ENABLED:'1'}})).status,405);
 assert.equal((await s.req(query,{env:{ADMIN_READ_ENABLED:'0'}})).status,503);
 assert.equal((await s.req(query,{env:{ADMIN_APPEARANCE_READ_ENABLED:'0'}})).status,403);
 s.user({id:'99999999-1111-2222-3333-444444444444',role:'authenticated',is_anonymous:false});assert.equal((await s.req(query)).status,403);
 s.user({id:operator,role:'authenticated',is_anonymous:true});assert.equal((await s.req(query)).status,403);
 s.user({id:operator,role:'authenticated',is_anonymous:false});s.role(false);assert.equal((await s.req(query)).status,403);
 s.role(true);assert.equal((await s.req(query,{cookie:'__Host-dcMember=unexpected'})).status,403);
 assert.deepEqual(s.reads,[]);
});
test('minimal metadata, no other fields, bounded JPEG/RGBA and exact bundled preset, no public image capability',async t=>{
 const s=await setup(t),m=await s.state();
 assert.deepEqual(Object.keys(m).sort(),['avatar','background','cover','expiresIn','name','number','registeredDate','registeredRegion','status','ticket']);assert.deepEqual(m.avatar,{kind:'custom'});assert.deepEqual(m.cover,{kind:'custom'});assert.deepEqual(m.background,{kind:'preset',value:'teal'});assert.equal(m.expiresIn,120);assert.equal(m.registeredDate,'2026-12-31');assert.equal(m.registeredRegion,'日本');
 assert.doesNotMatch(JSON.stringify(m),/mail|subject|private|member-appearance|country|software|favorites/);assert.deepEqual(s.reads,[]);
 const avatar=await s.media(num,'avatar',m.ticket);assert.equal(avatar.status,200);assert.equal(avatar.headers.get('content-type'),'application/octet-stream');assert.deepEqual(Buffer.from(await avatar.arrayBuffer()),rgba);
 const cover=await s.media(num,'cover',m.ticket);assert.equal(cover.status,200);assert.equal(cover.headers.get('content-type'),'image/jpeg');assert.deepEqual(Buffer.from(await cover.arrayBuffer()),jpeg);assert.deepEqual(s.reads,[key]);
 const bg=await s.media(num,'background',m.ticket);assert.equal(bg.status,404); // Preset background presented by exact saved name, not a substitute image.
 const blankCover=await s.state('0000000004');const preset=await s.media('0000000004','cover',blankCover.ticket);assert.equal(preset.status,200);assert.equal(preset.headers.get('content-type'),'image/webp');assert.equal(Buffer.from(await preset.arrayBuffer()).subarray(8,12).toString(),'WEBP');
 assert.equal((await s.req('number='+num+'&kind=cover',{image:true,ticket:m.ticket,auth:false})).status,401);
 assert.equal((await s.media(other,'cover',m.ticket)).status,409);assert.equal((await s.media(num,'cover','0000000000.'+'0'.repeat(64))).status,409);
 assert.deepEqual(s.reads,[key]);
 const blank=await s.state('0000000004');assert.equal(blank.name,'');assert.equal(blank.registeredRegion,null);assert.deepEqual(blank.avatar,{kind:'preset',value:'helmet'});assert.equal((await s.media('0000000004','background',blank.ticket)).status,404);
});
test('invalid/duplicate identifiers, retired account, reserved owner, stale profile, role revoked',async t=>{
 const s=await setup(t),m=await s.state();
 for(const q of ['number=0000000000','number=FFFFFFFFFF','number=1','number='+num+'&number='+other,'number='+num+'&subject=first','number='+num+'&key=bogus'])assert.equal((await s.req(q)).status,400);
 assert.equal((await s.req('number=0000000003')).status,404);
 s.db.db.exec("UPDATE dc_profile SET revision=revision+1 WHERE subject='first'");
 assert.equal((await s.media(num,'cover',m.ticket)).status,409);
 const fresh=await s.state();s.role(false);assert.equal((await s.media(num,'cover',fresh.ticket)).status,403);s.role(true);
 s.db.db.exec("UPDATE dc_account SET closed_at=unixepoch() WHERE subject='first'");assert.equal((await s.media(num,'cover',fresh.ticket)).status,404);
 assert.deepEqual(s.reads,[]);
});
test('wrong ownership, R2 corrupt content and mid-read replacement denied',async t=>{
 const s=await setup(t),first=await s.state();
 s.db.db.prepare("UPDATE dc_appearance SET cover=? WHERE subject='second'").run(JSON.stringify({key}));
 assert.equal((await s.media(num,'cover',first.ticket)).status,409);assert.deepEqual(s.reads,[]);
 s.db.db.prepare("UPDATE dc_appearance SET cover=? WHERE subject='second'").run(JSON.stringify({key:otherKey}));
 s.owner.db.prepare("INSERT INTO dc_appearance VALUES('owner',1,?,?,unixepoch())").run(JSON.stringify({key}),JSON.stringify({preset:'plain'}));
 assert.equal((await s.media(num,'cover',first.ticket)).status,409);assert.deepEqual(s.reads,[]);s.owner.db.exec("DELETE FROM dc_appearance WHERE subject='owner'");
 s.items.set(key,Buffer.from('not an image'));assert.equal((await s.media(num,'cover',first.ticket)).status,503);
 s.items.set(key,jpeg);const actual=s.env.MEMBER_APPEARANCE_BUCKET.get;s.env.MEMBER_APPEARANCE_BUCKET.get=async k=>{const result=await actual(k);s.db.db.exec("UPDATE dc_appearance SET revision=revision+1 WHERE subject='first'");return result};
 assert.equal((await s.media(num,'cover',first.ticket)).status,409);
});
test('ticket expires before media lookup; suspended may be reviewed, no database writes or member content changes',async t=>{
 const s=await setup(t),now=Math.floor(Date.now()/1000);
 s.db.db.prepare("UPDATE dc_account SET until_at=? WHERE subject='first'").run(now+3600);
 const count=()=>s.db.db.prepare('SELECT total_changes() n').get().n,before=count(),m=await s.state();
 assert.equal(m.status,'停止中');
 const {operatorAppearance}=await import('./admin-appearance.mjs');
 const stale=new Request(origin+'/admin/members/appearance-image?number='+num+'&kind=cover',{headers:{Origin:host,'X-DC-Appearance':m.ticket}});
 await assert.rejects(operatorAppearance(stale,{...s.env,MEMBER_ORIGIN:origin},new Headers(),operator,now+121,async()=>{}),e=>e.status===409);
 assert.deepEqual(s.reads,[]);assert.equal((await s.media(num,'cover',m.ticket)).status,200);assert.equal(count(),before);
});

test('separate owner scope required for all appearance reads; OFF, missing, alias, unmarked or failing owner DB all fail closed',async t=>{
 const s=await setup(t),m=await s.state(),q='number='+num;
 const denied=async env=>{assert.equal((await s.req(q,{env})).status,403);assert.equal((await s.req(q+'&kind=cover',{env,image:true,ticket:m.ticket})).status,403)};
 await denied({OWNER_SCOPE_ENABLED:'0'});await denied({OWNER_MEMBERS:undefined});await denied({OWNER_MEMBERS:s.db});
 // Different binding wrapper over the same DB, not a physically separate store.
 await denied({OWNER_MEMBERS:{prepare:s.db.prepare.bind(s.db)}});
 await denied({OWNER_MEMBERS:{prepare(){throw Error('unreadable owner db')}}});
 // Dedicated marker missing and table read failure both fail closed.
 s.owner.db.exec('DELETE FROM dc_owner_store_marker');await denied({});
 s.owner.db.exec("INSERT INTO dc_owner_store_marker VALUES(1,'owner-v1')");
 await denied({OWNER_MEMBERS:{prepare(sql){if(sql.includes('dc_appearance'))throw Error('unreadable appearance');return s.owner.prepare(sql)}}});
 assert.deepEqual(s.reads,[]);
 assert.equal((await s.media(num,'cover',m.ticket)).status,200);
});

test('custom background uses the same current-owner and JPEG verification; no standard background surrogate',async t=>{
 const s=await setup(t),bg='member-appearance/'+'c'.repeat(32)+'.jpg';s.items.set(bg,jpeg);
 s.db.db.prepare("UPDATE dc_appearance SET revision=revision+1,background=? WHERE subject='first'").run(JSON.stringify({key:bg}));
 const v=await s.state();assert.deepEqual(v.background,{kind:'custom'});const image=await s.media(num,'background',v.ticket);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/jpeg');assert.deepEqual(Buffer.from(await image.arrayBuffer()),jpeg);assert.deepEqual(s.reads,[bg]);
});

test('minimal registered country/date only upon selecting one ordinary member; legacy, invalid and GLOBAL remain unset',async t=>{
 const s=await setup(t);
 const second=await s.state(other);assert.equal(second.registeredRegion,'海外（インド）');
 for(const value of ['GLOBAL','invalid<script>',null]){
  s.db.db.prepare("UPDATE dc_profile SET revision=revision+1,details=json_set(details,'$.country',?) WHERE subject='second'").run(value);
  assert.equal((await s.state(other)).registeredRegion,null);
 }
 s.db.db.prepare("UPDATE dc_profile SET revision=revision+1,details=json_remove(details,'$.country') WHERE subject='second'").run();
 assert.equal((await s.state(other)).registeredRegion,null);
 const list=await s.app.fetch(new Request(origin+'/admin/members',{headers:{Origin:host,Authorization:token}}),s.env,{});
 assert.equal(list.status,200);const body=await list.json();assert.equal(body.appearanceReadAvailable,true);
 assert.ok(body.people.every(row=>!('registeredRegion' in row)&&!('registeredDate' in row)&&!('country' in row)));
});
test('mid-media role revocation or verification failure sends no image; prior ticket is not authorization',async t=>{
 const s=await setup(t),m=await s.state(),original=s.env.MEMBER_APPEARANCE_BUCKET.get;
 s.env.MEMBER_APPEARANCE_BUCKET.get=async k=>{const result=await original(k);s.role(false);return result};
 const rejected=await s.media(num,'cover',m.ticket);assert.equal(rejected.status,403);assert.notEqual(rejected.headers.get('content-type'),'image/jpeg');
 s.role(true);
 s.env.MEMBER_APPEARANCE_BUCKET.get=async k=>{const result=await original(k);s.user({id:'99999999-1111-2222-3333-444444444444',role:'authenticated',is_anonymous:false});return result};
 assert.equal((await s.media(num,'cover',m.ticket)).status,403);
});

test('operator revocation after metadata row lookup cannot return private registration or image metadata',async t=>{
 const s=await setup(t),prior=s.db.prepare.bind(s.db);
 s.db.prepare=sql=>{const q=prior(sql);if(sql.includes('countryPreference')){const original=q.bind.bind(q);q.bind=(...v)=>{const r=original(...v),first=r.first.bind(r);r.first=async()=>{const row=await first();s.role(false);return row};return r}}return q};
 const result=await s.req('number='+num);assert.equal(result.status,403);assert.doesNotMatch(await result.text(),/QA-first|registeredRegion|registeredDate|ticket/);assert.deepEqual(s.reads,[]);
});
