(() => {
  // Only the preview catalogue. Guest game links are never intercepted.
  const lang=document.documentElement.lang==='en'?'en':'ja';
  const t=(ja,en)=>lang==='ja'?ja:en;
  const key='dc.member.preview.1';
  const url=(lang==='en'?'/en':'')+'/mypage/?from=games&lang='+lang;
  const root=document.getElementById('games');
  if(!root)return;
  const banner=document.createElement('div');
  banner.className='member-demo';
  banner.innerHTML='<span>'+t('登録なしで遊べます。星で好きなゲームを保存。','Play as a guest or star your favorite games.')+'</span><a href="'+url+'"></a>';
  root.querySelector('.sign').after(banner);
  const buttons=[];
  for(const card of root.querySelectorAll('.cab')){
    const name=card.querySelector('h3');
    const id=name.id.slice(6);
    const b=document.createElement('button');
    b.type='button';b.className='member-star';
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2 15 8.5 22 9.4 17 14.3 18.3 21.5 12 18 5.7 21.5 7 14.3 2 9.4 9 8.5z"/></svg>';
    b.onclick=()=>{
      const profile=read();
      if(!profile){location.assign(url+'&star='+encodeURIComponent(id));return}
      profile.stars=profile.stars.includes(id)?profile.stars.filter(x=>x!==id):[id,...profile.stars];
      try{sessionStorage.setItem(key,JSON.stringify(profile))}catch{banner.firstChild.textContent=t('このタブに保存できません。','Storage unavailable.')}
      paint();
    };
    buttons.push({b,id,title:name.textContent});card.append(b);
  }
  function read(){
    try{
      const p=JSON.parse(sessionStorage.getItem(key));
      return p?.active&&Array.isArray(p.stars)?p:null;
    }catch{return null}
  }
  function paint(){
    const p=read();
    banner.lastChild.textContent=(p?t('マイページ','My Page'):t('アカウント作成','Create account'))+t('（体験版） ›',' (preview) ›');
    for(const {b,id,title} of buttons){
      const on=!!p?.stars.includes(id);
      b.setAttribute('aria-pressed',String(on));
      b.title=title+t(on?' をお気に入りから外す':' をお気に入りに追加',on?' · Remove favorite':' · Add favorite');
      b.setAttribute('aria-label',b.title);
    }
  }
  window.addEventListener('pageshow',paint);paint();
})();
