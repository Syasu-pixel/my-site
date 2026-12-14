// Review only. Run after scripts/build-additional-shells.mjs, passing its
// "candidate" directory. Do not overwrite the actual homepage build inputs.
// Both layouts use the same rendered ui-proposal/header.njk, frame, footer,
// search, header behavior and offset script from the normal site generator.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2];
if(!dir)throw Error('Expected directory of generated candidate pages');
const get=(path)=>read(path,'utf8');
const part=(s,re)=>{
 const matches=s.match(new RegExp(re.source,'gs'));
 assert.equal(matches?.length,1,String(re)); return matches[0];
};
const header=/<header class="site-header dc-shell".*?<\/header>/;
const init=/<script data-dc-theme-init>.*?<\/script>/;
const memberStyle='<link rel="stylesheet" href="/mypage/header.css">';
const memberScript='<script defer src="/mypage/header.js"></script>';
const person='<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v2Z"/></svg>';
for(const en of [false,true]){
 const lang=en?'en':'ja',prefix=en?'en/':'',target='/'+prefix+'mypage/',alt=en?'/':'/en/';
 const src=get(resolve(dir,prefix+'index.html')),label=en?'My Page':'マイページ';
 const raw=part(src,header);
 const head=part(raw,init);
 const consult=part(raw,/<a class="dc-consult".*?<\/a>/);
 const shared=raw.replace('  '+head+'\n','')
   .replace(consult,'<a class="dc-member" href="'+target+'">'+person+'<strong>'+label+'</strong></a>')
   .replace('<a class="arc-nav pocket-nav"', '<a class="dc-account-menu" href="'+target+'">'+person+'<span><strong>'+label+'</strong><small>'+(en?'Register or sign in':'新規登録・ログイン')+'</small></span><span aria-hidden="true">›</span></a><a class="arc-nav pocket-nav"')
   .replaceAll('data-arcade href="/games/"','data-arcade href="/'+prefix+'games/?lang='+lang+'"');
 assert(shared.includes('class="dc-account-menu"') && shared.includes('class="dc-alternative" href="'+alt+'"'));
 const pageHeader=(other)=>shared.replace('class="dc-alternative" href="'+alt+'"','class="dc-alternative" href="'+other+'"');
 const home=src.replace(raw,shared).replace('</head>',head+'\n'+memberStyle+'\n</head>')
   .replace('class="arc-door" href="/games/"','class="arc-door" href="/'+prefix+'games/?lang='+lang+'"')
   .replace('</body>',memberScript+'\n</body>');
 const css=['header','frame',...(en?['english-localization']:[])].map(id=>part(src,new RegExp('<style data-shell-extension="'+id+'">.*?</style>'))).join('\n');
 const js=['header','offset'].map(id=>part(src,new RegExp('<script data-shell-extension="'+id+'">.*?</script>'))).join('\n');
 const footer=part(src,/<footer class="site-footer dc-shared-footer">.*?<\/footer>/)
  .replaceAll('href="./','href="/'+prefix).replace('href="../"','href="/"');
 const desk=`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#f3f7fc">
<title>${en?'My Page Preview | Denki Control':'マイページ体験版｜電気コントロール'}</title>
${head}
<script>
(() => {
 const l=new URLSearchParams(location.search).get('lang');
 if((l==='ja'||l==='en')&&document.documentElement.lang!==l)
   location.replace((l==='en'?'/en/mypage/':'/mypage/')+location.search+location.hash);
})();
</script>
${css}
<link href="/mypage/desk.css" rel="stylesheet">
${memberStyle}
</head>
<body>
${pageHeader(alt+'mypage/')}
<main id="desk"><noscript>${en?'Please enable JavaScript to try this preview.':'体験版は JavaScript を有効にしてお試しください。'}</noscript></main>
${footer}
<div id="toast" role="status" aria-live="polite"></div>
${js}
<script src="/assets/js/site-search.js" defer></script>
<script src="/mypage/data.js"></script>
<script src="/mypage/desk.js"></script>
${memberScript}
</body>
</html>
`;
 assert.equal(part(home,header),part(desk,header).replace(alt+'mypage/" lang=',alt+'" lang='));
 for(const out of [home,desk]){
   for(const match of [init,/<footer\b.*?<\/footer>/,/<header\b.*?<\/header>/,/<script [^>]*src="[^"]*site-search\.js"[^>]*>/])part(out,match);
   assert(!out.includes('class="dc-consult"'));
 }
 write(prefix+'mypage-home.html',home);
 write(prefix+'mypage/index.html',desk);
 console.log(lang+' · common header, theme, footer and search verified');
}
