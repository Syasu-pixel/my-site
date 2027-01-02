import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {decorateFavorites,prepareMemberFavorites,sitemapArticlePaths,favoriteGameIds} from './member-favorites-presentation.mjs';
import {articles} from '../.github/workers/denkicontrol-members/catalog.mjs';import {v39Assets} from '../.github/workers/denkicontrol-members/release/v39-build.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),sitemap=read('sitemap.xml'),paths=sitemapArticlePaths(sitemap),publicPaths=new Set(paths);
test('all JA and EN public article canonical IDs exactly match member catalog; excluded three paused episodes are absent',()=>{
 const ja=paths.filter(p=>!p.startsWith('en/')),en=paths.filter(p=>p.startsWith('en/'));assert(ja.length>=180);assert(en.length>=111);assert.equal(paths.length,ja.length+en.length);
 assert.deepEqual(new Set(ja.map(x=>x.split('/').at(-1).slice(0,-5))),new Set(articles));
 assert(ja.includes('articles/torque-screwdriver-comparison.html'));assert(!paths.some(x=>x.includes('plc-drilling-line-design-project')));
 const assets=v39Assets(),data=vm.runInNewContext(assets['/mypage/data.js']+';deskData');
 assert.equal(data.articles.length,articles.length);assert.equal(new Set(data.articles.map(a=>a[0])).size,articles.length);
 assert.equal(data.articles.filter(a=>a[4]).length,en.length);
 assert.deepEqual(new Set(data.articles.filter(a=>a[4]).map(a=>a[0])),new Set(en.map(a=>a.split('/').at(-1).slice(0,-5))));
 const crimp=data.articles.find(a=>a[0]==='crimping-tools');assert.equal(crimp[4],true);assert.equal(crimp[2],"Choosing a Crimping Tool | Match the Terminal Model, Wire and Specified Tool");
 const torque=data.articles.find(a=>a[0]==='torque-screwdriver-comparison');assert.equal(torque[4],false);
 const tm=JSON.parse(assets['/mypage/favorite-thumbs.mjs'].replace(/^export const favoriteThumbs=/,'').trim().replace(/;$/,''));assert.notEqual(tm.ja['crimping-tools'],tm.en['crimping-tools']);const enCrimp=Buffer.from(assets[tm.en['crimping-tools']],'base64');assert.equal(enCrimp.subarray(0,4).toString(),'RIFF');assert.equal(enCrimp.subarray(8,12).toString(),'WEBP');assert.equal(tm.ja['torque-screwdriver-comparison'],tm.en['torque-screwdriver-comparison']);const webp=Buffer.from(assets[tm.ja['torque-screwdriver-comparison']],'base64');assert.equal(webp.subarray(0,4).toString(),'RIFF');assert.equal(webp.subarray(8,12).toString(),'WEBP');
});
test('actual JA/EN article title and exact torque title each receive one action only after h1; game list actual cards only and both locale templates',()=>{
 for(const p of ['articles/plc-basic.html','en/articles/plc-basic.html','articles/torque-screwdriver-comparison.html','en/articles/crimping-tools.html']){
  const after=decorateFavorites(p,read(p),publicPaths);
  assert.equal((after.match(/data-dc-favorite="/g)||[]).length,1);
  assert.match(after,/<\/h1><div class="dc-favorite-control"/);assert.equal((after.match(/data-dc-favorite-assets/g)||[]).length,2);
 }
 for(const p of ['games/index.html','en/games/index.html']){
  const after=decorateFavorites(p,read(p),publicPaths);
  for(const id of favoriteGameIds)assert.equal((after.match(new RegExp('data-dc-favorite="'+id+'"','g'))||[]).length,p==='games/index.html'?2:1);
  assert.equal((after.match(/data-favorite-language="ja"/g)||[]).length,p==='games/index.html'?4:0);
  assert.equal((after.match(/data-favorite-language="en"/g)||[]).length,4);
 }
 for(const p of ['games/volt-rush/index.html','games/volt-rush/play.html','articles/plc-drilling-line-design-project-01.html','index.html','columns/sample.html'])assert.equal(decorateFavorites(p,'<h1>unchanged</h1>',publicPaths),'<h1>unchanged</h1>');
});
test('complete-scope preflight is atomic and refuses wrong canonical, duplicate markers and missing pages',()=>{
 const sample=p=>({path:p,bytes:Buffer.from('<html><head><link href="https://denkicontrol.com/'+p+'" rel="canonical"></head><body><h1>Sample</h1></body></html>')});
 const pending=paths.map(sample);
 for(const p of ['games/index.html','en/games/index.html'])pending.push({path:p,bytes:Buffer.from(read(p))});
 const other={path:'games/volt-rush/play.html',bytes:Buffer.from('unchanged')};pending.push(other);
 assert.equal(prepareMemberFavorites(pending,sitemap,false).length,0);
 const incomplete=pending.slice(1),original=incomplete[0].bytes;
 assert.throws(()=>prepareMemberFavorites(incomplete,sitemap,true),/Incomplete public favorite publication/);assert.equal(incomplete[0].bytes,original);
 assert.throws(()=>decorateFavorites('articles/plc-basic.html',read('articles/plc-basic.html').replace('/articles/plc-basic.html','/articles/other.html'),publicPaths),/canonical/);
 assert.equal(prepareMemberFavorites(pending,sitemap,true).length,paths.length+2);assert.equal(pending.at(-1),other);
 assert.throws(()=>prepareMemberFavorites(pending,sitemap,true),/anchors/);
});
