// Owner review only. No authentication state or guest data crosses origins.
(()=>{
 const root='https://denkicontrol-members.syasuta0819.workers.dev';
 function wire(){
   for(const link of document.querySelectorAll('.dc-shell a.dc-member,.dc-shell a.dc-account-menu')){
     const en=link.getAttribute('href').includes('/en/');
     const label=en?'My Account':'マイアカウント';
     link.href=root+(en?'/en':'')+'/account-check/';
     link.referrerPolicy='no-referrer';
     link.setAttribute('aria-label',label);
     link.querySelector('strong').textContent=label;
     const note=link.querySelector('small');
     if(note)note.textContent=en?'Owner sign-in · Preview':'運営者ログイン・先行確認版';
   }
 }
 wire();window.addEventListener('pageshow',wire);
})();