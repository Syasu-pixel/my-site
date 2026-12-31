// Loaded only from the authenticated admin dashboard. No new session, key or storage.
import {bindDaily,adapterRevision} from './daily.mjs?rev=fees26b-scope-20261213';
import {inputRevision} from './daily-input.mjs?rev=fees26b-scope-20261213';
import {mountAffiliateHistory,historyRevision} from './import-history.mjs?rev=fees26b-scope-20261213';
const release=Object.freeze({ui:'fees26b-scope-20261213',adapter:adapterRevision,history:historyRevision,input:inputRevision});
export function sharedReader(client,active,revalidate,clock=Date.now){
 if(!Object.values(release).every(x=>x===release.ui))throw Error('incompatible');
 const readOnly=Object.freeze({rpc(name,...args){
  if(name!=='dc_fees24_read'||args.length)throw Error('read-only');
  return client.rpc('dc_fees24_read');
 }});
 const reader=bindDaily(readOnly,active,revalidate,clock,release);
 return Object.freeze({read:async()=>{const result=await reader.read();return result.graph},dispose:()=>reader.dispose()});
}
export function mountDaily(root,client,active,revalidate){
 if(location.origin!=='https://denkicontrol.com'||!active())throw Error('inactive');
 const reader=sharedReader(client,active,revalidate);
 const chart=mountAffiliateHistory(root.querySelector('#daily-chart'),true),state=root.querySelector('[role=status]'),refresh=root.querySelector('[data-refresh]');
 let disposed=false,seq=0,timer;
 const alive=()=>!disposed&&active();
 function clear(){seq++;clearTimeout(timer);chart.clear();refresh.disabled=true;state.textContent='';root.hidden=true}
 async function load(){
  clear();if(!alive())return;
  const id=seq;root.hidden=false;state.textContent='保存記録を確認しています…';
  try{
   const report=await reader.read();
   if(!alive()||id!==seq)return;
   chart.view(report);state.textContent='電気コントロールの保存記録 ｜ 閲覧専用';
   const stop=Date.parse(report.to+'T00:00:00+09:00')+172800000;
   timer=setTimeout(()=>{if(id===seq&&alive()){clear();root.hidden=false;state.textContent='日付が変わりました。更新してください。';refresh.disabled=false}},Math.max(1,stop-Date.now()));
  }catch{if(alive()&&id===seq){chart.clear();state.textContent='保存記録を読み込めません。管理者ログインと通信状況を確認してください。'}}
  finally{if(id===seq){if(alive())refresh.disabled=false;else clear()}}
 }
 refresh.onclick=load;void load();
 return ()=>{disposed=true;refresh.onclick=null;clear();reader.dispose()};
}
