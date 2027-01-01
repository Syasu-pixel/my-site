// Reversible delta for the newly reviewed menu-country controls. Never update historical
// source/candidate hashes to make an unrelated change pass. Exact current template/CSS/JS
// blocks must occur exactly once; all other bytes pass through to historical checks.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('../.github/site-shells/ui-proposal/',import.meta.url);
const template=readFileSync(new URL('header.njk',base),'utf8');
const css=readFileSync(new URL('header.css',base),'utf8');
const js=readFileSync(new URL('header.js',base),'utf8');
// Pin the exact approved insertion, not a dynamic exception for arbitrary template edits.
for(const [name,content,expected] of [
 ['header.njk',template,'d5f5f47cd94d5cbd8f02dc5466f29dbe1bffac741accf12a76ca538231b552c2'],
 ['header.css',css,'6db1d5188f7d969fc1496eb521acdde1d131f88b53854f0b8d895717b4e806a2'],
 ['header.js',js,'254b395887af34e7ca9becc7e9cd289cd0c452cf59a33cb27d1c38b438a52fd5']
]){
 if(createHash('sha256').update(content).digest('hex')!==expected)throw Error('Unreviewed country header source: '+name);
}

const start='    <div class="dc-country-settings">',end='    <div class="dc-language">';
const i=template.indexOf(start),j=template.indexOf(end);
if(i<0||j<=i||template.indexOf(start,i+1)>=0)throw Error('Invalid country template block');
const block=template.slice(i,j);
const cssMarker='\n/* Country selection lives in the existing menu only.';
const jsMarker='\n  // Country preference and display language are independent.';
const ci=css.indexOf(cssMarker),ji=js.indexOf(jsMarker);
if(ci<0||ji<0||!js.trimEnd().endsWith('})();'))throw Error('Missing country preservation markers');
const originalCSS=css.slice(0,ci),originalJS=js.slice(0,ji)+'})();';
function replaceOnce(s,from,to,label){
 if(s.split(from).length!==2)throw Error('Missing or duplicate exact country delta: '+label);
 return s.replace(from,to);
}
function renderBlock(lang){
 const output=block.replace(/{% if lang == 'ja' %}([\s\S]*?){% else %}([\s\S]*?){% endif %}/g,(_,ja,en)=>lang==='ja'?ja:en);
 if(output.includes('{%')||output.includes('{{'))throw Error('Unexpected country template expression');
 return output;
}
export function beforeCountryAdditional(path,html){
 const lang=path.startsWith('en/')?'en':'ja';
 let normalized=replaceOnce(html,renderBlock(lang),'',path+' menu');
 normalized=replaceOnce(normalized,css,originalCSS,path+' css');
 normalized=replaceOnce(normalized,js,originalJS,path+' js');
 const prior=lang==='en'?'PAGE LANGUAGE':path.startsWith('columns/')&&path!=='columns/index.html'?'記事の言語':'ページの言語';
 normalized=replaceOnce(normalized,'<div class="dc-language"><p>'+(lang==='en'?'DISPLAY LANGUAGE':'表示言語')+'</p>','<div class="dc-language"><p>'+prior+'</p>',path+' language label');
 return normalized;
}
