(()=>{
const key='denki.arcade.language',supported=['ja','en'];
function priority(langs){return langs.map(s=>String(s).toLowerCase().split('-')[0]).find(x=>supported.includes(x))||'ja'}
const auto=priority(navigator.languages?.length?navigator.languages:[navigator.language]);
let selected='auto';try{const v=localStorage.getItem(key);if(supported.includes(v))selected=v}catch{}
const url=new URL(location.href);const explicit=url.searchParams.get('lang');if(['ja','en','auto'].includes(explicit)){selected=explicit;url.searchParams.delete('lang');history.replaceState(null,'',url)}
const lang=selected==='auto'?auto:selected;
document.documentElement.lang=lang;
if(lang==='en'){
 document.getElementById('view').replaceChildren(document.getElementById('en').content.cloneNode(true));
 document.title='Denki Control Arcade';
 document.querySelector('meta[name="description"]').content='A collection of browser games from Denki Control Lab. The first games are on the way.';
}
for(const button of document.querySelectorAll('[data-pick]')){
 const choice=button.dataset.pick;
 if(button.tagName==='BUTTON')button.setAttribute('aria-pressed',String(choice===selected));
 button.addEventListener('click',e=>{e.preventDefault();try{choice==='auto'?localStorage.removeItem(key):localStorage.setItem(key,choice)}catch{}
 if(choice===selected)return;
 if(choice==='auto'?lang===auto:choice===lang){selected=choice;document.querySelectorAll('button[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===choice)));return}
 location.replace('?lang='+choice);
 });
}
})();
