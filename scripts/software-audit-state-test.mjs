import {test} from 'node:test';import assert from 'node:assert/strict';
import {auditView,softwareIssues,mitsubishiPauseUntil,labels} from '../admin/software-audit-state.mjs';
const now=Date.parse('2027-01-02T08:00:00Z'),old=new Date(now-72*3600000).toISOString(),recent=new Date(now-1000).toISOString(),source='https://example.invalid/release';
const base={id:'known',name:'Known',maker:'Fixture',source,version:'1.0.0',last_success:old,last_checked:old,status:'ok'};
const row=(id,status,extra={})=>({...base,id,name:id,status,...extra});
function saved(xs){return {captured_at:old,records:[...xs,...Array.from({length:213-xs.length},(_,i)=>row('unqualified'+i,'unqualified',{source:null,version:null,last_success:null,last_checked:null}))]}}
function actual(records,opts={}){records=[...records,...Array.from({length:37-records.filter(x=>x.ruleSupported).length},(_,i)=>obs('fixture_rule'+i,'not_attempted',{observedAt:null}))];return {mode:'native',nativeRules:37,activeFresh:0,observationSchema:1,daily:{rules:37,completedRules:37,interruptedRules:0,lastCompletedAt:recent},records,...opts}}
function obs(id,observation,extra={}){return {id,source,version:'1.0.0',last_success:recent,last_attempt:recent,observation,observedAt:recent,ruleSupported:true,baselineVersion:'1.0.0',versionChangedFromBaseline:false,...extra}}
test('old successful rows remain normal during scheduler stop; counts partition, not falsely healthy overall',()=>{
 const rows=[...Array.from({length:73},(_,i)=>row('ok'+i,'ok')),row('gx3','blocked'),row('failure','exception',{reason:'HTTP 403'})];
 const v=auditView(saved(rows),actual([],{mode:'disabled'}),now);
 assert.equal(v.counts.ok,73);assert.equal(v.counts.paused,1);assert.equal(v.counts.exception,1);
 assert.equal(v.counts.unqualified,138);assert.equal(Object.values(v.counts).reduce((a,b)=>a+b,0),213);
 assert.match(v.warnings.join(' '),/停止中/);assert.match(v.warnings.join(' '),/26時間/);
 assert.equal(v.rows[0].last_success,old);assert.equal(v.rows[0].version,'1.0.0');
 assert.equal(softwareIssues(v).length,1);assert.equal(softwareIssues(v)[0].id,'failure');
 assert.ok(!Object.values(labels).join(' ').includes('再確認待ち'));
});
test('actual success newest same version normal, verified comparator update shown, failure abnormal retains last confirmed version',()=>{
 const v=auditView(saved([row('same','ok'),row('upgrade','ok'),row('failed','ok')]),actual([
  obs('same','success'),obs('upgrade','success',{version:'2.0.0',versionChangedFromBaseline:true}),obs('failed','failure',{last_success:old})
 ]),now);
 assert.equal(v.counts.ok,1);assert.equal(v.counts.updated,1);assert.equal(v.counts.exception,1);
 const u=v.rows.find(x=>x.id==='upgrade');assert.equal(u.version,'2.0.0');assert.equal(u.last_success,recent);
 const f=v.rows.find(x=>x.id==='failed');assert.equal(f.version,'1.0.0');assert.equal(f.last_success,old);assert.equal(f.last_checked,recent);
 assert.deepEqual(softwareIssues(v).map(x=>x.id),['failed']);
});
test('unverified string change never updates, old API failure ambiguous and never downgrades normal',()=>{
 let a={mode:'native',nativeRules:1,activeFresh:0,records:[{id:'known',source,version:'1.0.0',last_success:old,status:'error',automated:true,live:false}]};
 let v=auditView(saved([base]),a,now);assert.equal(v.rows[0].status,'ok');assert.match(v.warnings.join(' '),/区別/);
 v=auditView(saved([base]),actual([obs('known','success',{version:'1.0.00',versionChangedFromBaseline:false})]),now);assert.equal(v.rows[0].status,'ok');assert.equal(v.counts.updated,0);
 v=auditView(saved([base]),actual([obs('known','success',{version:'2.0.0',baselineVersion:'0.9.0',versionChangedFromBaseline:true})]),now);assert.equal(v.rows[0].status,'ok');
});
test('scheduled Mitsubishi pause and post-reopen no attempt do not fabricate actual failure; real failure after restart is abnormal',()=>{
 const p=row('gx3','blocked');
 let v=auditView(saved([p]),actual([obs('gx3','failure',{last_success:old})]),now);assert.equal(v.rows[0].status,'paused');assert.equal(softwareIssues(v).length,0);
 v=auditView(saved([p]),actual([],{mode:'disabled'}),mitsubishiPauseUntil+1000);assert.equal(v.rows[0].status,'paused');assert.match(v.warnings.join(' '),/終了/);
 const after=new Date(mitsubishiPauseUntil+1000).toISOString();
 v=auditView(saved([p]),actual([obs('gx3','failure',{last_success:old,observedAt:after})]),mitsubishiPauseUntil+2000);assert.equal(v.rows[0].status,'exception');
});
test('unsupported and identity-mismatched rows remain unqualified; expanded approved candidate not falsely normal before first audit',()=>{
 const u=row('unsupported','unqualified',{source:null,version:null,last_success:null,last_checked:null});
 const a=obs('openscad','not_attempted',{source:'https://api.github.com/repos/openscad/openscad/releases/latest',version:'2026.01',catalogName:'OpenSCAD',catalogMaker:'OpenSCAD Project',last_success:old,observedAt:null});
 const v=auditView(saved([u]),actual([obs('unsupported','success'),a]),now);
 assert.equal(v.rows[0].status,'unqualified');assert.equal(v.rows.find(x=>x.id==='openscad').status,'notrun');assert.equal(v.rows.length,214);assert.equal(softwareIssues(v).length,0);
 const bad={...a,source:'https://bad.invalid'};assert.equal(auditView(saved([u]),actual([bad]),now).rows.length,213);
});
test('daily delays, partial runs, and server failure are warnings not product anomalies',()=>{
 const v=auditView(saved([base]),actual([],{daily:{rules:37,completedRules:4,interruptedRules:2,lastCompletedAt:recent}}),now);
 assert.match(v.warnings.join(' '),/4 \/ 37/);assert.equal(v.counts.ok,1);assert.equal(softwareIssues(v).length,0);
 const outage=auditView(saved([base]),null,now);assert.match(outage.warnings.join(' '),/接続を確認できません/);assert.equal(outage.counts.ok,1);
});
test('stale, future, malformed, or source-mismatched incoming proof cannot replace prior data',()=>{
 for(const a of [obs('known','failure',{source:'https://wrong.invalid'}),obs('known','failure',{observedAt:new Date(now+3600000).toISOString()}),obs('known','failure',{observedAt:new Date(now-90*3600000).toISOString(),last_success:old})]){
  const v=auditView(saved([base]),actual([a]),now);assert.equal(v.rows[0].status,'ok');assert.equal(softwareIssues(v).length,0);
 }
});

import {cloudRules,cloudRun,cloudSummary,mergeCloudDailySnapshot,jstDay} from '../admin/software-audit-state.mjs';
import {compareQualifiedVersions} from '../.github/workers/denkicontrol-members/software-notices/version-compare.mjs';
const manualAt='2027-01-02T09:33:04.000Z',dailyAt='2027-01-02T21:00:15.000Z',nextAt='2027-01-03T21:01:00.000Z';
const cloudFixture=()=>saved(Object.entries(cloudRules).map(([id,q])=>row(id,'ok',{source:q.source,version:q.initialVersion,last_success:manualAt,last_checked:manualAt})));
const cloudSaved=()=>({...cloudFixture(),captured_at:manualAt});
const resultAt=(stamp,record,patch={})=>({results:Object.fromEntries(Object.keys(cloudRules).map(id=>[id,patch[id]?.result??'ok'])),records:Object.fromEntries(Object.entries(cloudRules).map(([id,q])=>[id,{version:record.records.find(x=>x.id===id).version,source:q.source,adapter:q.adapter,source_status:'ok',checked_at:stamp,...patch[id]?.record}]))});
const stopped=()=>actual([],{mode:'disabled'});
test('initial verified 40-product manual receipt is distinct from scheduled runtime; inaccurate source/version/time cannot imply cloud completion',()=>{
 const s=cloudSaved(),at=Date.parse(manualAt)+1000,v=auditView(s,stopped(),at);
 assert.equal(v.cloud.kind,'manual');assert.equal(v.cloud.attempted,40);assert.equal(v.cloud.successful,40);assert.equal(v.cloud.nextAt,'2027-01-02T21:00:00.000Z');
 assert.match(cloudSummary(v.cloud,x=>x),/初回手動実測.*定期自動実行は未確認/);assert.equal(v.counts.ok,40);assert(!v.warnings.some(x=>x.includes('停止中')));
 for(const patch of [{version:'0.0.0'},{source:'https://wrong.example.invalid'},{last_checked:old},{last_success:old}]){
  const bad=structuredClone(s);Object.assign(bad.records[0],patch);assert.equal(cloudRun(bad,at).kind,'unconfirmed');
 }
 const late=auditView(s,stopped(),Date.parse('2027-01-02T23:00:01Z'));assert(late.warnings.some(x=>x.includes('次回予定から2時間')));assert.equal(late.counts.ok,40);
});
test('cloud daily merge is additive, JST date differs within same UTC date; official upgrade and failures preserve known version',()=>{
 const original=cloudSaved(),initial=JSON.stringify(original),stamp=Date.parse(dailyAt)+1000;
 const patch={librepcb:{record:{version:'2.1.2'}},fritzing:{record:{version:'1.0.7'}},openscad:{result:'source_or_format_error'}};
 const out=mergeCloudDailySnapshot(original,resultAt(dailyAt,original,patch),dailyAt,compareQualifiedVersions,stamp);
 assert.equal(JSON.stringify(original),initial,'input is immutable');
 assert.equal(out.summary.kind,'daily');assert.equal(out.summary.attempted,40);assert.equal(out.summary.successful,38);assert.equal(out.summary.failed,2);
 assert.equal(jstDay(Date.parse(manualAt)),'2027-01-02');assert.equal(jstDay(Date.parse(dailyAt)),'2027-01-03');
 assert.equal(out.snapshot.records.length,original.records.length);assert.deepEqual(out.snapshot.records.slice(40),original.records.slice(40));
 assert.equal(out.events.length,1);assert.deepEqual(out.events[0],{id:'librepcb',previousVersion:'2.1.1',newVersion:'2.1.2',source:cloudRules.librepcb.source,observedAt:dailyAt});
 assert.equal(out.snapshot.records.find(r=>r.id==='librepcb').status,'ok');
 const v=auditView(out.snapshot,stopped(),stamp);assert.equal(v.counts.updated,1);assert.equal(v.counts.exception,2);
 const changed=v.rows.find(r=>r.id==='librepcb');assert.equal(changed.version,'2.1.2');assert.equal(changed.cloudChange.previousVersion,'2.1.1');
 for(const id of ['fritzing','openscad']){const r=v.rows.find(x=>x.id===id);assert.equal(r.status,'exception');assert.equal(r.version,cloudRules[id].initialVersion);assert.equal(r.last_success,manualAt);assert.equal(r.last_checked,dailyAt)}
 assert.deepEqual(softwareIssues(v).map(x=>x.id).sort(),['fritzing','openscad']);
 const duplicate='2027-01-03T00:00:00.000Z';
 assert.throws(()=>mergeCloudDailySnapshot(out.snapshot,resultAt(duplicate,out.snapshot),duplicate,compareQualifiedVersions,Date.parse(duplicate)+1),/duplicate JST/);
 const next=mergeCloudDailySnapshot(out.snapshot,resultAt(nextAt,out.snapshot),nextAt,compareQualifiedVersions,Date.parse(nextAt)+1);
 const nextV=auditView(next.snapshot,stopped(),Date.parse(nextAt)+1);assert.equal(next.events.length,0);assert.equal(nextV.counts.updated,0);assert.equal(nextV.counts.ok,40);assert.equal(nextV.rows.find(r=>r.id==='librepcb').cloudChange.previousVersion,'2.1.1');
 assert.equal(next.snapshot.records.find(r=>r.id==='librepcb').cloud_audit.changes.length,1);
});
test('cloud merge rejects incomplete/forged prior evidence and never treats source mismatch or incomparable version as confirmed update',()=>{
 const s=cloudSaved(),at=Date.parse(dailyAt)+1;
 const missing=resultAt(dailyAt,s);delete missing.results.librepcb;assert.throws(()=>mergeCloudDailySnapshot(s,missing,dailyAt,compareQualifiedVersions,at),/invalid/);
 const faulty=resultAt(dailyAt,s,{librepcb:{record:{version:'2.1.2',source:'https://wrong.example.invalid'}},fritzing:{record:{version:'unknown'}}});
 const out=mergeCloudDailySnapshot(s,faulty,dailyAt,compareQualifiedVersions,at);assert.equal(out.events.length,0);assert.equal(out.summary.failed,2);
 const bad=structuredClone(out.snapshot);bad.records.find(r=>r.id==='librepcb').cloud_audit.source='https://wrong.example.invalid';
 const view=auditView(bad,stopped(),at);assert.equal(view.cloud.kind,'partial');assert.equal(view.cloud.invalid,1);assert.equal(view.counts.updated,0);
 assert.throws(()=>mergeCloudDailySnapshot(bad,resultAt(nextAt,bad),nextAt,compareQualifiedVersions,Date.parse(nextAt)+1),/invalid prior/);
});
test('oversize cloud snapshot fails closed before any write candidate is returned',()=>{
 const s=cloudSaved();s.records[40].reason='x'.repeat(200001);
 assert.throws(()=>mergeCloudDailySnapshot(s,resultAt(dailyAt,s),dailyAt,compareQualifiedVersions,Date.parse(dailyAt)+1),/byte budget/);
});
