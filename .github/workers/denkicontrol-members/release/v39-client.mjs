// Shared invitation UI. Only the loopback server substitutes a synthetic inbox.
const trial=null;
const policyBase='https://denkicontrol.com/';
import {memberDesk} from '/member-desk.mjs';
import {mountAttachmentPicker,chooseFiles,attachmentRows,operation,receipt,attemptUpload,fileError,sizeLabel,offerDownload,revokeDownloads} from './support-files.mjs';
import * as growth from './badge-growth.mjs';
import {parseVersion,compareQualifiedVersions} from './version-compare.mjs';
import {countries,countrySelection,countryLabel,selectableCountry,suggestedLanguage} from './country-preference.mjs';
const en = document.documentElement.lang === 'en';
const t = (ja,english) => en ? english : ja;
const root = document.getElementById('desk');
const $ = selector => root.querySelector(selector);

const arcade = t('/games/?lang=ja','/en/games/?lang=en');
const articles = new Map(deskData.articles.map(([id,j,e,img,translated]) =>
  [id,{id,title:t(j,e),img,url:policyBase+(en && translated ? 'en/' : '')+'articles/'+id+'.html'}]));
const games = new Map([["shiwake-line",["仕分け名人！出荷ライン","Sort Master! Shipping Line"]],["volt-rush",["電工サバイバー","Volt Rush"]],["midnight-factory",["深夜の工場からの脱出","Midnight Factory Escape"]],["ponkotsu-robo",["ポンコツロボ大戦争","Ponkotsu Robo Wars"]]].map(([id,[j,e]])=>{
 const trialGame=root.dataset?.game==='1'&&id==='shiwake-line';
 const url=root.dataset?.volt==='1'&&id==='volt-rush'?'/trial/volt/play.html'+(en?'?en':''):trialGame?'/trial/shiwake/play.html'+(en?'?en':''):'https://denkicontrol.com/games/'+id+'/?lang='+t('ja','en');
 return [id,{id,title:t(j,e),url}];
}));
let verifiedVersions={},products={},ownerTestAvailable=false;
const icons = {
 pdf:'M5 2h9l5 5v15H5zM14 2v6h5M12 10v8m-3-3 3 3 3-3',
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
 '<label class="secondary mini pick-photo">'+ic('user',18)+t('画像を選んで切り抜く','Choose and crop an image')+
 '<input id="picture" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
 '</div>'+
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
   if(!file)return;src.src=url=URL.createObjectURL(file);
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

function countryField(value){
 const selected=countrySelection(value);
 const former=selected==='LEGACY'?'<option value="LEGACY" selected disabled>'+esc(t(...countryLabel(value)))+t('（従来設定・対象外）',' (previous, unsupported)')+'</option>':'';
 return '<label for="country-preference">'+t('国・地域（任意）','Country or region (optional)')+'</label><div class="country-select-wrap"><select id="country-preference" aria-describedby="country-help">'+former+countries.map(([code,ja,english])=>'<option value="'+code+'" '+(selected===code?'selected':'')+'>'+esc(t(ja,english))+'</option>').join('')+'</select></div><p id="country-help" class="help">'+t('日本とOneLink確認済み10市場に対応。その他・未選択は商品紹介のみです。国を変更すると初期言語を切り替えます。実際のAmazon移動先はアクセス地域等で決まります。公開プロフィールには表示されません。','Japan and 10 verified OneLink markets. Other / Not selected shows product information only. A changed country selects an initial language. Amazon destinations depend on your actual location and availability. Not shown on public profiles.')+(selected==='LEGACY'?' '+t('従来の設定は変更しない限り保持します。','Your previous preference is retained unless you change it.'):'')+'</p>';
}
function profile(name,icon){
 return '<label for="nickname">'+t('みんなに見える名前','Public display name')+'</label><div class="field">'+ic('user')+
 '<input id="nickname" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="32" placeholder="'+t('例　電工ひろ','e.g. DenkiFan')+'" value="'+esc(name)+'" aria-describedby="name-result rule cooldown" enterkeyhint="done" '+(page==='profile'&&lockedName()?'readonly':'')+'><span id="name-mark" aria-hidden="true"></span></div><div id="name-result" role="status" aria-live="polite"></div>'+
 '<p id="rule" class="help">'+t('2〜16文字。本名・連絡先・学校名は入力しないでください。登録だけでコメントや成績が公開されることはありません。','Use a nickname of 2–16 characters. Omit your real name, school and contact details. Registering does not post comments or scores.')+'</p>'+
 '<p id="cooldown" role="status">'+(page==='profile'?nameHelp():t('登録直後も名前を変更できます。変更後は3日間（72時間）、次の変更ができません。','You can rename immediately after signup. Then wait 72 hours (3 days) between changes.'))+'</p>'+
 countryField(a?.country)+'<fieldset><legend>'+t('アイコンを選ぶ','Choose an icon')+'</legend><div class="avatars">'+Object.entries(avatars).map(([id,label])=>'<label title="'+label+'"><input type="radio" name="icon" aria-label="'+label+'" value="'+id+'" '+(id===icon?'checked':'')+'>'+avatar(id)+'</label>').join('')+'</div>'+photoControls()+'</fieldset>';
}
function showSteps(){
 const step=verifiedDemo?2:(waiting||fromMail)?1:0;
 const labels=[t('メール','Email'),t('本人確認','Verify'),t('プロフィール','Profile'),t('ホーム','Home')];
 return '<ol class="dc-flow">'+labels.map((label,i)=>'<li '+(i===step?'aria-current="step"':'')+'><b>'+(i+1)+'</b>'+label+'</li>').join('')+'</ol>';
}
function signPanel(){
 let html=showSteps()+(trial?hint(t('隔離テスト用です。実際のメールは送信しません。','Local rehearsal only. No email is sent.')):hint(t('メールアドレスでログインしてください。','Sign in with your email address.')));
 const paused=root.dataset?.signup==='paused';
 if(paused&&!recovering)html=showSteps()+hint(t('現在、新規登録は休止中です。登録済みの方はいつもと同じメールアドレスでログインできます。','New registrations are paused. Existing members can sign in with their registered email address.'));
 if(recovering)html=hint(t('退会申請から30日以内に、登録済みメールアドレスで本人確認してください。','Verify your registered email within 30 days of requesting closure.'));
 if(verifiedDemo)return html+'<h2>'+t('プロフィールを設定','Set up your profile')+'</h2><form id="join-form">'+profile('','helmet')+
 hint(t('進行状況はこのブラウザに残ります。','Game progress stays in this browser.'))+
 '<button type="button" class="primary wide" data-review disabled>'+t('設定してホームへ','Save and continue')+ic('next')+'</button></form>'+ownerSwitch();
 if(waiting||fromMail){
  return html+'<h2>'+t('確認コードを入力','Enter your code')+'</h2>'+(fromMail?'':trial?trial.inbox():hint(t('登録対象のアドレスに確認コードを送ります。メールのリンクをこのブラウザで開くか、10分以内に8桁を入力してください。','Eligible addresses receive a code. Open the email link in this browser or enter the eight digits within 10 minutes.')))+'<form id="pin-demo"><label for="samplePin">'+t('8桁のコード','8-digit code')+'</label><input id="samplePin" type="text" placeholder="00000000" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" required><p role="status" class="help" id="pinNote">'+t('8桁のコードを確認し、下のボタンで進んでください。','Check the eight digits and use the button below to continue.')+'</p>'+
 '<label for="deviceKind">'+t('利用する端末','Device')+'</label><select id="deviceKind" style="width:100%;padding:10px;border-radius:10px;font:inherit;color:inherit;background:inherit"><option value="personal">'+t('個人用・最終利用から90日間','Personal · 90 days from last use')+'</option><option value="shared">'+t('共有端末・最長12時間','Shared · up to 12 hours')+'</option></select>'+
 '<p class="help">'+t('個人用では利用のたびに期限が延びます。共有端末では使い終わったらログアウトしてください。','Each use renews your personal session. Sign out after using a shared device.')+'</p><button class="primary wide">'+t('ログイン','Sign in')+ic('next')+'</button></form>'+(fromMail?'':btn('sendDemo',t('新しいコードを発行','Get a new code'),'secondary wide'))+btn('backDemo',t('戻る','Back'),'secondary wide');
 }
 return html+'<h2>'+(recovering?t('アカウントを復旧する','Recover account'):paused?t('ログイン','Sign in'):t('登録・ログイン','Register or sign in'))+'</h2><form id="request"><label for="mail">'+t('メールアドレス','Email address')+'</label><div class="field mail">'+ic('mail')+'<input id="mail" type="email" autocomplete="email" value="'+esc(address)+'" required></div>'+
 (trial?hint(t('末尾が .invalid の架空のアドレスを使用してください。','Use a fictional address ending in .invalid.')):'<p><a target="_blank" rel="noopener noreferrer" href="'+policyBase+(en?'en/':'')+'privacy-policy/#member-terms">'+t('会員利用規約・個人情報の取り扱い','Membership terms and privacy')+'</a></p>')+
 '<label><input type="checkbox" id="consent" style="width:auto" required> '+(trial?t('架空の情報で登録を試します','Use fictional data for this test'):t('会員規約と個人情報の取り扱いを確認し、同意します。','I have read and agree to the membership terms and privacy policy.'))+'</label><button class="primary wide">'+t('確認コードを送る','Send code')+'</button></form>'+btn(recovering?'stopRecovery':'startRecovery',recovering?t('登録・ログインに戻る','Back to sign in'):t('アカウントを復旧する','Recover account'),'secondary wide');
}
function signup(){
  const guide=[
  ['bell',t('使用ソフトを管理する','Organize your software'),t('GX Works3など、使用中の版を記録して公式確認版と比較。','Record installed versions and compare verified official releases.')],
  ['star',t('よく読む記事をすぐ開く','Keep articles close'),t('記事の星を押して、必要なときに読み返せます。','Star useful references and return to them anytime.')],
  ['games',t('好きなゲームをすぐに開く','Find your games'),t('お気に入りを一覧に。進行状況は遊んだブラウザに残ります。','Keep favorite games together. Progress stays in the browser where you play.')]
 ];
 return '<div class="signup card"><section class="intro"><div class="lead"><img src="/mypage/engineers.webp" alt="" width="1024" height="683" fetchpriority="high"><div><span>DENKI CONTROL &nbsp; / &nbsp; MY PAGE</span><h1>'+t('現場で使う情報を、ひとつに。','Your work, in one place.')+'</h1></div></div><div class="perks">'+guide.map(([i,b,d])=>'<div class="row"><span class="square '+i+'">'+ic(i,23)+'</span><div><b>'+b+'</b><p>'+d+'</p></div></div>').join('')+'</div></section>'+
 '<section class="formbox">'+signPanel()+'</section></div>';
}
import {directory} from './directory.mjs';
import {officialLink,officialAllowlist} from './official-links.mjs';
const db=new Map(directory.map(p=>[p.id,p]));
// Staged catalog: retain all metadata for existing records, but only offer
// products whose official version source has qualified. Mitsubishi records
// are retained by owner request; blocked sources cannot send update alerts.
let availableDirectory=[],availableIds=new Set();
function setCatalog(records,canTest=false){
 ownerTestAvailable=canTest===true;verifiedVersions=records||{};
 products=Object.fromEntries(Object.entries(verifiedVersions).map(([id,r])=>[id,[id,r.version,r.released_on||'',r.adapter,r.source,r.checked_at,r.source_status,r.lifecycle]]));
 availableDirectory=directory.filter(p=>Object.hasOwn(verifiedVersions,p.id));availableIds=new Set(availableDirectory.map(p=>p.id));
}
const urlKeys=['product','download','manual'];
const verifiedURLs=new Set(officialAllowlist(directory));
const normalized=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s._・/-]+/g,'');
const watched=()=>Object.keys(a.software).filter(id=>/^[a-z0-9]+$/.test(id)&&db.has(id));
function softInfo(id){
 const meta=db.get(id);
 if(meta)return meta;
 const data=a.software[id]?.custom||{};
 return {id,name:data.name||'',maker:data.maker||'',makerEn:data.maker||'',category:data.category||'',categoryEn:data.category||'',tags:''};
}
const today=()=>new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Tokyo'}).format(new Date());
const mc=p=>esc(t(p.maker,p.makerEn||p.maker));
const purpose=p=>esc(t(p.category,p.categoryEn||p.category));
// Explicitly supported display identifiers. GXW3/GXW2 appear in official product model codes;
// GTD3/GXD are owner-approved display shorthands with confirmed product names, not official icon lettering.
const badgeCode={"gx3":"GXW3","gt2":"GTD3","gx2":"GXW2","mt":"MTW2","fr2":"FRC2","mr2":"MRC2","gxd":"GXD","mxc":"ACT","iqworks":"IQWK","gtworks3":"GTWK3","gtdes2":"GTD2","gxsim":"LLT","pxdev":"FBDQ","pxmon":"FBDQMON","cwconfig":"RCCPU"};
function productIcon(p){
 const code=badgeCode[p.id]||'';
 const c=normalized(p.categoryEn||p.category);
 const type=/hmi|display|scada/.test(c)?1:/servo|motion|drive|inverter/.test(c)?2:/cad|design/.test(c)?3:/robot|vision|sensor/.test(c)?4:/data|network|communication/.test(c)?5:0;
 const palette={"gx3":"#B8252A","gt2":"#507633","gx2":"#D70507","fr2":"#4361B6","mr2":"#EBCD29","gxd":"#A52025","emv":"#4C98D7","iqnav":"#262625","gtsim3":"#007B1E","sgt2":"#34783C"};
 const swatch=palette[p.id]||'#526883';
 const channels=swatch.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 const lum=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
 const foreground=1.05/(lum+.05)>=4.5?'#ffffff':'#151515';
 const paths=['M2 1v13M22 1v13M2 7h5M7 4v6M10 4v6M10 7h5M17 3q-4 4 0 8M19 3q4 4 0 8M21 7h1','M3 1h18v10H3zM8 14h8M12 11v3M6 8l3-3 5 2 4-4','M1 8Q6-4 12 8T23 8M3 13h18','M4 12L13 1l8 11zM12 4v6m-3-2h7','M1 8Q12-5 23 8Q12 20 1 8ZM15 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M1 3h4v4H1zM19 8h4v4h-4zM5 5h7v5h7M10 2l3 3-3 3'];
 return '<span class="soft-icon tone7'+(code.length>4?' long':!code?' unverified':'')+'" style="--tile-ink:'+swatch+';color:'+foreground+'" aria-hidden="true"><svg width="25" height="14" viewBox="0 0 24 15" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.45"><path d="'+paths[type]+'"/></svg>'+(code?'<b>'+esc(code)+'</b>':'')+'</span>';
}
function productName(p){
 return '<div class="prod">'+productIcon(p)+'<div><h3>'+esc(p.name)+'</h3><small>'+mc(p)+' · '+purpose(p)+'</small></div></div>';
}
function linkLanguageLabel(link){
 if(link.verified)return '';
 if(link.language==='ja')return t('（日本語）',' (Japanese; English not verified)');
 if(link.language==='en')return t('（英語・日本語版未確認）',' (English)');
 return t('（言語未確認）',' (language unverified)');
}
function productLinks(p){
 if(!urlKeys.some(k=>officialLink(p,k,en?'en':'ja')))return p.id.startsWith("local")?"":hint(t("公式リンク未掲載。製品名でメーカーのサポートをご確認ください。","Links unavailable. Search the maker’s support site by product name."));
 const labels=(dKind,mKind)=>[t('製品情報','Product'),dKind==='support'?t('公式サポート案内','Official support'):dKind==='bundle'?t('公式DL（同梱）','Bundle downloads'):dKind==='serial'?t('公式DL（製品番号が必要な場合あり）','Downloads (serial may be required)'):dKind==='restricted'?t('公式DL（利用者限定）','Downloads (product users only)'):dKind==='portal'?t('公式DL入口','Download portal'):t('公式ダウンロード','Downloads'),mKind==='legacy2202'?t('旧版マニュアル（2.2.0.2）','Older manual (2.2.0.2)'):mKind==='guide'?t('公式操作ガイド','Official guide'):mKind==='bundle'?t('マニュアル一括','Bundle manuals'):mKind==='portal'?t('マニュアル入口','Manual portal'):mKind==='help'?t('公式ヘルプ案内','Official help guide'):t('マニュアル','Manuals')];
 const external=(url,label)=>'<a class="more" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+label+ic('external',14)+'</a>';
 const line=urlKeys.map((k,i)=>{const link=officialLink(p,k,en?'en':'ja');const label=labels(k==='download'?(link?.kind||p.download_kind):p.download_kind,k==='manual'?(link?.kind||p.manual_kind):p.manual_kind)[i];return link?external(link.url,label+linkLanguageLabel(link)):'<span class="help">'+label+t('：未確認',': not verified')+'</span>'}).join('');
 return '<div class="product-links">'+line+'</div>';
}
function releaseLink(p,ex){
 const link=officialLink(p,'release',en?'en':'ja',ex[4]);
 if(!link)return '';
 const html='<a class="more" target="_blank" rel="noopener noreferrer" href="'+esc(link.url)+'">'+(link.kind==='portal'?t('公式更新情報入口','Official updates portal'):t('公式更新情報','Official updates'))+linkLanguageLabel(link)+'</a>';
 return html+(link.url!==ex[4]?'<a class="more" target="_blank" rel="noopener noreferrer" href="'+esc(ex[4])+'">'+t('監査根拠（原文）','Audit evidence (original)')+'</a>':'');
}
function freshVersion(ex){const stamp=Date.parse(ex?.[5]||'');const age=Date.now()-stamp;return ex?.[6]==='ok'&&Number.isFinite(stamp)&&age>=-300000&&age<=24*3600000}
function updateDelta(id){const s=a?.software[id],ex=products[id];return freshVersion(ex)?compareQualifiedVersions(ex[1],s?.ver,ex[3]):null}
const updateIds=()=>a?watched().filter(id=>updateDelta(id)>0):[];
function statusFor(id){
 const ex=products[id],d=updateDelta(id);
 if(!ex)return tag(db.has(id)?t('監査準備中','Monitoring pending'):t('自動監査対象外','Not monitored'));
 if(!freshVersion(ex)){
  const last=compareQualifiedVersions(ex[1],a?.software[id]?.ver,ex[3]);
  const title=last===null?t('版形式を確認','Check version format'):last>0?t('前回確認時：更新あり','Update at last check'):last===0?t('前回確認時：最新','Up to date at last check'):t('前回確認時：登録版が新しい','Installed version newer at last check');
  // Make the known comparison visible, but do not include stale results in
  // the current update counter or trigger real mail.
  return '<span class="version-state">'+tag(title,last>0?'warn':last===0?'ok':'')+tag(t('再確認待ち','Awaiting recheck'))+'</span>';
 }
 if(d===null)return tag(t('版形式を確認','Check version format'));
 return tag(d>0?t('更新あり','Update available'):d===0?(ex[7]==='discontinued'?t('最終公開版','Last published release'):t('最新','Up to date')):t('登録版が新しい','Installed version is newer'),d>0?'warn':'ok');
}

function softRow(id,simple=false){
 const p=softInfo(id),state=a.software[id],ex=products[id];
 const check=state.checkedOn||t('未確認','Not checked');
 const notify=db.has(id)?btn('notify:'+id,ic('bell',17)+t('メール通知','Email alerts')+'<span class="toggle"></span>','switcher','role="switch" aria-checked="'+!!state.notify+'"'):'';
 const tools='<div class="soft-tools">'+notify+btn('edit:'+id,ic('edit',16)+t('編集','Edit'),'secondary mini','aria-label="'+esc(p.name)+t(' を編集',' · Edit')+'"')+'</div>';
 const compare=ex?'<span>'+(freshVersion(ex)?(ex[7]==='discontinued'?t('メーカー最終公開版（販売終了）','Last vendor release (discontinued)'):t('メーカー公式確認版','Verified official release')):t('前回確認版・再確認待ち','Last verified release · awaiting recheck'))+' <b>'+esc(ex[1])+'</b> <small>('+esc(ex[2]||t('公開日情報なし','No release date'))+')</small> '+releaseLink(p,ex)+' <small>'+t('取得日時','Checked')+' '+esc(new Date(ex[5]).toLocaleDateString(en?'en-US':'ja-JP',{timeZone:'Asia/Tokyo'}))+'</small></span>':'';
 return '<article class="soft-row'+(simple?' compact':'')+'"><div class="soft-main">'+productName(p)+'<div class="soft-version"><small>'+t('登録バージョン','Your version')+'</small><strong>'+esc(state.ver)+'</strong></div>'+statusFor(id)+(simple?'':tools)+'</div>'+
 (simple?'':'<div class="soft-meta"><span>'+t('更新確認日','Last checked')+' <b>'+esc(check)+'</b></span>'+compare+'</div>'+productLinks(p)+(!ex&&db.has(id)?'<p class="help">'+t('更新情報の連携準備中。確認できた版から通知対象になります。','Version monitoring is pending. Alerts start after a verified source is connected.')+'</p>':''))+'</article>';
}
let pickLimit=24;
let filters={text:'',maker:'',category:''};
const resetFilters=()=>{pickLimit=24;filters={text:'',maker:'',category:''}};
function choices(items,field){
 return [...new Map(items.map(p=>[p[field],p[field+'En']||p[field]])).entries()].sort((a,b)=>a[0].localeCompare(b[0],'ja')).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===filters[field]?' selected':'')+'>'+esc(t(k,v))+'</option>').join('');
}
function searchBar(items){
 return '<div class="soft-filter"><div class="field">'+ic('search',20)+'<input id="soft-search" type="search" value="'+esc(filters.text)+'" aria-label="'+t('ソフトを検索','Search software')+'" placeholder="'+t('ソフト名・メーカー・用途','Name, maker or use')+'"></div>'+
 ['maker','category'].map((k,i)=>{const label=i?t('すべての用途','All uses'):t('全メーカー','All makers');return '<label class="select-arrow"><select id="soft-'+k+'" aria-label="'+label+'"><option value="">'+label+'</option>'+choices(items,k)+'</select></label>'}).join('')+'</div>';
}
function results(){
 const picker=editId==='new';
 const terms=filters.text.normalize('NFKC').trim().split(/\s+/).map(normalized);
 const list=(picker?availableDirectory:watched().map(softInfo)).filter(p=>{
  const hay=normalized([p.name,p.maker,p.makerEn,p.category,p.categoryEn,p.tags,badgeCode[p.id]||p.short||''].join(' '));
  return (!filters.maker||p.maker===filters.maker)&&(!filters.category||p.category===filters.category)&&terms.every(term=>hay.includes(term));
 });
 return '<div class="matched" role="status">'+t(list.length+' 件',list.length+' results')+'</div>'+((picker?list.slice(0,pickLimit):list).map(p=>picker?
 '<div class="pick-line">'+productName(p)+(freshVersion(products[p.id])?'':tag(t('再確認待ち','Awaiting recheck')))+(has(a.software,p.id)?tag(t('登録済み','Added'),'ok'):btn('edit:'+p.id,ic('add',17)+t('追加','Add'),'secondary mini','aria-label="'+esc(p.name)+t(' を追加',' · Add')+'"'))+'</div>':softRow(p.id)).join('')||
 empty(t('該当するソフトがありません。','No matching software.')))+(picker&&list.length>pickLimit?btn('nextSoft',t('さらに表示','Show more')+' ('+pickLimit+' / '+list.length+')','secondary wide'):'');
}
function versionEditor(id){
 const fresh=!has(a.software,id),manual=id==='manual'||!!a.software[id]?.custom;
 const p=softInfo(id),state=a.software[id]||{},ex=products[id];
 const input=(k,label,v,max,ph)=>'<label>'+label+'<input id="'+k+'" required maxlength="'+max+'" value="'+esc(v)+'" placeholder="'+esc(ph)+'" autocomplete="off"></label>';
 return '<form class="editor soft-form" id="editor"><div class="line"><h2>'+ic('edit',21)+(fresh?t('ソフトを追加','Add software'):t('登録内容を編集','Edit software'))+'</h2>'+btn('cancel',t('キャンセル','Cancel'),'more')+'</div>'+
 (manual?hint(t('ソフトの識別に必要な情報だけを入力してください。ライセンスキーや個人情報は不要です。','Only describe the software. Keep license keys and personal data out of these fields.'))+'<div class="custom-fields">'+input('manual-name',t('ソフト名','Software'),p.name,40,t('ソフト名','Software'))+input('manual-maker',t('メーカー','Maker'),p.maker,40,t('メーカー名','Manufacturer'))+input('manual-use',t('用途','Use'),p.category,30,t('例　設備診断','E.g. diagnostics'))+'</div>':productName(p))+
 '<div class="pairs">'+input('version',t('登録バージョン','Installed version'),state.ver||'',24,ex?'1.125F':'V16.0.1')+
 '<label>'+t('更新確認日（任意）','Last checked (optional)')+'<input type="date" id="checked-on" max="'+today()+'" value="'+esc(state.checkedOn||'')+'"></label></div>'+
 '<div class="line">'+hint(t('メーカーの更新情報を確認した日を入力します。','Enter the date you checked the maker’s updates.'))+btn('today',t('今日の日付を入力','Use today'),'more')+'</div>'+
 (!manual?'<label class="update-pref"><input id="update-opt" type="checkbox" '+(state.notify?'checked':'')+'>'+t('公式の更新があったらメールで知らせる','Email me when the manufacturer publishes an update')+'</label>':'')+(freshVersion(ex)?btn('suggest',t('公式最新版を入力 ','Use official latest ')+ex[1],'more'):'')+
 productLinks(p)+'<div class="line tools">'+(fresh?btn('add',t('選び直す','Back to list'),'more'):btn('remove:'+id,t('管理から外す','Remove'),'danger'))+'<button class="primary">'+t('保存する','Save')+'</button></div></form>';
}
function updateEmailPreview(){if(!ownerTestAvailable)return '';const id=updateIds().find(id=>a.software[id]?.notify);return id?'<section class="card"><p>'+t('本人限定の更新通知検査（1回のみ）','Owner-only update notification acceptance (once)')+'</p>'+btn('ownerNotice:'+id,t('登録メールで更新通知を検査','Test update email'),'secondary mini')+'</section>':''}
function software(){
 const count=watched().length,picker=editId==='new';
 const buttons='<div class="row">'+btn('pdf',ic('pdf',18)+t('一覧をPDF出力','Export PDF (JA)'),'secondary mini',count?'':'disabled')+(!editId?btn('add',ic('add',18)+t('ソフトを追加','Add software'),'primary mini'):'')+'</div>';
 const header='<div class="line soft-title"><h2>'+t('使用中のソフト','Tracked software')+' '+tag(t(count+' 件',count+' total'))+'</h2>'+buttons+'</div>'+hint(t('PDFには検索条件にかかわらず、保存済みの全件をまとめます。','The Japanese PDF includes all saved software, regardless of filters.'));
 const body=picker?'<div class="line picker-title"><h2>'+t('ソフトを選択','Choose software')+'</h2>'+btn('cancel',t('閉じる','Close'),'more')+'</div><div class="line">'+hint(t('現在 '+availableDirectory.length+' 件。確認済みの製品を順次追加します。','Currently '+availableDirectory.length+' products. More verified products will be added.'))+'</div>'+searchBar(availableDirectory)+'<div id="soft-list">'+results()+'</div>':editId?versionEditor(editId):count?searchBar(watched().map(softInfo))+'<div id="soft-list">'+results()+'</div>':empty(t('使用中のソフトを追加してください。','Add your software to get started.'));
 return '<section class="card inventory">'+header+(!editId?updateEmailPreview():'')+body+'<div class="fineprint">'+hint(t('公式最新版は機械監査で確認済みの製品のみ表示します。登録版は自動変更しません。丸型アイコンは当サイト独自の識別表示です。略称・配色・公式リンク・版の一次資料照合は途中です。未確認の略称や配色は推測で表示せず、製品名と中立色の記号を表示します。公式サイトは会員登録やライセンスが必要な場合があります。','Official latest versions are shown only for qualified products. Your installed version is not changed automatically. The round icons are our own product identifiers, not official manufacturer icons. Source verification of labels, colors, links and release metadata is in progress. Official downloads may require registration or a license.'))+'</div></section>';
}
async function saveSoftware(){
 const v=$('#version'),id=editId,ver=v.value.normalize('NFKC').trim();
 const record=verifiedVersions[id];
 if(!record||!availableIds.has(id)||!parseVersion(ver,record.adapter)){v.setCustomValidity(t('このソフトに対応したバージョン形式を入力してください。','Enter a version in the format supported by this software.'));v.reportValidity();return}
 const checkedOn=$('#checked-on').value;
 if(checkedOn&&checkedOn>today())throw Error('invalid');
 const next={ver:record.adapter==='mitsubishi'?ver.toUpperCase():ver,notify:!!$('#update-opt')?.checked,...(checkedOn?{checkedOn}:{})};
 await desk.save({software:{...a.software,[id]:next}});resetFilters();await refresh();flash(t('ソフトを保存しました','Software saved'));
}
async function exportSoftware(){
 const ref=a;
 if(!ref||!watched().length||page!=='software')return;
 const {makeSoftwarePdf}=await import('./software-pdf.mjs');
 try{await desk.recheck()}catch(e){clear();throw e}
 if(a!==ref||page!=='software'||!desk.view()?.number||desk.view().number!==a.number||desk.view().screen!=='home')throw Error('changed');
 const rows=watched().map(id=>{
   const {name,maker,category}=softInfo(id),{ver,checkedOn}=a.software[id];
   return {name,maker,category,ver,checkedOn:checkedOn||''};
 });
 const blob=makeSoftwarePdf(rows),url=URL.createObjectURL(blob);
 const anchor=document.createElement('a');anchor.href=url;anchor.download='使用中のソフト・バージョン一覧_'+today()+'.pdf';
 anchor.addEventListener('click',e=>e.stopPropagation(),{once:true});document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 flash(t('登録済みの全'+rows.length+'件をPDFにまとめました。','PDF created with all '+rows.length+' products.'));
}


const saved = catalog => a.stars.filter(id=>catalog.has(id)).map(id=>catalog.get(id));
function item(obj){
 const on=a.stars.includes(obj.id);
 const label=esc(obj.title)+t(on?' をお気に入りから外す':' をお気に入りに追加',on?' · Remove favorite':' · Add favorite');
 return '<div class="item"><a href="'+esc(obj.url)+'"'+(games.has(obj.id)?' target="_blank" rel="noopener noreferrer"':'')+'><span class="thumb '+(games.has(obj.id)?'arcade-icon':'book-icon')+'">'+ic(games.has(obj.id)?'games':'book')+(thumbs[obj.id]?'<img alt="" loading="lazy" width="640" height="336" src="'+esc(thumbs[obj.id])+'">':'')+'</span><b>'+esc(obj.title)+'</b></a>'+btn('star:'+obj.id,ic('star',23),'favorite','aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+'"')+'</div>';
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

const themes={sky:t('ブルー','Blue'),plc:t('シアン','Cyan'),badge:t('パープル','Purple')};
let look='sky';
function chooseLook(value){
 if(!has(themes,value))return;
 look=value;root.dataset.look=look;
 root.querySelectorAll('[data-look-option]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lookOption===look)));
}

let appearanceSaved={cover:'panel',background:'plain'},appearanceRevision=0,appearanceReady=false;
const defaults=()=>({cover:'panel',background:'plain'});
const coverOptions={
 panel:t('ステンレス制御盤','Steel control cabinet'),dinrail:t('DINレール機器','DIN rail gear'),hmi:t('操作パネル','Operator panel'),plc:t('PLCユニット','PLC unit'),
 badge:t('電光シールド','Lightning shield'),gold:t('黄金の勲章','Gold medallion'),crystal:t('クリスタルバッジ','Crystal badges'),copper:t('銅のギア','Copper gear'),
 terminal:t('端子台と銅線','Terminal & copper'),circuit:t('回路基板','Circuit board'),plain:t('画像なし','No image')
};
const backgroundOptions={plain:t('標準（画像なし）','Default (no image)'),circuit:t('ブループリント','Blueprint'),graphite:t('ネイビー・メタル','Navy metal'),violet:t('バイオレット・メッシュ','Violet mesh'),bronze:t('ブロンズ・メタル','Bronze metal'),teal:t('ティール・グリッド','Teal grid')};
let appearanceDraft=defaults(),appearanceGeneration=0;
const ownImage=v=>typeof v==='string'&&v.length<=420000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v);
// Canvas encoders may emit color-profile APP2 segments. Keep only the
// raster JPEG and essential JFIF/Adobe markers; the server's metadata checks
// remain unchanged. This accepts only the locally encoded Canvas output.
function cleanCanvasJpeg(value){
 try{
  const prefix='data:image/jpeg;base64,';
  if(typeof value!=='string'||!value.startsWith(prefix)||value.length>12000000)return '';
  const input=Uint8Array.from(atob(value.slice(prefix.length)),c=>c.charCodeAt(0));
  if(input.length<20||input[0]!==255||input[1]!==216||input.at(-2)!==255||input.at(-1)!==217)return '';
  const out=new Uint8Array(input.length);let used=2,p=2;out.set(input.subarray(0,2));
  while(p+4<input.length){
   const start=p;if(input[p++]!==255)return '';
   while(input[p]===255)p++;
   const marker=input[p++];
   if(marker===218){
    // Canvas emits a baseline scan. Preserve its complete compressed stream.
    const len=(input[p]<<8)|input[p+1];if(len<2||p+len>input.length-2)return '';
    out.set(input.subarray(start),used);used+=input.length-start;
    let encoded='';for(let i=0;i<used;i+=8192)encoded+=String.fromCharCode(...out.subarray(i,Math.min(i+8192,used)));
    return prefix+btoa(encoded);
   }
   if(marker===0||marker===216||marker===217||marker===1||(marker>=208&&marker<=215))return '';
   const len=(input[p]<<8)|input[p+1];if(len<2||p+len>input.length-2)return '';
   const end=p+len,discard=marker===254||(marker>=225&&marker<=239&&marker!==238);
   if(!discard){out.set(input.subarray(start,end),used);used+=end-start}
   p=end;
  }
 }catch{}
 return '';
}
function cleanAppearance(v){
 const clean=defaults();
 for(const k of ['cover','background']){
   const opts=k==='cover'?coverOptions:backgroundOptions;
   if(has(opts,v?.[k]))clean[k]=v[k];
   else if(ownImage(v?.[k]))clean[k]=v[k];
 }
 return clean;
}
function storedAppearance(){return cleanAppearance(appearanceSaved)}
function presetSrc(k,v){return has(k==='cover'?coverOptions:backgroundOptions,v)&&v!=='plain'?'/mypage/appearance/'+k+'-'+v+(k==='background'?'.svg':'.webp'):''}
function coverSrc(v){return ownImage(v)?v:presetSrc('cover',v)}
function backgroundSrc(v){return ownImage(v)?v:presetSrc('background',v)}
function setImageVariable(el,key,src){if(src)el.style.setProperty(key,'url("'+src+'")');else el.style.removeProperty(key)}
function renderAppearance(v){
 const saved=cleanAppearance(v);
 if(!a||closingAt){delete root.dataset.cover;delete root.dataset.backdrop;root.style.removeProperty('--member-cover');root.style.removeProperty('--member-backdrop');return}
 root.dataset.cover=coverSrc(saved.cover)?'image':'none';
 root.dataset.backdrop=backgroundSrc(saved.background)?(ownImage(saved.background)?'custom':'preset'):'plain';
 setImageVariable(root,'--member-cover',coverSrc(saved.cover));
 setImageVariable(root,'--member-backdrop',backgroundSrc(saved.background));
}

function draftTile(k){
 const v=appearanceDraft[k],cover=k==='cover';
 const source=cover?coverSrc(v):backgroundSrc(v);
 const label=ownImage(v)?t('選択した画像','My image'):(cover?coverOptions:backgroundOptions)[v];
 return '<div class="appearance-sample '+(cover?'cover-demo':'background-demo')+'" data-demo-kind="'+(ownImage(v)?'custom':esc(v))+'">'+(source?'<img src="'+esc(source)+'" alt="">':'')+'<span>'+esc(label)+'</span></div>';
}
function gallery(k,opts){
 return Object.entries(opts).map(([id,label])=>{
   const src=presetSrc(k,id);
   return '<button type="button" class="appearance-choice'+(appearanceDraft[k]===id?' selected':'')+'" aria-pressed="'+(appearanceDraft[k]===id)+'" data-act="appearancePick:'+k+'/'+id+'"><span class="appearance-thumb">'+(src?'<img loading="lazy" decoding="async" width="768" height="512" src="'+esc(src)+'" alt="">':'<span class="no-picture">'+ic('check',25)+'</span>')+'</span><span class="appearance-label">'+esc(label)+'</span><span class="appearance-chosen" aria-hidden="true">'+ic('check',15)+'</span></button>';
 }).join('');
}
function appearanceControls(){
 const control=(k,title,opts)=>{
   const hintText=k==='cover'?t('人物なしのカバー画像。画像は装飾用イメージです。','Person-free cover artwork, for decoration only.'):t('マイページ全体の背景。読みやすさを保つ半透明加工つき。','Page wallpaper with a readability overlay.');
   return '<section class="appearance-editor"><h3>'+title+'</h3><p class="help">'+hintText+'</p><div class="appearance-preview-title">'+t('選択中のプレビュー','Selected preview')+'</div><div id="appearance-preview-'+k+'">'+draftTile(k)+'</div><details class="appearance-gallery" id="appearance-gallery-'+k+'"><summary><span>'+t('用意された画像から選ぶ','Choose from prepared images')+'</span><small>'+t((Object.keys(opts).length-1)+'種類＋画像なし',(Object.keys(opts).length-1)+' images + no image')+'</small></summary><div class="appearance-grid">'+gallery(k,opts)+'</div></details><label class="secondary appearance-upload">'+ic('add',18)+t('自分の画像を選んで切り抜く','Choose and crop my image')+'<input type="file" data-appearance-file="'+k+'" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="more appearance-reset" data-act="appearanceReset:'+k+'">'+t('標準に戻す','Reset to default')+'</button></section>';
 };
 return '<fieldset class="appearance-field"><legend>'+t('見た目の設定','Appearance')+'</legend><p class="help">'+t('ここで選んだカバーと背景は会員アカウントに保存され、別端末でログインしても復元されます。','Your cover and background are stored in your member account and restored after signing in on another device.')+'</p>'+control('cover',t('会員証カバー画像','Member card cover'),coverOptions)+control('background',t('ページ背景画像','Page background'),backgroundOptions)+'<div class="row"><button type="button" class="primary" data-act="appearanceSave">'+t('見た目を保存','Save appearance')+'</button><button type="button" class="secondary" data-act="appearanceCancel">'+t('選択を取り消す','Cancel changes')+'</button></div><p id="appearance-status" role="status" class="help"></p></fieldset>';
}
function refreshAppearanceDraft(k){
 const slot=$('#appearance-preview-'+k);if(!slot)return;
 slot.innerHTML=draftTile(k);
 root.querySelectorAll('#appearance-gallery-'+k+' [data-act^="appearancePick:"]').forEach(b=>{
   const on=b.dataset.act==='appearancePick:'+k+'/'+appearanceDraft[k];
   b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));
 });
}
async function importAppearance(k,file){
 if(!['cover','background'].includes(k))return;
 const request=++appearanceGeneration;
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size===0||file.size>8*1024*1024){flash(t('8 MB以下のJPG、PNG、WebPを選んでください。','Choose a JPG, PNG or WebP up to 8 MB.'));return}
 const url=URL.createObjectURL(file),img=new Image();
 try{
   img.src=url;await img.decode();
   if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>16000000||Math.max(img.naturalWidth,img.naturalHeight)>8192)throw Error('size');
   if(request!==appearanceGeneration||page!=='profile'||!a)return;
   const modal=document.createElement('dialog');modal.className='pin-modal crop-panel appearance-crop';modal.setAttribute('aria-labelledby','appearance-crop-title');
   const range=(id,label,min,max,value)=>'<label class="range-row">'+label+'<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+value+'"></label>';
   const W=k==='background'?1800:900,H=k==='background'?1200:600;
   const title=k==='cover'?t('会員証カバーを切り抜く','Crop member card cover'):t('背景画像を切り抜く','Crop page background');
   modal.innerHTML='<h2 id="appearance-crop-title">'+title+'</h2><p>'+t('ドラッグまたはスライダーで使いたい範囲を選んでください。画面の比率によって見える範囲は変わります。','Drag or use the sliders to frame your image. The visible area adapts to screen size.')+'</p><div class="appearance-crop-stage"><canvas width="'+W+'" height="'+H+'" aria-label="'+t('切り抜きプレビュー','Crop preview')+'"></canvas></div><div class="sliders">'+range('appear-zoom',t('拡大','Zoom'),100,400,100)+range('appear-x',t('左右','Horizontal'),-100,100,0)+range('appear-y',t('上下','Vertical'),-100,100,0)+'</div><div class="row"><button type="button" class="more" data-crop="reset">'+t('元の位置に戻す','Reset framing')+'</button><button type="button" class="more" data-crop="rotate">'+t('右に90°回転','Rotate 90°')+'</button></div><div class="row crop-actions"><button type="button" class="secondary" data-crop="cancel">'+t('キャンセル','Cancel')+'</button><button type="button" class="primary" data-crop="use">'+t('この範囲を使う','Use crop')+'</button></div>';
   root.append(modal);const canvas=modal.querySelector('canvas'),ctx=canvas.getContext('2d'),zoom=modal.querySelector('#appear-zoom'),xs=modal.querySelector('#appear-x'),ys=modal.querySelector('#appear-y');
   let dx=0,dy=0,turn=0,drag=null;
   function paint(){
     const w=img.naturalWidth,h=img.naturalHeight,rot=turn%2;
     const rw=rot?h:w,rh=rot?w:h,scale=Math.max(W/rw,H/rh)*(Number(zoom.value)/100);
     dx=Math.max(0,(rw*scale-W)/2);dy=Math.max(0,(rh*scale-H)/2);
     xs.disabled=dx<.01;ys.disabled=dy<.01;
     ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
     ctx.translate(W/2+dx*Number(xs.value)/100,H/2+dy*Number(ys.value)/100);ctx.rotate(turn*Math.PI/2);ctx.imageSmoothingQuality='high';ctx.drawImage(img,-w*scale/2,-h*scale/2,w*scale,h*scale);
   }
   modal.addEventListener('input',paint);
   canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,xv:Number(xs.value),yv:Number(ys.value)};canvas.setPointerCapture(e.pointerId)});
   canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const r=canvas.getBoundingClientRect();if(dx>0)xs.value=drag.xv+(e.clientX-drag.x)*W/r.width*100/dx;if(dy>0)ys.value=drag.yv+(e.clientY-drag.y)*H/r.height*100/dy;paint()});
   canvas.addEventListener('lostpointercapture',()=>drag=null);
   modal.addEventListener('click',e=>{
     e.stopPropagation();const op=e.target.closest('[data-crop]')?.dataset.crop;
     if(op==='cancel')modal.close();
     if(op==='reset'||op==='rotate'){turn=op==='rotate'?(turn+1)%4:0;zoom.value=100;xs.value=ys.value=0;paint()}
     if(op==='use'){
       if(request!==appearanceGeneration||page!=='profile'||!a){modal.close();return}
       let encoded=cleanCanvasJpeg(canvas.toDataURL('image/jpeg',.86));for(const q of [.78,.68,.58,.48]){if(ownImage(encoded))break;encoded=cleanCanvasJpeg(canvas.toDataURL('image/jpeg',q))}
       if(!ownImage(encoded)&&k==='background'){const smaller=document.createElement('canvas');smaller.width=1200;smaller.height=800;const sc=smaller.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(canvas,0,0,1200,800);for(const q of [.78,.62,.48]){encoded=cleanCanvasJpeg(smaller.toDataURL('image/jpeg',q));if(ownImage(encoded))break}}
       if(!ownImage(encoded)){flash(t('画像が大きすぎます。','The cropped image is too large.'));return}
       appearanceDraft[k]=encoded;refreshAppearanceDraft(k);modal.close();flash(t('切り抜きを選びました。「プロフィールを保存」で確定できます。','Crop selected. Save your profile to apply it.'));
     }
   });
   modal.addEventListener('close',()=>modal.remove(),{once:true});
   paint();modal.showModal();
 }catch{if(request===appearanceGeneration)flash(t('画像を読み込めませんでした。以前の設定は変更されていません。','Could not open this image. Your previous setting is unchanged.'))}
 finally{URL.revokeObjectURL(url)}
}
async function applyAppearance(v){
 if(!appearanceReady)throw Error('appearance');
 const clean=cleanAppearance(v);
 if(JSON.stringify(clean)===JSON.stringify(appearanceSaved))return;
 const result=await desk.saveAppearance(appearanceRevision,clean.cover,clean.background);
 appearanceSaved=cleanAppearance(result);appearanceRevision=result.revision;renderAppearance(appearanceSaved);
}
function saveAppearance(){
 if(page!=='profile'||!a||closingAt)return;
 return perform(async()=>{++appearanceGeneration;await applyAppearance(appearanceDraft);flash(t('見た目を保存しました','Appearance saved'));if($('#appearance-status'))$('#appearance-status').textContent=t('会員アカウントに保存しました。','Saved to your account.');});
}
function themeSwitch(){
 return '<div role="group" aria-label="'+t('カラーバリエーション','Color variants')+'" class="look-switch">'+Object.entries(themes).map(([key,label])=>btn('look:'+key,'<i></i>'+label,'look','data-look-option="'+key+'" aria-pressed="'+(look===key)+'"')).join('')+'</div>';
}
// One private conversation in the signed-in main content. Never stored in browser storage.
let supportView=null,supportDraft='',supportResult='',supportUncertain=false,supportReview=false;
let supportFiles=[],supportFilesEnabled=false,supportFilesIntake=false,supportFileRows=new Map(),supportFileOperation=null,supportFileController=null,supportFileDialog=null,supportDownloadCleanup=null,supportPicker=null;const supportDownloadUrls=new Set();
function clearSupportDownload(){supportDownloadCleanup?.();supportDownloadCleanup=null;revokeDownloads(supportDownloadUrls);}
function clearSupportState(){supportView=null;supportDraft='';supportResult='';supportUncertain=false;supportReview=false;supportFiles=[];supportFilesEnabled=false;supportFilesIntake=false;supportFileRows.clear();supportFileOperation=null;supportFileController?.abort();supportFileController=null;supportFileDialog?.remove();supportFileDialog=null;clearSupportDownload();}
function invalidateSupport(){clearSupportState();clear();}
async function confirmSupportScope(account){try{for(let i=0;i<3;i++){if(a!==account)return false;needsCheck=false;await desk.recheck();if(a!==account)return false;if(!needsCheck)return true;}throw Error('changed');}catch{if(a===account)invalidateSupport();return false;}}
function supportScopeFailure(e){if(['login','changed','access'].includes(e.message)){invalidateSupport();return true;}return false;}
const supportTitle=t('運営に相談','Contact the operator');
function supportBubbles(view){
 const rows=view?.messages||[];
 return rows.length?rows.map(m=>'<div class="support-message '+(m.sender==='member'?'own':'operator')+'"><span class="support-meta"><b>'+t(m.sender==='member'?'自分':'運営',m.sender==='member'?'You':'Operator')+'</b> · '+esc(new Date(m.created*1000).toLocaleString(en?'en-US':'ja-JP'))+'</span><p class="support-bubble">'+esc(m.body)+'</p>'+supportFilesHTML(m.id)+'</div>').join(''):hint(t('まだメッセージはありません。','No messages yet.'));
}
function supportCard(){
 return '<section class="desk-section support-card" id="member-support" aria-labelledby="support-heading"><div class="support-heading"><h2 id="support-heading">'+glyph('note',18)+supportTitle+'</h2><span class="support-private">'+t('1対1・非公開','Private 1-to-1')+'</span></div>'+
 '<p class="support-privacy">'+t('あなたと運営だけが見られます。確認コードやパスワードは送らないでください。','Only you and the operator can see this. Never send sign-in codes or passwords.')+'</p>'+
 '<div class="support-toolbar"><span id="support-state" role="status"></span><button type="button" id="support-older" class="secondary" hidden>'+t('以前のメッセージ','Older messages')+'</button><button type="button" id="support-refresh" class="secondary">'+t('最新の返信を確認','Check replies')+'</button></div>'+
 '<div class="support-thread" id="support-messages" role="log" aria-label="'+t('やり取り','Conversation')+'" aria-live="polite" tabindex="0"></div><div id="support-download-ready" aria-live="polite"></div>'+
 '<form id="support-form"><label for="support-input">'+t('メッセージ','Message')+'</label><textarea id="support-input" rows="3" maxlength="800" aria-describedby="support-count" placeholder="'+t('質問・相談内容','Your question...')+'">'+esc(supportDraft)+'</textarea><div class="support-files-controls"><p class="support-picker-title">'+t('添付ファイル（任意）','Attachments (optional)')+'</p><div id="support-picker"></div><small>'+t('JPEG・PNG・WebP・PDF・TXT、最大3件・写真/PDF各5 MiB、TXT各512 KiB。添付は30日で保存期限終了、本文は残ります。','JPEG, PNG, WebP, PDF or TXT; up to 3 files, photos/PDF 5 MiB each, TXT 512 KiB each. Attachments expire after 30 days; messages remain.')+'</small><div id="support-selected"></div><p id="support-file-status" role="status"></p></div><div class="support-actions"><small id="support-count">'+supportDraft.length+' / 800</small><button type="submit" class="primary" id="support-send" disabled>'+t('送信','Send')+'</button></div></form><p id="support-result" role="status" class="help">'+esc(supportResult)+'</p><div id="support-review" hidden><p>'+t('送信済みか確定できません。同じ文面が履歴にあっても別端末からの送信と区別できません。再送すると重複する可能性があります。','Delivery is uncertain. Identical text in the history could be from another device. Sending again may duplicate it.')+'</p><button type="button" id="support-retry" class="secondary">'+t('重複の可能性を承知して再入力','Allow retry despite duplicate risk')+'</button><button type="button" id="support-discard" class="secondary">'+t('入力内容を破棄','Discard draft')+'</button></div></section>';
}
function supportButtons(){
 const input=$('#support-input'),send=$('#support-send');
 if(!input||!send)return;
 input.disabled=!a||!supportView||!!supportView.thread.blocked||supportUncertain;
 const review=$('#support-review');if(review)review.hidden=!(supportUncertain&&supportReview);
 if(supportFileOperation)input.disabled=true;
 supportPicker?.setDisabled(input.disabled||!supportFilesIntake);supportPicker?.setCount(supportFiles.length);
 send.disabled=input.disabled||supportUncertain||(!supportFilesIntake&&supportFiles.length>0)||!input.value.trim()||input.value.length>800;
}
function supportFeedback(text){supportResult=text;const result=$('#support-result');if(result)result.textContent=text;}
function syncSupport(keepScroll=false){
 const slot=$('#support-messages');if(!slot||!a)return;
 const thread=supportView?.thread, status=$('#support-state');
 const oldHeight=slot.scrollHeight,oldTop=slot.scrollTop;
 slot.innerHTML=supportView?supportBubbles(supportView):hint(t('やり取りを取得できません。最新の返信を確認してください。','Conversation unavailable. Check replies to retry.'));
 slot.scrollTop=keepScroll?Math.max(0,oldTop+slot.scrollHeight-oldHeight):slot.scrollHeight;
 const older=$('#support-older');if(older)older.hidden=!(supportView?.more&&supportView.messages.length);
 status.textContent=!thread?t('未取得','Not loaded'):thread.blocked?t('新規受付停止中','Messages paused'):thread.status==='resolved'?t('対応済み','Resolved'):supportView.messages.at(-1)?.sender==='member'?t('返信待ち','Awaiting reply'):supportView.messages.length?t('運営から返信あり','Operator replied'):t('受付中','Open');
 const input=$('#support-input');if(input&&input.value!==supportDraft)input.value=supportDraft;
 $('#support-count').textContent=supportDraft.length+' / 800';$('#support-result').textContent=supportResult;
 supportButtons();renderSupportFiles();
}
function refreshSupport(){
 if(!a||!$('#member-support'))return;
 const account=a;
 return perform(async()=>{
  supportFeedback(t('読み込み中…','Loading…'));
  try{
   const fresh=await desk.support();if(!await confirmSupportScope(account))return;
   if(a!==account)return;
   supportView=fresh;supportReview=supportUncertain;supportFeedback(supportUncertain?t('履歴を更新しました。送信済みか確定できないため、再試行か破棄を選択してください。','History refreshed. Delivery is uncertain; choose whether to retry or discard.'):t('最新のやり取りを表示しています。','Showing the latest messages.'));if(!await loadSupportFiles(account,fresh.messages,true))return;syncSupport();
  }catch(e){
   if(a!==account)return;if(supportScopeFailure(e)||!await confirmSupportScope(account))return;
   supportView=null;supportReview=false;supportFeedback(t('取得できませんでした。再度お試しください。','Could not load messages. Try again.'));syncSupport();
  }
 });
}
function olderSupport(){
 if(!a||!$('#member-support')||!supportView?.more||!supportView.messages.length)return;
 const account=a,before=supportView.messages[0].id;
 return perform(async()=>{
  supportFeedback(t('読み込み中…','Loading…'));
  try{
   const older=await desk.support(before);if(!await confirmSupportScope(account))return;
   if(a!==account||!supportView||supportView.messages[0]?.id!==before)return;
   if(!Array.isArray(older.messages)||older.messages.some(m=>!Number.isSafeInteger(m.id)||m.id>=before))throw Error('history');
   supportView={...supportView,thread:older.thread,messages:[...older.messages,...supportView.messages],more:older.more===true};
   if(!await loadSupportFiles(account,older.messages,false))return;supportFeedback(t('以前のやり取りを表示しました。','Older messages loaded.'));syncSupport(true);
  }catch(e){
   if(a!==account)return;if(supportScopeFailure(e)||!await confirmSupportScope(account))return;
   supportView=null;supportReview=false;supportFeedback(t('取得できませんでした。再度お試しください。','Could not load older messages. Try again.'));syncSupport();
  }
 });
}
function sendSupport(){
 const input=$('#support-input');
 if(!input||!a||!supportView||supportView.thread.blocked||supportUncertain)return;
 const value=input.value.trim(),account=a;if(!value||value.length>800)return;
 supportDraft=input.value;
 if(supportFiles.length)return sendSupportWithFiles();
 return perform(async()=>{
  supportFeedback(t('送信中…','Sending…'));
  try{
   const sent=await desk.sendSupport(value);if(!await confirmSupportScope(account))return;
   if(a!==account)return;
   supportView=sent;supportDraft='';supportUncertain=false;supportReview=false;if(!await loadSupportFiles(account,sent.messages,true))return;supportFeedback(t('送信しました。返信はここで確認できます。','Sent. Check here for replies.'));syncSupport();
  }catch(e){
   if(a!==account)return;
   if(supportScopeFailure(e)||!await confirmSupportScope(account))return;
   // A response may have been lost after commit. Do not allow a blind duplicate.
   supportUncertain=true;supportReview=false;supportFeedback(t('送信を確認できませんでした。最新の返信を確認し、送信済みか確かめてください。','Could not confirm sending. Check the latest messages before sending again.'));syncSupport();
  }
 });
}
function supportFilesHTML(messageId){
 const rows=supportFileRows.get(messageId)||[];
 return rows.map(item=>item.expired===1?'<small class="support-file-row">'+t('添付の保存期限が終了','Attachment expired')+'</small>':'<button type="button" class="secondary support-file-row" data-support-download="'+item.id+'">'+esc(item.filename)+' · '+sizeLabel(item.bytes)+' · '+t('保存','Download')+'</button>').join('');
}
async function loadSupportFiles(account,messages,reset){
 clearSupportDownload();if(reset)supportFileRows.clear();
 const ids=messages.map(m=>m.id);supportFilesEnabled=false;supportFilesIntake=false;let intake=true;
 try{
  for(let i=0;i<Math.max(ids.length,1);i+=50){
   const group=ids.slice(i,i+50),data=await desk.supportAttachmentList(group);
   if(!await confirmSupportScope(account))return false;
   intake=intake&&data.intakeReady===true;const rows=attachmentRows(data,group);for(const id of group)supportFileRows.set(id,rows.filter(x=>x.message_id===id));
  }
  supportFilesEnabled=true;supportFilesIntake=intake;return true;
 }catch(e){if(a!==account||supportScopeFailure(e)||!await confirmSupportScope(account))return false;
  supportFileRows.clear();return true; // text-only history remains usable; no stale file links.
 }
}
function renderSupportFiles(){
 const box=$('#support-selected'),status=$('#support-file-status');if(!box||!status)return;
 box.innerHTML=supportFiles.map((record,i)=>'<div class="support-file-row"><span>'+esc(record.file.name)+' · '+sizeLabel(record.file.size)+'</span><button type="button" class="secondary" aria-label="'+esc(t('外す：','Remove: ')+record.file.name)+'" data-support-remove="'+i+'" '+(supportFileOperation?'disabled':'')+'>'+t('外す','Remove')+'</button></div>').join('');
 if(supportFileOperation)box.innerHTML+='<button type="button" class="secondary" id="support-file-retry">'+t('同じ送信を確認・再試行','Retry the same submission')+'</button><button type="button" class="secondary" id="support-file-discard">'+t('保留中の入力を破棄','Discard pending draft')+'</button>';
 status.textContent=!supportFilesEnabled?t('添付機能は未接続です。本文のみ利用できます。','Attachments unavailable. Text-only messages remain available.'):!supportFilesIntake?t('自動削除の確認が取れないため新規添付は停止中です。本文のみ送信する場合は選択した添付を外してください。期限内の添付は保存できます。','New attachments are paused pending cleanup verification. Remove selected files to send text only. Existing unexpired attachments remain downloadable.'):'';
 for(const b of box.querySelectorAll('[data-support-remove]'))b.onclick=()=>{if(!supportFileOperation){supportFiles.splice(Number(b.dataset.supportRemove),1);renderSupportFiles();supportButtons();}};
 const retry=$('#support-file-retry');if(retry)retry.onclick=()=>sendSupportWithFiles(true);
 const discard=$('#support-file-discard');if(discard)discard.onclick=()=>{if(!window.confirm(t('送信済みの場合もあります。保留中の入力を破棄しますか？','It may have been sent. Discard the pending draft?')))return;supportFileOperation=null;supportFiles=[];supportDraft='';supportFeedback(t('保留中の入力を破棄しました。','Pending draft discarded.'));syncSupport();};
 for(const b of document.querySelectorAll('#support-messages [data-support-download]'))b.onclick=()=>downloadSupportFile(b.dataset.supportDownload);
}
function downloadSupportFile(id){
 if(!a||!supportFilesEnabled)return;
 const account=a,record=[...supportFileRows.values()].flat().find(x=>x.id===id&&x.expired===0);
 if(!record)return;
 return perform(async()=>{clearSupportDownload();try{
  const blob=await desk.supportAttachmentDownload(id);if(!await confirmSupportScope(account))return;
  const slot=$('#support-download-ready');if(!slot||a!==account||!['home','support'].includes(page))return;
  supportDownloadCleanup=offerDownload(blob,record,supportDownloadUrls,slot,t('保存する：','Save file: ')+record.filename,()=>a===account&&!busy&&!needsCheck&&slot.isConnected&&document.visibilityState==='visible'&&['home','support'].includes(page));
 }catch(e){if(a!==account||supportScopeFailure(e)||!await confirmSupportScope(account))return;supportFeedback(fileError(e.message,t));}});
}
function sendSupportWithFiles(retry=false){
 if(!a||!supportView||supportView.thread.blocked||!supportFilesEnabled||(!retry&&!supportFilesIntake)||(!supportFiles.length&&!supportFileOperation))return;
 const account=a;if(supportFileOperation&&!retry)return;
 const saved=supportFileOperation;
 const files=supportFiles.slice();
 return perform(async()=>{
  const controller=new AbortController();supportFileController=controller;
  let committing=!!saved,dialog=null;
  try{
   if(!saved){
    dialog=document.createElement('dialog');supportFileDialog=dialog;dialog.className='support-upload-dialog';
    const label=document.createElement('p');label.textContent=t('添付ファイルを送信準備中…','Preparing attachments…');
    const cancel=document.createElement('button');cancel.type='button';cancel.textContent=t('中止','Cancel');cancel.onclick=()=>controller.abort();dialog.addEventListener('cancel',e=>{e.preventDefault();controller.abort();});
    dialog.append(label,cancel);document.body.append(dialog);dialog.showModal();
    await attemptUpload((record,signal)=>desk.supportAttachmentUpload(record,signal),files,controller.signal,()=>a===account);
    if(!await confirmSupportScope(account))return;
    if(controller.signal.aborted)throw Error('cancelled');
    // From this point a commit may have happened: retry the identical immutable operation only.
    supportFileOperation=operation(supportDraft,files);
    committing=true;dialog.remove();supportFileDialog=null;dialog=null;
   }
   supportFeedback(t('メッセージを送信中…','Sending message…'));
   receipt(await desk.supportAttachmentSend(supportFileOperation));
   if(!await confirmSupportScope(account))return;
   supportFileOperation=null;supportFiles=[];supportDraft='';supportFeedback(t('送信しました。返信はここで確認できます。','Sent. Check here for replies.'));
   const fresh=await desk.support();if(!await confirmSupportScope(account))return;
   supportView=fresh;if(!await loadSupportFiles(account,fresh.messages,true))return;syncSupport();
  }catch(e){
   if(a!==account||supportScopeFailure(e)||!await confirmSupportScope(account))return;
   if(e.message==='cleanup')supportFilesIntake=false;
   if(committing&&supportFileOperation)supportFeedback(t('送信結果が不明です。同じ送信の再試行だけが可能です。','Delivery is uncertain. Retry only the identical submission.')+' '+fileError(e.message,t));
   else supportFeedback(fileError(controller.signal.aborted?'cancelled':e.message,t));
   syncSupport();
  }finally{dialog?.remove();if(supportFileController===controller)supportFileController=null;if(supportFileDialog===dialog)supportFileDialog=null;}
 });
}
function home(){
 const all=t('すべて見る','View all');
 const soft=watched().slice(0,3).map(id=>softRow(id,true)).join('');
 const articlesView=saved(articles).slice(0,3).map(item).join(''),gamesView=saved(games).slice(0,3).map(item).join('');
 return memberNotices()+memberCard(false)+'<div class="workbook"><section class="desk-section">'+wrap('soft',t('ソフト管理','Software'),link('software',t('一覧・PDF出力','Manage & export')))+
 (soft||link('software',t('使用中のソフトを追加','Add your software')))+
 '</section><div class="desk-pair"><section class="desk-section">'+wrap('star',t('お気に入り記事','Favorite articles'),link('favorites',all))+
 (articlesView||empty(t('お気に入りはまだありません。','No favorites yet.')))+btn('find',ic('add',17)+t('記事を探す','Find articles'),'more')+
 '</section><section class="desk-section">'+wrap('games',t('お気に入りゲーム','Favorite games'),link('games',t('全ゲーム','All games')))+(gamesView||empty(t('星を付けたゲームがここに並びます。','Star a game to add it here.')))+
 '</section></div>'+showcase()+'</div>'+supportCard();
}
import {favoriteThumbs} from './favorite-thumbs.mjs';
const thumbs=favoriteThumbs[en?'en':'ja'];
function settings(){
 const row=(icon,text,details,target)=>'<a class="setting" href="'+target+'"><span>'+glyph(icon,21)+'</span><span><b>'+text+'</b><small>'+details+'</small></span>'+ic('go',18)+'</a>';
 return displayCard(false)+'<section class="workbook account-panel"><div class="desk-section">'+
 '<h2>'+t('会員情報と設定','Membership & settings')+'</h2>'+
 row('user',t('プロフィール','Profile'),t('表示名・アイコン・国や地域を変更','Change your name, icon and country or region'),'#profile')+
 row('medal',t('会員証とバッジ','Member card & badges'),t('名前の横に飾るバッジを3個まで選択・並べ替え','Choose and arrange up to three badges'),'#numbers')+
 row('soft',t('ソフト管理','Software'),t('登録バージョン・更新確認日・一覧のPDF出力','Versions, update checks and PDF export'),'#software')+
 row('book',t('会員規約とプライバシー','Membership terms & privacy'),t('会員情報の取り扱いとお問い合わせ','Your data and how to reach us'),policyBase+(en?'en/':'')+'privacy-policy/#member-terms')+
 btn('guide',glyph('help',18)+t('使い方を見直す','View the guide'),'more')+'</div>'+
 '<div class="desk-section"><div class="line"><h2>'+glyph('lock')+t('ログイン管理','Sign-in & devices')+'</h2><div class="row">'+btn('logout',t('ログアウト','Sign out'))+btn('logoutAll',t('全端末からログアウト','Sign out everywhere'))+'</div></div></div>'+
 (ownerAccount()?'':'<details class="desk-section closure"><summary>'+t('退会について','Account closure')+'</summary>'+
 hint(t('申請するとプロフィールが非表示になり、30日後に会員データの削除対象になります。ブラウザ内のゲーム記録は残ります。','Your profile will be hidden. Account data becomes eligible for deletion after 30 days. Game saves stay in this browser.'))+
 btn('close',t('退会を申請する','Request account closure'),'danger')+'</details>')+'</section>';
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
 const icon=$('input[name="icon"]:checked').value,photo=photoDraft,country=$('#country-preference')?.value;
 const previousCountry=countrySelection(a?.country),countryChanged=selectableCountry(country)&&country!==previousCountry;
 if(!selectableCountry(country)&&!(country==='LEGACY'&&!create&&previousCountry==='LEGACY'))return;
 const rename=!create&&name!==a.name;
 if(create?!verifiedDemo:!a?.active)return;
 if(rename&&lockedName()){flash(nameHelp());return}
 if($('#review-dialog'))return;
 const d=document.createElement('dialog');d.id='review-dialog';d.setAttribute('aria-labelledby','review-title');
 const picture=photo?'<span class="avatar portrait"><img width="72" height="72" alt="" src="'+esc(photo)+'"></span>':avatar(icon);
 const title=create?t('この内容で進めていいですか？','Is everything correct?'):rename?t('表示名を変更しますか？','Change your display name?'):t('プロフィールを保存しますか？','Save your profile?');
 const note=create?t('表示名、国・地域、プロフィール画像はあとから変更できます。初回の名前変更はすぐにできます。','You can edit your name, country or region, and picture later. Your first name change is available immediately.'):
 rename?t('元の名前は30日間、あなただけが再利用できます。変更した時点から3日間（72時間）は、表示名を変更できません。プロフィール画像はいつでも変更できます。','Your old name is held for you for 30 days. After this change, you’ll need to wait 72 hours (3 days) to rename again. You can change your picture anytime.'):
 t('画像の変更は、表示名の変更期限に影響しません。','Changing your picture won’t affect the name change timer.');
 d.innerHTML='<h2 id="review-title">'+title+'</h2><div class="review-id">'+picture+'<div><small>'+t('みんなに見える名前','Public display name')+'</small><strong>'+esc(name)+'</strong></div></div><p>'+note+'</p>'+
 '<p>'+t('国・地域：','Country or region: ')+esc(t(...(country==='LEGACY'?countryLabel(a?.country):countryLabel(country))))+(country==='LEGACY'?t('（従来設定・変更なし）',' (previous, unchanged)'):'')+'</p><div class="review-actions"><button type="button" class="secondary" autofocus>'+t('修正する','Edit')+'</button><button type="button" class="primary">'+(create?t('この内容で進む','Continue'):rename?t('変更する','Confirm change'):t('保存する','Save'))+'</button></div>';
 root.append(d);
 d.addEventListener('close',()=>d.remove(),{once:true});
 d.querySelector('.secondary').onclick=()=>d.close();
 d.querySelector('.primary').onclick=()=>{
   if(!form.isConnected||input.value.trim().normalize('NFC')!==name||!checkDisplay()||photoDraft!==photo||$('#country-preference')?.value!==country||$('input[name="icon"]:checked').value!==icon){d.close();return}
   if(rename&&lockedName()){d.close();flash(nameHelp());return}
   d.close();d.remove();
   perform(async()=>{
     const changes={name,icon};
     if(countryChanged)changes.country=country;
     if(photo!==(a?.photo||''))changes.photo=photo?await pixels(photo):'';
     const draft=!create?cleanAppearance(appearanceDraft):null;
     await desk.save(changes);
     if(draft){try{await applyAppearance(draft)}catch(e){await refresh('profile');flash(t('名前・アイコンは保存済みですが、カバーと背景は保存できませんでした。','Name and icon saved; cover and background could not be saved.'));return}}
     await refresh('home');
     // Only a confirmed new selection changes the initial display language.
     // Manual language links and unchanged previous settings remain independent.
     if(countryChanged&&suggestedLanguage(country)!==(en?'en':'ja')){
       window.location.assign(suggestedLanguage(country)==='ja'?'/mypage/#home':'/en/mypage/#home');return;
     }
     if(create)setTimeout(()=>{if(a&&page==='home'&&root.isConnected)tour()},0);
     else flash(t('保存しました','Saved'));
   });
 };
 d.showModal();
}

let waiting=false,fromMail=false,resendAfter=0,lastAddress='',recovering=false;
let tourEnd=null;
let a=null,page='join',previewCode='',verifiedDemo=false,address=trial?.address||'';
let timer,editId='',favoriteTab='articles',query='',limit=12,busy=false,checked='',pending=0,debounce;
const pages={
 home:['home',t('ホーム','Home')], software:['soft',t('ソフト管理','Software')],
 favorites:['star',t('お気に入り','Favorites')],comments:['note',t('自分のコメント','My comments')],
 games:['games',t('ゲーム','Games')],settings:['user',t('アカウント管理','Account')],alerts:['bell',t('お知らせ','Notifications')], numbers:['trophy',t('会員番号とバッジ','Member IDs & badges')], catalog:['trophy',t('バッジ図鑑','Badge collection')],
profile:['user',t('プロフィール','Profile')],support:['note',t('相談','Support')]};
async function call(route,body={},options={}){
 const raw=options.raw;
 const res=await fetch('/member-api/'+route,{method:'POST',headers:{'X-DC-Account':'1','Content-Type':'application/json',...options.headers,...(raw?{'X-DC-Scope':body.scope}:{})},body:raw||JSON.stringify(body),cache:'no-store',credentials:'same-origin',redirect:'error',signal:options.signal});
 if(res.ok&&options.binary)return res.blob();
 const json=await res.json();
 if(!res.ok)throw Error(json.error);
 return json;
}
const desk=memberDesk(call,[...games.keys()]);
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
 appearanceSaved=defaults();appearanceRevision=0;appearanceReady=false;clearSupportState();setCatalog({});reviewTiers={shelf:0,watcher:0,debut:0};recovering=false;resetFilters();
 lastAddress='';resendAfter=0;
 fromMail=false;waiting=false;
 closingAt=0;
 a=null;previewCode='';verifiedDemo=false;address=trial?.address||'';photoDraft='';editId='';query='';favoriteTab='articles';
 history.replaceState(null,'',location.pathname+'#login');draw();
}
const sessionSignal=typeof window.BroadcastChannel==='function'?new window.BroadcastChannel('dc-members-session'):null;
let needsCheck=false,sessionGeneration=0,favoriteCheck=false;
const checkingFavorites=()=>!!a&&location.hash==='#favorites'&&!document.hidden;
function recheck(passiveFavorite=false){
 clearSupportDownload();if(!a&&!verifiedDemo&&!closingAt)return;
 if(busy){if(!passiveFavorite||!favoriteCheck)needsCheck=true;return}
 return perform(async()=>{
   const before=a,generation=sessionGeneration;
   favoriteCheck=checkingFavorites();
   root.hidden=true;
   try{
     if(favoriteCheck){
       const latest=await desk.refreshFavorites();
       if(generation!==sessionGeneration)return;
       if(a!==before||latest.view?.number!==before.number||latest.view?.kind!==before.kind||latest.view?.screen!=='home')throw Error('changed');
       if(latest.changed){
         const v=latest.view;
         a={...v,photo:displayPhoto(v.photoRGBA),active:true};
         draw();
       }
     }else await desk.recheck();
   }catch(e){
     if(generation!==sessionGeneration)return;
     clear();
     if(e.message!=='login')throw e;
   }finally{
     favoriteCheck=false;
     // A cross-tab account-change signal arrived while the read was pending.
     // Keep old UI hidden until perform() completes its queued scope recheck.
     if(generation===sessionGeneration)root.hidden=false;
   }
 });
}
if(sessionSignal)sessionSignal.onmessage=()=>{sessionGeneration++;recheck();};
window.addEventListener('focus',()=>recheck(checkingFavorites()));
window.addEventListener('pagehide',clearSupportDownload);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)clearSupportDownload();
 else if(checkingFavorites())recheck(true);
});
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
 // Erase any prior account's UI state before hydrating the authenticated account.
 a=null;appearanceSaved=defaults();appearanceRevision=0;appearanceReady=false;clearSupportState();setCatalog({});
 closingAt=view.screen==='closure'?view.closedAt:0;
 if(closingAt){verifiedDemo=false;previewCode='';draw();return}
 fromMail=false;waiting=false;lastAddress='';address='';verifiedDemo=view.screen==='setup';previewCode='';
 a=verifiedDemo?null:{...view,photo:displayPhoto(view.photoRGBA),active:true};
 if(a){
  const resources=await Promise.allSettled([desk.softwareCatalog(),desk.appearance(),desk.support()]);
  if(resources[0].status==='fulfilled')setCatalog(resources[0].value.records,resources[0].value.ownerTestAvailable);
  if(resources[1].status==='fulfilled'){const v=resources[1].value;appearanceSaved=cleanAppearance(v);appearanceRevision=v.revision;appearanceReady=true;}
  if(resources[2].status==='rejected'&&supportScopeFailure(resources[2].reason))return;
  if(!await confirmSupportScope(a))return;
  if(resources[2].status==='fulfilled'){supportView=resources[2].value;if(!await loadSupportFiles(a,supportView.messages,true))return;}
 }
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
const medalCatalog={
 shelf:['#4ea3ff','FIELD 01','field',t('現場の本棚','Field library'),t('記事を3件お気に入りに追加','Save 3 articles')],
 watcher:['#30e39c','SOFT 01','software',t('更新ウォッチャー','Update watcher'),t('使用ソフトを2本登録','Track 2 products')],
 debut:['#c184ff','TALK 01','comments',t('コメント交流','Comment contributor'),t('公開されたコメント数','Published comments')],
 rush:['#ff555d','GAME 02','games',t('電工サバイバー','Volt Rush'),t('最初のステージをクリア','Clear the first stage in Volt Rush')],
 archive:['#ff7ab6','FIELD 02','field',t('技術資料コレクター','Reference collector'),t('記事を5件お気に入りに追加','Save 5 articles')],
 suite:['#36ecec','SOFT 02','software',t('制御ソフト通','Control specialist'),t('使用ソフトを3本登録','Track 3 products')],
 master:['#66baff','MASTER','master',t('現場マイスター','Field master'),t('記事・ソフト管理の両方を最上級まで育てる','Reach the top tier in both article and software growth')],
 founder:['#ffce56','FIRST 15','numbers',t('創設メンバー','Founding member'),t('一般登録を完了した最初の15名限定','Only the first 15 members to register')]
};


let reviewTiers={shelf:0,watcher:0,debut:0};
function growthCounts(){return {shelf:a?.stars.filter(id=>articles.has(id)).length||0,watcher:a?watched().length:0,debut:0}}
function updateGrowth(){reviewTiers={shelf:0,watcher:0,debut:0,...(a?.tiers||{})}}
function badgeImage(id,size,tier){
 const item=medalCatalog[id],level=tier??(growth.thresholds[id]?reviewTiers[id]||1:3),small=level<3&&growth.thresholds[id];
 const source=(small?'levels/':'')+id;
 const label=item[3]+(growth.thresholds[id]?' · '+t('段階','Tier')+' '+level:'');
 return '<img class="review-medal tier-'+level+'" src="/mypage/pins/'+source+'.webp?v=14" alt="'+esc(label)+'" title="'+esc(label)+'" width="'+size+'" height="'+size+'">';
}
const officialBadges=()=>desk.view()?.kind==='official';
const activeBadge=id=>['shelf','watcher','debut','master','founder'].includes(id)||(officialBadges()&&id==='rush');
const earnedBadge=id=>!!a?.earned?.includes(id)&&(id!=='rush'||officialBadges());
const badgeDescription=id=>officialBadges()?t('運営特別付与（一般会員の獲得条件とは別）','Special operator grant (separate from member achievements)'):id==='founder'&&desk.view()?.kind==='personal'?t('運営者の個人記念枠（一般会員の先着15名とは別）','Personal owner commemorative grant (separate from the first 15 regular members)'):medalCatalog[id][4];
const shownBadges=()=>growth.canonicalPins(a.display).filter(earnedBadge).slice(0,3);
const reviewMemberNumber=n=>String(n);
// Pure rendering helpers, scoped to signed-in My Page.
const memberIcons={
 medal:'M6 2h4l2 5 2-5h4l-4 8M6 2l4 8M18 16a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM12 14v4m-2-2h4',
 id:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM6 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm-1 5q3-4 6 0M14 10h5m-5 4h4',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM2 12h20M12 2C6 7 6 17 12 22 18 17 18 7 12 2Z',
 lock:'M7 10V8a5 5 0 0 1 10 0v2M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm6 4v3',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM9 9a3 3 0 1 1 5 2.3c-1.3 1-2 1-2 2.7m0 3h.01',
 gear:'M10 2h4l.6 2.7 2.3 1.4 2.6-.8 2 3.4-2 2v2.6l2 2-2 3.4-2.6-.8-2.3 1.4L14 22h-4l-.6-2.7-2.3-1.4-2.6.8-2-3.4 2-2v-2.6l-2-2 2-3.4 2.6.8 2.3-1.4zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
 x:'M6 6l12 12M6 18 18 6'
};
const glyph=(key,size=20)=>memberIcons[key]?'<svg width="'+size+'" height="'+size+'" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+memberIcons[key]+'"/></svg>':ic(key,size);
function menuRail(){
 const here=page==='numbers'?'catalog':page==='profile'?'settings':page;
 const updates=updateIds().length;
 const links=[
 ['home','home',t('ホーム','Home')],['catalog','medal',t('バッジ図鑑','Badges')],
 ['favorites','star',t('お気に入り','Favorites')],['software','soft',t('ソフト管理','Software')],
 ['games','games',t('ゲーム','Games')],['settings','gear',t('アカウント','Account')],['support','note',t('相談','Support')]
 ];
 return '<aside class="card side"><nav aria-label="'+title+'">'+links.map(([key,icon,label])=>
 '<a href="#'+key+'"'+(here===key?' aria-current="page"':'')+'>'+glyph(icon,21)+'<span>'+label+'</span>'+(key==='software'&&updates?'<span class="software-update-count" aria-label="'+t(updates+'件の更新あり',updates+' updates available')+'">'+updates+'</span>':'')+'</a>').join('')+
 '</nav><div class="help-link">'+btn('guide',glyph('help',19)+t('使い方','Guide'),'more')+'</div></aside>';
}
function memberHeading(){
 const label=page==='home'?t('マイページ','My Page'):page==='numbers'?t('バッジを飾る','Arrange badges'):pages[page][1];
 return '<div class="topline member-title"><h1>'+label+'</h1>'+(page==='home'||page==='settings'?themeSwitch():'')+'<div class="row">'+
 '<a class="lang-choice" href="'+t('/en/mypage/','/mypage/')+'#'+page+'">'+glyph('globe',16)+t('English','日本語')+'</a></div></div>'+ownerSwitch();
}
function inlinePins(){
 const ids=shownBadges();
 if(!ids.length)return '';
 return '<a class="review-pins" href="#numbers" aria-label="'+esc(t('バッジを飾る','Arrange badges')+' · '+ids.map(id=>medalCatalog[id][3]).join('、'))+'">'+ids.map(id=>badgeImage(id,26)).join('')+'</a>';
}
function passArt(){
 return '<span aria-hidden="true" class="pass-image"><span class="art-crop"></span></span>'+
 '<svg class="trace" width="360" height="250" viewBox="0 0 360 250" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M15 36h83L135-1M37 52h72L161 0M74 68h41l45-45h45l24-24M165 85l32-32h40l54-54M325 162h-71l-47 47h-49l-41 41M286 138h-44l-52 52h-47l-60 60M240 119h-16l-53 53h-36l-77 77M174 149h-48L25 250"/><g fill="currentColor"><circle cx="15" cy="36" r="3"/><circle cx="37" cy="52" r="3"/><circle cx="74" cy="68" r="3"/><circle cx="165" cy="85" r="3"/><circle cx="174" cy="149" r="3"/><circle cx="158" cy="209" r="3"/></g></svg>';
}
const ownerAccount=()=>['personal','official'].includes(desk.view()?.kind);
function ownerSwitch(){
 const kind=desk.view()?.kind;if(!ownerAccount())return '';
 const roles=[['official',t('運営','Official'),'F'],['personal',t('個人','Personal'),'0']];
 return '<div class="owner-switch" role="group" aria-label="'+t('運営者アカウント切替','Owner account switch')+'">'+roles.map(([id,label,number])=>{
  const body='<span class="owner-slot">'+number+'</span><span>'+label+'</span>';
  return id===kind?'<span class="owner-choice current" aria-current="true">'+body+'<small>'+t('利用中','Active')+'</small></span>':btn('switchOwner',body,'owner-choice', 'aria-label="'+esc(t(label+'アカウントへ切替','Switch to '+label+' account'))+'"');
 }).join('')+'</div>';
}
function displayCard(editing){
 const show=editing?['catalog','book',t('図鑑から選ぶ','Choose badges')]:['numbers','medal',t('バッジを飾る','Arrange badges')];
 return '<section class="member-pass card">'+passArt()+
 '<div class="credential">'+glyph('bolt',20)+'<b>DENKI CONTROL</b><span>'+t('会員証','Member card')+'</span></div>'+
 '<div class="pass-person"><a href="#profile" class="profile-face" aria-label="'+t('アイコンを変更','Edit icon')+'">'+userAvatar()+'</a><div class="person-info"><div class="review-name"><strong>'+esc(a.name)+'</strong>'+inlinePins()+'</div>'+
 '<div class="pass-number"><span>'+t('会員番号','Member ID')+'</span><span class="member-number-text">'+esc(reviewMemberNumber(a.number))+'</span></div></div></div>'+
 '<div class="pass-actions"><a class="pass-edit" href="#profile">'+ic('edit',17)+t('プロフィール編集','Edit profile')+'</a><a class="pass-pins" href="#'+show[0]+'">'+glyph(show[1],18)+show[2]+'</a></div></section>';
}
const availableMedals=()=>growth.badgeFamilies.filter(activeBadge);
function medalCount(){
 const all=availableMedals(), n=all.filter(earnedBadge).length;
 return '<span class="earned-count"><span>'+n+' / '+all.length+'</span> '+t('獲得','earned')+'</span>';
}
function stateMark(id){
 if(id==='founder')return earnedBadge(id)?t('獲得済み','Earned'):t('先着15名限定','First 15 only');
 return earnedBadge(id)?(growth.thresholds[id]?t('段階','Tier')+' '+reviewTiers[id]+'/3':t('獲得済み','Earned')):activeBadge(id)?t('未獲得','Locked'):t('準備中','Coming soon');
}
function artButton(id,size,summary){
 const m=medalCatalog[id],earned=earnedBadge(id),active=activeBadge(id);
 const state=earned?'earned':active?'locked':'future';
 return '<button class="medallion '+state+(summary?' mini-medal':' review-medal-art')+'" type="button" data-act="inspect:'+id+'" title="'+esc(m[3])+'" aria-label="'+esc(m[3]+' · '+stateMark(id)+' · '+t('詳細','Details'))+'">'+
 '<span class="art-field">'+badgeImage(id,size)+(!earned&&active?'<span class="lock-mark">'+glyph('lock',14)+'</span>':'')+'</span>'+
 (summary?'<span class="badge-caption">'+m[3]+'</span>':'')+'</button>';
}
function showcase(){
 return '<section class="card collection"><div class="line heading"><h2>'+glyph('medal',23)+t('バッジ図鑑','Badge collection')+'</h2>'+medalCount()+'<a href="#catalog" class="more">'+t('すべて見る','View all')+'</a></div>'+
 '<div class="showcase">'+availableMedals().map(id=>artButton(id,64,true)).join('')+'</div></section>';
}
function stageDisplay(id){
 const stages=growth.thresholds[id];if(!stages)return '';
 const count=growthCounts()[id],rank=reviewTiers[id]||0,unit=id==='watcher'?t('本',' software'):t('件','');
 const labels=[t('初級','Bronze'),t('中級','Silver'),t('上級','Gold')];
 const next=stages[rank];
 const progress=officialBadges()?badgeDescription(id):id==='debut'?t('公開コメントの実績連携は準備中です。','Published comment achievements are coming soon.'):(next?t('現在 '+count+unit+' · 次の段階まであと'+Math.max(0,next-count)+unit,count+' so far · '+Math.max(0,next-count)+' to next tier'):t('最上級に到達','Highest tier reached'));
 return '<div class="badge-tiers"><div class="badge-tier-grid">'+stages.map((n,i)=>'<div class="badge-tier '+(rank>=i+1?'reached':'unreached')+'">'+badgeImage(id,48,i+1)+'<strong>'+labels[i]+'</strong><small>'+n+unit+'</small>'+(rank===i+1?'<span class="tier-current">'+t('現在','Current')+'</span>':'')+'</div>').join('')+'</div><p class="tier-progress">'+esc(progress)+'</p></div>';
}
function badgeCatalog(){
 const tile=id=>{
   const item=medalCatalog[id],shown=shownBadges().includes(id),owned=earnedBadge(id);
   return '<article class="review-medal-tile '+(shown?'on-pass':'')+'"><div class="tile-top">'+tag(stateMark(id),owned?'ok':'')+
   (shown?'<span class="worn">'+ic('check',15)+t('表示中','On card')+'</span>':'')+'</div>'+
   (growth.thresholds[id]?'<h3>'+item[3]+'</h3>'+stageDisplay(id):artButton(id,82,false)+'<h3>'+item[3]+'</h3><p>'+(id==='founder'||activeBadge(id)?badgeDescription(id):t('獲得条件は準備中です。','Earning details are coming soon.'))+'</p>')+
   (owned?btn('pin:'+id,shown?t('会員証から外す','Remove from card'):t('会員証に飾る','Add to card'),(shown?'secondary':'primary')+' mini'):'')+'</article>';
 };
 const cards=(id,label,ids)=>'<section class="card gallery badge-family" id="'+id+'"><div class="line heading"><h2>'+glyph('medal',23)+label+'</h2></div><div class="review-medal-grid">'+ids.map(tile).join('')+'</div></section>';
 return displayCard(false)+cards('growth-badges',t('成長バッジ','Growth badges'),growth.levels)+cards('special-badges',t(officialBadges()?'達成バッジ':'達成・準備中',officialBadges()?'Achievements':'Achievements & upcoming'),['master','rush'])+cards('commemorative-badges',t('記念バッジ','Commemorative badges'),['founder']);
}
function memberCard(editing){
 const selected=shownBadges();
 const card=displayCard(editing);
 if(!editing)return card;
 const rows=selected.map((id,i)=>'<div class="badge-line"><div class="row"><span class="slot">'+(i+1)+'</span>'+badgeImage(id,46)+'<b>'+medalCatalog[id][3]+'</b></div><div class="row">'+(i>0?btn('move:'+id,t('前へ','Move up'),'secondary mini'):'')+btn('pin:'+id,t('外す','Hide'),'secondary mini')+'</div></div>');
 return card+'<section class="card arrange">'+wrap('trophy',t('名前の横に飾るバッジ','Badges next to your name'),tag(selected.length+' / 3'))+
 hint(t('獲得したバッジを3個まで飾れます。外しても図鑑に残ります。','Choose up to three earned badges. Removing one keeps it in your collection.'))+
 (rows.join('')||empty(t('まだバッジを飾っていません。','No badges displayed.')))+link('catalog',t('バッジ図鑑から選ぶ','Choose from collection'))+'</section>';
}


function inspectBadge(id){
 if(!Object.hasOwn(medalCatalog,id))return;
 const dialog=document.createElement('dialog');
 dialog.className='review-medal-dialog';
 dialog.setAttribute('aria-labelledby','review-badge-title');
 dialog.innerHTML='<h2 id="review-badge-title">'+medalCatalog[id][3]+'</h2>'+tag(stateMark(id),earnedBadge(id)?'ok':'')+badgeImage(id,120)+
 (growth.thresholds[id]?stageDisplay(id):'<p>'+(activeBadge(id)||id==='founder'?badgeDescription(id):t('現在は獲得条件を準備中です。','Not available to earn yet.'))+'</p>')+'<p>'+t('名前横の実寸','Actual size next to name')+'</p>'+
 '<div class="review-name"><b>'+esc(a.name)+'</b>'+badgeImage(id,26)+'</div><form method="dialog"><button type="submit" class="secondary">'+t('閉じる','Close')+'</button></form>';
 // Close through JavaScript because the isolated host prohibits submitting forms.
 dialog.querySelector('button').addEventListener('click',e=>{e.preventDefault();dialog.close()});
 if(earnedBadge(id)){
   const pin=document.createElement('button');
   pin.className='primary';pin.type='button';
   pin.textContent=shownBadges().includes(id)?t('会員証から外す','Remove from card'):t('会員証に飾る','Add to card');
   pin.onclick=()=>{
     dialog.close();
     const trigger=document.createElement('button');
     trigger.dataset.act='pin:'+id;trigger.type='button';trigger.hidden=true;
     root.append(trigger);trigger.click();trigger.remove();
   };
   dialog.querySelector('form').append(pin);
 }
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 root.append(dialog); dialog.showModal();
}
function chooseSwap(id){
 const dialog=document.createElement('dialog');
 dialog.className='review-medal-dialog';
 dialog.setAttribute('aria-labelledby','review-swap-title');
 dialog.innerHTML='<h2 id="review-swap-title">'+t('どれと入れ替えますか？','Which badge should it replace?')+'</h2>'+
 '<p class="row">'+badgeImage(id,34)+medalCatalog[id][3]+'</p>'+
 '<div class="review-swap-list">'+shownBadges().map(k=>'<button type="button" class="secondary row" value="'+k+'">'+badgeImage(k,32)+medalCatalog[k][3]+'</button>').join('')+'</div>'+
 '<button type="button" class="more" value="">'+t('キャンセル','Cancel')+'</button>';
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(b)dialog.close(b.value)});
 dialog.addEventListener('close',()=>{
 const old=dialog.returnValue; dialog.remove(); if(!old)return;
 perform(async()=>{
  if(!earnedBadge(id))return;
  const display=shownBadges();const at=display.indexOf(old);
  if(at<0||display.includes(id))return;
  display[at]=id;await desk.save({display});await refresh();
  flash(t('バッジを入れ替えました','Badge replaced'));
 });
 },{once:true});
 root.append(dialog); dialog.showModal();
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
 return '<form class="card" id="settings-form">'+profile(a.name,a.icon)+(appearanceReady?appearanceControls():hint(t('カバー・背景の保存先に接続できません。','Appearance storage is unavailable.')))+'<button type="button" data-review class="primary">'+t('プロフィールを保存','Save profile')+'</button></form>';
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
 supportPicker=null;clearSupportDownload();tourEnd?.();
 ++pending;++cropVersion;++appearanceGeneration;checked='';
 const active=!!a, name=active?esc(a.name):'';
 if(active)updateGrowth();
 const content={home,favorites,settings,profile:changeProfile,games:browserSaves,software,numbers:()=>memberCard(true),catalog:badgeCatalog,support:supportCard};
 let hash=location.hash.slice(1);
 page=active?(has(content,hash)?hash:'home'):'join';
 photoDraft=page==='profile'?a.photo:'';appearanceDraft=storedAppearance();renderAppearance(appearanceDraft);
 const nav=active?menuRail():'';if(active)chooseLook(look);else delete root.dataset.look;
 const top=(active&&!closingAt)?memberHeading():'<div class="topline"><b>'+title+'</b><div class="row">'+tag(trial?t('端末内の接続テスト','Local integration test'):t('マイアカウント','My account'),'preview')+'<a href="'+((waiting||fromMail)?t('/en/account-check/#code','/account-check/#code'):t('/en/mypage/','/mypage/')+'#'+page)+'">'+t('English','日本語')+'</a></div></div>';
 root.innerHTML=top+(closingAt?pendingClosure():active?'<div class="layout">'+nav+'<div class="content">'+content[page]()+'</div></div>':signup());
 window.dcUpdateAccountMenu?.();refreshPhoto();validate();updateResend();
 if(active&&$('#support-picker'))supportPicker=mountAttachmentPicker($('#support-picker'),{tr:t,enabled:()=>!!a&&!!supportView&&!supportView.thread.blocked&&!supportUncertain&&!supportFileOperation&&supportFilesIntake&&!busy,onSelect:(files,options)=>{try{supportFiles=chooseFiles(supportFiles,files,options);supportFeedback('');}catch(err){supportFeedback(fileError(err.message,t));}renderSupportFiles();supportButtons();}});
 syncSupport();if(active&&$('#member-support')){$('#support-refresh').onclick=refreshSupport;$('#support-older').onclick=olderSupport;$('#support-discard').onclick=()=>{if(!supportUncertain||!supportReview)return;supportDraft='';supportUncertain=false;supportReview=false;supportFeedback(t('入力内容を破棄しました。','Draft discarded.'));syncSupport();};$('#support-retry').onclick=()=>{if(!supportUncertain||!supportReview)return;supportUncertain=false;supportReview=false;supportFeedback(t('重複の可能性があります。内容を確認し、送信は手動で行ってください。','Duplicate risk remains. Review the draft and send manually if needed.'));syncSupport();$('#support-input').focus();};}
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
 const result=await call('request',{email:address,lang:en?'en':'ja',consent:true,...(recovering?{purpose:'recovery'}:{})});
 if(!result.accepted)throw Error('limited');
 trial?.capture(result);
 waiting=true;lastAddress=address;resendAfter=Date.now()+60000;draw();

}
root.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='support-form')return sendSupport();
 if(e.target.id==='request'&&$('#consent').checked){address=$('#mail').value.trim();perform(send)}
 if(e.target.id==='pin-demo')perform(async()=>{
   await call('verify',{code:$('#samplePin').value.trim(),device:$('#deviceKind').value});
   sessionSignal?.postMessage('changed');
   await refresh('home');
 });
 if(e.target.id==='editor'&&page==='software'&&a)perform(saveSoftware);
});
root.addEventListener('keydown',e=>{if(e.target.id==='nickname'&&e.key==='Enter'&&!e.isComposing)e.preventDefault()});
root.addEventListener('input',e=>{
 if(e.target.id==='support-input'){supportDraft=e.target.value;$('#support-count').textContent=supportDraft.length+' / 800';supportButtons();}
 if(e.target.id==='samplePin'&&!e.isComposing){
   const digits=e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,8);
   if(digits!==e.target.value)e.target.value=digits;
 }
 if(e.target.id==='nickname'&&!e.isComposing)validate();
 if(e.target.closest('#editor'))e.target.setCustomValidity('');
 if(e.target.id==='soft-search'){pickLimit=24;filters.text=e.target.value;$('#soft-list').innerHTML=results()}
 if(e.target.id==='filter'){query=e.target.value;limit=12;$('#list').innerHTML=favoriteList()}
});
root.addEventListener('paste',e=>{
 if(e.target.id!=='samplePin')return;
 const digits=e.clipboardData?.getData('text')?.normalize('NFKC').replace(/[\s-]/g,'');
 if(!/^[0-9]{8}$/.test(digits||''))return;
 e.preventDefault();e.target.value=digits;
});
root.addEventListener('change',e=>{
 const k=e.target.dataset.appearanceFile;
 if(k&&['cover','background'].includes(k)){
   const file=e.target.files?.[0];e.target.value='';if(file)importAppearance(k,file);
   return;
 }
 if(e.target.id==='picture'){
   const file=e.target.files?.[0];e.target.value='';if(file)cropPhoto(file);return;
 }
 if(e.target.name==='icon'){photoDraft='';refreshPhoto();return}
 if(['soft-maker','soft-category'].includes(e.target.id)){
   pickLimit=24;filters[e.target.id.slice(5)]=e.target.value;$('#soft-list').innerHTML=results()
 }

});
root.addEventListener('error',e=>{if(e.target.matches('img')&&e.target.closest('.thumb'))e.target.remove()},true);

root.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button||button.closest('dialog'))return;
 if(button.hasAttribute('data-review'))return reviewProfile(button.form);
 const [op,id]=(button.dataset.act||'').split(':');

 if(op==='startRecovery'||op==='stopRecovery'){recovering=op==='startRecovery';waiting=false;fromMail=false;previewCode='';draw();return}
 if(op==='sendDemo')return perform(send);
 if(op==='backDemo'){const saved=address;waiting=false;fromMail=false;previewCode='';draw();$('#mail').value=saved;return}
 if(op==='discard'){++cropVersion;photoDraft='';refreshPhoto();return}
 if(op==='logout'&&(a||closingAt))return window.dcAskSignout(en,window.dcPreviewAccount.logout);
 if((op==='close'&&a)||(op==='restore'&&closingAt)){
   const close=op==='close';
   if(!confirm(close?t('退会を申請しますか？30日後には取り消せません。','Request closure? After 30 days you cannot undo it.'):t('退会申請を取り消して利用を再開しますか？','Cancel closure and resume using this account?')))return;
   return perform(async()=>{
     await desk.closure(close);sessionSignal?.postMessage('changed');
     a=null;closingAt=0;root.innerHTML='';
     await refresh('home');
     if(!close){recovering=false;flash(t('退会申請を取り消しました。','Account closure cancelled.'));}
   });
 }
 if(op==='switchOwner'&&ownerAccount())return perform(async()=>{await desk.switchOwner();a=null;root.innerHTML='';resetFilters();sessionSignal?.postMessage('changed');await refresh('home')});
 if(!a)return;
 if(op==='ownerNotice'&&ownerTestAvailable&&updateIds().includes(id)&&a.software[id]?.notify){if(!confirm(t('登録済みの本人メールアドレスだけに更新通知の検査メールを1通送ります。','Send one test update email to the verified owner mailbox?')))return;return perform(async()=>{await desk.ownerSoftwareTest(id);await refresh();flash(t('送信を受け付けました。受信メールを確認してください。','Delivery accepted. Check the received message.'));});}
 if(op==='guide')return tour();
 if(op==='logoutAll'){
   if(confirm(t('この端末を含むすべての端末からログアウトしますか？','Sign out on all devices, including this one?')))return window.dcPreviewAccount.logout(true);
   return;
 }
 if(op==='appearancePick'){
   const [k,choice]=id.split('/');
   if(page==='profile'&&a&&['cover','background'].includes(k)&&has(k==='cover'?coverOptions:backgroundOptions,choice)){++appearanceGeneration;appearanceDraft[k]=choice;refreshAppearanceDraft(k)}
   return;
 }
 if(op==='appearanceSave')return saveAppearance();
 if(op==='appearanceReset'&&['cover','background'].includes(id)){++appearanceGeneration;appearanceDraft[id]=defaults()[id];return refreshAppearanceDraft(id)}
 if(op==='appearanceCancel'){++appearanceGeneration;appearanceDraft=storedAppearance();refreshAppearanceDraft('cover');refreshAppearanceDraft('background');return flash(t('選択を取り消しました','Changes canceled'))}
 if(op==='look')return chooseLook(id);
 if(op==='pdf'&&page==='software')return perform(exportSoftware);
 if(op==='nextSoft'&&editId==='new'){pickLimit+=24;$('#soft-list').innerHTML=results();return}
 if(op==='today'&&$('#checked-on')){$('#checked-on').value=today();return}
 if(op==='inspect')return inspectBadge(id);
 if(op==='pin'&&earnedBadge(id)&&!shownBadges().includes(id)&&shownBadges().length>=3)return chooseSwap(id);
 if(op==='pin'||op==='move')return perform(async()=>{
   if(!earnedBadge(id))return;
   const display=shownBadges(),at=display.indexOf(id);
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
 if(['add','edit','cancel'].includes(op)&&page==='software'){
   if(op==='edit'&&id&&!has(a.software,id)&&!availableIds.has(id))return;
   editId=op==='cancel'?'':id||'new';resetFilters();draw();
   const area=$('#editor')||$('.inventory');
   area?.scrollIntoView({block:'start'});return
 }
 if(op==='suggest'&&freshVersion(products[editId])){$('#version').value=products[editId][1];$('#version').setCustomValidity('');return}
 if(['remove','notify','unsubscribe'].includes(op)){
   const software=structuredClone(a.software);
   if(op==='remove'){if(!confirm(t('管理から外しますか？','Remove this product?')))return;delete software[id]}
   else if(!software[id])return;else if(op==='unsubscribe'){if(!confirm(t('この製品のメール通知を解除しますか？','Unsubscribe from emails for this product?')))return;software[id].notify=false;}else software[id].notify=!software[id].notify;
   perform(async()=>{await desk.save({software});if(op==='remove')resetFilters();await refresh()});
 }
});
document.addEventListener('click',e=>{
 const link=e.target.closest('a');if(!link)return;
 const u=new URL(link.href);
 if(u.origin===policyBase.slice(0,-1)||verifiedURLs.has(u.href)||
   (link.closest('footer')&&['https://x.com','https://www.instagram.com'].includes(u.origin)))return;
 if(u.origin===location.origin&&!/^\/(en\/)?(mypage|account-check)\//.test(u.pathname)&&!u.pathname.startsWith('//')){
  link.href=policyBase.slice(0,-1)+u.pathname+u.search+u.hash;return;
 }
 if(u.origin==='https://denkicontrol.com'&&[...games.values()].some(g=>g.url===u.href))return;
 if(!trial&&root.dataset?.volt==='1'&&u.origin===location.origin&&u.pathname==='/trial/volt/play.html')return;
 if(!trial&&root.dataset?.game==='1'&&u.origin===location.origin&&u.pathname==='/trial/shiwake/play.html')return;
 if(!trial&&u.href===policyBase+(en?'en/':'')+'privacy-policy/#member-terms')return;
 if(u.origin!==location.origin||!['/mypage/','/en/mypage/','/account-check/','/en/account-check/'].includes(u.pathname)){
   e.preventDefault();flash(t('このリンクは利用できません。','This link is unavailable.'));
 }
});
window.addEventListener('focus',refreshName);
window.addEventListener('hashchange',()=>{editId='';resetFilters();if(!waiting&&!fromMail){draw();window.scrollTo({top:0,behavior:'instant'});if(checkingFavorites())recheck(true)}});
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
