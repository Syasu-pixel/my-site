import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {database,fixture} from './sqlite-test.mjs';
import {context} from './auth.mjs';
import {storage} from './storage.mjs';
import {grantFoundingMember,grantMemberBadges,growBadges} from './growth-badges.mjs';
import {articles} from './catalog.mjs';
const schema=readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8');
const now=Math.floor(Date.now()/1000),verified=now-600;
const token=i=>i.toString(16).padStart(64,'0'),key='f'.repeat(64);
const hash=(...parts)=>createHmac('sha256',key).update(JSON.stringify(parts)).digest('hex');
const code=i=>i.toString(16).toUpperCase().padStart(10,'0');
function setup(owner=false){const store=database(':memory:',false);store.db.exec(owner?schema.replace('ordinal BETWEEN 1 AND 1099511627774','ordinal IN(0,1099511627775)').replace("kind TEXT NOT NULL CHECK(kind='regular')","kind TEXT NOT NULL CHECK((ordinal=0 AND kind='personal') OR (ordinal=1099511627775 AND kind='official'))"):schema);return store}
function insert(store,i,kind='regular',mail=hash('mail','member'+i+'@example.invalid')){
 const sub='subject'+i,scope='scope'+i,auth=token(i+100);store.db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').run(i,code(i),kind,sub,mail,'member-v1');store.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(sub,mail,verified);store.db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').run(hash('session',auth),scope,sub,now,1,now+86400);return {sub,scope,auth};
}
async function bind(store,user,ownerStore=null,cookie='__Host-dcMember'){
 const env={...fixture(store),MODE:'invitation',OWNER_SCOPE:!!ownerStore,SHARED_CATALOG_DB:ownerStore};const req=new Request('https://member.example.invalid/member-api/me',{headers:{Cookie:cookie+'='+user.auth}});const c=await context(req,env,{waitUntil(){}},new Headers());c.badgeGrowth=true;c.softwareQualified=true;c.activeGameFavorites=true;const row=await c.current();return {c,row,me:()=>storage(c,row,'/me',{}),save:(before,profile)=>storage(c,row,'/profile',{scope:row.scope,revision:before.revision,profile})};
}
const editable=(m,changes={})=>({...Object.fromEntries(['name','icon','photo','stars','favorites','software','display'].map(k=>[k,m.profile[k]])),...changes});
test('real registration ledger and signed session: exactly first 15, even before profile save',async()=>{
 const store=setup();try{const users=Array.from({length:17},(_,i)=>insert(store,i+1));let awarded=0;
 for(let i=0;i<users.length;i++){const session=await bind(store,users[i]),m=await session.me();assert.equal(m.profile.earned.includes('founder'),i<15);assert.equal(m.profile.badgeAt?.founder,i<15?verified:undefined);assert.equal(session.row.verified_at,verified);awarded+=Number(m.profile.earned.includes('founder'))}
 assert.equal(awarded,15);assert.equal(store.db.prepare('SELECT count(*) n FROM dc_profile').get().n,0);
 const first=await bind(store,users[0]),before=await first.me();const profile=await first.save(before,editable(before,{name:'MemberOne',display:['founder'],stars:articles.slice(0,30),software:{gx3:{ver:'1.125F',notify:false},gt2:{ver:'1.420N',notify:false}}}));assert.ok(profile.profile.earned.includes('founder'));assert.equal(profile.profile.tiers.shelf,3);assert.equal(profile.profile.tiers.watcher,1);assert.equal(profile.profile.badgeAt.founder,verified);
 const row=store.db.prepare('SELECT details FROM dc_profile WHERE subject=?').get(users[0].sub);assert.ok(JSON.parse(row.details).earned.includes('founder'));
 const next=await first.me();await first.save(next,editable(next,{stars:[],software:{},display:['founder']}));const restored=await first.me();assert.equal(restored.profile.tiers.shelf,3);assert.equal(restored.profile.tiers.watcher,1);assert.equal(restored.profile.badgeAt.founder,verified);assert.deepEqual(restored.profile.display,['founder']);
 const later=await bind(store,users[15]),late=await later.me();await assert.rejects(later.save(late,editable(late,{name:'LateMember',display:['founder']})),/badges/);await assert.rejects(later.save(late,{...editable(late,{name:'LateMember'}),earned:['founder']}),/invalid/);
 // Retirement does not clear the ordinal; later account #18 cannot reuse slot 1.
 store.db.prepare('UPDATE dc_account SET closed_at=? WHERE subject=?').run(now-30*86400,users[0].sub);store.db.prepare('DELETE FROM dc_account WHERE subject=?').run(users[0].sub);assert.equal(store.db.prepare('SELECT subject FROM dc_number WHERE ordinal=1').get().subject,'retired:0000000001');const newUser=insert(store,18);assert.equal((await (await bind(store,newUser)).me()).profile.earned.includes('founder'),false);
 }finally{store.db.close()}
});
test('owner grants are independent from the first 15; only official can claim reserved label 運営',async()=>{
 const regular=setup(),owners=setup(true);try{
 const personal=insert(owners,0,'personal',hash('mail','owner@example.invalid')),official=insert(owners,1099511627775,'official',hash('owner-mail','official','owner@example.invalid'));const owner=await bind(owners,official,regular,'__Host-dcOwner');const personalSession=await bind(owners,personal,regular,'__Host-dcOwner');const officialBefore=await owner.me(),personalBefore=await personalSession.me();
 assert.deepEqual(new Set(officialBefore.profile.earned),new Set(['shelf','watcher','debut','master','rush','founder']));
 assert.deepEqual(officialBefore.profile.tiers,{shelf:3,watcher:3,debut:3});
 assert.deepEqual(personalBefore.profile.earned,['founder']);
 assert.deepEqual(officialBefore.profile.display,[]);assert.deepEqual(personalBefore.profile.display,[]);
 assert.equal(regular.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 assert.deepEqual(await storage(owner.c,owner.row,'/name-check',{scope:owner.row.scope,name:'運営'}),{available:true});assert.deepEqual(await storage(personalSession.c,personalSession.row,'/name-check',{scope:personalSession.row.scope,name:'運営'}),{available:false});
 const reg=insert(regular,1),ordinary=await bind(regular,reg);assert.deepEqual(await storage(ordinary.c,ordinary.row,'/name-check',{scope:ordinary.row.scope,name:'運営'}),{available:false});
 const m=await owner.me(),saved=await owner.save(m,editable(m,{name:'運営',display:['rush','debut','founder']}));assert.equal(saved.profile.name,'運営');assert.deepEqual(saved.profile.display,['rush','debut','founder']);assert.deepEqual(saved.profile.tiers,{shelf:3,watcher:3,debut:3});assert.equal(saved.profile.earned.length,6);assert.equal((await personalSession.me()).profile.name,'');assert.equal((await ordinary.me()).profile.name,'');
 const p=await personalSession.me();
 await assert.rejects(personalSession.save(p,editable(p,{name:'PersonalQA',display:['rush']})),/badges/);
 await personalSession.save(p,editable(p,{name:'PersonalQA',display:['founder']}));
 assert.deepEqual((await personalSession.me()).profile.display,['founder']);
 assert.deepEqual((await ordinary.me()).profile.earned,['founder']);
 assert.deepEqual((await owner.me()).profile.display,['rush','debut','founder']);
 }finally{regular.db.close();owners.db.close()}
});
test('founder evidence rejects invalid and future sources; old awards never revoked',()=>{
 const p={earned:[],badgeAt:{}};for(const row of [{kind:'regular',code:'0000000000',verified_at:verified},{kind:'regular',code:'0000000010',verified_at:verified},{kind:'official',code:'0000000001',verified_at:verified},{kind:'personal',code:'0000000001',verified_at:verified},{kind:'regular',code:'000000000F',verified_at:now+1},{kind:'regular',code:'000000000F',verified_at:null},{kind:'regular',code:'000000000f',verified_at:verified}])assert.strictEqual(grantFoundingMember(p,row,now),p);
 const earned=grantFoundingMember(p,{kind:'regular',code:'000000000F',verified_at:verified},now);assert.deepEqual(earned,{earned:['founder'],badgeAt:{founder:verified}});assert.strictEqual(grantFoundingMember(earned,{kind:'regular',code:'000000000F',verified_at:now},now),earned);assert.strictEqual(grantFoundingMember(earned,{kind:'regular',code:'0000000010',verified_at:now},now),earned);
 const g=growBadges(earned,{stars:[],software:{},display:['founder']},now,30);assert.equal(g.tiers.debut,3);assert.ok(g.earned.includes('founder'));assert.equal(g.badgeAt.founder,verified);
});
test('existing real owner switch API rotates session both ways and never mixes profiles',async()=>{
 const shared=setup(),owners=setup(true);try{
 const p=insert(owners,0,'personal',hash('mail','owner@example.invalid')),f=insert(owners,1099511627775,'official',hash('owner-mail','official','owner@example.invalid'));
 const p0=await bind(owners,p,shared,'__Host-dcOwner'),f0=await bind(owners,f,shared,'__Host-dcOwner');
 await p0.save(await p0.me(),editable(await p0.me(),{name:'PersonalUser'}));await f0.save(await f0.me(),editable(await f0.me(),{name:'運営'}));
 async function swap(auth){const env={...fixture(owners),MODE:'invitation',OWNER_SCOPE:true,SHARED_CATALOG_DB:shared};const headers=new Headers(),req=new Request('https://member.example.invalid/member-api/switch',{headers:{Cookie:'__Host-dcOwner='+auth}});const c=await context(req,env,{waitUntil(){}},headers);const before=await c.current();assert.deepEqual(await c.switchOwner(before),{switched:true});const next=headers.getSetCookie().find(c=>c.startsWith('__Host-dcOwner=')).split(';')[0].split('=')[1];return {next,old:before.kind};}
 const toF=await swap(p.auth);assert.equal(toF.old,'personal');const asF=await bind(owners,{auth:toF.next},shared,'__Host-dcOwner');assert.equal((await asF.me()).profile.name,'運営');assert.equal(asF.row.kind,'official');await assert.rejects(bind(owners,p,shared,'__Host-dcOwner'),/login/);
 const toP=await swap(toF.next);assert.equal(toP.old,'official');const asP=await bind(owners,{auth:toP.next},shared,'__Host-dcOwner');assert.equal((await asP.me()).profile.name,'PersonalUser');assert.equal(asP.row.kind,'personal');await assert.rejects(bind(owners,{auth:toF.next},shared,'__Host-dcOwner'),/login/);
 assert.equal(shared.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
 }finally{shared.db.close();owners.db.close()}
});

test('owner special grants require the exact authenticated owner scope, role, number and verification',()=>{
 const blank={earned:[],badgeAt:{},tiers:{}};
 const official={code:'FFFFFFFFFF',kind:'official',verified_at:verified},personal={code:'0000000000',kind:'personal',verified_at:verified};
 for(const row of [official,personal])assert.strictEqual(grantMemberBadges(blank,row,now,false),blank);
 for(const row of [{...official,code:'000000000F'},{...official,verified_at:now+1},{...official,verified_at:null},{...personal,kind:'official'},{...personal,code:'FFFFFFFFFF'},{kind:'regular',code:'0000000001',verified_at:verified}])assert.strictEqual(grantMemberBadges(blank,row,now,true),blank);
 const result=grantMemberBadges(blank,official,now,true);assert.equal(result.earned.length,6);assert.deepEqual(result.tiers,{shelf:3,watcher:3,debut:3});
 assert.deepEqual(grantMemberBadges(result,official,now+5,true),result);assert.deepEqual(blank,{earned:[],badgeAt:{},tiers:{}});
});
