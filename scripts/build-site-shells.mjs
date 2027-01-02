import { readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import Eleventy from '@11ty/eleventy';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const sourceDir = '.github/site-shells';
const sha256 = buffer => createHash('sha256').update(buffer).digest('hex');
function articlePath(base,path) {
  if(typeof path!=='string'||!/^(en\/)?articles\/[a-z0-9-]+\.html$/.test(path))throw Error(`Invalid article URL: ${path}`);
  return resolve(base,path);
}
export function replaceShells(original,header,footer) {
  const matches={};
  for(const tag of ['header','footer']){
    const found=[...original.matchAll(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`,'g'))];
    if(found.length!==1||!new RegExp(`class=["'][^"']*\\bsite-${tag}\\b`).test(found[0][0]))throw Error(`Expected one site ${tag}`);
    matches[tag]=found[0];
  }
  if(matches.header.index>=matches.footer.index)throw Error('Footer precedes header');
  for(const [tag,value]of [['header',header],['footer',footer]]){
    if(typeof value!=='string'||!value.startsWith(`<${tag}`)||!value.endsWith(`</${tag}>`)||(value.match(new RegExp(`<${tag}\\b`,'g'))||[]).length!==1||/\{%|\{\{/.test(value))throw Error(`Invalid rendered ${tag}`);
  }
  return original.slice(0,matches.header.index)+header+original.slice(matches.header.index+matches.header[0].length,matches.footer.index)+footer+original.slice(matches.footer.index+matches.footer[0].length);
}
export async function renderShells(base=root){
  base=await realpath(base);const input=resolve(base,sourceDir);
  const manifest=JSON.parse(await readFile(resolve(input,'manifest.json'),'utf8'));
  if(!['pilot','all-articles'].includes(manifest.scope)||!Array.isArray(manifest.pages)||!manifest.pages.length)throw Error('Invalid scope/manifest');
  const targets=new Map();
  for(const page of manifest.pages){
    const path=articlePath(base,page.output);
    if(targets.has(page.output))throw Error('Duplicate output URL');
    if(!/^[a-z0-9-]+\.html$/.test(page.articleFile)||page.articleFile!==page.output.split('/').at(-1))throw Error('Invalid articleFile');
    for(const name of [page.headerTemplate,page.footerTemplate]){
      if(typeof name!=='string'||!/^components\/[a-z0-9-]+\.njk$/.test(name))throw Error('Invalid component reference');
      if(!(await realpath(resolve(input,name))).startsWith(input+sep))throw Error('Component escapes source directory');
    }
    if(!(await realpath(path)).startsWith(base+sep))throw Error('Article escapes repository');
    targets.set(page.output,await readFile(path));
  }
  if(manifest.scope==='all-articles'){
    const articles=[];
    for(const dir of ['articles','en/articles'])for(const entry of await readdir(resolve(base,dir),{withFileTypes:true})){
      if(entry.name.endsWith('.html')){if(!entry.isFile())throw Error('Article cannot be symlink/directory');articles.push(`${dir}/${entry.name}`);}
    }
    if(articles.length!==targets.size||articles.some(p=>!targets.has(p)))throw Error('Article inventory and manifest differ; register each new article explicitly');
  }
  const eleventy=new Eleventy(input,resolve(input,'.render-output'),{configPath:resolve(input,'eleventy.config.cjs'),quietMode:true});
  const rendered=await eleventy.toJSON();const results=new Map();
  for(const result of rendered){
    const shell=JSON.parse(result.content);
    if(!targets.has(shell.output)||results.has(shell.output))throw Error('Unexpected or duplicate rendered URL');
    results.set(shell.output,Buffer.from(replaceShells(targets.get(shell.output).toString('utf8'),shell.header,shell.footer)));
  }
  if(results.size!==targets.size)throw Error('Missing rendered shell');
  return {results,manifest};
}
export async function buildShells({check=false,verifyBaseline=false,base=root}={}){
  const {results,manifest}=await renderShells(base);const stale=[];
  const contextualPaths=['articles/dc24v-power-troubleshooting-basic.html','en/articles/dc24v-power-troubleshooting-basic.html'];
  const needsContextual=verifyBaseline&&contextualPaths.some(path=>results.has(path));
  const contextual=needsContextual?JSON.parse(await readFile(resolve(base,'.github/article-components/contextual-card-review.json'),'utf8')):{};
  if(needsContextual&&JSON.stringify(Object.keys(contextual).sort())!==JSON.stringify(contextualPaths))throw Error('Unexpected contextual-card review scope');
  for(const [path,content]of results){
    if(!(await readFile(articlePath(base,path))).equals(content))stale.push(path);
    if(verifyBaseline){
      const baseline=manifest.pages.find(p=>p.output===path).baselineSha256;
      // A site-wide profile-link addition is approved for review, not a baseline promotion.
      // Remove exactly one expected footer-only link and require byte-for-byte baseline identity.
      let html=content.toString('utf8');
      // For precisely two pending contextual-card candidates, reverse the
      // reviewed delta before the existing immutable historic-shell check.
      const proof=contextual[path];
      if(proof){
        const source=await readFile(articlePath(base,path));
        const head='<link rel="stylesheet" href="/assets/css/contextual-tool-card.css">\n<script type="module" src="/assets/js/contextual-tool-links.mjs"></script>\n';
        const cards=[...html.matchAll(/\n<div role="group" class="dc-ctx-tool"[\s\S]*?<\/div><\/div>\n/g)].map(m=>m[0]);
        if(sha256(source)!==proof.after||html.split(head).length!==2||cards.length!==1||sha256(Buffer.from(cards[0]))!==proof.card)throw Error('Unexpected contextual review: '+path);
        const oldSource=source.toString('utf8').replace(head,'').replace(cards[0],'');
        if(sha256(Buffer.from(oldSource))!==proof.before)throw Error('Contextual review does not restore source: '+path);
        html=html.replace(head,'').replace(cards[0],'');
      }
      const label=path.startsWith('en/')?'About the operator &amp; editorial policy':'運営者・編集方針';
      const nav='<nav class="dc-footer-profile-link" aria-label="'+(path.startsWith('en/')?'About this site':'サイト運営情報')+'"><a href="/profile/">'+label+'</a></nav>';
      const footer=html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/g)||[];
      const valid=footer.length===1&&footer[0].split(nav).length===2&&html.split(nav).length===2;
      if(!valid||sha256(Buffer.from(html.replace(nav,'')))!==baseline)throw Error(`Migration changes baseline HTML beyond approved footer link: ${path}`);
    }
  }
  // Validate the entire plan before writing. CI and publishing use check mode.
  if(check&&stale.length)throw Error(`Generated header/footer is stale. Edit shared components, then run pnpm build:shells:\n${stale.join('\n')}`);
  if(!check)for(const path of stale)await writeFile(articlePath(base,path),results.get(path));
  return {pages:results.size,changed:stale};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  if(args.some(a=>!['--check','--verify-baseline'].includes(a)))throw Error('Usage: build-site-shells.mjs [--check] [--verify-baseline]');
  console.log(await buildShells({check:args.includes('--check'),verifyBaseline:args.includes('--verify-baseline')}));
}
