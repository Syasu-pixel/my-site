import {beforeRankingPolicy} from './ranking-policy.mjs';
import {beforeReviewedAccounts,verifyColumnAssets} from './reviewed-home-accounts.mjs';
import {reviewedShell} from './arcade-entrance.mjs';
import {readFile,writeFile,mkdir,copyFile,mkdtemp} from 'node:fs/promises';import {resolve,dirname} from 'node:path';import {tmpdir} from 'node:os';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import {root} from './build-site-shells.mjs';
import {normalizeReviewedHomeShare} from './check-reviewed-navigation-delta.mjs';
const build=resolve(process.argv[2]),source=await mkdtemp(resolve(tmpdir(),'additional-shell-source-')),out=source+'-build';
await verifyColumnAssets(root);
const manifest=JSON.parse(await readFile(resolve(root,'.github/site-shells/additional/manifest.json'),'utf8'));
const analyticsLoader='<script src="/assets/js/site-analytics.js" defer data-site-analytics="metricool"></script>';
const donationHome='<style data-donation-hidden="home">.support-card{display:none!important}</style>';
const donationCategory='\n/* Reversible donation-card visibility for category pages. */\n.support-card{display:none!important}\n';
for(const p of manifest.pages){const digest=b=>createHash('sha256').update(b).digest('hex'),candidate=beforeRankingPolicy(p.path,await readFile(resolve(build,'candidate',p.path),'utf8')),isHome=p.path==='index.html'||p.path==='en/index.html',isCategory=p.path.startsWith('categories/')||p.path.startsWith('en/categories/'),visualBaseline=Buffer.from(normalizeReviewedHomeShare(p.path,reviewedShell(p.path,beforeReviewedAccounts(p.path,candidate)),manifest.homeSharingRelease20261212).replace(analyticsLoader,'').replace(isHome?donationHome:'','').replace(isCategory?donationCategory:'',''));if(isHome&&!candidate.includes(donationHome))throw Error('Home donation policy missing: '+p.path);if(isCategory&&!candidate.includes(donationCategory))throw Error('Category donation policy missing: '+p.path);const sourceHash=digest(normalizeReviewedHomeShare(p.path,beforeRankingPolicy(p.path,await readFile(resolve(root,p.path),'utf8'),true),manifest.homeSharingRelease20261212)),candidateHash=digest(visualBaseline);if(p.path==='contact/index.html'){
  for(const html of [await readFile(resolve(root,p.path),'utf8'),candidate]){
    if(!html.includes('id="generalConsultationForm"')||!html.includes('contact-confidentiality-notice')||!html.includes('お問い合わせを送信する')||html.includes('id="zip-input"')||html.includes('id="consultation-paused-title"'))throw Error('Ordinary contact contract failed: '+p.path);
  }
}else if(p.path==='services/gxworks2-online-support.html'){
  const sourceHtml=await readFile(resolve(root,p.path),'utf8');
  for(const html of [sourceHtml,candidate]){
    if(!html.includes('現在更新中です')||!html.includes('href="/contact/"')||html.includes('mailto:kds_kurata@hm.aitai.ne.jp')||/id="generalConsultationForm"|id="consultationForm"|id="zip-input"/.test(html))throw Error('Paused GX Works2 contract failed: '+p.path);
  }
}else if(sourceHash!==p.sourceSha256||candidateHash!==p.candidateSha256)throw Error('Source/candidate differs from accepted preview: '+p.path+' source '+sourceHash+' expected '+p.sourceSha256+' candidate '+candidateHash+' expected '+p.candidateSha256);}
const files=['.github/site-shells/components/footer-accounts.njk','.github/site-shells/components/footer-accounts.css','.github/site-shells/components/affiliate-disclosure.njk',...manifest.pages.map(p=>p.path),...['header.njk','header.css','header.js'].map(n=>'.github/site-shells/ui-proposal/'+n),...['manifest.json','footer.njk','column-rail.njk','column-headlines.en.json','frame.css','offset.js','contact.css','privacy.css','category.css'].map(n=>'.github/site-shells/additional/'+n)];
for(const p of files){await mkdir(dirname(resolve(source,p)),{recursive:true});await copyFile(resolve(root,p),resolve(source,p));}
const h=resolve(source,'.github/site-shells/ui-proposal/header.njk'),f=resolve(source,'.github/site-shells/additional/footer.njk');await writeFile(h,(await readFile(h,'utf8')).replace('<header ','<header data-regeneration-test="header" '));await writeFile(f,(await readFile(f,'utf8')).replace('<footer ','<footer data-regeneration-test="footer" '));
const run=()=>spawnSync(process.execPath,[resolve(root,'scripts/build-additional-shells.mjs'),out,source],{cwd:root,encoding:'utf8'});
let r=run();if(r.status!==0)throw Error(r.stderr);
for(const p of manifest.pages){const html=await readFile(resolve(out,'candidate',p.path),'utf8');if(!html.includes('data-regeneration-test="header"')||!html.includes('data-regeneration-test="footer"'))throw Error('Shared edit did not propagate');const clean=html.replace(' data-regeneration-test="header"','').replace(' data-regeneration-test="footer"','');if(clean!==await readFile(resolve(build,'candidate',p.path),'utf8'))throw Error('Unexpected regenerated content');}
await writeFile(h,(await readFile(h,'utf8'))+'{{ missing_required_value }}');if(run().status===0)throw Error('Missing template value accepted');
const config=resolve(source,'.github/site-shells/additional/manifest.json');await writeFile(config,JSON.stringify({...manifest,pages:[...manifest.pages,manifest.pages[0]]}));if(run().status===0)throw Error('Duplicate scope accepted');
await writeFile(resolve(build,'regeneration-checks.json'),JSON.stringify({status:'passed',headerPages:manifest.pages.length,footerPages:manifest.pages.length,sourceRootUnmodified:true,undefinedValueRejected:true,duplicateScopeRejected:true},null,2));console.log('Additional shared regeneration: '+manifest.pages.length+' header + '+manifest.pages.length+' footer, undefined and duplicate inputs rejected');
const arcade=spawnSync(process.execPath,[resolve(root,'scripts/arcade-page.mjs'),build],{cwd:root,encoding:'utf8'});
if(arcade.status!==0)throw Error(arcade.stderr||'Arcade template mismatch');
