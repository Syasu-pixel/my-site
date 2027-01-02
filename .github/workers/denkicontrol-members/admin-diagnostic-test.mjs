import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import {service,origin} from './release/service.mjs';

test('production-only diagnostic is fixed-stage, authentication unchanged, no data in logging',async t=>{
 const db=database(':memory:',false);t.after(()=>db.db.close());
 db.db.exec(readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8'));
 const env={...fixture(db),MEMBER_ORIGIN:origin,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},ADMIN_USER_ID:'00000000-1111-2222-3333-444444444444',ADMIN_READ_ENABLED:'1',ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake'};
 const app=service({}),original=globalThis.fetch,logs=[];t.after(()=>globalThis.fetch=original);t.mock.method(console,'warn',(...args)=>logs.push(args));
 let fetchPhase='ok';globalThis.fetch=async url=>{
  if(url.endsWith('/auth/v1/user')){if(fetchPhase==='identity')throw Error('must-not-log-sensitive-string');return Response.json({id:env.ADMIN_USER_ID,role:'authenticated',is_anonymous:false})}
  if(fetchPhase==='role')throw Error('must-not-log-sensitive-string');if(fetchPhase==='denied')return Response.json(false);return Response.json(true);
 };
 const call=(over={},method='GET',token='Bearer mock-test-only-token')=>app.fetch(new Request(origin+'/admin/members',{method,headers:{Origin:'https://denkicontrol.com',Authorization:token}}),{...env,...over},{});
 async function check(over,expected,code,stage){logs.length=0;const r=await call(over);assert.equal(r.status,expected);assert.deepEqual(await r.json(),{error:code});assert.deepEqual(logs,stage?[['dc-admin-read-failure',stage]]:[]);}
 await check({ADMIN_READ_ENABLED:'0'},503,'closed',null);
 await check({ADMIN_USER_ID:'INVALID'},503,'closed','user-id-config');
 await check({ADMIN_PUBLISHABLE_KEY:'bad'},503,'closed','publishable-key-config');
 fetchPhase='identity';await check({},503,'unavailable','identity-fetch');
 fetchPhase='role';await check({},503,'unavailable','role-fetch');
 fetchPhase='denied';await check({},403,'access',null);
 fetchPhase='ok';await check({MEMBERS:{prepare(){throw Error('private data must not escape')}}},503,'unavailable','member-data-query');
 let calls=0;const wrapped={prepare:db.prepare,batch(x){if(++calls===2)throw Error('private error');return db.batch(x)}};
 await check({MEMBERS:wrapped},503,'unavailable','member-operations-query');
 logs.length=0;const success=await call();assert.equal(success.status,200);assert.equal((await success.json()).total,0);assert.deepEqual(logs,[]);
 assert.equal((await call({},'POST')).status,405);assert.deepEqual(logs,[]);
 assert.equal((await call({},'GET','')).status,401);assert.deepEqual(logs,[]);
});

test('production software audit route: existing operator authorization, read-only D1 snapshot, zero fresh results unless verified',async t=>{
 const {acceptSnapshot,signNativeSnapshot}=await import('./software-notices/snapshot.mjs');
 const {nativeGroups,nativeIds}=await import('./software-notices/native-audit.mjs');
 const {priorCatalog}=await import('./software-notices/prior-catalog.mjs');
 const db=database(':memory:',false);t.after(()=>db.db.close());
 for(const p of ['./pilot/schema.sql','./software-notices/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 const env={...fixture(db),MEMBER_ORIGIN:origin,RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},
  ADMIN_USER_ID:'00000000-1111-2222-3333-444444444444',ADMIN_READ_ENABLED:'1',ADMIN_PUBLISHABLE_KEY:'sb_publishable_fake',MEMBER_SOFTWARE_CATALOG_ENABLED:'1',
  SOFTWARE_NATIVE_AUDIT_ENABLED:'0',SOFTWARE_AUDIT_IMPORT_ENABLED:'0',SOFTWARE_AUDIT_KEY:'3'.repeat(64),PUBLIC_SIGNUP:'1'};
 const app=service({}),original=globalThis.fetch,calls=[];t.after(()=>globalThis.fetch=original);
 const token='Bearer synthetic-local-admin-token',host='https://denkicontrol.com';
 let role=true,user={id:env.ADMIN_USER_ID,role:'authenticated',is_anonymous:false};
 globalThis.fetch=async(url,init)=>{
  calls.push(url);assert.equal(init.headers.Authorization,token);assert.equal(init.headers.apikey,env.ADMIN_PUBLISHABLE_KEY);
  if(url==='https://pavitnsnmoaiospswiys.supabase.co/auth/v1/user')return Response.json(user);
  assert.equal(url,'https://pavitnsnmoaiospswiys.supabase.co/rest/v1/rpc/dc_comment_d1_operator_self');
  assert.equal(init.method,'POST');assert.equal(init.body,'{}');return Response.json(role);
 };
 const call=({auth=token,from=host,method='GET',query='',patch={},cookie=''}={})=>app.fetch(new Request(origin+'/admin/members/software-audit'+query,{
  method,headers:{Origin:from,...(auth?{Authorization:auth}:{}),...(cookie?{Cookie:cookie}:{}),...(method==='POST'?{'Content-Type':'application/json'}:{})},...(method==='POST'?{body:'{}'}:{})
 }),{...env,...patch},{});
 const deny=async(options,status,error)=>{const r=await call(options);assert.equal(r.status,status);if(error)assert.deepEqual(await r.json(),{error})};
 let r=await call({method:'OPTIONS',auth:''});
 assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),host);assert.equal(r.headers.get('access-control-allow-methods'),'GET');assert.match(r.headers.get('access-control-allow-headers'),/Authorization/);assert.deepEqual(calls,[]);
 await deny({auth:'',cookie:'dc_member=synthetic-ordinary-cookie'},401,'login');assert.deepEqual(calls,[]);
 await deny({from:'https://example.invalid'},403,'access');assert.deepEqual(calls,[]);
 await deny({patch:{ADMIN_READ_ENABLED:'0'}},503,'closed');assert.deepEqual(calls,[]);
 await deny({method:'POST'},405);assert.deepEqual(calls,[]);
 user={...user,is_anonymous:true};await deny({},403,'access');assert.equal(calls.length,1);
 user={...user,is_anonymous:false,id:'99999999-1111-2222-3333-444444444444'};await deny({},403,'access');assert.equal(calls.length,2);
 user={...user,id:env.ADMIN_USER_ID};role=false;await deny({},403,'access');assert.equal(calls.length,4);
 role=true;await deny({query:'?unexpected=1'},404,'missing');assert.equal(calls.length,4);
 const read=async(options={})=>{
  const result=await call(options);assert.equal(result.status,200);
  assert.equal(result.headers.get('access-control-allow-origin'),host);assert.match(result.headers.get('cache-control'),/private, no-store/);
  const data=await result.json();assert.deepEqual(Object.keys(data).sort(),['activeFresh','daily','mode','nativeRules','observationSchema','records','snapshotAt']);
  assert.equal(data.observationSchema,1);assert.deepEqual(Object.keys(data.daily).sort(),['completedRules','interruptedRules','lastCompletedAt','rules']);
  assert.equal(data.nativeRules,nativeIds.length);assert.equal(data.records.length,Object.keys(priorCatalog).length);
  const names={ftdw:['FactoryTalk Design Workbench','ロックウェル・オートメーション'],logix:['Studio 5000 Logix Designer','ロックウェル・オートメーション'],bricscad:['BricsCAD (Windows)','Octave / Bricsys'],openscad:['OpenSCAD','OpenSCAD Project'],librepcb:['LibrePCB','LibrePCB Project'],fritzing:['Fritzing','Friends-of-Fritzing e.V.']};
  for(const row of data.records){
   assert.deepEqual(Object.keys(row).sort(),['automated','baselineVersion','id','last_attempt','last_success','live','observation','observedAt','ruleSupported','source','status','version','versionChangedFromBaseline',...(Object.hasOwn(names,row.id)?['catalogName','catalogMaker']:[])].sort());
   if(Object.hasOwn(names,row.id))assert.deepEqual([row.catalogName,row.catalogMaker],names[row.id]);
  }
  return data;
 };
 let data=await read();assert.equal(data.mode,'disabled');assert.equal(data.activeFresh,0);assert.equal(data.snapshotAt,null);assert.ok(data.records.every(r=>r.observation==='not_attempted'));
 const now=Math.floor(Date.now()/1000),records=structuredClone(priorCatalog);
 // Only the real candidate native group having a completed scan is marked current.
 // Prior catalogue data alone must not be reported as fresh.
 for(const id of nativeGroups[0])records[id]={...records[id],checked_at:new Date(now*1000).toISOString(),source_status:'ok'};
 for(const [id,record] of Object.entries(records))if(!nativeGroups[0].includes(id)&&record.source_status==='ok')record.source_status='error';
 const raw=JSON.stringify({stamp:now,records});
 await acceptSnapshot(env,raw,await signNativeSnapshot(env,raw),now);
 const enabled={SOFTWARE_NATIVE_AUDIT_ENABLED:'1'};
 data=await read({patch:enabled});assert.equal(data.mode,'native');assert.equal(data.activeFresh,0);
 db.db.prepare('INSERT INTO dc_software_scan(event_key,created,completed) VALUES(?,?,1)').
  run('native-audit:'+new Date(now*1000).toISOString().slice(0,10)+':0',now);
 data=await read({patch:enabled});assert.equal(data.activeFresh,nativeGroups[0].length);assert.equal(data.daily.completedRules,nativeGroups[0].length);assert.ok(data.records.filter(r=>r.live).every(r=>r.observation==='success'));
 assert.deepEqual(new Set(data.records.filter(row=>row.live).map(row=>row.id)),new Set(nativeGroups[0]));
 assert.equal((await read()).activeFresh,0); // Fresh-looking old records cannot imply an active machine audit.
 await deny({patch:{...enabled,SOFTWARE_AUDIT_IMPORT_ENABLED:'1'}},503,'closed');
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate WHERE id=1').get().opened,0);
 assert.equal(db.db.prepare('SELECT count(*) n FROM dc_number').get().n,0);
});
