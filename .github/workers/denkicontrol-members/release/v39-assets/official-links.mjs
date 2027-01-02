// User-facing official navigation never changes the auditor's evidence URL.
// Entries are exact manufacturer links whose product and language were checked.
export const linkKinds=['product','download','manual','release'];
const safe=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
export function officialLink(product,kind,language,auditSource){
 if(!linkKinds.includes(kind))return null;
 const lang=String(language||'').toLowerCase().startsWith('ja')?'ja':'en';
 const kindFor=l=>product?.localizedKinds?.[l]?.[kind]||product?.[kind+'_kind']||null;
 const local=safe(product?.localized?.[lang]?.[kind]);
 if(local)return {url:local,verified:true,language:lang,kind:kindFor(lang)};
 const other=lang==='ja'?'en':'ja';
 const alternative=safe(product?.localized?.[other]?.[kind]);
 const original=safe(kind==='release'?auditSource:product?.[kind]);
 if(product?.officialEnglishFallback===true&&lang==='ja'&&alternative)return {url:alternative,verified:false,language:'en',kind:kindFor('en')};
 if(lang==='ja'&&original&&original!==alternative)return {url:original,verified:false,language:null,kind:product?.[kind+'_kind']||null};
 if(alternative)return {url:alternative,verified:false,language:other,kind:kindFor(other)};
 return original?{url:original,verified:false,language:null,kind:product?.[kind+'_kind']||null}:null;
}
export function officialAllowlist(directory){
 return directory.flatMap(p=>[
  ...linkKinds.map(k=>safe(p[k])),
  ...['ja','en'].flatMap(l=>linkKinds.map(k=>safe(p.localized?.[l]?.[k])))
 ]).filter(Boolean);
}
