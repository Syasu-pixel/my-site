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
const validName = n => typeof n==='string' && /^[\p{L}\p{M}\p{N}_ー・－-]{1,12}$/u.test(n);
const validVer = v => typeof v==='string' && /^\d{1,2}\.\d{1,4}[A-Z]?$/.test(v);
const has = (o,k) => Object.hasOwn(o,k);
// Number policy for the prototype. These examples grant no access.
// Keep both owner identifiers as strings. Never coerce "0000000000" to a missing value.
const owners = Object.freeze({official:'FFFFFFFFFF', personal:'0000000000'});
const founding = Object.freeze(Array.from({length:15},(_,i)=>(i+1).toString(16).toUpperCase().padStart(10,'0')));
const excluded = new Set([...Object.values(owners),...founding]);
const isPublicId = n => typeof n==='string' && /^[A-F0-9]{10}$/.test(n) && !excluded.has(n);
let serial=1;
function sampleNumber(){
  let id;
  do {
    id=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
  }while(!isPublicId(id));
  return id;
}
function newSample(name,icon){
  return {number:sampleNumber(),name,icon,active:true,display:['shelf','watcher','factory'],milestones:[],stars:[ids[0],ids[4],ids[1],'factory-tycoon'],rank:false,
    software:{gx3:{ver:products.gx3[4],notify:true,read:false},gt2:{ver:products.gt2[4],notify:true,read:true}}};
}
let blocked = false, limit = 12;
function load(){
  try {
    const a=JSON.parse(sessionStorage.getItem(key));
    if(!a || !validName(a.name) || typeof a.icon!=='string' || !has(avatars,a.icon) || !Array.isArray(a.stars) || !a.software || typeof a.software!=='object' || Array.isArray(a.software))return null;
    if (!isPublicId(a.number)) {
      a.number=sampleNumber();
      sessionStorage.setItem(key,JSON.stringify(a));
    }
    a.stars = [...new Set(a.stars.filter(id=>games.has(id)||articles.has(id)))];
    for(const [id,p] of Object.entries(a.software)) if(!has(products,id)||!validVer(p?.ver)) return null;
    for(const p of Object.values(a.software)){p.notify=p.notify===true;p.read=p.read===true}
    for(const k of ['active','rank','noRecords','secondEmail','deviceRemoved'])a[k]=a[k]===true;
    if(!Array.isArray(a.milestones))a.milestones=[];
    learn(a);
    return a;
  }catch{blocked=true;return null}
}
// Illustrative awards only. The preview never grants a badge on the live site.
const medalCatalog={
  shelf:['book','#1681d5','#003270',t('現場の本棚','Field library'),t('記事を3件お気に入りに追加','Save 3 articles')],
  watcher:['bell','#029f92','#005354',t('更新ウォッチャー','Update watcher'),t('ソフトを2本登録','Track 2 products')],
  debut:['note','#a57be9','#54339c',t('初コメント','First comment'),t('コメントが初めて公開された','Publish a comment')],
  factory:['helmet','#e06534','#89260d',t('工場王・初出荷','First shipment'),t('工場王で初出荷','Ship a product in Factory Tycoon')],
  rush:['bolt','#efac23','#914811',t('電工サバイバー','Volt Rush'),t('最初のステージをクリア','Clear the first stage')],
  archive:['star','#e0588a','#832550',t('技術資料コレクター','Reference collector'),t('記事を5件お気に入りに追加','Save 5 articles')],
  suite:['chip','#499dc2','#174177',t('制御ソフト通','Control specialist'),t('ソフトを3本登録','Track 3 products')]
};
const usual=['shelf','watcher','factory'];
const gameAwards=new Set(['factory','rush']);
const isMedal=k=>typeof k==='string'&&has(medalCatalog,k);
function learn(sample){
 const earned=new Set(['shelf','watcher','debut','factory','rush']);
 if(Array.isArray(sample.milestones))for(const k of sample.milestones)if(k==='archive'||k==='suite')earned.add(k);
 if(sample.stars.filter(id=>articles.has(id)).length>=5)earned.add('archive');
 if(Object.keys(sample.software).length>=3)earned.add('suite');
 const extra=[...earned].filter(k=>['archive','suite'].includes(k));
 const gained=extra.filter(k=>!sample.milestones?.includes(k));
 sample.milestones=extra;
 const chosen=Array.isArray(sample.display)?sample.display:usual;
 sample.display=[...new Set(chosen)].filter(k=>isMedal(k)&&earned.has(k)).slice(0,3);
 return gained;
}
function canWear(k){
 return isMedal(k)&&(!(a.noRecords&&gameAwards.has(k)))&&(!['archive','suite'].includes(k)||a.milestones.includes(k));
}
function medal(k,size=30){
 const [i,light,dark,label]=medalCatalog[k];
 const outline=gameAwards.has(k)?'M28 2 51 15V41L28 54 5 41V15Z':'M28 2 51 10V29Q50 44 28 54 6 44 5 29V10Z';
 return '<svg role="img" aria-label="'+label+'" class="medal" width="'+size+'" height="'+size+'" viewBox="0 0 56 56"><title>'+label+'</title>'+
 '<path d="'+outline+'" fill="'+dark+'" stroke="#84521a" stroke-width="2"/><path d="'+outline+'" fill="none" stroke="#ffcf67" stroke-width="3"/>'+
 '<path d="M28 6 47 15V26L28 35 9 26V15Z" fill="'+light+'"/><path d="M9 15 28 6 47 15" fill="none" stroke="#fff6ce" stroke-width="2"/>'+
 '<circle cx="28" cy="26" r="16" fill="'+dark+'" stroke="'+light+'" stroke-width="2"/><g transform="translate(16 14)" fill="none" stroke="#fff8de" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></g><path d="M23 44h10l-5 5z" fill="#ffdb72"/></svg>';
}
const wearing=()=>a.display.filter(canWear);
function insignia(list=wearing(),size=29){
 return list.length?'<span class="pinbar">'+list.map(k=>medal(k,size)).join('')+'</span>':'';
}
function publicName(){
 return '<span class="named"><b>'+esc(a.name)+'</b>'+insignia()+'</span>';
}
function badgeEditor(){
 const w=wearing(),savedCount=Object.keys(medalCatalog).filter(canWear).length;
 const chosen=w.map((id,i)=>{
  const label=medalCatalog[id][3];
  const act=(verb,text,content,locked=false)=>btn(verb+':'+id,content,'reorder','aria-label="'+label+' · '+text+'" title="'+text+'" '+(locked?'disabled':''));
  return '<li class="worn">'+medal(id,38)+'<b>'+label+'</b><div>'+act('earlier',t('左へ','Move left'),'←',!i)+act('later',t('右へ','Move right'),'→',i===w.length-1)+act('unpin',t('外す','Remove'),'×')+'</div></li>';
 }).join('');
 const collection=Object.entries(medalCatalog).map(([id,[,,,label,rule]])=>{
    const on=w.includes(id),available=canWear(id);
    const count=id==='archive'?saved(articles).length+' / 5':id==='suite'?watched().length+' / 3':'';
    const action=available?btn('pin:'+id,on?ic('check',15)+t('表示中','On display'):ic('add',15)+t('付ける','Show'),'secondary mini','aria-label="'+label+' · '+(on?t('外す','Remove'):t('付ける','Show'))+'" aria-pressed="'+on+'"'):
       gameAwards.has(id)?link('privacy',t('保存設定','Privacy')):link(id==='archive'?'favorites':'software',count);
    return '<div class="collect '+(available?'':'locked')+'">'+medal(id,49)+'<div><b>'+label+'</b><small>'+rule+'</small></div>'+action+'</div>';
 }).join('');
 return '<section class="card badge-profile">'+wrap('trophy',t('名前の右に飾るバッジ','Badges next to your name'),tag(w.length+' / 3'))+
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
const title = t('マイページ','My Page');
const pages = {
 home:['home',t('ホーム','Home')], software:['soft',t('ソフト管理','Software')],
 favorites:['star',t('お気に入り','Favorites')],comments:['note',t('自分のコメント','My comments')],
 games:['games',t('ゲーム','Games')],settings:['user',t('アカウント管理','Account')],alerts:['bell',t('お知らせ','Notifications')], numbers:['trophy',t('会員番号とバッジ','Member IDs & badges')],
 badges:['trophy',t('バッジを飾る','Showcase badges')],profile:['edit',t('プロフィール','Profile')],access:['mail',t('ログイン管理','Sign-in settings')],
 preferences:['bell',t('通知設定','Notifications')],privacy:['user',t('公開範囲と保存','Privacy and saves')]
};
const btn = (action,body,cls='secondary',attr='')=>'<button type="button" data-act="'+action+'" class="'+cls+'" '+attr+'>'+body+'</button>';
const link = (to,label,cls='more')=>'<a href="#'+to+'" class="'+cls+'">'+label+ic('go',16)+'</a>';
const avatar = (id)=>'<span class="avatar '+id+'">'+ic(id,24)+'</span>';
const tag = (v,kind='')=>'<span class="tag '+kind+'">'+v+'</span>';
const wrap = (icon,heading,extra='') => '<div class="line heading"><h2>'+ic(icon,22)+heading+'</h2>'+extra+'</div>';
const hint = text=>'<p class="muted">'+text+'</p>';
const empty = text=>'<div class="empty">'+text+'</div>';
const tries = t('体験版','Preview');
function profile(name,icon){
 return '<label for="nickname">'+t('ニックネーム','Nickname')+'</label><div class="field">'+ic('user')+
 '<input id="nickname" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="12" placeholder="'+t('例　制御のタケ','e.g. Taka')+'" value="'+esc(name)+'" aria-describedby="rule"></div>'+
 '<p id="rule" class="help">'+t('1〜12文字。本名は避けてください。コメントにはニックネームと会員番号、ランキングにはニックネームが表示されます。','1–12 characters. Use an alias. Comments show your nickname and member ID. Rankings show your nickname.')+'</p>'+
 '<fieldset><legend>'+t('アイコンを選ぶ','Choose an icon')+'</legend><div class="avatars">'+Object.entries(avatars).map(([id,label])=>'<label title="'+label+'"><input type="radio" name="icon" aria-label="'+label+'" value="'+id+'" '+(id===icon?'checked':'')+'>'+avatar(id)+'</label>').join('')+'</div></fieldset>';
}
function signup(){
 const login=page==='login', confirm=page==='confirm'&&draft;
 const message=login?t('ログイン','Sign in'):confirm?t('メールの確認','Check your email'):t('アカウントを作成','Create an account');
 const sample=login&&a;
 const info=t('実際の登録・メール送信はありません。','No account is created or email sent.');
 const guide=[
  ['bell',t('ソフトの更新を見逃さない','Track software updates'),t('GX Works3など、使用中の版とメーカーの公開版を比較。','Compare your version with the manufacturer’s listing.')],
  ['star',t('よく読む記事をすぐ開く','Keep articles close'),t('記事の星を押して、必要なときに読み返せます。','Star useful references and return to them anytime.')],
  ['note',t('自分のコメントを振り返る','Review your comments'),t('投稿した記事と、コメントの公開状況を一覧で確認。','See each comment, article and publication status.')]
 ];
 return '<div class="signup card"><section class="intro"><div class="lead"><img src="/mypage/engineers.webp" alt="" width="1024" height="683" fetchpriority="high"><div><span>DENKI CONTROL &nbsp; / &nbsp; MY PAGE</span><h1>'+t('現場で使う情報を、ひとつに。','Your work, in one place.')+'</h1></div></div><div class="perks">'+guide.map(([i,b,d])=>'<div class="row"><span class="square '+i+'">'+ic(i,23)+'</span><div><b>'+b+'</b><p>'+d+'</p></div></div>').join('')+'</div></section>'+
 '<section class="formbox"><h2>'+message+'</h2><p class="purpose">'+t('ソフトの更新情報、星を付けた記事、コメントをまとめて確認。','Track software, starred articles and comments.')+'</p><p class="quiet">'+info+'</p>'+
 (requested?'<p class="banner">'+ic('star')+esc((games.get(requested)||articles.get(requested)).title)+t(' を登録後に保存します。',' will be added after sign-in.')+'</p>':'')+
 (confirm?'<div class="inbox">'+ic('mail',36)+'<b>demo@example.invalid</b>'+hint(t('確認メールの見本です。下のリンクを開くと登録が完了します。','This is a sample message. Open the link below to finish registration.'))+btn('finish',t('メールを確認して登録を完了','Confirm and continue')+ic('next'),'primary wide')+'</div>'+link('join',t('入力内容を修正','Back to details')):
 login?'<div class="inbox">'+avatar(sample?a.icon:'helmet')+'<b>'+esc(sample?a.name:t('制御のタケ','Taka'))+'</b><span>'+email()+'</span>'+hint(t('このタブの体験用プロフィールでログインします。','Use the preview profile in this tab.'))+btn('login',t('体験用アカウントでログイン','Sign in to the demo')+ic('next'),'primary wide')+'</div>'+link('join',t('新規登録へ','Create an account')):
 '<form id="join-form">'+profile(draft?.name||'',draft?.icon||'helmet')+'<label for="mail">'+t('メールアドレス','Email address')+tag(t('体験用・固定','Sample only'))+'</label><div class="field mail">'+ic('mail')+'<input id="mail" value="demo@example.invalid" readonly></div><p class="help">'+t('パスワードは不要です。確認メールのリンクで登録します。','A link in the sample email replaces a password.')+'</p>'+
 '<button class="primary wide">'+t('確認メールを試す','Preview confirmation email')+ic('next')+'</button></form>'+
 '<div class="center">'+t('登録済みの方は ','Already registered? ')+link('login',t('ログイン','Sign in'))+'</div>')+
 '<div class="alternatives">'+btn('sample',ic('home')+t('サンプルでマイページを見る','Explore a sample profile'),'secondary wide')+
 '<a class="guest" href="'+(params.get('from')==='games'?arcade:t('/','/en/'))+'">'+t('登録せずに'+(params.get('from')==='games'?'遊ぶ':'サイトを使う'),params.get('from')==='games'?'Play as a guest':'Continue as a guest')+ic('go',16)+'</a></div></section></div>';
}

const order = v => {const [,major,minor,suffix]=v.match(/^(\d+)\.(\d+)([A-Z]?)$/);return +major*1e6 + +minor*32 + (suffix?suffix.charCodeAt(0)-64:0)};
const diff = id => order(products[id][1])-order(a.software[id].ver);
const watched = () => Object.keys(a.software);
const alerts = () => watched().filter(id=>diff(id)>0 && a.software[id].notify);
const unread = () => alerts().filter(id=>!a.software[id].read).length;
const source = id => '<a class="more" target="_blank" rel="noopener noreferrer" href="https://www.mitsubishielectric.co.jp/fa/download/software/search.page?kisyu=%2F'+products[id][3]+'&amp;mode=software">'+t('三菱電機で確認','Mitsubishi Electric (JA)')+ic('external',15)+'</a>';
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
 const editor=id?'<form class="card editor" id="editor"><h2>'+ic('soft')+t(isNew?'ソフトを追加':'使用中の版を編集',isNew?'Add software':'Edit installed version')+'</h2><div class="pairs"><label>'+t('ソフト名','Product')+'<select id="product" '+(!isNew?'disabled':'')+'>'+(isNew?available:[id]).map(k=>'<option value="'+k+'">'+products[k][0]+'</option>').join('')+'</select></label><label>'+t('使用中のバージョン','Installed version')+'<input id="version" required maxlength="8" autocomplete="off" placeholder="1.130L" value="'+(isNew?products[id][4]:a.software[id].ver)+'"></label></div><div class="line"><span id="suggest">'+btn('suggest',t('公開版の例を入力 ','Use example ')+products[id][1],'more')+'</span>'+hint(t('このタブ内の登録値だけが変わります。','Only the version in this tab will change.'))+'</div><div class="line tools">'+(!isNew?btn('remove:'+id,t('管理から外す','Remove'),'danger'):'')+'<div class="row">'+btn('cancel',t('キャンセル','Cancel'))+'<button class="primary">'+t('保存する','Save')+'</button></div></div></form>':'';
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
const medallion=(size=24)=>'<img src="/mypage/founder.svg" alt="" width="'+size+'" height="'+size+'">';
function signature(example='member'){
 // Only the static comparison calls this with a privileged example.
 const official=example==='official', first=example==='founder', personal=example==='personal';
 const number=official?owners.official:personal?owners.personal:first?founding[serial-1]:a.number;
 const name=official?t('電気コントロール','Denki Control'):personal?t('オーナー','Owner'):first?t('リレー職人','Relay Pro'):esc(a.name);
 const badge=official?'<span class="seal">'+ic('check',14)+t('運営者','Administrator')+'</span>':first?'<a class="founder" href="#numbers">'+medallion()+memberLabel+'</a>'+insignia(['watcher','debut'],25):personal?'':insignia();
 const icon=official?'<span class="official">'+ic('bolt',19)+'</span>':avatar(first?'tool':personal?'chip':a.icon);
 return '<div class="signature">'+icon+'<span class="byline"><span class="author"><b>'+name+'</b>'+badge+'</span><span class="number">'+t('会員番号','Member ID')+' <code>'+number+'</code></span></span></div>';
}
function publicPreview(){
 return '<section class="card compare">'+wrap('note',t('記事でのコメント表示','How comments appear'),tag(t('表示見本','Preview')))+
 '<div class="example">'+signature()+'<p>'+t('モニタの見方がよく分かりました。関連記事も読みたいです。','The monitor explanation was helpful. Where can I read more?')+'</p></div>'+
 '<div class="example first">'+signature('founder')+'<p>'+t('私はデバイスの使用箇所を調べるときに、クロスリファレンスも一緒に使っています。','I also use cross-reference to find where a device appears.')+'</p></div>'+
 '<div class="example reply">'+signature('official')+'<p>'+t('ありがとうございます。GX Works3のクロスリファレンスの使い方も、別の記事にまとめています。','Thank you! We have a separate article on cross-reference in GX Works3.')+'</p></div>'+
 '<div class="line">'+hint(t('会員番号はニックネームを変えても同じです。','Changing your nickname keeps your ID.'))+link('badges',t('バッジを飾る','Showcase badges'))+'</div></section>';
}
function numbers(){
 const order=String(serial).padStart(2,'0');
 return '<section class="card medalcard"><div class="award">'+medallion(142)+'<div aria-live="polite"><div class="over">DENKI CONTROL &nbsp; / &nbsp; FIRST 15</div><h2>'+memberLabel+'</h2><code>'+founding[serial-1]+'</code><span class="issue">No. '+order+' / 15</span></div></div>'+
 '<div class="serials"><h3>'+t('最初の15人だけの記念バッジ','A keepsake for the first 15 members')+'</h3>'+
 '<p>'+t('最初に登録を完了した15人に、順番に記念番号とバッジを贈ります。運営の2枠は人数に含みません。','The first 15 completed registrations get a numbered badge. The two owner accounts do not count.')+'</p>'+
 hint(t('末尾を選ぶと、番号とコメントの見本が変わります。','Pick the final character to preview the ID and byline.'))+
 '<div class="digits">'+founding.map((value,i)=>btn('serial:'+(i+1),value.slice(-1),'digit','aria-pressed="'+(i+1===serial)+'" aria-label="'+(i+1)+t('人目',' · member')+' · '+value+'"')).join('')+'</div>'+
 '<div class="line demo-line">'+signature('founder')+link('comments',t('コメントで見る','View comments'))+'</div></div></section>'+
 '<section class="card">'+wrap('user',t('オーナー専用の2枠','Two reserved owner IDs'),tag(t('予約枠の見本','Reserved examples')))+
 '<div class="pairs">'+['official','personal'].map((k,i)=>'<div class="id-card">'+signature(k)+hint(i?t('個人用。運営者バッジなし。','Personal profile without the administrator badge.'):t('公式の返信用。運営者バッジ付き。','Official replies with the administrator badge.'))+'</div>').join('')+'</div>'+
 hint(t('16人目以降は、上の17個を除く10桁のランダムな16進数です。体験版では本物の会員番号や権限は発行されません。','Later members receive a random ten-digit hexadecimal ID excluding the 17 reserved values. This preview issues no actual IDs or privileges.'))+'</section>';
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
 return '<div class="pairs overview"><section class="card">'+wrap('soft',t('ソフトの更新','Software updates'),tag(t('登録 ','Tracking ')+watched().length+t(' 件','')))+
 (focus?softwareTile(focus,'summary'):link('software',t('使用中のソフトを追加','Add your software')))+
 (updates.length>1?hint(t('ほかに更新のあるソフト ','More updates ')+(updates.length-1)):'')+
 '</section><section class="card">'+wrap('star',t('お気に入り記事','Favorite articles'),link('favorites',all))+
 (saved(articles).slice(0,3).map(item).join('')||empty(t('お気に入りはまだありません。','No favorites yet.')))+
 btn('find',ic('add',17)+t('記事を探す','Find articles'),'more')+'</section></div>'+
 '<section class="card">'+wrap('note',t('最近のコメント','Recent comments'),link('comments',all))+'<div class="pairs recent">'+texts.slice(0,2).map(comment).join('')+'</div></section>'+
 '<div class="breaklink"><span>'+ic('games')+t('ひと休みしませんか？','Taking a break?')+'</span>'+link('games',t('ゲームの記録とバッジ','Records and badges'))+'</div>';
}

function play(){
 const badge=(icon,name)=>'<div class="row">'+avatar(icon)+'<b>'+name+'</b></div>';
 return '<section class="card arcade"><img src="/mypage/break.webp" alt=""><div><h2>'+ic('games')+t('ひと休みのゲーム','Break time')+'</h2><p>'+t('ゲームは登録なしで遊べます。ここに表示する記録とバッジは体験用です。','Everyone can play. The records and badges shown here are examples.')+'</p><a class="primary mini" href="'+arcade+'">'+t('ゲームセンターへ','Go to arcade')+ic('go')+'</a></div></section>'+
 '<div class="pairs"><section class="card">'+wrap('star',t('お気に入りゲーム','Favorite games'))+(saved(games).map(item).join('')||empty(t('一覧で星を押すと追加できます。','Star a game in the arcade.')))+'</section>'+
 (a.noRecords?'<section class="card">'+wrap('trophy',t('記録の保存はオフです','Record saving is off'))+link('privacy',t('保存設定を変更','Edit saving'))+'</section></div><section class="card">':
 '<section class="card">'+wrap('trophy',t('獲得バッジ','My badges'),tag(t('見本','Sample')))+'<div class="badges">'+badge('helmet',t('工場王・初出荷','Factory Tycoon · First shipment'))+badge('bolt',t('電工サバイバー・初クリア','Volt Rush · First clear'))+'</div></section></div>'+
 '<section class="card">'+wrap('games',t('セーブと自己ベスト','Save data and personal bests'),tag(t('見本','Sample')))+
 '<div class="line record"><b>'+games.get('factory-tycoon').title+'</b><span>'+t('第2工場　Lv. 24　累計出荷 672個','Factory 2 · Lv. 24 · 672 shipped')+'</span></div>'+
 '<div class="line record"><b>'+games.get('volt-rush').title+'</b><span>18,450 pt</span></div>')+
 '<div class="tools line"><div><h3>'+t('ランキングの表示名','Ranking name')+'</h3>'+hint(t('参加は任意です。ニックネームが自動で入ります。','Optional. We use your nickname automatically.'))+'</div>'+btn('rank',ic('trophy')+t(a.rank?'表示を取り消す':'順位表で試す',a.rank?'Hide sample':'Try ranking'))+'</div>'+
 (a.rank?'<div class="versions ranking"><b>04</b>'+publicName()+'<strong>18,450 pt</strong></div>':'')+
 hint(t('ゲーム本体や公開ランキングには接続していません。ゲームごとの端末内保存は従来どおりです。','Not connected to game saves or public rankings. Games keep their existing device storage behavior.'))+'</section>';
}
function changeProfile(){
 return '<form class="card" id="settings-form">'+wrap('user',t('プロフィール','Profile'))+
 '<div class="id-card">'+signature()+hint(t('ニックネームを変更しても番号は同じです。会員番号はログインには使えません。','Your ID stays the same after a name change and cannot be used to sign in.'))+'<div class="line">'+link('comments',t('コメントの表示を確認','Preview comment appearance'))+link('badges',t('バッジを飾る','Showcase badges'))+'</div>'+'</div>'+profile(a.name,a.icon)+
 '<button class="primary">'+t('変更を保存','Save changes')+'</button></form>'+backSettings();
}
let changingEmail=false;
const email=()=>a?.secondEmail?'member@example.invalid':'demo@example.invalid';
const backSettings=()=>'<div>'+link('settings',pages.settings[1])+'</div>';
const option=(act,label,flag)=>btn(act,label+'<span class="toggle"></span>','switcher','role="switch" aria-checked="'+!!flag+'"');
function settings(){
 const links=[
  ['profile',t('ニックネームとアイコンを変更','Edit your nickname and icon')],
  ['badges',t('名前の横に最大3個・並べ替え','Choose and reorder up to 3 badges')],
  ['access',t('確認メールとログイン中の端末','Email and signed-in devices')],
  ['preferences',t('ソフトごとの更新通知を選択','Choose which products send alerts')],
  ['privacy',t('ランキング参加・記録の保存','Rankings and record preferences')],
  ['numbers',t('初期メンバーの記念番号を確認','Preview early member numbers')],
  ['comments',t('投稿履歴と名前の見え方','Your posts and public byline')]
 ];
 return '<section class="card summary line">'+signature()+link('badges',t('バッジを飾る','Showcase badges'))+'</section>'+
 '<div class="pairs account">'+links.map(([key,subtitle])=>'<a class="card row" href="#'+key+'"><span class="square">'+ic(pages[key][0],23)+'</span><span><b>'+pages[key][1]+'</b><small>'+subtitle+'</small></span>'+ic('go',18)+'</a>').join('')+'</div>'+
 '<section class="card">'+wrap('logout',t('体験を終了','End preview'))+
 hint(t('ログアウト後もこのタブで再ログインできます。リセットすると体験用の変更だけを削除します。','You can sign back in within this tab. Reset clears only this demo.'))+'<div class="line tools">'+btn('logout',t('ログアウト','Sign out'))+btn('reset',t('体験データをリセット','Reset preview'),'danger')+'</div></section>';
}
function access(){
 return '<section class="card">'+wrap('mail',t('ログイン用メールアドレス','Sign-in email'),tag(t('固定の見本','Example')))+
 '<div class="line"><b>'+email()+'</b>'+(!changingEmail?btn('changeEmail',t('変更を試す','Preview change')):'')+'</div>'+
 hint(t('メールに届くリンクを使ってログインする想定です。実際のメールは送信しません。','Sign-in would use an email link. This demo sends no email.'))+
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
function privacy(){
 return '<section class="card">'+wrap('user',t('公開される情報','Public details'))+
 '<div class="id-card">'+signature()+hint(t('コメントを投稿すると、ニックネームと会員番号が表示されます。メールアドレスやお気に入りは非公開です。','Comments show your nickname and ID. Email and favorites are private.'))+link('comments',t('表示見本を見る','See an example'))+'</div>'+
 '<div class="line record"><b>'+t('ランキングの表示名','Ranking name')+'</b>'+option('rank',t('順位表に参加する','Join sample ranking'),a.rank)+'</div>'+
 hint(a.rank?esc(a.name)+t(' の名前で順位表の見本に載ります。',' appears in the demo ranking.'):t('現在、順位表に名前は出ません。','You are not listed.'))+link('games',t('ゲーム画面で確認','View sample ranking'))+'</section>'+
 '<section class="card">'+wrap('games',t('ゲームの記録','Game records'))+
 '<div class="line record">'+option('saveGame',t('記録とバッジをマイページに保存','Save records and badges'),!a.noRecords)+tag(t('体験用','Demo'))+'</div>'+
 hint(t('オフにするとマイページの記録とバッジの見本を非表示にします。ゲーム本体の端末内データは変わりません。','Turn off to hide sample records and badges. Device saves in the games are unaffected.'))+'</section>'+backSettings();
}
function draw(){
 const active=!!a?.active;
 const name=active?esc(a.name):'';
 const navTitle=active?pages[page][1]:title;
 const caption=active&&page==='home'?t('こんにちは、'+name+'さん','Hello, '+name):navTitle;
 const n=active?unread():0;
 const bells=active?'<a class="alarm" href="#alerts" aria-label="'+t('お知らせ 未読','Unread notifications ')+n+'">'+ic('bell',23)+(n?'<b>'+n+'</b>':'')+'</a>':'';
 const nav=active?'<aside class="card side"><a class="who" href="#settings">'+avatar(a.icon)+'<span><b>'+name+'</b>'+insignia(wearing(),21)+'<small class="number"><code>'+a.number+'</code></small></span>'+ic('go',16)+'</a><nav aria-label="'+title+'">'+Object.entries(pages).filter(([id])=>['home','software','favorites','comments','games','settings'].includes(id)).map(([id,[icon,label]])=>'<a href="#'+id+'" '+((page===id||id==='settings'&&['profile','privacy','preferences','access','numbers','badges'].includes(page))?'aria-current="page"':'')+'>'+ic(icon)+label+'</a>').join('')+'</nav></aside>':'';
 const content={home,software,favorites,comments,games:play,settings,numbers,badges:badgeEditor,alerts:notifications,profile:changeProfile,access,preferences,privacy};
 root.innerHTML='<div class="topline"><div class="crumbs"><a href="'+t('/','/en/')+'">'+t('トップ','Home')+'</a>'+ic('go',14)+(active?'<a href="#home">'+title+'</a>':title)+'</div><div class="row">'+tag(tries,'preview')+'<span class="small">'+(blocked?t('一時保存できません','Storage unavailable'):t('このタブ内のみ','This tab only'))+'</span></div></div>'+
 (active?'<div class="layout">'+nav+'<div class="content"><div class="line pagehead"><div><div class="eyebrow">MY PAGE</div><h1>'+caption+(page==='home'?'<a class="hero-pins" href="#badges" aria-label="'+t('バッジを飾る','Showcase badges')+'">'+(insignia(wearing(),34)||ic('trophy'))+'</a>':'')+'</h1></div>'+bells+'</div>'+content[page]()+
 '<p class="demo">'+t('体験版です。記録・投稿・通知は見本で、実際のアカウントには紐づきません。','Example records, posts and alerts. No live account is connected.')+'</p></div></div>':signup());
 const other=new URLSearchParams(location.search);
 other.delete('lang');other.delete('demo');
 document.querySelector('.dc-alternative').href=t('/en/mypage/','/mypage/')+(other.size?'?'+other:'')+'#'+page;
 if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('dc-preview-profile'));
}
function sync(){
 const id=location.hash.slice(1);
 page=a?.active?(has(pages,id)?id:'home'):id==='login'?'login':id==='confirm'&&draft?'confirm':'join';
 editId='';query='';limit=12;changingEmail=false;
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
 sync();flash(requested?t('お気に入りに追加しました','Favorite saved'):t('体験用のマイページを開きました','Preview opened'));
}
root.addEventListener('submit',event=>{
 event.preventDefault();
 const form=event.target;
 if(form.id==='editor'){
   const id=$('#product').value, input=$('#version'), ver=input.value.trim().toUpperCase();
   if(!validVer(ver)){input.setCustomValidity(t('1.130L のように半角で入力してください。','Use a version such as 1.130L.'));input.reportValidity();return}
   const old=a.software[id];
   a.software[id]={ver,notify:old?.notify??true,read:old?.ver===ver?old.read:false};
   const awards=learn(a);
   editId='';persist();draw();flash(awards.length?t('バッジ獲得！ ','Badge earned! ')+medalCatalog[awards[0]][3]:products[id][0]+t(' の使用版を保存しました',' version saved'));return;
 }
 const input=$('#nickname'), name=input.value.trim(), icon=$('input[name="icon"]:checked').value;
 if(!validName(name)){input.setCustomValidity(t('空白を入れず、文字・数字・「_」「-」「・」で入力してください。','Use letters, numbers, underscores or hyphens without spaces.'));input.reportValidity();return}
 if(form.id==='join-form'){draft={name,icon};go('confirm');return}
 a.name=name;a.icon=icon;persist();draw();flash(t('登録情報を変更しました','Profile updated'));
});
root.addEventListener('input',e=>{
 e.target.setCustomValidity?.('');
 if(e.target.id==='filter'){query=e.target.value;limit=12;$('#list').innerHTML=favoriteList()}
});
root.addEventListener('change',e=>{
 if(e.target.id==='product'){
   const prod=products[e.target.value];$('#version').value=prod[4];$('#version').setCustomValidity('');
   $('#suggest button').textContent=t('公開版の例を入力 ','Use example ')+prod[1];
 }
});
root.addEventListener('error',e=>{if(e.target.matches('img')&&e.target.closest('.thumb'))e.target.remove()},true);
root.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]');if(!button)return;
 const [action,id]=button.dataset.act.split(':');
 if(action==='finish'&&draft){
   if(a&&!confirm(t('以前の体験用プロフィールを新しい見本で置き換えますか？','Replace the current sample profile?')))return;
   a=newSample(draft.name,draft.icon);complete();return}
 if(action==='login'||action==='sample'){
   a=a||newSample(t('制御のタケ','Taka'),'helmet');complete();return
 }
 if(!a?.active)return;
 // Toggling an alert must not clear another product's unsaved version.
 const pendingEdit=action==='notify'&&editId?[$('#product').value,$('#version').value]:null;
 let msg='';
 switch(action){
  case 'pin':case 'unpin':case 'earlier':case 'later':case 'clearPins':{
   const selected=wearing(),i=selected.indexOf(id);
   if(action==='clearPins')selected.length=0;
   else if(!canWear(id))return;
   else if(action==='pin'&&i===-1){
     if(selected.length===3){flash(t('3個まで表示できます。先に1個外してください。','Remove a badge before adding another.'));return}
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
  case 'rank':a.rank=!a.rank;break;
  case 'logout':a.active=false;persist();go('login');return;
  case 'reset':if(!confirm(t('このタブの体験データを消去しますか？','Clear this demo profile?')))return;a=null;persist();go('join');return;
  default:return;
 }
 const won=learn(a);if(won.length)msg=t('バッジ獲得！ ','Badge earned! ')+medalCatalog[won[0]][3];
 persist();draw();
 if(pendingEdit){
   $('#product').value=pendingEdit[0];
   $('#suggest button').textContent=t('公開版の例を入力 ','Use example ')+products[pendingEdit[0]][1];
   $('#version').value=pendingEdit[1];root.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true});
 }else if(editId){$('#version').focus({preventScroll:true});$('#editor').scrollIntoView({block:'nearest'})}
 else root.querySelector('[data-act="'+button.dataset.act+'"]')?.focus({preventScroll:true});
 if(msg)flash(msg);
});
window.addEventListener('pageshow',e=>{if(e.persisted){a=load();sync()}});
window.addEventListener('hashchange',sync);
if(params.get('demo')==='1' || (requested&&a?.active)){
 a=a||newSample(t('制御のタケ','Taka'),'helmet');complete();
} else sync();
})();
