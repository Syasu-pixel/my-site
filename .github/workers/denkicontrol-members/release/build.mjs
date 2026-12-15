import {buildAssets} from '../pilot/build-desk.mjs';
import {readFileSync} from 'node:fs';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {origin} from './service.mjs';
function change(s,from,to){
 if(!s.includes(from))throw Error('Missing source: '+from);
 return s.replaceAll(from,to);
}
export function assets(){
 const a=buildAssets(),file='/mypage/linked.mjs';
 for(const [from,to] of [
 ['https://9d381f81.denkicontrol-preview.pages.dev/','https://denkicontrol.com/'],
 ['会員規約・個人情報の取り扱い（案）','会員利用規約・個人情報の取り扱い'],
 ['Draft membership terms and privacy','Membership terms and privacy'],
 ['運営確認用','マイアカウント'],['Private preview','My account'],
 ['現在は確認用に登録された方のみご利用いただけます。','初めての方も、登録済みの方も、ご自身のメールアドレスを入力してください。'],
 ['Access is currently limited to approved testers.','Enter your email to register or sign in.'],
 ['const u=new URL(link.href);',`const u=new URL(link.href);
 if(u.origin===policyBase.slice(0,-1)||Object.values(updatePages).includes(u.href)||
   (link.closest('footer')&&['https://x.com','https://www.instagram.com'].includes(u.origin)))return;
 if(u.origin===location.origin&&!/^\\/(en\\/)?(mypage|account-check)\\//.test(u.pathname)&&!u.pathname.startsWith('//')){
  link.href=policyBase.slice(0,-1)+u.pathname+u.search+u.hash;return;
 }`]
 ])a[file]=change(a[file],from,to);
 const logo=readFileSync(new URL('../../../../assets/images/common/site-logo-dcl-48.png',import.meta.url)).toString('base64');
 const local=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
 a['/mypage/desk.css']+='\n'+local('account.css');
 a['/mypage/header.js']=a['/mypage/header.js']
  .replaceAll('マイアカウント','マイページ').replaceAll('My Account','My Page')
  .replace('ログイン中・確認版','ログイン中').replace('Signed in · Preview','Signed in').replace('Sign-in preview','Register or sign in')
  +'\n'+local('search.js');
 for(const lang of ['ja','en']){
   a[lang]=change(a[lang],'<a class="dc-brand" href="'+(lang==='ja'?'/':'/en/')+'"',
    '<a class="dc-brand" href="https://denkicontrol.com'+(lang==='ja'?'/':'/en/')+'"')
    .replace(/(<a class="dc-brand"[^>]*>)/,'$1<img src="data:image/png;base64,'+logo+'" alt="" width="46" height="46">')
    .replace('体験版は JavaScript を有効にしてお試しください。','マイページを使うには JavaScript を有効にしてください。')
    .replace('try this preview','use your account')
    .replace(/href="(\/(?:en\/)?(?:privacy-policy|games|profile|contact)\/[^"]*)"/g,'href="https://denkicontrol.com$1"');
 }
 return a;
}
export function dashboard(source){
 return change(source,'https://denkicontrol-members.syasuta0819.workers.dev/admin/members',origin+'/admin/members')
 .replace('運営者限定の先行環境','会員管理（閲覧専用）');
}
export function policy(source,lang){
 const sections=readFileSync(new URL('./'+lang+'.html',import.meta.url),'utf8');
 if(source.includes('id="member-terms"'))throw Error('already installed');
 const links=[...sections.matchAll(/id="(member-[a-z]+)"[^>]*><h2>([^<]+)<\/h2>/g)].map(([,id,title])=>'<li><a href="#'+id+'">'+title+'</a></li>').join('');
 if(!links)throw Error('missing links');
 return change(change(source,'<section class="policy-card" id="article-comments">',sections+'<section class="policy-card" id="article-comments">'),'<li><a href="#article-comments">',links+'<li><a href="#article-comments">');
}
export function entry(){
 if(process.env.DC_TRIAL_FIXTURES==='1')throw Error('fixture build disabled');
 return "import {service} from './service.mjs';\nexport default service("+JSON.stringify(assets())+");\n";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 writeFileSync(new URL('./entry.generated.mjs',import.meta.url),entry(),{flag:'wx'});
}
