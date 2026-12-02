import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {mountPrivateTest} from '../../admin/private-ui.mjs';
class Element {
 constructor(tag='div'){this.tag=tag;this.children=[];this.listeners={};this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this[k]=v;}
 addEventListener(k,v){this.listeners[k]=v;}
 async click(){if(!this.disabled)await this.listeners.click?.();}
 after(node){this.next=node;}
 remove(){this.removed=true;this.replaceChildren();}
 querySelector(){return new Element();}
}
const doc={createElement:tag=>new Element(tag)};
const flatten=root=>[root,...root.children.flatMap(flatten)];
const button=(root,text)=>flatten(root).find(e=>e.tag==='button'&&e.textContent===text);
function fixture(){
 let token='synthetic-session',state='empty',status=200;
 const calls=[],root=new Element();
 const fetcher=async(url,options)=>{
  calls.push({op:url.split('/').at(-1),method:options.method});
  assert.equal(new URL(url).origin,'https://comments.denkicontrol.com');
  assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');
  const op=url.split('/').at(-1);
  if(status===200){if(op==='post')state='pending';if(op==='approve')state='published';if(op==='hide')state='hidden';}
  const row={id:'fixture',rev:1,body:'SYNTHETIC fixture',state};
  const body=op==='form'?{form:'private-synthetic-v1'}:{pending:state==='pending'?[row]:[],published:state==='published'?[row]:[],visible:state==='published'?[row]:[]};
  return {ok:status===200,status,url,redirected:false,headers:new Headers({'content-type':'application/json'}),json:async()=>body};
 };
 return {root,calls,fetcher,getToken:async()=>token,pageOrigin:'https://denkicontrol.com',doc,setToken:x=>token=x,setStatus:x=>status=x,getState:()=>state};
}
test('explicit clicks submit one fixture, approve, show privately, hide',async()=>{
 const f=fixture();await mountPrivateTest(f);
 assert.deepEqual(f.calls.map(c=>c.method),['GET','GET']);
 await button(f.root,'合成1件を投稿').click();assert.equal(f.getState(),'pending');
 assert.ok(flatten(f.root).some(e=>e.textContent==='承認待ち 1 / 限定表示 0'));
 await button(f.root,'承認').click();assert.equal(f.getState(),'published');
 assert.ok(flatten(f.root).some(e=>e.textContent==='承認待ち 0 / 限定表示 1'));
 await button(f.root,'非表示').click();assert.equal(f.getState(),'hidden');
 assert.equal(f.calls.filter(c=>c.op==='post').length,1);
 assert.equal(flatten(f.root).find(e=>e.tag==='label').children[0].tag,'textarea');
});
test('no session and wrong page origin send no requests',async()=>{
 for(const variant of ['logout','origin']){const f=fixture();if(variant==='logout')f.setToken(null);else f.pageOrigin='https://preview.invalid';await assert.rejects(mountPrivateTest(f));assert.equal(f.calls.length,0);}
});
test('role refusal renders no form',async()=>{const f=fixture();f.setStatus(403);await assert.rejects(mountPrivateTest(f));assert.equal(f.root.children.length,0);assert.equal(f.calls.length,1);});
test('identity changes during response clear view',async()=>{const f=fixture(),fetcher=f.fetcher;f.fetcher=async(...a)=>{const r=await fetcher(...a);f.setToken('different-synthetic-session');return r;};await assert.rejects(mountPrivateTest(f));assert.equal(f.root.children.length,0);});
test('clear prevents stale button from posting',async()=>{const f=fixture();const view=await mountPrivateTest(f),submit=button(f.root,'合成1件を投稿');view.clear();await submit.click();assert.equal(f.calls.filter(c=>c.method==='POST').length,0);});
test('expired authorization clears already rendered form',async()=>{const f=fixture();await mountPrivateTest(f);f.setStatus(401);await button(f.root,'試験一覧を更新').click();assert.equal(f.root.children.length,0);});
test('failed write is not automatically retried',async()=>{const f=fixture();await mountPrivateTest(f);f.setStatus(503);await button(f.root,'合成1件を投稿').click();assert.equal(f.calls.filter(c=>c.method==='POST').length,1);assert.equal(f.getState(),'empty');});
async function runEntry(privateFailure){
 const source=readFileSync(new URL('../../admin/comments-entry.js',import.meta.url),'utf8');
 const elements=new Map();const element=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
 let callback,normalReads=0,normalClears=0,privateClears=0;
 const user={id:'synthetic-user',is_anonymous:false};
 const sb={auth:{onAuthStateChange:cb=>{callback=cb;},getSession:async()=>({data:{session:{user,access_token:'synthetic-session'}}}),getUser:async()=>({data:{user}})}};
 const imports=async spec=>spec.startsWith('./private-ui')?{mountPrivateTest:async()=>{if(privateFailure)throw Error('not deployed');return{clear:()=>privateClears++};}}:{makeClient:()=>({listPage:async()=>{normalReads++;return{rows:[]};}}),mountDashboard:()=>({refresh:async()=>{},clear:()=>normalClears++})};
 vm.runInNewContext(source.replaceAll('await import(','await imports('),{window:{supabase:{createClient:()=>sb}},document:{getElementById:element,createElement:doc.createElement},imports,location:{replace:()=>{}},setTimeout,clearTimeout,AbortController});
 await new Promise(resolve=>setImmediate(resolve));
 return{elements,normalReads,callback,clears:()=>({normalClears,privateClears})};
}
test('ordinary entry still lists when optional API is absent',async()=>{const r=await runEntry(true);assert.equal(r.normalReads,1);assert.equal(r.elements.get('commentQueueState').textContent,'接続済み');assert.equal(r.elements.get('commentModeration').next.removed,true);});
test('ordinary entry clears both views on signout or changed account',async()=>{for(const event of ['SIGNED_OUT','SIGNED_IN']){const r=await runEntry(false);r.callback(event,{user:{id:'another-synthetic-user'}});assert.deepEqual(r.clears(),{normalClears:1,privateClears:1});}});
