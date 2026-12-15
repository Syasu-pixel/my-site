import {beforeRankingPolicy,rankingTransition} from '../scripts/ranking-policy.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {resolve,dirname} from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
const script=resolve('scripts/check-donation-main-diff.mjs');
const homeCss='<style data-donation-hidden="home">.support-card{display:none!important}</style>';
const categoryCss='\n/* Reversible donation-card visibility for category pages. */\n.support-card{display:none!important}\n';
const footer='<footer><nav class="dc-footer-profile-link" aria-label="サイト運営情報">\n    <a href="/profile/">運営者・編集方針</a>\n  </nav>\n  </footer>';
for(const variant of ['unchanged','reviewed navigation','missing approval','wrong source','wrong candidate','header change','footer change','donation removed','donation doubled','article css change','category css change','unreviewed service','inventory change','duplicate approval','duplicate fragment','gx positive','gx candidate extra','gx duplicate old','unchanged candidate extra'])test('real CLI '+variant,async()=>{
 const oldLink='<a href="mailto:kds_kurata@hm.aitai.ne.jp" style="color:#1d4ed8;font-weight:800;overflow-wrap:anywhere">通常のお問い合わせ（メール）</a>';
 const newLink='<a href="/contact/" style="color:#1d4ed8;font-weight:800;overflow-wrap:anywhere">通常のお問い合わせ</a>';
 const gxAfter=await readFile('services/gxworks2-online-support.html','utf8');
 const dir=await mkdtemp(resolve(tmpdir(),'donation-check-')),roots=['base','base-out','head','head-out'].map(x=>resolve(dir,x));
 const paths=['index.html','categories/control-basics.html','services/gxworks2-online-support.html'];
 const sources=Object.fromEntries(paths.map(p=>[p,'<html><header>header</header><main>'+ (p==='index.html'?'OLD LATEST':p.includes('categories')?'OLD CATEGORY':'UNCHANGED SERVICE')+'</main>'+footer+'</html>']));
 const contract={version:1,changes:paths.slice(0,2).map(p=>({path:p,beforeSourceSha256:sha(sources[p]),afterSourceSha256:sha(sources[p].replace('OLD ','NEW ')),before:p==='index.html'?'OLD LATEST':'OLD CATEGORY',after:p==='index.html'?'NEW LATEST':'NEW CATEGORY'}))};
 const put=async(root,p,s)=>{await mkdir(dirname(resolve(root,p)),{recursive:true});await writeFile(resolve(root,p),s);};
 for(const [i,root] of roots.entries()){
  const head=i>=2,out=i%2===1;
  if(!out){await put(root,'.github/site-shells/additional/manifest.json',JSON.stringify({pages:paths.map(path=>({path}))}));await put(root,'.github/article-components/integration-compat.css','stable article donation');await put(root,'.github/site-shells/additional/category.css',categoryCss);await put(root,'.github/site-shells/additional/reviewed-navigation-deltas.json',JSON.stringify(contract));}
  for(const path of paths){let s=sources[path];if(head&&!['unchanged','unchanged candidate extra'].includes(variant)&&path!=='services/gxworks2-online-support.html')s=s.replace('OLD ','NEW ');if(variant.startsWith('gx ')&&path==='services/gxworks2-online-support.html')s=out?'<html><header>header</header><main id="consultation-paused-title">'+(head?newLink:oldLink)+'</main>'+footer+'</html>':head?gxAfter:gxAfter.replace(newLink,oldLink);if(out)s+=(path==='index.html'?homeCss:path.includes('categories')?categoryCss:'');await put(root,(out?'candidate/':'')+path,s);}
 }
 const alter=async(root,path,fn)=>{const {readFile}=await import('node:fs/promises');await put(root,path,fn(await readFile(resolve(root,path),'utf8')));};
 if(variant==='duplicate approval')await put(roots[2],'.github/site-shells/additional/reviewed-navigation-deltas.json',JSON.stringify({version:1,changes:[...contract.changes,contract.changes[0]]}));
 if(variant==='duplicate fragment')await alter(roots[1],'candidate/index.html',s=>s+'OLD LATEST');
 if(variant==='gx candidate extra')await alter(roots[3],'candidate/services/gxworks2-online-support.html',s=>s+'bad');
 if(variant==='gx duplicate old')await alter(roots[1],'candidate/services/gxworks2-online-support.html',s=>s+oldLink);
 if(variant==='missing approval')await put(roots[2],'.github/site-shells/additional/reviewed-navigation-deltas.json',JSON.stringify({version:1,changes:[]}));
 if(variant==='wrong source')await alter(roots[2],'index.html',s=>s+'bad');
 if(variant==='unchanged candidate extra')await alter(roots[3],'candidate/index.html',s=>s+'bad');
 if(variant==='wrong candidate')await alter(roots[3],'candidate/index.html',s=>s+'bad');
 if(variant==='header change')await alter(roots[3],'candidate/index.html',s=>s.replace('header</header>','changed</header>'));
 if(variant==='footer change')await alter(roots[3],'candidate/index.html',s=>s.replace('</footer>','bad</footer>'));
 if(variant==='donation removed')await alter(roots[3],'candidate/index.html',s=>s.replace(homeCss,''));
 if(variant==='donation doubled')await alter(roots[3],'candidate/index.html',s=>s+homeCss);
 if(variant==='article css change')await put(roots[2],'.github/article-components/integration-compat.css','changed');
 if(variant==='category css change')await put(roots[2],'.github/site-shells/additional/category.css',categoryCss+'changed');
 if(variant==='unreviewed service')await alter(roots[2],'services/gxworks2-online-support.html',s=>s+'changed');
 if(variant==='inventory change')await put(roots[2],'.github/site-shells/additional/manifest.json',JSON.stringify({pages:paths.slice(0,2).map(path=>({path}))}));
 const r=spawnSync(process.execPath,[script,...roots],{encoding:'utf8'});assert.equal(r.status,['unchanged','reviewed navigation','gx positive'].includes(variant)?0:1,r.stdout+r.stderr);if(r.status===0)assert.equal(JSON.parse(r.stdout).updatedServiceLinks,variant==='gx positive'?1:0);await rm(dir,{recursive:true});
});

for(const variant of ['exact policy','extra source','extra candidate','changed footer','wrong policy baseline','reversed edit'])test('real CLI '+variant,async()=>{
 const policy='privacy-policy/index.html';
 const head=beforeRankingPolicy(policy,await readFile(policy,'utf8'),true);
 const part=head.match(/<section class="policy-card" id="article-comments">[\s\S]*?<\/section>/g);
 assert.equal(part?.length,1,'Reviewed policy section must be present for these transition fixtures');
 const index='<li><a href="#article-comments">記事コメントの取り扱い</a></li>';
 assert.equal(head.split(index).length,2);
 const base=head.replace(part[0],'').replace(index,'');
 const dir=await mkdtemp(resolve(tmpdir(),'policy-check-')), roots=['base','base-out','head','head-out'].map(x=>resolve(dir,x));
 const put=async(root,p,s)=>{await mkdir(dirname(resolve(root,p)),{recursive:true});await writeFile(resolve(root,p),s);};
 const fakeHeader='<header>generated header</header>';
 try {
  for(const [i,r] of roots.entries()){
   const out=i%2===1, revised=i>=2;
   let html=revised?head:base;
   if(variant==='reversed edit')html=revised?base:head;
   if(variant==='wrong policy baseline'&&!revised)html+='unexpected';
   if(variant==='extra source'&&revised&&!out)html+='unexpected';
   if(variant==='extra candidate'&&revised&&out)html+='unexpected';
   if(out)html=html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/,fakeHeader).replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/,footer);
   if(variant==='changed footer'&&revised&&out)html=html.replace('</footer>','changed</footer>');
   if(!out){await put(r,'.github/site-shells/additional/manifest.json',JSON.stringify({pages:[{path:policy}]}));await put(r,'.github/site-shells/additional/reviewed-navigation-deltas.json','{"version":1,"changes":[]}');await put(r,'.github/article-components/integration-compat.css','stable article donation');await put(r,'.github/site-shells/additional/category.css',categoryCss);}
   await put(r,(out?'candidate/':'')+policy,html);
  }
  const result=spawnSync(process.execPath,[script,...roots],{encoding:'utf8'});
  assert.equal(result.status,variant==='exact policy'?0:1,result.stdout+result.stderr);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('reviewed shell inverse rejects changes to the Instagram and X destinations, marks, and the rail', async()=>{
  const {beforeReviewedAccounts,verifyColumnAssets}=await import('../scripts/reviewed-home-accounts.mjs');
  const {footerAccounts}=await import('../scripts/footer-accounts.mjs');
  const shared=await footerAccounts('.');
  await verifyColumnAssets('.');
  for (const lang of ['ja','en']){
    const path=lang==='ja'?'categories/control-basics.html':'en/categories/control-basics.html';
    const html='<style>'+shared.css+'</style><footer><nav></nav>\n  '+shared[lang]+'</footer>';
    assert.match(beforeReviewedAccounts(path,html),/class="dc-footer-instagram-mark"/);
    for(const change of ['https://www.instagram.com/denkicontrol/','https://x.com/denkicontrol','<svg','width:20px','class="dc-footer-x"']){
      assert.ok(html.includes(change));
      assert.throws(()=>beforeReviewedAccounts(path,html.replace(change,change+'-unexpected')));
    }
    assert.throws(()=>beforeReviewedAccounts(path,html+shared[lang]));
    assert.throws(()=>beforeReviewedAccounts(lang==='ja'?'index.html':'en/index.html',html));
  }
});

for(const path of ['privacy-policy/index.html','en/privacy-policy/index.html']){
 test('only reviewed ranking section and navigation may change in '+path,async()=>{
   const after=await readFile(path,'utf8'),before=beforeRankingPolicy(path,after,true);
   assert.ok(rankingTransition(path,before,after));
   assert.ok(!rankingTransition(path,before+'extra',after));
   assert.ok(!rankingTransition(path,after,before));
   assert.throws(()=>beforeRankingPolicy(path,after+'extra',true));
   for(const mark of ['id="game-ranking"','href="#game-ranking"']){
     assert.throws(()=>beforeRankingPolicy(path,after.replace(mark,mark+' changed')));
   }
   const html=after.replace('</footer>','additional content</footer>');
   assert.notEqual(beforeRankingPolicy(path,html),before);
 });
}
