import vm from 'node:vm';import {test} from 'node:test';import assert from 'node:assert/strict';
import {assets} from './build.mjs';
import {badges} from '../catalog.mjs';
test('generated release keeps the reviewed badge UI and never awards non-active designs',async()=>{
const x=assets(), body=x['/mypage/linked.mjs'], starts=body.indexOf('const medalCatalog='), ends=body.indexOf('\n\nfunction settings(){',starts);
assert.ok(starts>0&&ends>starts);assert.equal(Object.keys(badges).length,5);
for(const key of Object.keys(x).filter(k=>k.startsWith('/mypage/pins/')))assert.equal(Buffer.from(x[key],'base64').subarray(8,12).toString(),'WEBP');
assert.equal(Object.keys(x).filter(k=>k.startsWith('/mypage/pins/')).length,9);
for(const en of [false,true]){
 let dlg,task,saved;
 const badgeState={name:'Example', number:'1000000001',display:['shelf','watcher','archive','factory'],earned:['shelf','watcher','archive','suite','factory']};
 const ctx={a:badgeState,desk:{badges,save:async v=>{saved=JSON.parse(JSON.stringify(v))}},t:(j,e)=>en?e:j,
  esc:s=>String(s),btn:(act,label)=>'<button data-act="'+act+'">'+label+'</button>',tag:s=>'<i>'+s+'</i>',wrap:(_a,s)=>s,hint:s=>s,link:(href,s)=>'<a href="#'+href+'">'+s+'</a>',ic:s=>s,userAvatar:()=>'<i>Avatar</i>',
  root:{append:d=>{dlg=d}},document:{createElement:()=>({listen:{},setAttribute(){},querySelector(){return {addEventListener(){}}},addEventListener(k,f){this.listen[k]=f},showModal(){},remove(){}})},perform:f=>{task=f()},refresh:async()=>{},flash:()=>{}};
 vm.createContext(ctx);vm.runInContext(body.slice(starts,ends),ctx);
 const catalog=vm.runInContext('badgeCatalog()',ctx);const rendered=vm.runInContext('memberCard(false)',ctx);
 assert.equal((catalog.match(/class="review-medal-tile"/g)||[]).length,9);
 assert.equal((catalog.match(en?/<i>Coming later<\/i>/g:/<i>準備中<\/i>/g)||[]).length,4);
 assert.equal((rendered.match(/width="22"/g)||[]).length,3);assert.ok(rendered.indexOf('review-pins')>rendered.indexOf('Example'));
 assert.ok(!rendered.includes('/factory.webp'));assert.ok(!catalog.includes('data-act="pin:factory"'));
 vm.runInContext("inspectBadge('factory')",ctx);assert.ok(dlg.innerHTML.includes('width="120"')&&dlg.innerHTML.includes('width="22"'));
 vm.runInContext("chooseSwap('suite')",ctx);assert.ok(dlg.innerHTML.includes('value="watcher"'));
 dlg.returnValue='watcher';dlg.listen.close();await task;assert.deepEqual(saved,{display:['shelf','suite','archive']});
 saved=null;vm.runInContext("chooseSwap('factory')",ctx);dlg.returnValue='watcher';dlg.listen.close();await task;assert.equal(saved,null);
}
});
