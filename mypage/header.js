// Keep preview navigation on the same origin. No account cookies or server data are copied.
(()=>{
 function isActive(){return !!window.dcPreviewAccount?.active()}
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
   const title=en?'My Page':'マイページ';
   a.href=(en?'/en':'')+'/mypage/';
   a.setAttribute('aria-label',title);
   a.querySelector('strong').textContent=title;
   const small=a.querySelector('small');
   if(small)small.textContent=isActive()?(en?'Signed in':'ログイン中'):(en?'Register or sign in':'登録・ログイン');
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

   });
  }
 }
 window.dcUpdateAccountMenu=wire;
 wire();window.addEventListener('pageshow',wire);
})();
// Use the local article catalog. Account pages never send queries to another origin.
(()=>{
 const form=document.getElementById('siteSearch'),input=document.getElementById('site-search-input');
 const panel=document.getElementById('site-search-panel'),list=document.getElementById('site-search-results');
 const empty=document.getElementById('site-search-empty'),english=document.documentElement.lang==='en';
 const clean=s=>s.normalize('NFKC').toLowerCase().trim();
 function refresh(){
   const q=clean(input.value),terms=q.split(/\s+/);
   panel.hidden=!q;list.replaceChildren();
   if(!q)return;
   for(const [id,ja,en,,translated] of deskData.articles){
     if(!terms.every(term=>clean(ja+' '+en+' '+id).includes(term)))continue;
     const row=document.createElement('li'),a=document.createElement('a');
     a.href='https://denkicontrol.com'+(english&&translated?'/en':'')+'/articles/'+encodeURIComponent(id)+'.html';
     a.textContent=english?en:ja;
     row.append(a);list.append(row);
     if(list.children.length===6)break;
   }
   empty.hidden=!!list.children.length;
 }
 input.addEventListener('input',refresh);
 form.addEventListener('submit',e=>{e.preventDefault();refresh();list.querySelector('a')?.focus()});
})();
