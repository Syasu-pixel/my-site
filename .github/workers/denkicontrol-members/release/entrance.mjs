// Transform a generated additional-page/arcade candidate only. Never modify article sources.
import {origin} from './service.mjs';
const targets=new Set(['index.html','en/index.html','games/index.html','en/games/index.html','privacy-policy/index.html','en/privacy-policy/index.html']);
export function entrances(path,html,desk,preview=false){
 if(!targets.has(path))throw Error('Unsupported member entrance');
 const expected=path==='games/index.html'?['ja','en']:[path.startsWith('en/')?'en':'ja'];
 const languages=[];
 if(html.includes('data-dc-members')||!html.includes('dc-shared-footer'))throw Error('Expected generated page');
 const updated=html.replace(/<header class="site-header dc-shell" data-lang="(ja|en)">[\s\S]*?<\/header>/g,(header,lang)=>{
  languages.push(lang);
  const dest=(preview?'':origin)+(lang==='en'?'/en/mypage/':'/mypage/');
  function button(name){
   const tag=desk[lang].match(new RegExp('<a class="'+name+'" href="[^"]+">[\\s\\S]*?</a>','g'));
   if(tag?.length!==1)throw Error('Missing member control: '+lang);
   return tag[0].replace(/href="[^"]+"/,'href="'+dest+'"');
  }
  const consult=header.match(/<a class="dc-consult"[^>]*>[\s\S]*?<\/a>/g);
  const drawer=header.match(/<nav class="dc-drawer dc-menu-drawer"[^>]*>/g);
  if(consult?.length!==1||drawer?.length!==1||header.includes('class="dc-member"'))throw Error('Unexpected header: '+path);
  return header.replace(consult[0],button('dc-member')).replace(drawer[0],drawer[0]+button('dc-account-menu')+
    consult[0].replace('class="dc-consult"','class="dc-contact dc-consult-menu"').replace('</span><strong>','</span> <strong>'));
 });
 if(JSON.stringify(languages)!==JSON.stringify(expected)||updated.split('</head>').length!==2)throw Error('Unexpected language scope: '+path);
 const css=desk['/mypage/header.css'].split('/* Shared metrics')[0];
 if(!css.includes('.dc-member')||css.includes('</style>'))throw Error('Missing member styles');
 return updated.replace('</head>','<style data-dc-members>'+css+'</style></head>');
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
