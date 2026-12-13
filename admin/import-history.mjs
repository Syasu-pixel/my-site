// Private normalized preview only. Integer plot units = hundredths of JPY.
const vendors={
 amazon:{name:'Amazon',metric:'紹介料合計（ボーナス除外）',source:'Amazon 紹介料レポート（全ID）',color:'#c16a00'},
 rakuten:{name:'楽天',metric:'成果報酬',source:'楽天市場／全て（期間別成果）',color:'#c33760'},
 yahoo:{name:'Yahoo!',metric:'成果報酬',source:'Yahoo!ショッピング アフィリエイト分析',color:'#1973ad'}
};
const minor=new Intl.NumberFormat('ja-JP',{style:'currency',currency:'JPY',minimumFractionDigits:0,maximumFractionDigits:2});
const jp={format:v=>minor.format(v/100)};
const time=new Intl.DateTimeFormat('ja-JP',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tokyo'});
const dayMS=86400000;
function dateKey(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x}
const rowID=d=>[d.provider,d.day,d.kind].join(':');
export function model(input,n=7,kind='estimate'){
 if(![7,30].includes(n)||!['estimate','final'].includes(kind)||!dateKey(input?.to)||!Array.isArray(input?.days)||input.days.length>360)throw new TypeError('Invalid report envelope');
 const last=Date.parse(input.to),dates=Array.from({length:n},(_,i)=>new Date(last-(n-1-i)*dayMS).toISOString().slice(0,10)),first=dates[0],valid=new Map(),ambiguous=new Set();
 for(const r of input.days){
  if(!r||typeof r.provider!=='string'||!Object.hasOwn(vendors,r.provider)||r.kind!==kind||!dateKey(r.day)||r.day<first||r.day>input.to||!dateKey(r.from)||!dateKey(r.to)||r.from>r.day||r.to<r.day||!Number.isSafeInteger(r.yen)||Math.abs(r.yen)>999_999_999_999||!Number.isSafeInteger(r.seen)||r.seen<=0||r.seen>=8640000000000000)continue;
  const key=rowID(r),previous=valid.get(key);
  if(!previous||r.seen>previous.seen){valid.set(key,r);ambiguous.delete(key)}
  else if(r.seen===previous.seen&&['yen','from','to'].some(k=>previous[k]!==r[k]))ambiguous.add(key);
 }
 for(const key of ambiguous)valid.delete(key);
 const records=dates.flatMap(day=>Object.keys(vendors).map(provider=>({day,provider,record:valid.get(rowID({day,provider,kind}))??null})));
 const known=records.flatMap(x=>x.record?[x.record.yen]:[]);
 return {dates,records,n,kind,min:Math.min(0,...known),max:Math.max(0,...known),some:known.length>0};
}
function element(doc,parent,name,text,attrs={}){
 const el=doc.createElement(name);
 if(text!==null)el.textContent=text;
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 parent.append(el);return el;
}
function plot(doc,parent,m){
 if(!m.some){element(doc,parent,'p',m.kind==='final'?'日別の確定額は取得していません。':'この区分のデータはまだありません。');return}
 const range=element(doc,parent,'div',null,{class:'aff-history-axis'});
 element(doc,range,'span','上端 '+jp.format(m.max));element(doc,range,'span','下端 '+jp.format(m.min));
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');parent.append(svg);
 svg.setAttribute('viewBox','0 0 640 172');svg.setAttribute('role','img');
 svg.setAttribute('aria-label','取得済み日だけの3社の日別報酬。数値・取得日は下の詳細表に記載。');
 const make=(name,attrs)=>{const e=doc.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e};
 const x=i=>20+i*600/(m.n-1),y=v=>m.max===m.min?86:12+(m.max-v)*140/(m.max-m.min);
 make('line',{x1:20,x2:620,y1:y(0),y2:y(0),stroke:'currentColor','stroke-opacity':'.35','stroke-dasharray':'5 4'});
 for(const [provider,v] of Object.entries(vendors)){
  let prev=null;
  for(const [i,r] of m.records.filter(r=>r.provider===provider).entries()){
   if(!r.record){prev=null;continue}
   const pt=[x(i),y(r.record.yen)];
   if(prev)make('line',{x1:prev[0],y1:prev[1],x2:pt[0],y2:pt[1],stroke:v.color,'stroke-width':3});
   make('circle',{cx:pt[0],cy:pt[1],r:4,fill:v.color});prev=pt;
  }
 }
 const axis=element(doc,parent,'div',null,{class:'aff-history-axis'});
 for(const i of [0,Math.floor(m.n/2),m.n-1])element(doc,axis,'span',m.dates[i].slice(5).replace('-','/'));
}
export function mountAffiliateHistory(root,daily=false){
 const doc=root.ownerDocument;let last=null,n=7,kind='estimate';
 root.classList.add('aff-history');
 function render(){
  root.replaceChildren();
  if(!last){root.hidden=true;return}
  let m;try{m=model(last,n,kind)}catch{last=null;root.hidden=true;return}
  root.hidden=false;
  element(doc,root,'h2',daily?'日別報酬':'試算 ｜ 日別報酬',{id:'dry-run-title'});
  root.setAttribute('aria-labelledby','dry-run-title');
  element(doc,root,'p',daily?'日本時間の昨日までの表示日で集計。各社の取得済み分だけを別々に合計します。未取得は0円ではありません。当サイト単独の金額ではありません。Amazonは紹介料レポートの全ID（日本時間、オンサイトの扱いは未確認）。楽天は楽天市場のみです。発生日の表記どおりで時間帯は未確認です。Yahoo!は集計範囲が未確認のため登録を停止しています。':'入力した最新の対象日までの試算です。月次精算・入金額・サイト別の内訳は含みません。未取得は0円ではありません。');
  const controls=element(doc,root,'div',null,{class:'aff-history-options'});
  function buttons(title,options,value,set){
   const group=element(doc,controls,'div',null,{role:'group','aria-label':title});
   for(const [val,label] of options){
    const b=element(doc,group,'button',label,{type:'button','aria-pressed':String(value===val),'data-option':String(val)});
    b.onclick=()=>{set(val);render();root.querySelector('[data-option="'+val+'"]')?.focus()};
   }
  }
  buttons('表示期間',[[7,'7日'],[30,'30日']],n,v=>n=v);
  buttons('報酬の区分',[['estimate','速報'],['final','日別確定']],kind,v=>kind=v);
  element(doc,root,'p',m.dates[0]+' ～ '+m.dates.at(-1)+'（レポート表示日）');
  if(kind==='estimate')element(doc,root,'p','速報は後から変わることがあります。');
  const legend=element(doc,root,'ul',null,{class:'aff-history-legend','aria-label':'凡例と取得件数'});
  for(const [provider,v] of Object.entries(vendors)){
   const rows=m.records.filter(x=>x.provider===provider&&x.record);
   const li=element(doc,legend,'li',v.name+' '+(rows.length?jp.format(rows.reduce((s,x)=>s+x.record.yen,0)):'未取得')+'（'+rows.length+'/'+n+'日）');
   li.style.setProperty('--series',v.color);
  }
  plot(doc,root,m);
  if(!m.some&&kind==='final')return;
  const details=element(doc,root,'details',null,{class:'aff-history-detail'});details.open=true;element(doc,details,'summary','対象日別の詳細表');
  const t=element(doc,details,'table',null,{role:'table'});element(doc,t,'caption','公式レポートの日付別の詳細（確認時刻は日本時間）');
  const h=element(doc,element(doc,t,'thead',null,{role:'rowgroup'}),'tr',null,{role:'row'});
  const fields=['対象日・会社','出典・指標','報酬',daily?'対象期間（日別）':'公式レポート期間','確認時刻'];
  for(const f of fields)element(doc,h,'th',f,{scope:'col',role:'columnheader'});
  const body=element(doc,t,'tbody',null,{role:'rowgroup'});
  for(const x of [...m.records].sort((a,b)=>b.day.localeCompare(a.day))){
   const v=vendors[x.provider],r=x.record,tr=element(doc,body,'tr',null,{role:'row'});
   element(doc,tr,'th',x.day+' '+v.name,{scope:'row',role:'rowheader','data-field':fields[0]});
   const cells=[v.source+'／'+v.metric,r?jp.format(r.yen):'未取得',r?r.from+' ～ '+r.to:'—',r?time.format(new Date(r.seen))+(r.rechecked===true?'（再確認）':''):'—'];
   cells.forEach((value,i)=>element(doc,tr,'td',value,{role:'cell','data-field':fields[i+1]}));
  }
 }
 root.hidden=true;
 return Object.freeze({view(snapshot){last=snapshot;render()},clear(){last=null;n=7;kind='estimate';render()}});
}
