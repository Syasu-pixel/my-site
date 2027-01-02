import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {database} from '../sqlite-test.mjs';
import {assess} from './librepcb-audit.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';
import {directory} from '../release/v39-assets/directory.mjs';import {officialLink} from '../release/v39-assets/official-links.mjs';
import {parseVersion} from './version-compare.mjs';import {parseVersion as clientVersion} from '../release/v39-assets/version-compare.mjs';
import {collectNative,nativeIds,nativeGroups,runNativeAudit} from './native-audit.mjs';
import {acceptSnapshot,signNativeSnapshot,needsUpdate} from './snapshot.mjs';import {operatorAudit} from './admin-audit.mjs';import {softwareCatalog} from './catalog-service.mjs';
const text=p=>readFileSync(new URL(p,import.meta.url),'utf8'),fixture=JSON.parse(text('librepcb-fixture.json'));
const L=qualified.librepcb.source,I='https://api.github.com/repos/LibrePCB/LibrePCB/releases?per_page=10',S='https://librepcb.org/download/';
const now=Date.parse('2027-01-01T15:00:00Z')/1000,opts={now:new Date(now*1000)};
function source(){return new Map([[L,JSON.stringify(fixture.latest)],[I,JSON.stringify(fixture.index)],[S,fixture.download]])}
function mock(src=source(),redirect=false){const calls=[];return {calls,src,fetcher:async(u,init)=>{calls.push(u);assert([L,I,S].includes(u));assert.equal(init.redirect,'error');const r=new Response(src.get(u)||'',{status:src.has(u)?200:403});Object.defineProperty(r,'url',{value:redirect&&u===S?'https://invalid.example/':u});return r}}}
function store(){const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','../release/notifications.sql','schema.sql'])db.db.exec(text(p));return db}
test('exact stable tag and verified English links, JA fallback, seed not fresh',()=>{
 const a=assess(fixture.latest,fixture.index,fixture.download,opts);assert.equal(a.latest,'2.1.1');assert.equal(a.releaseId,338646461);
 assert.equal(directory.length,216);assert.equal(new Set(directory.map(x=>x.id)).size,216);assert.equal(Object.keys(qualified).length,97);assert.equal(nativeIds.length,40);assert.equal(nativeGroups.length,24);assert.deepEqual(nativeGroups.at(-2),['librepcb']);
 const entry=directory.find(x=>x.id==='librepcb');for(const k of ['product','release','download','manual']){assert.equal(officialLink(entry,k,'en',L).verified,true);assert.equal(officialLink(entry,k,'ja',L).language,'en');assert.equal(officialLink(entry,k,'ja',L).verified,false)}
 for(const v of ['2.1.1-rc1','2.1','02.1.1','v2.1.1','2.1.1.0']){assert.equal(parseVersion(v,'librepcb_stable'),null);assert.equal(clientVersion(v,'librepcb_stable'),null)}
 assert.equal(priorCatalog.librepcb.source_status,'error');
});
test('reject mismatched stable downloads, foreign IDs, duplicate, future or rollback',()=>{
 const f=()=>structuredClone(fixture);for(const mutate of [x=>{x.latest.prerelease=true},x=>{x.latest.html_url='https://example.com/'},x=>{x.index[0].id=1},x=>{x.index.push(x.index[0])},x=>{x.latest.published_at='2030-01-01T00:00:00Z'},x=>{x.download=x.download.replace('2.1.1</p>','2.1.2</p>')},x=>{x.download=x.download.replace('download.librepcb.org','example.com')},x=>{x.download+=x.download}]){
 const x=f();mutate(x);assert.throws(()=>assess(x.latest,x.index,x.download,opts))}
 assert.throws(()=>assess(fixture.latest,fixture.index,fixture.download,{...opts,previousTag:'2.2.0'}));assert.throws(()=>assess(fixture.latest,fixture.index,fixture.download,{...opts,previousDate:'2026-06-13'}));
});
test('actual native collector needs all three exact endpoints; notify opt-in only',async()=>{
 const f=mock(),r=await collectNative(now,null,f.fetcher,['librepcb']);assert.deepEqual(f.calls,[L,I,S]);assert.equal(r.results.librepcb,'ok');assert.equal(r.records.librepcb.version,'2.1.1');
 assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:true,ver:'2.1.0'},now),true);assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:false,ver:'2.1.0'},now),false);assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:true,ver:'2.1.1'},now),false);assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:true,ver:'2.2.0-rc1'},now),false);assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:true,ver:'2.1.0'},now+86401),false);
});
test('native errors or redirect preserve last verified value, no fresh notification',async()=>{
 const old=structuredClone(priorCatalog);old.librepcb={...old.librepcb,source_status:'ok'};for(const u of [L,I,S,null]){const src=source();if(u)src.delete(u);const r=await collectNative(now,old,mock(src,!u).fetcher,['librepcb']);assert.equal(r.results.librepcb,'source_or_format_error');assert.deepEqual(r.records.librepcb,{...old.librepcb,source_status:'error'});assert.equal(needsUpdate('librepcb',r.records.librepcb,{notify:true,ver:'2.1.0'},now),false)}
});
test('95→97 signed D1 roster transition, prior 95 preserved, explicit admin/catalog freshness only after dedicated tick',async()=>{
 const db=store(),env={MEMBERS:db,SOFTWARE_AUDIT_KEY:'a'.repeat(64),MEMBER_SOFTWARE_CATALOG_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'0'},oldTime=now-600,records=structuredClone(priorCatalog);
 delete records.librepcb;delete records.fritzing;assert.equal(Object.keys(records).length,95);const oldraw=JSON.stringify({stamp:oldTime,records}),sign=await signNativeSnapshot(env,oldraw),digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(oldraw))).toString('hex');
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(oldTime,digest,JSON.stringify(records)).run();
 assert.equal((await acceptSnapshot(env,oldraw,sign,oldTime)).repeated,true);
 const incomplete=JSON.stringify({stamp:now,records});await assert.rejects(acceptSnapshot(env,incomplete,await signNativeSnapshot(env,incomplete),now));
 const req=new Request('https://members.denkicontrol.com/admin/members/software-audit'),ctx={now,stmt:(sql,...a)=>db.prepare(sql).bind(...a)};
 assert.equal((await(await operatorAudit(req,env,new Headers(),now)).json()).records.find(x=>x.id==='librepcb').status,'error');
 assert.equal((await softwareCatalog(ctx,{}, {scope:'synthetic'},env)).records.librepcb.source_status,'error');
 const f=mock();assert.deepEqual(await runNativeAudit(env,now,f.fetcher),{enabled:false});assert.equal(f.calls.length,0);
 env.SOFTWARE_NATIVE_AUDIT_ENABLED='1';const prefix='native-audit:'+new Date(now*1000).toISOString().slice(0,10)+':';for(let i=0;i<nativeGroups.length;i++)if(i!==nativeGroups.length-2)db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind(prefix+i,now-600).run();
 const tick=await runNativeAudit(env,now,f.fetcher);assert.equal(tick.group,nativeGroups.length-2);assert.equal(tick.checked,1);assert.deepEqual(f.calls,[L,I,S]);const payload=JSON.parse(db.prepare('SELECT payload FROM dc_software_snapshot WHERE id=1').first().payload);
 assert.equal(Object.keys(payload).length,97);for(const [id,p] of Object.entries(records)){assert.equal(payload[id].version,p.version);assert.equal(payload[id].checked_at,p.checked_at)}
 const after=await(await operatorAudit(req,env,new Headers(),now)).json();assert.equal(after.activeFresh,1);assert.equal(after.nativeRules,40);assert.equal(after.records.find(x=>x.id==='librepcb').catalogMaker,'LibrePCB Project');assert.equal(after.records.find(x=>x.id==='librepcb').live,true);assert.equal(db.prepare('SELECT count(*) n FROM dc_account').first().n,0);assert.equal(db.prepare('SELECT count(*) n FROM dc_software_delivery').first().n,0);
});
