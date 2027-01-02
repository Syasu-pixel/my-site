import {currentPurchaseCountry,amazonSearchUrl,subscribePurchaseCountry} from './country-purchase-market.mjs';

// These two direct-market tags were observed in the corresponding Associates
// Central and validated with each marketplace's official Link Checker.
// OneLink country preferences concern geographic redirection, not proof that a
// US tag is valid on a different country's direct store URL.
const directTags=Object.freeze({JP:'hirokidenki-22',US:'denkicontrol-20'});
const directHosts=Object.freeze({JP:'www.amazon.co.jp',US:'www.amazon.com'});
const approvedOrigin='https://denkicontrol.com';
// Amazon Global Earning Preferences observed 2027-01-02: US + 9 markets active.
// Two verified local tags take precedence; this is an optional alternate source only.
const oneLinkMarkets=new Set(['CA','FR','DE','IT','NL','PL','ES','SE','GB']);
export function crimpingOneLink(country,query,origin=''){
 if(!oneLinkMarkets.has(country))return null;
 // US-tagged full text search link. Amazon determines any geo-redirect, not this site.
 const link=crimpingPurchaseLink('US',query,origin);
 return link?Object.freeze({href:link.href,affiliate:link.affiliate}):null;
}

export function crimpingPurchaseLink(country,query,origin=''){
 const href=amazonSearchUrl(country,query);
 if(!href)return null;
 const url=new URL(href);
 const tag=Object.hasOwn(directTags,country)&&url.hostname===directHosts[country]?directTags[country]:null;
 // Owner-only previews and local testing are not Amazon-approved publication sites.
 const affiliate=Boolean(tag&&origin===approvedOrigin);
 if(affiliate)url.searchParams.set('tag',tag);
 return Object.freeze({href:url.href,affiliate,verifiedDirectTag:Boolean(tag)});
}
export function mountCrimpingSearch(doc=document){
 const cards=[...doc.querySelectorAll('[data-crimp-search]')];
 const origin=doc.defaultView?.location?.origin||'';
 function paint(country){
  const current=doc.querySelector('#dc-country-select');
  const label=[...(current?.options||[])].find(o=>o.value===country)?.textContent?.trim()||country;
  for(const card of cards){
   const action=card.querySelector('.dc-local-search-action'),state=card.querySelector('.dc-local-search-state');
   if(!action||!state)continue;
   const query=card.dataset.searchQuery;
   const purchase=crimpingPurchaseLink(country,query,origin);
   const alternate=crimpingOneLink(country,query,origin);
   const globalBox=card.querySelector('.dc-onelink-choice'),globalAction=card.querySelector('.dc-onelink-action'),globalState=card.querySelector('.dc-onelink-state');
   if(globalBox&&globalAction&&globalState){
    globalBox.hidden=true;globalAction.removeAttribute('href');globalAction.setAttribute('aria-disabled','true');globalAction.removeAttribute('aria-label');
    globalAction.setAttribute('rel','nofollow noopener noreferrer');globalState.textContent='';
    if(alternate){
     globalBox.hidden=false;globalAction.setAttribute('href',alternate.href);globalAction.removeAttribute('aria-disabled');
     globalAction.setAttribute('aria-label','Amazon OneLink international search for '+query+'; Amazon may redirect based on actual location');
     if(alternate.affiliate){globalAction.setAttribute('rel','sponsored nofollow noopener noreferrer');globalState.textContent='Paid link · we may earn a commission. Amazon may redirect based on your location, not your selected country.';}
     else{globalState.textContent='Preview: ordinary US search. On the main site, OneLink may redirect by your location.';}
    }
   }

   action.removeAttribute('href');action.hidden=true;action.setAttribute('aria-disabled','true');action.removeAttribute('aria-label');
   action.setAttribute('rel','nofollow noopener noreferrer');
   state.textContent='Choose your country in the menu to see a local Amazon search.';
   if(!purchase)continue;
   action.setAttribute('href',purchase.href);action.hidden=false;action.removeAttribute('aria-disabled');
   action.textContent='Find on Amazon ('+label+')';action.setAttribute('aria-label',action.textContent+': '+query);
   if(purchase.affiliate){action.setAttribute('rel','sponsored nofollow noopener noreferrer');state.textContent='Paid link · we may earn a commission. Check model and availability.';}
   else if(purchase.verifiedDirectTag){state.textContent='Verified local affiliate link for the main site · this preview uses an ordinary search.';}
   else{state.textContent='Ordinary search · local affiliate ID not yet verified.';}
  }
 }
 paint(currentPurchaseCountry({root:doc.documentElement}));
 return subscribePurchaseCountry(market=>paint(market.country),{doc});
}
if(typeof document!=='undefined')mountCrimpingSearch();
