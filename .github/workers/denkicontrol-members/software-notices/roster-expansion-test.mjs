import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {database} from '../sqlite-test.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';
import {directory} from '../release/v39-assets/directory.mjs';import {officialLink} from '../release/v39-assets/official-links.mjs';import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
import {acceptSnapshot,signNativeSnapshot,needsUpdate} from './snapshot.mjs';import {runNativeAudit,nativeGroups,nativeIds} from './native-audit.mjs';
import {mirrorOwnerSnapshot} from '../release/service.mjs';import {softwareCatalog} from './catalog-service.mjs';import {operatorAudit} from './admin-audit.mjs';
import {parseProduct as ftdwProduct,parseNote as ftdwNote} from './external/rockwell-ftdw.mjs';
const legacy=JSON.parse(readFileSync(new URL('legacy91-snapshot-fixture.json',import.meta.url),'utf8')),additions=['ftdw','logix','bricscad','openscad','librepcb','fritzing'],oldTime=Date.parse('2026-12-30T12:55:00Z')/1000,now=Date.parse('2027-01-01T15:00:00Z')/1000;
const content=p=>readFileSync(new URL(p,import.meta.url),'utf8');
function store(){const d=database(':memory:',false);for(const p of ['../pilot/schema.sql','../release/notifications.sql','schema.sql'])d.db.exec(content(p));return d;}
test('97 qualified, 216 unique display rows; added versions are historical only and exact localized fallback labeled',()=>{
 assert.equal(Object.keys(legacy).length,91);assert.equal(Object.keys(qualified).length,97);assert.equal(directory.length,216);
 assert.equal(new Set(directory.map(x=>x.id)).size,216);assert.deepEqual(Object.keys(qualified).filter(x=>!Object.hasOwn(legacy,x)),additions);
 for(const id of Object.keys(legacy)){assert.equal(qualified[id].source,legacy[id].source);assert.equal(qualified[id].adapter,legacy[id].adapter);}
 for(const id of additions){const q=qualified[id],p=priorCatalog[id],m=directory.find(x=>x.id===id);assert.equal(p.source_status,'error');assert.equal(p.source,q.source);assert(parseVersion(p.version,q.adapter));assert.equal(needsUpdate(id,p,{notify:true,ver:'1.00.00'},now),false);assert.equal(nativeIds.includes(id),(['openscad','librepcb','fritzing'].includes(id)));
  for(const lang of ['ja','en'])for(const kind of ['product','manual','release','download']){const link=officialLink(m,kind,lang,p.source);assert.equal(new URL(link.url).protocol,'https:');if(lang==='ja'&&((['openscad','librepcb','fritzing'].includes(id))||kind==='release'&&id!=='bricscad')){assert.equal(link.verified,false);assert.equal(link.language,'en');}else{assert.equal(link.verified,true);assert.equal(link.language,lang);}}
 }
 assert.equal(nativeIds.length,40);assert.equal(nativeGroups.length,24);
 assert.equal(compareQualifiedVersions('2.00.00','1.00.00','rockwell_pcdc_ftdw'),1);
 assert.equal(compareQualifiedVersions('39.00.01','39.00.00','rockwell_pcdc_logix'),1);
 assert.equal(compareQualifiedVersions('27.1.07','27.1.6','bricscad_windows'),1);
});
test('signed old 91 receipt remains readable; 97 first native update safely adds only error rows; owner mirror never modifies members',async()=>{
 const d=store(),owner=store(),env={MEMBERS:d,SOFTWARE_AUDIT_KEY:'a'.repeat(64),SOFTWARE_NATIVE_AUDIT_ENABLED:'1',MEMBER_SOFTWARE_CATALOG_ENABLED:'1'};
 const old=JSON.stringify({stamp:oldTime,records:legacy}),signature=await signNativeSnapshot(env,old);
 const digest=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(old))).toString('hex');
 // Seed the exact previous authenticated-format 91-entry receipt; current validator must
 // preserve an idempotent already-accepted receipt but reject a new incomplete package.
 d.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(oldTime,digest,JSON.stringify(legacy)).run();
 assert.equal((await acceptSnapshot(env,old,signature,oldTime)).repeated,true);
 const incomplete=JSON.stringify({stamp:now,records:legacy});await assert.rejects(acceptSnapshot(env,incomplete,await signNativeSnapshot(env,incomplete),now));
 const c={now,stmt:(sql,...args)=>d.prepare(sql).bind(...args)};
 const previous=await softwareCatalog(c,{}, {scope:'synthetic'},env);assert.equal(Object.keys(previous.records).length,97);
 for(const id of additions)assert.equal(previous.records[id].source_status,'error');
 const oldScope={...env,MEMBERS:owner,SHARED_CATALOG_DB:d,OWNER_SCOPE:true};
 assert.equal(await mirrorOwnerSnapshot(oldScope),true);
 assert.equal(owner.prepare('SELECT digest FROM dc_software_snapshot').first().digest,digest);
 // A real first tick with captured official Keyence fixtures and no external requests.
 const f=JSON.parse(content('native-audit-fixtures.json')),sf=f['softvt-fixtures.json'],payload=cards=>'prefix var supportCards = '+JSON.stringify({cards})+'; suffix';
 const source=new Map(Object.entries(f['keyence-fixtures.json']).map(([u,r])=>[u,payload(r)]));source.set('https://www.keyence.com/support/user/controls/hmi/software/update/',payload(sf['softvt-en']));source.set('https://www.keyence.com/support/user/controls/installer/',payload(sf['softvt-en-installer']));
 const tick=await runNativeAudit(env,now,async u=>{assert(source.has(u));const r=new Response(source.get(u));Object.defineProperty(r,'url',{value:u});return r});
 assert.equal(tick.checked,2);
 const row=d.prepare('SELECT stamp,digest,payload FROM dc_software_snapshot').first(),updated=JSON.parse(row.payload);assert.equal(Object.keys(updated).length,97);
 for(const id of additions){assert.equal(updated[id].source_status,'error');assert.equal(updated[id].version,priorCatalog[id].version);assert.equal(needsUpdate(id,updated[id],{notify:true,ver:'1.00.00'},now),false);}
 for(const [id,r] of Object.entries(legacy))if(!nativeGroups[0].includes(id)){assert.equal(updated[id].version,r.version);assert.equal(updated[id].checked_at,r.checked_at);}
 assert.equal(await mirrorOwnerSnapshot(oldScope),true);assert.equal(owner.prepare('SELECT digest FROM dc_software_snapshot').first().digest,row.digest);
 assert.equal((await softwareCatalog(c,{}, {scope:'synthetic'},oldScope)).records.bricscad.source_status,'error');
 const audit=await(await operatorAudit(new Request('https://members.denkicontrol.com/admin/members/software-audit'),env,new Headers(),now)).json();assert.equal(audit.activeFresh,2);assert.equal(audit.records.length,97);
 for(const id of additions){const r=audit.records.find(x=>x.id===id);assert.equal(r.live,false);assert.equal(r.automated,(['openscad','librepcb','fritzing'].includes(id)));assert.equal(r.catalogName,qualified[id].name);}
 for(const db of [d,owner]){assert.equal(db.prepare('SELECT count(*) n FROM dc_account').first().n,0);assert.equal(db.prepare('SELECT count(*) n FROM dc_software_delivery').first().n,0);}
});
test('FactoryTalk product and matched release note preserve exact captured prior version',()=>{
 const match=ftdwProduct(content('ftdw-product-compact.html'));const out=ftdwNote(content('ftdw-note-compact.html'),match);assert.equal(out.version,'2.00.00');assert.equal(out.released_on,'2026-12');
});
import {parseProduct as logixProduct,parseNote as logixNote,collectRockwellLogix} from './external/rockwell-logix.mjs';
test('Logix exact HTTP200 captured product/menu and matched release note; wrong version and portal failed closed',async()=>{
 const h=content('logix-product-compact.html'),n=content('logix-note-compact.html'),obs=JSON.parse(content('logix-observation.json'));
 const r=logixProduct(h);assert.equal(r.version,obs.version);assert.equal(r.note,obs.release_note.url);
 assert.deepEqual(logixNote(n,r),{version:obs.version,released_on:obs.released_on});
 assert.throws(()=>logixNote(n.replace('39.00.01','39.00.00'),r));
 const out=await collectRockwellLogix(priorCatalog.logix,Date.parse(obs.observed_at)/1000,async u=>{assert([obs.product.url,obs.release_note.url].includes(u));const res=new Response(u===obs.product.url?h:n);Object.defineProperty(res,'url',{value:u});return res});
 assert.equal(out.source_status,'ok');assert.equal(out.version,obs.version);
 const fail=await collectRockwellLogix(priorCatalog.logix,Date.parse(obs.observed_at)/1000,async()=>new Response('',{status:403}));assert.equal(fail.source_status,'error');assert.equal(fail.version,obs.version);
});
