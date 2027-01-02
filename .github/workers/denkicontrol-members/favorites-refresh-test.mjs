import {test} from 'node:test';import assert from 'node:assert/strict';import {createHmac} from 'node:crypto';import {readFileSync} from 'node:fs';import {database,fixture} from './sqlite-test.mjs';
import {memberDesk} from './member-desk.mjs';import {service,origin} from './release/service.mjs';
const scope='a'.repeat(64),token='b'.repeat(64);
const profile={name:'Synthetic',icon:'helmet',photo:'',stars:[],favorites:['volt-rush','ponkotsu-robo'],software:{},display:[],earned:[]};
const snapshot=(revision=1,p=profile,extra={})=>({scope,number:'0000000001',kind:'regular',revision,profile:structuredClone(p),...extra});
test('scoped refresh adapter adopts whole newer snapshot, keeps unrelated fields and ignores late results after save, logout, scope change',async()=>{
 let current=snapshot(),hold=null,submitted=null;
 const desk=memberDesk(async(route,body)=>{
  if(route==='me')return structuredClone(current);
  if(route==='favorites-refresh'){assert.equal(body.scope,scope);const result=current.revision===body.revision?{changed:false,revision:body.revision}:{changed:true,account:structuredClone(current)};if(hold)await hold;return result}
  if(route==='profile'){submitted=structuredClone(body);assert.equal(body.revision,current.revision);current=snapshot(current.revision+1,{...current.profile,...body.profile});return {revision:current.revision,profile:current.profile}}
  if(route==='logout')return {ok:true};
  throw Error(route);
 },['volt-rush','ponkotsu-robo']);
 await desk.refresh();
 assert.deepEqual(await desk.refreshFavorites(),{changed:false,view:desk.view()});
 current=snapshot(2,{...profile,stars:['plc-basic'],software:{'gx-works3':{ver:'1.125F',notify:false}},country:'JP',name:'ChangedName'});
 const changed=await desk.refreshFavorites();assert.equal(changed.changed,true);assert.deepEqual(changed.view.stars,['plc-basic','volt-rush','ponkotsu-robo']);
 await desk.save({stars:['volt-rush','ponkotsu-robo']});assert.equal(submitted.revision,2);assert.deepEqual(submitted.profile.software,current.profile.software);assert.equal(submitted.profile.name,'ChangedName');assert.equal(submitted.profile.country,'JP');
 // A GET begun before another local save must not replace the newer result.
 let unblock;hold=new Promise(r=>unblock=r);const late=desk.refreshFavorites();
 const updated=await desk.save({country:'IN'});unblock();await assert.rejects(late,e=>e.message==='changed');hold=null;
 assert.equal(desk.view().country,'IN');assert.equal(desk.view().revision,updated.revision);
 // Cross-account server response is rejected even if the response is otherwise shaped correctly.
 current=snapshot(current.revision+1,{...profile,stars:['relay-basic']},{scope:'e'.repeat(64),number:'0000000002'});
 await assert.rejects(desk.refreshFavorites(),e=>e.message==='changed');assert.equal(desk.view().number,'0000000001');
 // Late response must not resurrect state after logout.
 current=snapshot(7,{...profile,stars:['relay-basic']});
 hold=new Promise(r=>unblock=r);const afterLogout=desk.refreshFavorites();await desk.logout();unblock();await assert.rejects(afterLogout,e=>e.message==='changed');assert.equal(desk.view(),null);
});
test('scoped favorite refresh HTTP uses current scope/revision, no write, no guest or cross-origin/stale scope access',async t=>{
 const x=database(':memory:',false);t.after(()=>x.db.close());
 for(const p of ['pilot/schema.sql','pilot/leaderboard.sql','release/notifications.sql','appearance-schema.sql','software-notices/schema.sql','support/schema.sql'])x.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 const env={...fixture(x),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'1',MEMBER_FAVORITE_BRIDGE_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1'},now=Math.floor(Date.now()/1000),h=(...v)=>createHmac('sha256',env.MEMBER_KEY).update(JSON.stringify(v)).digest('hex'),subject='fixture-one',mail=h('mail','fixture@example.invalid');
 x.db.prepare("INSERT INTO dc_number VALUES(1,'0000000001','regular',?,?,'member-v1')").run(subject,mail);
 x.db.prepare('INSERT INTO dc_identity VALUES(?,?,?)').run(subject,mail,now);
 x.db.prepare('INSERT INTO dc_session VALUES(?,?,?,?,?,?)').run(h('session',token),scope,subject,now,0,now+600);
 x.db.prepare('INSERT INTO dc_profile(subject,revision,details) VALUES(?,1,?)').run(subject,JSON.stringify(profile));
 const old=globalThis.fetch;globalThis.fetch=()=>assert.fail('external network');t.after(()=>globalThis.fetch=old);
 const app=service({}),call=(data,source=origin,cookie=token)=>app.fetch(new Request(origin+'/member-api/favorites-refresh',{method:'POST',headers:{Origin:source,'Sec-Fetch-Site':'same-origin','X-DC-Account':'1','Content-Type':'application/json',...(cookie?{Cookie:'__Host-dcMember='+cookie}:{})},body:JSON.stringify(data)}),env,{});
 let res=await call({scope,revision:1});assert.equal(res.status,200);assert.deepEqual(await res.json(),{changed:false,revision:1});assert.match(res.headers.get('Cache-Control'),/no-store/);
 assert.equal((await call({scope:'0'.repeat(64),revision:1})).status,409);
 assert.equal((await call({scope,revision:1},'https://denkicontrol.com')).status,403);
 assert.equal((await call({scope,revision:1},origin,null)).status,401);
 assert.equal((await call({scope,revision:0})).status,400);
 assert.equal((await call({scope,revision:1,other:1})).status,400);
 const updated={...profile,stars:['plc-basic'],software:{'gx-works3':{ver:'1.125F',notify:false}},country:'JP'};
 x.db.prepare('UPDATE dc_profile SET revision=2,details=? WHERE subject=?').run(JSON.stringify(updated),subject);
 res=await call({scope,revision:1});assert.equal(res.status,200);const d=await res.json();assert.equal(d.changed,true);assert.equal(d.account.scope,scope);assert.equal(d.account.revision,2);assert.deepEqual(d.account.profile.software,updated.software);assert.equal(d.account.profile.country,'JP');assert.deepEqual(d.account.profile.stars,['plc-basic']);assert.deepEqual(d.account.profile.favorites,['volt-rush','ponkotsu-robo']);
 assert.equal((await call({scope,revision:3})).status,409);
 assert.equal(x.db.prepare('SELECT revision FROM dc_profile WHERE subject=?').get(subject).revision,2);assert.deepEqual(JSON.parse(x.db.prepare('SELECT details FROM dc_profile WHERE subject=?').get(subject).details),updated);
});
