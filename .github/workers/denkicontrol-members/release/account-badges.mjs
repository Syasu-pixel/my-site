import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Final account presentation only. It cannot make server-ineligible badges earnable.
const pinned={"archive": "af407bbaa7bbc91f1d10f04949d7bd155d2d62d6b1b766016e0d6c682a4ca056", "debut": "3c837fadaceb5f3c55ab94e86ff92a2c00d749b53e8c59af337a409643a810b5", "factory": "4f3d018064728906306e811d88d7ce88ed81d85679e125903371172809cc0e28", "founder": "7b549ef08206c59dc034bfd6b341612078f77c224354b77a3d510d0fcdea412d", "master": "6ad839cea4be69b7dd472a85431d4cfc5e9c0d783e86b0702906cf637ab0032e", "rush": "82dbdb683cba6732c1fd0f9ac2057db14028daaf5e2ef12b47e026503ade5d36", "shelf": "9b5a0179bc2c5b1f5c7dc784184512b31c661deb3897383df4be5f4c5dd49748", "suite": "4b4361a580a6b59f1ae17974bad93f6894037f21df24318ad7d0d81299b5f4a2", "watcher": "ae81e8cb220040a7b2c85d24a16f434a9b3ff53cc1111ec207d37924fb485448"};
function replaceOne(source, target, replacement){
 if(source.split(target).length!==2)throw Error('Unexpected badge UI input');
 return source.replace(target,()=>replacement);
}
export function addReviewedBadges(assets){
 const file='/mypage/linked.mjs';
 for(const [id,sha] of Object.entries(pinned)){
  const bytes=readFileSync(new URL('./layout/pins/'+id+'.webp',import.meta.url));
  if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Changed badge image: '+id);
  assets['/mypage/pins/'+id+'.webp']=bytes.toString('base64');
 }
 let source=assets[file];
 const first=source.indexOf('function memberCard(editing){');
 const last=source.indexOf('\n\nfunction settings(){',first);
 if(first<0||last<0||createHash('sha256').update(source.slice(first,last)).digest('hex')!=='f7da9b1a6e08dc44b37287ec11737ae883f4d99244bd290e1634d02f745d3510')
  throw Error('Unexpected baseline for reviewed badge presentation');
 source=source.slice(0,first)+String.raw`const medalCatalog={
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


function badgeImage(id,size){
 const item=medalCatalog[id];
 return '<img class="review-medal" src="/mypage/pins/'+id+'.webp" alt="'+esc(item[3])+'" title="'+esc(item[3])+'" width="'+size+'" height="'+size+'">';
}
const activeBadge=id=>Object.hasOwn(desk.badges,id);
const earnedBadge=id=>Object.hasOwn(medalCatalog,id)&&activeBadge(id)&&a.earned.includes(id);
const shownBadges=()=>a.display.filter(earnedBadge).slice(0,3);
function inlinePins(){
 const pins=shownBadges().map(id=>badgeImage(id,22)).join('');
 return '<a class="review-pins" href="#numbers" aria-label="'+t('バッジを飾る','Arrange badges')+'">'+(pins||ic('trophy',18))+'</a>';
}
function memberCard(editing){
 const selected=shownBadges();
 const card='<section class="member-pass card"><div class="line"><b>'+t('会員証','Member card')+'</b>'+
 (editing?link('home',t('ホーム','Home')):link('catalog',t('バッジ図鑑','Badge collection')))+'</div>'+
 '<div class="row">'+userAvatar()+'<div><div class="review-name"><strong>'+esc(a.name)+'</strong>'+inlinePins()+'</div><code>'+esc(a.number)+'</code></div></div></section>';
 if(!editing)return card;
 const rows=selected.map((id,i)=>'<div class="badge-line"><div class="row">'+badgeImage(id,36)+'<b>'+(i+1)+'. '+medalCatalog[id][3]+'</b></div><div class="row">'+(i>0?btn('move:'+id,t('前へ','Move up'),'secondary mini'):'')+btn('pin:'+id,t('外す','Hide'),'secondary mini')+'</div></div>');
 return card+'<section class="card">'+wrap('trophy',t('名前の右に飾るバッジ','Badges next to your name'),tag(selected.length+' / 3'))+
 hint(t('獲得したバッジを3個まで飾れます。外しても獲得記録は残ります。','Show up to three earned badges. Hiding one keeps it in your collection.'))+
 (rows.join('')||hint(t('まだバッジを飾っていません。','No badges displayed.')))+link('catalog',t('バッジ図鑑から選ぶ','Choose from badge collection'))+'</section>';
}
function badgeCatalog(){
 return memberCard(false)+'<section class="card">'+wrap('trophy',t('バッジ図鑑','Badge collection'),tag(t('全9種','9 badges')))+
 hint(t('『準備中』はまだ獲得できません。','Badges marked Coming later cannot be earned yet.'))+
 '<div class="review-medal-grid">'+Object.entries(medalCatalog).map(([id,item])=>'<article class="review-medal-tile"><div class="line"><b>'+item[3]+'</b>'+tag(earnedBadge(id)?t('獲得済み','Earned'):activeBadge(id)?t('未獲得','Locked'):t('準備中','Coming later'))+'</div>'+
 '<button type="button" class="review-medal-art" data-act="inspect:'+id+'" aria-label="'+esc(item[3]+' '+t('を拡大',' enlarged'))+'">'+badgeImage(id,68)+'</button><p>'+(activeBadge(id)?item[4]:t('獲得条件は公開後にご案内します。','Earning details will be announced when available.'))+'</p>'+
 (earnedBadge(id)?btn('pin:'+id,shownBadges().includes(id)?t('外す','Hide'):t('飾る','Show'),'secondary mini'):'')+'</article>').join('')+'</div>'+
 link('numbers',t('飾る順番を編集','Arrange display'))+'</section>';
}
function inspectBadge(id){
 if(!Object.hasOwn(medalCatalog,id))return;
 const dialog=document.createElement('dialog');
 dialog.className='review-medal-dialog';
 dialog.setAttribute('aria-labelledby','review-badge-title');
 dialog.innerHTML='<h2 id="review-badge-title">'+medalCatalog[id][3]+'</h2>'+badgeImage(id,120)+
 '<p>'+(activeBadge(id)?medalCatalog[id][4]:t('現在は獲得できません。','Not available to earn yet.'))+'</p><p>'+t('名前横の実寸','Actual size next to name')+'</p>'+
 '<div class="review-name"><b>'+esc(a.name)+'</b>'+badgeImage(id,22)+'</div><form method="dialog"><button type="submit" class="secondary">'+t('閉じる','Close')+'</button></form>';
 // Close through JavaScript because the isolated host prohibits submitting forms.
 dialog.querySelector('button').addEventListener('click',e=>{e.preventDefault();dialog.close()});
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
}`+source.slice(last);
 source=replaceOne(source,"'Member IDs & badges')],","'Member IDs & badges')], catalog:['trophy',t('バッジ図鑑','Badge collection')],");
 source=replaceOne(source,'numbers:()=>memberCard(true)}','numbers:()=>memberCard(true),catalog:badgeCatalog}');
 source=replaceOne(source,"'access','numbers','badges'].includes(page)","'access','numbers','badges','catalog'].includes(page)");
 source=replaceOne(source," if(op==='pin'||op==='move')return perform(async()=>{", " if(op==='inspect')return inspectBadge(id);\n if(op==='pin'&&earnedBadge(id)&&!shownBadges().includes(id)&&shownBadges().length>=3)return chooseSwap(id);\n if(op==='pin'||op==='move')return perform(async()=>{");
 assets[file]=source;
 return assets;
}
