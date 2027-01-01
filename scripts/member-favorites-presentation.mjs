// Final publish copy only, after existing member entrance/header transforms.
// Never edit reviewed article bodies, original scripts, headers, or game play pages.
import {articles} from '../.github/workers/denkicontrol-members/catalog.mjs';
export const favoriteGameIds=Object.freeze(['ponkotsu-robo','shiwake-line','volt-rush','midnight-factory']);
const articleIds=new Set(articles),gamePages=['games/index.html','en/games/index.html'];
const css='<link rel="stylesheet" href="/assets/css/member-favorites.css" data-dc-favorite-assets>';
const js='<script src="/assets/js/member-favorites.js" defer data-dc-favorite-assets></script>';
const assert=(ok,message)=>{if(!ok)throw Error(message)};
export function sitemapArticlePaths(sitemap){
 const list=[...sitemap.matchAll(/<loc>https:\/\/denkicontrol\.com\/((?:en\/)?articles\/[a-z0-9-]+\.html)<\/loc>/g)].map(x=>x[1]);
 assert(list.length>0&&new Set(list).size===list.length,'Duplicate/empty public article paths');
 for(const path of list)assert(articleIds.has(path.split('/').at(-1).slice(0,-5)),'Public article missing member catalog: '+path);
 return list;
}
const control=(id,lang)=>'<div class="dc-favorite-control" data-dc-favorite-control="'+id+'" data-favorite-language="'+lang+'"><button type="button" class="dc-favorite-button" data-dc-favorite="'+id+'" aria-pressed="false" disabled><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 8.6c0 4.3-8.8 9.8-8.8 9.8S3.2 12.9 3.2 8.6a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/></svg><span data-dc-favorite-label>'+ (lang==='en'?'Checking favorites…':'お気に入りを確認中…') +'</span></button><span class="dc-favorite-note" data-dc-favorite-note role="status" hidden></span></div>';
const canonical=(html,path)=> {
 const expected='https://denkicontrol.com/'+path.replace(/index\.html$/,'');
 const matches=[...html.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).filter(tag=>/\brel=["']canonical["']/i.test(tag));
 assert(matches.length===1&&/\bhref=["']([^"']+)["']/i.exec(matches[0])?.[1]===expected,'Unexpected canonical: '+path);
};
export function decorateFavorites(path,html,publicArticles){
 if(!publicArticles.has(path)&&!gamePages.includes(path))return html;
 canonical(html,path);
 assert(!html.includes('data-dc-favorite')&&html.split('</head>').length===2&&html.split('</body>').length===2,'Missing unique favorite anchors: '+path);
 let updated=html;
 if(publicArticles.has(path)){
  const id=path.split('/').at(-1).slice(0,-5),lang=path.startsWith('en/')?'en':'ja';
  assert(articleIds.has(id),'Unexpected article: '+path);
  const headings=[...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)];
  assert(headings.length===1,'Expected a unique article title: '+path);
  updated=html.replace(headings[0][0],headings[0][0]+control(id,lang));
 }else{
  // Japanese arcade contains the alternate English template, which is inert until locale.js selects it.
  // Add a control to both localized card instances (only four cards active in the visible DOM).
  const expect=path==='games/index.html'?2:1;
  for(const id of favoriteGameIds){
   const pattern=new RegExp('<h3\\b[^>]*id="title-'+id+'"[^>]*>[\\s\\S]*?<\\/h3>','g');
   const found=[...updated.matchAll(pattern)];
   assert(found.length===expect,'Unexpected game card scope: '+path+' '+id);
   let index=0;
   updated=updated.replace(pattern,heading=>heading+control(id,path.startsWith('en/')||index++===1?'en':'ja'));
  }
 }
 updated=updated.replace('</head>',css+'</head>').replace('</body>',js+'</body>');
 // The only permitted changes are exact controls and two separate asset references.
 let reverted=updated.replace(css,'').replace(js,'');
 for(const id of [...articleIds,...favoriteGameIds])for(const lang of ['ja','en'])reverted=reverted.replaceAll(control(id,lang),'');
 assert(reverted===html,'Favorite transform changed unrelated bytes: '+path);
 return updated;
}
export function prepareMemberFavorites(pending,sitemap,entrancesEnabled){
 if(!entrancesEnabled)return [];
 const publicArticles=new Set(sitemapArticlePaths(sitemap));
 const wanted=new Set([...publicArticles,...gamePages]);
 const seen=new Set(),updates=[];
 for(const row of pending){
  if(!wanted.has(row.path))continue;
  assert(!seen.has(row.path),'Duplicate favorite publish input: '+row.path);
  seen.add(row.path);
  updates.push({path:row.path,bytes:Buffer.from(decorateFavorites(row.path,row.bytes.toString('utf8'),publicArticles))});
 }
 assert(seen.size===wanted.size&&[...wanted].every(x=>seen.has(x)),'Incomplete public favorite publication');
 // Apply atomically to the in-memory pending list only after every expected page validated.
 for(const item of updates)pending[pending.findIndex(row=>row.path===item.path)]=item;
 return updates.map(x=>x.path);
}
