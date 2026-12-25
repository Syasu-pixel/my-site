// Keep preview navigation on the same origin. No account cookies or server data are copied.
(()=>{
 const key='dc.member.preview.1';
 function account(){
   try{return JSON.parse(sessionStorage.getItem(key));}catch{return null;}
 }
 function isActive(){
   return window.dcPreviewAccount?.active()??(account()?.active===true);
 }
 function ask(en,finish){
   if(document.querySelector('.dc-signout-dialog'))return;
   const t=(ja,english)=>en?english:ja;
   const dialog=document.createElement('dialog');
   dialog.className='dc-signout-dialog';
   dialog.lang=en?'en':'ja';
   dialog.setAttribute('aria-labelledby','dc-signout-title');
   dialog.setAttribute('aria-describedby','dc-signout-detail');
   dialog.innerHTML='<h2 id="dc-signout-title">'+t('本当にログアウトしてもよろしいですか？','Are you sure you want to sign out?')+'</h2>'+
     '<p id="dc-signout-detail">'+t('次回はメールで届く確認コードが必要です。このブラウザのゲーム記録は残ります。','You’ll need a new email code to sign in again. Game saves stay in this browser.')+'</p>'+
     '<div><button type="button" autofocus>'+t('キャンセル','Cancel')+'</button><button type="button">'+t('ログアウトする','Sign out')+'</button></div>';
   document.body.append(dialog);
   const [cancel,accept]=dialog.querySelectorAll('button');
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});
   dialog.addEventListener('click',event=>{event.stopPropagation();if(event.target===dialog)dialog.close();});
   cancel.onclick=()=>dialog.close();
   accept.onclick=()=>{
     if(!dialog.open)return;
     dialog.close();
     for(const button of document.querySelectorAll('.dc-shell #dc-menu-toggle[aria-expanded="true"]'))button.click();
     finish();
     wire();
   };
   dialog.showModal();
 }
 window.dcAskSignout=ask;
 function wire(){
  for(const a of document.querySelectorAll('.dc-shell a.dc-member,.dc-shell a.dc-account-menu')){
   const en=new URL(a.href,location.href).pathname.startsWith('/en/');
   const title=en?'My Account':'マイアカウント';
   a.href=(en?'/en':'')+'/mypage/';
   a.setAttribute('aria-label',title);
   a.querySelector('strong').textContent=title;
   const small=a.querySelector('small');
   if(small)small.textContent=isActive()?(en?'Signed in · Preview':'ログイン中・体験版'):(en?'Sign-in preview':'登録・ログイン体験');
   if(!a.classList.contains('dc-account-menu'))continue;
   const old=a.parentElement.querySelector('.dc-menu-signout');
   if(!isActive()){old?.remove();continue;}
   if(old)continue;
   const button=document.createElement('button');
   button.type='button';button.className='dc-menu-signout';
   button.setAttribute('aria-haspopup','dialog');
   button.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/></svg>'+(en?'Sign out':'ログアウト');
   a.after(button);
   button.onclick=()=>ask(en,()=>{
     if(window.dcPreviewAccount){window.dcPreviewAccount.logout();return;}
     const profile=account();
     if(profile?.active){
       profile.active=false;
       try{sessionStorage.setItem(key,JSON.stringify(profile));}catch{sessionStorage.removeItem(key);}
     }
     location.assign((en?'/en':'')+'/mypage/#login');
   });
  }
 }
 window.dcUpdateAccountMenu=wire;
 wire();window.addEventListener('pageshow',wire);
})();