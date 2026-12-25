// Run with Node 24. Generates a separate, self-contained asset manifest next to this file.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const pinned='854cb4d88fc2552751efbf31b853164c0ccaa764';
const file=name=>readFileSync(new URL(name,import.meta.url));
function asset(name){
 if(process.env.DC_TRIAL_FIXTURES==='1')return file('../snapshot/'+name);
 const path=name==='ja.html'?'mypage/index.html':name==='en.html'?'en/mypage/index.html':'mypage/'+name;
 return execFileSync('git',['show',pinned+':'+path],{cwd:new URL('.',import.meta.url),maxBuffer:16*1024*1024});
}
export function buildAssets(assetReader=asset){
 const assets={};
 for(const name of ['desk.css','header.css','data.js','engineers.webp'])
   assets['/mypage/'+name]=assetReader(name).toString(name.endsWith('.webp')?'base64':'utf8');
 for(const name of ['catalog.mjs','member-desk.mjs'])assets['/'+name]=file('../'+name).toString();
 assets['/mypage/desk.css']+='\n@media(max-width:560px) and (max-height:650px){#desk .signup .lead{aspect-ratio:auto;min-height:70px;padding:10px 16px}#desk .signup .lead img{object-position:50% 32%}#desk .signup .lead:after{background:linear-gradient(90deg,#05244fdf,#05244f88)}#desk .signup .formbox{padding:12px 16px}}';
 const client=file('linked.mjs').toString();
 if(!client.includes('const trial=null;')||/localCode|localLink|fake-only/.test(client))throw Error('local mail dependency');
 assets['/mypage/linked.mjs']=client;
 const header=assetReader('header.js').toString()
   .replace(/ const key=[\s\S]*? function ask\(/,' function isActive(){return !!window.dcPreviewAccount?.active()}\n function ask(')
   .replace(/     const profile=account\(\);[\s\S]*?location.assign\(.*?;/,'')
   .replaceAll('体験版','確認版').replaceAll('登録・ログイン体験','登録・ログイン');
 if(header.includes('sessionStorage')||!header.includes('window.dcAskSignout'))throw Error('header mismatch');
 assets['/mypage/header.js']=header;
 for(const lang of ['ja','en']){
   const html=assetReader(lang+'.html').toString()
     .replace('<script src="/assets/js/site-search.js" defer></script>','')
     .replace('<script src="/mypage/desk.js"></script>','<script type="module" src="/mypage/linked.mjs"></script>')
     .replace(/<img [^>]*site-logo-dcl.png[^>]*>/g,'')
     .replace(/<title>[^<]*<\/title>/,lang==='ja'?'<title>マイアカウント｜電気コントロール</title>':'<title>My Account | Denki Control</title>')
     .replace(/<script(?=[ >])/g,'<script nonce="__DC_NONCE__"');
   if(!html.includes('/mypage/linked.mjs')||html.includes('/mypage/desk.js')||!html.includes('id="desk"'))throw Error('layout mismatch');
   assets[lang]=html;
 }
 return assets;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const entry="import {withDesk} from './desk-worker.mjs';\nexport default withDesk("+JSON.stringify(buildAssets())+");\n";
 writeFileSync(new URL('desk-entry.generated.mjs',import.meta.url),entry,{flag:'wx'});
}
