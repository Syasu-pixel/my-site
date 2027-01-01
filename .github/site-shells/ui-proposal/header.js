(() => {
  const header=document.querySelector('.dc-shell');if(!header)return;
  const root=document.documentElement,themeButton=document.getElementById('dc-theme-toggle'),themeKey='dc-theme',explicitKey='dc-theme-explicit-v2';
  const themeMeta=document.querySelector('meta[name="theme-color"]'),lightThemeColor=themeMeta?.getAttribute('content')||null;
  const systemQuery=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
  const hasExplicitTheme=()=>{try{return localStorage.getItem(explicitKey)==='1';}catch{return false;}};
  const readSavedTheme=()=>{try{if(!hasExplicitTheme())return null;const value=localStorage.getItem(themeKey);return value==='dark'||value==='light'?value:null;}catch{return null;}};
  const preferenceObject=()=>{try{return navigator.preferences?.colorScheme||null;}catch{return null;}};
  const readSystemTheme=()=>{try{const value=preferenceObject()?.value;if(value==='dark'||value==='light')return value;}catch{}return systemQuery?.matches?'dark':'light';};
  const resolveTheme=()=>readSavedTheme()??readSystemTheme();
  const applyTheme=(theme,persist=false)=>{
    const dark=theme==='dark';root.dataset.dcTheme=dark?'dark':'light';
    if(themeButton)themeButton.setAttribute('aria-checked',String(dark));
    if(themeMeta){if(dark)themeMeta.setAttribute('content','#0d1621');else if(lightThemeColor)themeMeta.setAttribute('content',lightThemeColor);else themeMeta.removeAttribute('content');}
    if(persist)try{localStorage.setItem(themeKey,dark?'dark':'light');localStorage.setItem(explicitKey,'1');}catch{}
  };
  applyTheme(resolveTheme(),false);
  themeButton?.addEventListener('click',()=>applyTheme(root.dataset.dcTheme==='dark'?'light':'dark',true));
  const followSystem=()=>{if(!readSavedTheme())applyTheme(readSystemTheme(),false);};
  if(systemQuery?.addEventListener)systemQuery.addEventListener('change',followSystem);else systemQuery?.addListener?.(followSystem);
  try{preferenceObject()?.addEventListener?.('change',followSystem);}catch{}
  window.addEventListener('storage',event=>{if(event.key===themeKey||event.key===explicitKey)applyTheme(resolveTheme(),false);});
  const pairs=['search','menu'].map(name=>({button:document.getElementById(`dc-${name}-toggle`),panel:document.getElementById(`dc-${name}-drawer`),name}));
  function close(pair,focus=false){pair.button.setAttribute('aria-expanded','false');pair.panel.hidden=true;if(focus)pair.button.focus();}
  for(const pair of pairs)pair.button.addEventListener('click',()=>{const open=pair.panel.hidden;pairs.forEach(p=>close(p));if(open){pair.panel.hidden=false;pair.button.setAttribute('aria-expanded','true');if(pair.name==='search')setTimeout(()=>{if(!pair.panel.hidden)document.getElementById('site-search-input').focus();},0);}});
  document.addEventListener('click',event=>{if(!header.contains(event.target))pairs.forEach(p=>close(p));});
  header.addEventListener('keydown',event=>{if(event.key==='Escape'){const open=pairs.find(p=>!p.panel.hidden);if(open){event.preventDefault();close(open,true);}}});

  // Shopping market is independent from language, with no inferred country or navigation.
  const marketSelect=header.querySelector('#dc-market-select');
  if(marketSelect){
    const key='dc-purchase-market-v1',allowed=new Set(Array.from(marketSelect.options,option=>option.value));
    const normalize=value=>allowed.has(value)?value:'GLOBAL';
    const get=()=>{try{return normalize(localStorage.getItem(key))}catch{return 'GLOBAL'}};
    const set=(value,persist=false)=>{
      const country=normalize(value);marketSelect.value=country;
      if(persist)try{localStorage.setItem(key,country)}catch{}
      document.dispatchEvent(new CustomEvent('dc:purchase-market-change',{detail:{country}}));
    };
    set(get());marketSelect.addEventListener('change',()=>set(marketSelect.value,true));
    window.addEventListener('storage',event=>{if(event.key===key||event.key===null)set(get())});
  }
})();