import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database,fixture} from './sqlite-test.mjs';
import worker from './worker.mjs';
import {email} from './auth.mjs';
test('international domains, ASCII aliases and invalid addresses',()=>{
 for(const host of ['gmail.com','outlook.com','icloud.com','proton.me','yahoo.co.jp','hotmail.co.uk','gmx.de','qq.com','naver.com','example.co.in','example.com.br','example.co.za'])
   assert.equal(email('alex+news@'+host),'alex+news@'+host);
 assert.equal(email("O'Neil+team@BÜCHER.de"),"o'neil+team@xn--bcher-kva.de");
 assert.equal(email('friend@例え.テスト'),'friend@xn--r8jz45g.xn--zckzah');
 for(const v of ['.a@a.jp','ab..c@a.de','tail.@a.de','x@foo-.com','x@a.b/evil','x@b.c:888','a@bad%2ecom','x@a.com\nBcc:y','x@a.com@b.com','あ@a.jp','x@localhost','a'.repeat(65)+'@test.com','x@'+ 'a'.repeat(64)+'.com'])assert.equal(email(v),'');
});
const old=globalThis.fetch;
const messages=[];
globalThis.fetch=async(url,init)=>{
 assert.equal(url,'https://api.resend.com/emails');
 messages.push(JSON.parse(init.body));return Response.json({id:'demo'});
};
const db=database(':memory:',false);
db.db.exec(readFileSync(new URL('./pilot/schema.sql',import.meta.url),'utf8'));
db.db.exec('UPDATE dc_gate SET opened=1');
const env=fixture(db);
env.MODE='invitation';env.PILOT_ORIGIN=env.MEMBER_ORIGIN;env.PILOT_INVITES="friend@例え.テスト,alex+demo@example.invalid";
after(()=>{globalThis.fetch=old;db.db.close()});
const jar=new Map();
async function call(route,data,status=200){
 const pending=[];
 const res=await worker.fetch(new Request(env.MEMBER_ORIGIN+'/member-api/'+route,{method:'POST',
 headers:{Origin:env.MEMBER_ORIGIN,'X-DC-Account':'1','Content-Type':'application/json',Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},body:JSON.stringify(data)}),env,{waitUntil:p=>pending.push(p)});
 await Promise.all(pending);
 for(const cookie of res.headers.getSetCookie()){const [key,v]=cookie.split(';')[0].split('=');jar.set(key,v)}
 assert.equal(res.status,status);
 return res.json();
}
for(const lang of ['en','ja'])test(lang+' message, link, prefill, sign in and same member across languages',async()=>{
 const en=lang==='en';
 await call('request',{email:en?'friend@例え.テスト':'alex+demo@example.invalid',lang,consent:true});
 const mail=messages.at(-1);
 assert.equal(mail.to[0],en?'friend@xn--r8jz45g.xn--zckzah':'alex+demo@example.invalid');
 assert.ok(mail.from.startsWith(en?'Denki Control Support':'電気コントロール サポート'));
 assert.ok(mail.subject.includes(en?'Your sign-in code':'ログイン確認コード'));
 assert.ok(mail.html.includes('lang="'+lang+'"'));
 const ticket=mail.text.match(/#fill=([a-f0-9]{72})/)[1];
 const link=env.MEMBER_ORIGIN+(en?'/en':'')+'/account-check/#fill='+ticket;
 assert.ok(mail.html.includes(link)&&mail.text.includes(link));
 assert.match(mail.text,en?/10 minutes/:/10分/);
 const {code}=await call('prefill',{ticket});
 assert.match(code,/^\d{8}$/);assert.ok(mail.text.includes(code)&&mail.html.includes(code));
 assert.equal((await call('verify',{code})).newAccount,true);
 const first=await call('me',{});
 for(const prefix of ['/en','']){
  const res=await worker.fetch(new Request(env.MEMBER_ORIGIN+prefix+'/account-check/'),env,{});
  const html=await res.text();
  assert.ok(html.includes('<html lang="'+(prefix?'en':'ja')+'"'));
  assert.equal((await call('me',{})).number,first.number);
 }
});
test('unsupported local parts get specific feedback without sending',async()=>{
 const before=messages.length;
 const result=await call('request',{email:'利用者@example.invalid',lang:'ja',consent:true},400);
 assert.equal(result.error,'address');assert.equal(messages.length,before);
});