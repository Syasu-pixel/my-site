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

  // Country preference and display language are independent. Only a genuinely changed country
  // selects an initial language. Existing explicit language links, direct addresses, browser
  // history, and cross-tab storage events must never be corrected by the country preference.
  const countryKey='dc-country-language-v1',countryAllowed=new Set(["GLOBAL","JP","US","CA","GB","DE","FR","IT","ES","NL","PL","SE"]);
  const previousCountryAllowed=new Set(["IN","AU","MX","BR","SG","SA","BE","EG","TR","AE"]);
  const countryLanguage=value=>value==='JP'?'ja':countryAllowed.has(value)?'en':null;
  const readCountry=()=>{try{const v=localStorage.getItem(countryKey);return countryAllowed.has(v)||previousCountryAllowed.has(v)?v:null}catch{return null}};
  let memoryCountry=readCountry(),storageAvailable=true,untranslatedNotice=false;
  const currentLanguage=()=>root.lang==='ja'?'ja':'en';
  function validStaticRoute(link,lang){
    if(!link||link.getAttribute('hreflang')!==lang)return null;
    const href=link.getAttribute('href')||'';
    // Only root-relative paths from the existing generated real-counterpart data.
    if(!/^\/(?!\/)[A-Za-z0-9/_-]*(?:\.html)?$/.test(href))return null;
    if(href.split('/').some(part=>part==='.'||part==='..'))return null;
    const target=new URL(href,location.origin);
    if(target.origin!==location.origin)return null;
    if((lang==='en')!==target.pathname.startsWith('/en/'))return null;
    return target.pathname;
  }
  function renderCountry(explicit=false){
    const field=header.querySelector('#dc-country-select'),status=header.querySelector('#dc-country-status');
    if(!field||!status)return;
    const page=currentLanguage(),legacy=previousCountryAllowed.has(memoryCountry),country=countryAllowed.has(memoryCountry)?memoryCountry:'GLOBAL';
    field.value=legacy?'LEGACY':country;
    root.dataset.purchaseCountry=country;
    const detail=page==='ja'
      ?'日本とOneLink確認済み10市場に対応。国変更時は初期言語を切り替えます。表示言語は変更可能です。Amazonの移動先は実際のアクセス地域等で決まります。'
      :'Japan and 10 verified OneLink markets. A changed country selects an initial language; display language remains adjustable. Amazon destinations depend on actual location and availability.';
    status.textContent=untranslatedNotice
      ?(page==='ja'?'このページには対応する英語版がありません。現在のページを表示します。':'This page has no Japanese counterpart; the current page stays open.')+' '+detail
      :detail;
    if(country==='GLOBAL')status.textContent+=page==='ja'?' その他・未選択は商品紹介のみです。':' Other / Not selected shows product information only.';
    if(legacy)status.textContent+=page==='ja'?' 従来の設定は変更しない限り保持します。':' Your previous preference is retained until you change it.';
    if(!storageAvailable)status.textContent+=page==='ja'?' このブラウザでは保存できないため、現在のページ内だけの選択です。':' This browser blocked persistent storage; the choice is available on this page only.';
    document.dispatchEvent(new CustomEvent('dc:country-language-change',{detail:{country,displayLanguage:page,initialLanguage:countryLanguage(country),explicit}}));
    // Published purchase-reference components may observe only the selected country code.
    document.dispatchEvent(new CustomEvent('dc:purchase-market-change',{detail:{country}}));
  }
  function applyCountry(value){
    if(!countryAllowed.has(value)||value===(memoryCountry??'GLOBAL'))return;
    memoryCountry=value;untranslatedNotice=false;
    try{localStorage.setItem(countryKey,value);storageAvailable=true}catch{storageAvailable=false}
    navigateCountry(value,true);
  }
  function navigateCountry(value,explicit){
    const lang=countryLanguage(value),page=currentLanguage();
    if(lang===page){renderCountry(explicit);return;}
    const pair=header.querySelector('.dc-alternative');
    // Existing arcade language adapter changes the live game copy, never reloads its iframe.
    if(pair?.getAttribute('data-pick')===lang){
      renderCountry(explicit);
      if(window.gamePref?.select){window.gamePref.select(lang);renderCountry();return;}
      pair.click();return;
    }
    const target=validStaticRoute(pair,lang);
    untranslatedNotice=!target;
    renderCountry(explicit);
    if(target)location.assign(target);
  }
  // Delegate to persistent header, since the game player can replace localized children.
  header.addEventListener('change',event=>{if(event.target.id==='dc-country-select')applyCountry(event.target.value);});
  window.addEventListener('storage',event=>{if(event.key===countryKey||event.key===null){memoryCountry=readCountry();untranslatedNotice=false;renderCountry();}});
  document.addEventListener('dc:arcade-language-change',()=>{untranslatedNotice=false;renderCountry();});
  window.addEventListener('pageshow',()=>{const saved=readCountry();if(saved!==null)memoryCountry=saved;untranslatedNotice=false;renderCountry();});
  // Account-country sync: opt-in only; opaque scope never leaves this closure.
  // Import is lazy, on explicit read. No automatic account read on load, country change or manual language.
  let accountView=null,accountSync=null,accountBusy=false,accountEpoch=0;
  const node=id=>header.querySelector('#dc-country-account-'+id);
  const labels=()=>currentLanguage()==='ja'?{
    loading:'国設定を確認中…',ready:'アカウントの国：',unset:'未選択',saved:'アカウントに保存しました。',applied:'アカウントの国をこのブラウザに反映しました。',
    applyConfirm:'アカウントの国設定をこのブラウザに反映します。国が変わる場合、対応する初期言語に切り替わります。続けますか？',memory:'ブラウザに保存できなかったため、一時的に反映しました。',signedOut:'ログイン後、もう一度確認してください。',setup:'マイページの初期設定を完了してください。',
    reauth:'最近のログイン確認が必要です。マイページへ再ログインしてから確認してください。',changed:'アカウント設定が変わりました。もう一度確認してください。',
    unsupported:'従来の設定は現在の販売対象外です。ブラウザの設定はそのままです。',unavailable:'確認できませんでした。ブラウザの国設定はそのままです。',confirm:'現在選択中の国をアカウントに保存しますか？'
  }:{
    loading:'Checking account country…',ready:'Account country: ',unset:'Not selected',saved:'Saved to account.',applied:'Applied account country to this browser.',
    applyConfirm:'Use the account country in this browser? If the country changes, the matching initial language will be selected.',memory:'Applied for this page only because browser storage was unavailable.',signedOut:'Sign in, then check again.',setup:'Complete My Page setup first.',
    reauth:'Sign in again to confirm before retrying.',changed:'Account settings changed. Check again.',
    unsupported:'The previous account preference is not a supported market. Your browser preference is unchanged.',unavailable:'Unable to check. Your browser country is unchanged.',confirm:'Save the current country to your account?'
  };
  function accountName(code){
    if(code===null)return labels().unset;
    if(previousCountryAllowed.has(code))return code+(currentLanguage()==='ja'?'（従来設定・対象外）':' (previous, unsupported)');
    const select=header.querySelector('#dc-country-select');
    return [...(select?.options||[])].find(o=>o.value===code)?.textContent?.trim()||code;
  }
  function accountPaint(message='',link=false){
    const status=node('status'),actions=node('actions'),read=node('read'),apply=node('apply'),save=node('save'),memberLink=node('link');
    if(!status||!actions||!read||!apply||!save||!memberLink)return;
    status.textContent=message;status.hidden=!message;
    read.disabled=accountBusy;
    const ready=accountView?.state==='ready';
    actions.hidden=!ready;
    apply.hidden=!ready||!countryAllowed.has(accountView.country);
    save.hidden=!ready||!accountView.canSave||!countryAllowed.has(memoryCountry)||memoryCountry===accountView.country;
    apply.disabled=accountBusy;save.disabled=accountBusy;
    memberLink.hidden=!link;
  }
  function discardAccountView(){accountEpoch++;accountView=null;accountBusy=false;accountPaint();}
  function accountResult(result){
    const text=labels();accountView=null;
    if(result?.state==='ready'){
      accountView=result;
      accountPaint(text.ready+accountName(result.country)+(result.canSave?'':' '+text.reauth),!result.canSave);
    }else if(result?.state==='signed-out')accountPaint(text.signedOut,true);
    else if(result?.state==='setup')accountPaint(text.setup,true);
    else if(result?.state==='reauth')accountPaint(text.reauth,true);
    else if(result?.state==='changed')accountPaint(text.changed);
    else accountPaint(text.unavailable);
  }
  const loadAccountSync=async()=>{if(!accountSync){const m=await import('/assets/js/member-country-sync.mjs');accountSync=m.memberCountrySync();}return accountSync;};
  async function readAccount(){
    if(accountBusy)return;
    const epoch=++accountEpoch;accountView=null;accountBusy=true;accountPaint(labels().loading);
    let result;
    try{const sync=await loadAccountSync();result=await sync.read(true)}catch{}
    if(epoch!==accountEpoch)return;
    accountBusy=false;accountResult(result);
  }
  async function saveAccount(){
    if(accountBusy||!accountView||!accountView.canSave||!countryAllowed.has(memoryCountry)||memoryCountry===accountView.country)return;
    const country=memoryCountry,view=accountView;
    if(!window.confirm(labels().confirm))return;
    const epoch=++accountEpoch;accountBusy=true;accountPaint(labels().loading);
    let result;try{result=await accountSync.save({view,country,confirmed:true})}catch{}
    if(epoch!==accountEpoch)return;
    accountBusy=false;accountView=null;
    if(result?.state==='ready'&&result.country===country)accountPaint(labels().saved);
    else accountResult(result);
  }
  function applyAccount(){
    if(accountBusy||!accountView||!countryAllowed.has(accountView.country))return;
    const previous=memoryCountry??'GLOBAL';
    if(accountView.country!==previous&&!window.confirm(labels().applyConfirm))return;
    let result;try{result=accountSync.apply({view:accountView,confirmed:true})}catch{}
    accountEpoch++;accountView=null;
    if(result?.state==='applied'||result?.state==='memory'){
      accountPaint(result.state==='applied'?labels().applied:labels().memory);
      // Only this explicit initiating action may switch language, once, and only on a new country.
      if(result.country!==previous)navigateCountry(result.country,false);
    }else accountPaint(labels().unavailable);
  }
  header.addEventListener('click',event=>{
    const id=event.target.closest?.('button')?.id;
    if(id==='dc-country-account-read')readAccount();
    else if(id==='dc-country-account-apply')applyAccount();
    else if(id==='dc-country-account-save')saveAccount();
  });
  document.addEventListener('dc:account-country-sync',event=>{
    const {country,persisted}=event.detail||{};
    if(!countryAllowed.has(country))return;
    memoryCountry=country;storageAvailable=persisted===true;untranslatedNotice=false;
    renderCountry(false); // explicit sync changes region, not display language.
  });
  document.addEventListener('dc:country-language-change',event=>{
    if(event.detail?.explicit)discardAccountView();
  });
  window.addEventListener('storage',event=>{if(event.key===countryKey||event.key===null)discardAccountView();});
  header.addEventListener('toggle',event=>{if(event.target?.id==='dc-country-account-disclosure'&&!event.target.open)discardAccountView();},true);
  window.addEventListener('pageshow',discardAccountView);
  document.addEventListener('dc:arcade-language-change',discardAccountView);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)discardAccountView();});
  renderCountry();
})();
