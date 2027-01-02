import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../assets/js/member-favorites.js',import.meta.url),'utf8');
const wait=()=>new Promise(r=>setImmediate(r));
function harness(responses,language='ja',host='https://denkicontrol.com',timers={setTimeout,clearTimeout}){
 const events={},windowEvents={},calls=[],opened=[],label={textContent:''},note={textContent:'',hidden:true},attrs={};
 const parent={dataset:{favoriteLanguage:language},querySelector:()=>note};
 const button={dataset:{dcFavorite:'plc-basic'},disabled:false,isConnected:true,closest:s=>s.includes('control')?parent:button,querySelector:()=>label,setAttribute:(k,v)=>attrs[k]=v};
 const document={querySelectorAll:()=>[button],addEventListener:(k,f)=>events[k]=f,body:{},hidden:false};
 const window={open:(...v)=>opened.push(v),addEventListener:(k,f)=>windowEvents[k]=f};
 let responseQueue=[...responses];
 vm.runInNewContext(source,{document,window,location:{origin:host},MutationObserver:class{observe(){}},setTimeout:timers.setTimeout,clearTimeout:timers.clearTimeout,fetch:async(u,opts)=>{calls.push([u,JSON.parse(opts.body),opts]);const res=await responseQueue.shift();assert(res,'unexpected request');return new Response(JSON.stringify(res.body),{status:res.status})}});
 return {button,label,note,attrs,calls,opened,click:()=>events.click?.({target:button}),push:r=>responseQueue.push(r),refresh:()=>windowEvents.focus?.(),emit:(name,data={})=>events[name]?.({target:button,...data}),emitWindow:(name,data={})=>windowEvents[name]?.(data)};
}
const ready=(tag,selected)=>({status:200,body:{state:'ready',scopeTag:tag.repeat(64),items:[{id:'plc-basic',selected}]}});
test('public controller waits for server confirmation, sends desired state with opaque token, and never stores credentials',async()=>{
 const h=harness([ready('a',false),ready('a',true)]);await wait();assert.equal(h.label.textContent,'お気に入り登録');assert.equal(h.attrs['aria-pressed'],'false');
 await h.click();assert.equal(h.label.textContent,'お気に入り解除');assert.equal(h.attrs['aria-pressed'],'true');assert.equal(h.note.textContent,'登録しました。');
 assert.equal(h.calls.length,2);assert.equal(h.calls[1][1].selected,true);assert.equal(h.calls[1][1].scopeTag,'a'.repeat(64));assert.equal(h.calls[1][2].credentials,'include');assert.equal(h.calls[1][2].mode,'cors');assert.equal(h.calls[1][2].headers['X-DC-Favorite'],'1');assert(!source.includes('localStorage'));assert(!source.includes('sessionStorage'));
});
test('account changed during click re-reads state without repeating mutation; signed out only opens login',async()=>{
 const h=harness([ready('a',false),{status:409,body:{error:'changed'}},ready('b',false)],'en');await wait();await h.click();assert.equal(h.label.textContent,'Add favorite');assert.match(h.note.textContent,/account changed/i);assert.equal(h.calls.filter(([,body])=>body.op==='set').length,1);
 const guest=harness([{status:401,body:{error:'login'}}],'en');await wait();assert.equal(guest.label.textContent,'Sign in to save');await guest.click();assert.equal(guest.opened[0][0],'https://members.denkicontrol.com/en/mypage/#login');assert.equal(guest.calls.length,1);
 assert.equal(harness([],'ja','https://other.invalid').calls.length,0);
});

test('scheduled read waits through keyboard activation; release and cancelled pointer restore refresh',async()=>{
 let next=null,serial=0;const timers={setTimeout:fn=>{const id=++serial;next={id,fn};return id},clearTimeout:id=>{if(next?.id===id)next=null}};
 const tick=async()=>{assert(next,'expected scheduled status timer');const {fn}=next;next=null;fn();await wait()};
 const h=harness([ready('a',false),ready('a',true),ready('a',false)],'en','https://denkicontrol.com',timers);await wait();
 h.emit('keydown',{key:' '});h.refresh();
 try{await tick();assert.equal(h.calls.length,1);assert.equal(h.button.disabled,false)}
 finally{h.emitWindow('keyup',{key:' '})}
 await tick();assert.equal(h.calls.length,2);assert.equal(h.label.textContent,'Remove favorite');
 h.emit('pointerdown',{pointerId:4});h.refresh();
 try{await tick();assert.equal(h.calls.length,2);assert.equal(h.button.disabled,false)}
 finally{h.emitWindow('pointercancel',{pointerId:4})}
 await tick();assert.equal(h.calls.length,3);assert.equal(h.label.textContent,'Add favorite');
});

test('unknown initial read disables write; background read does not block a confirmed write or overwrite it with stale response',async()=>{
 let finishInitial,finishBackground;const initial=new Promise(r=>finishInitial=r),background=new Promise(r=>finishBackground=r);
 let next=null,serial=0;const timers={setTimeout:fn=>{const id=++serial;next={id,fn};return id},clearTimeout:id=>{if(next?.id===id)next=null}};
 const tick=async()=>{assert(next);const {fn}=next;next=null;fn();await wait()};
 const h=harness([initial,background,ready('a',true)],'en','https://denkicontrol.com',timers);
 assert.equal(h.button.disabled,true);await h.click();assert.equal(h.calls.length,1);
 finishInitial(ready('a',false));await wait();assert.equal(h.label.textContent,'Add favorite');
 h.refresh();await tick();assert.equal(h.button.disabled,false);assert.equal(h.label.textContent,'Add favorite');
 await h.click();assert.equal(h.calls.length,3);assert.equal(h.calls[2][1].scopeTag,'a'.repeat(64));assert.equal(h.label.textContent,'Remove favorite');
 finishBackground(ready('a',false));await wait();assert.equal(h.label.textContent,'Remove favorite');assert.equal(h.attrs['aria-pressed'],'true');assert.equal(h.calls.length,3);
});
test('account switch during background read and pointer press never repurposes the old gesture for new scope',async()=>{
 let finish;const background=new Promise(r=>finish=r);
 let next=null,serial=0;const timers={setTimeout:fn=>{const id=++serial;next={id,fn};return id},clearTimeout:id=>{if(next?.id===id)next=null}};
 const tick=async()=>{assert(next);const {fn}=next;next=null;fn();await wait()};
 const h=harness([ready('a',false),background,{status:409,body:{error:'changed'}},ready('b',false)],'en','https://denkicontrol.com',timers);await wait();
 h.refresh();await tick();h.emit('pointerdown',{pointerId:7});
 finish(ready('b',true));await wait();assert.equal(h.label.textContent,'Add favorite','held old scope is not replaced mid-gesture');
 h.emitWindow('pointerup',{pointerId:7});await h.click();
 const writes=h.calls.filter(([,body])=>body.op==='set');assert.equal(writes.length,1);assert.equal(writes[0][1].scopeTag,'a'.repeat(64));assert.equal(h.label.textContent,'Add favorite');assert.equal(h.attrs['aria-pressed'],'false');assert.match(h.note.textContent,/account changed/i);
});
