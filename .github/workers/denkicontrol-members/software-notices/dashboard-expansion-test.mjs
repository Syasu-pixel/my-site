import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';
const source=readFileSync(new URL('../../../../admin/software-audit.mjs',import.meta.url),'utf8');
const start=source.indexOf('function mergeExpansionRows('),end=source.indexOf('function render(captured)',start);const merge=vm.runInNewContext(source.slice(start,end)+'\nmergeExpansionRows');
const now=Date.parse('2027-01-01T03:00:00Z'),makers={ftdw:'ロックウェル・オートメーション',logix:'ロックウェル・オートメーション',bricscad:'Octave / Bricsys'};
const rows=Object.keys(makers).map(id=>({id,catalogName:qualified[id].name,catalogMaker:makers[id],source:qualified[id].source,status:'error',version:priorCatalog[id].version,last_success:priorCatalog[id].checked_at,last_attempt:null,automated:false,live:false}));
test('dashboard adds only two new target rows and promotes existing unqualified Logix; disabled mode never invents normal',()=>{
 const old=[{id:'logix',name:'Studio 5000 Logix Designer',maker:'Rockwell',status:'unqualified',source:null,last_success:null},{id:'softvt',status:'ok',source:qualified.softvt.source}];
 const result=merge(old,{mode:'disabled',records:rows},now);
 assert.equal(result.length,4);assert.equal(result.filter(x=>x.id==='logix').length,1);assert.equal(result.find(x=>x.id==='softvt'),old[1]);
 for(const id of Object.keys(makers)){const r=result.find(x=>x.id===id);assert.equal(r.status,'blocked');assert.equal(r.source,qualified[id].source);assert.equal(r.version,priorCatalog[id].version);}
 assert.equal(old.length,2);assert.equal(old[0].status,'unqualified');
});
test('unknown/forged/malformed additions never appear; live status needs actual verified mode and fresh source',()=>{
 const bad=[{...rows[0],source:'https://example.invalid/'},{...rows[1],catalogName:'Fake'},{...rows[2],id:'unknown'},{...rows[2],version:'27.1.07foo'}];
 assert.equal(merge([],{mode:'native',records:bad},now).length,0);
 const a={...rows[2],status:'ok',automated:true,live:true,last_success:new Date(now-1000).toISOString()};
 assert.equal(merge([],{mode:'disabled',records:[a]},now)[0].status,'blocked');
 assert.equal(merge([],{mode:'import',records:[a]},now)[0].status,'ok');
 assert.equal(merge([],{mode:'import',records:[{...a,last_success:new Date(now-90000000).toISOString()}]},now)[0].status,'blocked');
});

test('OpenSCAD isolated roster append requires exact maker/official source/stable month and actual verified freshness',()=>{
 const clock=Date.parse('2027-01-01T10:00:00Z'),prior=[{id:'softvt',status:'ok',source:qualified.softvt.source}],r={id:'openscad',catalogName:'OpenSCAD',catalogMaker:'OpenSCAD Project',source:qualified.openscad.source,status:'error',version:'2021.01',last_success:priorCatalog.openscad.checked_at,last_attempt:null,automated:false,live:false};
 const result=merge(prior,{mode:'disabled',records:[r]},clock);assert.equal(result.length,2);assert.equal(result[0],prior[0]);assert.equal(result[1].status,'blocked');assert.equal(result[1].version,'2021.01');
 const fresh={...r,status:'ok',live:true,automated:true,last_success:new Date(clock-1000).toISOString()};
 assert.equal(merge(result,{mode:'native',records:[fresh]},clock).length,2);assert.equal(merge(result,{mode:'native',records:[fresh]},clock)[1].status,'ok');
 for(const bad of [{...r,version:'2026.12-RC2'},{...r,version:'2021.1'},{...r,catalogMaker:'Fake'},{...r,source:'https://example.invalid/'}])assert.equal(merge(prior,{mode:'native',records:[bad]},clock).length,1);
});

test('LibrePCB exact maker/source and stable semver only; historical candidate never green',()=>{
 const clock=Date.parse('2027-01-01T15:00:00Z'),prior=[{id:'softvt',status:'ok',source:qualified.softvt.source}],r={id:'librepcb',catalogName:'LibrePCB',catalogMaker:'LibrePCB Project',source:qualified.librepcb.source,status:'error',version:'2.1.1',last_success:priorCatalog.librepcb.checked_at,last_attempt:null,automated:false,live:false};
 const result=merge(prior,{mode:'disabled',records:[r]},clock);assert.equal(result.length,2);assert.equal(result[0],prior[0]);assert.equal(result[1].status,'blocked');
 const fresh={...r,status:'ok',live:true,automated:true,last_success:new Date(clock-1000).toISOString()};
 assert.equal(merge(result,{mode:'native',records:[fresh]},clock)[1].status,'ok');
 for(const bad of [{...r,version:'2.1.1-rc1'},{...r,version:'2.1'},{...r,catalogMaker:'Fake'},{...r,source:'https://example.invalid/'}])assert.equal(merge(prior,{mode:'native',records:[bad]},clock).length,1);
});

test('Fritzing approved catalog source/maker, no fake green or RC',()=>{
 const clock=Date.parse('2027-01-01T15:00:00Z'),prior=[{id:'softvt',status:'ok',source:qualified.softvt.source}],r={id:'fritzing',catalogName:'Fritzing',catalogMaker:'Friends-of-Fritzing e.V.',source:qualified.fritzing.source,status:'error',version:'1.0.8',last_success:priorCatalog.fritzing.checked_at,last_attempt:null,automated:false,live:false};
 const result=merge(prior,{mode:'disabled',records:[r]},clock);assert.equal(result.length,2);assert.equal(result[0],prior[0]);assert.equal(result[1].status,'blocked');
 const fresh={...r,status:'ok',live:true,automated:true,last_success:new Date(clock-1000).toISOString()};assert.equal(merge(result,{mode:'native',records:[fresh]},clock)[1].status,'ok');
 for(const bad of [{...r,version:'1.0.8-rc1'},{...r,version:'1.0'},{...r,catalogMaker:'Fake'},{...r,source:'https://example.invalid/'}])assert.equal(merge(prior,{mode:'native',records:[bad]},clock).length,1);
});
