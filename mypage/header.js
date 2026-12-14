// Keep preview navigation on the same origin. No account cookies or server data are copied.
(()=>{
 function wire(){
  for(const a of document.querySelectorAll('.dc-shell a.dc-member,.dc-shell a.dc-account-menu')){
   const en=new URL(a.href,location.href).pathname.startsWith('/en/');
   const title=en?'My Account':'マイアカウント';
   a.href=(en?'/en':'')+'/mypage/?demo=1#home';
   a.setAttribute('aria-label',title);
   a.querySelector('strong').textContent=title;
   const small=a.querySelector('small');
   if(small)small.textContent=en?'Dashboard · Preview':'ホーム・先行確認版';
  }
 }
 wire();window.addEventListener('pageshow',wire);
})();