// Reversible delta for the newly reviewed menu-country controls. Never update historical
// source/candidate hashes to make an unrelated change pass. Exact current template/CSS/JS
// blocks must occur exactly once; all other bytes pass through to historical checks.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base=new URL('../.github/site-shells/ui-proposal/',import.meta.url);
const template=readFileSync(new URL('header.njk',base),'utf8');
const css=readFileSync(new URL('header.css',base),'utf8');
const js=readFileSync(new URL('header.js',base),'utf8');
const previous=JSON.parse(readFileSync(new URL('./country-header-reviewed-v1.json',import.meta.url),'utf8'));
// Pin the exact approved insertion, not a dynamic exception for arbitrary template edits.
for(const [name,content,expected] of [
 ['header.njk',template,'b6232605f115acd584c943cd8cb1f23d318a39c8a6850b1abe1c4302ca3682a8'],
 ['header.css',css,'6db1d5188f7d969fc1496eb521acdde1d131f88b53854f0b8d895717b4e806a2'],
 ['header.js',js,'de9a0f48b2e11c5aa0d1c5cf41b6cf568d62292033217212ec707559d8a7b63b'],
 ['previous header.njk',previous.template,'d5f5f47cd94d5cbd8f02dc5466f29dbe1bffac741accf12a76ca538231b552c2'],
 ['previous header.js',previous.js,'254b395887af34e7ca9becc7e9cd289cd0c452cf59a33cb27d1c38b438a52fd5']
]){
 if(createHash('sha256').update(content).digest('hex')!==expected)throw Error('Unreviewed country header source: '+name);
}

const start='    <div class="dc-country-settings">',end='    <div class="dc-language">';
function menuBlock(source){
 const i=source.indexOf(start),j=source.indexOf(end);
 if(i<0||j<=i||source.indexOf(start,i+1)>=0)throw Error('Invalid country template block');
 return source.slice(i,j);
}
const cssMarker='\n/* Country selection lives in the existing menu only.';
const jsMarker='\n  // Country preference and display language are independent.';
const ci=css.indexOf(cssMarker),ji=js.indexOf(jsMarker);
const oldji=previous.js.indexOf(jsMarker);
if(ci<0||ji<0||oldji<0||!js.trimEnd().endsWith('})();')||previous.js.slice(0,oldji)!==js.slice(0,ji))throw Error('Missing or changed country preservation markers');
const originalCSS=css.slice(0,ci),originalJS=js.slice(0,ji)+'})();';
function replaceOnce(s,from,to,label){
 if(s.split(from).length!==2)throw Error('Missing or duplicate exact country delta: '+label);
 return s.replace(from,to);
}
function renderBlock(source,lang){
 const output=menuBlock(source).replace(/{% if lang == 'ja' %}([\s\S]*?){% else %}([\s\S]*?){% endif %}/g,(_,ja,en)=>lang==='ja'?ja:en);
 if(output.includes('{%')||output.includes('{{'))throw Error('Unexpected country template expression');
 return output;
}
export function beforeCountryAdditional(path,html){
 const lang=path.startsWith('en/')?'en':'ja';
 const versions=[[template,js],[previous.template,previous.js]].filter(([source,script])=>html.split(renderBlock(source,lang)).length===2&&html.split(script).length===2);
 if(versions.length!==1)throw Error('Missing, mixed or duplicate exact reviewed country version: '+path);
 const [source,script]=versions[0];
 let normalized=replaceOnce(html,renderBlock(source,lang),'',path+' menu');
 normalized=replaceOnce(normalized,css,originalCSS,path+' css');
 normalized=replaceOnce(normalized,script,originalJS,path+' js');
 const prior=lang==='en'?'PAGE LANGUAGE':path.startsWith('columns/')&&path!=='columns/index.html'?'記事の言語':'ページの言語';
 normalized=replaceOnce(normalized,'<div class="dc-language"><p>'+(lang==='en'?'DISPLAY LANGUAGE':'表示言語')+'</p>','<div class="dc-language"><p>'+prior+'</p>',path+' language label');
 return normalized;
}
