import vm from 'node:vm';import assert from 'node:assert/strict';import fs from 'node:fs';import {createMemberCountrySync} from '../assets/js/member-country-sync.mjs';
let source=fs.readFileSync(new URL('../.github/site-shells/ui-proposal/header.js',import.meta.url),'utf8');
const loader="const m=await import('/assets/js/member-country-sync.mjs');accountSync=m.memberCountrySync();";
assert(source.includes(loader));source=source.replace(loader,'accountSync=__testHelper;');
const tick=()=>new Promise(r=>setImmediate(r));
function harness({lang='ja',local='JP',remote='US',route='/en/articles/plc-basic.html',remoteState='ready',confirm=true,canSave=true}={}){
 const nav=[],requests=[],events={document:{},header:{},window:{}},storage=new Map(local===null?[]:[['dc-country-language-v1',local]]);
 const create=(attrs={})=>({hidden:false,value:'',textContent:'',disabled:false,attrs,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],addEventListener(){},focus(){},contains(){return false},closest(){return null}});
 const root={lang,dataset:{}},field=create(),status=create(),pair=route?create({'href':route,'hreflang':lang==='ja'?'en':'ja'}):null;
 field.options=['LEGACY','GLOBAL','JP','US','CA'].map(value=>({value,textContent:value}));
 const nodes=Object.fromEntries(['read','apply','save','status','actions','link'].map(x=>[x,create()]));
 const header=create();header.querySelector=x=>{
   if(x.startsWith('#dc-country-account-'))return nodes[x.slice(20)]??null;
   return {'#dc-country-select':field,'#dc-country-status':status,'.dc-alternative':pair}[x]??null;
 };
 header.addEventListener=(k,f)=>(events.header[k]??=[]).push(f);
 const controls=new Map(),document={documentElement:root,hidden:false,querySelector:x=>x==='.dc-shell'?header:null,getElementById:id=>{if(!controls.has(id))controls.set(id,create());return controls.get(id)},addEventListener:(k,f)=>(events.document[k]??=[]).push(f),dispatchEvent:e=>{for(const f of events.document[e.type]||[])f(e)}};
 const window={confirm:()=>confirm,matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener:(k,f)=>(events.window[k]??=[]).push(f)};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 const token='a'.repeat(64);
 const helper=createMemberCountrySync({origin:'https://denkicontrol.com',storage:()=>localStorage,notify:detail=>document.dispatchEvent({type:'dc:account-country-sync',detail}),fetcher:async(url,opt)=>{
  const body=JSON.parse(opt.body);requests.push({url,body});
  if(remoteState==='signed-out')return {status:401,ok:false};
  if(body.op==='set'){
    assert.equal(body.scopeTag,token);assert.equal(body.confirmed,true);
    remote=body.country;
  }
  return {status:200,ok:true,json:async()=>({state:'ready',country:remote,scopeTag:token,canSave})};
 }});
 const location={origin:'https://denkicontrol.com',assign:x=>nav.push(x)};
 vm.runInNewContext(source,{document,window,localStorage,location,navigator:{},URL,CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},__testHelper:helper,setTimeout:()=>{},Map});
 const click=async k=>{for(const f of events.header.click||[])f({target:{closest:()=>({id:'dc-country-account-'+k})}});await tick();await tick()};
 return {nav,requests,storage,nodes,status,root,field,click,emit:(type,detail)=>document.dispatchEvent({type,detail})};
}
let a=harness();assert.equal(a.requests.length,0);await a.click('read');assert.equal(a.requests.length,1);assert.equal(a.storage.get('dc-country-language-v1'),'JP');assert.equal(a.nav.length,0);
await a.click('apply');assert.equal(a.requests.length,1);assert.equal(a.storage.get('dc-country-language-v1'),'US');assert.deepEqual(a.nav,['/en/articles/plc-basic.html']);
assert(![...a.storage.values()].includes('a'.repeat(64)));
let same=harness({lang:'ja',local:'US',remote:'US'});await same.click('read');await same.click('apply');assert.equal(same.nav.length,0);assert.equal(same.root.lang,'ja');
let manual=harness({lang:'en',local:'JP',remote:'JP',route:'/articles/plc-basic.html'});await manual.click('read');await manual.click('apply');assert.equal(manual.nav.length,0);assert.equal(manual.root.lang,'en');
let save=harness({lang:'en',local:'CA',remote:'JP',route:'/articles/plc-basic.html'});await save.click('read');await save.click('save');assert.equal(save.requests.length,2);assert.equal(save.requests[1].body.country,'CA');assert.equal(save.nav.length,0);assert.equal(save.storage.get('dc-country-language-v1'),'CA');
let cancel=harness({confirm:false});await cancel.click('read');await cancel.click('apply');await cancel.click('save');assert.equal(cancel.requests.length,1);assert.equal(cancel.storage.get('dc-country-language-v1'),'JP');assert.equal(cancel.nav.length,0);
let guest=harness({remoteState:'signed-out'});await guest.click('read');await guest.click('apply');await guest.click('save');assert.equal(guest.requests.length,1);assert.equal(guest.storage.get('dc-country-language-v1'),'JP');
let missing=harness({route:null});await missing.click('read');await missing.click('apply');assert.equal(missing.nav.length,0);assert.match(missing.status.textContent,/ありません/);
let passive=harness();passive.emit('dc:account-country-sync',{country:'US',persisted:true});assert.equal(passive.nav.length,0);assert.equal(passive.requests.length,0);
let unselected=harness({remote:null});await unselected.click('read');await unselected.click('apply');assert.equal(unselected.nav.length,0);assert.equal(unselected.storage.get('dc-country-language-v1'),'JP');
let stale=harness();await stale.click('read');stale.emit('dc:arcade-language-change',{});await stale.click('save');assert.equal(stale.requests.length,1);
console.log('PASS actual helper integrated with header, 10 scenarios: explicit account read/apply/save, same-country manual language, cancellation, guest, unavailable pair, passive event, null and stale view. No actual network.');

let legacy=harness({local:'IN',remote:'IN'});assert.equal(legacy.field.value,'LEGACY');assert.equal(legacy.root.dataset.purchaseCountry,'GLOBAL');assert.equal(legacy.storage.get('dc-country-language-v1'),'IN');await legacy.click('read');await legacy.click('apply');await legacy.click('save');assert.equal(legacy.requests.length,1);assert.equal(legacy.storage.get('dc-country-language-v1'),'IN');
