// Overlay only the approved candidate pages and generated assets onto the Pages copy.
import {readFile,writeFile,copyFile,mkdir,realpath} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {root} from './build-site-shells.mjs';
import {withColumnReaderControls} from './column-reader-controls.mjs';
const build=resolve(process.argv[2]||'../integration-build'),site=resolve(process.argv[3]||'_site');
if(site===root||root.startsWith(site+sep)||build===root||site===build||build.startsWith(site+sep)||site.startsWith(build+sep))throw Error('Publication and build must be separate from the source and each other');
assertSafeSite: { const actual=await realpath(site); if(actual!==site||actual===root)throw Error('Publication destination must not be a symlink or the source'); }
const config=JSON.parse(await readFile(resolve(root,'.github/article-components/integration.json'),'utf8'));
const targets=config.targets||config.representatives;
const assets=['assets/css/article-toc-v2.css','assets/js/article-toc-v2.js','assets/css/article-end-related.css','assets/css/article-end-feedback.css','assets/css/article-integration-compat.css','assets/js/article-integration-compat.js'];
const service='services/gxworks2-online-support.html',candidate=resolve(build,'candidate');
const additionalConfig=JSON.parse(await readFile(resolve(root,'.github/site-shells/additional/manifest.json'),'utf8'));
const additionalPaths=additionalConfig.pages.map(p=>p.path),additionalBuild=resolve(build,'additional-shells');
const additionalProof=JSON.parse(await readFile(resolve(additionalBuild,'preservation.json'),'utf8'));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const sha=b=>createHash('sha256').update(b).digest('hex');
import {footerAccounts} from './footer-accounts.mjs';
const accounts=await footerAccounts(root);
const pending=[];
const sitemap=await readFile(resolve(root,'sitemap.xml'),'utf8');
const legacyArticleProfile='<nav class="dc-footer-profile-link" aria-label="About this site"><a href="/profile/">About the operator &amp; editorial policy</a></nav>';
const englishArticleProfile=legacyArticleProfile.replace('href="/profile/"','href="/en/profile/"');
const englishArticleRoutes=new Set();

const allowedAdditional=["columns/how-a-ups-keeps-devices-on.html","columns/how-smoke-alarms-see-smoke.html","columns/why-a-partial-shadow-changes-solar-output.html","columns/why-car-windows-clear-differently.html","columns/why-refrigerators-heat-to-defrost.html",'index.html','en/index.html',service,'en/services/gxworks2-online-support.html','contact/index.html','en/contact/index.html','privacy-policy/index.html','en/privacy-policy/index.html','categories/career.html','categories/air-pneumatic.html','categories/circuit-basics.html','categories/comparison-guide.html','categories/control-basics.html','categories/tools-guide.html','en/categories/circuit-basics.html','en/categories/control-basics.html','profile/index.html','en/profile/index.html','columns/index.html','columns/electricity-from-power-plant.html','columns/japan-50hz-60hz-history.html','columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/watt-and-kwh.html','columns/power-outage-at-home.html','columns/why-bundled-extension-cord-heats.html','columns/why-doorknob-static-in-winter.html','columns/why-led-bulbs-use-fewer-watts.html','columns/why-outlet-slots-differ.html','columns/why-washing-machine-needs-earth.html','columns/why-a-tv-uses-standby-power.html','columns/why-ih-heats-the-pan.html','columns/why-transit-ic-cards-need-no-battery.html','columns/why-two-dry-cells-make-three-volts.html','columns/why-usb-c-charging-speeds-differ.html','columns/why-electric-kettle-stops-boiling.html','columns/why-infrared-remotes-need-aiming.html','columns/why-microwave-door-has-mesh.html','columns/why-refrigerator-sides-are-warm.html','columns/why-staircase-lights-switch-from-either-end.html','columns/bicycle-dynamo-light.html','columns/indoor-solar-calculator.html','columns/optical-mouse-tracking.html','columns/quartz-clock-ticking.html','columns/speaker-voice-coil.html','columns/why-digital-kitchen-scale-knows-weight.html','columns/why-electric-toothbrush-bristles-move.html','columns/why-hair-dryer-makes-warm-air.html','columns/why-motion-sensor-light-turns-on.html','columns/why-wifi-weakens-through-walls.html','columns/how-heat-pumps-warm-a-room-in-winter.html','columns/how-radio-clocks-set-the-time.html','columns/why-a-fan-swings-side-to-side.html','columns/why-noise-cancelling-headphones-get-quiet.html','columns/why-phone-screens-miss-gloved-fingers.html','columns/where-dehumidifier-water-comes-from.html','columns/why-evaporative-humidifiers-have-no-mist.html','columns/why-gym-photos-vary-in-brightness.html','columns/why-polarized-glasses-darken-lcd-screens.html','columns/why-rice-cookers-rest-before-the-beep.html','columns/how-a-record-needle-reads-music.html','columns/how-elevator-cars-get-power.html','columns/how-thermal-receipts-print-without-ink.html','columns/why-elevators-have-counterweights.html','columns/why-washing-machines-refill-during-spin.html','columns/why-wireless-charging-stops-when-phones-shift.html','columns/how-a-piezo-printer-makes-a-droplet.html','columns/where-a-braking-trains-electricity-goes.html','columns/why-automatic-doors-stay-open.html','columns/why-electronic-paper-keeps-an-image.html','columns/why-image-stabilization-cannot-freeze-a-tram.html','columns/does-a-barcode-contain-the-price.html','columns/how-an-electric-guitar-hears-a-string.html','columns/how-parking-sonar-measures-distance.html','columns/how-wipers-notice-rain-on-glass.html','columns/why-photocopied-paper-feels-warm.html','columns/how-e-bikes-know-when-to-assist.html','columns/how-touchless-faucets-sense-hands.html','columns/why-gps-drifts-between-buildings.html','columns/why-led-bulbs-may-not-dim-smoothly.html','columns/why-paper-bag-vacuums-lose-suction.html'];
assert(additionalPaths.length===allowedAdditional.length&&new Set(additionalPaths).size===allowedAdditional.length&&additionalPaths.every(p=>allowedAdditional.includes(p)),'Unexpected additional shell scope');
const englishFeedback=new Set(config.englishFeedbackRoutes);
const hasFeedback=p=>!p.startsWith('en/')||englishFeedback.has(p);
for(const path of [...targets,...additionalPaths,...assets]){
  assert(additionalPaths.includes(path)||/^(?:(?:en\/)?articles\/[a-z0-9-]+\.html|assets\/(?:css|js)\/[a-z0-9.-]+)$/.test(path),'Unexpected publication path');
  const sourceFolder=additionalPaths.includes(path)?resolve(additionalBuild,'candidate'):candidate;
  const source=resolve(sourceFolder,path);assert((await realpath(source)).startsWith(await realpath(sourceFolder)+sep),'Candidate path escapes build');
  const bytes=await readFile(source),html=bytes.toString('utf8');
  assert(!/data-review-only|data-preview-isolation|__reviewVotes|__reviewMode|review-isolation\.js/.test(html),'Review isolation leaked into candidate: '+path);
  if(path.endsWith('.html')){
    assert(!/<meta\b[^>]*\bnoindex\b/i.test(html),'Review noindex leaked into candidate: '+path);
    assert(!/<meta\b[^>]*http-equiv=["']Content-Security-Policy/i.test(html),'Review CSP leaked into candidate: '+path);
    if(additionalPaths.includes(path)){
      const proof=additionalProof.pages.find(p=>p.path===path);
      assert(proof&&proof.nonShellBytesPreserved&&proof.footerInnerBytesPreserved&&proof.originalScriptsPreserved,'Missing additional preservation proof: '+path);
      assert(proof.sourceSha256===sha(await readFile(resolve(root,path)))&&proof.candidateSha256===sha(bytes),'Stale additional generation: '+path);
      assert((html.match(/<header\b[^>]*class="[^"]*\bdc-shell\b[^"]*"/g)||[]).length===1,'Additional header count');
      assert(!/id="articleFeedbackCard"|class="dc-toc-button"/.test(html),'Article controls on non-article page');
    }else{
      assert((html.match(/<header\b[^>]*class="[^"]*\bdc-shell\b[^"]*"/g)||[]).length===1,'Missing/duplicate approved header: '+path);
      assert((html.match(/id="articleFeedbackCard"/g)||[]).length===Number(hasFeedback(path)),'Feedback language mismatch: '+path);
    }
  }
  let published=bytes;
  if(additionalPaths.includes(path)){
    const columnHtml=withColumnReaderControls(path,html,sitemap);
    if(columnHtml!==html)published=Buffer.from(columnHtml);
  }
  if(/^en\/articles\/[a-z0-9-]+\.html$/.test(path)){
    const footer=html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi)||[];
    assert(footer.length===1&&footer[0].split(legacyArticleProfile).length===2&&html.split(legacyArticleProfile).length===2&&(html.match(/class="dc-footer-profile-link"/g)||[]).length===1&&!html.includes(englishArticleProfile),'Invalid English shared profile navigation: '+path);
    const localized=html.replace(legacyArticleProfile,englishArticleProfile);
    assert(localized.replace(englishArticleProfile,legacyArticleProfile)===html,'Unexpected change outside the profile link: '+path);
    published=Buffer.from(localized);
    englishArticleRoutes.add(path);
  }
  if(targets.includes(path)){
    const article=published.toString('utf8'),anchor='<p class="dc-affiliate-disclosure"';
    const footer=article.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)||[];
    assert(footer.length===1 && footer[0].includes(anchor) && article.split(anchor).length===2 &&
      article.split('</head>').length===2 && !article.includes('dc-footer-social'),'Invalid article footer: '+path);
    const pair=path.startsWith('en/')?accounts.en:accounts.ja;
    published=Buffer.from(article.replace('</head>','<style data-shell-extension="accounts">'+accounts.css+'</style></head>')
      .replace(anchor,pair+'\n'+anchor));
  }
  pending.push({path,bytes:published});
}
const publicEnglishArticles=new Set([...sitemap.matchAll(/<loc>https:\/\/denkicontrol\.com\/(en\/articles\/[a-z0-9-]+\.html)<\/loc>/g)].map(m=>m[1]));
assert(publicEnglishArticles.size>0&&[...publicEnglishArticles].every(path=>englishArticleRoutes.has(path)),'Sitemap English article missing localized footer');
assert((sitemap.match(/<loc>https:\/\/denkicontrol\.com\/en\/profile\/<\/loc>/g)||[]).length===1,'English profile must appear once in the sitemap');
// Preflight all target data before altering the publish copy. Root sources remain untouched.
const inventory=JSON.parse(await readFile(resolve(build,'coverage-ledger.json'),'utf8')).pages;
// Keep every previously registered path and require this one new article exactly once.
for(const [names,count,priorHash] of [[inventory.map(p=>p.path),315,'b4d08a3b833bee4d94ca1866b4ccf5bce6211ac769ad51774b177ac90038c38c'],[targets,292,'d19bb01fcb790bf72abba30691289c7411b9b207116ceaed5c8f167e4560ed97']]){
 const additions=['articles/clamp-meter.html','articles/torque-screwdriver-comparison.html','en/articles/crimping-tools.html'];
 const prior=names.filter(p=>!additions.includes(p));
 assert(additions.every(p=>names.filter(n=>n===p).length===1) && prior.length===count && names.length===count+additions.length && new Set(names).size===names.length && createHash('sha256').update(prior.sort().join('\n')).digest('hex')===priorHash,'Incomplete approved inventory');
}
for(const p of inventory.filter(p=>!targets.includes(p.path)))assert((await readFile(resolve(site,p.path))).equals(await readFile(resolve(root,p.path))),'Non-article page changed before overlay: '+p.path);
import {prepareEntrances} from '../.github/workers/denkicontrol-members/release/publication.mjs';
const memberEntrances=prepareEntrances(pending,site,root,undefined,[...targets,...additionalPaths]);
// Country navigation and explicit account synchronization are public shared assets.
// Keep them byte-identical to the selected source and fail before the first HTML write.
const countryAssets=[];
for(const path of ['assets/js/country-purchase-market.mjs','assets/js/member-country-sync.mjs']){
 const source=await readFile(resolve(root,path));
 let output;
 try{output=await readFile(resolve(site,path));}catch{throw Error('Missing/changed country asset: '+path);}
 assert(source.equals(output),'Missing/changed country asset: '+path);
 countryAssets.push({path,sha256:sha(output)});
}
import {prepareMemberFavorites} from './member-favorites-presentation.mjs';
const memberFavorites=prepareMemberFavorites(pending,sitemap,memberEntrances.length>0);
const memberFavoriteAssets=[];
if(memberFavorites.length)for(const path of ['assets/js/member-favorites.js','assets/css/member-favorites.css']){
 const source=await readFile(resolve(root,path));
 let output;
 try{output=await readFile(resolve(site,path));}catch{throw Error('Missing/changed member favorite asset: '+path);}
 assert(source.equals(output),'Missing/changed member favorite asset: '+path);
 memberFavoriteAssets.push({path,sha256:sha(output)});
}
for(const {path,bytes} of pending){await mkdir(dirname(resolve(site,path)),{recursive:true});await writeFile(resolve(site,path),bytes);assert((await readFile(resolve(site,path))).equals(bytes),'Publication copy differs from candidate');}
assert((await readFile(resolve(site,'assets/js/article-feedback.js'))).equals(await readFile(resolve(root,'assets/js/article-feedback.js'))),'Original vote script changed');
const report={sourceCommit:process.env.GITHUB_SHA||null,articles:targets.length,additionalShellPages:additionalPaths,englishArticleProfileLinks:englishArticleRoutes.size,serviceNonShellBytesPreserved:true,nonArticlePagesPreserved:inventory.filter(p=>!targets.includes(p.path)&&!additionalPaths.includes(p.path)&&!memberEntrances.includes(p.path)).length,reviewIsolationPublished:false,stage:'before-existing-image-optimization',pages:pending.filter(p=>p.path.endsWith('.html')).map(p=>({path:p.path,sha256:sha(p.bytes),sourceComponent:memberEntrances.includes(p.path)&&!targets.includes(p.path)&&!additionalPaths.includes(p.path)?'arcade':additionalPaths.includes(p.path)?'additional-shells':'article-components'})),assets:assets.map(path=>({path,sha256:sha(pending.find(p=>p.path===path).bytes)}))};
if(memberEntrances.length)report.memberEntrances=memberEntrances;
if(memberFavorites.length){report.memberFavorites=memberFavorites;report.memberFavoriteAssets=memberFavoriteAssets;}
report.countryAssets=countryAssets;
await writeFile(resolve(build,'publication-checks.json'),JSON.stringify(report,null,2));
await copyFile(resolve(build,'publication-checks.json'),resolve(site,'site-build-manifest.json'));
console.log(JSON.stringify({articles:report.articles,additionalShellPages:additionalPaths.length,serviceNonShellBytesPreserved:true,nonArticlePagesPreserved:report.nonArticlePagesPreserved,reviewIsolationPublished:false}));
