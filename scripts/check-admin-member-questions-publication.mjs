// Independent administrator page ledger; do not alter the approved article inventory.
import {readFileSync,existsSync} from 'node:fs';import {resolve} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const ledgerPath='.github/admin-publication/member-questions.json';
const expectedPage='admin/member-questions.html',modules=['admin/member-questions.mjs','admin/member-questions-nav.mjs','admin/member-support.mjs','admin/members.mjs','admin/inquiries.mjs','admin/software-audit.mjs','admin/affiliate.js','admin/member-appearance.mjs','admin/support-files.mjs'],styles=['admin/admin-shell.css','admin/members.css'];
const navigation={...Object.fromEntries(['index','inquiries','comments','articles','cases','health','search'].map(p=>['admin/'+p+'.html','admin/inquiries.mjs'])),'admin/affiliate.html':'admin/affiliate.js','admin/modelike.html':'admin/affiliate.js','admin/members.html':'admin/members.mjs','admin/software-audit.html':'admin/software-audit.mjs','admin/member-questions.html':'admin/member-questions.mjs'};
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===a.length&&b.every(x=>a.includes(x));
function require(condition,why){if(!condition)throw Error(why)}
export function verifyAdminQuestionsPublication(root,site,mapping={}){
 const ledger=JSON.parse(readFileSync(resolve(root,ledgerPath),'utf8'));
 require(ledger.version===1&&ledger.page===expectedPage&&same(ledger.exactModules,modules)&&same(ledger.styles,styles)&&same(ledger.relatedPages,['admin/members.html'])&&same(Object.keys(ledger.navBootstraps||{}),Object.keys(navigation))&&Object.entries(navigation).every(([path,module])=>ledger.navBootstraps[path]===module),'Unexpected admin questions inventory');
 const paths=[...new Set([ledger.page,...ledger.relatedPages,...Object.keys(navigation),...ledger.exactModules,...ledger.styles])];
 for(const path of paths){
  const source=readFileSync(resolve(root,path)),actual=readFileSync(resolve(site,path));require(source.length>0,'empty source '+path);
  if(modules.includes(path))require(actual.equals(source),'Admin module differs from reviewed source: '+path);
  else{
   let normal=source.toString('utf8').replace(/\r\n?/g,'\n'),converted=normal;
   for(const [old,next] of Object.entries(mapping)){
    require(/^assets\/images\//.test(old)&&/^assets\/images\//.test(next)&&!old.split('/').includes('..')&&!next.split('/').includes('..'),'Unsafe image mapping');
    converted=converted.replaceAll('/'+old,'/'+next).replaceAll(old,next);
   }
   require(actual.equals(converted===normal?source:Buffer.from(converted)),'Admin page/style changed beyond approved images: '+path);
  }
 }
 // All existing admin navigation pages must still load their already-authenticated
 // bootstrap; the login page is explicitly not in this inventory.
 for(const [path,module] of Object.entries(navigation)){
  const html=readFileSync(resolve(site,path),'utf8'),script='./'+module.slice('admin/'.length);
  require(html.includes('src="'+script+'"')||html.includes('src="'+script+'?'),'Missing questions bootstrap on '+path);
  const code=readFileSync(resolve(site,module),'utf8');require(code.includes('mountMemberQuestionsNav'),'Missing verified nav attachment on '+path);
 }
 const page=readFileSync(resolve(site,ledger.page),'utf8');
 require(/<meta\s+name=["']robots["']\s+content=["'][^"']*noindex[^"']*nofollow[^"']*["']/i.test(page),'Admin page must be noindex,nofollow');
 const membersHtml=readFileSync(resolve(site,'admin/members.html'),'utf8');require(/noindex,nofollow/.test(membersHtml)&&membersHtml.includes('id="appearance-review"')&&membersHtml.includes('src="./members.mjs?v=appearance-read-v1"'),'Member appearance page missing reviewed dialog or noindex');
 require(page.includes('src="./member-questions.mjs"')&&page.includes('href="./admin-shell.css"')&&page.includes('href="./members.css"'),'Missing admin page dependencies');
 for(const path of modules.filter(p=>p.endsWith('.mjs')||p.endsWith('.js'))){
  const source=readFileSync(resolve(site,path),'utf8');
  for(const m of source.matchAll(/(?:from\s+|import\s*\()(['"])(\.\/[^'"]+\.mjs)\1/g)){
   const dependency=resolve(site,'admin',m[2]);require(existsSync(dependency),'Required imported admin module missing: '+m[2]);
  }
 }
 require(!existsSync(resolve(site,ledgerPath)),'Private admin publication ledger must not be published');
 const sitemap=readFileSync(resolve(site,'sitemap.xml'),'utf8');require(!sitemap.includes('/admin/member-questions'),'Admin page must not appear in public sitemap');
 return {status:'passed',isolatedAdminPage:ledger.page,modules:modules.length,styles:styles.length,adminNavPages:Object.keys(navigation).length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const root=fileURLToPath(new URL('../',import.meta.url)),site=resolve(process.argv[2]);const mapping=process.argv[3]?JSON.parse(readFileSync(process.argv[3],'utf8')):{};console.log(JSON.stringify(verifyAdminQuestionsPublication(root,site,mapping)))}
