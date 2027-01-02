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
