export const historyRevision='fees26b-scope-20261213';
// Private normalized preview only. Integer plot units = hundredths of JPY.
const vendors={
 amazon:{name:'Amazon',metric:'紹介料合計（ボーナス除外）',source:'Amazon.co.jp 選択中のストア／全トラッキングID',symbol:'■',line:'破線',dash:'9 5',zone:null,note:'別のオンサイト用ストアは含みません。日本時間は更新時刻の表示です。集計日界は未確認です。'},
 rakuten:{name:'楽天市場',metric:'成果報酬',source:'楽天市場／全て（期間別成果）',symbol:'●',line:'実線',dash:'none',zone:null,note:'発生日の時間帯は未確認です。'},
 yahoo:{name:'Yahoo!',metric:'成果報酬',source:'Yahoo!ショッピング 分析・日別（サイト絞り込み表示なし）',symbol:'▲',line:'点線',dash:'2 4',zone:null,note:'全サイト合計か、また日付の区切りが何時かは未確認です。'}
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
export function summarize(m){
 const groups=Object.entries(vendors).map(([provider,v])=>{
  const rows=m.records.filter(r=>r.provider===provider);
  const known=rows.filter(r=>r.record);
  return {provider,v,rows,count:known.length,total:known.length?known.reduce((s,x)=>s+x.record.yen,0):null,
   coverage:known.map(x=>x.day).join(','),zone:v.zone};
 });
 const used=groups.filter(g=>g.count);
 const sameDates=used.every(g=>g.coverage===used[0].coverage);
 const sameZone=used.every(g=>g.zone&&g.zone===used[0].zone);
 const combined=used.length===1||(used.length>1&&sameDates&&sameZone);
 return {groups,count:used.length,total:combined?used.reduce((s,g)=>s+g.total,0):null,
  days:combined?used[0].count:0,sameDates,sameZone};
}
function plot(doc,parent,m,summary){
 const stage=m.kind==='estimate'?'速報':'日別確定';
 const tile=element(doc,parent,'div',null,{class:'fee-total'});
 const title=summary.count===0?'3社の合計':summary.total===null?'会社別の小計（合算保留）':
  (summary.count===3?'3社の合計':'取得済み'+summary.count+'社の合計');
 element(doc,tile,'div',stage+' ｜ '+title,{class:'fee-title'});
 if(summary.total!==null){
  element(doc,tile,'div',jp.format(summary.total),{class:'fee-sum'});
  element(doc,tile,'div',summary.days+' / '+m.n+'日分'+(summary.days<m.n?' ・ 未取得の日は除外':'')+(summary.count<3?' ・ 未取得の会社は除外':''));
 }else if(!summary.count){
  element(doc,tile,'div','未取得',{class:'fee-sum'});
  element(doc,tile,'div',m.kind==='final'?'日別の確定額は取得していません。':'この期間の記録はありません。');
 }else{
  const why=[!summary.sameDates?'取得した日付に差があります。':'',!summary.sameZone?'各社の集計時間帯が一致するか未確認です。':''];
  element(doc,tile,'div',why.join('')+'会社間の合計は表示しません。');
 }
 const legend=element(doc,parent,'ul',null,{class:'fee-series','aria-label':'会社別の小計・記録日数・凡例'});
 for(const {provider,v,count,total} of summary.groups){
  const li=element(doc,legend,'li',null,{'data-vendor':provider});
  element(doc,li,'div',v.symbol+' '+v.name,{class:'fee-label'});
  element(doc,li,'div',count?jp.format(total):'未取得',{class:'fee-value'});
  element(doc,li,'small',count+' / '+m.n+'日 ・ '+v.line);
 }
 if(!m.some)return;
 element(doc,parent,'h3','日別の推移（'+stage+'）');
 element(doc,parent,'p','公式レポートの表示日で比較します。未取得日は線をつなぎません。同じ日付でも集計時刻が異なることがあります。');
 const range=element(doc,parent,'div',null,{class:'aff-history-axis'});
 element(doc,range,'span','上端 '+jp.format(m.max));element(doc,range,'span','下端 '+jp.format(m.min));
 const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');parent.append(svg);
 svg.setAttribute('viewBox','0 0 640 224');svg.setAttribute('role','img');
 svg.setAttribute('aria-label',stage+'の日別報酬。'+summary.groups.map(g=>g.v.name+' '+g.count+'日').join('、')+'。数値は下の会社別表に記載。');
 const make=(name,attrs)=>{const e=doc.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e};
 const x=i=>20+i*600/(m.n-1),y=v=>m.max===m.min?112:12+(m.max-v)*200/(m.max-m.min);
 make('line',{x1:20,x2:620,y1:y(0),y2:y(0),stroke:'currentColor','stroke-opacity':'.45','stroke-dasharray':'5 4'});
 for(const {provider,v,rows,count} of summary.groups){
  if(!count)continue;
  let prev=null;
  for(const [i,r] of rows.entries()){
   if(!r.record){prev=null;continue}
   const a=x(i),b=y(r.record.yen);
   const attrs={'data-vendor':provider,stroke:'currentColor','stroke-width':3,'vector-effect':'non-scaling-stroke'};
   if(prev)make('line',{...attrs,x1:prev[0],y1:prev[1],x2:a,y2:b,'stroke-dasharray':v.dash});
   const mark={'data-vendor':provider,fill:'currentColor'};
   if(provider==='rakuten')make('circle',{...mark,cx:a,cy:b,r:5});
   else if(provider==='amazon')make('rect',{...mark,x:a-7,y:b-7,width:14,height:14});
   else make('path',{...mark,d:'M'+a+' '+(b-5)+'l5 10h-10Z'});
   prev=[a,b];
  }
 }
 const axis=element(doc,parent,'div',null,{class:'aff-history-axis'});
 for(const i of [0,Math.floor(m.n/2),m.n-1])element(doc,axis,'span',m.dates[i].slice(5).replace('-','/'));
}
function tables(doc,parent,m,summary){
 element(doc,parent,'h3','会社別の明細');
 element(doc,parent,'p','確認日時は日本時間です。未取得と0円は区別しています。');
 const grid=element(doc,parent,'div',null,{class:'fee-tables'});
 for(const {provider,v,rows} of summary.groups){
  const box=element(doc,grid,'div',null,{'data-vendor':provider});
  element(doc,box,'h4',v.symbol+' '+v.name,{class:'fee-label'});
  element(doc,box,'p',v.source+' ／ '+v.metric+'。'+v.note);
  const t=element(doc,box,'table',null,{role:'table'});
  element(doc,t,'caption',v.name+' ｜ '+(m.kind==='estimate'?'速報':'日別確定')+'（'+m.n+'日）');
  const h=element(doc,element(doc,t,'thead',null,{role:'rowgroup'}),'tr',null,{role:'row'});
  const fields=['表示日','報酬','確認日時'];
  for(const f of fields)element(doc,h,'th',f,{scope:'col',role:'columnheader'});
  const body=element(doc,t,'tbody',null,{role:'rowgroup'});
  for(const x of [...rows].reverse()){
   const r=x.record,tr=element(doc,body,'tr',null,{role:'row'});
   element(doc,tr,'th',x.day,{scope:'row',role:'rowheader'});
   const cells=[r?jp.format(r.yen):'未取得',r?time.format(new Date(r.seen)):'—'];
   cells.forEach((value,i)=>element(doc,tr,'td',value,{role:'cell','data-field':fields[i+1]}));
  }
 }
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
  const summary=summarize(m);
  plot(doc,root,m,summary);
  element(doc,root,'p','日本時間の昨日までのレポート表示日が対象です。当サイト単独の金額や入金額ではありません。');
  tables(doc,root,m,summary);
 }
 root.hidden=true;
 return Object.freeze({view(snapshot){last=snapshot;render()},clear(){last=null;n=7;kind='estimate';render()}});
}
