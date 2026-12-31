// Input files are pinned to the reviewed dashboard PR. Only same-origin requests.
export function clearDecisionFields(source){
 const start='function clear(){';
 if(!source.includes(start))throw Error('dashboard clear hook');
 return source.replace(start,start+'$("reason").value="";$("question").textContent="";$("detail").textContent="";');
}
export function operatorUI(html,js,shell,style){
 const title='試験会員管理';
 const page=html.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')
  .replace(/<img[^>]+>/g,'').replace(/<nav class="(nav|mobile-admin-nav)"[\s\S]*?<\/nav>/g,
   '<nav class="$1"><a class="active" href="./members.html">試験会員管理</a><a href="/mypage/">マイアカウント</a></nav>')
  .replace('href="./"','href="./members.html"').replaceAll('denkicontrol.com','確認環境 ・ 本番とは別です')
  .replace('<h2>会員管理</h2>','<h2>'+title+'</h2>')
  .replace('<div id="board"','<section id="scores" hidden><button type="button" id="drill">週次バックアップの試験</button><p role="status" id="drillState"></p><button type="button" id="queue">ランキング審査</button><div id="runs" aria-live="polite"></div></section><section id="approval" hidden><h3>管理者の確認</h3><p>試験用D1の管理者が承認したブラウザだけ、30分間利用できます。自分の画面の照合番号だけを承認してください。</p><code style="overflow-wrap:anywhere" id="proof"></code><p>承認後は「最新の状態に更新」を押してください。</p></section><div id="board"')
  .replace('</body>','<script type="module" src="./members.mjs"></script></body>');
 js=clearDecisionFields(js).replace('12世代','13世代');
 const client=js.slice(0,js.indexOf('const sandbox='))+'const sandbox=false;\n'+js.slice(js.indexOf('const esc='),js.indexOf('const sample='))+
 js.slice(js.indexOf("$('theme').onclick"),js.indexOf('async function submitDecision')).replace(/\+\(writable\(\)\?button\(data.open[^\n]*?:''\)/,'')
 .replace('認証失敗／日','メール送信失敗／日').replace('招待制環境に反映し','試験会員だけに反映し')
 .replace('ゲーム別のクラウド保存','ブラウザ内のゲーム記録').replace('一般会員の保存記録はありません。','進行状況は各ブラウザに保存されます。ここには送信されません。')
 .replace(" ・ 保存 '+Number(p.slots)+'枠","")
 .replace("+title+'しますか？'", "+'「'+title+'」で確定しますか？'")+
 `
let timer,reviewSeq=0;
const runs=$('runs');
function line(tag,label,parent=runs){
 const el=document.createElement(tag);el.textContent=label;parent.append(el);return el;
}
async function scoreView(row){
 const seq=++reviewSeq;
 runs.textContent='読み込み中…';
 try{
  const res=await api('scores',row?{id:row.id,action:'inspect'}:undefined);
  if(seq!==reviewSeq)return;
  runs.replaceChildren();
  if(!row){
   line('h3','仕分け名人 ・ 確認待ち '+(res.items[0]?.total||0)+'件');
   if(res.items.length>0)line('p','古い順に最大20件。会員番号と得点を選ぶと操作履歴を確認できます。');
   for(const r of res.items)line('button',r.code+' ・ '+r.score+'点 ・ '+(r.reason==='report'?'通報':'要確認')).onclick=()=>scoreView(r);
   return;
  }
  line('h3','仕分け名人 ・ '+(res.board.endsWith('/v2')?'コンボ倍率あり':'旧配点')+' ・ '+res.code+' ・ '+res.score+'点');
  line('p',new Date(res.received_ms).toLocaleString('ja')+' 受信 ・ '+(res.consistent?'再計算一致 ・ 最大コンボ '+res.result.combo:'再計算不一致 ・ 承認不可'));
  const details=line('details','');line('summary','操作履歴（'+res.timeline.length+'件）',details);
  const list=line('ol','',details);list.style.cssText='max-height:16rem;overflow:auto';
  for(const e of res.timeline)line('li',e.ms+'ms ／ レーン '+(e.lane+1)+' ／ '+e.total+'点',list);
  const label=line('label','判定理由（必須）'),reason=line('textarea','',label);reason.maxLength=140;
  line('p','却下しても会員の利用は停止されません。');
  const decision=line('div','');
  for(const [action,title] of [['approve','記録を承認'],['reject','記録を却下']]){
   const btn=line('button',title);btn.disabled=action==='approve'&&!res.consistent;
   btn.onclick=async()=>{
    if(!reason.value.trim()){reason.focus();return}
    const note=reason.value.trim();
    decision.replaceChildren();
    line('p',res.code+' ・ '+res.score+'点を対象に「'+title+'」で確定しますか？',decision);
    line('p','理由 ・ '+note,decision);
    line('button','戻って修正',decision).onclick=()=>{decision.replaceChildren();reason.focus()};
    reason.oninput=()=>decision.replaceChildren();
    const commit=line('button',title+'する',decision);
    commit.focus();
    commit.onclick=async()=>{
    if(seq!==reviewSeq||note!==reason.value.trim())return;
    runs.textContent='処理中…';
    try{await api('scores',{id:res.id,code:res.code,score:res.score,received:res.received_ms,reason:note,action});
     if(seq===reviewSeq)await refresh()}
    catch{if(seq===reviewSeq)runs.textContent='判定を確認できません。最新の状態に更新して対応履歴を確認してください。'}
    };
   };
  }
  line('button','審査一覧へ戻る').onclick=()=>scoreView();
 }catch{if(seq===reviewSeq)runs.textContent='審査対象を取得できません。接続と確認期限を確認してください。'}
}
$('queue').onclick=()=>scoreView();
async function api(path,input){
 const res=await fetch('/ops/'+path,{method:input?'POST':'GET',body:input?JSON.stringify(input):undefined,cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'X-Pilot-Desk':'1','Content-Type':'application/json'}});
 if(!res.ok)throw Error(String(res.status));
 return res.json();
}
function lock(){
 reviewSeq++;$('drillState').textContent='';runs.replaceChildren();$('scores').hidden=true;clearTimeout(timer);clear();$('proof').textContent='';$('approval').hidden=true;$('logout').hidden=true;
}
async function refresh(){
 lock();const seq=epoch;
 try{
  const result=await api('session',{});
  if(seq!==epoch)return;
  if(!result.expires){
   $('notice').textContent='未承認 ・ 会員情報は非表示です。';
   $('proof').textContent=result.approval;$('approval').hidden=false;return;
  }
  const next=await api('members');
  if(seq!==epoch)return;
  data=next;render();$('scores').hidden=false;$('logout').hidden=false;
  const until=result.expires*1000;
  $('notice').textContent='試験用D1に接続中 ・ '+new Date(until).toLocaleTimeString('ja')+' まで有効 ・ 一般受付の変更はできません。';
  timer=setTimeout(()=>{lock();$('notice').textContent='管理者の確認期限が切れました。'},Math.max(0,until-Date.now()));
 }catch{if(seq===epoch){lock();$('notice').textContent='確認環境に接続できません。再度更新してください。'}}
}
async function submitDecision(input){
 lock();const seq=epoch;
 try{await api('members',input);if(seq===epoch)await refresh()}
 catch{if(seq===epoch)$('notice').textContent='反映を確認できません。更新して対応履歴を確認してください。'}
}
$('drill').onclick=async()=>{
 const seq=epoch;$('drill').disabled=true;$('drillState').textContent='試験用データを暗号化して照合中…';
 try{
  const r=await api('storage-check',{});
  if(seq===epoch&&r.synthetic&&r.verified===1)$('drillState').textContent='合成データ1件を保存・復元済み（'+r.bytes+'バイト）・ '+new Date(r.stamp*1000).toLocaleString('ja')+(r.repeat?' ・ 継続鍵で再読込・復号照合済み':'');
 }catch{if(seq===epoch)$('drillState').textContent='R2の保存・復元は未確認です。'}
 finally{$('drill').disabled=false}
};
$('refresh').onclick=refresh;
$('logout').onclick=async()=>{lock();try{await api('logout',{});$('notice').textContent='ログアウトしました。'}catch{$('notice').textContent='ログアウトを確認できません。再確認してください。'}};
window.addEventListener('pagehide',lock);
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
refresh();
`;
 if(!client.includes('function render()')||client.includes('受付を再開')||client.includes('supabase')||page.includes('cdn.jsdelivr'))throw Error('dashboard version mismatch');
 return {'/ops/members.html':page,'/ops/members.mjs':client,'/ops/members.css':style,'/ops/admin-shell.css':shell};
}
