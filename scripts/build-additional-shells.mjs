import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),njk=createRequire(require.resolve('@11ty/eleventy'))('nunjucks');
njk.configure({autoescape:true,throwOnUndefined:true});
const root=resolve(process.argv[3]||resolve(dirname(fileURLToPath(import.meta.url)),'..')),out=resolve(process.argv[2]||'../additional-shell-build'),shared=resolve(root,'.github/site-shells/ui-proposal'),pkg=resolve(root,'.github/site-shells/additional');
if(out===root||out.startsWith(root+sep)||root.startsWith(out+sep))throw Error('Use separate additional-shell output');
const sha=s=>createHash('sha256').update(s).digest('hex');
const manifest=JSON.parse(await readFile(resolve(pkg,'manifest.json'),'utf8')),paths=manifest.pages.map(p=>p.path);
const allowed=["columns/how-a-ups-keeps-devices-on.html","columns/how-smoke-alarms-see-smoke.html","columns/why-a-partial-shadow-changes-solar-output.html","columns/why-car-windows-clear-differently.html","columns/why-refrigerators-heat-to-defrost.html",'index.html','en/index.html','services/gxworks2-online-support.html','en/services/gxworks2-online-support.html','contact/index.html','en/contact/index.html','privacy-policy/index.html','en/privacy-policy/index.html','categories/career.html','categories/air-pneumatic.html','categories/circuit-basics.html','categories/comparison-guide.html','categories/control-basics.html','categories/tools-guide.html','en/categories/circuit-basics.html','en/categories/control-basics.html','profile/index.html','en/profile/index.html','columns/index.html','columns/electricity-from-power-plant.html','columns/japan-50hz-60hz-history.html','columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/watt-and-kwh.html','columns/power-outage-at-home.html','columns/why-bundled-extension-cord-heats.html','columns/why-doorknob-static-in-winter.html','columns/why-led-bulbs-use-fewer-watts.html','columns/why-outlet-slots-differ.html','columns/why-washing-machine-needs-earth.html','columns/why-a-tv-uses-standby-power.html','columns/why-ih-heats-the-pan.html','columns/why-transit-ic-cards-need-no-battery.html','columns/why-two-dry-cells-make-three-volts.html','columns/why-usb-c-charging-speeds-differ.html','columns/why-electric-kettle-stops-boiling.html','columns/why-infrared-remotes-need-aiming.html','columns/why-microwave-door-has-mesh.html','columns/why-refrigerator-sides-are-warm.html','columns/why-staircase-lights-switch-from-either-end.html','columns/bicycle-dynamo-light.html','columns/indoor-solar-calculator.html','columns/optical-mouse-tracking.html','columns/quartz-clock-ticking.html','columns/speaker-voice-coil.html','columns/why-digital-kitchen-scale-knows-weight.html','columns/why-electric-toothbrush-bristles-move.html','columns/why-hair-dryer-makes-warm-air.html','columns/why-motion-sensor-light-turns-on.html','columns/why-wifi-weakens-through-walls.html','columns/how-heat-pumps-warm-a-room-in-winter.html','columns/how-radio-clocks-set-the-time.html','columns/why-a-fan-swings-side-to-side.html','columns/why-noise-cancelling-headphones-get-quiet.html','columns/why-phone-screens-miss-gloved-fingers.html','columns/where-dehumidifier-water-comes-from.html','columns/why-evaporative-humidifiers-have-no-mist.html','columns/why-gym-photos-vary-in-brightness.html','columns/why-polarized-glasses-darken-lcd-screens.html','columns/why-rice-cookers-rest-before-the-beep.html','columns/how-a-record-needle-reads-music.html','columns/how-elevator-cars-get-power.html','columns/how-thermal-receipts-print-without-ink.html','columns/why-elevators-have-counterweights.html','columns/why-washing-machines-refill-during-spin.html','columns/why-wireless-charging-stops-when-phones-shift.html','columns/how-a-piezo-printer-makes-a-droplet.html','columns/where-a-braking-trains-electricity-goes.html','columns/why-automatic-doors-stay-open.html','columns/why-electronic-paper-keeps-an-image.html','columns/why-image-stabilization-cannot-freeze-a-tram.html','columns/does-a-barcode-contain-the-price.html','columns/how-an-electric-guitar-hears-a-string.html','columns/how-parking-sonar-measures-distance.html','columns/how-wipers-notice-rain-on-glass.html','columns/why-photocopied-paper-feels-warm.html','columns/how-e-bikes-know-when-to-assist.html','columns/how-touchless-faucets-sense-hands.html','columns/why-gps-drifts-between-buildings.html','columns/why-led-bulbs-may-not-dim-smoothly.html','columns/why-paper-bag-vacuums-lose-suction.html'];
if(paths.length!==allowed.length||new Set(paths).size!==allowed.length||paths.some(p=>!allowed.includes(p)))throw Error('Unexpected additional scope');
const headerTemplate=await readFile(resolve(shared,'header.njk'),'utf8'),headerCss=await readFile(resolve(shared,'header.css'),'utf8'),headerJs=await readFile(resolve(shared,'header.js'),'utf8');
import {footerAccounts} from './footer-accounts.mjs';
const accounts=await footerAccounts(root);
const footerTemplate=await readFile(resolve(pkg,'footer.njk'),'utf8');
const disclosureTemplate=await readFile(resolve(root,'.github/site-shells/components/affiliate-disclosure.njk'),'utf8');
const frameCss=(await readFile(resolve(pkg,'frame.css'),'utf8'))+accounts.css,contactCss=await readFile(resolve(pkg,'contact.css'),'utf8'),privacyCss=await readFile(resolve(pkg,'privacy.css'),'utf8'),categoryCss=await readFile(resolve(pkg,'category.css'),'utf8');
const approvedEnglish=new Set(["en/index.html", "en/services/gxworks2-online-support.html", "en/contact/index.html", "en/privacy-policy/index.html", "en/categories/control-basics.html", "en/categories/circuit-basics.html","en/profile/index.html"]);
const englishCss=`/* Color-only additions: no layout or behavior changes. */
html[data-dc-theme=dark] .dc-search-form .search-box-input::placeholder{color:#9caec1;opacity:1}
html[data-dc-theme=dark] :is(.dc-home-guide-detail a,.dc-home-guide-action){color:#a8cfff!important}
html[data-dc-theme=dark] :is(.dc-home-guide-card summary,.dc-home-guide-topic,.dc-home-guide-detail a):focus-visible{outline-color:#a8cfff}
html[data-dc-theme=dark] #category :is(#shelf-control,#shelf-circuit) :is(.shelf-list,.link-list) a:is(:hover,:focus-visible){color:#b9d6ff!important}
html[lang="en"] .dc-theme .dc-lang-en{display:inline!important}
@media(max-width:350px){html[lang="en"],html[lang="en"] body{min-width:0!important}}
`;
const offsetJs=await readFile(resolve(pkg,'offset.js'),'utf8');
const isolation=`<meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'; worker-src 'none'"><script data-preview-isolation>(()=>{const f=window.fetch.bind(window);window.fetch=(input,init={})=>{const u=new URL(typeof input==='string'?input:input.url,location.href);if(u.origin!==location.origin||!['GET','HEAD'].includes((init.method||input.method||'GET').toUpperCase()))return Promise.reject(Error('Preview blocks sending'));return f(input,init)};navigator.sendBeacon=()=>false;document.addEventListener('submit',e=>{if(e.target.id!=='siteSearch'){e.preventDefault();e.stopImmediatePropagation()}},true)})();</script>`;
import {addDoor} from './arcade-entrance.mjs';
// Use the same cover, destination and reading order as the published directory.
const railTemplate=await readFile(resolve(pkg,'column-rail.njk'),'utf8');
const headlines=JSON.parse(await readFile(resolve(pkg,'column-headlines.en.json'),'utf8'));
const directory=await readFile(resolve(root,'columns/index.html'),'utf8');
const cards=[...directory.matchAll(/<a class="electric-card" href="(\/columns\/([a-z0-9-]+)\.html)"><img src="(\/assets\/[a-zA-Z0-9_./-]+)"[^>]*>[\s\S]*?<h3>([^<]+)<\/h3>/g)]
 .map(([,href,slug,cover,title])=>({href,slug,cover,title,lang:'ja'}));
const expected=paths.filter(p=>p.startsWith('columns/')&&p!=='columns/index.html');
if(!cards.length||cards.length!==expected.length||expected.some(p=>!cards.some(c=>c.href==='/'+p)))
 throw Error('Column listing differs from published shell inventory');
function addColumns(html,en){
 const anchor='<section class="info-box info-box--latest" id="new">';
 const idx=html.indexOf(anchor);
 if(html.split(anchor).length!==2||!html.slice(0,idx).match(/class="info-box instagram-comic-feed"(?:(?!<\/section>)[\s\S])*<\/section>\s*$/))
   throw Error('Missing comic / latest article boundary');
 const localized=cards.map(c=>en&&headlines[c.slug]?{...c,title:headlines[c.slug],lang:'en'}:c);
 const rail=njk.renderString(railTemplate,{en,cards:localized}).trim();
 return html.replace(anchor,rail+'\n            '+anchor)
   .replace('</head>','<link rel="stylesheet" href="/assets/columns/column-rail.css"></head>')
   .replace('</body>','<script src="/assets/columns/column-rail.js" defer></script></body>');
}
const rows=[];
for(const path of paths){
 const original=await readFile(resolve(root,path),'utf8'),en=path.startsWith('en/'),service=path.startsWith('services/')||path==='en/services/gxworks2-online-support.html',englishConsultation=approvedEnglish.has(path),contactPage=path==='contact/index.html'||path==='en/contact/index.html',privacyPage=path==='privacy-policy/index.html'||path==='en/privacy-policy/index.html',categoryPage=path.startsWith('categories/')||path.startsWith('en/categories/'),home=path==='index.html'||path==='en/index.html';
 const headers=[...original.matchAll(/<header\b[^>]*>[\s\S]*?<\/header>/g)],footers=[...original.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];if(headers.length!==1||footers.length!==1)throw Error('Shell count '+path);
 const data={lang:en?'en':'ja',otherLang:en?'ja':'en',home:en?'/en/':'/',assetRoot:'/assets/',homeLabel:en?'English home':'トップページへ',title:en?'Denki Control Lab':'電気と制御の実務メモ',subtitle:en?'Practical electrical control notes':'現場で使える考え方と制御の基礎をわかりやすく解説',englishConsultation,consult:en?'Online Consultation':'オンライン相談',search:en?'Search this site':'サイト内検索',searchShort:en?'Search':'検索',menu:en?'Menu':'メニュー',placeholder:en?'Search by keyword':'キーワードで検索',noResults:en?'No matching articles found.':'該当する記事がありません',contactUrl:englishConsultation?'/en/contact/':en?'/en/contact/index.html':'/contact/index.html',contact:en?'Contact':'お問い合わせ',languageLabel:en?'PAGE LANGUAGE':path.startsWith('columns/')&&path!=='columns/index.html'?'記事の言語':'ページの言語',currentLanguage:en?'English':'日本語',currentLabel:en?'Current':'現在の言語',otherLanguage:en?'日本語':'English',columnDiagramMotion:path==='columns/electricity-from-power-plant.html',counterpart:manifest.pages.find(p=>p.path===path).realCounterpart};
 let header=njk.renderString(headerTemplate,data).trim().replace('class="site-header dc-shell"',`class="site-header dc-shell" data-lang="${data.lang}"`);
 if(service)header=header.replace(/<a class="dc-consult"[^>]*>([\s\S]*?)<\/a>/,'<span class="dc-consult" aria-current="page">$1</span>');if(contactPage)header=header.replace(/<a class="dc-contact"[^>]*>([\s\S]*?)<\/a>/,'<span class="dc-contact" aria-current="page">$1</span>');
 const oldFooter=footers[0][0],footerInner=oldFooter.replace(/^<footer\b[^>]*>/,'').replace(/<\/footer>$/,''),footerClass=(oldFooter.match(/^<footer[^>]*class="([^"]*)"/)||[])[1]||'site-footer';
 const disclosure=njk.renderString(disclosureTemplate,{disclosureLang:data.lang});
 const footer=njk.renderString(footerTemplate,{footerClass,footerInner,accounts:accounts[data.lang],footerProfileNavLabel:en?'About this site':'サイト運営情報',footerProfileHref:en?"/en/profile/":"/profile/",footerProfileLabel:en?'About the operator & editorial policy':'運営者・編集方針'}).replace('</footer>',disclosure+'</footer>');
 let candidate=original.replace(headers[0][0],header).replace(oldFooter,footer);
 const addedStyle=`<style data-shell-extension="header">${headerCss}</style><style data-shell-extension="frame">${frameCss}</style>`+(home?'<style data-donation-hidden="home">.support-card{display:none!important}</style>':'')+(contactPage?`<style data-shell-extension="contact">${contactCss}</style>`:'')+(privacyPage?`<style data-shell-extension="privacy">${privacyCss}</style>`:'')+(categoryPage?`<style data-shell-extension="category">${categoryCss}</style>`:'')+(englishConsultation?`<style data-shell-extension="english-localization">${englishCss}</style>`:'');
 const addSearch=!/src=["'][^"']*site-search\.js/.test(original),addedScript=`<script data-shell-extension="header">${headerJs}</script><script data-shell-extension="offset">${offsetJs}</script>`+(addSearch?'<script src="/assets/js/site-search.js" defer data-shell-extension="search"></script>':'')+'<script src="/assets/js/site-analytics.js" defer data-site-analytics="metricool"></script>';
 candidate=candidate.replace('</head>',addedStyle+'</head>').replace('</body>',addedScript+'</body>');
 const restored=candidate.replace(addedStyle,'').replace(addedScript,'').replace(header,headers[0][0]).replace(footer,oldFooter);
 if(restored!==original)throw Error('Non-shell bytes changed '+path);
 if(home)candidate=addColumns(addDoor(candidate,en),en);
 for(const folder of ['candidate','review','before'])await mkdir(dirname(resolve(out,folder,path)),{recursive:true});
 await writeFile(resolve(out,'candidate',path),candidate);await writeFile(resolve(out,'review',path),candidate.replace(/<head\b[^>]*>/,m=>m+isolation));await writeFile(resolve(out,'before',path),original.replace(/<head\b[^>]*>/,m=>m+isolation));
 rows.push({path,sourceSha256:sha(original),candidateSha256:sha(candidate),nonShellBytesPreserved:true,footerInnerBytesPreserved:true,originalScriptsPreserved:true,searchLoaderAdded:addSearch,realCounterpart:data.counterpart,consultSelfLink:service?'current-page text':contactPage?'contact current-page text':null});
}
await writeFile(resolve(out,'preservation.json'),JSON.stringify({status:'generated-not-published',sourceCommit:process.env.GITHUB_SHA||manifest.baselineCommit,published:false,sharedHeaderSources:['.github/site-shells/ui-proposal/header.njk','.github/site-shells/ui-proposal/header.css','.github/site-shells/ui-proposal/header.js'],pages:rows},null,2));
console.log(JSON.stringify({pages:rows.length,nonShellBytesPreserved:true,published:false,out}));
