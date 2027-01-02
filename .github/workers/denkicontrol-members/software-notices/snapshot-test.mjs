import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from '../sqlite-test.mjs';
import {qualified} from './qualified-data.mjs';
import {acceptSnapshot,needsUpdate,releaseKey} from './snapshot.mjs';
import {enqueueSoftware,eligibleDelivery} from './queue.mjs';
const now=Date.parse('2027-01-01T15:00:00Z')/1000, secret='a'.repeat(64);
const fixture=JSON.parse(readFileSync(new URL('snapshot-test-fixture.json',import.meta.url),'utf8'));
for(const r of Object.values(fixture))if(r.source_status==='ok')r.checked_at=new Date((now-120)*1000).toISOString();
async function sign(raw){
 const k=await crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g),x=>parseInt(x,16)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Buffer.from(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(raw))).toString('hex');
}
function setup(){
 const db=database(':memory:',false);
 for(const p of ['../pilot/schema.sql','../release/notifications.sql','schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 return {MEMBERS:db,SOFTWARE_AUDIT_KEY:secret,SOFTWARE_NOTICES_ENABLED:'1'};
}
const make=()=>({stamp:now,records:structuredClone(fixture)});
async function ingest(env,data){const raw=JSON.stringify(data);return acceptSnapshot(env,raw,await sign(raw),now)}
test('97 exactly, authentic snapshot, same digest idempotent; forged, partial, stale and changed-source rejected',async()=>{
 const env=setup(),d=make();assert.equal(Object.keys(qualified).length,97);
 assert.equal((await ingest(env,d)).repeated,false);assert.equal((await ingest(env,d)).repeated,true);
 await assert.rejects(acceptSnapshot(env,JSON.stringify(d),'0'.repeat(64),now));
 for(const modify of [x=>delete x.records.gx3,x=>x.stamp-=86401,x=>x.records.gx3.source='https://example.invalid/',x=>x.records.gx3.version='999.999Z']){
  const bad=make();modify(bad);await assert.rejects(ingest(env,bad));
 }
});
test('update only, same/newer version, blocked, off and stale never qualify',()=>{
 const id=Object.keys(fixture).find(k=>fixture[k].adapter==='keyence_cards'&&fixture[k].source_status==='ok'&&/^\d+\.\d+/.test(fixture[k].version));assert.ok(id);
 const r=fixture[id];assert.equal(needsUpdate(id,r,{ver:'0.0',notify:true},now),true);
 assert.equal(needsUpdate(id,r,{ver:r.version,notify:true},now),false);
 assert.equal(needsUpdate(id,r,{ver:'99999.0',notify:true},now),false);
 assert.equal(needsUpdate(id,r,{ver:'0.0',notify:false},now),false);
 assert.equal(needsUpdate(id,{...r,source_status:'blocked'},{ver:'0.0',notify:true},now),false);
 assert.equal(needsUpdate(id,r,{ver:'0.0',notify:true},now+172800),false);
 assert.ok(releaseKey(r));
});
test('only opted-in outdated member queues, repeat is not duplicate, disable cancels delivery eligibility',async()=>{
 const env=setup(),db=env.MEMBERS;await ingest(env,make());
 const id=Object.keys(fixture).find(k=>fixture[k].adapter==='keyence_cards'&&fixture[k].source_status==='ok'&&/^\d+\.\d+/.test(fixture[k].version)),r=fixture[id];
 for(const [i,ver,notify] of [[0,'0.0',true],[1,r.version,true],[2,'0.0',false]]){
  const s='m'+i;db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(16+i,(16+i).toString(16).toUpperCase().padStart(10,'0'),'regular',s,s,'test').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(s,s,now).run();
  db.prepare('INSERT INTO dc_address VALUES(?,?,?)').bind(s,'fake','ja').run();
  db.prepare('INSERT INTO dc_profile VALUES(?,?,?,?)').bind(s,1,null,JSON.stringify({name:s,software:{[id]:{ver,notify}}})).run();
 }
 assert.deepEqual(await enqueueSoftware(env,now),{scanned:3,queued:1});
 assert.deepEqual(await enqueueSoftware(env,now),{scanned:0,queued:0});
 const delivery=db.prepare('SELECT * FROM dc_software_delivery').first();assert.equal(delivery.subject,'m0');
 assert.ok(await eligibleDelivery(db,delivery,now));
 db.prepare("UPDATE dc_profile SET details=json_set(details,?,json('false')) WHERE subject='m0'").bind('$.software.'+id+'.notify').run();
 assert.equal(await eligibleDelivery(db,delivery,now),null);
});

test('mail transport receives exactly one opted-in update, unsubscribe suppresses later release',async()=>{
 const {dispatchSoftware,unsubscribe,tokenFor}=await import('./dispatch.mjs');
 const {sealAddress}=await import('../release/notice.mjs');
 const env={...setup(),SOFTWARE_MAIL_ENABLED:'1',SOFTWARE_UNSUBSCRIBE_KEY:'b'.repeat(64),NOTICE_KEY:'c'.repeat(64),MEMBER_KEY:'d'.repeat(64),PILOT_BACKUP_KEY:'e'.repeat(64),MEMBER_ORIGIN:'https://members.denkicontrol.com',MAIL_FROM:'test@example.invalid',RESEND_API_KEY:'fake'};
 const db=env.MEMBERS,d=make();await ingest(env,d);
 const id=Object.keys(fixture).find(k=>fixture[k].adapter==='keyence_cards'&&fixture[k].source_status==='ok'&&/^\d+\.\d+/.test(fixture[k].version));
 db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(16,'0000000010','regular','s','mail','test').run();
 db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind('s','mail',now).run();
 db.prepare('INSERT INTO dc_address VALUES(?,?,?)').bind('s',await sealAddress(env,'test@example.invalid'),'ja').run();
 db.prepare('INSERT INTO dc_profile VALUES(?,?,?,?)').bind('s',1,null,JSON.stringify({name:'user',software:{[id]:{ver:'0.0',notify:true}}})).run();
 await enqueueSoftware(env,now);let calls=[];
 const transport=async(url,options)=>{calls.push({headers:options.headers,body:JSON.parse(options.body)});return new Response(JSON.stringify({id:'fake-receipt'}),{status:200})};
 assert.equal((await dispatchSoftware({...env,SOFTWARE_MAIL_ENABLED:'0'},now,transport)).sent,0);
 assert.equal((await dispatchSoftware(env,now,transport)).sent,1);
 assert.equal((await dispatchSoftware(env,now+60,transport)).sent,0);
 assert.equal(calls.length,1);assert.deepEqual(calls[0].body.to,['test@example.invalid']);
 assert.ok(calls[0].body.text.includes('公式更新情報'));
 const row=db.prepare('SELECT * FROM dc_software_delivery').first();assert.equal(row.status,'sent');
 const token=await tokenFor(env,row.id);
 assert.equal(await unsubscribe(env,token+'x'),false);assert.equal(await unsubscribe(env,token),true);
 assert.equal(JSON.parse(db.prepare('SELECT details FROM dc_profile').first().details).software[id].notify,false);
 // A new official release, even while the old installed version is unchanged, is not mailed after opt-out.
 d.stamp=now+10;d.records[id].version='999.1';const raw=JSON.stringify(d);
 await acceptSnapshot(env,raw,await sign(raw),now+10);
 assert.equal((await enqueueSoftware(env,now+10)).queued,0);assert.equal((await dispatchSoftware(env,now+10,transport)).sent,0);
});

test('single owner acceptance rejects other account and latest; real transport remains simulated; GET cannot opt out',async()=>{
 const {ownerSoftwareTest}=await import('./owner-acceptance.mjs');
 const {unsubscribeRoute}=await import('./unsubscribe-route.mjs');
 const {sealAddress}=await import('../release/notice.mjs');
 const {tokenFor}=await import('./dispatch.mjs');
 const env={...setup(),SOFTWARE_NOTICES_ENABLED:'0',SOFTWARE_MAIL_ENABLED:'0',SOFTWARE_OWNER_TEST_ENABLED:'1',PUBLIC_SIGNUP:'0',CHECK_ADDRESS:'owner@example.invalid',SOFTWARE_UNSUBSCRIBE_KEY:'b'.repeat(64),NOTICE_KEY:'c'.repeat(64),MEMBER_KEY:'d'.repeat(64),PILOT_BACKUP_KEY:'e'.repeat(64),MEMBER_ORIGIN:'https://members.denkicontrol.com',MAIL_FROM:'test@example.invalid',RESEND_API_KEY:'fake'};
 const db=env.MEMBERS;await ingest(env,make());
 const id=Object.keys(fixture).find(k=>fixture[k].adapter==='keyence_cards'&&fixture[k].source_status==='ok'&&/^\d+\.\d+/.test(fixture[k].version));
 for(const [i,s,recipient] of [[0,'owner','owner@example.invalid'],[1,'other','other@example.invalid']]){
  db.prepare('INSERT INTO dc_number VALUES(?,?,?,?,?,?)').bind(16+i,(16+i).toString(16).toUpperCase().padStart(10,'0'),'regular',s,s,'test').run();
  db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').bind(s,s,now).run();
  db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').bind('session-'+s,'scope-'+s,s,now,1,now+600).run();
  db.prepare('INSERT INTO dc_address VALUES(?,?,?)').bind(s,await sealAddress(env,recipient),'ja').run();
  db.prepare('INSERT INTO dc_profile VALUES(?,?,?,?)').bind(s,1,null,JSON.stringify({name:s,software:{[id]:{ver:fixture[id].version,notify:true}}})).run();
 }
 let calls=[];
 const transport=async(url,options)=>{calls.push(JSON.parse(options.body));return new Response(JSON.stringify({id:'fake-owner-receipt'}),{status:200})};
 const run=s=>ownerSoftwareTest({db,now,sessionKey:'session-'+s,stmt:(sql,...a)=>db.prepare(sql).bind(...a)},{subject:s,scope:'scope-'+s},{scope:'scope-'+s,product:id},env,transport);
 await assert.rejects(run('other'));await assert.rejects(run('owner'));assert.equal(calls.length,0);
 db.prepare("UPDATE dc_profile SET details=json_set(details,?,'0.0') WHERE subject='owner'").bind('$.software.'+id+'.ver').run();
 assert.deepEqual(await run('owner'),{accepted:true});await assert.rejects(run('owner'));assert.equal(calls.length,1);
 assert.deepEqual(calls[0].to,['owner@example.invalid']);
 const row=db.prepare('SELECT * FROM dc_software_owner_test').first(),token=await tokenFor(env,row.id);
 const url=env.MEMBER_ORIGIN+'/software-unsubscribe';
 const confirmation=await unsubscribeRoute(new Request(url+'?token='+token),env);
 assert.equal(confirmation.status,200);
 assert.equal(confirmation.headers.get('Referrer-Policy'),'strict-origin');
 assert.equal((await unsubscribeRoute(new Request(url,{method:'POST',headers:{'Origin':'null','Content-Type':'application/x-www-form-urlencoded'},body:'token='+token}),env)).status,405);
 assert.equal(db.prepare('SELECT status FROM dc_software_owner_test').first().status,'sent');
 assert.equal((await unsubscribeRoute(new Request(url,{method:'POST',headers:{'Origin':'https://other.example.invalid','Content-Type':'application/x-www-form-urlencoded'},body:'token='+token}),env)).status,405);
 assert.equal((await unsubscribeRoute(new Request(url,{method:'POST',headers:{'Origin':env.MEMBER_ORIGIN,'Content-Type':'application/x-www-form-urlencoded'},body:'token='+token}),env)).status,200);
 assert.equal(db.prepare('SELECT status FROM dc_software_owner_test').first().status,'unsubscribed');
});

test('only signed private audit package can be imported; disabled import makes no bucket request',async()=>{
 const {importSoftwareAudit}=await import('./audit-import.mjs');
 const env=setup(),raw=JSON.stringify(make()),signature=await sign(raw);
 const value=Buffer.from(JSON.stringify({raw,signature}));let calls=0;
 env.SOFTWARE_AUDIT_BUCKET={get:async key=>{calls++;assert.equal(key,'software-audit/latest-signed.json');return {size:value.length,arrayBuffer:async()=>value}}};
 assert.deepEqual(await importSoftwareAudit(env,now),{enabled:false});assert.equal(calls,0);
 env.SOFTWARE_AUDIT_IMPORT_ENABLED='1';
 assert.deepEqual(await importSoftwareAudit(env,now),{enabled:true,stamp:now,repeated:false,products:97});
 assert.equal((await importSoftwareAudit(env,now)).repeated,true);
 env.SOFTWARE_AUDIT_BUCKET={get:async()=>({size:500000,arrayBuffer:async()=>{throw Error('must not read oversized')}})};
 await assert.rejects(importSoftwareAudit(env,now));
});

test('Soft-VT official 2.36 only; old 2.35 updates and same/newer stays silent',async()=>{
 const env=setup(),r=fixture.softvt;assert.equal(r.version,'2.36');
 await ingest(env,make());
 assert.equal(needsUpdate('softvt',r,{ver:'2.35',notify:true},now),true);
 assert.equal(needsUpdate('softvt',r,{ver:'2.36',notify:true},now),false);
 assert.equal(needsUpdate('softvt',r,{ver:'2.37',notify:true},now),false);
 assert.equal(needsUpdate('softvt',r,{ver:'2.35',notify:false},now),false);
});

test('authenticated catalog carries prior versions but never claims fresh without signed current snapshot',async()=>{
 const {softwareCatalog}=await import('./catalog-service.mjs'),env=setup();
 env.MEMBER_SOFTWARE_CATALOG_ENABLED='1';const db=env.MEMBERS,c={now,stmt:(sql,...args)=>db.prepare(sql).bind(...args)};
 const before=await softwareCatalog(c,{scope:'s'},{scope:'s'},env);
 assert.equal(Object.keys(before.records).length,97);assert.equal(before.records.softvt.version,'2.36');assert.equal(before.records.softvt.source_status,'error');assert.equal(before.records.gx3.source_status,'blocked');
 await ingest(env,make());
 const fresh=await softwareCatalog(c,{scope:'s'},{scope:'s'},env);assert.equal(fresh.records.softvt.source_status,'ok');
 const stale=await softwareCatalog({...c,now:now+86401},{scope:'s'},{scope:'s'},env);assert.equal(stale.records.softvt.source_status,'error');
});
