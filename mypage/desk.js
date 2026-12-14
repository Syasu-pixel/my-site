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
// Public display examples only. There is no credential or administrative role here.
const reserved = 'FFFFFFFFFF';
const isPublicId = n => typeof n==='string' && /^[A-F0-9]{10}$/.test(n) && n!==reserved;
function sampleNumber(){
  let id;
  do {
    id=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
  }while(!isPublicId(id));
  return id;
}
function newSample(name,icon){
  return {number:sampleNumber(),name,icon,active:true,stars:[ids[0],ids[4],ids[1],'factory-tycoon'],rank:false,
    software:{gx3:{ver:products.gx3[4],notify:true,read:false},gt2:{ver:products.gt2[4],notify:true,read:true}}};
}
let blocked = false, limit = 12;
function load(){
  try {
    const a=JSON.parse(sessionStorage.getItem(key));
    if(!a || !validName(a.name) || !has(avatars,a.icon) || !Array.isArray(a.stars) || !a.software) return null;
    if (!isPublicId(a.number)) {
      a.number=sampleNumber();
      sessionStorage.setItem(key,JSON.stringify(a));
    }
    a.stars = [...new Set(a.stars.filter(id=>games.has(id)||articles.has(id)))];
    for(const [id,p] of Object.entries(a.software)) if(!has(products,id)||!validVer(p?.ver)) return null;
    return a;
  }catch{blocked=true;return null}
}
let a=load(), page='', timer, draft=null, favoriteTab='articles', commentTab='all', query='', editId='';
const pending = params.get('star');
const requested = games.has(pending)||articles.has(pending) ? pending : '';
function persist(){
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
 games:['games',t('ゲーム','Games')],settings:['user',t('登録情報','Profile')],alerts:['bell',t('お知らせ','Notifications')]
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
 login?'<div class="inbox">'+avatar(sample?a.icon:'helmet')+'<b>'+esc(sample?a.name:t('制御のタケ','Taka'))+'</b><span>demo@example.invalid</span>'+hint(t('このタブの体験用プロフィールでログインします。','Use the preview profile in this tab.'))+btn('login',t('体験用アカウントでログイン','Sign in to the demo')+ic('next'),'primary wide')+'</div>'+link('join',t('新規登録へ','Create an account')):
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
function signature(owner=false){
 const number=owner?reserved:a.number;
 const name=owner?t('電気コントロール','Denki Control'):esc(a.name);
 const badge=owner?'<span class="seal">'+ic('check',14)+t('運営者','Administrator')+'</span>':'';
 return '<div class="signature">'+(owner?'<span class="official">'+ic('bolt',19)+'</span>':avatar(a.icon))+
 '<span class="byline"><span class="author"><b>'+name+'</b>'+badge+'</span><span class="number">'+t('会員番号','Member ID')+' <code>'+number+'</code></span></span></div>';
}
function publicPreview(){
 return '<section class="card compare">'+wrap('note',t('記事でのコメント表示','How comments appear'),tag(t('表示見本','Preview')))+
 '<div class="example">'+signature()+'<p>'+t('モニタの見方がよく分かりました。関連記事も読みたいです。','The monitor explanation was helpful. Where can I read more?')+'</p></div>'+
 '<div class="example reply">'+signature(true)+'<p>'+t('ありがとうございます。続けて読むなら、GX Works3のクロスリファレンスの記事がおすすめです。','Thank you! The GX Works3 cross-reference article is a good next step.')+'</p></div>'+
 hint(t('会員番号はコメントに表示される固定の識別番号です。金色の「運営者」はサイト運営者の返信を示します。','The public member ID stays the same. A gold badge identifies the site owner’s reply.'))+'</section>';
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
 '<section class="card">'+wrap('trophy',t('獲得バッジ','My badges'),tag(t('見本','Sample')))+'<div class="badges">'+badge('helmet',t('工場王・初出荷','Factory Tycoon · First shipment'))+badge('bolt',t('電工サバイバー・初クリア','Volt Rush · First clear'))+'</div></section></div>'+
 '<section class="card">'+wrap('games',t('セーブと自己ベスト','Save data and personal bests'),tag(t('見本','Sample')))+
 '<div class="line record"><b>'+games.get('factory-tycoon').title+'</b><span>'+t('第2工場　Lv. 24　累計出荷 672個','Factory 2 · Lv. 24 · 672 shipped')+'</span></div>'+
 '<div class="line record"><b>'+games.get('volt-rush').title+'</b><span>18,450 pt</span></div>'+
 '<div class="tools line"><div><h3>'+t('ランキングの表示名','Ranking name')+'</h3>'+hint(t('参加は任意です。ニックネームが自動で入ります。','Optional. We use your nickname automatically.'))+'</div>'+btn('rank',ic('trophy')+t(a.rank?'表示を取り消す':'順位表で試す',a.rank?'Hide sample':'Try ranking'))+'</div>'+
 (a.rank?'<div class="versions ranking"><b>04</b><b>'+esc(a.name)+'</b><strong>18,450 pt</strong></div>':'')+
 hint(t('ゲーム本体や公開ランキングには接続していません。ゲームごとの端末内保存は従来どおりです。','Not connected to game saves or public rankings. Games keep their existing device storage behavior.'))+'</section>';
}
function settings(){
 return '<form class="card" id="settings-form">'+wrap('user',t('プロフィール','Profile'))+
 '<div class="id-card">'+signature()+hint(t('ニックネームを変更しても番号は同じです。会員番号はログインには使えません。','Your ID stays the same after a name change and cannot be used to sign in.'))+link('comments',t('コメントの表示を確認','Preview comment appearance'))+'</div>'+profile(a.name,a.icon)+
 '<button class="primary">'+t('変更を保存','Save changes')+'</button></form><section class="card">'+wrap('logout',t('体験を終了','End preview'))+
 hint(t('ログアウト後もこのタブで再ログインできます。リセットすると体験用の変更だけを削除します。','You can sign back in within this tab. Reset clears only this demo.'))+'<div class="line tools">'+btn('logout',t('ログアウト','Sign out'))+btn('reset',t('体験データをリセット','Reset preview'),'danger')+'</div></section>';
}
function draw(){
 const active=!!a?.active;
 const name=active?esc(a.name):'';
 const navTitle=active?pages[page][1]:title;
 const caption=active&&page==='home'?t('こんにちは、'+name+'さん','Hello, '+name):navTitle;
 const n=active?unread():0;
 const bells=active?'<a class="alarm" href="#alerts" aria-label="'+t('お知らせ 未読','Unread notifications ')+n+'">'+ic('bell',23)+(n?'<b>'+n+'</b>':'')+'</a>':'';
 const nav=active?'<aside class="card side"><a class="who" href="#settings">'+avatar(a.icon)+'<span><b>'+name+'</b><small class="number"><code>'+a.number+'</code></small></span>'+ic('go',16)+'</a><nav aria-label="'+title+'">'+Object.entries(pages).filter(([id])=>id!=='alerts').map(([id,[icon,label]])=>'<a href="#'+id+'" '+(page===id?'aria-current="page"':'')+'>'+ic(icon)+label+'</a>').join('')+'</nav></aside>':'';
 const content={home,software,favorites,comments,games:play,settings,alerts:notifications};
 root.innerHTML='<div class="topline"><div class="crumbs"><a href="'+t('/','/en/')+'">'+t('トップ','Home')+'</a>'+ic('go',14)+(active?'<a href="#home">'+title+'</a>':title)+'</div><div class="row">'+tag(tries,'preview')+'<span class="small">'+(blocked?t('一時保存できません','Storage unavailable'):t('このタブ内のみ','This tab only'))+'</span></div></div>'+
 (active?'<div class="layout">'+nav+'<div class="content"><div class="line pagehead"><div><div class="eyebrow">MY PAGE</div><h1>'+caption+'</h1></div>'+bells+'</div>'+content[page]()+
 '<p class="demo">'+t('体験版です。記録・投稿・通知は見本で、実際のアカウントには紐づきません。','Example records, posts and alerts. No live account is connected.')+'</p></div></div>':signup());
 const other=new URLSearchParams(location.search);
 other.set('lang',t('en','ja'));other.delete('demo');
 document.querySelector('.dc-alternative').href='?'+other+'#'+page;
}
function sync(){
 const id=location.hash.slice(1);
 page=a?.active?(has(pages,id)?id:'home'):id==='login'?'login':id==='confirm'&&draft?'confirm':'join';
 editId='';query='';limit=12;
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
   editId='';persist();draw();flash(products[id][0]+t(' の使用版を保存しました',' version saved'));return;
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
  case 'rank':a.rank=!a.rank;break;
  case 'logout':a.active=false;persist();go('login');return;
  case 'reset':if(!confirm(t('このタブの体験データを消去しますか？','Clear this demo profile?')))return;a=null;persist();go('join');return;
  default:return;
 }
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
