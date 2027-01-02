// Three ordered source transformations; previous generated article copies are never inputs.
import {readFile,writeFile,mkdir,copyFile,access} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import Eleventy from '@11ty/eleventy';
import {root,buildShells} from './build-site-shells.mjs';
import {loadHeroRenderer} from './build-article-heroes.mjs';
const out=resolve(process.argv[2]||'../integration-build'),pkg=resolve(root,'.github/article-components');
if(out===root||out.startsWith(root+sep)||root.startsWith(out+sep))throw Error('Use a separate review output tree');
await mkdir(out,{recursive:true});
const config=JSON.parse(await readFile(resolve(pkg,'integration.json'),'utf8'));
const targets=config.targets||config.representatives;
const englishFeedback=new Set(config.englishFeedbackRoutes);
const historicalEnglishRefresh=new Set(config.englishRefreshB01);
const approvedB08Feedback=new Set(["en/articles/air-cylinder-basic.html","en/articles/air-filter-regulator-lubricator-basic.html","en/articles/air-valve-basic.html","en/articles/speed-controller-basic.html","en/articles/vacuum-ejector-basic.html"]);
const approvedB09Feedback=new Set(["en/articles/air-regulator-basic.html","en/articles/air-tube-fitting-basic.html","en/articles/pneumatic-silencer-basic.html","en/articles/solenoid-valve-manual-override-basic.html","en/articles/vacuum-switch-basic.html"]);
const approvedB10Feedback=new Set(["en/articles/analog-output-basic.html","en/articles/float-switch-basic.html","en/articles/flow-switch-basic.html","en/articles/pressure-switch-vs-gauge-basic.html","en/articles/temperature-sensor-basic.html"]);
const approvedB12Feedback=new Set(["en/articles/control-panel-grounding-basic.html","en/articles/noise-filter-basic.html","en/articles/panel-heater-basic.html","en/articles/shielded-cable-basic.html","en/articles/surge-protection-basic.html"]);
const approvedB14Feedback=new Set(["en/articles/control-panel-label-basic.html","en/articles/control-panel-light-basic.html","en/articles/control-panel-outlet-basic.html","en/articles/control-panel-wire-color-basic.html","en/articles/lamp-indicator-circuit-basic.html"]);
const approvedB13Feedback=new Set(["en/articles/air-breaker-basic.html","en/articles/dc24v-power-troubleshooting-basic.html","en/articles/fuse-holder-basic.html","en/articles/motor-breaker-basic.html","en/articles/ssr-basic.html"]);
const approvedB11Feedback=new Set(["en/articles/din-rail-basic.html","en/articles/power-signal-wiring-separation-basic.html","en/articles/terminal-block-basic.html","en/articles/wire-number-marker-basic.html","en/articles/wiring-duct-basic.html"]);
const approvedB07Feedback=new Set(["en/articles/circuit-protector-basic.html","en/articles/control-transformer-basic.html","en/articles/current-transformer-basic.html","en/articles/earth-leakage-breaker-basic.html","en/articles/no-fuse-breaker-basic.html"]);
const approvedB06Feedback=new Set(["en/articles/control-panel-cooling-fan-basic.html","en/articles/encoder-basic.html","en/articles/interlock-basic.html","en/articles/pressure-switch-basic.html","en/articles/star-delta-start-basic.html"]);
const approvedB05Feedback=new Set(["en/articles/forward-reverse-circuit-basic.html","en/articles/gxw3-timer-ton-toff-retentive.html","en/articles/pressure-gauge-basic.html","en/articles/reed-switch-basic.html","en/articles/signal-tower-light-basic.html"]);
const approvedB04Feedback=new Set(["en/articles/pilot-lamp-basic.html", "en/articles/push-button-switch-basic.html", "en/articles/selector-switch-basic.html", "en/articles/self-hold-circuit.html", "en/articles/terminal-block-jumper-basic.html"]);
const approvedB03Feedback=new Set(["en/articles/electromagnetic-contactor-vs-switch.html","en/articles/relay-basic.html","en/articles/relay-socket-basic.html","en/articles/thermal-relay-basic.html","en/articles/timer-relay-basic.html"]);
const hasFeedback=p=>!p.startsWith('en/')||englishFeedback.has(p);
if(englishFeedback.size!==config.englishFeedbackRoutes.length||[...englishFeedback].some(p=>!targets.includes(p)||!/^en\/articles\/[a-z0-9-]+\.html$/.test(p)))throw Error('Invalid approved English feedback scope');
const approvedB18Layout=new Set(["en/articles/dc-motor-control-basic.html", "en/articles/iai-robocylinder-basic.html", "en/articles/inverter-basic.html", "en/articles/magnetic-switch-basic.html", "en/articles/servo-motor-basic.html"]);
if(approvedB18Layout.size!==5||[...approvedB18Layout].some(p=>!historicalEnglishRefresh.has(p)))throw Error("Invalid approved B18 layout routes");
const approvedB19Layout=new Set(["en/articles/alternate-operation-circuit-basic.html", "en/articles/buzzer-circuit-basic.html", "en/articles/delayed-start-circuit-basic.html", "en/articles/home-return-circuit-basic.html", "en/articles/while-pressed-circuit-basic.html"]);
if(approvedB19Layout.size!==5||[...approvedB19Layout].some(p=>!historicalEnglishRefresh.has(p)))throw Error("Invalid approved B19 layout routes");
const approvedB20Layout=new Set(["en/articles/gxw3-comparison-instruction-basic.html", "en/articles/gxw3-counter-up-down-reset.html", "en/articles/gxw3-mov-instruction-basic.html", "en/articles/gxw3-one-shot-rise-fall-detection.html", "en/articles/gxw3-out-set-rst-coil-usage.html"]);
if(approvedB20Layout.size!==5||[...approvedB20Layout].some(p=>!historicalEnglishRefresh.has(p)))throw Error("Invalid approved B20 layout routes");
const approvedB21Layout=new Set(["en/articles/emergency-stop-switch-basic.html", "en/articles/light-curtain-basic.html", "en/articles/safety-door-switch-interlock-basic.html", "en/articles/safety-relay-control-basic.html", "en/articles/sto-basic.html"]);
if(approvedB21Layout.size!==5||[...approvedB21Layout].some(p=>!historicalEnglishRefresh.has(p)||!englishFeedback.has(p)))throw Error("Invalid approved B21 layout routes");
if(historicalEnglishRefresh.size!==105||[...historicalEnglishRefresh].some(p=>!englishFeedback.has(p)))throw Error('Historical English refresh scope changed');
if(new Set(targets).size!==targets.length)throw Error('Duplicate target URL');
const run=(program,args)=>{const result=spawnSync(program,args,{cwd:root,encoding:'utf8',env:{...process.env,PYTHONUTF8:'1'}});if(result.stdout)process.stdout.write(result.stdout);if(result.status!==0)throw Error(result.stderr||'Build failed');};
await buildShells({check:true,verifyBaseline:true});
run(process.env.PYTHON_EXECUTABLE||(process.platform==='win32'?'python':'python3'),['scripts/prepare-article-heroes.py','--out',resolve(out,'hero-pages.json')]);
const heroes=await loadHeroRenderer(resolve(out,'hero-pages.json'));
if(heroes.targets.some(path=>!targets.includes(path)))throw Error('Hero target is not registered in the integrated build');
run(process.execPath,['scripts/preview-site-shell-ui.mjs',resolve(out,'headers'),resolve(pkg,'integration.json')]);
run(process.env.PYTHON_EXECUTABLE||(process.platform==='win32'?'python':'python3'),['scripts/prepare-article-components.py','--headers',resolve(out,'headers'),'--out',out]);
const pages=JSON.parse(await readFile(resolve(out,'pages.json'),'utf8'));
const eleventy=new Eleventy(resolve(pkg,'end/page.njk'),resolve(out,'.render'),{configPath:false,quietMode:true,config:c=>{c.addGlobalData('integratedPages',pages);c.setNunjucksEnvironmentOptions({throwOnUndefined:true,autoescape:true});}});
// Only eligible articles receive a hidden form. The checked server readiness gates rendering and posting.
const commentOrigin='https://denkicontrol.com';
const commentPath=/^articles\/[a-z0-9-]+\.html$/;
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const commentMarker='data-article-comments-slot';
const sitemap=await readFile(resolve(root,'sitemap.xml'),'utf8');
const sitemapPaths=[...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([,loc])=>{
 const url=new URL(loc);
 assert(url.origin===commentOrigin&&url.href===loc&&!url.username&&!url.password&&!url.search&&!url.hash,'Invalid sitemap canonical: '+loc);
 return url.pathname.slice(1);
});
assert(sitemapPaths.length>0&&new Set(sitemapPaths).size===sitemapPaths.length,'Missing or ambiguous sitemap paths');
const registered=JSON.parse(await readFile(resolve(root,'.github/site-shells/manifest.json'),'utf8')).pages;
const offline=JSON.parse(await readFile(resolve(root,'assets/data/site-health-unpublished.json'),'utf8')).unpublished;
assert(Array.isArray(registered)&&registered.every(p=>typeof p?.output==='string')&&new Set(registered.map(p=>p.output)).size===registered.length,'Invalid article registry');
assert(Array.isArray(offline)&&offline.every(p=>commentPath.test(p?.path??''))&&new Set(offline.map(p=>p.path)).size===offline.length,'Invalid unpublished registry');
const registeredPaths=new Set(registered.map(p=>p.output)),offlinePaths=new Set(offline.map(p=>p.path));
const scope=sitemapPaths.filter(path=>commentPath.test(path)).sort();
assert(scope.length>0&&scope.every(path=>registeredPaths.has(path)&&targets.includes(path)&&!offlinePaths.has(path)),'Comment scope disagrees with publication registries');

const englishScope=JSON.parse(await readFile(resolve(pkg,'comment-english-scope.json'),'utf8'));
const englishCommentPath=/^en\/articles\/[a-z0-9-]{1,120}\.html$/;
assert(Array.isArray(englishScope)&&englishScope.length===10&&englishScope.every(path=>englishCommentPath.test(path)&&sitemapPaths.includes(path)&&registeredPaths.has(path)&&targets.includes(path)&&!offlinePaths.has(path)),'Invalid approved English comment scope');
function makeCommentRelease(scope, validPath=commentPath){
 const paths=scope.map(path=>'/'+path);
 assert(paths.length>0&&paths.length<=5000&&paths.every((path,i)=>validPath.test(path.slice(1))&&path.length<145&&(i===0||paths[i-1]<path)),'Invalid comment release scope');
 const protocol='denkicontrol-comments/v1';
 const digest=createHash('sha256').update(protocol+'\n'+paths.join('\n')+'\n','utf8').digest('hex');
 return {protocol,digest,paths};
}
const commentRelease=makeCommentRelease(scope);
const englishCommentRelease=makeCommentRelease(englishScope,englishCommentPath);
const publicEnglishScope=JSON.parse(await readFile(resolve(pkg,'comment-english-public-scope.json'),'utf8'));
const englishScopeSet=new Set(englishScope),publicEnglishScopeSet=new Set(publicEnglishScope);
assert(Array.isArray(publicEnglishScope)&&publicEnglishScope.length===101&&publicEnglishScope.every(path=>!englishScopeSet.has(path)&&sitemapPaths.includes(path)&&registeredPaths.has(path)&&targets.includes(path)&&!offlinePaths.has(path)),'Invalid approved public English comment scope');
assert([...approvedB03Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)),'Invalid approved B03 feedback routes');
assert(approvedB04Feedback.size===5&&[...approvedB04Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)),'Invalid approved B04 feedback routes');
assert(approvedB05Feedback.size===5&&[...approvedB05Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB04Feedback.has(path)&&!approvedB03Feedback.has(path)),'Invalid approved B05 feedback routes');
assert(approvedB06Feedback.size===5&&[...approvedB06Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB05Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB03Feedback.has(path)),'Invalid approved B06 feedback routes');
assert(approvedB07Feedback.size===5&&[...approvedB07Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB06Feedback.has(path)),'Invalid approved B07 feedback routes');
assert(approvedB08Feedback.size===5&&[...approvedB08Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB07Feedback.has(path)),'Invalid approved B08 feedback routes');
assert(approvedB09Feedback.size===5&&[...approvedB09Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB07Feedback.has(path)&&!approvedB08Feedback.has(path)),'Invalid approved B09 feedback routes');
assert(approvedB10Feedback.size===5&&[...approvedB10Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB07Feedback.has(path)&&!approvedB08Feedback.has(path)&&!approvedB09Feedback.has(path)),'Invalid approved B10 feedback routes');
assert(approvedB11Feedback.size===5&&[...approvedB11Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB03Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB07Feedback.has(path)&&!approvedB08Feedback.has(path)&&!approvedB09Feedback.has(path)&&!approvedB10Feedback.has(path)),'Invalid approved B11 feedback routes');
assert(approvedB12Feedback.size===5&&[...approvedB12Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB11Feedback.has(path)&&!approvedB10Feedback.has(path)&&!approvedB09Feedback.has(path)&&!approvedB08Feedback.has(path)&&!approvedB07Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB03Feedback.has(path)),'Invalid approved B12 layout routes');
assert(approvedB13Feedback.size===5&&[...approvedB13Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&!approvedB12Feedback.has(path)&&!approvedB11Feedback.has(path)&&!approvedB10Feedback.has(path)&&!approvedB09Feedback.has(path)&&!approvedB08Feedback.has(path)&&!approvedB07Feedback.has(path)&&!approvedB06Feedback.has(path)&&!approvedB05Feedback.has(path)&&!approvedB04Feedback.has(path)&&!approvedB03Feedback.has(path)),'Invalid approved B13 layout routes');
assert(approvedB14Feedback.size===5&&[...approvedB14Feedback].every(path=>historicalEnglishRefresh.has(path)&&publicEnglishScopeSet.has(path)&&![approvedB13Feedback,approvedB12Feedback,approvedB11Feedback,approvedB10Feedback,approvedB09Feedback,approvedB08Feedback,approvedB07Feedback,approvedB06Feedback,approvedB05Feedback,approvedB04Feedback,approvedB03Feedback].some(batch=>batch.has(path))),'Invalid approved B14 layout routes');
const publicEnglishCommentRelease=makeCommentRelease(publicEnglishScope,englishCommentPath);
const publishedEnglish=sitemapPaths.filter(path=>englishCommentPath.test(path)).sort();
// The newly authored English crimping article is the sole, explicitly bounded
// release without a live feedback/comment registration. Do not change the
// existing comment-scope digest or frontend voting allow-list before the
// separately coordinated backend publication has been verified.
const pendingEnglishReaderControls='en/articles/crimping-tools.html';
assert(publishedEnglish.filter(path=>path===pendingEnglishReaderControls).length===1&&
 !englishFeedback.has(pendingEnglishReaderControls)&&!englishScopeSet.has(pendingEnglishReaderControls)&&!publicEnglishScopeSet.has(pendingEnglishReaderControls),'Unexpected pending tool reader-control scope');
const approvedPublishedEnglish=publishedEnglish.filter(path=>path!==pendingEnglishReaderControls);
assert(JSON.stringify([...englishFeedback].sort())===JSON.stringify(approvedPublishedEnglish),'English feedback must match public sitemap except exact pending tool');
assert([...englishFeedback].every(path=>englishScopeSet.has(path)||publicEnglishScopeSet.has(path)),'Missing public English comment coverage');
const feedbackScript=await readFile(resolve(root,'assets/js/article-feedback.js'),'utf8');
const feedbackRoutes=[...(feedbackScript.split('  const path =')[0]).matchAll(/'\/(en\/articles\/[a-z0-9-]+\.html)'/g)].map(m=>m[1]).sort();
assert(JSON.stringify(feedbackRoutes)===JSON.stringify(approvedPublishedEnglish),'English browser voting routes differ from published registry');

const assetPrefix='/assets/article-comments/';
async function checkedCommentMarkup(language, release, entryOverride){
 const suffix=language==='en'?'-en':'', entry=entryOverride||'entry'+suffix+'.mjs';
 const checks=await readFile(resolve(root,'assets/article-comments',entry),'utf8');
 const expected='import {attachProductionArticleComments} from "./article-production-mount.mjs";\n'+
  'const paths=new Set('+JSON.stringify(release.paths)+');\n'+
  'void attachProductionArticleComments({enabled:true,allowedPaths:paths,releaseSha:'+JSON.stringify(release.digest)+'});\n';
 assert(checks===expected,'Comment asset and generated article scope differ: '+language);
 const source=await readFile(resolve(pkg,'end/comments-readiness'+suffix+'.html'),'utf8');
 return source+'<link rel="stylesheet" href="'+assetPrefix+'comments.css">\n<script type="module" src="'+assetPrefix+entry+'"></script>\n';
}
const commentMarkupJa=await checkedCommentMarkup('ja',commentRelease);
const commentMarkupEn=await checkedCommentMarkup('en',englishCommentRelease);
const publicEnglishEntry='entry-en-public.mjs';
const commentMarkupEnPublic=await checkedCommentMarkup('en',publicEnglishCommentRelease,publicEnglishEntry);
const publicEnglishEntryMarkup='<script type="module" src="'+assetPrefix+publicEnglishEntry+'"></script>\n';
const scopeSet=new Set(scope);
function addInertComments(path, original){
 const clean = !/data-(?:dc-article-comments-off|article-comments-slot|article-comments-template)|dc-comments-off-(?:title|status)/i.test(original);
 assert(clean,'Existing comment component: '+path);
 const isPublicEnglish=publicEnglishScopeSet.has(path),isEnglish=isPublicEnglish||englishScopeSet.has(path);
 if(!isEnglish&&!scopeSet.has(path))return original;
 const commentMarkup=isPublicEnglish?commentMarkupEnPublic:isEnglish?commentMarkupEn:commentMarkupJa;
 const languagePattern=isEnglish?/<html\b[^>]*\blang=["']en["']/i:/<html\b[^>]*\blang=["']ja["']/i;
 const canonical=[...original.matchAll(/<link\b(?=[^>]*\srel=["']canonical["'])(?=[^>]*\shref=["']([^"']+)["'])[^>]*>/gi)];
 assert(canonical.length===1&&canonical[0][1]===commentOrigin+'/'+path&&languagePattern.test(original),'Invalid comment article language or canonical: '+path);
 const footer=[...original.matchAll(/<footer\b[^>]*\bclass=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>/gi)];
 assert(footer.length===1,'Missing or ambiguous comment placement: '+path);
 const idx=footer[0].index;
 const updated=original.slice(0,idx)+commentMarkup+original.slice(idx);
 assert(updated.replace(commentMarkup,'')===original&&(updated.split(commentMarker).length===2),'Non-comment bytes changed: '+path);
 return updated;
}
const rendered=await eleventy.toJSON();if(rendered.length!==pages.length)throw Error('Incomplete integrated render');
const candidate=resolve(out,'candidate'),review=resolve(out,'review'),pending=[],before=new Map();
for(const result of rendered){
  const path=result.url.replace(/^\//,'');if(!targets.includes(path))throw Error('Unexpected output: '+path);
  let html=result.content;
  // One source career page lacks the shared search loader. The common header
  // requires it; the original feedback loader has its own duplicate guard.
  if(!/<script\b[^>]*src=["'][^"']*site-search\.js/i.test(html))html=html.replace('</body>','<script src="/assets/js/site-search.js" defer data-integration-added="search"></script></body>');
  if(!html.includes('data-site-analytics="metricool"'))html=html.replace('</body>','<script src="/assets/js/site-analytics.js" defer data-site-analytics="metricool"></script></body>');
  html=html.replace('</head>','<link rel="stylesheet" href="/assets/css/article-end-related.css">'+(hasFeedback(path)?'<link rel="stylesheet" href="/assets/css/article-end-feedback.css">':'')+'<link rel="stylesheet" href="/assets/css/article-integration-compat.css"></head>').replace('</body>','<script src="/assets/js/article-integration-compat.js" defer></script></body>');
  if((html.match(/id="articleFeedbackCard"/g)||[]).length!==Number(hasFeedback(path)))throw Error('Feedback count outside approved scope: '+path);
  if(englishFeedback.has(path)){
    const cacheKey='20261208-en-all';
    html=html.replace('</body>','<script src="/assets/js/article-feedback.js?v='+cacheKey+'" defer data-integration-added="english-feedback"></script></body>');
  }
  // The paired evidence isolates only the hero renderer; apply the same independent
  // non-hero transformation to both inputs, while retaining the original hero on the left.
  before.set(path,addInertComments(path,html));
  pending.push([path,addInertComments(path,heroes.apply(html,path))]);
}
const isolation=await readFile(resolve(pkg,'review-isolation.js'),'utf8');
const reviewHead=`<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'; worker-src 'none'"><script data-review-only="isolation">${isolation}</script>`;
const privateReview=(path,html)=>{
 if(publicEnglishScopeSet.has(path)&&html.includes(publicEnglishEntryMarkup))html=html.replace(publicEnglishEntryMarkup,'');
 return html.replace(/<head\b[^>]*>/,m=>m+reviewHead);
};
const assets=new Set(['assets/js/site-search.js','assets/js/article-feedback.js','assets/data/search-index.json','assets/article-comments/article-client.mjs','assets/article-comments/article-production-mount.mjs']);
// Service-specific layout is an explicit exception: copy it byte-for-byte, never template it as an article.
const service='services/gxworks2-online-support.html';
pending.push([service,await readFile(resolve(root,service),'utf8')]);
for(const [path,html]of pending){
  for(const folder of [candidate,review])await mkdir(dirname(resolve(folder,path)),{recursive:true});
  await writeFile(resolve(candidate,path),html);
  await writeFile(resolve(review,path),privateReview(path,html));
  const beforePath=resolve(out,'before',path);await mkdir(dirname(beforePath),{recursive:true});
  await writeFile(beforePath,privateReview(path,before.get(path)||html));
  for(const match of html.matchAll(/(?:src|href)=["']([^"']+)["']|url\(["']?([^\)"']+)/g)){
    const href=match[1]||match[2];if(href.startsWith('data:'))continue;
    const u=new URL(href,'https://denkicontrol.com/'+path);if(u.origin==='https://denkicontrol.com'&&u.pathname.startsWith('/assets/'))assets.add(decodeURIComponent(u.pathname.slice(1)));
  }
}
const generatedAssets=[['sidebar/toc.css','assets/css/article-toc-v2.css'],['sidebar/toc.js','assets/js/article-toc-v2.js'],['end/related.css','assets/css/article-end-related.css'],['end/feedback.css','assets/css/article-end-feedback.css'],['integration-compat.css','assets/css/article-integration-compat.css'],['integration-compat.js','assets/js/article-integration-compat.js']];
for(const [from,to]of generatedAssets)for(const folder of [candidate,review]){await mkdir(dirname(resolve(folder,to)),{recursive:true});await copyFile(resolve(pkg,from),resolve(folder,to));assets.delete(to);}
const missing=[];
for(const path of assets){try{await access(resolve(root,path));if(process.env.REVIEW_COPY_ASSETS!=='0')for(const folder of [candidate,review]){await mkdir(dirname(resolve(folder,path)),{recursive:true});await copyFile(resolve(root,path),resolve(folder,path));}}catch{missing.push(path);}}
await writeFile(resolve(out,'required-assets.json'),JSON.stringify([...assets].sort(),null,2));
await writeFile(resolve(out,'missing-assets.json'),JSON.stringify(missing,null,2));
// The server gate is authoritative; emit evidence alongside the candidate.
await writeFile(resolve(out,'article-comment-release.json'),JSON.stringify({...commentRelease,intake:'server-gated'},null,2)+'\n');
await writeFile(resolve(out,'article-comment-release-en.json'),JSON.stringify({...englishCommentRelease,intake:'server-gated'},null,2)+'\n');
await writeFile(resolve(out,'article-comment-release-en-public.json'),JSON.stringify({...publicEnglishCommentRelease,intake:'server-gated'},null,2)+'\n');
await writeFile(resolve(out,'article-comment-release.mjs'),'export const releaseProtocol='+JSON.stringify(commentRelease.protocol)+';\n'+
 'export const releaseSha='+JSON.stringify(commentRelease.digest)+';\n'+
 'export const releasePaths=Object.freeze('+JSON.stringify(commentRelease.paths)+');\n');
await writeFile(resolve(out,'build.json'),JSON.stringify({version:config.version,sourceCommit:config.sourceCommit,mainCommit:config.mainCommit,representatives:config.representatives,targets,assetMode:process.env.REVIEW_COPY_ASSETS==='0'?'source-fallback':'copied',sourceModified:false,productionPublished:false,articleComments:{intake:'server-gated',rendered:false,paths:scope,digest:commentRelease.digest},missingAssets:missing},null,2));
console.log(JSON.stringify({pages:pending.length,candidate,review,missingAssets:missing.length}));
