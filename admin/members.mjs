import {memberQuestionsClient,mountMemberQuestionsNav} from './member-questions-nav.mjs';
import {mountMemberSupport} from './member-support.mjs';
import {createAppearanceInspector} from './member-appearance.mjs';
const $=id=>document.getElementById(id);
const writable=()=>sandbox;
const sandbox=/^[a-z0-9-]+\.denkicontrol-preview\.pages\.dev$/.test(location.hostname);
const live=location.origin==='https://denkicontrol.com';
const api='https://members.denkicontrol.com/admin/members';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let sb, data, view=0, epoch=0, user, intent, ownerIntent=null, ownerBusy=false,questionsApi=null,questionsNav=null,supportDispose=null;
const tabs=['概要','会員一覧','画像・通報','ゲーム・保存','容量・料金','対応履歴','会員との相談'];
const sample={
 total:4, today:1, active:2,owners:2, open:false,
 people:['青空工房','リレー職人','ミナト','モーター猫'].map((name,i)=>({name,number:'000000002'+i,status:'利用中',slots:[3,2,0,1][i]})),
 queue:[{id:1,number:'0000000020',type:'画像',note:'プロフィール画像の再確認',icon:'⚡'},{id:2,number:'0000000021',type:'通報',note:'ランキングの記録についての通報'}],
 games:[{game:'工場王',users:2,slots:3},{game:'電工びより',users:1,slots:2},{game:'仕分け名人',users:1,slots:1}],
 log:[],daily:48,monthly:980,mb:18,backup:'週次コピー成功（見本）',sync:1,failed:2
};
$('theme').onclick=()=>{const root=document.documentElement;root.dataset.dcTheme=root.dataset.dcTheme==='dark'?'light':'dark';try{localStorage.setItem('dc-theme',root.dataset.dcTheme)}catch{}};
const appearanceInspector=createAppearanceInspector($('appearance-review'),async(path,params,extra,signal)=>{
 const current=epoch;const {data:{session}}=await sb.auth.getSession();
 if(!live||!data?.appearanceReadAvailable||!session||session.user.id!==user||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now()||current!==epoch||signal.aborted)throw Error('session');
 const response=await fetch(api+path+'?'+new URLSearchParams(params),{method:'GET',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Authorization:'Bearer '+session.access_token,...extra},signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
 if(response.status===401||response.status===403){questionsApi?.invalidate();clear();throw Error('session')}
 if(current!==epoch||signal.aborted)throw Error('session');return response;
},()=>live&&data?.appearanceReadAvailable===true&&view===1);
function clearSupport(){supportDispose?.();supportDispose=null}
function clear(){clearSupport();appearanceInspector.close();epoch++;data=null;intent=null;ownerIntent=null;$('confirm').close();$('board').hidden=true;for(const id of ['stats','panel','views'])$(id).replaceChildren()}
const unavailable='未接続';
const stat=(label,n,unit='人')=>'<div><small>'+label+'</small><b>'+(n==null?'—':esc(n)+unit)+'</b></div>';
const row=(label,value)=>'<div class="item line"><span>'+label+'</span><strong>'+esc(value??unavailable)+'</strong></div>';
const card=(title,body)=>'<section><h3>'+title+'</h3>'+body+'</section>';
const button=(label,attr)=>'<button type="button" '+attr+'>'+esc(label)+'</button>';
const link=(name,n)=>button(name,'data-view="'+n+'"');
function progress(label,val,max,unit){
 return row(label,val==null?null:val.toLocaleString('ja')+' / '+max.toLocaleString('ja')+unit)+(val==null?'':'<progress aria-label="'+label+'" max="'+max+'" value="'+Number(val)+'" class="'+(val>=max*.7?'high':'')+'"></progress>');
}
function billing(){
 const used=[data.daily,data.monthly,data.mb];
 const near=used.some((x,i)=>x!=null&&x>=[70,2100,350][i]);
 const tight=used.some((x,i)=>x!=null&&x>=[80,2400,400][i]);
 const missing=used.some(x=>x==null);
 const advice=tight?'対象サービスの枠を確認':near?'使用量に注意':missing?'接続待ちの項目があります':data.total>=500?'500人到達・利用実績を確認':'無料枠で継続';
 return card('運営費の見直し','<b class="'+(near||missing?'warn':'ok')+'">'+advice+'</b>'+row('見直しの目安',data.total+' / 500人')+
 '<p>500人は点検の目安です。人数で契約は切り替わりません。500人未満でも上限が近い場合は警告します。</p>'+
 row('メール・サーバーの候補',[data.daily>=80||data.monthly>=2400?'メール':'',data.mb>=400?'DB':''].filter(Boolean).join('・')||(missing?'判定保留':'なし'))+
 '<p>メールはこの会員サービスの送信受付数です。集計開始前や他サービスの送信は含みません。契約前には提供元の実績を確認してください。</p>');
}
function quotas(){
 return card('無料枠の使用状況',progress('会員メール／日（UTC）',data.daily,100,'通')+progress('会員メール／月（UTC）',data.monthly,3000,'通')+progress('会員DB',data.mb,500,' MB')+'<p>70通で注意、80通または月2,400通で新規招待を抑制する目安です。会員DBは350 MBで移行を検討します。</p>');
}
function forecast(){
 return card('有料化の目安を計算','<p>1日80通・月2,400通を運用の目安とし、残りを復旧などに確保します。</p><div class="line">'+
 [['rate','認証する割合／日（%）',10,100],['per','1人当たりの通数',1.2,100],['size','1会員の容量（kB）',250,100000]].map(([id,label,v,max])=>'<label>'+label+'<input type="number" min="0.1" max="'+max+'" step="any" id="'+id+'" value="'+v+'"></label>').join('')+'</div><output id="estimate" aria-live="polite"></output>');
}
function estimate(){
 if(!$('estimate'))return;
 const values=['rate','per','size'].map(id=>$(id).valueAsNumber);
 const [rate,per,size]=values;
 if(!values.every(n=>Number.isFinite(n)&&n>=0.1)||rate>100||per<1||per>100||size>100000){$('estimate').textContent='割合は0.1〜100%、通数は1〜100、容量は0.1〜100,000 kBで入力してください。';return}
 const email=Math.floor(80*100/rate/per),db=Math.floor(350000/size);
 $('estimate').innerHTML='<div class="result">登録 約'+Math.min(email,db).toLocaleString('ja')+'人で使用量の目安に到達</div>'+row('500人時のメール／日',Math.ceil(500*rate/100*per)+'通')+row('500人時のDB',(size/2).toLocaleString('ja')+' MB')+row('メールが目安に届く登録数',email+'人')+row('会員DBが350 MBに届く登録数',db+'人')+'<p>30日換算。1日約'+Math.floor(80/per)+'人の認証が目安です。集中登録や他のメール送信で早まります。自動で課金される設定ではありません。</p>';
}
function list(){
 const q=$('filter').value.trim().toLowerCase();
 $('people').innerHTML=data.people.filter(p=>(p.name+' '+p.number).toLowerCase().includes(q)).map(p=>'<div class="line item"><div class="person"><span class="avatar">'+esc(Array.from(p.name||'？')[0])+'</span><div>'+((live&&data.appearanceReadAvailable===true&&p.status!=='退会申請中'&&/^(?!0000000000$|FFFFFFFFFF$)[A-F0-9]{10}$/.test(p.number))?button(p.name||'未設定','class="appearance-name" data-appearance="'+esc(p.number)+'" aria-label="'+esc((p.name||'未設定')+' の外観を確認')+'"'):'<b>'+esc(p.name||'未設定')+'</b>')+'<br><small>'+esc(p.number)+' ・ 保存 '+Number(p.slots)+'枠</small></div></div><b>'+esc(p.status)+'</b>'+
 (writable()&&p.status!=='退会申請中'?button(p.status==='利用中'?'7日間停止':'停止解除','data-person="'+esc(p.number)+'"'):'')+'</div>').join('')||'<p>該当する会員はいません。</p>';
}
function queue(){
 return card('画像審査・通報',data.queue==null?'<p>受付元が未接続です。自動審査と通報の接続後に表示します。</p>':data.queue.map(x=>'<div class="item"><div class="person"><span class="avatar">'+(x.photo?'<canvas width="128" height="128" aria-label="審査対象の画像" data-photo="'+Number(x.id)+'"></canvas>':esc(x.icon||'!'))+'</span><div><b>'+esc(x.type)+' ・ '+esc(x.number)+'</b><p>'+esc(x.note)+'</p></div></div><div class="choices">'+(!writable()?[]:x.type==='画像'?['承認','差し戻し']:['警告','7日間停止','30日間停止','問題なし']).map(a=>button(a,'data-case="'+Number(x.id)+'"')).join('')+'</div></div>').join('')||'<p class="ok">確認待ちはありません。</p>');
}
function render(){
 const hadSupport=!!supportDispose;clearSupport();appearanceInspector.close();if(hadSupport&&view!==6&&live)void questionsNav?.refresh();
 $('board').hidden=false;
 $('stats').innerHTML=stat('一般会員',data.total)+stat('本日の新規登録',data.today)+stat('有効なセッションのある会員',data.active)+stat('確認待ち',data.pending??data.queue?.length,'件');
 $('views').innerHTML=tabs.map((t,i)=>button(t+(i===2&&(data.pending??data.queue?.length)?' '+(data.pending??data.queue.length):''),'data-view="'+i+'" aria-pressed="'+(view===i)+'"')).join('');
 const save=card('保存・復旧',row('同期エラー',data.sync)+row('週次バックアップ',data.backup)+'<p>週次バックアップの保存期間は最大91日です。最終成功日時を確認してください。未接続は成功を意味しません。</p>');
 const migrateOwner=live&&data.ownerDiagnosticRevision==='owner-readiness-v4'&&data.ownerMigrationStage==='ready'&&data.ownerMigrationAvailable===true?card('運営者アカウントの移行','<p>本人確認済みの個人0番・公式F番を専用保管先へ移し、既存一般会員と受付には変更を加えません。</p>'+(
  ownerBusy?'<p role="status">移行を実行中です。操作を重ねずにお待ちください。</p>':
  ownerIntent===epoch?'<div aria-label="本人2枠の移行確認"><p>本人確認済みの0番・F番だけを接続しますか？ 一般会員の番号・データ・受付は変更しません。</p><div class="choices">'+button('戻る','data-owner-cancel')+button('本人2枠の移行を確定する','data-owner-confirm')+'</div></div>':
  button('本人確認済みの2枠を接続する','data-owner-migrate'))):'';
 const readinessLabels={'scope-disabled':'本人枠の接続が停止中','target-unbound':'専用DBが未接続','target-alias':'専用DBの分離未確認','target-read':'専用DBの読取失敗','target-not-empty':'専用DBに本人枠あり','legacy-unbound':'旧DBが未接続','mode':'会員サービス設定の確認',binding:'接続先の分離',config:'本人認証設定', 'target-marker':'専用DB確認','primary-marker':'一般会員DB確認','legacy-query':'旧データ照会','legacy-identity':'旧本人認証の照合','primary-conflict':'一般会員との重複','target-empty':'専用DBの空状態','legacy-profile':'旧プロフィール形式','name-conflict':'表示名の重複','legacy-saves':'旧保存データ',ready:'事前照合合格'};
 const currentDiagnosis=data.ownerDiagnosticRevision==='owner-readiness-v4'&&Object.hasOwn(readinessLabels,data.ownerMigrationStage);
 const readiness=live?card('本人枠の事前照合',row('事前照合',currentDiagnosis?readinessLabels[data.ownerMigrationStage]:'診断応答が未確認')+(currentDiagnosis&&data.ownerMigrationStage==='ready'?'<p>照合に合格。まだ書き込んでいません。'+(data.ownerMigrationAvailable===true?'':'実移行は停止中です。')+'</p>':'<p>移行の書き込みは行っていません。</p>')):'';
 const overview=card('受付と対応状況',row('新規受付',data.open?'受付中':'停止中')+row('運営者枠（一般会員に含めない）',data.owners)+row('認証失敗／日',data.failed)+'<div class="choices">'+link('審査を開く',2)+link('会員を検索',1)+(writable()?button(data.open?'受付を停止':'受付を再開','data-intake'):'')+'</div>');
 $('panel').innerHTML=[
 '<div class="pair">'+overview+readiness+migrateOwner+billing()+quotas()+save+forecast()+'</div>',
 card('会員一覧','<p>新しい順に100人までを表示・検索します。</p><input type="search" id="filter" aria-label="会員検索" placeholder="表示名・会員番号で検索"><div id="people"></div>'),
 queue(),
 card('ゲーム別のクラウド保存',data.games.map(g=>row(esc(g.game),g.users+'人 ・ '+g.slots+'枠')).join('')||'<p>一般会員の保存記録はありません。</p>')+save,
 '<div class="pair">'+billing()+quotas()+forecast()+'</div>',
 card('対応履歴',data.log==null?'<p>未接続</p>':data.log.map(x=>row(esc(x.title),x.reason)).join('')||'<p>まだ対応はありません。</p>')
 ,
 card('会員との相談','<div id="member-support-body"></div>')
 ][view];
 for(const canvas of $('panel').querySelectorAll('canvas[data-photo]')){
  const raw=atob(data.queue.find(x=>x.id===Number(canvas.dataset.photo)).photo);
  if(raw.length===65536)canvas.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(raw,c=>c.charCodeAt(0)),128,128),0,0);
 }
 if($('filter')){$('filter').oninput=list;list()}
 if(view===6){const mount=$('member-support-body'),current=epoch;if(sandbox){mount.textContent='確認版では実際の相談データを使用しません。'}else if(questionsApi){supportDispose=mountMemberSupport(mount,async(query,body)=>{if(current!==epoch||view!==6)throw Error('session');const value=await questionsApi.run(query,body);if(current!==epoch||view!==6||!mount.isConnected)throw Error('session');return value},()=>current===epoch&&view===6&&mount.isConnected,{onCount:n=>questionsNav?.set(n),attachmentStatus:()=>questionsApi.attachmentStatus(),attachment:(number,action,payload)=>questionsApi.attachment(number,action,payload),attachmentUpload:(number,record,signal)=>questionsApi.attachmentUpload(number,record,signal)});}}
 estimate();
}

$('panel').oninput=estimate;
$('board').onclick=async e=>{
 const b=e.target.closest('button');if(!b||!data)return;
 if(b.dataset.view!=null){appearanceInspector.close();ownerIntent=null;view=Number(b.dataset.view);render();return}
 if(b.dataset.appearance&&live&&view===1&&data.appearanceReadAvailable===true&&data.people.some(p=>p.number===b.dataset.appearance&&p.status!=='退会申請中')){await appearanceInspector.open(b.dataset.appearance);return}
 if(live&&data.ownerDiagnosticRevision==='owner-readiness-v4'&&data.ownerMigrationStage==='ready'&&data.ownerMigrationAvailable===true&&view===0&&!ownerBusy){
  if(b.hasAttribute('data-owner-migrate')){ownerIntent=epoch;render();return}
  if(b.hasAttribute('data-owner-cancel')){ownerIntent=null;render();return}
  if(b.hasAttribute('data-owner-confirm')&&ownerIntent===epoch){
   const current=epoch;ownerIntent=null;ownerBusy=true;render();
   try{
    const {data:{session}}=await sb.auth.getSession();
    if(!session||session.user.id!==user||current!==epoch)throw Error('session');
    const result=await fetch(api+'/owner-migrate',{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
      headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({confirm:'preserve-verified-owners-v1'}),signal:AbortSignal.timeout(30000)});
    if(!result.ok)throw Error('migration');
    const receipt=await result.json();if(receipt.owners!==2)throw Error('receipt');
    ownerBusy=false;
    if(current!==epoch)return;
    await refresh();$('notice').textContent='運営者2枠の移行を確認しました。通常のメールで本人確認してください。';
   }catch{ownerBusy=false;if(current===epoch){render();$('notice').textContent='運営者枠の移行を停止しました。対象データと本人確認の照合が必要です。'}}
   return;
  }
 }
 if(b.hasAttribute('data-owner-migrate')||b.hasAttribute('data-owner-confirm')||b.hasAttribute('data-owner-cancel'))return;
 if(!writable())return;
 const item=data.queue.find(x=>x.id===Number(b.dataset.case));
 const number=item?.number||b.dataset.person;
 const person=data.people.find(p=>p.number===number);
 if(!item&&!person&&!b.hasAttribute('data-intake'))return;
 const title=b.textContent;
 intent={person,item,title,number};
 $('question').textContent=(number?number+' ・ ':'')+title+'しますか？';
 $('detail').textContent='見本にだけ反映します。実際の会員情報や受付状態は変わりません。';
 $('reason').value='';$('confirm').returnValue='';$('confirm').showModal();
};
$('confirm').onclose=()=>{
 if(!writable()||!intent||$('confirm').returnValue!=='apply'||!$('reason').value.trim())return;
 const {person,item,title}=intent;intent=null;
 if(item)data.queue=data.queue.filter(x=>x!==item);
 if(!person&&!item)data.open=!data.open;
 else if(title==='7日間停止'||title==='30日間停止'||title==='停止解除')person.status=title==='停止解除'?'利用中':'停止中';
 data.log.unshift({title:new Date().toLocaleTimeString('ja')+' '+(person?.number||'')+' '+title,reason:$('reason').value.trim()});
 render();
};
async function refresh(){
 clear();const current=epoch;
 if(sandbox){data=sample;$('notice').textContent='操作確認版 ｜ すべて架空のデータです。操作はこの画面だけに反映され、再読み込みでリセットされます。';render();return}
 $('notice').textContent='管理権限を確認中…';
 try{
  if(!live||!sb)throw Error();
  const {data:{session}}=await sb.auth.getSession();
  if(current!==epoch)return;
  if(!session||!Number.isFinite(session.expires_at)||session.expires_at*1000<=Date.now()){location.replace('./login.html');return}
  user=session.user.id;
  const res=await fetch(api,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Authorization:'Bearer '+session.access_token},signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error();
  const body=await res.json();if(current!==epoch)return;
  data=body;render();$('logout').hidden=false;$('notice').textContent='会員管理（閲覧専用） ｜ '+new Date().toLocaleString('ja')+' 更新';
 }catch{if(current===epoch){clear();$('notice').textContent='管理者の権限または会員サービスとの接続を確認できませんでした。'}}
}
$('refresh').onclick=refresh;
if(live&&window.supabase){
 const SUPABASE_URL='https://pavitnsnmoaiospswiys.supabase.co',SUPABASE_KEY='sb_publishable_J3Muz4RVr7sqDsSTen1LNA_y_mgKAyG';
 sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 questionsApi=memberQuestionsClient(sb);questionsApi.onInvalidation(()=>{clear();$('notice').textContent='管理者の権限またはログインの再確認が必要です。'});
 questionsNav=mountMemberQuestionsNav(sb,{transport:questionsApi});
 sb.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||!s||user&&s?.user?.id!==user){clear();location.replace('./login.html')}else if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event)){clear();setTimeout(()=>void refresh(),0)}});
 $('logout').onclick=async()=>{clear();await sb.auth.signOut();location.replace('./login.html')};
 window.addEventListener('pagehide',clear);
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else void refresh()});
}
refresh();

