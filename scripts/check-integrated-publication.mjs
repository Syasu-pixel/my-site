import {readFile,writeFile,copyFile,mkdir,unlink} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {root} from './build-site-shells.mjs';
import {ALL_COLUMN_COMMENT_PATHS} from '../assets/article-comments/column-scope.mjs';
import {entrances,arcadePages} from '../.github/workers/denkicontrol-members/release/entrance.mjs';
import {assets as memberAssets} from '../.github/workers/denkicontrol-members/release/build.mjs';
import {decorateFavorites,sitemapArticlePaths,favoriteGameIds} from './member-favorites-presentation.mjs';
const out=resolve(process.argv[2]||'../integration-build'),site=out+'-publication-fixture',ledger=JSON.parse(await readFile(resolve(out,'coverage-ledger.json'),'utf8'));
const generated=spawnSync(process.execPath,['scripts/build-additional-shells.mjs',resolve(out,'additional-shells')],{cwd:root,encoding:'utf8'});if(generated.status!==0)throw Error(generated.stderr);
const additional=JSON.parse(await readFile(resolve(root,'.github/site-shells/additional/manifest.json'),'utf8')).pages.map(p=>p.path);
const enabled=JSON.parse(await readFile(resolve(root,'.github/workers/denkicontrol-members/release/site-state.json'),'utf8')).entrances===true;
const memberArcades=enabled?arcadePages:[];
const desk=enabled?memberAssets():null;
const publicFavorites=new Set(sitemapArticlePaths(await readFile(resolve(root,'sitemap.xml'),'utf8')));
const favoriteAssets=['assets/js/member-favorites.js','assets/css/member-favorites.css'];
const favoriteGameLists=['games/index.html','en/games/index.html'];
const withMembers=(path,html)=>Buffer.from(enabled?decorateFavorites(path,entrances(path,html.toString('utf8'),desk),publicFavorites):html);
for(const path of new Set([...ledger.pages.map(p=>p.path),...additional,...memberArcades,'assets/js/article-feedback.js','assets/js/country-purchase-market.mjs','assets/js/member-country-sync.mjs',...favoriteAssets])){await mkdir(dirname(resolve(site,path)),{recursive:true});await copyFile(resolve(root,path),resolve(site,path));}
const run=(build,destination)=>spawnSync(process.execPath,['scripts/prepare-integrated-publication.mjs',build,destination],{cwd:root,encoding:'utf8'});
const good=run(out,site);if(good.status!==0)throw Error(good.stderr);
const config=JSON.parse(await readFile(resolve(root,'.github/article-components/integration.json'),'utf8'));
const homes={};
for(const lang of ['ja','en']){
 const home=await readFile(resolve(site,lang==='en'?'en/index.html':'index.html'),'utf8');
 const pair=home.match(/<div class="dc-footer-social"[\s\S]*?<\/div>/g);
 const style=home.match(/\/\* Shared footer accounts \*\/[\s\S]*?(?=<\/style>)/g);
 if(pair?.length!==1||style?.length!==1||!pair[0].includes('https://x.com/denkicontrol')||
   !pair[0].includes('https://www.instagram.com/denkicontrol/'))throw Error('Missing shared accounts: '+lang);
 homes[lang]={pair:pair[0],css:style[0]};
}
const expectedArticle=async path=>{
 const {pair,css}=homes[path.startsWith('en/')?'en':'ja'];
 const reviewed=Buffer.from((await readFile(resolve(out,'candidate',path),'utf8'))
   .replace('</head>','<style data-shell-extension="accounts">'+css+'</style></head>')
   .replace('<p class="dc-affiliate-disclosure"',pair+'\n<p class="dc-affiliate-disclosure"'));
 if(!path.startsWith('en/articles/'))return withMembers(path,reviewed);
 const s=reviewed.toString('utf8'),old='<nav class="dc-footer-profile-link" aria-label="About this site"><a href="/profile/">About the operator &amp; editorial policy</a></nav>';
 if(s.split(old).length!==2)throw Error('Missing/duplicate English footer in reviewed candidate: '+path);
 return withMembers(path,s.replace(old,old.replace('href="/profile/"','href="/en/profile/"')));
};
const columnPaths=new Set(ALL_COLUMN_COMMENT_PATHS.map(p=>p.slice(1)));
if(columnPaths.size!==67||[...columnPaths].some(p=>!additional.includes(p)))throw Error('Invalid sixty-seven-column scope');
const expectedAdditional=async path=>{
 const reviewed=await readFile(resolve(out,'additional-shells/candidate',path),'utf8');
 if(!columnPaths.has(path))return withMembers(path,reviewed);
 const head='<link rel="stylesheet" href="/assets/css/article-end-feedback.css"><link rel="stylesheet" href="/assets/article-comments/comments.css">';
 const tail='<script defer src="/assets/js/article-feedback.js?v=20261208-columns"></script><script type="module" src="/assets/article-comments/entry-columns.mjs"></script>';
 const stockFeedback=(await readFile(resolve(root,'.github/article-components/end/components/feedback.njk'),'utf8')).split('{% else %}',2)[1].split('{% endif %}',1)[0];
 const stockComments=await readFile(resolve(root,'.github/article-components/end/comments-readiness.html'),'utf8');
 const feedback=stockFeedback.replace('id="articleFeedbackCard"','id="articleFeedbackCard" data-feedback-language="ja" data-feedback-kind="column"').replace('この記事','このコラム');
 const additions=[head+'</head>','<div class="column-reader-controls">'+feedback+stockComments+'</div></article>',tail+'</body>'];
 const original=['</head>','</article>','</body>'];
 let expected=reviewed;
 for(let i=0;i<additions.length;i++){
  if(expected.split(original[i]).length!==2)throw Error('Missing/duplicate stock column anchor: '+path);
  expected=expected.replace(original[i],additions[i]);
 }
 return withMembers(path,expected);
};

for(const path of [...config.targets,...additional])if(!(await readFile(resolve(site,path))).equals((additional.includes(path)?await expectedAdditional(path):await expectedArticle(path))))throw Error('Published HTML differs from reviewed candidate');
for(const path of memberArcades)if(!(await readFile(resolve(site,path))).equals(withMembers(path,await readFile(resolve(root,path)))))throw Error('Published arcade differs from reviewed candidate: '+path);
for(const row of ledger.pages.filter(p=>!config.targets.includes(p.path)&&!additional.includes(p.path)&&!memberArcades.includes(p.path)))if(!(await readFile(resolve(site,row.path))).equals(await readFile(resolve(root,row.path))))throw Error('Unrequested page changed');
const bad=resolve(out,'publication-rejection-fixture'),first=config.targets[0];await mkdir(dirname(resolve(bad,'candidate',first)),{recursive:true});
await mkdir(resolve(bad,'additional-shells'),{recursive:true});await copyFile(resolve(out,'additional-shells/preservation.json'),resolve(bad,'additional-shells/preservation.json'));
await copyFile(resolve(out,'review',first),resolve(bad,'candidate',first));
const rejected=run(bad,site);if(rejected.status===0||!rejected.stderr.includes('Review isolation leaked'))throw Error('Isolated review HTML was not explicitly rejected');
const sourceRejected=run(out,root);if(sourceRejected.status===0)throw Error('Source tree accepted as publish destination');
const additionalFirst=additional[0],additionalCandidate=resolve(out,'additional-shells/candidate',additionalFirst),approvedAdditional=await readFile(additionalCandidate);
try{await copyFile(resolve(out,'additional-shells/review',additionalFirst),additionalCandidate);const rejectedAdditional=run(out,site);if(rejectedAdditional.status===0||!rejectedAdditional.stderr.includes('Review isolation leaked'))throw Error('Additional review isolation accepted');}finally{await writeFile(additionalCandidate,approvedAdditional);}
for(const path of config.targets)if(!(await readFile(resolve(site,path))).equals(await expectedArticle(path)))throw Error('Rejected input modified the published candidate');
for(const path of additional)if(!(await readFile(resolve(site,path))).equals(await expectedAdditional(path)))throw Error('Rejected input modified additional pages');
for(const path of memberArcades)if(!(await readFile(resolve(site,path))).equals(withMembers(path,await readFile(resolve(root,path)))))throw Error('Rejected input modified arcade page: '+path);
// Validate both missing and changed regional assets before publishing any HTML.
// Re-seed the ordinary source input because the good fixture already received the overlays.
const countryAssets=['assets/js/country-purchase-market.mjs','assets/js/member-country-sync.mjs'];
const cleanSite=out+'-country-asset-fixture';
for(const path of new Set([...ledger.pages.map(p=>p.path),...additional,...memberArcades,'assets/js/article-feedback.js',...countryAssets,...favoriteAssets])){await mkdir(dirname(resolve(cleanSite,path)),{recursive:true});await copyFile(resolve(root,path),resolve(cleanSite,path));}
const originalTop=await readFile(resolve(cleanSite,'index.html'));
for(const path of countryAssets){
 const file=resolve(cleanSite,path),original=await readFile(file);
 try{
  await unlink(file);
  const missing=run(out,cleanSite);if(missing.status===0||!missing.stderr.includes('Missing/changed country asset: '+path))throw Error('Missing country asset accepted: '+path);
  await writeFile(file,Buffer.concat([original,Buffer.from('/* unexpected change */')]));
  const changed=run(out,cleanSite);if(changed.status===0||!changed.stderr.includes('Missing/changed country asset: '+path))throw Error('Changed country asset accepted: '+path);
  if(!(await readFile(resolve(cleanSite,'index.html'))).equals(originalTop))throw Error('Rejected country asset modified source top');
 }finally{await writeFile(file,original);}
}
// The intended public additions must actually exist on every approved route, not merely
// be reproducible by the expected-output transform; no leakage to other routes.
if(enabled){
 for(const path of publicFavorites){
  const html=await readFile(resolve(site,path),'utf8'),id=path.split('/').at(-1).slice(0,-5),lang=path.startsWith('en/')?'en':'ja';
  if((html.match(/data-dc-favorite="/g)||[]).length!==1||!html.includes('data-dc-favorite="'+id+'"')||!html.includes('data-favorite-language="'+lang+'"'))throw Error('Favorite article scope differs: '+path);
 }
 for(const path of memberArcades.filter(path=>!favoriteGameLists.includes(path)))if((await readFile(resolve(site,path),'utf8')).includes('data-dc-favorite'))throw Error('Favorite control leaked onto individual game: '+path);
 for(const path of favoriteGameLists){
  const html=await readFile(resolve(site,path),'utf8'),count=path==='games/index.html'?2:1;
  for(const id of favoriteGameIds)if(html.split('data-dc-favorite="'+id+'"').length!==count+1)throw Error('Favorite arcade scope differs: '+path);
  if((html.match(/data-dc-favorite="/g)||[]).length!==favoriteGameIds.length*count)throw Error('Unexpected favorite arcade controls: '+path);
 }
 for(const path of favoriteAssets){
  const source=await readFile(resolve(root,path)),published=await readFile(resolve(site,path));
  if(!source.equals(published))throw Error('Favorite publication asset changed: '+path);
  const file=resolve(cleanSite,path),original=await readFile(file);
  try{
   await unlink(file);
   const missing=run(out,cleanSite);if(missing.status===0||!missing.stderr.includes('Missing/changed member favorite asset: '+path))throw Error('Missing favorite asset accepted: '+path);
   await writeFile(file,Buffer.concat([original,Buffer.from('/* unexpected change */')]));
   const changed=run(out,cleanSite);if(changed.status===0||!changed.stderr.includes('Missing/changed member favorite asset: '+path))throw Error('Changed favorite asset accepted: '+path);
   if(!(await readFile(resolve(cleanSite,'index.html'))).equals(originalTop))throw Error('Rejected favorite asset modified source top');
  }finally{await writeFile(file,original);}
 }
}
const untouched=ledger.pages.filter(p=>!config.targets.includes(p.path)&&!additional.includes(p.path)&&!memberArcades.includes(p.path)).length;
await writeFile(resolve(out,'publication-boundary-checks.json'),JSON.stringify({status:'passed',exactCandidateArticles:config.targets.length,additionalShellPages:additional.length,nonArticleUntouched:untouched,serviceNonShellBytesPreserved:true,reviewInjectionRejected:true,sourceOverwriteRejected:true,rejectionLeftOutputUnchanged:true,countryAssetMissingRejected:true,countryAssetChangedRejected:true,favoriteAssetMissingRejected:enabled,favoriteAssetChangedRejected:enabled,favoriteArticlePages:enabled?publicFavorites.size:0,favoriteGameListPages:enabled?favoriteGameLists.length:0},null,2));
console.log(JSON.stringify({publicationBoundary:'passed',articles:config.targets.length,additionalPages:additional.length,untouchedPages:untouched,reviewInjectionRejected:true,additionalReviewInjectionRejected:true,sourceOverwriteRejected:true,countryAssetMissingRejected:true,countryAssetChangedRejected:true,favoriteAssetMissingRejected:enabled,favoriteAssetChangedRejected:enabled,favoriteArticlePages:enabled?publicFavorites.size:0,favoriteGameListPages:enabled?favoriteGameLists.length:0}));
