import vm from 'node:vm';import assert from 'node:assert/strict';import fs from 'node:fs';import {countryCodes as codes} from '../assets/js/member-country-sync.mjs';
const src=fs.readFileSync(new URL('../.github/site-shells/ui-proposal/header.js',import.meta.url),'utf8');
const read=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const articlePaths=read('.github/site-shells/manifest.json').pages.map(x=>x.output), articleSet=new Set(articlePaths);
const additional=read('.github/site-shells/additional/manifest.json').pages;
const rows=[...articlePaths.map(path=>{const en=path.startsWith('en/'),other=en?path.slice(3):'en/'+path;return {path,kind:'article',lang:en?'en':'ja',counterpart:articleSet.has(other)?'/'+other:null};}),...additional.map(x=>({path:x.path,kind:'additional',lang:x.path.startsWith('en/')?'en':'ja',counterpart:x.realCounterpart}))];
function run({lang='ja',route=null,saved=null,arcade=false,player=false,storageThrows=false}={}) {
 const nav=[],events=[],clicks=[],store=new Map(saved===null?[]:[['dc-country-language-v1',saved]]),on={header:{},window:{},document:{}};
 const root={lang,dataset:{}};
 const create=(attrs={})=>({value:'',hidden:false,textContent:'',attrs,getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],addEventListener(){},focus(){},contains(){return false},click(){clicks.push('clicked')},closest(){return null}});
 const select=create(),status=create(),code=create(),toggle=create(),pair=route?create({'href':route.path,'hreflang':route.lang,...(arcade?{'data-pick':route.lang}:{})}):null;
 const header=create();header.querySelector=x=>({'#dc-country-select':select,'#dc-country-status':status,'#dc-country-code':code,'#dc-country-toggle':toggle,'.dc-alternative':pair}[x]??null);
 header.addEventListener=(k,fn)=>(on.header[k]??=[]).push(fn);
 const controls=new Map();
 const document={documentElement:root,querySelector:x=>x==='.dc-shell'?header:null,getElementById:id=>{if(!controls.has(id))controls.set(id,create());return controls.get(id)},addEventListener:(k,fn)=>(on.document[k]??=[]).push(fn),dispatchEvent:e=>events.push(e)};
 const window={matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener:(k,fn)=>(on.window[k]??=[]).push(fn),...(player?{gamePref:{select:x=>{clicks.push('gamePref:'+x);root.lang=x}}}:{})};
 const localStorage={getItem:k=>{if(storageThrows)throw Error('storage blocked');return store.get(k)??null},setItem:(k,v)=>{if(storageThrows)throw Error('storage blocked');store.set(k,v)}};
 const location={origin:'https://denkicontrol.com',pathname:lang==='ja'?'/articles/example.html':'/en/articles/example.html',assign:x=>nav.push(x)};
 vm.runInNewContext(src,{document,window,localStorage,location,navigator:{},URL,CustomEvent:class{constructor(type,{detail}){this.type=type;this.detail=detail}},setTimeout:()=>{},Map});
 function change(v){select.value=v;for(const fn of on.header.change||[])fn({target:{id:'dc-country-select',value:v}})}
 function storage(v){store.set('dc-country-language-v1',v);for(const fn of on.window.storage||[])fn({key:'dc-country-language-v1'})}
 function pageShow(){for(const fn of on.window.pageshow||[])fn({})}
 function manual(v){root.lang=v;for(const fn of on.document['dc:arcade-language-change']||[])fn({})}
 return {nav,clicks,store,events,select,status,code,toggle,root,change,storage,pageShow,manual};
}
let count=0,missing=0;
for(const row of rows.filter(x=>x.kind!=='arcade')){
 const other=row.lang==='ja'?'en':'ja',route=row.counterpart&&{lang:other,path:row.counterpart};
 for(const code of codes){
  const next=code==='JP'?'ja':'en',prior=code==='JP'?'US':'JP';
  const unchanged=run({lang:row.lang,route,saved:code});
  assert.equal(unchanged.select.value,code);
  assert.equal(unchanged.root.lang,row.lang);
  assert.equal(unchanged.nav.length,0,'direct/bookmark or manually chosen language must not redirect');
  unchanged.change(code);
  assert.equal(unchanged.nav.length,0,'same country must not reset a manually changed display language');
  assert.equal(unchanged.store.get('dc-country-language-v1'),code);
  assert.equal(unchanged.root.lang,row.lang);
  count++;
  const changed=run({lang:row.lang,route,saved:prior});
  assert.equal(changed.select.value,prior);
  changed.change(code);
  assert.equal(changed.store.get('dc-country-language-v1'),code);
  assert.equal(changed.select.value,code);
  const target=next!==row.lang&&route?route.path:null;
  assert.deepEqual(changed.nav,target?[target]:[]);
  if(next!==row.lang&&!route){assert.match(changed.status.textContent,/ありません|no Japanese counterpart/);missing++}
  count++;
 }
}
for(const bad of ['https://evil.example/','//evil.example/','/en/../admin/','/en/foo?next=foo','/en/../','/wrong-language/','javascript:alert(1)']){
 const r=run({route:{path:bad,lang:'en'}});r.change('US');assert.equal(r.nav.length,0);count++
}
const nonpair=run({saved:'BAD'});assert.equal(nonpair.select.value,'GLOBAL');nonpair.change('BAD');assert.equal(nonpair.nav.length,0);
const storage=run({route:{path:'/en/articles/example.html',lang:'en'}});storage.storage('US');storage.pageShow();assert.equal(storage.select.value,'US');assert.equal(storage.nav.length,0);
const blocked=run({storageThrows:true,route:{path:'/en/articles/example.html',lang:'en'}});blocked.change('US');assert.deepEqual(blocked.nav,['/en/articles/example.html']);assert.equal(blocked.select.value,'US');assert.match(blocked.status.textContent,/保存できない/);
const game=run({arcade:true,player:true,route:{path:'?lang=en',lang:'en'}});game.change('US');assert.deepEqual(game.clicks,['gamePref:en']);assert.equal(game.nav.length,0);assert.equal(game.root.lang,'en');assert.equal(game.select.value,'US');game.manual('ja');game.change('US');assert.equal(game.root.lang,'ja');assert.equal(game.select.value,'US');assert.deepEqual(game.clicks,['gamePref:en']);
const catalog=run({arcade:true,route:{path:'/en/games/',lang:'en'}});catalog.change('US');assert.deepEqual(catalog.clicks,['clicked']);assert.equal(catalog.nav.length,0);
const initial=run();assert.equal(initial.select.value,'GLOBAL');assert.equal(initial.nav.length,0);assert.equal(initial.store.size,0);
assert.ok(src.includes("dc-country-language-v1"));assert.ok(!src.includes("dc-purchase-market-v1"));
console.log('PASS',count+6,'real generated-header route matrix / adversarial and adapter scenarios; fallback-with-notice',missing);

const legacy=run({saved:'IN'});assert.equal(legacy.select.value,'LEGACY');assert.equal(legacy.root.dataset.purchaseCountry,'GLOBAL');assert.equal(legacy.store.get('dc-country-language-v1'),'IN');legacy.change('AE');assert.equal(legacy.store.get('dc-country-language-v1'),'IN');legacy.change('GLOBAL');assert.equal(legacy.store.get('dc-country-language-v1'),'GLOBAL');
