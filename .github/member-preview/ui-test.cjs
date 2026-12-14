const vm=require("vm"),fs=require("fs"),assert=require("assert/strict");
const files=['data','desk'].map(k=>fs.readFileSync(require('path').resolve(__dirname,'../../mypage')+'/'+k+'.js','utf-8'));
for(const lang of ['ja','en']){
 const tests=`
 assert.equal(page,"join");assert.ok(articles.size>170);assert.equal(games.size,6);assert.ok(!validName('<img>'));
 a=newSample('テスト','helmet');a.active=true;assert.equal(unread(),1);persist();
 for(const p of Object.keys(pages)){
   location.hash='#'+p;sync();assert.ok(!/undefined|NaN|\\[object Object\\]/.test(root.innerHTML),p);
 }
 favoriteTab='search';query="GX";assert.ok(favoriteList().includes('GX Works3'));
 function action(act){events.click({target:{closest:()=>({dataset:{act}})}})}
 assert.equal(wearing().length,3);
 action('later:shelf');assert.equal(wearing()[1],'shelf');assert.equal(load().display[1],'shelf');
 action('pin:debut');assert.equal(wearing().length,3);assert(!wearing().includes('debut'));
 action('unpin:shelf');action('pin:debut');assert.equal(wearing()[2],'debut');
 assert(signature().includes(medalCatalog.debut[3]));
 action('clearPins');action('pin:founder');action('pin:official');action('pin:suite');
 assert.equal(wearing().length,0);
 action('pin:shelf');action('pin:factory');action('saveGame');assert(!wearing().includes('factory'));action('saveGame');
 action('star:'+ids[3]);action('star:'+ids[5]);assert(canWear('archive'));action('star:'+ids[3]);action('star:'+ids[5]);assert(canWear('archive'));
 action('pin:archive');assert.equal(wearing().length,3);
 action('read:gx3'); assert.equal(unread(),0); assert.equal(a.software.gx3.ver,'1.125F');
 action('test');assert.equal(unread(),1);
 action('notify:gx3');assert.equal(unread(),0);
 action('notify:gx3');assert.equal(unread(),1);
 action('star:factory-tycoon');assert.equal(saved(games).length,0);
 action('star:volt-rush');assert.equal(saved(games)[0].id,'volt-rush');
 action('rank');assert(a.rank);assert(play().includes('テスト'));
 a.software.gx3.ver='1.130L';assert.equal(unread(),0);assert.equal(diff('gx3'),0);
 a.software.gx3.ver='1.131A';assert(diff('gx3')<0);
 a.software.gx3.ver='1.130A';assert(diff('gx3')>0);
 action('reset');assert.equal(load(),null);
 const submit=id=>events.submit({target:{id},preventDefault(){}});
 elems['#nickname']={value:'翔-１２_3'};
 elems['input[name="icon"]:checked']={value:'chip'};
 submit('join-form');location.hash='#confirm';sync();assert.equal(page,'confirm');
 action('finish');assert(load().active);assert.equal(load().name,'翔-１２_3');assert.equal(load().icon,'chip');
 elems['#update-opt']={checked:true};
 elems['#product']={value:'mt'};elems['#version']={value:'1.209u',setCustomValidity(){}};submit('editor');assert.equal(load().software.mt.ver,'1.209U');assert.equal(alerts().length,2);
 action('allread');assert.equal(unread(),0);
 const before=email();action('changeEmail');action('applyEmail');assert.notEqual(before,email());
 action('device');assert(load().deviceRemoved);action('saveGame');assert(load().noRecords);
 assert(!play().includes('factory-tycoon · First shipment'));assert(!play().includes('672'));action('saveGame');assert(play().includes('672'));
 const prev=a.number;assert(isPublicId(prev));assert(!isPublicId('FFFFFFFFFF'));
 assert(publicPreview().includes(prev));assert(publicPreview().includes('FFFFFFFFFF'));
 assert(!signature().includes('FFFFFFFFFF'));assert(!signature().includes('class="seal"'));
 location.hash="#profile";sync();
 elems['#nickname'].value='ふたば';submit('settings-form');assert.equal(load().name,'ふたば');
 const stamp=load().nameChangedAt;assert.ok(stamp>0);
 assert.equal(lockedName(),true);
 assert.equal(changeProfile().includes('readonly'),true);
 elems['#nickname'].value='試験';submit('settings-form');assert.equal(load().name,'ふたば');
 elems['#nickname'].value='ふたば';elems['input[name="icon"]:checked'].value='bolt';
 submit('settings-form');assert.equal(load().icon,'bolt');assert.equal(load().nameChangedAt,stamp);
 a.nameChangedAt=Date.now()-259200000;assert(!lockedName());a.nameChangedAt=stamp;
 assert(!validPhoto('data:image/svg+xml;base64,abc'));assert(!validPhoto('https://example.org/'));
 assert.equal(Object.keys(medalCatalog).length,9);
 assert.equal((badgeCatalog().match(/class="pin-tile/g)||[]).length,9);
 assert(!canWear('founder'));assert(!canWear('master'));
 action('star:'+ids[3]);action('star:'+ids[5]);assert(canWear('master'));
 action('replacePin:shelf-master');assert(wearing().includes('master'));
 action('replacePin:master-founder');assert(!wearing().includes('founder'));
 assert.equal(Object.keys(updatePages).length,5);
 assert.equal(new Set(Object.values(updatePages)).size,5);
 elems['#update-opt'].checked=false;submit('editor');assert.equal(load().software.mt.notify,false);
 elems['#update-opt'].checked=true;submit('editor');assert.equal(unread(),1);
 action('logout');assert.equal(load().active,false);action('login');assert.equal(load().name,'ふたば');assert.equal(load().number,prev);
 a.number='FFFFFFFFFF';persist();a=load();assert(isPublicId(a.number));assert(!signature().includes('class="seal"'));
 let cycle=0;const fakeCrypto={getRandomValues:v=>{
    const x=cycle++;if(!x)return v.fill(255);v[4]=x-1;return v;
 }};
 assert.equal(excluded.size,17);
 for(const id of ['00000000000','00000000001','00000000010','000000000','ffffffabcd','1234567@99','FFFFFFFFFFF','FFFFFFFFFF','0000000000',0,1,false,null])assert.equal(isPublicId(id),false);
 const sampled=Array.from({length:10000},()=>sampleNumber());
 assert(sampled.every(s=>s.length===10&&isPublicId(s)&&!excluded.has(s)));
 assert.equal(founding[0],'0000000001'); assert.equal(founding.at(-1),'000000000F');
 assert.equal(owners.official,'FFFFFFFFFF'); assert.equal(owners.personal,'0000000000');
 assert.equal(signature('personal').includes('0000000000'),true);
 assert.equal(signature('official').includes('FFFFFFFFFF'),true);
 assert(!signature('founder').includes('class="seal"'));assert.equal(signature('official').includes('class="seal"'),true);
 console.log(document.documentElement.lang,'valid random sample',sampled.length,'reserved',excluded.size,'public ID',a.number.length);
 for(let i=0;i<16;i++)assert(!isPublicId(i.toString(16).toUpperCase().padStart(10,'0')));
 assert(isPublicId('0000000010'));assert(!isPublicId('FFFFFFFFFF'));
 for(let i=1;i<=15;i++){
   action('serial:'+i);assert(publicPreview().includes(founding[i-1]));assert(numbers().includes(founding[i-1]));
   assert(!signature().includes('class="founder"'));assert(!signature('personal').includes('class="seal"'));
 }

 crypto=fakeCrypto;assert.equal(sampleNumber(),'0000000010');assert.equal(cycle,18);
 console.log('Passed',document.documentElement.lang,articles.size,games.size,Object.keys(pages));
 `;
 const events={},session=new Map(), st={};
 const elems={};const input={classList:{toggle(){}},focus(){},scrollIntoView(){}};
 const el={appendChild(){},addEventListener:(n,h)=>events[n]=h,querySelector:s=>elems[s]||input};
 const ctx={crypto:require("node:crypto").webcrypto,elems,console,assert,events,URLSearchParams,location:{search:'',hash:'',pathname:'/mypage/'},window:{scrollTo(){},addEventListener(){}},document:{createElement:()=>({setAttribute(){},addEventListener(){},showModal(){}}),documentElement:{lang},getElementById:()=>el,querySelector:()=>({classList:{add(){},remove(){}}})},confirm:()=>true,sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},history:{replaceState(){}},setTimeout(){},clearTimeout(){}};
 vm.runInNewContext(files[0]+'\n'+files[1].replace(/\}\)\(\);\s*$/,tests+'})();'),ctx);
}
