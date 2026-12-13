import * as adapter from './daily.mjs?rev=fees26b-scope-20261213';
import * as input from './daily-input.mjs?rev=fees26b-scope-20261213';
import * as historyUI from './import-history.mjs?rev=fees26b-scope-20261213';
const release=Object.freeze({ui:'fees26b-scope-20261213',adapter:adapter.adapterRevision,
 input:input.inputRevision,history:historyUI.historyRevision});
const complete=Object.values(release).every(x=>x===release.ui);
const compatible=p=>p==='rakuten'||complete;
const names={amazon:'Amazon',rakuten:'楽天',yahoo:'Yahoo!ショッピング'};
const metrics={amazon:'Amazon.co.jp 選択中のストア／全トラッキングID。初回と同じストアの日付別「紹介料合計」のみ。別のオンサイト用ストア・売上・イベント・ボーナス・非表示の金額は含めません。更新時刻は日本時間ですが、日付の区切りは未確認です。',rakuten:'楽天市場のみ。期間別成果レポートの日別「成果報酬」。「楽天市場」／「全て」で再表示し、選択を確認後に、発生日をそのまま使います。日付の時間帯は未確認です。最大12時間の反映遅れがあります。',yahoo:'Yahoo!ショッピング 分析・日別（サイト絞り込み表示なし）。分析→詳細「日付」「成果報酬」のみ。全サイトの合計かは未確認です。日付の区切りは未確認です。'};
const jp=new Intl.NumberFormat('ja-JP',{style:'currency',currency:'JPY',minimumFractionDigits:0,maximumFractionDigits:2});
const jst=()=>new Date(Date.now()+32400000).toISOString().slice(0,16);
export function mountDaily(root,client,active,revalidate){
 const api=adapter.bindDaily(client,active,revalidate,Date.now,release);
 root.className='aff-history aff-import';root.hidden=false;
 const add=(parent,name,s='',attrs={})=>{
  const el=document.createElement(name);el.textContent=s;parent.append(el);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
 };
 const status=add(root,'p','本人限定の保存先を確認しています…',{role:'status',id:'state'});
 const graph=add(root,'div','',{id:'daily-chart'});
 const chart=historyUI.mountAffiliateHistory(graph,true);
 const reload=add(root,'button','更新（保存済みの集計を再読込）',{type:'button',id:'reload'});
 const form=add(root,'section','',{hidden:'',class:'aff-import'});
 add(form,'h3','公式レポートから日別の速報を記録');
 add(form,'p','注文番号や個人情報は入力しないでください。報酬額だけを転記します。日本時間の昨日まで30日間、1社ずつ。未取得の日は行ごと省略します。');
 const grid=add(form,'div','',{class:'imp-fields'});
 const provider=add(add(grid,'label','公式レポート'),'select','',{id:'source'});
 for(const [key,name] of Object.entries(names))add(provider,'option',name,{value:key});
 const when=add(add(grid,'label','確認日時（日本時間）'),'input','',{type:'datetime-local',autocomplete:'off',id:'checked'});
 const hint=add(form,'p','',{id:'metric'});
 const rows=add(add(form,'label','対象日と報酬額（円）を1行ずつ記入'),'textarea','',{id:'entries',rows:3,placeholder:'YYYY-MM-DD 金額',autocomplete:'off',spellcheck:'false',maxlength:1200});
 const label=add(form,'label','',{class:'imp-check'});
 const confirm=add(label,'input','',{type:'checkbox',id:'verified'});
 label.append('上記の集計範囲と対象サービスを確認し、対象日は公式レポートの表示日、金額は速報の報酬額であることを確認しました。');
 const button=(id,s)=>add(form,'button',s,{id,type:'button'});
 const review=button('review','差分を確認');
 const changes=add(form,'div','',{class:'imp-list'});
 const commit=button('commit','確認した差分を保存');
 const note=add(form,'p','',{role:'status',id:'notice'});
 add(form,'p','日別確定は未取得です。月次精算・入金額・期間合計は別扱いで、保存・日別合計の対象外です。');
 const correct=add(form,'details','',{id:'correct'});
 add(correct,'summary','誤って記録した日を未取得に戻す');
 add(correct,'p','1件ずつ取り消します。履歴は残り、グラフと合計から外れます。正しく0円だった日は取り消さないでください。');
 const pick=add(add(correct,'label','対象の記録'),'select','',{id:'pick',autocomplete:'off'});
 const voidReview=add(correct,'button','取消内容を確認',{id:'review-void',type:'button'});
 const detail=add(correct,'p','',{id:'void-detail'});
 const voidLabel=add(correct,'label','',{class:'imp-check'});
 const checkedVoid=add(voidLabel,'input','',{id:'confirm-void',type:'checkbox',autocomplete:'off'});
 voidLabel.append('上記1件が誤記録であることを確認しました。');
 const voidSave=add(correct,'button','この記録だけを未取得に戻す',{id:'save-void',type:'button'});
 let busy=false,disposed=false,draft=null,current=null,timer;
 const live=()=>!disposed&&active();
 function invalidate(){
  checkedVoid.checked=false;detail.textContent='';voidLabel.hidden=true;voidSave.hidden=true;
  api.cancel();draft=null;commit.hidden=true;confirm.checked=false;changes.replaceChildren();note.textContent='';
 }
 function blank(){
  current=null;invalidate();pick.replaceChildren();correct.open=false;rows.value='';when.value=jst();form.hidden=true;chart.clear();
 }
 function lock(b){
  busy=b;
  for(const e of [reload,review,commit,provider,when,rows,confirm,pick,voidReview,checkedVoid,voidSave])e.disabled=b;
 }
 function show(result){
  if(!complete&&result.records.some(x=>x.item.provider!=='rakuten'))throw Error();
  current=result;chart.view(result.graph);
  for(const key of ['amazon','yahoo']){
   const opt=provider.querySelector('option[value="'+key+'"]');
   opt.disabled=!complete||result[key+'Enabled']!==true;
   opt.textContent=names[key]+(opt.disabled?'（登録保留）':'');
   if(opt.disabled&&provider.value===key)provider.value='rakuten';
  }
  hint.textContent=metrics[provider.value];
  if(graph.hidden)throw Error();
  add(pick,'option','取り消す記録を選択',{value:''});
  result.records.forEach(({item,revision},i)=>{
   if(compatible(item.provider)&&item.amountJpy!==null&&(item.provider==='rakuten'||result[item.provider+'Enabled']===true))add(pick,'option',names[item.provider]+' '+item.from+' 第'+revision+'版',{value:String(i)});
  });
  correct.hidden=pick.options.length===1;
  form.hidden=false;root.hidden=false;status.textContent=!complete?'更新前の部品が残っています。楽天市場以外を使う前にページを再読み込みしてください。':'本人専用の記録です。公式レポートからの自動取得は行いません。';
  clearTimeout(timer);
  const today=jst().slice(0,10);
  timer=setTimeout(()=>{if(live()){blank();status.textContent='日付が変わりました。再読込してください。'}},Math.max(1,Date.parse(today+'T00:00:00+09:00')+86400000-Date.now()));
 }
 async function run(write){
  if(!live()||busy)return;
  const request=draft;
  if(write&&(!request||!compatible(request.batch.provider)||!(request.batch.voidReason?checkedVoid.checked:confirm.checked)))return;
  lock(true);
  if(!write)blank();
  try{
   const result=write?await api.apply(request,true):await api.read();
   if(!live())return;
   blank();show(result);
   if(write)note.textContent=request.batch.voidReason?'取消結果を照合しました。該当日は未取得です。':'記録を照合しました。追加 '+result.inserted+' 件。再送 '+result.replayed+' 件。';
  }catch{
   if(!live())return;
   blank();root.hidden=false;
   status.textContent=write?'保存結果を確認できません。再送せず集計を再読込してください。':'保存先を確認できません。集計を再読込してください。';
  }finally{if(live())lock(false)}
 }
 provider.onchange=()=>{invalidate();rows.value='';hint.textContent=metrics[provider.value]};
 rows.oninput=when.oninput=invalidate;
 confirm.onchange=()=>{if(!confirm.checked||draft?.batch.voidReason)invalidate()};
 pick.onchange=invalidate;
 checkedVoid.onchange=()=>{voidSave.hidden=!checkedVoid.checked||!draft?.batch.voidReason};
 voidReview.onclick=()=>{
  if(!live()||busy||!current)return;
  invalidate();
  if(pick.value==='')return;
  try{
   const entry=current.records[Number(pick.value)],r=entry.item;
   if(!compatible(r.provider))throw Error();
   draft=api.reviewVoid(entry);
   detail.textContent=names[r.provider]+' '+r.from+' 速報 第'+entry.revision+'版 '+jp.format(Number(r.amountJpy))+' → 未取得';
   voidLabel.hidden=false;
  }catch{invalidate();note.textContent='対象を再読込してから確認してください。'}
 };
 voidSave.onclick=()=>{if(draft?.batch.voidReason&&correct.open)run(true)};
 review.onclick=()=>{
  if(!live()||busy||!current)return;
  const ok=confirm.checked;invalidate();
  if(!ok){note.textContent='対象と集計範囲を確認してください。';return}
  try{
   if(!compatible(provider.value)||hint.textContent!==metrics[provider.value])throw Error();
   const raw=input.parseRows({provider:provider.value,stage:'estimated',grain:'day',when:when.value,lines:rows.value},Date.now());
   draft=api.review(raw);
   for(const {record:r,action} of draft.changes){
    const before=current.records.find(v=>v.key===r.key);
    const line=add(changes,'div');add(line,'span',names[r.provider]+' ｜ '+r.from+' ｜ 速報 ｜ '+when.value.replace('T',' ')+' JST');
    add(line,'strong',({insert:'新規',unchanged:'同額・加算なし','replace-total':'訂正'})[action]+' ｜ '+(before?.item.amountJpy===null?'未取得 → ':before?jp.format(Number(before.item.amountJpy))+' → ':'')+jp.format(Number(r.amountHundredths)/100));
   }
   confirm.checked=true;commit.hidden=false;
  }catch{invalidate();note.textContent='金額・日付・確認時刻・重複・古い記録を確認してください。'}
 };
 commit.onclick=()=>{if(draft&&!draft.batch.voidReason)run(true)};reload.onclick=()=>run(false);
 provider.onchange();void run(false);
 return ()=>{disposed=true;clearTimeout(timer);blank();api.dispose();root.replaceChildren();root.hidden=true};
}
