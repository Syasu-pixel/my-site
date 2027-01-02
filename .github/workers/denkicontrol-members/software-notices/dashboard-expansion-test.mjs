import {test} from 'node:test';import assert from 'node:assert/strict';import {auditView} from '../../../../admin/software-audit-state.mjs';import {qualified} from './qualified-data.mjs';import {priorCatalog} from './prior-catalog.mjs';
const now=Date.parse('2027-01-01T03:00:00Z'),makers={ftdw:'ロックウェル・オートメーション',logix:'ロックウェル・オートメーション',bricscad:'Octave / Bricsys'};
const rows=Object.keys(makers).map(id=>({id,catalogName:qualified[id].name,catalogMaker:makers[id],source:qualified[id].source,status:'error',version:priorCatalog[id].version,last_success:priorCatalog[id].checked_at,last_attempt:null,automated:false,live:false}));
const blank=(id,status='unqualified',p={})=>({id,name:id,maker:'synthetic',status,source:null,version:null,last_success:null,last_checked:null,...p});
const historic=(id,clock)=>blank(id,'ok',{source:qualified[id].source,version:priorCatalog[id].version,last_success:new Date(clock-1000).toISOString(),last_checked:new Date(clock-1000).toISOString()});
function merge(old,actual,clock=now){const padding=Array.from({length:200},(_,i)=>blank('pad'+i));const r=auditView({captured_at:new Date(clock-1000).toISOString(),records:[...old,...padding]}, {nativeRules:0,activeFresh:0,...actual},clock);return r.rows.filter(x=>!x.id.startsWith('pad'))}
test('dashboard adds only two new target rows and enriches existing unqualified Logix without inventing normal',()=>{
 const old=[blank('logix','unqualified'),historic('softvt',now)],result=merge(old,{mode:'disabled',records:rows},now);
 assert.equal(result.length,4);assert.equal(result.filter(x=>x.id==='logix').length,1);assert.equal(result.find(x=>x.id==='softvt').status,'ok');
 for(const id of Object.keys(makers)){const r=result.find(x=>x.id===id);assert.equal(r.status,'unqualified');assert.equal(r.source,qualified[id].source);assert.equal(r.version,priorCatalog[id].version);}
 assert.equal(old.length,2);assert.equal(old[0].status,'unqualified');assert.equal(old[0].source,null);
});
test('unknown/forged/malformed additions never appear; old live evidence needs verified mode and fresh source',()=>{
 const bad=[{...rows[0],source:'https://example.invalid/'},{...rows[1],catalogName:'Fake'},{...rows[2],id:'unknown'},{...rows[2],version:'27.1.07foo'}];
 assert.equal(merge([],{mode:'native',records:bad},now).length,0);
 const a={...rows[2],status:'ok',automated:true,live:true,last_success:new Date(now-1000).toISOString()};
 assert.equal(merge([],{mode:'disabled',records:[a]},now)[0].status,'unqualified');
 assert.equal(merge([],{mode:'import',records:[a]},now)[0].status,'ok');
 assert.equal(merge([],{mode:'import',records:[{...a,last_success:new Date(now-90000000).toISOString()}]},now)[0].status,'unqualified');
});
for(const [id,maker,version,wrongVersions] of [
 ['openscad','OpenSCAD Project','2021.01',['2026.12-RC2','2021.1']],
 ['librepcb','LibrePCB Project','2.1.1',['2.1.1-rc1','2.1']],
 ['fritzing','Friends-of-Fritzing e.V.','1.0.8',['1.0.8-rc1','1.0']]
]){
 test(id+' exact maker/source, stable version only and historical candidate never falsely normal',()=>{
  const clock=Date.parse('2027-01-01T15:00:00Z'),prior=[historic('softvt',clock)],r={id,catalogName:qualified[id].name,catalogMaker:maker,source:qualified[id].source,status:'error',version,last_success:priorCatalog[id].checked_at,last_attempt:null,automated:false,live:false};
  const result=merge(prior,{mode:'disabled',records:[r]},clock);assert.equal(result.length,2);assert.equal(result[0].status,'ok');assert.equal(result[1].status,'unqualified');assert.equal(result[1].version,version);
  const fresh={...r,status:'ok',live:true,automated:true,last_success:new Date(clock-1000).toISOString()};
  // New baseline is reconstructed to the original persisted status, rather than feeding derived state as raw evidence.
  assert.equal(merge(prior,{mode:'native',records:[fresh]},clock).length,2);assert.equal(merge(prior,{mode:'native',records:[fresh]},clock)[1].status,'ok');
  for(const bad of [...wrongVersions.map(version=>({...r,version})),{...r,catalogMaker:'Fake'},{...r,source:'https://example.invalid/'}])assert.equal(merge(prior,{mode:'native',records:[bad]},clock).length,1);
 });
}
