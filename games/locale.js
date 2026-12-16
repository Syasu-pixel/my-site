(()=>{
const key='denki.arcade.language',supported=['ja','en'];
function priority(langs){return langs.map(s=>String(s).toLowerCase().split('-')[0]).find(x=>supported.includes(x))||'ja'}
const auto=priority(navigator.languages?.length?navigator.languages:[navigator.language]);
let selected='auto';try{const v=localStorage.getItem(key);if(supported.includes(v))selected=v}catch{}
const url=new URL(location.href);
const explicit=url.searchParams.get('lang');
const playing=document.body.classList.contains('playing');
const sourceLang=document.documentElement.lang;
if(['ja','en','auto'].includes(explicit)){
 selected=explicit;
 url.searchParams.delete('lang');
}else if(!playing&&sourceLang==='en'&&(selected==='auto'?auto:selected)!=='en'){
 // A shared English catalogue link also works on a Japanese device.
 selected='en';
}
const lang=selected==='auto'?auto:selected;
function showCatalogue(language,choice){
 url.hash=location.hash;
 url.pathname=language==='en'?'/en/games/':'/games/';
 url.searchParams.set('lang',choice);
 location.replace(url.href);
}
if(!playing&&lang!==sourceLang){
 showCatalogue(lang,selected);
 return;
}
if(url.href!==location.href)history.replaceState(history.state,'',url);
const view=document.getElementById('view');
if(playing)window.arcadeInit={key,selected,auto,lang,ja:view.cloneNode(true),title:document.title,description:document.querySelector('meta[name="description"]').content};
document.documentElement.lang=lang;
if(playing&&lang==='en'){
 document.getElementById('view').replaceChildren(document.getElementById('en').content.cloneNode(true));
 const copy=document.getElementById('en').dataset;
 document.title=copy.title;
 document.querySelector('meta[name="description"]').content=copy.description;
}
if(playing)return;
// Carry a language supplied by a referring page into the game, even with storage blocked.
function updateLinks(){
 for(const link of view.querySelectorAll('.game-actions a')){
  const target=new URL(link.href);
  if(selected!=='auto')target.searchParams.set('lang',lang);
  else target.searchParams.delete('lang');
  link.href=target.pathname+target.search+target.hash;
 }
}
updateLinks();
for(const button of document.querySelectorAll('[data-pick]')){
 const choice=button.dataset.pick;
 if(button.tagName==='A')button.href=choice==='en'?'/en/games/':'/games/?lang=ja';
 if(button.tagName==='BUTTON')button.setAttribute('aria-pressed',String(choice===selected));
 button.addEventListener('click',e=>{e.preventDefault();try{choice==='auto'?localStorage.removeItem(key):localStorage.setItem(key,choice)}catch{}
 if(choice===selected)return;
 if(choice==='auto'?lang===auto:choice===lang){selected=choice;updateLinks();document.querySelectorAll('button[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===choice)));return}
 showCatalogue(choice==='auto'?auto:choice,choice);
 });
}
// Keep the genre when using Back or switching languages. Plain links still work without JS.
const filters=document.querySelector('.shelf-filters');
if(filters){
 const buttons=Array.from(filters.querySelectorAll('[data-filter]'));
 const games=Array.from(document.querySelectorAll('.bank [data-genre]'));
 function showGenre(){
  const tag=location.hash.slice(1);
  const genre=!filters.hidden&&games.some(g=>g.dataset.genre===tag)?tag:'all';
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===genre)));
  games.forEach(g=>g.hidden=genre!=='all'&&g.dataset.genre!==genre);
 }
 buttons.forEach(button=>button.addEventListener('click',()=>{
  const genre=button.dataset.filter;
  const next=new URL(location.href);
  next.hash=genre==='all'?'':genre;
  history.replaceState(history.state,'',next);
  showGenre();
 }));
 window.addEventListener('hashchange',showGenre);
 // On a small shelf all categories are already visible together.
 filters.hidden=document.querySelectorAll('.genre-cards .cab').length<=3;
 showGenre();
}
})();
