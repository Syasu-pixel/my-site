import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {integratedEntry} from './build-integrated.mjs';
import {verifyStorage} from './storage-preview.mjs';
import {database,fixture} from '../sqlite-test.mjs';
import {drill} from './recovery-drill.mjs';
import {challenge,sort} from './shift-v2.mjs';
import {gameAssets} from './build-game.mjs';
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
function bucket(){
 const map=new Map();
 return {map,put:(k,v)=>map.set(k,v),get:k=>({size:map.get(k).length,arrayBuffer:()=>map.get(k).buffer}),delete:k=>map.delete(k)};
}
test('synthetic R2 preview cannot touch a real account or overwrite an archive',async()=>{
 const b=bucket();
 for(let i=0;i<2;i++)assert.equal((await verifyStorage(b)).verified,1);
 assert.equal(b.map.size,2);
 for(const key of b.map.keys())assert.ok(key.startsWith('synthetic-check/'));
});
test('frozen v2 matches the playable game through fever and 200 combo',async()=>{
 const src=gameAssets(),shift=uri(src['/trial/shiwake/shift.js']);
 const game=await import(shift),contest=await import(uri(src['/trial/shiwake/contest.js'].replace('./shift.js',shift)));
 const live=contest.challenge(42),server=challenge(42),events=[];
 for(let i=0;i<210;i++){
  const lane=live.queue[0];events.push([i*220,lane]);
  assert.deepEqual(game.sort(live,lane,i*220),sort(server,lane,i*220));
  assert.equal(live.score,server.score);
 }
 assert.equal(contest.verify(42,events).score,server.score);
});
test('native assembled Worker serves isolated JA/EN pilot game and rotates 13 weeks',async t=>{
 const code=integratedEntry().replace(/^import (.*?) from '(.+?)';/gm,(_,imports,path)=>"import "+imports+" from '"+new URL(path,import.meta.url).href+"';");
 const site=(await import(uri(code))).default;
 const db=database(':memory:',false),host='https://denkicontrol-members-pilot.syasuta0819.workers.dev';
 t.after(()=>db.db.close());
 for(const n of ['schema','operator','leaderboard','evidence','game'])db.db.exec(readFileSync(new URL(n+'.sql',import.meta.url),'utf8'));
 const b=bucket(),env={...fixture(db),MODE:'invitation',MEMBER_ORIGIN:host,PILOT_ORIGIN:host,PILOT_DESK_ENABLED:'1',PILOT_OPERATOR_ENABLED:'1',
 PRIVATE_PILOT_BACKUPS:b,PILOT_BACKUP_KEY:'d'.repeat(64),PILOT_BACKUP_ENABLED:'1'};
 const get=path=>site.fetch(new Request(host+path,{headers:{'Sec-Fetch-Site':'same-origin','X-Pilot-Desk':'1'}}),env);
 assert.equal((await get('/trial/shiwake/play.html')).status,404);
 env.PILOT_GAME_ENABLED=env.PILOT_EVIDENCE_ENABLED='1';
 for(const path of ['/mypage/','/en/mypage/','/account-check/','/en/account-check/'])assert.match(await (await get(path)).text(),/data-game="1"/);
 for(const path of ['/ops/scores','/ops/members'])assert.equal((await get(path)).status,401);
 assert.equal((await get('/trial/volt/play.html')).status,404);
 env.PILOT_VOLT_ENABLED='1';
 for(const path of ['/mypage/','/en/mypage/'])assert.match(await (await get(path)).text(),/data-volt="1"/);
 for(const path of ['play.html','rush.js','engine.js','client.js'])assert.equal((await get('/trial/volt/'+path)).status,200);
 assert.match(await (await get('/trial/volt/rush.js')).text(),/Trial · Base stats/);
 const html=await (await get('/trial/shiwake/play.html?en')).text();
 assert.match(html,/trial.js/);assert.doesNotMatch(html,/data-mode="today"/);
 for(const [,src] of html.matchAll(/(?:href|src)="([^"#]+)"/g))if(!src.startsWith('http'))assert.equal((await get('/trial/shiwake/'+src)).status,200);
 assert.doesNotMatch(await (await get('/trial/shiwake/ranking.js')).text(),/https:|X-Line-Player/);
 db.db.exec(`INSERT INTO dc_number VALUES(16,'0000000010','regular','trial','key','test');
 INSERT INTO dc_identity VALUES('trial','key',1);
 INSERT INTO dc_profile(subject,details) VALUES('trial','{}')`);
 const start=1800000000;
 t.mock.timers.enable({apis:['Date'],now:start*1000});
 for(let i=0;i<14;i++){
  const stamp=start+i*604800;t.mock.timers.setTime((stamp+3)*1000);
  db.db.prepare('UPDATE dc_profile SET details=?').run(JSON.stringify({name:'mock'+i,photo:'',normalized:'mock'}));
  await site.scheduled({scheduledTime:stamp*1000},env);
  assert.equal(b.map.size,Math.min(i+1,13));
  assert.deepEqual(await drill(env,stamp+1),{verified:1,stamp});
 }
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});

test('client sends only a new best and does not connect to the public board',async t=>{
 const src=gameAssets(),shift=uri(src['/trial/shiwake/shift.js']);
 const contest=uri(src['/trial/shiwake/contest.js'].replace('./shift.js',shift));
 const {rankingUI}=await import(uri(src['/trial/shiwake/ranking.js'].replace('./shift.js',shift).replace('./contest.js',contest)));
 const ui=new Map(),saved=globalThis.document;
 globalThis.document={getElementById(id){if(!ui.has(id))ui.set(id,{tBodies:[{}]});return ui.get(id)},querySelectorAll:()=>[],addEventListener(){}};
 t.after(()=>{if(saved)globalThis.document=saved;else delete globalThis.document});
 let best=0,posts=0,lang='ja';
 t.mock.method(globalThis,'fetch',async(path,req)=>{
  assert.ok(path.startsWith('/member-api/'));assert.equal(req.credentials,'same-origin');
  if(path.endsWith('/me'))return Response.json({scope:'scope'});
  if(path.endsWith('/start'))return Response.json({token:'run',seed:42,best});
  posts++;const body=JSON.parse(req.body);
  assert.deepEqual(body,{scope:'scope',token:'run',events:[[0,0]],score:100});
  best=100;return Response.json({status:'best',results:[{mine:1,place:1}]});
 });
 const client=rankingUI({get:()=>null,set:()=>true},()=>({lang}));
 for(const l of ['ja','en']){
  lang=l;client.reset();const run=await client.start();sort(run,0,0);
  client.record(0,0);await client.finish(run);client.showEntry(false);
  assert.match(ui.get('entryStatus').textContent,l==='ja'?/世界1位/:/unchanged/);
 }
 assert.equal(posts,1);
});

test('signed out ranking links to matching login page, network errors do not prompt login',async t=>{
 const src=gameAssets(),shift=uri(src['/trial/shiwake/shift.js']);
 const contest=uri(src['/trial/shiwake/contest.js'].replace('./shift.js',shift));
 const {rankingUI}=await import(uri(src['/trial/shiwake/ranking.js'].replace('./shift.js',shift).replace('./contest.js',contest)));
 const ui=new Map(),saved=globalThis.document;
 const element=()=>({tBodies:[{replaceChildren(){}}],showModal(){this.open=true},replaceChildren(link){this.link=link}});
 globalThis.document={getElementById(id){if(!ui.has(id))ui.set(id,element());return ui.get(id)},querySelectorAll:()=>[],createElement:element,addEventListener(){}};
 t.after(()=>{if(saved)globalThis.document=saved;else delete globalThis.document});
 let lang='ja',status=401;
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status}));
 const client=rankingUI({get:()=>null},()=>({lang}));
 for(lang of ['ja','en']){
  client.open();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ui.get('boardMessage').link.href,(lang==='en'?'/en':'')+'/mypage/#login');
 }
 status=503;client.open();await new Promise(resolve=>setImmediate(resolve));
 assert.match(ui.get('boardMessage').textContent,/unavailable/);
});
