// Shared invitation UI. Only the loopback server substitutes a synthetic inbox.
const trial=null;
const policyBase=location.origin+'/';
import {memberDesk} from '/member-desk.mjs';
const en = document.documentElement.lang === 'en';
const t = (ja,english) => en ? english : ja;
const root = document.getElementById('desk');
const $ = selector => root.querySelector(selector);

const arcade = t('/games/?lang=ja','/en/games/?lang=en');
const articles = new Map(deskData.articles.map(([id,j,e,img,translated]) =>
  [id,{id,title:t(j,e),img,url:(en && translated ? '/en' : '')+'/articles/'+id+'.html'}]));
const games = new Map([["circuit-rush",["電工ラッシュ！","Circuit Rush!"]],["shiwake-line",["仕分け名人！出荷ライン","Sort Master! Shipping Line"]],["volt-rush",["電工サバイバー","Volt Rush"]],["midnight-factory",["深夜の工場からの脱出","Midnight Factory Escape"]],["denko-biyori",["電工びより","Spark Days"]],["factory-tycoon",["工場王","Factory Tycoon"]],["ponkotsu-robo",["ポンコツロボ大戦争","Ponkotsu Robo Wars"]]].map(([id,[j,e]])=>{
 const trialGame=root.dataset?.game==='1'&&id==='shiwake-line';
 const url=root.dataset?.volt==='1'&&id==='volt-rush'?'/trial/volt/play.html'+(en?'?en':''):trialGame?'/trial/shiwake/play.html'+(en?'?en':''):'https://denkicontrol.com/games/'+id+'/?lang='+t('ja','en');
 return [id,{id,title:t(j,e),url}];
}));
const products = {
  gx3:['GX Works3','1.130L','2026.10.30','mxc','1.125F'],
  gt2:['GT Designer3 (GOT2000)','1.420N','2026.11.05','got','1.420N'],
  gx2:['GX Works2','1.635M','2026.04.23','mxc','1.635M'],
  gt3:['GT Designer3 (GOT3000)','1.421P','2026.12.10','got','1.420N'],
  mt:['MT Works2','1.210U','2026.04.24','mxc','1.210U']
};
const icons = {
 home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',
 soft:'M2 4h20v13H2zM12 17v4m-5 0h10M6 12l3-3 3 3 5-5m-4 0h4v4',
 star:'M12 2 15 8.5 22 9.4 17 14.3 18.3 21.5 12 18 5.7 21.5 7 14.3 2 9.4 9 8.5z',
 note:'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4v-4a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2M7 9h10M7 13h6',
 games:'M8 6h8q4 0 5 6l1 5c0 3-3 4-5 1l-2-2H9l-2 2c-2 3-5 2-5-1l1-5q1-6 5-6zM6 11h4M8 9v4m7-1h.2m2-2h.2',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1q0-6 8-6t8 6v1z',
 bell:'M4 17q2-2 2-6V9a6 6 0 0 1 12 0v2q0 4 2 6zM10 20q2 3 4 0M12 2V1',
 mail:'M2 4h20v16H2zM3 5l9 8 9-8',
 next:'M5 12h14m-6-6 6 6-6 6',go:'M9 6l6 6-6 6',
 add:'M4 12h16M12 4v16',check:'M4 12l5 5L20 6',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 bolt:'M14 2 3 14h8l-1 8L21 9h-8z',
 tool:'M21 6a6 6 0 0 1-7 8l-7 7a3 3 0 0 1-4-4l7-7a6 6 0 0 1 8-7l-4 4 3 3z',
 chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 trophy:'M6 3h12v5q0 8-6 8T6 8zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM15 15l6 6',
 external:'M13 4h7v7m0-7L10 14M8 5H4v15h15v-4',
 logout:'M10 4H3v16h7m-1-8h12m-5-5 5 5-5 5',
 helmet:'M2 16h20v4H2zM4 16q0-9 6-10m4 0q6 1 6 10M10 11V4h4v7',
 edit:'M3 21l1-5L17 3l4 4L8 20zm11-15 4 4'
};
const ic = (n,s=20) => '<svg class="ico" aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");

const avatars = {helmet:t('ヘルメット','Helmet'),bolt:t('電気','Power'),chip:t('制御','PLC'),tool:t('工具','Tools'),games:t('ゲーム','Arcade')};
const validPhoto=v=>typeof v==='string'&&v.length<230000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/u.test(v);
const validName = n => typeof n==='string' && /^[\p{L}\p{M}\p{N}_ー・－-]{2,16}$/u.test(n);
const validVer = v => typeof v==='string' && /^\d{1,2}\.\d{1,4}[A-Z]?$/.test(v);
const has = (o,k) => Object.hasOwn(o,k);
function flash(text){
  const toast=document.querySelector('#toast');
  clearTimeout(timer);toast.textContent=text;toast.classList.add('shown');
  timer=setTimeout(()=>toast.classList.remove('shown'),2800);
}
const title = t('マイアカウント','My Account');
const btn = (action,body,cls='secondary',attr='')=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+attr+'>'+body+'</button>';
const link = (to,label,cls='more')=>'<a href="#'+to+'" class="'+cls+'">'+label+ic('go',16)+'</a>';
const avatar = (id)=>'<span class="avatar '+id+'">'+ic(id,24)+'</span>';
const tag = (v,kind='')=>'<span class="tag '+kind+'">'+v+'</span>';
const wrap = (icon,heading,extra='') => '<div class="line heading"><h2>'+ic(icon,22)+heading+'</h2>'+extra+'</div>';
const hint = text=>'<p class="muted">'+text+'</p>';
const empty = text=>'<div class="empty">'+text+'</div>';
const waitPeriod=72*60*60*1000;
function nextChange(){
 return a?.nameChangedAt ? a.nameChangedAt+waitPeriod : 0;
}
function lockedName(){return nextChange()>Date.now()}
const nameHelp=()=>lockedName()?t('次に表示名を変えられる日時　','You can rename your profile on ')+
 new Date(nextChange()).toLocaleString(t('ja-JP','en-US'),{dateStyle:'medium',timeStyle:'medium'})+
 t('（端末の時刻）。アイコンはいつでも変更できます。',' (local time). You can still edit your icon.'):
 t('表示名は変更後72時間（3日間）変更できません。アイコンはいつでも変更できます。','After renaming, wait 72 hours (3 days) before changing your name again. You may change your icon anytime.');
function refreshName(){
 const input=$('#nickname');
 if(page!=='profile'||!input?.readOnly||lockedName())return;
 input.readOnly=false;$('#cooldown').textContent=nameHelp();
}
let photoDraft='',cropVersion=0;
const userAvatar=()=>a?.photo?'<span class="avatar portrait"><img src="'+a.photo+'" alt="" width="48" height="48"></span>':avatar(a.icon);
function photoControls(){
 return '<div class="photo-controls"><div class="row"><span class="avatar portrait" id="local-face" hidden></span>'+
 '<label class="secondary mini pick-photo">'+ic('user',18)+t('確認版は見本画像のみ','Sample pictures only in preview')+
 '<input id="picture" type="file" disabled accept="image/jpeg,image/png,image/webp"></label>'+
 btn('sampleImage',t('見本画像で試す','Try a sample image'),'more')+'</div>'+
 '<div id="photo-result" hidden><span>'+t('この画像を使用','Using this picture')+'</span>'+btn('discard',t('画像を外す','Remove photo'),'more')+'</div>'+
 '<p class="help">'+t('JPG・PNG・WebP、8 MBまで。切り抜いた画像だけを会員プロフィールに保存します。','JPG, PNG or WebP, up to 8 MB. Only the cropped picture is saved to your member profile.')+'</p></div>';
}
function refreshPhoto(){
 const face=$('#local-face');if(!face)return;
 face.hidden=!photoDraft;
 face.innerHTML=photoDraft?'<img width="64" height="64" alt="'+t('マイアイコン','Your icon')+'" src="'+photoDraft+'">':'';
 $('#photo-result').hidden=!photoDraft;
 $('.avatars').classList.toggle('custom',Boolean(photoDraft));
}
async function cropPhoto(file){
 const task=++cropVersion;
 let url;
 if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024||!file.size)){
   flash(t('8 MB以下のJPG、PNG、WebPを選んでください。','Choose a JPG, PNG or WebP up to 8 MB.'));return;
 }
 const src=new Image();
 try{
   src.src=file?(url=URL.createObjectURL(file)):'/mypage/engineers.webp';
   await src.decode();
   if(!src.naturalWidth||!src.naturalHeight||src.naturalWidth*src.naturalHeight>32000000)throw Error('size');
 }catch{
   if(task===cropVersion)flash(t('画像を開けませんでした。別の画像か、小さい画像をお試しください。','Could not open this image. Try a different or smaller file.'));return;
 }finally{if(url)URL.revokeObjectURL(url)}
 if(task!==cropVersion||!$('#picture'))return;
 const modal=document.createElement('dialog');
 modal.className='pin-modal crop-panel';modal.setAttribute('aria-labelledby','crop-title');
 const range=(id,label,min,max,val)=>'<label class="range-row">'+label+'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'"></label>';
 modal.innerHTML='<h2 id="crop-title">'+t('マイアイコンを作成','Create your icon')+'</h2>'+
 '<p>'+t('画像をドラッグして、丸の中に収めます。','Drag the image to frame it inside the circle.')+'</p>'+
 '<div class="crop-stage"><canvas width="512" height="512" aria-label="'+t('切り抜き範囲','Crop preview')+'"></canvas></div>'+
 '<div class="sliders">'+range('zoom',t('拡大','Zoom'),100,400,100)+range('xpos',t('左右','Horizontal'),-100,100,0)+range('ypos',t('上下','Vertical'),-100,100,0)+'</div>'+
 '<div class="line crop-options">'+btn('resetcrop',t('元に戻す','Reset'),'more')+btn('rotate',t('右に90°回転','Rotate 90°'),'more')+'</div>'+
 '<div class="row crop-actions">'+btn('abortcrop',t('キャンセル','Cancel'))+btn('usecrop',t('この範囲を使う','Use crop'),'primary')+'</div>';
 root.appendChild(modal);
 const get=id=>modal.querySelector(id);
 const canvas=get('canvas'),ctx=canvas.getContext('2d'),zoom=get('#zoom'),xs=get('#xpos'),ys=get('#ypos');
 let dx=0,dy=0,turns=0,drag=null;
 function paint(){
   const w=src.naturalWidth,h=src.naturalHeight;
   const s=512/Math.min(w,h)*(+zoom.value/100);
   dx=Math.max(0,((turns%2?h:w)*s-512)/2);dy=Math.max(0,((turns%2?w:h)*s-512)/2);
   xs.disabled=dx<.01;ys.disabled=dy<.01;
   ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#e4eef9';ctx.fillRect(0,0,512,512);
   ctx.translate(256+dx*xs.value/100,256+dy*ys.value/100);
   ctx.rotate(turns*Math.PI/2);ctx.imageSmoothingQuality='high';
   ctx.drawImage(src,-w*s/2,-h*s/2,w*s,h*s);
 }
 canvas.addEventListener('pointerdown',e=>{
   if(drag)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:+xs.value,top:+ys.value};
   canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   const ratio=512/canvas.getBoundingClientRect().width;
   if(dx>0)xs.value=drag.left+(e.clientX-drag.x)*ratio*100/dx;
   if(dy>0)ys.value=drag.top+(e.clientY-drag.y)*ratio*100/dy;
   paint();
 });
 canvas.addEventListener('lostpointercapture',()=>drag=null);
 modal.addEventListener('input',paint);
 modal.addEventListener('click',e=>{
   e.stopPropagation();
   const action=e.target.closest('button')?.dataset.act;
   if(action==='abortcrop')modal.close();
   if(action==='rotate'||action==='resetcrop'){
     turns=action==='rotate'?(turns+1)%4:0;
     if(!turns&&action==='resetcrop')zoom.value=100;
     xs.value=ys.value=0;paint();
   }
   if(action==='usecrop'){
     const out=document.createElement('canvas');out.width=out.height=128;
     const c=out.getContext('2d');c.imageSmoothingQuality='high';
     c.beginPath();c.arc(96,96,96,0,Math.PI*2);c.clip();
     c.drawImage(canvas,0,0,128,128);
     const result=out.toDataURL('image/png');
     if(!validPhoto(result)){flash(t('切り抜けませんでした。','Could not crop this image.'));return}
     photoDraft=result;refreshPhoto();modal.close();
     flash(page==='profile'?t('「変更を保存」で確定します。','Choose Save changes to apply.'):t('アイコンを選択しました。','Photo selected.'));
   }
 });
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 paint();modal.showModal();
}

function profile(name,icon){
 return '<label for="nickname">'+t('みんなに見える名前','Public display name')+'</label><div class="field">'+ic('user')+
 '<input id="nickname" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="32" placeholder="'+t('架空の表示名でお試しください','e.g. DenkiFan')+'" value="'+esc(name)+'" aria-describedby="name-result rule cooldown" enterkeyhint="done" '+(page==='profile'&&lockedName()?'readonly':'')+'><span id="name-mark" aria-hidden="true"></span></div><div id="name-result" role="status" aria-live="polite"></div>'+
 '<p id="rule" class="help">'+t('2〜16文字。本名・連絡先・学校名は入力しないでください。登録だけでコメントや成績が公開されることはありません。','Use a nickname of 2–16 characters. Omit your real name, school and contact details. Registering does not post comments or scores.')+'</p>'+
 '<p id="cooldown" role="status">'+(page==='profile'?nameHelp():t('登録直後も名前を変更できます。変更後は3日間（72時間）、次の変更ができません。','You can rename immediately after signup. Then wait 72 hours (3 days) between changes.'))+'</p>'+
 '<fieldset><legend>'+t('アイコンを選ぶ','Choose an icon')+'</legend><div class="avatars">'+Object.entries(avatars).map(([id,label])=>'<label title="'+label+'"><input type="radio" name="icon" aria-label="'+label+'" value="'+id+'" '+(id===icon?'checked':'')+'>'+avatar(id)+'</label>').join('')+'</div>'+photoControls()+'</fieldset>';
}
function showSteps(){
 const step=verifiedDemo?2:(waiting||fromMail)?1:0;
 const labels=[t('メール','Email'),t('本人確認','Verify'),t('プロフィール','Profile'),t('ホーム','Home')];
 return '<ol class="dc-flow">'+labels.map((label,i)=>'<li '+(i===step?'aria-current="step"':'')+'><b>'+(i+1)+'</b>'+label+'</li>').join('')+'</ol>';
}
function signPanel(){
 let html=showSteps()+(trial?hint(t('隔離テスト用です。実際のメールは送信しません。','Local rehearsal only. No email is sent.')):hint(t('確認用の架空データで試せます。メールは送信されません。','Preview with fictional data. No email will be sent.')));
 if(verifiedDemo)return html+'<h2>'+t('プロフィールを設定','Set up your profile')+'</h2><form id="join-form">'+profile('','helmet')+
 hint(t('進行状況はこのブラウザに残ります。','Game progress stays in this browser.'))+
 '<button type="button" class="primary wide" data-review disabled>'+t('設定してホームへ','Save and continue')+ic('next')+'</button></form>';
 if(waiting||fromMail){
  return html+'<h2>'+t('確認コードを入力','Enter your code')+'</h2>'+(fromMail?'':trial?trial.inbox():hint(t('確認用コードは 12345678 です。メールの送信はありません。','Preview code 12345678. No email is sent.')))+'<form id="pin-demo"><label for="samplePin">'+t('8桁のコード','8-digit code')+'</label><input id="samplePin" type="text" value="12345678" readonly placeholder="00000000" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" required><p role="status" class="help" id="pinNote">'+t('8桁のコードを確認し、下のボタンで進んでください。','Check the eight digits and use the button below to continue.')+'</p>'+
 '<label for="deviceKind">'+t('利用する端末','Device')+'</label><select id="deviceKind" style="width:100%;padding:10px;border-radius:10px;font:inherit;color:inherit;background:inherit"><option value="personal">'+t('個人用・最終利用から90日間','Personal · 90 days from last use')+'</option><option value="shared">'+t('共有端末・最長12時間','Shared · up to 12 hours')+'</option></select>'+
 '<p class="help">'+t('個人用では利用のたびに期限が延びます。共有端末では使い終わったらログアウトしてください。','Each use renews your personal session. Sign out after using a shared device.')+'</p><button class="primary wide">'+t('ログイン','Sign in')+ic('next')+'</button></form>'+(fromMail?'':btn('sendDemo',t('新しいコードを発行','Get a new code'),'secondary wide'))+btn('backDemo',t('戻る','Back'),'secondary wide');
 }
 return btn('enterPreview',t('マイページを試す','Try My Page')+ic('next'),'primary wide')+html+'<h2>'+t('登録・ログイン','Register or sign in')+'</h2><form id="request"><label for="mail">'+t('メールアドレス','Email address')+'</label><div class="field mail">'+ic('mail')+'<input id="mail" type="email" autocomplete="off" value="demo@example.invalid" readonly required></div>'+
 (trial?hint(t('末尾が .invalid の架空のアドレスを使用してください。','Use a fictional address ending in .invalid.')):'<p><a target="_blank" rel="noopener noreferrer" href="'+policyBase+(en?'en/':'')+'privacy-policy/#member-terms">'+t('会員利用規約・個人情報の取り扱い','Membership terms and privacy')+'</a></p>')+
 '<label><input type="checkbox" id="consent" style="width:auto" required> '+(trial?t('架空の情報で登録を試します','Use fictional data for this test'):t('架空の情報で登録の流れを試します。','Simulate registration with fictional information.'))+'</label><button class="primary wide">'+t('確認コードを試す','Try the code step')+'</button></form>';
}
function signup(){
  const guide=[
  ['bell',t('使用ソフトを管理する','Organize your software'),t('GX Works3など、使用中の版を記録して公開例と比較。','Record installed versions and compare with sample listings.')],
  ['star',t('よく読む記事をすぐ開く','Keep articles close'),t('記事の星を押して、必要なときに読み返せます。','Star useful references and return to them anytime.')],
  ['games',t('好きなゲームをすぐに開く','Find your games'),t('お気に入りを一覧に。進行状況は遊んだブラウザに残ります。','Keep favorite games together. Progress stays in the browser where you play.')]
 ];
 return '<div class="signup card"><section class="intro"><div class="lead"><img src="/mypage/engineers.webp" alt="" width="1024" height="683" fetchpriority="high"><div><span>DENKI CONTROL &nbsp; / &nbsp; MY PAGE</span><h1>'+t('現場で使う情報を、ひとつに。','Your work, in one place.')+'</h1></div></div><div class="perks">'+guide.map(([i,b,d])=>'<div class="row"><span class="square '+i+'">'+ic(i,23)+'</span><div><b>'+b+'</b><p>'+d+'</p></div></div>').join('')+'</div></section>'+
 '<section class="formbox">'+signPanel()+'</section></div>';
}
const order = v => {const [,major,minor,suffix]=v.match(/^(\d+)\.(\d+)([A-Z]?)$/);return +major*1e6 + +minor*32 + (suffix?suffix.charCodeAt(0)-64:0)};
const diff = id => order(products[id][1])-order(a.software[id].ver);
const watched = () => Object.keys(a.software);
const alerts = () => watched().filter(id=>diff(id)>0 && a.software[id].notify);
const unread = () => alerts().filter(id=>!a.software[id].read).length;
// Mitsubishi Electric FA product-specific update pages. Never download or install files here.
const updatePages={
  "gx3": "https://www.mitsubishielectric.co.jp/fa/download/software/detailsearch.page?kisyu=%2Fplc&mode=software&shiryoid=0000000378",
  "gx2": "https://www.mitsubishielectric.co.jp/fa/download/software/detailsearch.page?kisyu=%2Fplcq&mode=software&shiryoid=0000000015",
  "gt2": "https://www.mitsubishielectric.co.jp/fa/download/software/detailsearch.page?infostatus=1_2_1&kisyu=%2Fgot&lang=3&mode=software&select=0&shiryoid=0000000154&softid=1&viewradio=",
  "gt3": "https://www.mitsubishielectric.co.jp/fa/download/software/detailsearch.page?infostatus=&kisyu=%2Fgot&lang=&mode=software&select=&shiryoid=1000002112&softid=&viewpos=&viewradio=&viewstatus=",
  "mt": "https://www.mitsubishielectric.co.jp/fa/download/software/detailsearch.page?infostatus=1_1_1&kisyu=%2Fplcq&lang=1&mode=software&select=0&shiryoid=0000000003&softid=1&viewpos=&viewradio=1&viewstatus="
};
const source = id => '<a class="more product-link" target="_blank" rel="noopener noreferrer" href="'+esc(updatePages[id])+'" aria-label="'+products[id][0]+t(' 三菱電機の更新ページを開く',' · Mitsubishi Electric updates (Japanese)')+'">'+t('三菱電機の更新ページ','Manufacturer updates (JA)')+ic('external',15)+'</a>';
const disclosure = () => hint(t('日本語版の公開情報を使った表示例です。自動取得やソフトの更新は行いません。適用前にメーカーの対象製品・条件をご確認ください。','Sample Japanese listings only. No live checks or installations. Check compatibility with the manufacturer.'));
function softwareTile(id,mode){
 const [name,ver,date] = products[id], state = a.software[id], d = diff(id);
 const status = d>0 ? tag(t('更新あり','Update available'),'warn') : d<0?tag(t('公開例より新しい版','Ahead of example')):tag(t('公開版と一致','Up to date'),'ok');
 const tools = mode==='edit' ?
 '<div class="line tools">'+btn('notify:'+id,ic('bell',18)+t('ページ内通知','In-page alerts')+'<span class="toggle"></span>','switcher','role="switch" aria-checked="'+state.notify+'"')+
 btn('edit:'+id,ic('edit',16)+t('使用版を編集','Edit version'),'secondary mini')+'</div>':
 mode==='alert'?'<div class="line tools">'+(state.read?tag(t('既読','Read')):btn('read:'+id,ic('check',16)+t('既読にする','Mark read'),'secondary mini'))+link('software',t('ソフト管理','Software'))+'</div>':'';
 return '<div class="software '+mode+'"><div class="line"><div class="row"><span class="app '+id+'">'+({gx3:'GX3',gx2:'GX2',gt2:'GT',gt3:'GT',mt:'MT'})[id]+'</span><div><h3>'+name+'</h3><span class="small">'+t('公開日 ','Published ')+date+'</span></div></div>'+status+'</div>'+
 '<div class="versions"><div><small>'+t('使用中','Installed')+'</small><strong>'+state.ver+'</strong></div>'+ic('next',24)+'<div><small>'+t('公開版の例','Published example')+'</small><strong>'+ver+'</strong></div></div>'+
 '<div class="line">'+source(id)+(mode==='summary'?link('software',t('バージョンを管理','Manage versions'),'primary mini'):'')+'</div>'+tools+'</div>';
}
function software(){
 const available=Object.keys(products).filter(id=>!has(a.software,id));
 const isNew=editId==='new';
 const id=isNew?available[0]:editId;
 const editor=id?'<form class="card editor" id="editor"><h2>'+ic('soft')+t(isNew?'ソフトを追加':'使用中の版を編集',isNew?'Add software':'Edit installed version')+'</h2><div class="pairs"><label>'+t('ソフト名','Product')+'<select id="product" '+(!isNew?'disabled':'')+'>'+(isNew?available:[id]).map(k=>'<option value="'+k+'">'+products[k][0]+'</option>').join('')+'</select></label><label>'+t('使用中のバージョン','Installed version')+'<input id="version" required maxlength="8" autocomplete="off" placeholder="1.130L" value="'+(isNew?products[id][4]:a.software[id].ver)+'"></label></div><label class="update-pref"><input type="checkbox" id="update-opt" '+(isNew||a.software[id].notify?'checked':'')+'>'+t('新しい版があればマイページで通知する','Notify me on My Page when a newer version is available')+'</label><div id="source-link">'+source(id)+'</div><div class="line"><span id="suggest">'+btn('suggest',t('公開版の例を入力 ','Use example ')+products[id][1],'more')+'</span>'+hint(t('試験用の会員データに保存します。','Stored in your test profile.'))+'</div><div class="line tools">'+(!isNew?btn('remove:'+id,t('管理から外す','Remove'),'danger'):'')+'<div class="row">'+btn('cancel',t('キャンセル','Cancel'))+'<button class="primary">'+t('保存する','Save')+'</button></div></div></form>':'';
 return '<section class="card">'+wrap('soft',t('使用中のソフト','Tracked software')+' '+watched().length,(available.length&&!id?btn('add',ic('add',18)+t('ソフトを追加','Add software'),'primary mini'):''))+disclosure()+'</section>'+
 editor+'<div class="pairs">'+watched().map(id=>'<div class="card">'+softwareTile(id,'edit')+'</div>').join('')+'</div>'+
 (watched().length?'':empty(t('お使いのソフトを追加してください。','Add a product to begin.')))+
 '';
}
const saved = catalog => a.stars.filter(id=>catalog.has(id)).map(id=>catalog.get(id));
function item(obj){
 const on=a.stars.includes(obj.id);
 const label=esc(obj.title)+t(on?' をお気に入りから外す':' をお気に入りに追加',on?' · Remove favorite':' · Add favorite');
 return '<div class="item"><a href="'+esc(obj.url)+'"'+(games.has(obj.id)?' target="_blank" rel="noopener noreferrer"':'')+'><span class="thumb">'+ic(games.has(obj.id)?'games':'book')+(false?'<img alt="" width="112" height="60" src="'+esc(obj.img)+'">':'')+'</span><b>'+esc(obj.title)+'</b></a>'+btn('star:'+obj.id,ic('star',23),'favorite','aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+'"')+'</div>';
}
function tabs(action,labels,active){
 return '<div class="tabs">'+Object.entries(labels).map(([key,label])=>btn(action+':'+key,label,'tab','aria-pressed="'+(key===active)+'"')).join('')+'</div>';
}
function favoriteList(){
 const group=favoriteTab==='games'?games:articles;
 const pool=favoriteTab==='search'?[...articles.values()]:favoriteTab==='games'?[...games.values()]:saved(group);
 const list=pool.filter(obj=>obj.title.toLowerCase().includes(query.toLowerCase().trim()));
 const more=list.length>limit?btn('more',t('さらに表示','Show more')+' ('+limit+' / '+list.length+')','secondary wide'):'';
 return list.length?list.slice(0,limit).map(item).join('')+more:empty(query?t('見つかりません。別の言葉でお試しください。','No matches. Try a different search.'):t('星を押して追加できます。','Tap a star to add a favorite.'));
}
function favorites(){
 return '<section class="card">'+wrap('star',t('星を付けた記事とゲーム','Starred articles and games'))+
 tabs('favs',{articles:t('記事 ','Articles ')+saved(articles).length,games:t('ゲーム ','Games ')+saved(games).length,search:t('記事を探す','Find articles')},favoriteTab)+
 '<div class="field search">'+ic('search')+'<input id="filter" type="search" value="'+esc(query)+'" aria-label="'+t('絞り込み','Filter')+'" placeholder="'+(favoriteTab==='search'?t('記事名で検索','Search articles'):t('お気に入りを絞り込む','Filter favorites'))+'"></div><div id="list">'+favoriteList()+'</div><div class="tools line">'+hint(t('星を押すと追加・解除できます。','Select a star to add or remove.'))+
 (favoriteTab==='games'?'':favoriteTab==='articles'?btn('favs:search',ic('add')+t('記事を追加','Add articles'),'more'):btn('favs:articles',t('保存した記事を見る','View saved articles')+ic('go'),'more'))+'</div></section>';
}
function memberNotices(){
 const labels={
  '承認':t('プロフィール画像を承認しました。','Your profile picture was approved.'),
  '差し戻し':t('プロフィール画像を変更してください。','Please choose a different profile picture.'),
  '警告':t('運営からの警告があります。利用規約をご確認ください。','You received a warning. Please review the membership terms.'),
  '7日間停止':t('7日間の利用停止が記録されました。','A seven-day suspension was recorded.'),
  '30日間停止':t('30日間の利用停止が記録されました。','A 30-day suspension was recorded.'),
  '停止解除':t('利用停止が解除されました。','Your suspension was lifted.')
 };
 const rows=(a.notices||[]).filter(n=>has(labels,n.action)&&Number.isSafeInteger(n.stamp));
 if(!rows.length)return '';
 return '<section class="card" role="status"><h2>'+t('運営からのお知らせ','Account notices')+'</h2><ul>'+
 rows.map(n=>'<li>'+esc(new Date(n.stamp*1000).toLocaleDateString(en?'en-US':'ja-JP'))+'　'+esc(labels[n.action])+'</li>').join('')+
 '</ul>'+hint(t('お問い合わせ・異議申立ては support@denkicontrol.com まで。確認コードは書かないでください。','Questions or appeals? Contact support@denkicontrol.com. Never include your sign-in code.'))+'</section>';
}
function home(){
 const updates=alerts();
 const focus=updates[0]||watched()[0];
 const all=t('すべて見る','View all');
 return memberNotices()+memberCard(false)+'<div class="pairs overview"><section class="card">'+wrap('soft',t('ソフトの更新','Software updates'),tag(t('登録 ','Tracking ')+watched().length+t(' 件','')))+
 (focus?softwareTile(focus,'summary'):link('software',t('使用中のソフトを追加','Add your software')))+
 (updates.length>1?hint(t('ほかに更新のあるソフト ','More updates ')+(updates.length-1)):'')+
 '</section><section class="card">'+wrap('star',t('お気に入り記事','Favorite articles'),link('favorites',all))+
 (saved(articles).slice(0,3).map(item).join('')||empty(t('お気に入りはまだありません。','No favorites yet.')))+
 btn('find',ic('add',17)+t('記事を探す','Find articles'),'more')+'</section></div>'+
 '<section class="card">'+wrap('games',t('お気に入りゲーム','Favorite games'),link('games',t('全ゲーム','All games')))+
 (saved(games).map(item).join('')||empty(t('ゲームに星を付けると、ここから遊べます。','Star games to launch them from here.')))+'</section>'+
 '<div class="line">'+link('profile',t('表示名・アイコンを変更','Edit name and icon'))+'</div>';
}
function browserSaves(){
 return '<section class="card">'+wrap('games',t('ゲームの保存先','Where your games are saved'),tag(t('このブラウザのみ','This browser only')))+
 (root.dataset?.game==='1'?hint(t('仕分け名人は会員試験版です。自己ベスト更新時に得点、操作時刻とレーンを送信し、表示名と得点が試験ランキングに載ります。'+(root.dataset?.volt==='1'?'電工サバイバーは初期能力で競い、自己ベスト更新時のみ操作を送信して照合します。得点または生存時間と表示名が掲載されます。':'')+'ほかのゲームは公開版を開きます。','Sort Master uses the trial leaderboard. New bests send the score, input times and lanes for review. Your name and score appear on the trial board.'+(root.dataset?.volt==='1'?' Volt Rush uses base stats and verifies inputs only for new bests. Your name and score or survival time appear on the trial board.':'')+' Other games open their public versions.')):'')+
 hint(t('星印はアカウントに保存されます。セーブデータは移動しません。','Stars are saved to your account. Game saves stay on this device.'))+
 '<div class="list">'+[...games.values()].map(item).join('')+'</div>'+
 hint(t('続きから遊ぶには、同じ端末の同じブラウザとプロフィールを使ってください。アカウントにログインしても別の端末には記録が移りません。','To continue, use the same browser and browser profile on this device. Signing in on another device won’t transfer your progress.'))+
 hint(t('サイトデータの削除やシークレットモードの終了で記録が消えることがあります。','Clearing site data or closing a private browsing session can erase your progress.'))+'</section>';
}
function reviewProfile(form){
 if(!checkDisplay())return;
 const create=form.id==='join-form',input=$('#nickname'),name=input.value.trim().normalize('NFC');
 const icon=$('input[name="icon"]:checked').value,photo=photoDraft;
 const rename=!create&&name!==a.name;
 if(create?!verifiedDemo:!a?.active)return;
 if(rename&&lockedName()){flash(nameHelp());return}
 if($('#review-dialog'))return;
 const d=document.createElement('dialog');d.id='review-dialog';d.setAttribute('aria-labelledby','review-title');
 const picture=photo?'<span class="avatar portrait"><img width="72" height="72" alt="" src="'+esc(photo)+'"></span>':avatar(icon);
 const title=create?t('この内容で進めていいですか？','Is everything correct?'):rename?t('表示名を変更しますか？','Change your display name?'):t('プロフィールを保存しますか？','Save your profile?');
 const note=create?t('表示名とプロフィール画像はあとから変更できます。初回の名前変更はすぐにできます。','You can edit your name and picture later. Your first name change is available immediately.'):
 rename?t('元の名前は30日間、あなただけが再利用できます。変更した時点から3日間（72時間）は、表示名を変更できません。プロフィール画像はいつでも変更できます。','Your old name is held for you for 30 days. After this change, you’ll need to wait 72 hours (3 days) to rename again. You can change your picture anytime.'):
 t('画像の変更は、表示名の変更期限に影響しません。','Changing your picture won’t affect the name change timer.');
 d.innerHTML='<h2 id="review-title">'+title+'</h2><div class="review-id">'+picture+'<div><small>'+t('みんなに見える名前','Public display name')+'</small><strong>'+esc(name)+'</strong></div></div><p>'+note+'</p>'+
 '<div class="review-actions"><button type="button" class="secondary" autofocus>'+t('修正する','Edit')+'</button><button type="button" class="primary">'+(create?t('この内容で進む','Continue'):rename?t('変更する','Confirm change'):t('保存する','Save'))+'</button></div>';
 root.append(d);
 d.addEventListener('close',()=>d.remove(),{once:true});
 d.querySelector('.secondary').onclick=()=>d.close();
 d.querySelector('.primary').onclick=()=>{
   if(!form.isConnected||input.value.trim().normalize('NFC')!==name||!checkDisplay()||photoDraft!==photo||$('input[name="icon"]:checked').value!==icon){d.close();return}
   if(rename&&lockedName()){d.close();flash(nameHelp());return}
   d.close();d.remove();
   perform(async()=>{
     const changes={name,icon};
     if(photo!==(a?.photo||''))changes.photo=photo?await pixels(photo):'';
     await desk.save(changes);
     await refresh('home');
     if(create)setTimeout(()=>{if(a&&page==='home'&&root.isConnected)tour()},0);
     else flash(t('保存しました','Saved'));
   });
 };
 d.showModal();
}

let waiting=false,fromMail=false,resendAfter=0,lastAddress='';
let tourEnd=null;
let a=null,page='join',previewCode='',verifiedDemo=false,address=trial?.address||'';
let timer,editId='',favoriteTab='articles',query='',limit=12,busy=false,checked='',pending=0,debounce;
const pages={
 home:['home',t('ホーム','Home')], software:['soft',t('ソフト管理','Software')],
 favorites:['star',t('お気に入り','Favorites')],comments:['note',t('自分のコメント','My comments')],
 games:['games',t('ゲーム','Games')],settings:['user',t('アカウント管理','Account')],alerts:['bell',t('お知らせ','Notifications')], numbers:['trophy',t('会員番号とバッジ','Member IDs & badges')],
profile:['user',t('プロフィール','Profile')]};
// Only in the static visual review tree. No email, account cookies or member requests.
const reviewKey='dc.screen.2260';
const blank=()=>({scope:'review',number:'DEMO-0001',revision:0,profile:{name:'',photo:'',icon:'helmet',stars:[],favorites:[],earned:[],display:[],software:{}}});
function previewUser(){
 const entry=blank();
 entry.profile.name=t('電工サンプル','DenkiSample');
 entry.profile.stars=[...articles.keys()].slice(0,3);
 entry.profile.favorites=['shiwake-line','volt-rush'];
 entry.profile.software={gx3:{ver:'1.125F',notify:true},gt2:{ver:'1.420N',notify:true}};
 entry.profile.earned=['shelf','watcher'];entry.profile.display=['shelf','watcher'];
 sessionStorage.setItem(reviewKey,JSON.stringify(entry));
 location.replace(location.pathname+'#home');location.reload();
}
async function call(route,body={}){
 if(route==='request')return {accepted:true};
 if(route==='verify'){
  if(body.code!=='12345678')throw Error('code');
  if(!sessionStorage.getItem(reviewKey))sessionStorage.setItem(reviewKey,JSON.stringify(blank()));
  return {};
 }
 const item=JSON.parse(sessionStorage.getItem(reviewKey)||'null');
 if(!item)throw Error('login');
 if(route==='me')return item;
 if(route==='session-check')return {closedAt:item.closedAt||null};
 if(route==='name-check')return {available:true};
 if(route==='profile'){
  const p=body.profile,earned=new Set(item.profile.earned);
  if(p.stars.length>=3)earned.add('shelf');
  if(p.stars.length>=5)earned.add('archive');
  if(Object.keys(p.software).length>=2)earned.add('watcher');
  if(Object.keys(p.software).length>=3)earned.add('suite');
  if(earned.has('archive')&&earned.has('suite'))earned.add('master');
  if(item.profile.name&&item.profile.name!==p.name)item.renamedAt=Math.floor(Date.now()/1000);
  item.profile={...p,earned:[...earned]};item.revision++;
  sessionStorage.setItem(reviewKey,JSON.stringify(item));return item;
 }
 if(route==='close'||route==='restore'){
  item.closedAt=route==='close'?Math.floor(Date.now()/1000):null;
  sessionStorage.setItem(reviewKey,JSON.stringify(item));return {closed:!!item.closedAt};
 }
 if(route==='export')return {format:'dc-member-v1',number:item.number,profile:item.profile};
 if(route==='logout'||route==='logout-all'){sessionStorage.removeItem(reviewKey);return {signedOut:true}}
 throw Error('closed');
}
const desk=memberDesk(call);
const errors={
 access:t('一度ログアウトし、確認コードでログインしてから10分以内に操作してください。','Sign out, then sign in with a fresh code and try again within 10 minutes.'),
 code:t('最新の確認コードを入力してください。','Enter the latest code.'),
 limited:t('しばらく待ってからお試しください。','Please try again later.'),
 duplicate:t('この名前は重複しています。','This name is taken.'),
 cooldown:t('名前は変更から72時間後に再変更できます。','Wait 72 hours after renaming.'),
 stale:t('別の画面で変更されました。再読み込みしてください。','Changes were made elsewhere. Reload this page.'),
 changed:t('アカウントが変わりました。再読み込みしてください。','The account changed. Reload this page.'),
 address:t('メールアドレスを確認してください。','Check your email address.')
};
let closingAt=0;
function clear(){
 lastAddress='';resendAfter=0;
 fromMail=false;waiting=false;
 closingAt=0;
 a=null;previewCode='';verifiedDemo=false;address=trial?.address||'';photoDraft='';editId='';query='';favoriteTab='articles';
 history.replaceState(null,'',location.pathname+'#login');draw();
}
const sessionSignal=typeof window.BroadcastChannel==='function'?new window.BroadcastChannel('dc-members-session'):null;
let needsCheck=false;
function recheck(){
 if(!a&&!verifiedDemo&&!closingAt)return;
 if(busy){needsCheck=true;return}
 return perform(async()=>{
   root.hidden=true;
   try{await desk.recheck()}catch(e){
     clear();
     if(e.message!=='login')throw e;
   }finally{root.hidden=false}
 });
}
if(sessionSignal)sessionSignal.onmessage=recheck;
window.addEventListener('focus',recheck);
async function perform(fn){
 if(busy)return;
 busy=true;root.inert=true;
 try{await fn()}catch(e){
  if(e.message==='login')clear();
  else if(!root.innerHTML){clear();flash(t('接続を確認して再読み込みしてください。','Check your connection and reload.'))}
  else flash(errors[e.message]||t('処理できませんでした。入力内容と接続を確認してください。','Check the form and connection, then try again.'));
 }finally{busy=false;root.inert=false;if(waiting||fromMail)$('#samplePin')?.focus?.();if(needsCheck){needsCheck=false;await recheck()}}
}
function canvas(){
 const c=document.createElement('canvas');c.width=c.height=128;return c;
}
function displayPhoto(raw){
 if(!raw)return '';
 const c=canvas(),ctx=c.getContext('2d');
 const data=Uint8ClampedArray.from(atob(raw),ch=>ch.charCodeAt(0));
 ctx.putImageData(new ImageData(data,128,128),0,0);return c.toDataURL();
}
async function pixels(src){
 const img=new Image();img.src=src;await img.decode();
 const ctx=canvas().getContext('2d');ctx.drawImage(img,0,0,128,128);
 return btoa(Array.from(ctx.getImageData(0,0,128,128).data,x=>String.fromCharCode(x)).join(''));
}
async function refresh(dest){
 const view=await desk.refresh();
 closingAt=view.screen==='closure'?view.closedAt:0;
 if(closingAt){a=null;verifiedDemo=false;previewCode='';draw();return}
 fromMail=false;waiting=false;lastAddress='';address=trial?.address||'';verifiedDemo=view.screen==='setup';previewCode='';
 a=verifiedDemo?null:{...view,photo:displayPhoto(view.photoRGBA),active:true};
 if(dest)history.replaceState(null,'',location.pathname+'#'+dest);
 editId='';draw();
}
function checkDisplay(){return !!checked&&checked===$('#nickname')?.value.trim().normalize('NFC')}
function validate(){
 const input=$('#nickname');if(!input)return;
 const seq=++pending,name=input.value.trim().normalize('NFC');
 clearTimeout(debounce);checked='';
 const show=(flag,msg)=>{
   if(seq!==pending||!input.isConnected)return;
   checked=flag==='ok'?name:'';
   input.parentElement.dataset.check=flag;$('#name-result').dataset.check=flag;
   $('#name-mark').textContent=flag==='ok'?'✓':flag==='bad'?'×':'';
   $('#name-result').textContent=msg;
   input.form.querySelector('[data-review]').disabled=flag!=='ok';
 };
 if(!name)return show('','');
 if(name===a?.name)return show('ok',t('現在の表示名です。','Your current name.'));
 if(!validName(name))return show('bad',t('空白なしで2〜16文字を入力してください。','Enter 2–16 characters without spaces.'));
 show('',t('確認中…','Checking…'));
 debounce=setTimeout(async()=>{
  try{if(await desk.available(name))show('ok',t('この名前は使用できます。','This name is available.'));
  else show('bad',errors.duplicate)}catch(e){show('bad',errors[e.message]||t('再確認してください。','Please retry.'))}
 },350);
}
function memberCard(editing){
 const names=desk.badges;
 const label=id=>esc(names[id][en?1:0]);
 const selected=a.display.filter(id=>Object.hasOwn(names,id)&&a.earned.includes(id));
 const pins=selected.map(id=>'<span class="badge-pin">'+ic('trophy',16)+label(id)+'</span>').join('');
 const card='<section class="member-pass card"><div class="line"><b>'+t('会員証','Member card')+'</b>'+
   (editing?link('home',t('ホーム','Home')):link('numbers',t('バッジを飾る','Show badges')))+'</div>'+
   '<div class="row">'+userAvatar()+'<div><strong>'+esc(a.name)+'</strong><br><code>'+esc(a.number)+'</code></div></div>'+
   (pins?'<div class="row">'+pins+'</div>':'')+'</section>';
 if(!editing)return card;
 const goals={
  shelf:t('記事を3件お気に入りに追加','Star 3 articles'),
  archive:t('記事を5件お気に入りに追加','Star 5 articles'),
  watcher:t('ソフトを2件登録','Add 2 products'),
  suite:t('ソフトを3件登録','Add 3 products'),
  master:t('記事5件とソフト3件のバッジを獲得','Earn Reference collector and Control specialist')
 };
 const rows=[...selected,...Object.keys(names).filter(id=>!selected.includes(id))].map(id=>{
  const index=selected.indexOf(id),earned=a.earned.includes(id);
  const toggle=btn('pin:'+id,index<0?t('飾る','Show'):t('外す','Hide'),'secondary mini','aria-pressed="'+(index>=0)+'"');
  return '<div class="badge-line"><div><b>'+(index>=0?(index+1)+'. ':'')+label(id)+'</b>'+hint(goals[id])+'</div>'+
   '<div class="row">'+(earned?toggle:tag(t('未獲得','Locked')))+(index>0?btn('move:'+id,t('前へ','Move up'),'more'):'')+'</div></div>';
 });
 return card+'<section class="card">'+wrap('trophy',t('バッジを選ぶ','Arrange badges'),tag(selected.length+' / 3'))+
  hint(t('獲得したバッジを3個まで選べます。すべて外しても、獲得記録は残ります。','Choose up to three. Hiding a badge keeps it in your collection.'))+rows.join('')+'</section>';
}

function settings(){
 return '<section class="card">'+wrap('user',title)+link('profile',t('表示名・アイコンを変更','Edit name and icon'))+
 '<div class="line">'+link('numbers',t('会員証・バッジ','Member card & badges'))+btn('guide',t('使い方','Guide'),'more')+'</div></section>'+
 '<section class="card">'+wrap('book',t('会員情報の控え','Your data'))+
 hint(t('ログインから10分以内に、会員番号とプロフィール、お気に入り、設定、バッジをJSONで保存できます。認証情報とゲームの記録は含みません。','Download your ID, profile, favorites, settings and badges as JSON within 10 minutes of signing in. Login credentials and game saves are excluded.'))+
 btn('download',t('自分のデータを保存','Download my data'))+'</section>'+
 '<section class="card">'+wrap('logout',t('ログアウト','Sign out'))+'<div class="row">'+btn('logout',t('ログアウト','Sign out'))+
 btn('logoutAll',t('全端末からログアウト','Sign out everywhere'))+'</div></section>'+
 '<section class="card">'+wrap('user',t('退会','Close account'))+
 hint(t('申請するとプロフィールが非表示になり、30日後に会員データの削除対象になります。ブラウザ内のゲーム記録は残ります。','Your profile will be hidden. Account data becomes eligible for deletion after 30 days. Game saves stay in this browser.'))+
 btn('close',t('退会を申請する','Request account closure'))+'</section>';
}
function pendingClosure(){
 const date=new Date((closingAt+2592000)*1000).toLocaleString(en?'en-US':'ja-JP',{timeZoneName:'short'});
 return '<section class="card">'+wrap('user',t('退会申請中','Account closure pending'))+
 '<p role="status">'+t('退会申請を受け付けました。ランキングへの掲載を停止しました。','We received your closure request. Your scores are hidden from rankings.')+'</p>'+
 hint(t('取り消すには、次の期限までに再ログインし、ログインから10分以内に操作してください。','To cancel, sign in again and confirm within 10 minutes, before this deadline.'))+'<p><strong>'+esc(date)+'</strong></p>'+
 hint(t('期限後は元のアカウントに戻せません。ブラウザ内のゲーム記録は残ります。','After this deadline you cannot recover the account. Browser game saves are unaffected.'))+
 btn('restore',t('退会申請を取り消す','Cancel account closure'),'primary')+btn('logout',t('ログアウト','Sign out'))+'</section>';
}
function changeProfile(){
 return '<form class="card" id="settings-form">'+profile(a.name,a.icon)+'<button type="button" data-review class="primary">'+t('変更を保存','Save changes')+'</button></form>';
}
let countdown;
function updateResend(){
 clearTimeout(countdown);
 const button=$('[data-act="sendDemo"]');
 if(!button)return;
 const seconds=Math.max(0,Math.ceil((resendAfter-Date.now())/1000));
 button.disabled=seconds>0;
 button.textContent=seconds?t('あと'+seconds+'秒で再送できます','Resend in '+seconds+'s'):t('新しいコードを発行','Get a new code');
 if(seconds)countdown=setTimeout(updateResend,1000);
}
function draw(){
 tourEnd?.();
 ++pending;++cropVersion;checked='';
 const active=!!a, name=active?esc(a.name):'';
 const content={home,favorites,settings,profile:changeProfile,games:browserSaves,software,numbers:()=>memberCard(true)};
 const hash=location.hash.slice(1);
 page=active?(has(content,hash)?hash:'home'):'join';
 photoDraft=page==='profile'?a.photo:'';
 const nav=active?'<aside class="card side"><a class="who" href="#settings">'+userAvatar()+'<span><b>'+name+'</b>'+'<small class="number"><code>'+a.number+'</code></small></span>'+ic('go',16)+'</a><nav aria-label="'+title+'">'+Object.entries(pages).filter(([id])=>['home','software','favorites','games','settings'].includes(id)).map(([id,[icon,label]])=>'<a href="#'+id+'" '+((page===id||id==='settings'&&['profile','privacy','preferences','access','numbers','badges'].includes(page))?'aria-current="page"':'')+'>'+ic(icon)+label+'</a>').join('')+'</nav></aside>':'';

 root.innerHTML='<div class="topline"><b>'+title+'</b><div class="row">'+tag(trial?t('端末内の接続テスト','Local integration test'):t('確認版・このタブのみ','Preview · this tab only'),'preview')+'<a href="'+((waiting||fromMail)?t('/en/account-check/#code','/account-check/#code'):t('/en/mypage/','/mypage/')+'#'+page)+'">'+t('English','日本語')+'</a></div></div>'+
 (closingAt?pendingClosure():active?'<div class="layout">'+nav+'<div class="content"><div class="line pagehead"><h1>'+(page==='home'?t('こんにちは、'+name+'さん','Hello, '+name):pages[page][1])+'</h1></div>'+content[page]()+'</div></div>':signup());
 window.dcUpdateAccountMenu?.();refreshPhoto();validate();updateResend();
}
window.dcPreviewAccount={active:()=>!!a||verifiedDemo||!!closingAt,logout:(all=false)=>perform(async()=>{try{await desk.logout(all===true)}catch(err){
   if(err.message!=='login'){
    try{await refresh()}catch(reload){if(reload.message==='login'){clear();return}location.reload()}
    throw err
   }
  }
  sessionSignal?.postMessage('changed');clear()})};
async function send(){
 if(trial&&!address.toLowerCase().endsWith('.invalid'))throw Error('address');
 if(Date.now()<resendAfter&&address===lastAddress)throw Error('limited');
 const result=await call('request',{email:address,lang:en?'en':'ja',consent:true});
 if(!result.accepted)throw Error('limited');
 trial?.capture(result);
 waiting=true;lastAddress=address;resendAfter=Date.now()+60000;draw();
 
}
root.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='request'&&$('#consent').checked){address=$('#mail').value.trim();perform(send)}
 if(e.target.id==='pin-demo')perform(async()=>{
   await call('verify',{code:$('#samplePin').value.trim(),device:$('#deviceKind').value});
   sessionSignal?.postMessage('changed');
   await refresh('home');
 });
 if(e.target.id==='editor')perform(async()=>{
   const ver=$('#version').value.trim().toUpperCase();
   if(!validVer(ver))throw Error('invalid');
   await desk.save({software:{...a.software,[$('#product').value]:{ver,notify:$('#update-opt').checked}}});await refresh();
 });
});
root.addEventListener('keydown',e=>{if(e.target.id==='nickname'&&e.key==='Enter'&&!e.isComposing)e.preventDefault()});
root.addEventListener('input',e=>{
 if(e.target.id==='samplePin'&&!e.isComposing){
   const digits=e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,8);
   if(digits!==e.target.value)e.target.value=digits;
 }
 if(e.target.id==='nickname'&&!e.isComposing)validate();
 if(e.target.id==='filter'){query=e.target.value;limit=12;$('#list').innerHTML=favoriteList()}
});
root.addEventListener('paste',e=>{
 if(e.target.id!=='samplePin')return;
 const digits=e.clipboardData?.getData('text')?.normalize('NFKC').replace(/[\s-]/g,'');
 if(!/^[0-9]{8}$/.test(digits||''))return;
 e.preventDefault();e.target.value=digits;
});
root.addEventListener('change',e=>{
 if(e.target.id==='picture'){
   const file=e.target.files?.[0];e.target.value='';if(file)cropPhoto(file);return;
 }
 if(e.target.name==='icon'){photoDraft='';refreshPhoto();return}
 if(e.target.id==='product'){
   $('#source-link').innerHTML=source(e.target.value);const prod=products[e.target.value];$('#version').value=prod[4];$('#version').setCustomValidity('');
   $('#suggest button').textContent=t('公開版の例を入力 ','Use example ')+prod[1];
 }
});
root.addEventListener('error',e=>{if(e.target.matches('img')&&e.target.closest('.thumb'))e.target.remove()},true);

root.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button||button.closest('dialog'))return;
 if(button.hasAttribute('data-review'))return reviewProfile(button.form);
 const [op,id]=(button.dataset.act||'').split(':');
 
 if(op==='enterPreview')return previewUser(); if(op==='sendDemo')return perform(send);
 if(op==='backDemo'){const saved=address;waiting=false;fromMail=false;previewCode='';draw();$('#mail').value=saved;return}
 if(op==='sampleImage')return cropPhoto();
 if(op==='discard'){++cropVersion;photoDraft='';refreshPhoto();return}
 if(op==='logout'&&(a||closingAt))return window.dcAskSignout(en,window.dcPreviewAccount.logout);
 if((op==='close'&&a)||(op==='restore'&&closingAt)){
   const close=op==='close';
   if(!confirm(close?t('退会を申請しますか？30日後には取り消せません。','Request closure? After 30 days you cannot undo it.'):t('退会申請を取り消して利用を再開しますか？','Cancel closure and resume using this account?')))return;
   return perform(async()=>{
     await desk.closure(close);sessionSignal?.postMessage('changed');
     a=null;closingAt=0;root.innerHTML='';
     await refresh('home');
     if(!close)flash(t('退会申請を取り消しました。','Account closure cancelled.'));
   });
 }
 if(!a)return;
 if(op==='guide')return tour();
 if(op==='logoutAll'){
   if(confirm(t('この端末を含むすべての端末からログアウトしますか？','Sign out on all devices, including this one?')))return window.dcPreviewAccount.logout(true);
   return;
 }
 if(op==='download')return perform(async()=>{
   const result=await desk.download();
   const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
   const anchor=document.createElement('a');anchor.download='denkicontrol-profile.json';anchor.href=url;
   anchor.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
 });
 if(op==='pin'||op==='move')return perform(async()=>{
   if(!a.earned.includes(id)||!Object.hasOwn(desk.badges,id))return;
   const display=[...a.display],at=display.indexOf(id);
   if(op==='move'){
     if(at<1)return;
     [display[at-1],display[at]]=[display[at],display[at-1]];
   }else if(at>=0)display.splice(at,1);
   else if(display.length<3)display.push(id);
   else return flash(t('飾れるバッジは3個までです。','Choose up to three badges.'));
   await desk.save({display});await refresh();
   flash(t('会員証を更新しました','Member card updated'));
 });
 if(op==='find'){favoriteTab='search';location.hash='favorites';return}
 if(op==='favs'){favoriteTab=id;query='';limit=12;draw();return}
 if(op==='more'){limit+=12;$('#list').innerHTML=favoriteList();return}
 if(op==='star')return perform(async()=>{
   const on=a.stars.includes(id);
   await desk.save({stars:on?a.stars.filter(k=>k!==id):[id,...a.stars]});
   await refresh();flash(on?t('お気に入りから外しました','Favorite removed'):t('お気に入りに追加しました','Favorite saved'));
 });
 if(['add','edit','cancel'].includes(op)){editId=op==='cancel'?'':id||'new';draw();return}
 if(op==='suggest'){$('#version').value=products[$('#product').value][1];return}
 if(op==='remove'||op==='notify'){
   const software=structuredClone(a.software);
   if(op==='remove'){if(!confirm(t('管理から外しますか？','Remove this product?')))return;delete software[id]}
   else software[id].notify=!software[id].notify;
   perform(async()=>{await desk.save({software});await refresh()});
 }
});
document.addEventListener('click',e=>{
 const link=e.target.closest('a');if(!link)return;
 const u=new URL(link.href);
 if(u.origin===policyBase.slice(0,-1)||Object.values(updatePages).includes(u.href)||
   (link.closest('footer')&&['https://x.com','https://www.instagram.com'].includes(u.origin)))return;
 if(u.origin===location.origin&&!/^\/(en\/)?(mypage|account-check)\//.test(u.pathname)&&!u.pathname.startsWith('//')){
  link.href=policyBase.slice(0,-1)+u.pathname+u.search+u.hash;return;
 }
 if(u.origin==='https://denkicontrol.com'&&[...games.values()].some(g=>g.url===u.href))return;
 if(!trial&&root.dataset?.volt==='1'&&u.origin===location.origin&&u.pathname==='/trial/volt/play.html')return;
 if(!trial&&root.dataset?.game==='1'&&u.origin===location.origin&&u.pathname==='/trial/shiwake/play.html')return;
 if(!trial&&u.href===policyBase+(en?'en/':'')+'privacy-policy/#member-terms')return;
 if(u.origin!==location.origin||!['/mypage/','/en/mypage/','/account-check/','/en/account-check/'].includes(u.pathname)){
   e.preventDefault();flash(t('外部ページは接続試験の対象外です。','External navigation is disabled during this test.'));
 }
});
window.addEventListener('focus',refreshName);
window.addEventListener('hashchange',()=>{editId='';if(!waiting&&!fromMail)draw()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
async function startAccount(){
 const manual=location.hash==='#code';
 const ticket=location.hash.match(/^#fill=([a-f0-9]{72})$/)?.[1];
 if(!location.pathname.endsWith('/account-check/'))return refresh();
 history.replaceState(null,'',t('/mypage/','/en/mypage/')+'#login');
 if(!ticket&&!manual)return refresh();
 try{await refresh();return}catch(e){if(e.message!=='login')throw e}
 fromMail=true;
 if(manual){draw();return}
 try{previewCode=(await call('prefill',{ticket})).code}
 catch{
  clear();$('#mail').value='';
  $('#request').insertAdjacentHTML('beforebegin','<p role="alert">'+t('コードを依頼したブラウザに戻り、最新メールの8桁を入力してください。期限切れの場合は再発行してください。','Return to the browser that requested the code and enter the latest eight digits. Request a new code if expired.')+'</p>');
  return;
 }
 draw();$('#samplePin').value=previewCode;
}
perform(startAccount);


// Shown only when the initially empty profile is completed. Also available in Settings.
function tour(){
 if(tourEnd)tourEnd();
 const steps=[
  ['.side nav a[href="#home"]',t('ホーム','Home'),t('会員証やお気に入りをまとめて確認できます。','See your member card and favorites here.')],
  ['.side nav a[href="#software"]',t('ソフト管理','Software'),t('使用中のソフトとバージョンを登録できます。','Record the software versions you use.')],
  ['.side nav a[href="#favorites"]',t('お気に入り','Favorites'),t('記事やゲームに星を付けて、あとから開けます。','Star articles and games for quick access.')],
  ['.side nav a[href="#games"]',t('ゲーム','Games'),t('ゲームの続きは同じブラウザから遊べます。','Continue games in the browser where you played.')],
  ['.side nav a[href="#settings"]',t('アカウント管理','Account'),t('名前の変更、バッジの並べ替え、ログアウトができます。使い方もここから見直せます。','Edit your name, arrange badges, sign out or reopen this guide.')]
 ].filter(([q])=>$(q));
 if(!steps.length)return;
 let i=0,focus=null;
 const prevFocus=document.activeElement,box=document.createElement('div');
 box.id='dc-guide';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','guide-title');
 box.innerHTML='<div class="guide-top"><b></b><button type="button" data-skip>'+t('スキップ','Skip')+'</button></div><div aria-live="polite"><h2 id="guide-title"></h2><p></p></div><div class="guide-controls"><button type="button" data-back>'+t('戻る','Back')+'</button><button type="button" data-next></button></div>';
 const ring=document.createElement('div');ring.id='guide-ring';document.body.append(ring,box);
 const next=box.querySelector('[data-next]'),back=box.querySelector('[data-back]'),skip=box.querySelector('[data-skip]');
 const lock=[...document.body.children].filter(e=>e!==box&&!e.inert&&['MAIN','HEADER','FOOTER'].includes(e.tagName));
 lock.forEach(e=>e.inert=true);
 function place(){
   if(!focus)return;
   const r=focus.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
   Object.assign(ring.style,{left:(r.left-3)+'px',top:(r.top-3)+'px',width:(r.width+6)+'px',height:(r.height+6)+'px'});
   const above=r.top>h+22&&r.bottom+h+22>innerHeight;
   const left=Math.max(10,Math.min(innerWidth-w-14,r.left+r.width/2-w/2));
   box.style.left=left+'px';
   box.style.top=Math.max(8,Math.min(innerHeight-h-8,above?r.top-h-16:r.bottom+16))+'px';
   box.style.setProperty('--arrow',Math.max(22,Math.min(w-22,r.left+r.width/2-left))+'px');
   box.classList.toggle('above',above);
 }
 function show(){
   focus?.classList.remove('dc-guide-target');
   const [q,title,body]=steps[i];focus=$(q);
   if(!focus)return close();
   focus.classList.add('dc-guide-target');
   box.querySelector('b').textContent=t('使い方','Guide')+'  '+(i+1)+' / '+steps.length;
   box.querySelector('h2').textContent=title;box.querySelector('p').textContent=body;
   next.textContent=i===steps.length-1?t('はじめる','Finish'):t('次へ','Next');
   back.disabled=!i;
   focus.scrollIntoView({block:'center',behavior:'instant'});
   place();next.focus({preventScroll:true});
 }
 function close(){
   focus?.classList.remove('dc-guide-target');box.remove();ring.remove();lock.forEach(e=>e.inert=false);
   window.removeEventListener('resize',place);window.removeEventListener('scroll',place);
   document.removeEventListener('keydown',keys,true);tourEnd=null;

   window.scrollTo({top:0,behavior:'instant'});prevFocus?.focus({preventScroll:true});
 }
 function keys(e){
   if(e.key==='Escape'){e.preventDefault();close()}
   if(e.key==='Tab'){e.preventDefault();const nodes=[skip,back,next].filter(x=>!x.disabled);nodes[(nodes.indexOf(document.activeElement)+(e.shiftKey?-1:1)+nodes.length)%nodes.length].focus()}
 }
 tourEnd=close;skip.onclick=close;back.onclick=()=>{if(i>0){i--;show()}};
 next.onclick=()=>{if(++i===steps.length)close();else show()};
 window.addEventListener('resize',place);window.addEventListener('scroll',place);document.addEventListener('keydown',keys,true);show();
}
