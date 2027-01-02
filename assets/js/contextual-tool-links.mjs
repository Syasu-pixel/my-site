import {currentPurchaseCountry,amazonSearchUrl,subscribePurchaseCountry} from './country-purchase-market.mjs';
const eligible=new Set(['US','CA','GB','DE','FR','IT','ES','NL','PL','SE']);
// PREPUBLICATION: actual marketplace availability and approved fee eligibility remain unverified.
// Keep actual purchase links dormant until a separate, reviewed activation; never claim verified sales.
export function contextualToolCandidate(lang,country){
 if(lang==='ja')return Object.freeze({model:'HIOKI DT4256',market:'JP',href:amazonSearchUrl('JP','HIOKI DT4256'),redirect:false});
 if(lang==='en'&&eligible.has(country))return Object.freeze({model:'Fluke 117',market:'US',href:amazonSearchUrl('US','Fluke 117'),redirect:country!=='US'});
 return null;
}
export function mountContextualTool(doc=document){
 const card=doc.querySelector('[data-contextual-tool]');if(!card)return;
 const ja=doc.documentElement.lang==='ja',link=card.querySelector('.dc-ctx-buy'),state=card.querySelector('[data-tool-status]');
 function paint(country){
  const candidate=contextualToolCandidate(ja?'ja':'en',country);
  // No unverified affiliate URLs become clickable in the release candidate.
  link.hidden=true;link.removeAttribute('href');link.setAttribute('aria-disabled','true');
  if(candidate&&doc.defaultView?.location?.origin!=='https://denkicontrol.com'){
   link.href=candidate.href;link.hidden=false;link.removeAttribute('aria-disabled');
   link.textContent=ja?'Amazonで探す（日本）':candidate.redirect?'Find on Amazon (OneLink)':'Find on Amazon (US)';
   link.setAttribute('rel','nofollow noopener noreferrer');
   state.textContent=ja?'確認版の通常検索（紹介料なし）。在庫・入手可否は未確認です。':'Preview only · untagged search. '+(candidate.redirect?'Amazon may redirect by actual location. ':'')+'Availability and affiliate eligibility not verified.';
   return;
  }
  state.textContent=ja?'掲載例。販売状況・紹介料の対象確認後に購入リンクを表示します。':candidate?'Product information only · purchase link is pending availability and affiliate eligibility checks.':country==='JP'?'For Japanese purchase links, use the Japanese edition.':'Product information only · Amazon purchasing is not supported for this region.';
 }
 paint(ja?'JP':currentPurchaseCountry({root:doc.documentElement}));
 if(!ja)return subscribePurchaseCountry(market=>paint(market.country),{doc});
}
if(typeof document!=='undefined')mountContextualTool();
