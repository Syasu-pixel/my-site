// Transform a generated additional-page/arcade candidate only. Never modify article sources.
import {origin} from './service.mjs';
// Game detail indexes are reviewed public bilingual shells; never include their standalone play.html.
export const gameDetailPages=Object.freeze([
 'games/midnight-factory/index.html','games/ponkotsu-robo/index.html','games/shiwake-line/index.html','games/volt-rush/index.html'
]);
export const arcadePages=Object.freeze(['games/index.html','en/games/index.html',...gameDetailPages]);
const targets=new Set(['index.html','en/index.html',...arcadePages,'privacy-policy/index.html','en/privacy-policy/index.html']);
const legacyWithoutConsult=new Set(['en/articles/area-sensor-basic.html','en/articles/got-touch-panel-basic.html','en/articles/gxw3-add-sub-instruction-basic.html','en/articles/gxw3-mul-div-instruction-basic.html','en/articles/load-cell-basic.html','en/articles/solenoid-valve-troubleshooting-basic.html','en/articles/crimping-tools.html']);
export const isSharedEntrancePath=path=>targets.has(path)||/^(?:(?:en\/)?(?:articles|categories|columns|services)\/[a-z0-9-]+\.html|(?:en\/)?(?:profile|contact|columns)\/index\.html)$/.test(path);
const footerLink=(lang,preview=false)=>' <span class="dc-footer-member-separator" aria-hidden="true">|</span> <a class="dc-footer-member" href="'+(preview?'':origin)+(lang==='en'?'/en/mypage/':'/mypage/')+'">'+(lang==='en'?'My Page':'マイページ')+'</a>';
export function recoverMemberFooters(html,preview=false){
 return ['ja','en'].reduce((x,lang)=>x.replaceAll(footerLink(lang,preview),''),html);
}
export function entrances(path,html,desk,preview=false){
 if(!isSharedEntrancePath(path))throw Error('Unsupported member entrance');
 const expected=(path==='games/index.html'||gameDetailPages.includes(path))?['ja','en']:[path.startsWith('en/')?'en':'ja'];
 const languages=[];
 if(html.includes('data-dc-members')||!/<header class="site-header dc-shell" data-lang=/.test(html)||!/<footer\b/.test(html))throw Error('Expected generated page');
 const updated=html.replace(/<header class="site-header dc-shell" data-lang="(ja|en)">[\s\S]*?<\/header>/g,(header,lang)=>{
  languages.push(lang);
  const dest=(preview?'':origin)+(lang==='en'?'/en/mypage/':'/mypage/');
  function button(name){
   const tag=desk[lang].match(new RegExp('<a class="'+name+'" href="[^"]+">[\\s\\S]*?</a>','g'));
   if(tag?.length!==1)throw Error('Missing member control: '+lang);
   return tag[0].replace(/href="[^"]+"/,'href="'+dest+'"');
  }
  const currentConsult=/^(?:en\/)?services\/gxworks2-online-support\.html$/.test(path);
  const consult=header.match(currentConsult?/<span class="dc-consult" aria-current="page">[\s\S]*?<\/strong><\/span>/g:/<a class="dc-consult"[^>]*>[\s\S]*?<\/a>/g);
  const drawer=header.match(/<nav class="dc-drawer dc-menu-drawer"[^>]*>/g);
  const absent=legacyWithoutConsult.has(path);
  if((consult?.length||0)!==Number(!absent)||drawer?.length!==1||header.includes('class="dc-member"')||header.includes('dc-consult-menu'))throw Error('Unexpected header: '+path);
  const consultation=absent?'<a class="dc-contact dc-consult-menu" href="/en/services/gxworks2-online-support.html"><span>GX Works2</span> <strong>Online Consultation</strong></a>':
   consult[0].replace(/^<span class="dc-consult" aria-current="page">/, '<a class="dc-consult" aria-current="page" href="/'+path+'">').replace(/<\/strong><\/span>$/, '</strong></a>').replace('class="dc-consult"','class="dc-contact dc-consult-menu"').replace('</span><strong>','</span> <strong>');
  const primary=button('dc-member');
  const from=absent?'<div class="dc-actions">':consult[0];
  if(header.split(from).length!==2)throw Error('Expected one primary action anchor: '+path);
  return header.replace(from,absent?from+primary:primary).replace(drawer[0],drawer[0]+button('dc-account-menu')+consultation);
 });
 if(JSON.stringify(languages)!==JSON.stringify(expected)||updated.split('</head>').length!==2)throw Error('Unexpected language scope: '+path);
 const footerLanguages=[];
 const withFooter=updated.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/g,footer=>{
  const langMatches=[...footer.matchAll(/id="footer-accounts-(ja|en)"/g)];
  if(langMatches.length!==1||footer.includes('class="dc-footer-member"')||!/^<footer\b[^>]*class="(?:site-footer(?: dc-shared-footer)?|footer dc-shared-footer|dc-shared-footer)"/.test(footer))throw Error('Unexpected footer: '+path);
  const lang=langMatches[0][1];footerLanguages.push(lang);
  const profile=[...footer.matchAll(/<nav class="dc-footer-profile-link"[^>]*>[\s\S]*?<\/nav>/g)];
  if(profile.length!==1)throw Error('Missing single footer profile navigation: '+path);
  const nav=profile[0][0];
  if(!nav.includes('href="/'+(lang==='en'?'en/':'')+'profile/"'))throw Error('Mismatched footer language: '+path);
  return footer.replace(nav,nav.replace('</nav>',footerLink(lang,preview)+'</nav>'));
 });
 if(JSON.stringify(footerLanguages)!==JSON.stringify(expected)||recoverMemberFooters(withFooter,preview)!==updated)throw Error('Unexpected footer scope: '+path);
 const css=desk['/mypage/header.css'].split('/* Shared metrics')[0];
 if(!css.includes('.dc-member')||css.includes('</style>'))throw Error('Missing member styles');
 return withFooter.replace('</head>','<style data-dc-members>'+css+'</style></head>');
}

// Write a separate staging tree after integrated page generation.
// The output must be reviewed together with the service before enabling signups.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {assets} from './build.mjs';
export function stage(readFrom,writeTo,desk){
 const input=resolve(readFrom),out=resolve(writeTo),repo=fileURLToPath(new URL('../../../../',import.meta.url));
 if(out===input||out.startsWith(input+sep)||input.startsWith(out+sep)||out.startsWith(repo)||out+sep===repo)throw Error('Use separate staging output');
 const pages=[...targets].map(path=>{
   const original=readFileSync(resolve(input,path),'utf8');
   if(path.includes('privacy-policy/')&&!original.includes('id="member-terms"'))throw Error('Missing member terms');
   return [path,entrances(path,original,desk)];
 });
 for(const [path,html] of pages){
   const dest=resolve(out,path);
   mkdirSync(dirname(dest),{recursive:true});
   writeFileSync(dest,html,{flag:'wx'});
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4||process.env.DC_TRIAL_FIXTURES==='1')throw Error('Expected generated site directory and new output directory');
 stage(process.argv[2],process.argv[3],assets());
}
