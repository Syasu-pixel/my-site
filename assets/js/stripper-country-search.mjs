import {currentPurchaseCountry,amazonSearchUrl,subscribePurchaseCountry} from './country-purchase-market.mjs';

// Only the ten markets observed in the owner's US Global Earning Preferences
// on 2027-01-02. Japanese articles retain their existing Japanese store links.
// Amazon decides if and where OneLink redirects, not the selected country.
const oneLinkMarkets=new Set(['US','CA','FR','DE','IT','NL','PL','ES','SE','GB']);
const approvedOrigin='https://denkicontrol.com';
export function stripperPurchaseLink(country,query,origin=''){
 if(!oneLinkMarkets.has(country))return null;
 const href=amazonSearchUrl('US',query);
 if(!href)return null;
 const url=new URL(href);
 const affiliate=origin===approvedOrigin;
 if(affiliate)url.searchParams.set('tag','denkicontrol-20');
 return Object.freeze({href:url.href,affiliate,redirect:country!=='US'});
}
export function mountStripperSearch(doc=document){
 const cards=[...doc.querySelectorAll('[data-stripper-search]')];
 const origin=doc.defaultView?.location?.origin||'';
 function paint(country){
  for(const card of cards){
   const action=card.querySelector('.dc-local-search-action'),state=card.querySelector('.dc-local-search-state');
   if(!action||!state)continue;
   const query=card.dataset.searchQuery;
   const purchase=stripperPurchaseLink(country,query,origin);
   action.removeAttribute('href');action.hidden=true;action.setAttribute('aria-disabled','true');action.removeAttribute('aria-label');
   action.setAttribute('rel','nofollow noopener noreferrer');
   state.textContent=country==='JP'?'For Japanese purchase links, use the Japanese edition.':'Product information only · Amazon shopping links are not available for this region. Choose a supported country in the menu.';
   if(!purchase)continue;
   action.setAttribute('href',purchase.href);action.hidden=false;action.removeAttribute('aria-disabled');
   action.textContent=purchase.redirect?'Find on Amazon (OneLink)':'Find on Amazon (US)';
   action.setAttribute('aria-label',action.textContent+': '+query);
   if(purchase.affiliate)action.setAttribute('rel','sponsored nofollow noopener noreferrer');
   const disclosure=purchase.affiliate?'Paid link · we may earn a commission. ':'Preview · untagged search. ';
   state.textContent=disclosure+(purchase.redirect?'Amazon may redirect based on your actual location, not the selected country. ':'')+'Check exact model and availability.';
  }
 }
 paint(currentPurchaseCountry({root:doc.documentElement}));
 return subscribePurchaseCountry(market=>paint(market.country),{doc});
}
if(typeof document!=='undefined')mountStripperSearch();
