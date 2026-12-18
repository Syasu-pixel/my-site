import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {prepareEntrances} from './publication.mjs';
import {origin} from './service.mjs';
import {entrances} from './entrance.mjs';
import {assets} from './build.mjs';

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
  const body='<head></head>'+header(lang)+(path==='games/index.html'?header('en'):'')+
    '<main>'+terms+'</main><script>void 0</script><footer class="dc-shared-footer"></footer>';
  for(const dir of [input,output]){
   mkdirSync(dirname(join(dir,path)),{recursive:true});
   writeFileSync(join(dir,path),body);
  }
  if(kind!=='games/')pending.push({path,bytes:Buffer.from(body)});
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
 assert.equal(prepareEntrances(pending,output,input,on).length,6);
 assert.equal(pending[0].bytes.toString(),'unchanged');
 assert.equal(pending.length,7);
 for(const {path,bytes} of pending.slice(1)){
  const html=bytes.toString();
  assert.ok(html.includes(origin+(path.startsWith('en/')?'/en':'')+'/mypage/'));
  assert.ok(html.includes('>GX Works2</a>'));
  assert.ok(!readFileSync(join(output,path),'utf8').includes(origin));
 }
 assert.throws(()=>prepareEntrances(pending,output,input,on));
});

test('registered shared pages include bilingual articles, cover the legacy English fallback, and preserve unrelated content',()=>{
 const header=(lang,consult)=>'<head></head><header class="site-header dc-shell" data-lang="'+lang+'"><div class="dc-actions">'+consult+'</div><nav class="dc-drawer dc-menu-drawer"></nav></header><main>Original body</main><script>void 0</script><footer class="dc-shared-footer">Original footer</footer>';
 const jp=header('ja','<a class="dc-consult" href="/services/gxworks2-online-support.html"><span>GX Works2</span><strong>オンライン相談</strong></a>');
 const en=header('en','');
 const svc=header('ja','<span class="dc-consult" aria-current="page"><span>GX Works2</span><strong>オンライン相談</strong></span>');
 for(const [path,source,localized] of [['articles/plc-basic.html',jp,'/mypage/'],['en/articles/area-sensor-basic.html',en,'/en/mypage/'],['services/gxworks2-online-support.html',svc,'/mypage/']]){
  const output=entrances(path,source,assets());
  assert.ok(output.includes('class="dc-member" href="'+origin+localized+'"'));
  assert.ok(output.includes('class="dc-account-menu" href="'+origin+localized+'"'));
  assert.ok(output.includes('class="dc-contact dc-consult-menu"'));
  assert.ok(!output.includes('class="dc-consult"'));
  assert.equal(output.split('<main>')[1],source.split('<main>')[1]);
 }
 assert.throws(()=>entrances('en/articles/a-new-unexpected-page.html',en,assets()),/Unexpected header/);
 assert.throws(()=>entrances('admin/index.html',jp,assets()),/Unsupported member entrance/);
});
