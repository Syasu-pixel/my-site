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
const allowed=['index.html','en/index.html','services/gxworks2-online-support.html','en/services/gxworks2-online-support.html','contact/index.html','en/contact/index.html','privacy-policy/index.html','en/privacy-policy/index.html','categories/career.html','categories/air-pneumatic.html','categories/circuit-basics.html','categories/comparison-guide.html','categories/control-basics.html','categories/tools-guide.html','en/categories/circuit-basics.html','en/categories/control-basics.html','profile/index.html','en/profile/index.html','columns/index.html','columns/electricity-from-power-plant.html','columns/japan-50hz-60hz-history.html','columns/bird-on-power-line.html','columns/phone-charger-ac-dc.html','columns/watt-and-kwh.html','columns/power-outage-at-home.html','columns/why-bundled-extension-cord-heats.html','columns/why-doorknob-static-in-winter.html','columns/why-led-bulbs-use-fewer-watts.html','columns/why-outlet-slots-differ.html','columns/why-washing-machine-needs-earth.html'];
if(paths.length!==allowed.length||new Set(paths).size!==allowed.length||paths.some(p=>!allowed.includes(p)))throw Error('Unexpected additional scope');
const headerTemplate=await readFile(resolve(shared,'header.njk'),'utf8'),headerCss=await readFile(resolve(shared,'header.css'),'utf8'),headerJs=await readFile(resolve(shared,'header.js'),'utf8');
const footerTemplate=await readFile(resolve(pkg,'footer.njk'),'utf8');
const disclosureTemplate=await readFile(resolve(root,'.github/site-shells/components/affiliate-disclosure.njk'),'utf8');
const frameCss=await readFile(resolve(pkg,'frame.css'),'utf8'),contactCss=await readFile(resolve(pkg,'contact.css'),'utf8'),privacyCss=await readFile(resolve(pkg,'privacy.css'),'utf8'),categoryCss=await readFile(resolve(pkg,'category.css'),'utf8');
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
const rows=[];
for(const path of paths){
 const original=await readFile(resolve(root,path),'utf8'),en=path.startsWith('en/'),service=path.startsWith('services/')||path==='en/services/gxworks2-online-support.html',englishConsultation=approvedEnglish.has(path),contactPage=path==='contact/index.html'||path==='en/contact/index.html',privacyPage=path==='privacy-policy/index.html'||path==='en/privacy-policy/index.html',categoryPage=path.startsWith('categories/')||path.startsWith('en/categories/'),home=path==='index.html'||path==='en/index.html';
 const headers=[...original.matchAll(/<header\b[^>]*>[\s\S]*?<\/header>/g)],footers=[...original.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)];if(headers.length!==1||footers.length!==1)throw Error('Shell count '+path);
 const data={lang:en?'en':'ja',otherLang:en?'ja':'en',home:en?'/en/':'/',assetRoot:'/assets/',homeLabel:en?'English home':'トップページへ',title:en?'Denki Control Lab':'電気と制御の実務メモ',subtitle:en?'Practical electrical control notes':'現場で使える考え方と制御の基礎をわかりやすく解説',englishConsultation,consult:en?'Online Consultation':'オンライン相談',search:en?'Search this site':'サイト内検索',searchShort:en?'Search':'検索',menu:en?'Menu':'メニュー',placeholder:en?'Search by keyword':'キーワードで検索',noResults:en?'No matching articles found.':'該当する記事がありません',contactUrl:englishConsultation?'/en/contact/':en?'/en/contact/index.html':'/contact/index.html',contact:en?'Contact':'お問い合わせ',languageLabel:en?'PAGE LANGUAGE':path.startsWith('columns/')&&path!=='columns/index.html'?'記事の言語':'ページの言語',currentLanguage:en?'English':'日本語',currentLabel:en?'Current':'現在の言語',otherLanguage:en?'日本語':'English',columnDiagramMotion:path==='columns/electricity-from-power-plant.html',counterpart:manifest.pages.find(p=>p.path===path).realCounterpart};
 let header=njk.renderString(headerTemplate,data).trim().replace('class="site-header dc-shell"',`class="site-header dc-shell" data-lang="${data.lang}"`);
 if(service)header=header.replace(/<a class="dc-consult"[^>]*>([\s\S]*?)<\/a>/,'<span class="dc-consult" aria-current="page">$1</span>');if(contactPage)header=header.replace(/<a class="dc-contact"[^>]*>([\s\S]*?)<\/a>/,'<span class="dc-contact" aria-current="page">$1</span>');
 const oldFooter=footers[0][0],footerInner=oldFooter.replace(/^<footer\b[^>]*>/,'').replace(/<\/footer>$/,''),footerClass=(oldFooter.match(/^<footer[^>]*class="([^"]*)"/)||[])[1]||'site-footer';
 const disclosure=njk.renderString(disclosureTemplate,{disclosureLang:data.lang});
 const footer=njk.renderString(footerTemplate,{footerClass,footerInner,footerSocialLabel:en?'Denkicontrol Instagram':'電気コントロール Instagram',footerSocialAria:en?'Social media':'SNS',footerProfileNavLabel:en?'About this site':'サイト運営情報',footerProfileHref:en?"/en/profile/":"/profile/",footerProfileLabel:en?'About the operator & editorial policy':'運営者・編集方針'}).replace('</footer>',disclosure+'</footer>');
 let candidate=original.replace(headers[0][0],header).replace(oldFooter,footer);
 const addedStyle=`<style data-shell-extension="header">${headerCss}</style><style data-shell-extension="frame">${frameCss}</style>`+(home?'<style data-donation-hidden="home">.support-card{display:none!important}</style>':'')+(contactPage?`<style data-shell-extension="contact">${contactCss}</style>`:'')+(privacyPage?`<style data-shell-extension="privacy">${privacyCss}</style>`:'')+(categoryPage?`<style data-shell-extension="category">${categoryCss}</style>`:'')+(englishConsultation?`<style data-shell-extension="english-localization">${englishCss}</style>`:'');
 const addSearch=!/src=["'][^"']*site-search\.js/.test(original),addedScript=`<script data-shell-extension="header">${headerJs}</script><script data-shell-extension="offset">${offsetJs}</script>`+(addSearch?'<script src="/assets/js/site-search.js" defer data-shell-extension="search"></script>':'')+'<script src="/assets/js/site-analytics.js" defer data-site-analytics="metricool"></script>';
 candidate=candidate.replace('</head>',addedStyle+'</head>').replace('</body>',addedScript+'</body>');
 const restored=candidate.replace(addedStyle,'').replace(addedScript,'').replace(header,headers[0][0]).replace(footer,oldFooter);
 if(restored!==original)throw Error('Non-shell bytes changed '+path);
 for(const folder of ['candidate','review','before'])await mkdir(dirname(resolve(out,folder,path)),{recursive:true});
 await writeFile(resolve(out,'candidate',path),candidate);await writeFile(resolve(out,'review',path),candidate.replace(/<head\b[^>]*>/,m=>m+isolation));await writeFile(resolve(out,'before',path),original.replace(/<head\b[^>]*>/,m=>m+isolation));
 rows.push({path,sourceSha256:sha(original),candidateSha256:sha(candidate),nonShellBytesPreserved:true,footerInnerBytesPreserved:true,originalScriptsPreserved:true,searchLoaderAdded:addSearch,realCounterpart:data.counterpart,consultSelfLink:service?'current-page text':contactPage?'contact current-page text':null});
}
await writeFile(resolve(out,'preservation.json'),JSON.stringify({status:'generated-not-published',sourceCommit:process.env.GITHUB_SHA||manifest.baselineCommit,published:false,sharedHeaderSources:['.github/site-shells/ui-proposal/header.njk','.github/site-shells/ui-proposal/header.css','.github/site-shells/ui-proposal/header.js'],pages:rows},null,2));
console.log(JSON.stringify({pages:rows.length,nonShellBytesPreserved:true,published:false,out}));
