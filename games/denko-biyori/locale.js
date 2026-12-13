"use strict";
// Keep original strings with the live UI, so changing language preserves open
// cards, timer positions and unsubmitted choices without reloading the game.
let locale='ja',languageChoice='auto';
function detectLanguage(){
 try{
  if(window.parent!==window){locale=parent.gamePref.current();languageChoice=parent.gamePref.mode();return}
 }catch{}
 locale=navigator.language.toLowerCase().startsWith('ja')?'ja':'en';
}
detectLanguage();
document.documentElement.lang=locale;
const jaSource=new WeakMap();
function replaceCopy(node,field,value,set){
 let source=jaSource.get(node);
 if(!source){source=new Map();jaSource.set(node,source)}
 let saved=source.get(field);
 if(!saved||value!==saved.out){
  const original=value,english=field==='text'&&node.parentElement?.id==='name'?enName(original):enText(original);
  saved={original,english};source.set(field,saved)
 }
 const out=locale==='en'?saved.english:saved.original;
 saved.out=out;
 if(out!==value)set(out);
}
function convertTree(root){
 if(!root.isConnected)return;
 if(root.nodeType===3){
  const p=root.parentElement;
  if(!p||p.closest('script,style,svg,.jpOnly,.enOnly,[data-language]')||(!jaSource.has(root)&&!/[ぁ-ヿ一-龯？]|BGM (?:ON|OFF)/.test(root.nodeValue)))return;
  replaceCopy(root,'text',root.nodeValue,t=>root.nodeValue=t);return;
 }
 if(root.nodeType!==1||root.matches('style,script,svg,.jpOnly,.enOnly'))return;
 for(const k of ['alt','aria-label','title']){
   const v=root.getAttribute(k);
   if(v)replaceCopy(root,k,v,t=>root.setAttribute(k,t))
 }
 if(root.tagName==='INPUT'&&root.id==='rename'&&root.value===root.defaultValue){
   const generated=root.defaultValue==='あおい'||root.getAttribute('data-default-aoi')==='yes';
   if(generated){root.dataset.defaultAoi='yes';root.defaultValue=root.value=locale==='en'?'Aoi':'あおい'}
 }
 for(const n of root.childNodes)convertTree(n)
}
function markLocale(){
 document.documentElement.lang=locale;
 document.title=locale==='en'?'Spark Days | Denki Control Lab':'電工びより｜電気コントロール';
 for(const b of document.querySelectorAll('[data-language]')){
   const on=b.dataset.language===languageChoice;
   b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))
 }
 convertTree(document.body);
}
function chooseLocale(mode){
 if(parent!==window){parent.postMessage({type:'denko-select',value:mode},location.origin);return}
 languageChoice=mode;
 if(mode==='auto')detectLanguage();else locale=mode;
 markLocale();
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='denko-locale')return;
 detectLanguage();markLocale();
});
const copyObserver=new MutationObserver(changes=>{
 for(const change of changes){
   if(change.type==='childList'){
    for(const n of change.addedNodes)convertTree(n)
   }else convertTree(change.target)
 }
});
copyObserver.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','alt']});
markLocale();
