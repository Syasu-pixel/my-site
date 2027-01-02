import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';import {database} from '../sqlite-test.mjs';
import {assess} from './openscad-audit.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';import {directory} from '../release/v39-assets/directory.mjs';import {officialLink} from '../release/v39-assets/official-links.mjs';import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
import {collectNative,nativeIds,nativeGroups,runNativeAudit} from './native-audit.mjs';import {validateSnapshot,acceptSnapshot,signNativeSnapshot,needsUpdate} from './snapshot.mjs';import {operatorAudit} from './admin-audit.mjs';import {softwareCatalog} from './catalog-service.mjs';
const text=(x)=>read(new URL(x,import.meta.url),'utf8'),data=x=>JSON.parse(text(x));
const L=qualified.openscad.source,I='https://api.github.com/repos/openscad/openscad/releases?per_page=15',S='https://openscad.org/inc/releases.js';
const now=Date.parse('2027-01-01T15:00:00Z')/1000;
const opts={now:new Date(now*1000)};
function sources(refetch=false){
 return new Map([[L,text(refetch?'openscad-latest-refetch-fixture.json':'openscad-latest-fixture.json')],[I,text(refetch?'openscad-index-refetch-fixture.json':'openscad-index-fixture.json')],[S,text('openscad-release-fixture.js')]]);
}
function make(src=sources(),opts={}){
 const calls=[];
 return {calls,src,fetcher:async (u,init)=>{calls.push(u);assert([L,I,S].includes(u));assert.equal(init.redirect,'error');const r=new Response(src.get(u)||'',{status:src.has(u)?200:403});Object.defineProperty(r,'url',{value:opts.redirectFor===u?'https://bad.invalid/':u});return r;}};
}
function store(){const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','../release/notifications.sql','schema.sql'])db.db.exec(text(p));return db}
test('time-separated exact public stable observations agree; independent release day is UTC publication, RC2 excluded',()=>{
 const first=sources(),second=sources(true),a=assess(JSON.parse(first.get(L)),JSON.parse(first.get(I)),first.get(S),opts),b=assess(JSON.parse(second.get(L)),JSON.parse(second.get(I)),second.get(S),opts);
 assert.equal(a.latest,'2021.01');assert.deepEqual(a,b);assert.equal(a.publishedAtUTC,'2021-02-07T00:14:34Z');assert.equal(a.releaseId,37528820);
 assert.equal(JSON.parse(second.get(I))[0].tag_name,'openscad-2026.12-RC2');assert.equal(JSON.parse(second.get(I))[0].prerelease,true);
 assert.equal(qualified.openscad.adapter,'openscad_stable');assert.equal(priorCatalog.openscad.source_status,'error');assert.equal(nativeIds.filter(x=>x==='openscad').length,1);assert.deepEqual(nativeGroups.at(-3),['openscad']);
 for(const x of ['2026.12-RC2','2021.1','2021.01.1','2026.13'])assert.equal(parseVersion(x,qualified.openscad.adapter),null);
 assert.deepEqual(parseVersion('2021.01',qualified.openscad.adapter),[2021,1]);
 assert.equal(compareQualifiedVersions('2021.01','2019.05',qualified.openscad.adapter),1);
 assert.equal(directory.filter(p=>p.id==='openscad').length,1);
 for(const k of ['product','release','download','manual']){
  assert.equal(officialLink(directory.find(p=>p.id==='openscad'),k,'ja',L).language,'en');
  assert.equal(officialLink(directory.find(p=>p.id==='openscad'),k,'ja',L).verified,false);
  assert.equal(officialLink(directory.find(p=>p.id==='openscad'),k,'en',L).verified,true);
 }
});
test('all three fixed source URLs required, one group, only actual native success emits OK',async()=>{
 const f=make(sources(true)),r=await collectNative(now,null,f.fetcher,['openscad']);
 assert.deepEqual(f.calls,[L,I,S]);assert.equal(r.results.openscad,'ok');assert.equal(r.records.openscad.version,'2021.01');
 assert.equal(r.records.openscad.checked_at,new Date(now*1000).toISOString());assert.equal(r.records.openscad.released_on,'2021-02-07');
 assert.equal(needsUpdate('openscad',r.records.openscad,{notify:true,ver:'2021.01'},now),false);
 assert.equal(needsUpdate('openscad',r.records.openscad,{notify:false,ver:'2019.05'},now),false);
 assert.equal(needsUpdate('openscad',r.records.openscad,{notify:true,ver:'2026.12-RC2'},now),false);
 assert.equal(needsUpdate('openscad',r.records.openscad,{notify:true,ver:'2019.05'},now),true);
 assert.equal(needsUpdate('openscad',r.records.openscad,{notify:true,ver:'2019.05'},now+86401),false);
 assert.equal(r.records.gx3.source_status,'blocked');
});
test('403, redirect, RC pointer, malicious source, malformed list, different dates, rollback all retain previous untouched',async()=>{
 const prior=structuredClone(priorCatalog);prior.openscad={...prior.openscad,source_status:'ok',checked_at:new Date((now-60)*1000).toISOString()};
 const cases=[f=>f.src.delete(L),f=>f.src.delete(I),f=>f.src.delete(S),f=>f.src.set(S,f.src.get(S).replaceAll('files.openscad.org','example.invalid')),f=>f.src.set(I,'[]'),f=>f.src.set(L,JSON.stringify(JSON.parse(f.src.get(I))[0])),f=>f.src.set(L,f.src.get(L).replace('2021-02-07T00:14:34Z','2021-02-08T00:14:34Z'))];
 for(const modify of cases){const f=make();modify(f);const r=await collectNative(now,prior,f.fetcher,['openscad']);assert.equal(r.results.openscad,'source_or_format_error');assert.deepEqual(r.records.openscad,{...prior.openscad,source_status:'error'});assert.equal(needsUpdate('openscad',r.records.openscad,{notify:true,ver:'2019.05'},now),false);}
 const f=make(sources(),{redirectFor:S});const redir=await collectNative(now,prior,f.fetcher,['openscad']);assert.equal(redir.results.openscad,'source_or_format_error');
 const old=structuredClone(prior);old.openscad.version='2027.01';const rollback=await collectNative(now,old,make().fetcher,['openscad']);assert.equal(rollback.results.openscad,'source_or_format_error');assert.equal(rollback.records.openscad.version,'2027.01');
});
test('actual isolated 94→97 signed snapshot preserves existing rows, missing new stamp rejected; admin success after dedicated group only',async()=>{
 const db=store(),env={MEMBERS:db,SOFTWARE_AUDIT_KEY:'a'.repeat(64),MEMBER_SOFTWARE_CATALOG_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'0'},oldTime=now-600;
 const records=structuredClone(priorCatalog);delete records.openscad;delete records.librepcb;delete records.fritzing;assert.equal(Object.keys(records).length,94);
 const oldraw=JSON.stringify({stamp:oldTime,records}),sig=await signNativeSnapshot(env,oldraw),digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(oldraw))).toString('hex');
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(oldTime,digest,JSON.stringify(records)).run();
 assert.equal((await acceptSnapshot(env,oldraw,sig,oldTime)).repeated,true);
 const incomplete=JSON.stringify({stamp:now,records});await assert.rejects(acceptSnapshot(env,incomplete,await signNativeSnapshot(env,incomplete),now));
 const r=new Request('https://members.denkicontrol.com/admin/members/software-audit');
 let before=await(await operatorAudit(r,env,new Headers(),now)).json();assert.equal(before.records.length,97);assert.equal(before.activeFresh,0);assert.equal(before.records.find(x=>x.id==='openscad').status,'error');
 const ctx={now,stmt:(sql,...args)=>db.prepare(sql).bind(...args)};const c=await softwareCatalog(ctx,{}, {scope:'synthetic'},env);assert.equal(c.records.openscad.source_status,'error');
 // Disabled native path makes no requests, flags unrelated to notification untouched.
 const f=make(sources(true));assert.deepEqual(await runNativeAudit(env,now,f.fetcher),{enabled:false});assert.equal(f.calls.length,0);
 env.SOFTWARE_NATIVE_AUDIT_ENABLED='1';const prefix='native-audit:'+new Date(now*1000).toISOString().slice(0,10)+':';
 for(let i=0;i<nativeGroups.length;i++)if(i!==nativeGroups.length-3)db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind(prefix+i,now-600).run();
 const tick=await runNativeAudit(env,now,f.fetcher);assert.equal(tick.group,nativeGroups.length-3);assert.equal(tick.checked,1);assert.deepEqual(f.calls,[L,I,S]);
 const payload=JSON.parse(db.prepare('SELECT payload FROM dc_software_snapshot WHERE id=1').first().payload);
 assert.equal(Object.keys(payload).length,97);assert.equal(payload.openscad.source_status,'ok');
 for(const [id,p] of Object.entries(records)){assert.equal(payload[id].version,p.version);assert.equal(payload[id].checked_at,p.checked_at);}
 const after=await(await operatorAudit(r,env,new Headers(),now)).json();assert.equal(after.activeFresh,1);assert.equal(after.nativeRules,40);assert.equal(after.records.find(x=>x.id==='openscad').catalogMaker,'OpenSCAD Project');assert.equal(after.records.find(x=>x.id==='openscad').live,true);
 assert.equal(db.prepare('SELECT count(*) n FROM dc_account').first().n,0);assert.equal(db.prepare('SELECT count(*) n FROM dc_software_delivery').first().n,0);
 assert.equal((await runNativeAudit(env,now+600,f.fetcher)).allAttempted,true);
});
