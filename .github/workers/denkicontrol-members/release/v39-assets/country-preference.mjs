// Public region preference only. Never derive account identity, eligibility, or residence from this value.
export const countries=Object.freeze([
 ['GLOBAL','その他・未選択','Other / Not selected'],['JP','日本','Japan'],['US','アメリカ','United States'],
 ['IN','インド','India'],['CA','カナダ','Canada'],['GB','イギリス','United Kingdom'],
 ['DE','ドイツ','Germany'],['FR','フランス','France'],['IT','イタリア','Italy'],['ES','スペイン','Spain'],
 ['AU','オーストラリア','Australia'],['MX','メキシコ','Mexico'],['BR','ブラジル','Brazil'],['NL','オランダ','Netherlands'],
 ['SG','シンガポール','Singapore'],['SA','サウジアラビア','Saudi Arabia'],['PL','ポーランド','Poland'],
 ['SE','スウェーデン','Sweden'],['BE','ベルギー','Belgium'],['EG','エジプト','Egypt'],['TR','トルコ','Türkiye'],
 ['AE','アラブ首長国連邦','United Arab Emirates']
].map(Object.freeze));
export const validCountry=v=>typeof v==='string'&&countries.some(x=>x[0]===v);
export const countryOrDefault=v=>validCountry(v)?v:'GLOBAL';
export const suggestedLanguage=v=>countryOrDefault(v)==='JP'?'ja':'en';
