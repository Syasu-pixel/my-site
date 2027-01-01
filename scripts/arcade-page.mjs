import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {beforeShoppingMarket} from './shopping-market-reversible.mjs';

// The two <main> elements in games/index.html are the only catalogue inputs.
// Refresh only marked common slots: node scripts/arcade-page.mjs BUILD/additional-shells --write
const build=resolve(process.argv[2]), target=new URL('../games/index.html',import.meta.url);
const source=await readFile(target,'utf8');
let page=source;
function slot(name,content) {
  const start='<!-- shell:'+name+' -->', end='<!-- /shell:'+name+' -->';
  assert.equal(page.split(start).length,2);
  assert.equal(page.split(end).length,2);
  assert.ok(page.indexOf(start)<page.indexOf(end));
  page=page.slice(0,page.indexOf(start)+start.length)+'\n'+content+'\n'+page.slice(page.indexOf(end));
}
function one(source,regex){
  const matches=source.match(regex);
  assert.equal(matches?.length,1,String(regex));
  return matches[0];
}
for(const lang of ['ja','en']){
  const en=lang==='en',other=en?'ja':'en';
  // Game catalogue and play pages have no purchasing context; preserve their accepted shells.
  const homePath=en?'en/index.html':'index.html';
  const home=beforeShoppingMarket(homePath,await readFile(resolve(build,'candidate',homePath),'utf8')); 
  let header=one(home,/<header\b[^>]*>[\s\S]*?<\/header>/g);
  const init=one(header,/<script data-dc-theme-init>[\s\S]*?<\/script>/g);
  if(!en){
    slot('style',[init,...['header','frame'].map(n=>one(home,new RegExp('<style data-shell-extension="'+n+'">[\\s\\S]*?</style>','g')))].join('\n'));
    slot('behavior',['header','offset'].map(n=>one(home,new RegExp('<script data-shell-extension="'+n+'">[\\s\\S]*?</script>','g'))).join('\n'));
  }
  header=header.replace(init,'').replace(/class="dc-alternative" href="(?:\/en\/|\/)"/,'class="dc-alternative" data-pick="'+other+'" href="?lang='+other+'"')
    .replaceAll('data-arcade href="/games/"','data-arcade href="#games" aria-current="page"');
  assert.ok(header.includes('data-pick="'+other+'"'));
  slot('head-'+lang,header);
  const footer=one(home,/<footer\b[^>]*>[\s\S]*?<\/footer>/g);
  // Preserve each English footer destination after moving from /en/ to /games/.
  slot('foot-'+lang,en?footer.replaceAll('href="./','href="/en/').replaceAll('href="../"','href="/"'):footer);
}
if(process.argv[3]==='--write')await writeFile(target,page);
else assert.ok(source===page,'Refresh games/index.html common shell slots with --write');


// Game pages use the same generated header, footer and theme as the arcade.
// Keep this list tied to real catalogue links, with no effect on game-specific copy.
const gamePages=new Set([...page.matchAll(/class="launch" href="(\/games\/[a-z0-9-]+\/)"/g)].map(m=>m[1]));
const catalogue=page;
for(const path of gamePages){
  const file=new URL('..'+path+'index.html',import.meta.url);
  const original=await readFile(file,'utf8');
  page=original;
  for(const [,name,body] of catalogue.matchAll(/<!-- shell:([a-z-]+) -->\n([\s\S]*?)\n<!-- \/shell:\1 -->/g)){
    slot(name,body.replaceAll('data-arcade href="#games" aria-current="page"','data-arcade href="/games/"'));
  }
  if(process.argv[3]==='--write')await writeFile(file,page);
  else assert.equal(page===original,true,'Refresh common shell slots on '+path);
}

// Generate an English document for link previews from the same catalogue.
// Social crawlers can read its title, image and description without running JS.
const englishFile=new URL('../en/games/index.html',import.meta.url);
const english=catalogue.match(/<template id="en" data-title="([^"]+)" data-description="([^"]+)">\n([\s\S]*?)\n<\/template>/);
assert.ok(english,'Missing English arcade catalogue');
const [,title,description,content]=english;
const englishUrl='https://denkicontrol.com/en/games/';
const image='https://denkicontrol-arcade-ogp.hushed-ridge-8788.chatgpt.site/art/game-center-ogp-en.jpg';
const alt='Denki Control Arcade. Two technicians play at an arcade console in a factory with a parcel, a key and a wrench.';
const metadata={
  description,'og:description':description,'twitter:description':description,
  'og:title':title,'twitter:title':title,'og:url':englishUrl,
  'og:locale':'en_US','og:locale:alternate':'ja_JP',
  'og:image':image,'twitter:image':image,'og:image:alt':alt,'twitter:image:alt':alt
};
const doc=catalogue.replace('<html lang="ja">','<html lang="en">')
 .replace(/<title>[^<]+<\/title>/,()=>'<title>'+title+'</title>')
 .replace(/<link rel="canonical" href="[^"]+">/,'<link rel="canonical" href="'+englishUrl+'">')
 .replace(/<meta (property|name)="([^"]+)" content="[^"]*">/g,(tag,attr,key)=>
   Object.hasOwn(metadata,key)?'<meta '+attr+'="'+key+'" content="'+metadata[key]+'">':tag)
 .replace(/<div id="view">[\s\S]*?<\/template>/,()=>'<div id="view">\n'+content+'\n</div>')
 .replace('data-pick="ja" href="?lang=ja"','data-pick="ja" href="/games/?lang=ja"')
 .replace(/[ \t]+$/gm,'');
if(process.argv[3]==='--write')await writeFile(englishFile,doc);
else assert.ok((await readFile(englishFile,'utf8'))===doc,'Refresh en/games/index.html with --write');
