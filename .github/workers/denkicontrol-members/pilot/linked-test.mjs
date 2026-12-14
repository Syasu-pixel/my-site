import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {runInNewContext} from 'node:vm';
import {memberDesk} from '../member-desk.mjs';
import {handle,host,origin} from './local-server.mjs';

const jar=new Map();
async function request(url,{body,headers={}}={}){
 const req=Object.assign(Readable.from(body?[body]:[]),{url,method:body?'POST':'GET',
  headers:{host,origin,cookie:[...jar].map(pair=>pair.join('=')).join('; '),...Object.fromEntries(Object.entries(headers).map(([k,v])=>[k.toLowerCase(),v]))}});
 const h={};let data;
 const res={statusCode:200,setHeader(k,v){h[k.toLowerCase()]=v},end(s){data=String(s)}};
 await handle(req,res);
 for(const cookie of h['set-cookie']||[]){
   const [k,v]=cookie.split(';')[0].split('=');
   if(v)jar.set(k,v);else jar.delete(k);
 }
 return {ok:res.statusCode===200,status:res.statusCode,json:async()=>JSON.parse(data),text:async()=>data};
}
const read=async path=>(await request(path)).text();
async function screen(lang){
 const pathname=(lang==='en'?'/en':'')+'/mypage/';
 const shell=await read(pathname);
 assert.match(shell,/linked\.mjs/);assert.doesNotMatch(shell,/desk\.js/);
 const listeners={},root={querySelector:()=>null,addEventListener(k,v){listeners[k]=v}};
 const toast={classList:{add(){},remove(){}}};
 const location={pathname,hash:''};
 const ctx={confirm:()=>true,atob,ImageData:class{constructor(data){this.data=data}},memberDesk,fetch:request,structuredClone,location,console,
  document:{createElement(tag){assert.equal(tag,"canvas");return {getContext:()=>({putImageData(img){root.rgba=img.data}}),toDataURL:()=>"data:image/png;base64,test"}},documentElement:{lang},getElementById:()=>root,querySelector:()=>toast,addEventListener(){}},
  window:{addEventListener(){}},history:{replaceState(a,b,url){location.hash='#'+url.split('#')[1]}},
  setTimeout(){},clearTimeout(){}};
 const script=(await read('/mypage/linked.mjs')).replace(/^import .*member-desk.*$/m,'').replace('perform(()=>refresh());','globalThis.start=perform(()=>refresh());');
 runInNewContext(await read('/mypage/data.js')+'\n'+script+
  '\nglobalThis.ui={setAddress:v=>address=v,desk,send,refresh,draw,verify:async()=>{await call("verify",{code:previewCode,device:"personal"});await refresh("home")}}',ctx);
 await ctx.start;
 return {...ctx.ui,root,toast,listeners,location,account:ctx.window.dcPreviewAccount};
}
test('Local rehearsal denies foreign origins and arbitrary routes',async()=>{
 assert.equal((await request('/member-api/request',{body:'{}',headers:{origin:'https://example.invalid','x-dc-account':'1','content-type':'application/json'}})).status,403);
 assert.equal((await request('/worker.mjs')).status,404);
});
test('Japanese setup, profile, sign out and English return through worker and SQL',async t=>{
 const clock=Date.now;let delta=0;Date.now=()=>clock()+delta;t.after(()=>Date.now=clock);
 const ja=await screen('ja');
 assert.match(ja.root.innerHTML||ja.toast.textContent,/登録・ログイン/);
 await ja.send();assert.match(ja.root.innerHTML,/<strong>\d{8}<\/strong>/);
 await ja.verify();assert.match(ja.root.innerHTML,/プロフィールを設定/);
 let prevented=false;
 ja.listeners.keydown({target:{id:'nickname'},key:'Enter',preventDefault(){prevented=true}});
 assert.ok(prevented);
 assert.equal(await ja.desk.available('TestPlayer'),true);
 await ja.desk.save({name:'TestPlayer',icon:'bolt',stars:['factory-tycoon','plc-basic'],software:{gx3:{ver:'1.130L',notify:true}}});
 await ja.refresh('home');assert.match(ja.root.innerHTML,/こんにちは、TestPlayer/);
 for(const page of ['favorites','settings','profile','games','software']){
   ja.location.hash='#'+page;ja.draw();assert.match(ja.root.innerHTML,/TestPlayer/);
 }
 await ja.account.logout();assert.doesNotMatch(ja.root.innerHTML,/TestPlayer/);
 await assert.rejects(ja.desk.refresh(),/login/);
 delta+=65000;
 const en=await screen('en');await en.send();await en.verify();
 assert.match(en.root.innerHTML,/Hello, TestPlayer/);
 const saved=en.desk.view();
 assert.equal(saved.icon,'bolt');assert.equal(saved.software.gx3.ver,'1.130L');
 assert.deepEqual(saved.stars.sort(),['factory-tycoon','plc-basic']);
 const photo=Buffer.alloc(128*128*4,143).toString('base64');
 await en.desk.save({photo});await en.desk.logout();delta+=65000;
 const again=await screen('ja');await again.send();
 await again.verify();
 assert.equal(Buffer.from(again.root.rgba).toString('base64'),photo);
 assert.equal(again.desk.view().photoRGBA,photo);
 await again.desk.save({name:'NewPlayer'});
 await again.refresh('profile');
 assert.match(again.root.innerHTML,/readonly/);
 await assert.rejects(again.desk.save({name:'ThirdPlayer'}),/cooldown/);
 const click=(ui,act)=>ui.listeners.click({target:{closest:()=>({closest:()=>null,hasAttribute:()=>false,dataset:{act}})}});
 await again.refresh('settings');assert.match(again.root.innerHTML,/退会を申請する/);
 await click(again,'close');assert.match(again.root.innerHTML,/退会申請中/);
 assert.doesNotMatch(again.root.innerHTML,/NewPlayer/);
 const pending=await screen('en');
 assert.match(pending.root.innerHTML,/Cancel account closure/);
 await click(pending,'restore');assert.match(pending.root.innerHTML,/Hello, NewPlayer/);
 await pending.account.logout();delta+=65000;
 const second=await screen('en');
 second.setAddress('second@example.invalid');await second.send();await second.verify();
 assert.equal(await second.desk.available('NewPlayer'),false);
 assert.doesNotMatch(second.root.innerHTML,/TestPlayer/);
 await assert.rejects(second.desk.save({name:'NewPlayer',icon:'bolt'}),/duplicate/);
});
