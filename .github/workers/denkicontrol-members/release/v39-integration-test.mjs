import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from '../sqlite-test.mjs';
import {service,origin} from './service.mjs';
import {v39Assets} from './v39-build.mjs';
import {acceptSnapshot} from '../software-notices/snapshot.mjs';
import {createHmac} from 'node:crypto';
const address='test@example.invalid';
const exactAssets=v39Assets();
function setup(t){
 const db=database(':memory:',false),mail=[],files=new Map(),before=globalThis.fetch,now=Math.floor(Date.now()/1000);
 for(const p of ['../pilot/schema.sql','../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'])db.db.exec(readFileSync(new URL(p,import.meta.url),'utf8'));
 db.db.exec("CREATE TABLE dc_owner_check_receipt (id TEXT PRIMARY KEY CHECK(length(id)=32 AND id NOT GLOB '*[^0-9a-f]*'), consumed_at INTEGER NOT NULL) STRICT");
 const bucket={async put(id,data){files.set(id,new Uint8Array(data))},async get(id){const b=files.get(id);return b?{size:b.length,arrayBuffer:async()=>b.buffer}:null},async delete(id){files.delete(id)}};
 const env={...fixture(db),RELEASE_VERSION:'member-v1',NOTICE_KEY:'1'.repeat(64),PILOT_BACKUP_KEY:'2'.repeat(64),PRIVATE_PILOT_BACKUPS:{},PUBLIC_SIGNUP:'0',CHECK_ADDRESS:address,OWNER_CHECK_INVITE:JSON.stringify({email:address,id:'b'.repeat(32),start:now-5,end:now+600}),
 MEMBER_APPEARANCE_ENABLED:'1',MEMBER_APPEARANCE_BUCKET:bucket,MEMBER_SOFTWARE_CATALOG_ENABLED:'1',MEMBER_BADGE_GROWTH_ENABLED:'1',MEMBER_GAME_CATALOG_V39:'1',MEMBER_SUPPORT_ENABLED:'1',MEMBER_RECOVERY_REQUIRED:'1',SOFTWARE_OWNER_TEST_ENABLED:'1',SOFTWARE_AUDIT_KEY:'a'.repeat(64),SOFTWARE_UNSUBSCRIBE_KEY:'3'.repeat(64)};
 globalThis.fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');const body=JSON.parse(init.body);assert.deepEqual(body.to,[address]);mail.push(body);return Response.json({id:'synthetic-provider-receipt-'+mail.length})};
 t.after(()=>{globalThis.fetch=before;db.db.close()});
 const site=service(exactAssets);
 function client(){
  const jar={};
  async function request(path,body,method='POST',extras={}){
   const pending=[],headers={Origin:origin,'CF-Connecting-IP':'192.0.2.1','X-DC-Account':'1','Content-Type':'application/json',Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; '),...extras};
   const res=await site.fetch(new Request(origin+path,{method,headers,...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})}),env,{waitUntil:p=>pending.push(p)});
   await Promise.all(pending);
   for(const c of res.headers.getSetCookie()){const [k,v]=c.split(';')[0].split('=');if(v)jar[k]=v;else delete jar[k]}
   const typ=res.headers.get('Content-Type')||'';return {status:res.status,body:typ.includes('json')?await res.json():await res.text(),type:typ};
  }
  return {request,call:(route,body={})=>request('/member-api/'+route,body)};
 }
 async function login(c,purpose){
  db.db.exec('DELETE FROM dc_limit');const n=mail.length;let r=await c.call('request',{email:address,lang:'ja',consent:true,...(purpose?{purpose}: {})});assert.equal(r.status,200);assert.equal(mail.length,n+1);
  r=await c.call('verify',{code:mail.at(-1).text.match(/\b[0-9]{8}\b/)[0],device:'shared'});assert.equal(r.status,200);return (await c.call('me')).body;
 }
 return {env,db,mail,client,login,files,now};
}

test('V39 authenticated entry: 97 catalog, owner-only invite, cross-session profile/appearance/support, update-only email and opt-out',async t=>{
 const {env,db,mail,client,login,now}=setup(t);
 const a=client(),b=client();
 const html=await a.request('/mypage/',null,'GET');assert.equal(html.status,200);assert.ok(html.body.includes('data-signup="paused"'));assert.ok(!html.body.includes('架空の会員情報'));
 const metadata=await a.request('/mypage/data.js',null,'GET');assert.equal(metadata.status,200);assert.ok(!/hushed-ridge-8788\.chatgpt\.site|denko-biyori|factory-tycoon|circuit-rush/.test(metadata.body));
 const code=await a.request('/mypage/linked.mjs',null,'GET');assert.equal(code.status,200);assert.ok(code.body.includes("fetch('/member-api/'+route"));assert.ok(!/previewUser|sessionStorage|support-preview/.test(code.body));
 const svg=await a.request('/mypage/appearance/background-circuit.svg',null,'GET');assert.equal(svg.type,'image/svg+xml; charset=utf-8');
 assert.equal((await a.call('software-catalog',{scope:'fake'})).status,401);
 const first=await login(a);assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
 const catalog=await a.call('software-catalog',{scope:first.scope});assert.equal(catalog.status,200);assert.equal(Object.keys(catalog.body.records).length,97);assert.equal(catalog.body.records.softvt.source_status,'error');for(const id of ['ftdw','logix','bricscad','openscad','librepcb','fritzing'])assert.equal(catalog.body.records[id].source_status,'error');
 const p={name:'TestUser',icon:'chip',photo:'',stars:['plc-basic','input-output-basic','self-hold-circuit'],favorites:['volt-rush'],software:{softvt:{ver:'2.36',notify:true,checkedOn:'2026-12-30'},ftdw:{ver:'2.00.00',notify:true},logix:{ver:'39.00.01',notify:true},bricscad:{ver:'27.1.07',notify:true},librepcb:{ver:'2.1.1',notify:true},fritzing:{ver:'1.0.8',notify:true}},display:[]};
 assert.equal((await a.call('profile',{scope:first.scope,revision:first.revision,profile:{...p,favorites:['factory-tycoon']}})).status,400);
 assert.equal((await a.call('profile',{scope:first.scope,revision:first.revision,profile:p})).status,200);
 const ap=await a.call('appearance',{scope:first.scope});assert.equal(ap.status,200);
 assert.equal((await a.call('appearance-save',{scope:first.scope,revision:ap.body.revision,cover:'plc',background:'circuit'})).status,200);
 assert.equal((await a.call('support-send',{scope:first.scope,body:'Synthetic support check'})).status,200);
 const second=await login(b);assert.equal(second.profile.name,'TestUser');assert.equal(second.profile.software.softvt.ver,'2.36');for(const id of ['ftdw','logix','bricscad','openscad','librepcb','fritzing'])assert.deepEqual(second.profile.software[id],p.software[id]);assert.equal(second.profile.tiers.shelf,1);
 const app2=await b.call('appearance',{scope:second.scope});assert.equal(app2.body.cover,'plc');assert.equal(app2.body.background,'circuit');
 const history=await b.call('support',{scope:second.scope,before:null});assert.equal(history.body.messages[0].body,'Synthetic support check');
 const records=JSON.parse(readFileSync(new URL('../software-notices/snapshot-test-fixture.json',import.meta.url),'utf8'));
 // This is a synthetic signed replay, not a new vendor retrieval. Keep the mock OK sample within its test clock.
 for(const r of Object.values(records))if(r.source_status==='ok')r.checked_at=new Date(now*1000).toISOString();
 const raw=JSON.stringify({stamp:now,records}),signature=createHmac('sha256',Buffer.from(env.SOFTWARE_AUDIT_KEY,'hex')).update(raw).digest('hex');
 await acceptSnapshot(env,raw,signature,now);
 assert.equal((await a.call('software-owner-test',{scope:first.scope,product:'softvt'})).status,409); // latest never mails
 const before=await a.call('me');
 const profile={...p,software:{...p.software,softvt:{ver:'2.35',notify:true}}};
 assert.equal((await a.call('profile',{scope:first.scope,revision:before.body.revision,profile})).status,200);
 const n=mail.length;
 assert.equal((await a.call('software-owner-test',{scope:first.scope,product:'softvt'})).status,200);
 assert.equal(mail.length,n+1);assert.match(mail.at(-1).text,/2\.36/);
 assert.equal((await b.call('software-owner-test',{scope:second.scope,product:'softvt'})).status,409);assert.equal(mail.length,n+1);
 const link=mail.at(-1).text.match(/https:\/\/members\.denkicontrol\.com\/software-unsubscribe\?token=[a-f0-9.]+/)[0];
 const path=new URL(link),token=path.searchParams.get('token');assert.equal((await a.request(path.pathname+path.search,null,'GET')).status,200);
 assert.equal((await a.request(path.pathname,'token='+token,'POST',{'Content-Type':'application/x-www-form-urlencoded'})).status,200);
 assert.equal((await b.call('me')).body.profile.software.softvt.notify,false);
 assert.equal(db.db.prepare('SELECT opened FROM dc_gate').get().opened,0);
});

test('authenticated account settings links use the main site membership terms in JP and EN',async()=>{
 const {runInNewContext}=await import('node:vm');
 const client=exactAssets['/mypage/linked.mjs'],start=client.indexOf('function settings(){'),end=client.indexOf('function browserSaves(){',start);
 assert.ok(start>=0&&end>start);
 const fixture={glyph:()=>'',ic:()=>'',displayCard:()=>'',btn:()=>'',hint:()=>'',ownerAccount:()=>false,policyBase:'https://denkicontrol.com/'};
 for(const en of [false,true]){
  const html=runInNewContext(client.slice(start,end)+';settings()',({...fixture,en,t:(ja,english)=>en?english:ja}));
  const path=en?'en/privacy-policy/#member-terms':'privacy-policy/#member-terms';
  assert.ok(html.includes('href="https://denkicontrol.com/'+path+'"'));
  assert.doesNotMatch(html,/href="\/(?:en\/)?privacy-policy\//);
 }
 // Defensive rewrite still handles any relative, non-member links. Do not
 // exempt an unserved member-host policy path from the main-site redirect.
 const click=client.slice(client.indexOf("document.addEventListener('click',e=>{"),client.indexOf("window.addEventListener('focus',refreshName)"));
 assert.ok(click.includes("link.href=policyBase.slice(0,-1)+u.pathname+u.search+u.hash"));
 assert.doesNotMatch(click,/u\.origin===location\.origin&&\['\/privacy-policy\//);
});
