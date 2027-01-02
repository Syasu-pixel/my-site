import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {database} from '../sqlite-test.mjs';import {operatorAudit} from './admin-audit.mjs';import {nativeGroups} from './native-audit.mjs';import {priorCatalog} from './prior-catalog.mjs';
const now=Date.parse('2027-01-01T15:00:00Z')/1000;
function setup(){const db=database(':memory:',false);for(const p of ['../pilot/schema.sql','schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));const env={MEMBERS:db,MEMBER_SOFTWARE_CATALOG_ENABLED:'1',SOFTWARE_NATIVE_AUDIT_ENABLED:'1'};const request=new Request('https://members.denkicontrol.com/admin/members/software-audit');return {db,env,call:(e=env,req=request)=>operatorAudit(req,e,new Headers({'Cache-Control':'no-store'}),now)}}
test('admin audit reports no live successes without D1 results; verified native group only; failures and disabled mode are distinguishable',async()=>{const {db,env,call}=setup();let data=await (await call()).json();assert.equal(data.mode,'native');assert.equal(data.nativeRules,40);assert.equal(data.activeFresh,0);assert.equal(data.records.length,97);assert.equal(data.records.find(r=>r.id==='gx3').status,'blocked');const records=structuredClone(priorCatalog);for(const id of nativeGroups[0])records[id]={...records[id],checked_at:new Date(now*1000).toISOString(),source_status:'ok'};db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(now,'test',JSON.stringify(records)).run();db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:2027-01-01:0',now).run();data=await (await call()).json();assert.equal(data.activeFresh,2);assert.equal(data.records.find(r=>r.id==='softvt').live,true);assert.equal(data.records.find(r=>r.id==='librecad').live,false);assert.equal(data.records.find(r=>r.id==='kv').live,false);data=await (await call({...env,SOFTWARE_NATIVE_AUDIT_ENABLED:'0'})).json();assert.equal(data.mode,'disabled');assert.equal(data.activeFresh,0);await assert.rejects(call({...env,MEMBER_SOFTWARE_CATALOG_ENABLED:'0'}));await assert.rejects(call(env,new Request('https://members.denkicontrol.com/admin/members/software-audit?x=1')));assert.equal(db.prepare('SELECT opened FROM dc_gate').first().opened,0);});
test('completed official success is preserved after 26h and after unrelated stale reset; legacy fresh remains false',async()=>{
 const {db,call}=setup();const id=nativeGroups[0][0],stamp=now-27*3600,records=structuredClone(priorCatalog);
 // The collector marks stale successes error during another group; receipt + checked_at retain actual outcome.
 records[id]={...records[id],checked_at:new Date(stamp*1000).toISOString(),source_status:'error'};
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(now,'test',JSON.stringify(records)).run();
 db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:2026-12-31:0',stamp).run();
 const data=await (await call()).json(),r=data.records.find(r=>r.id===id);
 assert.equal(r.live,false);assert.equal(r.observation,'success');assert.equal(r.observedAt,records[id].checked_at);
 assert.equal(data.daily.completedRules,0);assert.equal(data.daily.lastCompletedAt,records[id].checked_at);
});
test('a completed actual failure is distinct from an unfinished newer attempt and never fabricates a success',async()=>{
 const {db,call}=setup();const id=nativeGroups[0][0],before=now-3600,attempt=now-1800,records=structuredClone(priorCatalog);
 records[id]={...records[id],checked_at:new Date(before*1000).toISOString(),source_status:'error'};
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(attempt,'test',JSON.stringify(records)).run();
 db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:2027-01-01:0',attempt).run();
 db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,0)').bind('native-audit:2027-01-02:0',now).run();
 const d=await (await call()).json(),r=d.records.find(r=>r.id===id);
 assert.equal(r.observation,'failure');assert.equal(r.observedAt,new Date(attempt*1000).toISOString());
 assert.equal(r.last_success,records[id].checked_at);assert.equal(r.version,records[id].version);
 assert.equal(d.daily.interruptedRules,nativeGroups[0].length);
 const unknown=d.records.find(x=>x.id==='gx3');assert.equal(unknown.observation,'not_attempted');assert.equal(unknown.ruleSupported,false);
});
test('signed verified version change requires monotonic comparator; missing receipt does not assert failure',async()=>{
 const {db,call}=setup(),id='librepcb',group=nativeGroups.findIndex(g=>g.includes(id)),records=structuredClone(priorCatalog),old=records[id].version;
 records[id]={...records[id],version:'99.0.0',checked_at:new Date(now*1000).toISOString(),source_status:'ok'};
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(now,'test',JSON.stringify(records)).run();
 db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:2027-01-01:'+group,now).run();
 const result=await(await call()).json(),r=result.records.find(x=>x.id===id);
 assert.equal(r.observation,'success');assert.equal(r.baselineVersion,old);assert.equal(r.versionChangedFromBaseline,true);
 const unresolved=result.records.find(x=>x.id==='kv');assert.equal(unresolved.observation,'not_attempted');assert.equal(unresolved.versionChangedFromBaseline,false);
});
test('bounded per-group receipt selection retains failure evidence even if other groups have many newer records',async()=>{
 const {db,call}=setup(),id=nativeGroups[0][0],before=now-86400*5,attempt=now-86400*4,records=structuredClone(priorCatalog);
 records[id]={...records[id],checked_at:new Date(before*1000).toISOString(),source_status:'error'};
 db.prepare('INSERT INTO dc_software_snapshot VALUES(1,?,?,?)').bind(now,'test',JSON.stringify(records)).run();
 db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:2026-12-28:0',attempt).run();
 for(let i=0;i<72;i++){const day=new Date((now-(Math.floor(i/18)+1)*86400)*1000).toISOString().slice(0,10);db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').bind('native-audit:'+day+':'+(1+i%18),now-i-100).run()}
 const d=await(await call()).json();assert.equal(d.records.find(x=>x.id===id).observation,'failure');
});
