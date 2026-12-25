import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restoreEmpty} from './restore-empty.mjs';
const game='shiwake-line',slot=1,key='denki.line.v1.best';
function fixture(){
 const values=new Map();
 const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const me={kind:'regular',scope:'verified',number:'0000000010',saves:[{game,slot,occupied:1,revision:1}]};
 const parts={[key]:7000};
 const api=async op=>op==='me'?me:{revision:1,payload:{guestFormat:1,parts}};
 const go=(changes={})=>restoreEmpty({game,slot,api,confirmed:true,locks:{request:(_,fn)=>fn()},store,...changes});
 return {values,go,me,parts,store};
}
test('new device restore, no overwrite',async()=>{
 const {values,go}=fixture();assert.equal(await go(),'restored');assert.equal(values.get(key),'7000');
 values.set(key,'9000');assert.equal(await go(),'conflict');assert.equal(values.get(key),'9000');
});
test('no arbitrary keys, shared devices or other members',async()=>{
 const {values,go,parts}=fixture();assert.equal(await go({sharedDevice:true}),'blocked');
 parts.extra='x';assert.equal(await go(),'invalid');assert.equal(values.size,0);
 values.set('dc.guest.v1.owner','0000000011');assert.equal(await go(),'other-account');
});
test('storage limit rolls back device link',async()=>{
 const {values,go,store}=fixture();
 store.setItem=(k,v)=>{if(k===key)throw Error();values.set(k,v)};
 assert.equal(await go(),'retry');assert.equal(values.size,0);
});
