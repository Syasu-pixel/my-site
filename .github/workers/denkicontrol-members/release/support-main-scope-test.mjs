import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
// Exact UI routines, run without external network or Chromium, against deliberately stale sessions.
const source=fs.readFileSync(new URL('./v39-client.mjs',import.meta.url),'utf8');
const block=source.slice(source.indexOf('let supportView=null,supportDraft='),source.indexOf('function home(){'));
function world({routeError,checkError}={}){
 const values=new Map();
 const element=id=>{if(!values.has(id))values.set(id,{textContent:'',innerHTML:'',value:'',disabled:false,hidden:false,scrollHeight:100,scrollTop:0,querySelectorAll:()=>[]});return values.get(id)};
 const initial={thread:{blocked:0,status:'open'},messages:[{id:100,sender:'member',body:'OLD PRIVATE',created:1}],more:true},calls=[];
 const desk={
   async support(before){calls.push(['support',before]);if(routeError)throw Error(routeError);return {thread:initial.thread,messages:[{id:99,sender:'member',body:'OLDER PRIVATE',created:1}],more:false}},
   async sendSupport(body){calls.push(['send',body]);if(routeError)throw Error(routeError);return {thread:initial.thread,messages:[{id:101,sender:'member',body,created:1}],more:false}},
   async recheck(){calls.push(['scope']);if(checkError)throw Error(checkError)},
   async supportAttachmentList(){return {attachments:[]}}
 };
 const sandbox={desk,attachmentRows:d=>d.attachments,revokeDownloads:s=>s.clear(),document:{querySelectorAll:()=>[]},needsCheck:false,a:{name:'OLD ACCOUNT'},t:a=>a,esc:String,hint:String,$:element,perform:fn=>fn(),en:false,clearInvoked:0,clear(){sandbox.clearInvoked++;sandbox.a=null;values.clear()}};
 vm.createContext(sandbox);vm.runInContext(block+'\n globalThis.run={refreshSupport,olderSupport,sendSupport,clearSupportState, syncSupport,state:()=>({supportView,supportDraft,supportUncertain,supportReview}),set:v=>{supportView=v;supportDraft="PRIVATE DRAFT";syncSupport();}};',sandbox);
 sandbox.run.set(initial);return {sandbox,values,calls};
}
for(const method of ['refreshSupport','olderSupport','sendSupport'])for(const error of ['login','changed','access']){
 test(method+' direct '+error+' clears old history/draft and requires login',async()=>{
  const {sandbox,values}=world({routeError:error});await sandbox.run[method]();assert.equal(sandbox.clearInvoked,1);assert.equal(sandbox.a,null);assert.equal(sandbox.run.state().supportView,null);assert.equal(sandbox.run.state().supportDraft,'');assert.equal(values.size,0);
 });
}
for(const method of ['refreshSupport','olderSupport','sendSupport'])for(const error of ['login','changed','unavailable']){
 test(method+' stale 200 response before failed scope recheck never renders old data',async()=>{
  const {sandbox,values,calls}=world({checkError:error});await sandbox.run[method]();assert.equal(calls.at(-1)[0],'scope');assert.equal(sandbox.clearInvoked,1);assert.equal(sandbox.run.state().supportDraft,'');assert.equal(sandbox.run.state().supportView,null);assert.equal(values.size,0);
 });
}
test('lost send response preserves draft, blocks blind retry, never assumes history proves this operation',async()=>{
 const {sandbox,calls,values}=world({routeError:'unavailable'});await sandbox.run.sendSupport();assert.equal(sandbox.run.state().supportUncertain,true);assert.equal(sandbox.run.state().supportDraft,'PRIVATE DRAFT');assert.equal(values.get('#support-send').disabled,true);await sandbox.run.sendSupport();assert.equal(calls.filter(x=>x[0]==='send').length,1);
 sandbox.desk.support=async()=>({thread:{blocked:0,status:'open'},messages:[{id:101,sender:'member',body:'PRIVATE DRAFT',created:1}],more:false});await sandbox.run.refreshSupport();
 assert.equal(sandbox.run.state().supportUncertain,true);assert.equal(sandbox.run.state().supportReview,true);assert.equal(sandbox.run.state().supportDraft,'PRIVATE DRAFT');assert.equal(values.get('#support-review').hidden,false);assert.equal(values.get('#support-send').disabled,true);assert.equal(calls.filter(x=>x[0]==='send').length,1);
});
test('ordinary successful send response with exact scope clears input',async()=>{
 const {sandbox,calls}=world();await sandbox.run.sendSupport();assert.equal(sandbox.run.state().supportDraft,'');assert.equal(sandbox.run.state().supportUncertain,false);assert.equal(calls.at(-1)[0],'scope');
});

for(const method of ['refreshSupport','olderSupport','sendSupport'])test(method+' direct unavailable followed by failed recheck clears old data and draft',async()=>{
 const {sandbox,values,calls}=world({routeError:'unavailable',checkError:'unavailable'});await sandbox.run[method]();assert.equal(calls.at(-1)[0],'scope');assert.equal(sandbox.clearInvoked,1);assert.equal(sandbox.run.state().supportView,null);assert.equal(sandbox.run.state().supportDraft,'');assert.equal(values.size,0);
});
