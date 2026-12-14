(() => {
'use strict';
const en = document.documentElement.lang === 'en';
const t = (ja,english) => en ? english : ja;
const root = document.getElementById('desk');
const $ = selector => root.querySelector(selector);
const key = 'dc.member.preview.1';
const params = new URLSearchParams(location.search);
const arcade = t('/games/?lang=ja','/en/games/?lang=en');
const articles = new Map(deskData.articles.map(([id,j,e,img,translated]) =>
  [id,{id,title:t(j,e),img,url:(en && translated ? '/en' : '')+'/articles/'+id+'.html'}]));
const games = new Map(deskData.games.map(([id,j,e,img,imgEn]) =>
  [id,{id,title:t(j,e),img:t(img,imgEn),url:'/games/'+id+'/?lang='+t('ja','en')}]));
const texts = [
  [0,'2026.12.12',true,'接点の色とデバイスの値を別々に確認する、というところでつまずきが解消しました。','Checking the contact color and the device value separately cleared up my confusion.'],
  [4,'2026.12.08',false,'入力側と出力側の配線図を並べて見られると、復習しやすくて助かります。','It helps to see the input and output wiring diagrams side by side.'],
  [1,'2026.11.29',true,'スキャンの流れがよく分かりました。新人研修でも紹介したいです。','The explanation of the PLC scan really helped. I will share it with new staff.']
];
// Static examples from the manufacturer's Japanese download listings. No polling.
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
const ids = [...articles.keys()];
const avatars = {helmet:t('ヘルメット','Helmet'),bolt:t('電気','Power'),chip:t('制御','PLC'),tool:t('工具','Tools'),games:t('ゲーム','Arcade')};
const validPhoto=v=>typeof v==='string'&&v.length<230000&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/u.test(v);
const validName = n => typeof n==='string' && /^[\p{L}\p{M}\p{N}_ー・－-]{2,16}$/u.test(n);
const validVer = v => typeof v==='string' && /^\d{1,2}\.\d{1,4}[A-Z]?$/.test(v);
const has = (o,k) => Object.hasOwn(o,k);
// Number policy for the prototype. These examples grant no access.
// Keep both owner identifiers as strings. Never coerce "0000000000" to a missing value.
const owners = Object.freeze({official:'FFFFFFFFFF', personal:'0000000000'});
const founding = Object.freeze(Array.from({length:15},(_,i)=>(i+1).toString(16).toUpperCase().padStart(10,'0')));
const excluded = new Set([...Object.values(owners),...founding]);
const isPublicId = n => typeof n==='string' && /^[A-F0-9]{10}$/.test(n) && !excluded.has(n);
let serial=1;
// The preview acts as a regular member after the 15 founder examples.
// This counter only illustrates registrations in this tab, never real identity.
const sequenceKey=key+'.next';
let nextDemo=16;
try{
 const n=Number(sessionStorage.getItem(sequenceKey));
 if(Number.isSafeInteger(n)&&n>=16&&n<=0xFFFFFFFFFF)nextDemo=n;
}catch{}
function sampleNumber(){
  if(nextDemo>=0xFFFFFFFFFF)throw Error('Demo numbers exhausted');
  const code=nextDemo.toString(16).toUpperCase().padStart(10,'0');
  nextDemo++;
  try{sessionStorage.setItem(sequenceKey,String(nextDemo))}catch{}
  return code;
}
function newSample(name,icon){
  return {number:sampleNumber(),name,icon,active:true,display:['shelf','watcher','factory'],milestones:[],stars:[ids[0],ids[4],ids[1],'factory-tycoon'],rank:false,
    software:{gx3:{ver:products.gx3[4],notify:true,read:false},gt2:{ver:products.gt2[4],notify:true,read:true}}};
}
let blocked = false, limit = 12;
function load(){
  try {
    const a=JSON.parse(sessionStorage.getItem(key));
    if(!a || !(validName(a.name)||typeof a.name==='string'&&/^[\p{L}\p{N}]$/u.test(a.name)) || typeof a.icon!=='string' || !has(avatars,a.icon) || !Array.isArray(a.stars) || !a.software || typeof a.software!=='object' || Array.isArray(a.software))return null;
    if(!validPhoto(a.photo))a.photo='';
    if(!Number.isSafeInteger(a.nameChangedAt)||a.nameChangedAt<0||a.nameChangedAt>8640000000000000-259200000)a.nameChangedAt=0;
    if (!isPublicId(a.number)) {
      a.number=sampleNumber();
      sessionStorage.setItem(key,JSON.stringify(a));
    }
    a.stars = [...new Set(a.stars.filter(id=>games.has(id)||articles.has(id)))];
    for(const [id,p] of Object.entries(a.software)) if(!has(products,id)||!validVer(p?.ver)) return null;
    for(const p of Object.values(a.software)){p.notify=p.notify===true;p.read=p.read===true}
    for(const k of ['active','rank','noRecords','secondEmail','deviceRemoved'])a[k]=a[k]===true;
    if(!Array.isArray(a.holds))a.holds=[];
    if(!Array.isArray(a.milestones))a.milestones=[];
    learn(a);
    return a;
  }catch{blocked=true;return null}
}
// Illustrative awards only. The preview never grants a badge on the live site.
// The same artwork is used for at-scale previews, comments, records and the collection.
const medalCatalog={
 shelf:['#4ea3ff','FIELD 01','field',t('現場の本棚','Field library'),t('記事を3件お気に入りに追加','Save 3 articles')],
 watcher:['#30e39c','SOFT 01','software',t('更新ウォッチャー','Update watcher'),t('使用ソフトを2本登録','Track 2 products')],
 debut:['#c184ff','TALK 01','comments',t('初コメント','First comment'),t('最初のコメントが公開される','Have a comment published')],
 factory:['#ff983b','GAME 01','games',t('工場王・初出荷','First shipment'),t('工場王で製品を初めて出荷','Ship your first product in Factory Tycoon')],
 rush:['#ff555d','GAME 02','games',t('電工サバイバー','Volt Rush'),t('最初のステージをクリア','Clear the first stage in Volt Rush')],
 archive:['#ff7ab6','FIELD 02','field',t('技術資料コレクター','Reference collector'),t('記事を5件お気に入りに追加','Save 5 articles')],
 suite:['#36ecec','SOFT 02','software',t('制御ソフト通','Control specialist'),t('使用ソフトを3本登録','Track 3 products')],
 master:['#66baff','MASTER','master',t('現場マイスター','Field master'),t('「技術資料コレクター」と「制御ソフト通」を獲得','Earn Reference collector and Control specialist')],
 founder:['#ffce56','FIRST 15','numbers',t('創設メンバー','Founding member'),t('一般登録を完了した最初の15名限定','Only the first 15 members to register')]
};
const usual=['shelf','watcher','factory'];
const gameAwards=new Set(['factory','rush']);
const isMedal=k=>typeof k==='string'&&has(medalCatalog,k);
function learn(sample){
 const earned=new Set(['shelf','watcher','debut','factory','rush']);
 if(Array.isArray(sample.milestones))for(const k of sample.milestones)if(k==='archive'||k==='suite')earned.add(k);
 if(sample.stars.filter(id=>articles.has(id)).length>=5)earned.add('archive');
 if(Object.keys(sample.software).length>=3)earned.add('suite');
 if(earned.has('archive')&&earned.has('suite'))earned.add('master');
 const extra=[...earned].filter(k=>['archive','suite','master'].includes(k));
 const gained=extra.filter(k=>!sample.milestones?.includes(k));
 sample.milestones=extra;
 const chosen=Array.isArray(sample.display)?sample.display:usual;
 sample.display=[...new Set(chosen)].filter(k=>isMedal(k)&&earned.has(k)).slice(0,3);
 return gained;
}
function canWear(k){
 if(!isMedal(k)||k==='founder')return false;
 if(gameAwards.has(k))return !a.noRecords;
 return !['archive','suite','master'].includes(k)||a.milestones.includes(k);
}
function medal(k,size=30){
 const label=medalCatalog[k][3];
 return '<img class="medal" width="'+size+'" height="'+size+'" alt="'+label+'" title="'+label+'" src="/mypage/pins/'+k+'.webp">';
}
function wayToEarn(k){
 if(gameAwards.has(k))return link('privacy',t('保存設定','Saving'));
 if(k==='founder')return link('numbers',t('記念番号を見る','View IDs'));
 if(k==='archive')return link('favorites',t('記事を追加','Save articles')+' · '+saved(articles).length+'/5');
 if(k==='suite')return link('software',t('ソフトを登録','Add software')+' · '+watched().length+'/3');
 return link(canWear('archive')?'software':'favorites',t('獲得状況','Progress')+' · '+(+canWear('archive')+ +canWear('suite'))+'/2');
}
function badgeAction(k){
 const on=wearing().includes(k);
 if(!canWear(k))return wayToEarn(k);
 const label=on?t('外す','Remove'):t('飾る','Show');
 return btn('pin:'+k,(on?ic('check',16):ic('add',16))+label,'secondary mini','aria-label="'+medalCatalog[k][3]+' · '+label+'" aria-pressed="'+on+'"');
}
function collectionGrid(){
 return '<div class="vault-grid">'+Object.entries(medalCatalog).map(([id,[color,code,,label,rule]])=>{
    const earned=canWear(id),on=wearing().includes(id);
    const state=id==='founder'?t('限定','Limited'):on?t('表示中','On display'):earned?t('獲得済み','Earned'):a.noRecords&&gameAwards.has(id)?t('非表示','Hidden'):t('未獲得','Locked');
    return '<article class="pin-tile '+(id==='founder'?'exclusive':'')+'" style="--glow:'+color+'">'+
       '<button type="button" class="inspect" aria-label="'+label+' · '+t('拡大して見る','View details')+'" data-act="inspect:'+id+'">'+
       '<span class="edition">'+code+'</span><span class="pin-state '+(on?'on':'')+'">'+state+'</span>'+
       medal(id,144)+'<strong>'+label+'</strong><span class="condition">'+rule+'</span></button>'+
       '<div class="tile-footer">'+badgeAction(id)+'</div></article>';
 }).join('')+'</div>';
}
const vaultTitle=()=>t('バッジ図鑑','Badge collection');
function badgeCatalog(){
 return '<section class="vault"><div class="line vault-intro"><div><div class="eyebrow">DENKI CONTROL &nbsp; / &nbsp; COLLECTION 01</div>'+
 '<h1>'+vaultTitle()+'</h1>'+hint(t('バッジを押すと拡大できます。名前の横に最大3個飾れます。','Select a badge to see it up close. Wear up to three beside your name.'))+'</div>'+
 '<div class="display-case">'+signature()+link('badges',t('並べ替え・付け替え','Manage display'))+'</div></div>'+
 collectionGrid()+'</section><div class="line">'+link('home',t('マイページへ','My Page'))+link('badges',t('バッジを飾る','Showcase badges'))+'</div>';
}
function inspectBadge(k){
 if(!isMedal(k))return;
 const [color,code,,label,condition]=medalCatalog[k];
 const modal=document.createElement('dialog');
 modal.className='pin-modal';modal.setAttribute('aria-labelledby','pin-title');
 modal.style.setProperty('--glow',color);
 modal.innerHTML='<div class="pin-art"><span class="edition">'+code+'</span><button class="x-pin" type="button" aria-label="'+t('閉じる','Close')+'">×</button>'+medal(k,260)+'</div>'+
   '<h2 id="pin-title">'+label+'</h2><p>'+condition+'</p><div class="name-sample">'+
   (k==='founder'?signature('founder'):userAvatar()+'<b>'+esc(a.name)+'</b>'+medal(k,30))+'</div>'+
   '<small>'+t('名前の横での表示例','Preview beside a name')+'</small><div class="modal-actions">'+badgeAction(k)+'</div>';
 root.appendChild(modal);
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 modal.addEventListener('click',e=>{
   if(e.target.closest('button,a'))modal.close();
   else if(e.target===modal){
     const r=modal.getBoundingClientRect();
     if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close();
   }
 });
 modal.showModal();
}
const wearing=()=>a.display.filter(canWear);
function insignia(list=wearing(),size=29){
 return list.length?'<span class="pinbar">'+list.map(k=>medal(k,size)).join('')+'</span>':'';
}
function publicName(){
 return '<span class="named">'+userAvatar()+'<b>'+esc(a.name)+'</b>'+insignia()+'</span>';
}
function badgeEditor(){
 const w=wearing(),savedCount=Object.keys(medalCatalog).filter(canWear).length;
 const chosen=w.map((id,i)=>{
  const label=medalCatalog[id][3];
  const act=(verb,text,content,locked=false)=>btn(verb+':'+id,content,'reorder','aria-label="'+label+' · '+text+'" title="'+text+'" '+(locked?'disabled':''));
  return '<li class="worn">'+medal(id,38)+'<b>'+label+'</b><div>'+act('earlier',t('左へ','Move left'),'←',!i)+act('later',t('右へ','Move right'),'→',i===w.length-1)+act('unpin',t('外す','Remove'),'×')+'</div></li>';
 }).join('');
 const collection=Object.entries(medalCatalog).filter(([k])=>k!=='founder').map(([id,[,,,label,rule]])=>
   '<div class="collect">'+btn('inspect:'+id,medal(id,64),'peek','aria-label="'+label+' · '+t('拡大','Enlarge')+'"')+'<div><b>'+label+'</b><small>'+rule+'</small></div>'+badgeAction(id)+'</div>').join('');
 return '<section class="card badge-profile">'+wrap('trophy',t('名前の右に飾るバッジ','Badges next to your name'),'<div class="row">'+tag(w.length+' / 3')+link('catalog',vaultTitle(),'primary mini')+'</div>')+
 '<div class="badge-preview">'+signature()+'</div>'+hint(t('最大3個。矢印で順番を変えられます。変更はこのタブのプロフィール・コメント・順位表の見本にすぐ反映されます。','Choose up to three. Use the arrows to reorder. Your profile, comment previews and sample ranking update in this tab.'))+
 (chosen?'<ol class="slots">'+chosen+'</ol>':empty(t('下の獲得済みバッジから選んでください。','Choose earned badges below.')))+
 '<div class="line">'+link('comments',t('コメントで確認','See on comments'))+(w.length?btn('clearPins',t('すべて外す','Hide all'),'more'):'')+'</div></section>'+
 '<section class="card">'+wrap('star',t('バッジコレクション','Badge collection'),tag(t('利用可能 ','Available ')+savedCount,'ok'))+'<div class="gallery">'+collection+'</div>'+
 '<div class="line special">'+medallion(46)+'<div><b>'+memberLabel+'</b>'+hint(t('最初の15人だけの記念バッジです。','Reserved for the first 15 members.'))+'</div>'+link('numbers',t('限定バッジを見る','View badge'))+'</div></section>'+backSettings();
}

let a=load(), page='', timer, draft=null, favoriteTab='articles', commentTab='all', query='', editId='';
const pending = params.get('star');
const requested = games.has(pending)||articles.has(pending) ? pending : '';
function persist(){
  if(a)learn(a);
  try{if(a) sessionStorage.setItem(key,JSON.stringify(a));else sessionStorage.removeItem(key)}
  catch{blocked=true}
}
function flash(text){
  const toast=document.querySelector('#toast');
  clearTimeout(timer);toast.textContent=text;toast.classList.add('shown');
  timer=setTimeout(()=>toast.classList.remove('shown'),2800);
}
const title = t('マイアカウント','My Account');
const pages = {
 home:['home',t('ホーム','Home')], software:['soft',t('ソフト管理','Software')],
 favorites:['star',t('お気に入り','Favorites')],comments:['note',t('自分のコメント','My comments')],
 games:['games',t('ゲーム','Games')],settings:['user',t('アカウント管理','Account')],alerts:['bell',t('お知らせ','Notifications')], numbers:['trophy',t('会員番号とバッジ','Member IDs & badges')],
 catalog:['trophy',vaultTitle()],badges:['trophy',t('バッジを飾る','Showcase badges')],profile:['edit',t('プロフィール','Profile')],access:['mail',t('ログイン管理','Sign-in settings')],
 preferences:['bell',t('通知設定','Notifications')],privacy:['user',t('公開範囲と保存','Privacy and saves')]
};
const btn = (action,body,cls='secondary',attr='')=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+attr+'>'+body+'</button>';
const link = (to,label,cls='more')=>'<a href="#'+to+'" class="'+cls+'">'+label+ic('go',16)+'</a>';
const avatar = (id)=>'<span class="avatar '+id+'">'+ic(id,24)+'</span>';
const tag = (v,kind='')=>'<span class="tag '+kind+'">'+v+'</span>';
const wrap = (icon,heading,extra='') => '<div class="line heading"><h2>'+ic(icon,22)+heading+'</h2>'+extra+'</div>';
const hint = text=>'<p class="muted">'+text+'</p>';
const empty = text=>'<div class="empty">'+text+'</div>';
const tries = t('見本データ','Sample data');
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
 btn('sampleImage',t('見本画像で試す','Try a sample image'),'more')+'</div>'+
 '<div id="photo-result" hidden><span>'+t('この画像を使用','Using this picture')+'</span>'+btn('discard',t('画像を外す','Remove photo'),'more')+'</div>'+
 '<p class="help">'+t('JPG・PNG・WebP、8 MBまで。この体験版では画像を送信せず、このタブでのみ使います。','JPG, PNG or WebP, up to 8 MB. Pictures stay in this tab and are never uploaded in the preview.')+'</p></div>';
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
     const out=document.createElement('canvas');out.width=out.height=192;
     const c=out.getContext('2d');c.imageSmoothingQuality='high';
     c.beginPath();c.arc(96,96,96,0,Math.PI*2);c.clip();
     c.drawImage(canvas,0,0,192,192);
     const result=out.toDataURL('image/png');
     if(!validPhoto(result)){flash(t('切り抜けませんでした。','Could not crop this image.'));return}
     photoDraft=result;refreshPhoto();modal.close();
     flash(page==='profile'?t('「変更を保存」で確定します。','Choose Save changes to apply.'):t('アイコンを選択しました。','Photo selected.'));
   }
 });
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 paint();modal.showModal();
}

// This preview checks the sample roster only. Never query a live member list here.
const normalizeDisplay=value=>value.trim().normalize('NFKC').toLowerCase();
const sampleNames=new Set(['制御のタケ','Taka','電気コントロール','DenkiControl','公式','support','admin'].map(normalizeDisplay));
function checkDisplay(){
 const input=$('#nickname');if(!input)return false;
 const name=input.value.trim().normalize("NFC"),edit=page==='profile',same=edit&&name===a?.name;
 const norm=normalizeDisplay(name),reserved=/公式|運営|管理者|電気コントロール|denkicontrol|^admin$|^support$|^official$/.test(norm.replace(/[_・-]/g,''));
 const held=!edit&&a?.holds?.some(h=>h.until>Date.now()&&h.name===norm);
 const busy=!same&&name&&(reserved||held||sampleNames.has(normalizeDisplay(name))||(!edit&&a&&normalizeDisplay(a.name)===normalizeDisplay(name)));
 const valid=(same||validName(name))&&!busy;
 const result=$('#name-result'),mark=$('#name-mark');
 input.setAttribute('aria-invalid',String(!!name&&!valid));
 input.parentElement.dataset.check=!name?'':valid?'ok':'bad';
 mark.textContent=!name?'':valid?'✓':'×';
 result.dataset.check=input.parentElement.dataset.check;
 result.textContent=!name?'':busy?t('この名前は重複しています。別の名前を入力してください。','This display name is taken. Try another name.'):
  !valid?t('2〜16文字で、空白を含めず、文字・数字・「_」「-」「・」で入力してください。','Use 2–16 characters: letters, numbers, underscores, hyphens or middle dots without spaces.'):
  same?t('現在の表示名です。','Your current display name.'):t('この名前は使用できます。','This name is available.');
 const submit=input.form.querySelector('[data-review]');
 if(submit)submit.disabled=!valid;
 return valid;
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
 (create&&a?'<p>'+t('このタブの以前の見本を置き換えます。','This will replace the previous sample in this tab.')+'</p>':'')+
 '<div class="review-actions"><button type="button" class="secondary" autofocus>'+t('修正する','Edit')+'</button><button type="button" class="primary">'+(create?t('この内容で進む','Continue'):rename?t('変更する','Confirm change'):t('保存する','Save'))+'</button></div>';
 root.append(d);
 d.addEventListener('close',()=>d.remove(),{once:true});
 d.querySelector('.secondary').onclick=()=>d.close();
 d.querySelector('.primary').onclick=()=>{
   if(!form.isConnected||input.value.trim().normalize('NFC')!==name||!checkDisplay()||photoDraft!==photo||$('input[name="icon"]:checked').value!==icon){d.close();return}
   if(rename&&lockedName()){d.close();flash(nameHelp());return}
   d.close();d.remove();
   if(create){
     a=newSample(name,icon);a.transfer=$('#shared-device').checked?'shared':'copied';a.nameChangedAt=0;a.photo=photo;verifiedDemo=false;
     try{sessionStorage.removeItem(seenKey)}catch{}
     complete();return;
   }
   if(rename){
     a.nameChangedAt=Date.now();
     const old=normalizeDisplay(a.name),next=normalizeDisplay(name);
     a.holds=(a.holds||[]).filter(h=>h.until>Date.now()&&h.name!==next&&h.name!==old);
     if(old!==next)a.holds.push({name:old,until:Date.now()+30*86400000});
   }
   a.name=name;a.icon=icon;a.photo=photo;persist();draw();flash(blocked?t('このタブに保存できませんでした。','Could not save in this tab.'):t('プロフィールを保存しました','Profile saved'));
 };
 d.showModal();
}
root.addEventListener('keydown',e=>{
 if(e.target.id==='nickname'&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();checkDisplay()}
});
root.addEventListener('compositionend',e=>{if(e.target.id==='nickname')checkDisplay()});
function profile(name,icon){
 return '<label for="nickname">'+t('みんなに見える名前','Public display name')+'</label><div class="field">'+ic('user')+
 '<input id="nickname" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="32" placeholder="'+t('例　電工ひろ','e.g. DenkiFan')+'" value="'+esc(name)+'" aria-describedby="name-result rule cooldown" enterkeyhint="done" '+(page==='profile'&&lockedName()?'readonly':'')+'><span id="name-mark" aria-hidden="true"></span></div><div id="name-result" role="status" aria-live="polite"></div>'+
 '<p id="rule" class="help">'+t('2〜16文字。本名は避けてください。コメントには表示名と会員番号、ランキングには表示名が表示されます。','2–16 characters. Use an alias. Comments show your display name and member ID. Rankings show your display name.')+'</p>'+
 '<p id="cooldown" role="status">'+(page==='profile'?nameHelp():t('登録直後も名前を変更できます。変更後は3日間（72時間）、次の変更ができません。','You can rename immediately after signup. Then wait 72 hours (3 days) between changes.'))+'</p>'+
 '<fieldset><legend>'+t('アイコンを選ぶ','Choose an icon')+'</legend><div class="avatars">'+Object.entries(avatars).map(([id,label])=>'<label title="'+label+'"><input type="radio" name="icon" aria-label="'+label+'" value="'+id+'" '+(id===icon?'checked':'')+'>'+avatar(id)+'</label>').join('')+'</div>'+photoControls()+'</fieldset>';
}
let previewCode='', previewMode='join', verifiedDemo=false, sentAt=0, tourEnd=null;
const seenKey=key+'.guide.v1';
function showSteps(){
 const step=verifiedDemo?2:previewCode?1:0;
 const labels=[t('メール','Email'),t('本人確認','Verify'),t('プロフィール','Profile'),t('ホーム','Home')];
 if(previewMode==='login')labels.splice(2,1);
 return '<ol class="dc-flow">'+labels.map((label,i)=>'<li '+(i===step?'aria-current="step"':'')+'><b>'+(i+1)+'</b>'+label+'</li>').join('')+'</ol>';
}
function signPanel(){
 const login=previewMode==='login';
 let html=showSteps()+'<p class="quiet">'+t('操作体験用です。実際のメール送信や会員登録は行いません。','Interactive preview. No email is sent or account created.')+'</p>';
 if(verifiedDemo){
  return html+'<h2>'+t('プロフィールを設定','Set up your profile')+'</h2><form id="join-form">'+profile(draft?.name||'',draft?.icon||'helmet')+
   '<p class="help"><a target="_blank" rel="noopener" href="../privacy-policy/#member-terms">'+t('会員利用規約（案）','Membership terms (draft)')+'</a> · <a target="_blank" rel="noopener" href="../privacy-policy/#member-retention">'+t('保存期間と退会','Retention and closure')+'</a> · <a target="_blank" rel="noopener" href="../privacy-policy/#member-safety">'+t('画像の公開ルール','Picture rules')+'</a></p><label class="help"><input type="checkbox" id="shared-device"> '+t('共有端末なので自動引き継ぎを保留する','Shared device — pause automatic transfer')+'</label><p class="help">'+t('登録後、この端末のゲーム記録を確認します。体験版では見本の記録だけを使います。','After registration we’ll check this device for saves. This preview uses sample saves only.')+'</p><button type="button" data-review class="primary wide">'+t('設定してホームへ','Save and continue')+ic('next')+'</button></form>';
 }
 if(previewCode){
  return html+'<h2>'+t('確認コードを入力','Enter your code')+'</h2><div class="dc-letter"><small>'+t('受信メールの見本','Sample inbox')+'</small><b>'+t('電気コントロール サポート','Denki Control Support')+'</b><strong>'+previewCode+'</strong><p>'+t('有効期限は10分です。心当たりがない場合は操作せず、コードを他人に教えないでください。','Valid for 10 minutes. If you did not request this code, ignore it. Never share this code.')+'</p>'+
    btn('fillDemo',t('コードを自動入力','Fill in code'),'secondary wide')+'</div><form id="pin-demo"><label for="samplePin">'+t('8桁のコード','8-digit code')+'</label><input id="samplePin" type="text" placeholder="00000000" inputmode="numeric" maxlength="8" autocomplete="off" required><p role="status" class="help" id="pinNote">'+t('上の見本を押すか、数字を貼り付けてください。10分間有効です。','Use the button above or paste the digits. Valid for 10 minutes.')+'</p><button class="primary wide">'+(login?t('ログイン','Sign in'):t('確認して次へ','Verify and continue'))+ic('next')+'</button></form>'+btn('sendDemo',t('新しいコードを発行','Get a new code'),'secondary wide')+btn('backDemo',t('戻る','Back'),'secondary wide');
 }
 return html+(login?helpEmail():'')+'<h2>'+(login?t('ログイン','Sign in'):t('アカウントを作成','Create an account'))+'</h2><label for="mail">'+t('体験用メールアドレス','Sample email address')+'</label><div class="field mail">'+ic('mail')+'<input id="mail" value="demo@example.invalid" readonly></div><p class="help">'+t('次の画面に確認メールの見本が届きます。','A sample email will appear on the next screen.')+'</p>'+
 btn('sendDemo',t('確認コードを送る','Send code')+ic('next'),'primary wide')+
 '<div class="center">'+btn('modeDemo',login?t('新規登録へ','Create an account'):t('登録済みの方はログイン','Already registered? Sign in'),'secondary wide')+'</div><div class="alternatives">'+btn('sample',ic('home')+t('ホームの見本を先に見る','Preview the dashboard'),'secondary wide')+'<a class="guest" href="'+(params.get('from')==='games'?arcade:t('/','/en/'))+'">'+t('登録せずに続ける','Continue as guest')+'</a></div>';
}
function refreshPanel(){
 draw();const box=$('.formbox');if(box)box.scrollIntoView({block:'start'});
}
function enterDemo(){
 previewCode='';verifiedDemo=false;
 a=a||newSample(t('制御のタケ','Taka'),'helmet');complete();
}
function tour(){
 if(tourEnd)tourEnd();
 const steps=[
 ['.side nav a[href="#home"]',t('ホーム','Home'),t('ここに戻ると、ソフトの更新やお気に入り、最近のコメントをまとめて確認できます。','Return here for updates, favorites and recent comments.')],
 ['.alarm',t('お知らせ','Notifications'),t('ベルを押すと未読のお知らせを確認できます。赤い数字は未読件数です。','Open the bell to read updates. The number shows unread items.')],
 ['.side nav a[href="#software"]',t('ソフト管理','Software'),t('使用ソフトとバージョンを登録して、メーカーの公開版と比べられます。','Add installed software and compare versions with the manufacturer’s listing.')],
 ['.side nav a[href="#favorites"]',t('お気に入り','Favorites'),t('星を付けた記事とゲームを、ここからすぐに開けます。','Find your starred articles and games here.')],
 ['.side nav a[href="#comments"]',t('自分のコメント','My comments'),t('投稿した記事やコメントの公開状況を確認できます。','Review your comments and their publication status.')],
 ['.side nav a[href="#games"]',t('ゲーム','Games'),t('ゲーム別の記録や順位を確認できます。今回は見本データです。','Check records and rankings by game. This preview uses sample data.')],
 ['.hero-pins',t('バッジを飾る','Showcase badges'),t('名前の横を押すと、獲得したバッジを3つまで選んで並べられます。','Choose and arrange up to three badges next to your name.')],
 ['.side nav a[href="#settings"]',t('アカウント管理','Account settings'),t('表示名、アイコン、通知、公開範囲を変更できます。案内は「使い方」から再表示できます。','Edit your name, icon, notifications and privacy. Select Guide to replay this tour.')]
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
   try{sessionStorage.setItem(seenKey,'yes')}catch{}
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
function signup(){
  const guide=[
  ['bell',t('ソフトの更新を見逃さない','Track software updates'),t('GX Works3など、使用中の版とメーカーの公開版を比較。','Compare your version with the manufacturer’s listing.')],
  ['star',t('よく読む記事をすぐ開く','Keep articles close'),t('記事の星を押して、必要なときに読み返せます。','Star useful references and return to them anytime.')],
  ['note',t('自分のコメントを振り返る','Review your comments'),t('投稿した記事と、コメントの公開状況を一覧で確認。','See each comment, article and publication status.')]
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
 const editor=id?'<form class="card editor" id="editor"><h2>'+ic('soft')+t(isNew?'ソフトを追加':'使用中の版を編集',isNew?'Add software':'Edit installed version')+'</h2><div class="pairs"><label>'+t('ソフト名','Product')+'<select id="product" '+(!isNew?'disabled':'')+'>'+(isNew?available:[id]).map(k=>'<option value="'+k+'">'+products[k][0]+'</option>').join('')+'</select></label><label>'+t('使用中のバージョン','Installed version')+'<input id="version" required maxlength="8" autocomplete="off" placeholder="1.130L" value="'+(isNew?products[id][4]:a.software[id].ver)+'"></label></div><label class="update-pref"><input type="checkbox" id="update-opt" '+(isNew||a.software[id].notify?'checked':'')+'>'+t('新しい版があればマイページで通知する','Notify me on My Page when a newer version is available')+'</label><div id="source-link">'+source(id)+'</div><div class="line"><span id="suggest">'+btn('suggest',t('公開版の例を入力 ','Use example ')+products[id][1],'more')+'</span>'+hint(t('このタブ内の登録値だけが変わります。','Only the version in this tab will change.'))+'</div><div class="line tools">'+(!isNew?btn('remove:'+id,t('管理から外す','Remove'),'danger'):'')+'<div class="row">'+btn('cancel',t('キャンセル','Cancel'))+'<button class="primary">'+t('保存する','Save')+'</button></div></div></form>':'';
 return '<section class="card">'+wrap('soft',t('使用中のソフト','Tracked software')+' '+watched().length,(available.length&&!id?btn('add',ic('add',18)+t('ソフトを追加','Add software'),'primary mini'):''))+disclosure()+'</section>'+
 editor+'<div class="pairs">'+watched().map(id=>'<div class="card">'+softwareTile(id,'edit')+'</div>').join('')+'</div>'+
 (watched().length?'':empty(t('お使いのソフトを追加してください。','Add a product to begin.')))+
 '<div class="card line">'+hint(t('通知がオンで、使用版より新しい公開例がある場合にベルに表示します。','The bell shows newer versions for products with alerts enabled.'))+link('alerts',t('お知らせを見る','Notifications'))+'</div>';
}
function notifications(){
 const list=alerts();
 return '<section class="card">'+wrap('bell',t('ソフトの更新通知','Software notifications'),unread()?btn('allread',t('すべて既読','Mark all read'),'secondary mini'):'')+hint(t('既読にしても使用版は変わりません。通知はマイページ内にのみ表示されます。','Reading a notice keeps your installed version unchanged. Alerts appear only here.'))+'</section>'+
 (list.length?'<div class="pairs">'+list.map(id=>'<div class="card">'+softwareTile(id,'alert')+'</div>').join('')+'</div>':empty(t('現在、更新のお知らせはありません。','No updates to show.')))+
 '<section class="card line">'+hint(t('GX Works3 の登録値を古い版の例に戻し、新着通知を再現します。','Simulate an alert by resetting GX Works3 to the older sample version.'))+btn('test',ic('bell')+t('更新通知を試す','Test an alert'))+'</section>';
}
const saved = catalog => a.stars.filter(id=>catalog.has(id)).map(id=>catalog.get(id));
function item(obj){
 const on=a.stars.includes(obj.id);
 const label=esc(obj.title)+t(on?' をお気に入りから外す':' をお気に入りに追加',on?' · Remove favorite':' · Add favorite');
 return '<div class="item"><a href="'+esc(obj.url)+'"><span class="thumb">'+ic(games.has(obj.id)?'games':'book')+(obj.img.startsWith('/')?'<img alt="" width="112" height="60" src="'+esc(obj.img)+'">':'')+'</span><b>'+esc(obj.title)+'</b></a>'+btn('star:'+obj.id,ic('star',23),'favorite','aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+'"')+'</div>';
}
function tabs(action,labels,active){
 return '<div class="tabs">'+Object.entries(labels).map(([key,label])=>btn(action+':'+key,label,'tab','aria-pressed="'+(key===active)+'"')).join('')+'</div>';
}
function favoriteList(){
 const group=favoriteTab==='games'?games:articles;
 const pool=favoriteTab==='search'?[...articles.values()]:saved(group);
 const list=pool.filter(obj=>obj.title.toLowerCase().includes(query.toLowerCase().trim()));
 const more=list.length>limit?btn('more',t('さらに表示','Show more')+' ('+limit+' / '+list.length+')','secondary wide'):'';
 return list.length?list.slice(0,limit).map(item).join('')+more:empty(query?t('見つかりません。別の言葉でお試しください。','No matches. Try a different search.'):t('星を押して追加できます。','Tap a star to add a favorite.'));
}
function favorites(){
 return '<section class="card">'+wrap('star',t('星を付けた記事とゲーム','Starred articles and games'))+
 tabs('favs',{articles:t('記事 ','Articles ')+saved(articles).length,games:t('ゲーム ','Games ')+saved(games).length,search:t('記事を探す','Find articles')},favoriteTab)+
 '<div class="field search">'+ic('search')+'<input id="filter" type="search" value="'+esc(query)+'" aria-label="'+t('絞り込み','Filter')+'" placeholder="'+(favoriteTab==='search'?t('記事名で検索','Search articles'):t('お気に入りを絞り込む','Filter favorites'))+'"></div><div id="list">'+favoriteList()+'</div><div class="tools line">'+hint(t('星を押すと追加・解除できます。','Select a star to add or remove.'))+
 (favoriteTab==='games'?'<a class="more" href="'+arcade+'">'+t('ゲームを探す','Find games')+ic('go')+'</a>':favoriteTab==='articles'?btn('favs:search',ic('add')+t('記事を追加','Add articles'),'more'):btn('favs:articles',t('保存した記事を見る','View saved articles')+ic('go'),'more'))+'</div></section>';
}
const memberLabel=t('創設メンバー','Founding member');
const numberLabel=t('会員番号とバッジ','Member IDs & badges');
const medallion=(size=24)=>medal('founder',size);
function signature(example='member'){
 // Only the static comparison calls this with a privileged example.
 const official=example==='official', first=example==='founder', personal=example==='personal';
 const number=official?owners.official:personal?owners.personal:first?founding[serial-1]:a.number;
 const name=official?t('電気コントロール','Denki Control'):personal?t('オーナー','Owner'):first?t('リレー職人','Relay Pro'):esc(a.name);
 const badge=official?'<span class="seal">'+ic('check',14)+t('運営者','Administrator')+'</span>':first?'<a class="founder" href="#numbers">'+medallion()+memberLabel+'</a>'+insignia(['watcher','debut'],25):personal?'':insignia();
 const icon=official?'<span class="official">'+ic('bolt',19)+'</span>':first||personal?avatar(first?'tool':'chip'):userAvatar();
 return '<div class="signature">'+icon+'<span class="byline"><span class="author"><b>'+name+'</b>'+badge+'</span><span class="number">'+t('会員番号','Member ID')+' <code>'+number+'</code></span></span></div>';
}
function publicPreview(){
 return '<section class="card compare">'+wrap('note',t('記事でのコメント表示','How comments appear'),tag(t('表示見本','Preview')))+
 '<div class="example">'+signature()+'<p>'+t('モニタの見方がよく分かりました。関連記事も読みたいです。','The monitor explanation was helpful. Where can I read more?')+'</p></div>'+
 '<div class="example first">'+signature('founder')+'<p>'+t('私はデバイスの使用箇所を調べるときに、クロスリファレンスも一緒に使っています。','I also use cross-reference to find where a device appears.')+'</p></div>'+
 '<div class="example reply">'+signature('official')+'<p>'+t('ありがとうございます。GX Works3のクロスリファレンスの使い方も、別の記事にまとめています。','Thank you! We have a separate article on cross-reference in GX Works3.')+'</p></div>'+
 '<div class="line">'+hint(t('会員番号は表示名を変えても同じです。','Changing your display name keeps your ID.'))+link('badges',t('バッジを飾る','Showcase badges'))+'</div></section>';
}
function numbers(){
 const order=String(serial).padStart(2,'0');
 return '<section class="card medalcard"><div class="award">'+medallion(142)+'<div aria-live="polite"><div class="over">DENKI CONTROL &nbsp; / &nbsp; FIRST 15</div><h2>'+memberLabel+'</h2><code>'+founding[serial-1]+'</code><span class="issue">No. '+order+' / 15</span></div></div>'+
 '<div class="serials"><h3>'+t('最初の15人だけの記念バッジ','A keepsake for the first 15 members')+'</h3>'+
 '<p>'+t('最初に登録を完了した15人に、順番に記念番号とバッジを贈ります。運営の2枠は人数に含みません。','The first 15 completed registrations get a numbered badge. The two owner accounts do not count.')+'</p>'+
 hint(t('末尾を選ぶと、番号とコメントの見本が変わります。','Pick the final character to preview the ID and byline.'))+
 '<div class="digits">'+founding.map((value,i)=>btn('serial:'+(i+1),value.slice(-1),'digit','aria-pressed="'+(i+1===serial)+'" aria-label="'+(i+1)+t('人目',' · member')+' · '+value+'"')).join('')+'</div>'+
 '<div class="line demo-line">'+signature('founder')+link('comments',t('コメントで見る','View comments'))+'</div></div></section>'+
 '<section class="card">'+wrap('user',t('会員番号の数え方','How member IDs count up'))+
 hint(t('登録が完了した順に、10桁の16進数で1つずつ進みます。9の次はA、Fの次は桁が上がります。','IDs follow registration order in ten hexadecimal digits. After 9 comes A. After F the next digit to the left increases.'))+
 '<div class="line record"><b>'+t('15人目 → 16人目','Members 15 → 16')+'</b><code>000000000F → 0000000010</code></div>'+
 '<div class="line record"><b>'+t('25人目 → 26人目','Members 25 → 26')+'</b><code>0000000019 → 000000001A</code></div>'+
 '<div class="line record"><b>'+t('31人目 → 32人目','Members 31 → 32')+'</b><code>000000001F → 0000000020</code></div>'+
 '<div class="line record"><b>'+t('175人目 → 176人目','Members 175 → 176')+'</b><code>00000000AF → 00000000B0</code></div>'+
 '<div class="line record"><b>'+t('255人目 → 256人目','Members 255 → 256')+'</b><code>00000000FF → 0000000100</code></div></section>'+
 '<section class="card">'+wrap('user',t('オーナー専用の2枠','Two reserved owner IDs'),tag(t('予約枠の見本','Reserved examples')))+
 '<div class="pairs">'+['official','personal'].map((k,i)=>'<div class="id-card">'+signature(k)+hint(i?t('個人用。運営者バッジなし。','Personal profile without the administrator badge.'):t('公式の返信用。運営者バッジ付き。','Official replies with the administrator badge.'))+'</div>').join('')+'</div>'+
 hint(t('一般会員の最後の番号は FFFFFFFFFE です。退会した方の番号は再利用しません。体験版では本物の会員番号や権限は発行されません。','The last public ID is FFFFFFFFFE. Retired IDs are never reissued. This preview issues no actual IDs or privileges.'))+'</section>';
}
function comment([index,date,published,ja,eng]){
 const obj=articles.get(ids[index]);
 return '<article class="comment">'+(page==='comments'?signature():'')+'<div class="row">'+tag(published?t('公開済み','Published'):t('確認中','Pending'),published?'ok':'warn')+'<time>'+date+'</time></div><p>'+esc(t(ja,eng))+'</p><a class="more" href="'+obj.url+'">'+esc(obj.title)+ic('go',15)+'</a></article>';
}
function comments(){
 return publicPreview()+'<section class="card">'+wrap('note',t('コメント履歴','Comment history'),tag(t('投稿例','Examples')))+
 tabs('comments',{all:t('すべて','All'),shown:t('公開済み','Published'),waiting:t('確認中','Pending')},commentTab)+
 texts.filter(row=>commentTab==='all'||row[2]===(commentTab==='shown')).map(comment).join('')+
 hint(t('体験用の架空の投稿です。過去の匿名コメントは取り込んでいません。','Sample comments only. Earlier anonymous posts have not been imported.'))+'</section>';
}
function home(){
 const updates=watched().filter(id=>diff(id)>0);
 const focus=updates[0]||watched()[0];
 const all=t('すべて見る','View all');
 return (a.transfer&&!a.dismissed&&!a.noRecords?'<section class="card line">'+tag(t('見本','Demo'))+'<b>'+(['shared','conflict'].includes(a.transfer)?t('引き継ぎの確認待ち','Transfer pending'):t('ゲームの引き継ぎが完了しました','Game transfer complete'))+'</b>'+link('games',t('記録を確認','Review saves'))+btn('dismissTransfer',t('閉じる','Dismiss'),'secondary mini')+'</section>':'')+'<div class="pairs overview"><section class="card">'+wrap('soft',t('ソフトの更新','Software updates'),tag(t('登録 ','Tracking ')+watched().length+t(' 件','')))+
 (focus?softwareTile(focus,'summary'):link('software',t('使用中のソフトを追加','Add your software')))+
 (updates.length>1?hint(t('ほかに更新のあるソフト ','More updates ')+(updates.length-1)):'')+
 '</section><section class="card">'+wrap('star',t('お気に入り記事','Favorite articles'),link('favorites',all))+
 (saved(articles).slice(0,3).map(item).join('')||empty(t('お気に入りはまだありません。','No favorites yet.')))+
 btn('find',ic('add',17)+t('記事を探す','Find articles'),'more')+'</section></div>'+
 '<section class="card">'+wrap('note',t('最近のコメント','Recent comments'),link('comments',all))+'<div class="pairs recent">'+texts.slice(0,2).map(comment).join('')+'</div></section>'+
 '<div class="line">'+link('catalog',vaultTitle())+link('profile',t('表示名・アイコンを変更','Edit name and icon'))+'</div>'+
 '<div class="breaklink"><span>'+ic('games')+t('ひと休みしませんか？','Taking a break?')+'</span>'+link('games',t('ゲームの記録とバッジ','Records and badges'))+'</div>';
}

function transferCard(){
 if(a.noRecords)return '';
 const shared=a.transfer==='shared', pending=a.transfer==='conflict', separate=a.transfer==='both';
 return '<section class="card">'+wrap('games',t('ゲームの引き継ぎ','Game transfer'),tag(t('見本','Demo')))+
 hint(t('この体験では実際のセーブデータを読み書きしません。','This demo never reads or writes real saves.'))+
 (shared?'<h3>'+t('共有端末のため保留中','Shared device · paused')+'</h3>'+hint(t('自分の記録であることを確認してから取り込んでください。','Only import records that belong to you.'))+btn('importOwn',t('自分の記録を取り込む','Import my saves')):
 '<div class="line record"><b>'+t('仕分け名人　自己ベスト','Sorting · best')+'</b><span>8,200 pt</span>'+tag(t('引き継ぎ済み','Copied'),'ok')+'</div>'+
 (pending?'<h3>'+t('工場王の保存枠 1 に異なる記録があります','Factory Tycoon · slot 1 differs')+'</h3>'+
 hint(t('端末は Lv. 18、クラウドは Lv. 24 です。保留のままでも元の記録は残ります。','Device Lv. 18, cloud Lv. 24. Both originals stay intact while you decide.'))+
 '<div class="line">'+btn('both',t('端末の記録を空き枠 2 に保存','Copy device to empty slot 2'),'primary')+btn('cloud',t('クラウドのままにする','Keep cloud'))+'</div>':
 '<div class="line record"><b>'+t('工場王　保存枠 1','Factory Tycoon · slot 1')+'</b>Lv. 24 '+tag(t('保存済み','Saved'),'ok')+'</div>'+
 (separate?'<div class="line record"><b>'+t('工場王　保存枠 2','Factory Tycoon · slot 2')+'</b>Lv. 18 '+tag(t('別枠に保存済み','Copied separately'),'ok')+'</div>':'')+
 btn('conflict',t('記録が重なった場合を試す','Try a save conflict'),'secondary mini')))+'</section>';
}
function play(){
 const badge=(id,name)=>btn('inspect:'+id,medal(id,52)+'<b>'+name+'</b>','row');
 return transferCard()+'<section class="card arcade"><img src="/mypage/break.webp" alt=""><div><h2>'+ic('games')+t('ひと休みのゲーム','Break time')+'</h2><p>'+t('ゲームは登録なしで遊べます。ここに表示する記録とバッジは体験用です。','Everyone can play. The records and badges shown here are examples.')+'</p><a class="primary mini" href="'+arcade+'">'+t('ゲームセンターへ','Go to arcade')+ic('go')+'</a></div></section>'+
 '<div class="pairs"><section class="card">'+wrap('star',t('お気に入りゲーム','Favorite games'))+(saved(games).map(item).join('')||empty(t('一覧で星を押すと追加できます。','Star a game in the arcade.')))+'</section>'+
 ((a.noRecords||a.transfer==='shared')?'<section class="card">'+wrap('trophy',a.noRecords?t('記録の保存はオフです','Record saving is off'):t('取り込みを保留中','Import paused'))+link('privacy',t('保存設定を変更','Edit saving'))+'</section></div><section class="card">':
 '<section class="card">'+wrap('trophy',t('獲得バッジ','My badges'),tag(t('見本','Sample')))+'<div class="badges">'+badge('factory',t('工場王・初出荷','Factory Tycoon · First shipment'))+badge('rush',t('電工サバイバー・初クリア','Volt Rush · First clear'))+'</div></section></div>'+
 '<section class="card">'+wrap('games',t('セーブと自己ベスト','Save data and personal bests'),tag(t('見本','Sample')))+
 '<div class="line record"><b>'+games.get('factory-tycoon').title+'</b><span>'+t('第2工場　Lv. 24　累計出荷 672個','Factory 2 · Lv. 24 · 672 shipped')+'</span></div>'+
 '<div class="line record"><b>'+games.get('volt-rush').title+'</b><span>18,450 pt</span></div>')+
 '<div class="tools line"><div><h3>'+t('ランキングの表示名','Ranking name')+'</h3>'+hint(t('参加は任意です。表示名が自動で入ります。','Optional. We use your display name automatically.'))+'</div>'+btn('rank',ic('trophy')+t(a.rank?'表示を取り消す':'順位表で試す',a.rank?'Hide sample':'Try ranking'))+'</div>'+
 (a.rank?'<div class="versions ranking"><b>04</b>'+publicName()+'<strong>18,450 pt</strong></div>':'')+
 hint(t('ゲーム本体や公開ランキングには接続していません。ゲームごとの端末内保存は従来どおりです。','Not connected to game saves or public rankings. Games keep their existing device storage behavior.'))+'</section>';
}
function changeProfile(){
 return '<form class="card" id="settings-form">'+wrap('user',t('プロフィール','Profile'))+
 '<div class="id-card">'+signature()+hint(t('表示名を変更しても番号は同じです。会員番号はログインには使えません。','Your ID stays the same after a name change and cannot be used to sign in.'))+'<div class="line">'+link('comments',t('コメントの表示を確認','Preview comment appearance'))+link('badges',t('バッジを飾る','Showcase badges'))+'</div>'+'</div>'+profile(a.name,a.icon)+
 '<button type="button" data-review class="primary">'+t('変更を保存','Save changes')+'</button></form>'+backSettings();
}
let changingEmail=false;
const email=()=>a?.secondEmail?'member@example.invalid':'demo@example.invalid';
const backSettings=()=>'<div>'+link('settings',pages.settings[1])+'</div>';
const option=(act,label,flag)=>btn(act,label+'<span class="toggle"></span>','switcher','role="switch" aria-checked="'+!!flag+'"');
function membership(){
 return '<section class="dc-pass"><div class="line"><small>DENKI CONTROL　 /　MEMBER</small>'+tag(t('見本','Demo'))+'</div><div class="line">'+userAvatar()+'<strong>'+esc(a.name)+'</strong>'+insignia()+'</div><div class="line"><code>'+a.number+'</code>'+link('catalog',t('バッジ図鑑','Badge collection'))+'</div></section>';
}
function settings(){
 const links=[
  ['profile',t('表示名とアイコンを変更','Edit your display name and icon')],
  ['catalog',t('全9種類のデザインと獲得条件','See all 9 designs and how to earn them')],
  ['badges',t('名前の横に最大3個・並べ替え','Choose and reorder up to 3 badges')],
  ['access',t('メール・ログイン端末・復旧の相談','Email, devices and recovery')],
  ['preferences',t('ソフトごとの更新通知を選択','Choose which products send alerts')],
  ['privacy',t('ランキング・保存・データ出力・退会','Ranking, saves, export and closure')],
  ['numbers',t('初期メンバーの記念番号を確認','Preview early member numbers')],
  ['comments',t('投稿履歴と名前の見え方','Your posts and public byline')]
 ];
 return membership()+
 '<div class="pairs account">'+links.map(([key,subtitle])=>'<a class="card row" href="#'+key+'"><span class="square">'+ic(pages[key][0],23)+'</span><span><b>'+pages[key][1]+'</b><small>'+subtitle+'</small></span>'+ic('go',18)+'</a>').join('')+'</div>'+
 '<section class="card">'+wrap('logout',t('体験を終了','End preview'))+
 hint(t('ログアウト後もこのタブで再ログインできます。リセットすると体験用の変更だけを削除します。','You can sign back in within this tab. Reset clears only this demo.'))+'<div class="line tools">'+btn('logout',t('ログアウト','Sign out'))+btn('reset',t('体験データをリセット','Reset preview'),'danger')+'</div></section>';
}
function helpEmail(){
 return '<details class="card"><summary>'+t('メールが受け取れないとき','Can’t receive email?')+'</summary><p>'+t('迷惑メールと入力したアドレスを確認し、再送後は最新のコードを使ってください。','Check spam and the address you entered. Use the latest code after resending.')+'</p><p>'+t('以前のアドレスが使えない場合は、ログイン中の端末を残してサポートにご相談ください。会員番号だけでは登録先を変更できません。確認コードは送らないでください。','Lost access? Stay signed in on any available device and contact support. A member ID alone cannot authorize an email change. Never send a code to support.')+'</p><a href="mailto:support@denkicontrol.com">support@denkicontrol.com</a></details>';
}
function access(){
 return helpEmail()+'<section class="card">'+wrap('mail',t('ログイン用メールアドレス','Sign-in email'),tag(t('固定の見本','Example')))+
 '<div class="line"><b>'+email()+'</b>'+(!changingEmail?btn('changeEmail',t('変更を試す','Preview change')):'')+'</div>'+
 hint(t('8桁の確認コードでログインします。体験版でメールは送信されません。','Sign in with an eight-digit code. No email is sent in this demo.'))+
 (changingEmail?'<div class="id-card"><b>'+t('変更先のメールアドレス','New address')+'</b><p>'+(a.secondEmail?'demo@example.invalid':'member@example.invalid')+'</p>'+hint(t('新しいアドレスに届く確認リンクを開くと、変更が完了します。','Open the sample link to finish the change.'))+'<div class="line">'+btn('applyEmail',t('確認リンクを開いて変更','Confirm new address'),'primary')+btn('changeEmail',t('キャンセル','Cancel'))+'</div></div>':'')+'</section>'+
 '<section class="card">'+wrap('user',t('ログイン中の端末','Signed-in devices'),tag(t('見本','Sample')))+
 '<div class="line record"><b>'+t('このブラウザー','This browser')+'</b>'+tag(t('使用中','Current'),'ok')+'</div>'+
 (a.deviceRemoved?hint(t('ほかの端末はログアウト済みです。','Other devices signed out.')):'<div class="line record"><b>'+t('別のスマートフォン（例）','Another phone (example)')+'</b>'+btn('device',t('この端末をログアウト','Sign this device out'),'secondary mini')+'</div>')+'</section>'+backSettings();
}
function preferences(){
 return '<section class="card">'+wrap('bell',t('マイページ内の更新通知','In-page updates'),link('alerts',t('通知を見る','View alerts')))+
 hint(t('登録したソフトごとに、更新があったときにベルで知らせるかを選べます。','Choose which products appear under the bell when a newer version is available.'))+
 (watched().map(id=>'<div class="line record"><b>'+products[id][0]+'</b>'+option('notify:'+id,products[id][0]+t(' の通知',' alerts'),a.software[id].notify)+'</div>').join('')||empty(t('ソフトが未登録です。','No products yet.')))+
 link('software',t('ソフトを追加・編集','Manage software'))+'</section>'+backSettings();
}
function dataControls(){
 return '<section class="card">'+wrap('user',t('データの管理','Manage data'),tag(tries))+
 hint(t('表示名・会員番号・お気に入り・飾っているバッジをJSONで保存できます。ゲームのセーブデータは含みません。','Save your display name, ID, favorites and showcased badges in JSON. Game saves are excluded.'))+btn('exportSample',t('見本データをダウンロード','Download sample data'))+
 '<hr><h3>'+t('退会の流れ','Closing your account')+'</h3>'+
 hint(t('確認版では手順だけを試せます。実際の退会や削除は行いません。','This walkthrough does not close an account or delete anything.'))+
 (a.retireAt?'<p role="status">'+t('取消期限の例　','Example cancellation deadline · ')+new Date(a.retireAt).toLocaleString(en?'en':'ja')+'</p>'+btn('restoreSample',t('退会申請を取り消す','Cancel request'),'primary'):
 btn('retireSample',t('退会手続きを試す','Preview closure'),'danger'))+'</section>';
}
function privacy(){
 return '<section class="card"><a href="../privacy-policy/#member-terms">'+t('会員利用規約・プライバシーポリシー（案）','Member terms and privacy (draft)')+'</a></section><section class="card">'+wrap('user',t('公開される情報','Public details'))+
 '<div class="id-card">'+signature()+hint(t('コメントを投稿すると、表示名と会員番号が表示されます。メールアドレスやお気に入りは非公開です。','Comments show your display name and ID. Email and favorites are private.'))+link('comments',t('表示見本を見る','See an example'))+'</div>'+
 '<div class="line record"><b>'+t('ランキングの表示名','Ranking name')+'</b>'+option('rank',t('順位表に参加する','Join sample ranking'),a.rank)+'</div>'+
 hint(a.rank?esc(a.name)+t(' の名前で順位表の見本に載ります。',' appears in the demo ranking.'):t('現在、順位表に名前は出ません。','You are not listed.'))+link('games',t('ゲーム画面で確認','View sample ranking'))+'</section>'+
 '<section class="card">'+wrap('games',t('ゲームの記録','Game records'))+
 '<div class="line record">'+option('saveGame',t('記録とバッジをマイページに保存','Save records and badges'),!a.noRecords)+tag(t('体験用','Demo'))+'</div>'+
 hint(t('オフにするとマイページの記録とバッジの見本を非表示にします。ゲーム本体の端末内データは変わりません。','Turn off to hide sample records and badges. Device saves in the games are unaffected.'))+'</section>'+dataControls()+backSettings();
}
function draw(){
 if(tourEnd)tourEnd();
 const active=!!a?.active;
 const name=active?esc(a.name):'';
 const navTitle=active?pages[page][1]:title;
 const caption=active&&page==='home'?t('こんにちは、'+name+'さん','Hello, '+name):navTitle;
 const n=active?unread():0;
 const bells=active?'<a class="alarm" href="#alerts" aria-label="'+t('お知らせ 未読','Unread notifications ')+n+'">'+ic('bell',23)+(n?'<b>'+n+'</b>':'')+'</a>':'';
 const nav=active?'<aside class="card side"><a class="who" href="#settings">'+userAvatar()+'<span><b>'+name+'</b>'+insignia(wearing(),21)+'<small class="number"><code>'+a.number+'</code></small></span>'+ic('go',16)+'</a><nav aria-label="'+title+'">'+Object.entries(pages).filter(([id])=>['home','software','favorites','comments','games','settings'].includes(id)).map(([id,[icon,label]])=>'<a href="#'+id+'" '+((page===id||id==='settings'&&['profile','privacy','preferences','access','numbers','badges'].includes(page))?'aria-current="page"':'')+'>'+ic(icon)+label+'</a>').join('')+'</nav></aside>':'';
 const content={home,software,favorites,comments,games:play,settings,numbers,badges:badgeEditor,alerts:notifications,profile:changeProfile,access,preferences,privacy};
 root.innerHTML='<div class="topline"><div class="crumbs"><a href="'+t('/','/en/')+'">'+t('トップ','Home')+'</a>'+ic('go',14)+(active?'<a href="#home">'+title+'</a>':title)+'</div><div class="row">'+tag(tries,'preview')+'<span class="small">'+(blocked?t('一時保存できません','Storage unavailable'):t('このタブ内のみ','This tab only'))+'</span><a class="real-account" referrerpolicy="no-referrer" href="https://denkicontrol-members.syasuta0819.workers.dev'+(en?'/en':'')+'/account-check/">'+t('運営者ログイン','Owner sign-in')+' ↗</a></div></div>'+
 (active?page==='catalog'?badgeCatalog():'<div class="layout">'+nav+'<div class="content"><div class="line pagehead"><div><div class="eyebrow">MY ACCOUNT</div><h1>'+caption+(page==='home'?'<a class="hero-pins" href="#badges" aria-label="'+t('バッジを飾る','Showcase badges')+'">'+(insignia(wearing(),34)||ic('trophy'))+'</a>':'')+'</h1></div>'+bells+'</div>'+content[page]()+
 '<p class="demo">'+t('体験版です。記録・投稿・通知は見本で、実際のアカウントには紐づきません。','Example records, posts and alerts. No live account is connected.')+'</p></div></div>':signup());
 if(page==='profile'||page==='join'){refreshPhoto();checkDisplay()}
 if(active){
   const row=$('.topline .row');row.insertAdjacentHTML('afterbegin',btn('tour',t('使い方','Guide'),'secondary guide-trigger'));
   let seen=false;try{seen=sessionStorage.getItem(seenKey)==='yes'}catch{}
   if(page==='home'&&!seen)requestAnimationFrame(()=>{if(page==='home'&&!tourEnd)tour()});
 }
 const other=new URLSearchParams(location.search);
 other.delete('lang');other.delete('demo');
 document.querySelector('.dc-alternative').href=t('/en/mypage/','/mypage/')+(other.size?'?'+other:'')+'#'+page;
 if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('dc-preview-profile'));
}
function sync(){
 const id=location.hash.slice(1);
 if(!a?.active)previewMode=id==='login'?'login':'join';
 page=a?.active?(has(pages,id)?id:'home'):id==='login'?'login':id==='confirm'&&draft?'confirm':'join';
 editId='';query='';limit=12;changingEmail=false;
 ++cropVersion;
 photoDraft=(page==='profile'?a.photo:page==='join'?draft?.photo:'')||'';
 if(page!=='favorites')favoriteTab='articles';
 if(page!=='comments')commentTab='all';
 if(id!==page)history.replaceState(null,'','#'+page);
 draw();window.scrollTo(0,0);
}
function go(to){
 if(location.hash==='#'+to)sync();else location.hash=to;
}
function complete(){
 a.active=true;
 const target=location.hash.slice(1);
 const dest=requested?'favorites':has(pages,target)?target:'home';
 if(requested){
   favoriteTab=games.has(requested)?'games':'articles';
   if(!a.stars.includes(requested))a.stars.unshift(requested);
 }
 draft=null;persist();history.replaceState(null,'',location.pathname+'?lang='+t('ja','en')+'#'+dest);
 sync();if(page!=='home')flash(requested?t('お気に入りに追加しました','Favorite saved'):t('体験用のマイページを開きました','Preview opened'));
}
root.addEventListener('submit',event=>{
 event.preventDefault();
 const form=event.target;
 if(form.id==='pin-demo'){
   const pin=$('#samplePin');
   if(!previewCode||Date.now()-sentAt>600000||pin.value.trim()!==previewCode){
     $('#pinNote').textContent=t('コードが違うか、期限切れです。上の見本を確認してください。','Incorrect or expired code. Check the sample above.');pin.focus();return;
   }
   if(previewMode==='login'){enterDemo();return}
   verifiedDemo=true;previewCode='';refreshPanel();return;
 }
 if(form.id==='editor'){
   const id=$('#product').value, input=$('#version'), ver=input.value.trim().toUpperCase();
   if(!validVer(ver)){input.setCustomValidity(t('1.130L のように半角で入力してください。','Use a version such as 1.130L.'));input.reportValidity();return}
   const old=a.software[id];
   const notify=$('#update-opt').checked;
   a.software[id]={ver,notify,read:old?.ver===ver&&old.notify===notify?old.read:false};
   const awards=learn(a);
   editId='';persist();draw();flash(awards.length?t('バッジ獲得！ ','Badge earned! ')+awards.map(k=>medalCatalog[k][3]).join(' · '):products[id][0]+t(' の使用版を保存しました',' version saved'));return;
 }
 // Only an explicit button press can open the review dialog.
 if(form.id==='join-form'||form.id==='settings-form')checkDisplay();
});
root.addEventListener('input',e=>{
 e.target.setCustomValidity?.('');
 if(e.target.id==='nickname'&&!e.isComposing)checkDisplay();
 if(e.target.id==='filter'){query=e.target.value;limit=12;$('#list').innerHTML=favoriteList()}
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
 const review=e.target.closest('[data-review]');
 if(review){reviewProfile(review.form);return}
 if(e.target.name==='icon'){photoDraft='';refreshPhoto();return}
 const button=e.target.closest('[data-act]');if(!button)return;
 const [action,id]=button.dataset.act.split(':');
 if(action==='tour'){
   if(page!=='home'){try{sessionStorage.removeItem(seenKey)}catch{}go('home')}else tour();return
 }
 if(action==='sendDemo'){previewCode=String(10000000+Math.floor(Math.random()*90000000));sentAt=Date.now();refreshPanel();return}
 if(action==='fillDemo'){$('#samplePin').value=previewCode;$('#samplePin').focus();$('#pinNote').textContent=t('入力しました。下のボタンで確認してください。','Code filled. Confirm using the button below.');return}
 if(action==='backDemo'){previewCode='';refreshPanel();return}
 if(action==='modeDemo'){go(previewMode==='login'?'join':'login');return}
 if(action==='sampleImage'){cropPhoto(null);return}
 if(action==='discard'){++cropVersion;photoDraft='';refreshPhoto();return}
 if(action==='finish'&&draft){
   if(a&&!confirm(t('以前の体験用プロフィールを新しい見本で置き換えますか？','Replace the current sample profile?')))return;
   a=newSample(draft.name,draft.icon);a.photo=draft.photo;complete();return}
 if(action==='login'||action==='sample'){previewCode='';verifiedDemo=false;
   a=a||newSample(t('制御のタケ','Taka'),'helmet');complete();return
 }
 if(!a?.active)return;
 // Toggling an alert must not clear another product's unsaved version.
 const pendingEdit=action==='notify'&&editId?[$('#product').value,$('#version').value,$('#update-opt').checked]:null;
 let msg='';
 switch(action){
  case 'inspect':inspectBadge(id);return;
  case 'replacePin':{
    const [old,desired]=id.split('-');
    const slots=wearing();
    if(!slots.includes(old)||!canWear(desired)||slots.includes(desired))return;
    slots[slots.indexOf(old)]=desired;a.display=slots;
    msg=t('バッジを入れ替えました','Badge replaced');break;
  }
  case 'pin':case 'unpin':case 'earlier':case 'later':case 'clearPins':{
   const selected=wearing(),i=selected.indexOf(id);
   if(action==='clearPins')selected.length=0;
   else if(!canWear(id))return;
   else if(action==='pin'&&i===-1){
     if(selected.length===3){
       const dialog=document.createElement('dialog');
       dialog.className='pin-modal';dialog.setAttribute('aria-labelledby','replace-title');
       dialog.innerHTML='<h2 id="replace-title">'+t('どれと入れ替えますか？','Which badge should it replace?')+'</h2><div class="name-sample">'+medal(id,52)+medalCatalog[id][3]+'</div>'+
       '<div class="swap-choice">'+selected.map(k=>btn('replacePin:'+k+'-'+id,medal(k,49)+medalCatalog[k][3],'swap')).join('')+'</div><button class="more close">'+t('キャンセル','Cancel')+'</button>';
       dialog.addEventListener('close',()=>dialog.remove(),{once:true});
       dialog.addEventListener('click',e=>{if(e.target.closest('button')||e.target===dialog)dialog.close()});
       root.appendChild(dialog);dialog.showModal();return;
     }
     selected.push(id);
   }else if(action==='pin'||action==='unpin'){
     if(i>=0)selected.splice(i,1);
   }else{
     const j=i+(action==='earlier'?-1:1);
     if(i<0||j<0||j>=selected.length)return;
     [selected[i],selected[j]]=[selected[j],selected[i]];
   }
   a.display=selected;msg=t('バッジの表示を変更しました','Badge display updated');break;
  }
  case 'serial':if(founding[Number(id)-1])serial=Number(id);break;
  case 'find':favoriteTab='search';go('favorites');return;
  case 'star':{
    const on=a.stars.includes(id);
    a.stars=on?a.stars.filter(s=>s!==id):[id,...a.stars];
    msg=on?t('お気に入りから外しました','Favorite removed'):t('お気に入りに追加しました','Favorite saved');break;
  }
  case 'more':{
    const next=limit;
    limit+=12;$('#list').innerHTML=favoriteList();
    $('#list').children[next]?.querySelector('a')?.focus({preventScroll:true});return;
  }
  case 'favs':favoriteTab=id;query='';limit=12;break;
  case 'comments':commentTab=id;break;
  case 'edit':case 'add':editId=id||'new';break;
  case 'cancel':editId='';break;
  case 'suggest':$('#version').value=products[$('#product').value][1];$('#version').setCustomValidity('');$('#version').focus();return;
  case 'remove':if(!confirm(t('このソフトを管理から外しますか？','Remove this product?')))return;delete a.software[id];editId='';break;
  case 'notify':a.software[id].notify=!a.software[id].notify;if(a.software[id].notify)a.software[id].read=false;break;
  case 'read':a.software[id].read=true;break;
  case 'allread':alerts().forEach(k=>a.software[k].read=true);break;
  case 'test':a.software.gx3={ver:products.gx3[4],notify:true,read:false};msg=t('GX Works3 の更新通知が届きました','GX Works3 update notification received');window.scrollTo(0,0);break;
  case 'changeEmail':changingEmail=!changingEmail;break;
  case 'applyEmail':if(!changingEmail)return;changingEmail=false;a.secondEmail=!a.secondEmail;msg=t('見本のメールアドレスを変更しました','Demo address changed');break;
  case 'device':a.deviceRemoved=true;msg=t('見本の端末をログアウトしました','Sample device signed out');break;
  case 'saveGame':a.noRecords=!a.noRecords;msg=t('保存設定を変更しました','Save preference updated');break;
  case 'dismissTransfer':a.dismissed=true;break;
  case 'importOwn':if(!confirm(t('見本の工場王 Lv. 24 と仕分け名人 8,200 pt はあなたの記録ですか？','Are the sample Lv. 24 and 8,200 pt records yours?')))return;a.transfer='copied';break;
  case 'conflict':case 'both':case 'cloud':a.transfer=action;a.dismissed=false;break;
  case 'exportSample':{
    const {number,name,stars,display}=a;
    const file=URL.createObjectURL(new Blob([JSON.stringify({demo:true,number,name,stars,display},null,2)],{type:'application/json'}));
    const el=document.createElement('a');el.href=file;el.download='denki-demo.json';el.click();setTimeout(()=>URL.revokeObjectURL(file),30000);return;
  }
  case 'retireSample':if(!confirm(t('退会申請を体験しますか？ 30日間は取り消せる想定です。実データは削除されません。','Preview closure with a 30-day cancellation window? No data will be deleted.')))return;a.retireAt=Date.now()+30*86400000;break;
  case 'restoreSample':delete a.retireAt;msg=t('退会申請の見本を取り消しました','Sample request cancelled');break;
  case 'rank':a.rank=!a.rank;break;
  case 'logout':previewCode='';verifiedDemo=false;a.active=false;persist();go('login');return;
  case 'reset':if(!confirm(t('このタブの体験データを消去しますか？','Clear this demo profile?')))return;a=null;persist();go('join');return;
  default:return;
 }
 const won=learn(a);if(won.length)msg=t('バッジ獲得！ ','Badge earned! ')+won.map(k=>medalCatalog[k][3]).join(' · ');
 persist();draw();
 if(pendingEdit){
   $('#product').value=pendingEdit[0];
   $('#suggest button').textContent=t('公開版の例を入力 ','Use example ')+products[pendingEdit[0]][1];
   $('#version').value=pendingEdit[1];$('#source-link').innerHTML=source(pendingEdit[0]);
   $('#update-opt').checked=id===pendingEdit[0]?a.software[id].notify:pendingEdit[2];root.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true});
 }else if(editId){$('#version').focus({preventScroll:true});$('#editor').scrollIntoView({block:'nearest'})}
 else root.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true});
 if(msg)flash(msg);
});
window.addEventListener('pageshow',e=>{if(e.persisted){a=load();sync()}});
window.addEventListener('hashchange',sync);
window.addEventListener('focus',refreshName);
if(typeof window.setInterval==='function')window.setInterval(refreshName,1000);
if(params.get('demo')==='1' || (requested&&a?.active)){
 a=a||newSample(t('制御のタケ','Taka'),'helmet');complete();
} else sync();
})();
