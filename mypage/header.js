// Keep preview navigation on the same origin. No account cookies or server data are copied.
(()=>{
 function wire(){
  for(const a of document.querySelectorAll('.dc-shell a.dc-member,.dc-shell a.dc-account-menu')){
   const en=new URL(a.href,location.href).pathname.startsWith('/en/');
   const title=en?'My Account':'マイアカウント';
   a.href=(en?'/en':'')+'/mypage/';
   a.setAttribute('aria-label',title);
   a.querySelector('strong').textContent=title;
   const small=a.querySelector('small');
   if(small)small.textContent=en?'Sign-in preview':'登録・ログイン体験';
  }
 }
 wire();window.addEventListener('pageshow',wire);
})();