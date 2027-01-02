import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {database} from '../sqlite-test.mjs';
import {assess} from './fritzing-audit.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';
import {directory} from '../release/v39-assets/directory.mjs';import {officialLink} from '../release/v39-assets/official-links.mjs';
import {parseVersion} from './version-compare.mjs';import {parseVersion as clientVersion} from '../release/v39-assets/version-compare.mjs';
import {collectNative,nativeIds,nativeGroups,runNativeAudit} from './native-audit.mjs';
import {acceptSnapshot,signNativeSnapshot,needsUpdate} from './snapshot.mjs';import {operatorAudit} from './admin-audit.mjs';import {softwareCatalog} from './catalog-service.mjs';
const text=p=>readFileSync(new URL(p,import.meta.url),'utf8'),fixture=JSON.parse(text('fritzing-fixture.json'));
const L=qualified.fritzing.source,I='https://fritzing.org/',S='https://fritzing.org/download/';
const now=Date.parse('2027-01-01T15:00:00Z')/1000,opts={now:new Date(now*1000)};
function source(){return new Map([[L,fixture.history],[I,fixture.home],[S,fixture.download]])}
function mock(src=source(),redirect=false){const calls=[];return {calls,src,fetcher:async(u,init)=>{calls.push(u);assert([L,I,S].includes(u));assert.equal(init.redirect,'error');const r=new Response(src.get(u)||'',{status:src.has(u)?200:403});Object.defineProperty(r,'url',{value:redirect&&u===S?'https://invalid.example/':u});return r}}}
function store(){const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','../release/notifications.sql','schema.sql'])db.db.exec(text(p));return db}
test('exact stable tag and verified English links, JA fallback, seed not fresh',()=>{
 const a=assess(fixture.history,fixture.home,fixture.download,opts);assert.equal(a.latest,'1.0.8');assert.equal(a.releasedOn,'2026-08-12');
 assert.equal(directory.length,216);assert.equal(new Set(directory.map(x=>x.id)).size,216);assert.equal(Object.keys(qualified).length,97);assert.equal(nativeIds.length,40);assert.equal(nativeGroups.length,24);assert.deepEqual(nativeGroups.at(-1),['fritzing']);
 const entry=directory.find(x=>x.id==='fritzing');for(const k of ['product','release','download','manual']){assert.equal(officialLink(entry,k,'en',L).verified,true);assert.equal(officialLink(entry,k,'ja',L).language,'en');assert.equal(officialLink(entry,k,'ja',L).verified,false)}
 for(const v of ['1.0.8-rc1','1.0','01.0.8','v1.0.8','1.0.8.0']){assert.equal(parseVersion(v,'fritzing_stable'),null);assert.equal(clientVersion(v,'fritzing_stable'),null)}
 assert.equal(priorCatalog.fritzing.source_status,'error');
});
test('reject mismatched stable downloads, foreign IDs, duplicate, future or rollback',()=>{
 const f=()=>structuredClone(fixture);
 for(const mutate of [x=>{x.home=x.home.replace('1.0.8','1.0.8-rc1')},x=>{x.download=x.download.replace('/releases/1-0-8','/releases/9-0-8')},x=>{x.history=x.history.replace('August 12','August 13')},x=>{x.history=x.history.replace('Version 1.0.8','Version 1.0.9')},x=>{x.home=x.home.replace('August 12, 2026','August 32, 2026')},x=>{x.download=x.download.replace('Download Fritzing','Other product')},x=>{x.home+=x.home},x=>{x.history+=x.history}]){const x=f();mutate(x);assert.throws(()=>assess(x.history,x.home,x.download,opts))}
 assert.throws(()=>assess(fixture.history,fixture.home,fixture.download,{...opts,previousTag:'1.0.9'}));assert.throws(()=>assess(fixture.history,fixture.home,fixture.download,{...opts,previousDate:'2026-08-13'}));

});
test('actual native collector needs all three exact endpoints; notify opt-in only',async()=>{
 const f=mock(),r=await collectNative(now,null,f.fetcher,['fritzing']);assert.deepEqual(f.calls,[L,I,S]);assert.equal(r.results.fritzing,'ok');assert.equal(r.records.fritzing.version,'1.0.8');
 assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:true,ver:'1.0.7'},now),true);assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:false,ver:'1.0.7'},now),false);assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:true,ver:'1.0.8'},now),false);assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:true,ver:'1.0.9-rc1'},now),false);assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:true,ver:'1.0.7'},now+86401),false);
});
test('native errors or redirect preserve last verified value, no fresh notification',async()=>{
 const old=structuredClone(priorCatalog);old.fritzing={...old.fritzing,source_status:'ok'};for(const u of [L,I,S,null]){const src=source();if(u)src.delete(u);const r=await collectNative(now,old,mock(src,!u).fetcher,['fritzing']);assert.equal(r.results.fritzing,'source_or_format_error');assert.deepEqual(r.records.fritzing,{...old.fritzing,source_status:'error'});assert.equal(needsUpdate('fritzing',r.records.fritzing,{notify:true,ver:'1.0.7'},now),false)}
});
test('96→97 signed D1 roster transition, prior 96 preserved, explicit admin/catalog freshness only after dedicated tick',async()=>{
 const db=store(),env={MEMBERS:db,SOFTWARE_AUDIT_KEY:'a'.repeat(64),MEMBER_SOFTWARE_CATALOG_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'0'},oldTime=now-600,records=structuredClone(priorCatalog);
 delete records.fritzing;assert.equal(Object.keys(records).length,96);const oldraw=JSON.stringify({stamp:oldTime,records}),sign=await signNativeSnapshot(env,oldraw),digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(oldraw))).toString('hex');
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(oldTime,digest,JSON.stringify(records)).run();
 assert.equal((await acceptSnapshot(env,oldraw,sign,oldTime)).repeated,true);
 const incomplete=JSON.stringify({stamp:now,records});await assert.rejects(acceptSnapshot(env,incomplete,await signNativeSnapshot(env,incomplete),now));
 const req=new Request('https://members.denkicontrol.com/admin/members/software-audit'),ctx={now,stmt:(sql,...a)=>db.prepare(sql).bind(...a)};
 assert.equal((await(await operatorAudit(req,env,new Headers(),now)).json()).records.find(x=>x.id==='fritzing').status,'error');
 assert.equal((await softwareCatalog(ctx,{}, {scope:'synthetic'},env)).records.fritzing.source_status,'error');
 const f=mock();assert.deepEqual(await runNativeAudit(env,now,f.fetcher),{enabled:false});assert.equal(f.calls.length,0);
 env.SOFTWARE_NATIVE_AUDIT_ENABLED='1';const prefix='native-audit:'+new Date(now*1000).toISOString().slice(0,10)+':';for(let i=0;i<nativeGroups.length-1;i++)db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind(prefix+i,now-600).run();
 const tick=await runNativeAudit(env,now,f.fetcher);assert.equal(tick.group,nativeGroups.length-1);assert.equal(tick.checked,1);assert.deepEqual(f.calls,[L,I,S]);const payload=JSON.parse(db.prepare('SELECT payload FROM dc_software_snapshot WHERE id=1').first().payload);
 assert.equal(Object.keys(payload).length,97);for(const [id,p] of Object.entries(records)){assert.equal(payload[id].version,p.version);assert.equal(payload[id].checked_at,p.checked_at)}
 const after=await(await operatorAudit(req,env,new Headers(),now)).json();assert.equal(after.activeFresh,1);assert.equal(after.nativeRules,40);assert.equal(after.records.find(x=>x.id==='fritzing').catalogMaker,'Friends-of-Fritzing e.V.');assert.equal(after.records.find(x=>x.id==='fritzing').live,true);assert.equal(db.prepare('SELECT count(*) n FROM dc_account').first().n,0);assert.equal(db.prepare('SELECT count(*) n FROM dc_software_delivery').first().n,0);
});
