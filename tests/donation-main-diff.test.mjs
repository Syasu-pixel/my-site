import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {resolve,dirname} from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
import {beforeMemberTerms,beforeCountryPrivacy,beforeSupportPrivacy,supportPrivacyProof,beforeAppearancePrivacy,appearancePrivacyProof} from '../scripts/check-reviewed-navigation-delta.mjs';
import {beforeCountryAdditional} from '../scripts/country-header-preservation.mjs';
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
 const head=beforeMemberTerms(policy,await readFile(policy,'utf8'));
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
 test('member-v1 preserves all prior source bytes and rejects drift: '+path,async()=>{
  const source=await readFile(path,'utf8');
  const prior=beforeMemberTerms(path,source);
  assert.equal(sha(prior),path.startsWith('en/')?
    '983d354276879ace07a7cd5b5df9b402a6e282f9a5eedd5c8a14c6d23c6c0f8b':
    '3bf986168c6a90052b331bd3953e424a8b97e5c173e2672d22a8a2dcc78e897e');
  for(const changed of [prior,source.replace('member-v1','member-v2'),
    source.replace('href="#member-safety"','href="#personal"'),
    source+'<section id="member-terms"></section>',source+source]){
   assert.throws(()=>beforeMemberTerms(path,changed));
  }
  assert.notEqual(beforeMemberTerms(path,source+'extra'),prior);
 });
}


// The real builder's approved country/paragraph transition must restore independently
// pinned main-generated bytes. Existing CI's strict comparator is exercised for both
// acceptance and adverse changes, with an isolated copy of actual generated pages.
test('country-only and privacy-only transition keeps strict generated diff fail-closed',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'country-diff-')),roots=['base','base-out','head','head-out'].map(x=>resolve(dir,x));
 const output=resolve(dir,'generated'),paths=['index.html','privacy-policy/index.html','en/privacy-policy/index.html','en/profile/index.html'];
 const pinned={
  'index.html':'8ca36e17e63463e63587744a35194d9eba1cbbb642f44e69cdbace92d38a8eae',
  'privacy-policy/index.html':'a6b145b71513e92f890716b9ae0f2d2be9e216898876a073ce01a1c1f70d1dab',
  'en/privacy-policy/index.html':'55cef5c02fbe99699f5dd65f38393c06b0fae6d8e9948ac88ab41b2ce565ac0d',
  'en/profile/index.html':'0f5d4523cfb82eb09bd8db2e66c1b322544f21492cfe1ed0f6833d0a79fc7fe4'
 };
 const put=async(root,p,s)=>{await mkdir(dirname(resolve(root,p)),{recursive:true});await writeFile(resolve(root,p),s);};
 try{
  const build=spawnSync(process.execPath,['scripts/build-additional-shells.mjs',output],{encoding:'utf8'});
  assert.equal(build.status,0,build.stderr);
  const htmls={};
  for(const path of paths){
   const source=beforeSupportPrivacy(path,await readFile(path,'utf8')),html=beforeSupportPrivacy(path,await readFile(resolve(output,'candidate',path),'utf8'));
   const priorSource=beforeCountryPrivacy(path,source);
   const priorHtml=beforeCountryPrivacy(path,beforeCountryAdditional(path,html));
   assert.equal(sha(priorHtml),pinned[path],'Country inverse not identical to pinned main-generated bytes: '+path);
   htmls[path]=html;
   await put(roots[0],path,priorSource);await put(roots[1],'candidate/'+path,priorHtml);
   await put(roots[2],path,source);await put(roots[3],'candidate/'+path,html);
  }
  for(const root of [roots[0],roots[2]]){
   await put(root,'.github/site-shells/additional/manifest.json',JSON.stringify({pages:paths.map(path=>({path}))}));
   await put(root,'.github/site-shells/additional/reviewed-navigation-deltas.json','{"version":1,"changes":[]}');
   await put(root,'.github/article-components/integration-compat.css','stable article donation');
   await put(root,'.github/site-shells/additional/category.css',categoryCss);
  }
  await put(roots[0],'.github/site-shells/ui-proposal/header.njk','<header>Previous shell</header>');
  await put(roots[2],'.github/site-shells/ui-proposal/header.njk',await readFile('.github/site-shells/ui-proposal/header.njk','utf8'));
  const run=()=>spawnSync(process.execPath,[script,...roots],{encoding:'utf8'});
  let result=run();assert.equal(result.status,0,result.stdout+result.stderr);
  for(const [path,old,replacement] of [
    ['index.html','class="dc-brand"','class="dc-brand unwanted"'],
    ['index.html','class="dc-country-settings"','class="dc-country-settings unwanted"'],
    ['privacy-policy/index.html','member-v1','member-v2'],
    ['privacy-policy/index.html','国・地域の設定は任意です。','国・地域の設定は必須です。'],
    ['en/privacy-policy/index.html','Account closure and backup retention are described below.','Account closure and backup retention are not described.'],
    ['en/privacy-policy/index.html','We use your email for verification','We sell your email']
  ]){
   const html=htmls[path];assert.ok(html.includes(old),old);
   await put(roots[3],'candidate/'+path,html.replace(old,replacement));
   result=run();assert.notEqual(result.status,0,'Strict comparison accepted changed '+old);
   await put(roots[3],'candidate/'+path,html);
  }
  const path='privacy-policy/index.html',source=beforeSupportPrivacy(path,await readFile(path,'utf8'));
  await put(roots[2],path,source.replace('member-v1','member-v2'));
  result=run();assert.notEqual(result.status,0,'Strict comparison accepted changed policy source');
  await put(roots[2],path,source);
  result=run();assert.equal(result.status,0,result.stdout+result.stderr);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('consultation disclosure inverse keeps country policy and all other bytes exact',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'support-policy-diff-')),roots=['base','base-out','head','head-out'].map(x=>resolve(dir,x)),output=resolve(dir,'generated');
 const paths=Object.keys(supportPrivacyProof),put=async(root,p,v)=>{await mkdir(dirname(resolve(root,p)),{recursive:true});await writeFile(resolve(root,p),v);};
 try{
  const build=spawnSync(process.execPath,['scripts/build-additional-shells.mjs',output],{encoding:'utf8'});assert.equal(build.status,0,build.stderr);
  const htmls={};
  for(const path of paths){
   const source=beforeAppearancePrivacy(path,await readFile(path,'utf8')),html=beforeAppearancePrivacy(path,await readFile(resolve(output,'candidate',path),'utf8'));
   assert.equal(sha(source),supportPrivacyProof[path][2]);assert.equal(sha(beforeSupportPrivacy(path,source)),supportPrivacyProof[path][1]);
   htmls[path]=html;await put(roots[0],path,beforeSupportPrivacy(path,source));await put(roots[1],'candidate/'+path,beforeSupportPrivacy(path,html));await put(roots[2],path,source);await put(roots[3],'candidate/'+path,html);
  }
  const profilePath='en/profile/index.html',profileSource=await readFile(profilePath,'utf8'),profileHtml=await readFile(resolve(output,'candidate',profilePath),'utf8');
  for(const i of [0,2]){await put(roots[i],profilePath,profileSource);await put(roots[i+1],'candidate/'+profilePath,profileHtml);}
  for(const root of [roots[0],roots[2]]){
   await put(root,'.github/site-shells/additional/manifest.json',JSON.stringify({pages:[...paths,profilePath].map(path=>({path}))}));
   await put(root,'.github/site-shells/additional/reviewed-navigation-deltas.json','{"version":1,"changes":[]}');
   await put(root,'.github/article-components/integration-compat.css','stable article donation');
   await put(root,'.github/site-shells/additional/category.css',categoryCss);
   await put(root,'.github/site-shells/ui-proposal/header.njk',await readFile('.github/site-shells/ui-proposal/header.njk','utf8'));
  }
  const run=()=>spawnSync(process.execPath,[script,...roots],{encoding:'utf8'});
  let result=run();assert.equal(result.status,0,result.stdout+result.stderr);
  for(const path of paths){
   const html=htmls[path],p=supportPrivacyProof[path].at(-1);
   for(const bad of [html.replace(p,''),html.replace(p,p+p),html.replace(p,'<p>Unapproved policy</p>'),html.replace('member-v1','member-v2'),html.replace('dc-brand','dc-brand altered'),html.replace('dc-country-settings','dc-country-settings altered'),html.replace('/* Country selection lives in the existing menu only.','/* ALTERED country CSS lives in the existing menu only.'),html.replace('<div class="dc-language">','<div class="unauthorized">Unexpected element</div><div class="dc-language">')]){
    assert.notEqual(bad,html,'Adverse fixture must actually change bytes');await put(roots[3],'candidate/'+path,bad);result=run();assert.notEqual(result.status,0);
   }
   await put(roots[3],'candidate/'+path,html);
   const source=beforeAppearancePrivacy(path,await readFile(path,'utf8'));await put(roots[2],path,source.replace(p,''));result=run();assert.notEqual(result.status,0);await put(roots[2],path,source);
  }
  result=run();assert.equal(result.status,0,result.stdout+result.stderr);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('admin detail disclosure inverse preserves exact consultation policy and rejects drift',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'admin-detail-policy-diff-')),roots=['base','base-out','head','head-out'].map(x=>resolve(dir,x)),output=resolve(dir,'generated');
 const paths=Object.keys(appearancePrivacyProof),put=async(root,p,v)=>{await mkdir(dirname(resolve(root,p)),{recursive:true});await writeFile(resolve(root,p),v);};
 try{
  const build=spawnSync(process.execPath,['scripts/build-additional-shells.mjs',output],{encoding:'utf8'});assert.equal(build.status,0,build.stderr);
  const htmls={},sources={};
  for(const path of paths){
   const source=await readFile(path,'utf8'),html=await readFile(resolve(output,'candidate',path),'utf8');
   const p=appearancePrivacyProof[path];
   assert.equal(sha(source),p[2]);assert.equal(sha(beforeAppearancePrivacy(path,source)),p[1]);
   htmls[path]=html;sources[path]=source;
   await put(roots[0],path,beforeAppearancePrivacy(path,source));await put(roots[1],'candidate/'+path,beforeAppearancePrivacy(path,html));await put(roots[2],path,source);await put(roots[3],'candidate/'+path,html);
  }
  const profilePath='en/profile/index.html',profileSource=await readFile(profilePath,'utf8'),profileHtml=await readFile(resolve(output,'candidate',profilePath),'utf8');
  for(const i of [0,2]){await put(roots[i],profilePath,profileSource);await put(roots[i+1],'candidate/'+profilePath,profileHtml);}
  for(const root of [roots[0],roots[2]]){
   await put(root,'.github/site-shells/additional/manifest.json',JSON.stringify({pages:[...paths,profilePath].map(path=>({path}))}));
   await put(root,'.github/site-shells/additional/reviewed-navigation-deltas.json','{"version":1,"changes":[]}');
   await put(root,'.github/article-components/integration-compat.css','stable article donation');await put(root,'.github/site-shells/additional/category.css',categoryCss);
   await put(root,'.github/site-shells/ui-proposal/header.njk',await readFile('.github/site-shells/ui-proposal/header.njk','utf8'));
  }
  const run=()=>spawnSync(process.execPath,[script,...roots],{encoding:'utf8'});
  let result=run();assert.equal(result.status,0,result.stdout+result.stderr);
  for(const path of paths){
   const html=htmls[path],paragraph=appearancePrivacyProof[path].at(-1);
   for(const bad of [html.replace(paragraph,''),html.replace(paragraph,paragraph+paragraph),html.replace(paragraph,'<p>Unapproved</p>'),html.replace('member-v1','member-v2'),html.replace('dc-brand','dc-brand altered'),html.replace('dc-country-settings','dc-country-settings altered')]){
    assert.notEqual(bad,html);await put(roots[3],'candidate/'+path,bad);result=run();assert.notEqual(result.status,0);
   }
   await put(roots[3],'candidate/'+path,html);
   await put(roots[2],path,sources[path].replace(paragraph,'<p>Unapproved</p>'));result=run();assert.notEqual(result.status,0);await put(roots[2],path,sources[path]);
  }
  result=run();assert.equal(result.status,0,result.stdout+result.stderr);
 }finally{await rm(dir,{recursive:true,force:true});}
});
