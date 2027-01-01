import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {prepareEntrances} from './publication.mjs';
import {origin} from './service.mjs';
import {entrances,isSharedEntrancePath,gameDetailPages,arcadePages,stage,recoverMemberFooters} from './entrance.mjs';
import {assets} from './build.mjs';

const fixtureFooter=lang=>'<footer class="dc-shared-footer"><nav class="dc-footer-profile-link"><a href="/'+(lang==='en'?'en/':'')+'profile/">Operator</a></nav><div id="footer-accounts-'+lang+'"></div></footer>';
test('reviewed site switch does not touch unrelated files or accept partial rollout',t=>{
 const temp=mkdtempSync(join(tmpdir(),'dc-publication-'));
 const input=join(temp,'input'),output=join(temp,'output');
 const prior=process.env.DC_TRIAL_FIXTURES;
 delete process.env.DC_TRIAL_FIXTURES;
 t.after(()=>{
  if(prior!=null)process.env.DC_TRIAL_FIXTURES=prior;
  rmSync(temp,{recursive:true,force:true});
 });
 const pending=[{path:'other.html',bytes:Buffer.from('unchanged')}];
 const header=lang=>'<header class="site-header dc-shell" data-lang="'+lang+'"><a class="dc-consult" href="/contact/">GX Works2</a><nav class="dc-drawer dc-menu-drawer"></nav></header>';
 for(const lang of ['ja','en'])for(const kind of ['','games/','privacy-policy/']){
  const path=(lang==='en'?'en/':'')+kind+'index.html';
  const terms=kind==='privacy-policy/'?readFileSync(new URL(lang+'.html',import.meta.url),'utf8'):'';
  let body='<head></head>'+header(lang)+(path==='games/index.html'?header('en'):'')+
    '<main>'+terms+'</main><script>void 0</script>'+fixtureFooter(lang)+(path==='games/index.html'?fixtureFooter('en'):'');
  if(path==='en/index.html')body=body.replace('</main><script>void 0</script>'+fixtureFooter(lang),fixtureFooter(lang)+'</main><script>void 0</script>');
  for(const dir of [input,output]){
   mkdirSync(dirname(join(dir,path)),{recursive:true});
   writeFileSync(join(dir,path),body);
  }
  if(kind!=='games/')pending.push({path,bytes:Buffer.from(body)});
 }

 const gameBody='<head></head>'+header('ja')+header('en')+'<main>Game content</main><script>void 0</script>'+fixtureFooter('ja')+fixtureFooter('en');
 for(const path of gameDetailPages){
  for(const dir of [input,output]){
   mkdirSync(dirname(join(dir,path)),{recursive:true});
   writeFileSync(join(dir,path),gameBody);
   writeFileSync(join(dir,path.replace('index.html','play.html')),'Stand-alone play screen');
  }
 }
 const on={entrances:true};
 const snapshot=JSON.stringify(pending);
 assert.deepEqual(prepareEntrances(pending,output,input,{entrances:false}),[]);
 assert.throws(()=>prepareEntrances(pending,output,input,{entrances:'true'}));
 assert.throws(()=>prepareEntrances(pending.slice(0,-1),output,input,on));
 const last=pending.at(-1),original=last.bytes;
 last.bytes=Buffer.from(original.toString().replace('member-v1','unreviewed'));
 assert.throws(()=>prepareEntrances(pending,output,input,on));
 last.bytes=original;
 assert.equal(JSON.stringify(pending),snapshot);
 // Refuse stale game detail copies before adding any pending entries.
 const detail=join(output,gameDetailPages[0]);
 writeFileSync(detail,gameBody+'Unexpected change');
 assert.throws(()=>prepareEntrances(pending,output,input,on),/Unexpected arcade page change/);
 assert.equal(JSON.stringify(pending),snapshot);
 writeFileSync(detail,gameBody);
 assert.equal(prepareEntrances(pending,output,input,on).length,10);
 assert.equal(pending[0].bytes.toString(),'unchanged');
 assert.equal(pending.length,11);
 for(const {path,bytes} of pending.slice(1)){
  const html=bytes.toString();
  assert.ok(html.includes(origin+(path.startsWith('en/')?'/en':'')+'/mypage/'));
  assert.ok(html.includes('>GX Works2</a>'));
  assert.ok(!readFileSync(join(output,path),'utf8').includes(origin));
 }
 for(const path of gameDetailPages){
  const html=pending.find(p=>p.path===path).bytes.toString();
  assert.equal(html.split('class="dc-member"').length,3);
  assert.ok(html.includes(origin+'/en/mypage/'));
  assert.ok(!pending.some(p=>p.path===path.replace('index.html','play.html')));
  assert.equal(readFileSync(join(output,path.replace('index.html','play.html')),'utf8'),'Stand-alone play screen');
 }
 const staged=join(temp,'staged');
 stage(input,staged,assets());
 for(const path of arcadePages)assert.ok(readFileSync(join(staged,path),'utf8').includes('class="dc-member"'));
 assert.throws(()=>prepareEntrances(pending,output,input,on));
});

test('registered shared pages include bilingual articles, cover the legacy English fallback, and preserve unrelated content',()=>{
 const header=(lang,consult)=>'<head></head><header class="site-header dc-shell" data-lang="'+lang+'"><div class="dc-actions">'+consult+'</div><nav class="dc-drawer dc-menu-drawer"></nav></header><main>Original body</main><script>void 0</script>'+fixtureFooter(lang);
 const jp=header('ja','<a class="dc-consult" href="/services/gxworks2-online-support.html"><span>GX Works2</span><strong>オンライン相談</strong></a>');
 const en=header('en','');
 const svc=header('ja','<span class="dc-consult" aria-current="page"><span>GX Works2</span><strong>オンライン相談</strong></span>');
 for(const [path,source,localized] of [['articles/plc-basic.html',jp,'/mypage/'],['en/articles/area-sensor-basic.html',en,'/en/mypage/'],['services/gxworks2-online-support.html',svc,'/mypage/']]){
  const output=entrances(path,source,assets());
  assert.ok(output.includes('class="dc-member" href="'+origin+localized+'"'));
  assert.ok(output.includes('class="dc-account-menu" href="'+origin+localized+'"'));
  assert.ok(output.includes('class="dc-contact dc-consult-menu"'));
  assert.ok(!output.includes('class="dc-consult"'));
  assert.equal(recoverMemberFooters(output).split('<main>')[1],source.split('<main>')[1]);
  assert.ok(output.includes('class="dc-footer-member" href="'+origin+localized+'"'));
 }
 assert.throws(()=>entrances('en/articles/a-new-unexpected-page.html',en,assets()),/Unexpected header/);
 assert.throws(()=>entrances('admin/index.html',jp,assets()),/Unsupported member entrance/);
});


test('all catalogue-linked detail pages have both public header entrances and keep every other byte',()=>{
 const repo=fileURLToPath(new URL('../../../../',import.meta.url));
 const catalogue=readFileSync(join(repo,'games/index.html'),'utf8');
 const catalogueDetails=[...new Set([...catalogue.matchAll(/class="launch" href="(\/games\/[a-z0-9-]+\/)"/g)].map(m=>m[1].slice(1)+'index.html'))];
 assert.deepEqual(catalogueDetails.sort(),[...gameDetailPages].sort());
 const header=/<header class="site-header dc-shell" data-lang="(ja|en)">[\s\S]*?<\/header>/g;
 for(const path of arcadePages){
  const source=readFileSync(join(repo,path),'utf8');
  const originals=[...source.matchAll(header)].map(m=>m[0]);
  const languages=path==='en/games/index.html'?['en']:['ja','en'];
  assert.equal(originals.length,languages.length,path);
  for(const preview of [false,true]){
   const result=entrances(path,source,assets(),preview);
   const headers=[...result.matchAll(header)];
   assert.deepEqual(headers.map(m=>m[1]),languages,path);
   const footers=[...result.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];
   assert.equal(footers.length,languages.length,path);
   for(const [i,lang] of languages.entries()){const dest=(preview?'':origin)+(lang==='en'?'/en/mypage/':'/mypage/');assert.ok(footers[i][0].includes('class="dc-footer-member" href="'+dest+'"'),path);}
   let index=0;
   const recovered=recoverMemberFooters(result,preview).replace(header,()=>originals[index++]).replace(/<style data-dc-members>[\s\S]*?<\/style>/,'');
   assert.equal(recovered,source,path);
   for(const [whole,lang] of headers){
    const href=(preview?'':origin)+(lang==='en'?'/en/mypage/':'/mypage/');
    for(const cls of ['dc-member','dc-account-menu'])assert.ok(whole.includes('class="'+cls+'" href="'+href+'"'),path);
    assert.ok(whole.includes('class="dc-contact dc-consult-menu"'),path);
    assert.ok(!whole.includes('class="dc-consult"'),path);
   }
  }
  if(gameDetailPages.includes(path)){
   const play=path.replace('index.html','play.html');
   assert.equal(isSharedEntrancePath(play),false);
   assert.doesNotMatch(readFileSync(join(repo,play),'utf8'),/<header\b[^>]*\bdc-shell\b/);
  }
 }
 for(const path of ['games/circuit-rush/index.html','games/denko-biyori/index.html','games/factory-tycoon/index.html']){
  assert.equal(isSharedEntrancePath(path),false,path);
  const source=readFileSync(join(repo,path),'utf8');
  assert.match(source,/location\.replace\(/);
  assert.doesNotMatch(source,/class="dc-member"/);
  assert.throws(()=>entrances(path,source,assets()),/Unsupported member entrance/);
 }
 assert.equal(isSharedEntrancePath('games/unreviewed/index.html'),false);
});


test('game player language round trip localizes optional member links without replacing the frame',()=>{
 const script=readFileSync(new URL('../../../../games/player.js',import.meta.url),'utf8');
 const fields=['.dc-member','.dc-account-menu','.dc-consult-menu'];
 const link=(href,text)=>({href,childNodes:[text],getAttribute(name){assert.equal(name,'href');return this.href},
  setAttribute(name,value){assert.equal(name,'href');this.href=value},cloneNode(){return link(this.href,this.childNodes[0])},
  replaceChildren(...nodes){this.childNodes=nodes}});
 const locale=lang=>Object.fromEntries(fields.map((key,i)=>[key,link(i===2?(lang==='ja'?'/services/':'/en/services/')+'gxworks2-online-support.html':origin+(lang==='ja'?'/mypage/':'/en/mypage/'),['ja','en'].includes(lang)?(i===2?(lang==='ja'?'オンライン相談':'Online Consultation'):(lang==='ja'?'マイページ':'My Page')):'')]));
 for(const enabled of [false,true]){
  const ja=enabled?locale('ja'):{},en=enabled?locale('en'):{},current=enabled?locale('ja'):{};
  const source=map=>({querySelector(field){return fields.includes(field)?map[field]||null:{cloneNode(){return {}}}},querySelectorAll(){return []}});
  const header={dataset:{lang:'ja'}},input={value:''},searchPanel={hidden:true},frames=[],countryEvents=[];
  const help={open:false,addEventListener(){},showModal(){this.open=true},close(){this.open=false}};
  const frame={contentWindow:{dispatchEvent(){},postMessage(){}},focus(){}};
  const view={querySelector(field){
   if(fields.includes(field))return current[field]||null;
   return ({'.game-help':help,'header':header,'footer':{replaceWith(){}},'.search-box-input':input,
    '.search-box-panel':searchPanel,'.play-area':{appendChild(node){frames.push(node)}},'.game-bar h1':{textContent:'Fixture'}})[field]||null;
  },querySelectorAll(){return []},addEventListener(){}};
  const window={arcadeInit:{key:'fixture',auto:'ja',ja:source(ja),title:'Fixture',description:'Fixture',lang:'ja',selected:'ja'},addEventListener(){}};
  const document={title:'Fixture',documentElement:{lang:'ja'},body:{setAttribute(){},removeAttribute(){}},
   dispatchEvent(event){countryEvents.push(event.type)},
   getElementById(id){return id==='en'?{content:source(en),dataset:{title:'Fixture EN',description:'Fixture EN'}}:view},
   createElement(name){assert.equal(name,'iframe');return frame},querySelector(){return {content:''}}};
  runInNewContext(script,{window,document,location:{hash:'',origin:'https://fixture.invalid'},localStorage:{setItem(){},removeItem(){}},Event:class{},CustomEvent:class{constructor(type){this.type=type}}});
  for(const lang of ['en','ja']){
   window.gamePref.select(lang);
   assert.equal(document.documentElement.lang,lang);
   assert.equal(header.dataset.lang,lang);
   for(const field of Object.keys(current)){
    const expected=(lang==='ja'?ja:en)[field];
    assert.equal(current[field].href,expected.href);
    assert.deepEqual(current[field].childNodes,expected.childNodes);
   }
   assert.equal(frames.length,1);assert.equal(frames[0],frame);
  }
  assert.deepEqual(countryEvents,['dc:arcade-language-change','dc:arcade-language-change']);
 }
});

test('footer language and uniqueness are required; only the inserted link is reversible',()=>{
 const source='<head></head><header class="site-header dc-shell" data-lang="ja"><a class="dc-consult" href="/contact/">GX Works2</a><nav class="dc-drawer dc-menu-drawer"></nav></header><main>Body</main>'+fixtureFooter('ja');
 const desk=assets(),out=entrances('index.html',source,desk);
 assert.match(out,/class="dc-footer-member" href="https:\/\/members\.denkicontrol\.com\/mypage\/">マイページ/);
 assert.equal(recoverMemberFooters(out).match(/<footer\b[\s\S]*?<\/footer>/)[0],fixtureFooter('ja'));
 const category=source.replace('class="dc-shared-footer"','class="footer dc-shared-footer"');
 const categoryResult=entrances('categories/air-pneumatic.html',category,desk);
 assert.match(categoryResult,/<footer class="footer dc-shared-footer">/);
 assert.equal(recoverMemberFooters(categoryResult).match(/<footer\b[\s\S]*?<\/footer>/)[0],category.match(/<footer\b[\s\S]*?<\/footer>/)[0]);
 assert.throws(()=>entrances('categories/air-pneumatic.html',category.replace('footer dc-shared-footer','unknown-footer'),desk),/Unexpected footer/);
 assert.throws(()=>entrances('index.html',source.replace(fixtureFooter('ja'),fixtureFooter('en')),desk),/footer scope/);
 assert.throws(()=>entrances('index.html',source.replace('href="/profile/"','href="/en/profile/"'),desk),/Mismatched footer language/);
 assert.throws(()=>entrances('index.html',source+fixtureFooter('ja'),desk),/footer scope/);
});
