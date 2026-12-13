import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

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
  const home=await readFile(resolve(build,'candidate',en?'en/index.html':'index.html'),'utf8');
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
