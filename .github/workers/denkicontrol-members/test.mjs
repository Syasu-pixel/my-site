import {strict as assert} from 'node:assert';
import {test,after} from 'node:test';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import worker from './worker.mjs';
import {database,fixture} from './sqlite-test.mjs';
import {articles} from './catalog.mjs';
const folder=mkdtempSync(join(tmpdir(),'dc-member-')),dbFile=join(folder,'db.sqlite');
const env=fixture(database(dbFile)), origin=env.MEMBER_ORIGIN;
const tickets=[],messages=[], originalFetch=globalThis.fetch, realNow=Date.now;
let now=realNow(),providerFailure=false;
Date.now=()=>now;
const advance=seconds=>{now+=seconds*1000;};
globalThis.fetch=async(url,init)=>{
  assert.equal(url,'https://api.resend.com/emails');
  const data=JSON.parse(init.body);
  assert.deepEqual(data.to,[env.OWNER_EMAIL]);
  if(providerFailure) return new Response('',{status:503});
  assert.match(data.from,/Support|サポート/);
  const ticket=data.html.match(/account-check\/#fill=([0-9a-f]{72})"/)[1];
  assert.ok(data.text.includes('#fill='+ticket));
  tickets.push(ticket);
  messages.push(data.text.match(/[0-9]{8}/)[0]);
  return new Response('{}',{status:200});
};
after(()=>{Date.now=realNow;globalThis.fetch=originalFetch;env.MEMBERS.db.close();rmSync(folder,{recursive:true});});
function client(other={}) {
  const jar={...other};
  return {jar,async call(route,data={},status=200,changes={}) {
    const pending=[];
    const req=new Request(origin+'/member-api/'+route,{
      method:'POST', headers:{Origin:origin,'X-DC-Account':'1','Content-Type':'application/json',
       Cookie:Object.entries(jar).map(([k,v])=>k+'='+v).join('; '),...changes},
      body:JSON.stringify(data)});
    const response=await worker.fetch(req,env,{waitUntil(p){pending.push(p);}});
    await Promise.all(pending);
    const result=await response.json();
    assert.equal(response.status,status,route+' returned '+response.status+' '+(result.error||''));
    for(const value of response.headers.getSetCookie()){
      assert.match(value,/Path=\/; Secure; HttpOnly; SameSite=Strict/);
      const [k,v]=value.split(';')[0].split('=');
      if(v) jar[k]=v; else delete jar[k];
    }
    assert.equal(response.headers.get('Cache-Control'),'private, no-store');
    return result;
  }};
}
async function send(c,mail=env.OWNER_EMAIL) {
  advance(61);
  await c.call('request',{email:mail,lang:'ja'});
  return messages.at(-1);
}
async function login(c) {
  const code=await send(c);
  await c.call('verify',{code});
  return c.call('me');
}
const a=client(),b=client(),db=()=>env.MEMBERS.db;
let user,second,details;
const sample={game:'factory-tycoon',slot:1,revision:0,payload:{lv:21,assets:3312}};
test('only two immutable, unverified reservations; no general signup',async()=>{
  assert.deepEqual(db().prepare('SELECT code FROM dc_number ORDER BY code').all().map(n=>n.code),['0000000000','FFFFFFFFFF']);
  assert.equal(db().prepare('SELECT COUNT(*) c FROM dc_identity').get().c,0);
  for(const sql of [
    "DELETE FROM dc_number","UPDATE dc_account SET state='active'","DELETE FROM dc_account",
    "UPDATE dc_number SET code='9999999999'","INSERT OR REPLACE INTO dc_number(code,kind,subject) VALUES('FFFFFFFFFF','official','replacement_owner')",
    "INSERT INTO dc_number(code,kind,subject) VALUES('0000000001','founder','unauthorized_user')",
    "INSERT INTO dc_number(code,kind,subject,ordinal) VALUES('0000000010','regular','unauthorized_user',16)"
  ]) assert.throws(()=>db().exec(sql));
  env.MODE='closed';await a.call('request',{},503);env.MODE='owners';
  await a.call('me',{},401);
  await a.call('request',{},403,{Origin:'https://site.example.invalid'});
  await a.call('request',{},403,{'X-DC-Account':''});
  await a.call('request',{email:env.OWNER_EMAIL,lang:'ja',number:'0000000000'},400);
  await send(a,'another@example.invalid');
  assert.equal(messages.length,0);
});
test('mail delivery failure does not leave a usable challenge',async()=>{
  providerFailure=true;
  await send(a);providerFailure=false;
  assert.equal(db().prepare('SELECT COUNT(*) n FROM dc_challenge').get().n,0);
});
test('rate limit, code expiry, browser binding, attempt cap',async()=>{
  const code=await send(a);
  await b.call('request',{email:env.OWNER_EMAIL,lang:'en'});
  assert.equal(messages.length,1);
  const ticket=tickets.at(-1);
  assert.deepEqual(await a.call('prefill',{ticket}),{code});
  await b.call('prefill',{ticket},401);
  await a.call('prefill',{ticket:'0'.repeat(72)},401);
  await a.call('me',{},401);
  await b.call('verify',{code},401);
  for(let i=0;i<5;i++) await a.call('verify',{code:code==='00000000'?'11111111':'00000000'},401);
  await a.call('verify',{code},401);
  const expired=await send(a);
  advance(601);
  await a.call('prefill',{ticket:tickets.at(-1)},401);
  await a.call('verify',{code:expired},401);
  assert.equal(db().prepare('SELECT COUNT(*) n FROM dc_identity').get().n,0);
});
test('a single proof pins both identities, one session, no replay',async()=>{
  const code=await send(a), copy=client(a.jar);
  await a.call('verify',{code});
  await copy.call('verify',{code},401);
  user=await a.call('me');
  assert.equal(user.number,'0000000000');
  assert.equal(db().prepare('SELECT COUNT(*) n FROM dc_identity').get().n,2);
  assert.equal(db().prepare('SELECT COUNT(*) n FROM dc_session').get().n,1);
  assert.ok(!JSON.stringify(user).includes('subject'));
  assert.ok(!JSON.stringify(user).includes('mail_key'));
  second=await login(b);
  assert.notEqual(user.scope,second.scope);
});
test('server badges, public number protection, version conflict, 72 h cooldown',async()=>{
  const {earned,...editable}=user.profile;
  details={...editable,name:'テスト',stars:articles.slice(0,5),favorites:[sample.game],
    software:{gx3:{ver:'1.110A',notify:true},gt2:{ver:'1.200A',notify:false},gx2:{ver:'1.100',notify:true}},
    display:['shelf','archive','master']};
  const post=(profile,revision=0)=>({scope:user.scope,revision,profile});
  for(const change of [{number:'FFFFFFFFFF'},{earned:['founder']},{display:['founder']},{display:['shelf','archive','watcher','suite']},
    {stars:['unknown']},{photo:'javascript:'},{software:{gx3:{ver:'x',notify:1}}}]) await a.call('profile',post({...details,...change}),400);
  const updated=await a.call('profile',post(details));
  assert.equal(updated.profile.earned.length,5);
  assert.equal((await a.call('me')).renamedAt,null);
  details={...details,name:'Pilot1'};
  await a.call('profile',post(details,1));
  const stamp=(await a.call('me')).renamedAt;
  assert.ok(stamp);
  advance(2);
  details={...details,icon:'chip'};
  await a.call('profile',post(details,2));
  assert.equal((await a.call('me')).renamedAt,stamp);
  await a.call('profile',post({...details,name:'再変更'},3),409);
  await b.call('profile',{...post(details),scope:second.scope},409);
});
test('save slots, stale revisions, forged subjects and tombstones',async()=>{
  const write=(x={},status=200)=>a.call('save',{scope:user.scope,...sample,...x},status);
  await write({revision:2},409);
  await write({subject:'official'},400);
  await write({slot:11},400);
  await write({payload:{big:'x'.repeat(131073)}},413);
  await write();
  await b.call('save',{scope:second.scope,...sample},409);
  await write({slot:10});
  await write({slot:10,revision:1,payload:null});
  await write({slot:10},409);
});
test('switch rotates session, blocks other tabs, separates owner profiles and saves',async()=>{
  const old=client(a.jar);
  await a.call('switch',{scope:user.scope});
  await old.call('me',{},401);
  const official=await a.call('me');
  assert.equal(official.number,'FFFFFFFFFF');
  assert.equal(official.profile.name,'');
  const {earned,...edit}=official.profile;
  for(const name of ['Ａ','12345678901234567'])await a.call('name-check',{scope:official.scope,name},400);
  for(const name of ['テスト','運営事務局','ＡＤＭＩＮ','電気コントロール公式']){
    assert.equal((await a.call('name-check',{scope:official.scope,name})).available,false);
    assert.equal((await a.call('profile',{scope:official.scope,revision:0,profile:{...edit,name}},409)).error,'duplicate');
  }
  assert.equal((await a.call('name-check',{scope:official.scope,name:'1234567890123456'})).available,true);
  const otherName='ＰＩＬＯＴ１';
  assert.equal((await a.call('name-check',{scope:official.scope,name:otherName})).available,false);
  assert.equal((await a.call('name-check',{scope:official.scope,name:'Pilot2'})).available,true);

  assert.equal((await a.call('profile',{scope:official.scope,revision:0,profile:{...edit,name:otherName}},409)).error,'duplicate');
  assert.equal(official.saves.length,0);
  await a.call('save',{scope:user.scope,...sample},409);
  await a.call('save',{scope:official.scope,...sample,payload:{lv:2}});
  assert.equal((await b.call('load',{scope:second.scope,game:sample.game,slot:1})).payload.lv,21);
  await a.call('logout-all',{scope:official.scope});
  await b.call('me',{},401);
  await a.call('me',{},401);
});
test('persistence across DB restart, another device, session cleanup and rename',async()=>{
  env.MEMBERS.db.close();env.MEMBERS=database(dbFile,false);
  advance(259201);
  await worker.scheduled({},env);
  const fresh=client(),row=await login(fresh);
  assert.equal(row.number,user.number);
  assert.equal(row.profile.name,details.name);
  assert.deepEqual(row.profile.software,details.software);
  assert.deepEqual(row.profile.display,details.display);
  assert.deepEqual(row.profile.stars,details.stars);
  assert.deepEqual((await fresh.call('load',{scope:row.scope,game:sample.game,slot:1})).payload,sample.payload);
  await fresh.call('profile',{scope:row.scope,revision:3,profile:{...details,name:'変更後'}});
  await fresh.call('switch',{scope:row.scope});
  const other=await fresh.call('me');
  assert.equal((await fresh.call('load',{scope:other.scope,game:sample.game,slot:1})).payload.lv,2);
  advance(43201);
  await fresh.call('me',{},401);
  await worker.scheduled({},env);
  assert.equal(db().prepare('SELECT COUNT(*) c FROM dc_session').get().c,0);
});
test('expired holds are reusable and hold history is private',async()=>{
  advance(30*86400+1);
  const x=client(),row=await login(x);
  assert.equal('holds' in row.profile,false);
  await x.call('switch',{scope:row.scope});
  const other=await x.call('me');
  assert.equal((await x.call('name-check',{scope:other.scope,name:'テスト'})).available,true);
  assert.equal((await x.call('name-check',{scope:other.scope,name:'変更後'})).available,false);
});
test('a different configured address cannot take over a verified account',async()=>{
  env.OWNER_EMAIL='different@example.invalid';
  const c=client();
  await c.call('verify',{code:await send(c)},401);
  await c.call('me',{},401);
});

test('legacy login URL takes readers to code entry',async()=>{
  const res=await worker.fetch(new Request(origin+'/'),env,{});
  assert.equal(res.status,302);
  assert.equal(res.headers.get('Location'),'/account-check/#code');
});
