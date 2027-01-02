// Public region preference only. Never derive account identity, eligibility, or residence from this value.
export const storedCountries=Object.freeze([
 ['GLOBAL','その他・未選択','Other / Not selected'],['JP','日本','Japan'],['US','アメリカ','United States'],
 ['IN','インド','India'],['CA','カナダ','Canada'],['GB','イギリス','United Kingdom'],
 ['DE','ドイツ','Germany'],['FR','フランス','France'],['IT','イタリア','Italy'],['ES','スペイン','Spain'],
 ['AU','オーストラリア','Australia'],['MX','メキシコ','Mexico'],['BR','ブラジル','Brazil'],['NL','オランダ','Netherlands'],
 ['SG','シンガポール','Singapore'],['SA','サウジアラビア','Saudi Arabia'],['PL','ポーランド','Poland'],
 ['SE','スウェーデン','Sweden'],['BE','ベルギー','Belgium'],['EG','エジプト','Egypt'],['TR','トルコ','Türkiye'],
 ['AE','アラブ首長国連邦','United Arab Emirates']
].map(Object.freeze));
// New selections: Japan and the 10 confirmed OneLink markets only.
const marketCodes=new Set(['GLOBAL','JP','US','CA','GB','DE','FR','IT','ES','NL','PL','SE']);
export const countries=Object.freeze(storedCountries.filter(row=>marketCodes.has(row[0])));
export const validCountry=v=>typeof v==='string'&&storedCountries.some(x=>x[0]===v);
export const selectableCountry=v=>typeof v==='string'&&marketCodes.has(v);
export const countrySelection=v=>v===undefined||v===null?'GLOBAL':selectableCountry(v)?v:'LEGACY';
export const countryLabel=v=>storedCountries.find(x=>x[0]===v)?.slice(1)??['以前の設定','Previous preference'];
export const countryOrDefault=v=>validCountry(v)?v:'GLOBAL';
export const suggestedLanguage=v=>countryOrDefault(v)==='JP'?'ja':'en';
