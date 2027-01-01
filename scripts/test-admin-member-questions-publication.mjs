import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';import {join,dirname} from 'node:path';import {tmpdir} from 'node:os';import {verifyAdminQuestionsPublication} from './check-admin-member-questions-publication.mjs';
test('admin ledger validates exact standalone non-indexed page and module bytes, rejects missing and modified assets',t=>{
 const base=mkdtempSync(join(tmpdir(),'admin-questions-publication-')),root=join(base,'root'),site=join(base,'site');t.after(()=>rmSync(base,{recursive:true,force:true}));
 const ledger=JSON.parse(readFileSync(new URL('../.github/admin-publication/member-questions.json',import.meta.url),'utf8'));
 const put=(folder,path,bytes)=>{const f=join(folder,path);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,bytes)};
 put(root,'.github/admin-publication/member-questions.json',JSON.stringify(ledger));
 for(const path of [...new Set([ledger.page,...ledger.relatedPages,...Object.keys(ledger.navBootstraps),...ledger.exactModules,...ledger.styles])]){
  const bytes=readFileSync(new URL('../'+path,import.meta.url));put(root,path,bytes);put(site,path,bytes);
 }
 // Existing imports outside the exact admin questions dependency set remain ordinary rsync dependencies.
 for(const path of ledger.exactModules){
  for(const m of readFileSync(join(root,path),'utf8').matchAll(/(?:from\s+|import\s*\()(['"])(\.\/[^'"]+\.mjs)\1/g)){
   const dep='admin/'+m[2].slice(2);if(!ledger.exactModules.includes(dep))put(site,dep,'// existing unrelated fixture');
  }
 }
 put(site,'sitemap.xml','<urlset/>');assert.equal(verifyAdminQuestionsPublication(root,site).status,'passed');
 const module='admin/member-questions-nav.mjs',original=readFileSync(join(site,module));put(site,module,'changed');assert.throws(()=>verifyAdminQuestionsPublication(root,site),/differs/);put(site,module,original);
 rmSync(join(site,module));assert.throws(()=>verifyAdminQuestionsPublication(root,site));put(site,module,original);
 const extra='admin/support-files.mjs',extraSource=readFileSync(join(site,extra));put(site,extra,'changed');assert.throws(()=>verifyAdminQuestionsPublication(root,site),/differs/);put(site,extra,extraSource);rmSync(join(site,extra));assert.throws(()=>verifyAdminQuestionsPublication(root,site));put(site,extra,extraSource);
 const detail='admin/member-appearance.mjs',detailSource=readFileSync(join(site,detail));put(site,detail,'changed');assert.throws(()=>verifyAdminQuestionsPublication(root,site),/differs/);put(site,detail,detailSource);rmSync(join(site,detail));assert.throws(()=>verifyAdminQuestionsPublication(root,site));put(site,detail,detailSource);
 const navPage='admin/index.html',navSource=readFileSync(join(root,navPage),'utf8');put(root,navPage,navSource.replace('src="./inquiries.mjs"','src="./missing.mjs"'));put(site,navPage,navSource.replace('src="./inquiries.mjs"','src="./missing.mjs"'));assert.throws(()=>verifyAdminQuestionsPublication(root,site),/Missing questions bootstrap/);put(root,navPage,navSource);put(site,navPage,navSource);
 const page=readFileSync(join(root,ledger.page),'utf8');put(root,ledger.page,page.replace('noindex','index'));put(site,ledger.page,page.replace('noindex','index'));assert.throws(()=>verifyAdminQuestionsPublication(root,site),/noindex/);
 put(root,ledger.page,page);put(site,ledger.page,page);put(site,'sitemap.xml','<url>/admin/member-questions.html</url>');assert.throws(()=>verifyAdminQuestionsPublication(root,site),/sitemap/);
});
