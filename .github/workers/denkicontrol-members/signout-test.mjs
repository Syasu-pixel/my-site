import {test} from 'node:test';
import assert from 'node:assert/strict';
import {render} from './page.mjs';
import {runInNewContext} from 'node:vm';
for(const en of [false,true]) for(const all of [false,true]){
 test((en?'en':'ja')+' sign-out confirmation '+(all?'everywhere':'current'),async()=>{
  const script=render(en,'test',true).match(/<script nonce="test">([\s\S]*?)<\/script>/)[1];
  const part=script.slice(script.indexOf('async function signOut('),script.indexOf('async function home('));
  const calls=[],nodes=[],updates=[];
  const ctx={dirty:true,requestedEmail:'test',retryAt:1,document:{body:{}},t:(j,e)=>en?e:j,
    element(parent,tag,text,props){
      const node={tag,text,...props,setAttribute(){},showModal(){},remove(){},
        addEventListener(type,fn){if(type==='close')this.done=fn;},
        close(value){this.returnValue=value;this.done();}};
      nodes.push(node);return node;
    },message:value=>updates.push(value),call:async(route,input)=>calls.push([route,input.scope]),signIn:()=>updates.push('login')};
  runInNewContext(part,ctx);
  for(const choice of ['cancel','escape','confirm']){
   nodes.length=0;
   const result=ctx.signOut('private',all);
   const [cancel,confirm]=nodes.filter(n=>n.tag==='button');
   assert.equal(cancel.autofocus,true);
   assert.match(nodes[1].text,all?/すべての端末|all devices/:/本当にログアウト|sure you want/);
   assert.match(nodes[2].text,/未保存|Unsaved/);
   assert.equal(calls.length,0);
   if(choice==='escape')nodes[0].close();
   else (choice==='cancel'?cancel:confirm).onclick();
   await result;
   if(choice!=='confirm'){assert.equal(calls.length,0);assert.ok(!updates.includes('login'));}
  }
  assert.deepEqual(calls,[[all?'logout-all':'logout','private']]);
  assert.equal(updates.at(-1),'login');
 });
}
