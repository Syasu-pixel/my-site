(()=>{
 const en=document.documentElement.lang==='en';
 const sign=document.querySelector('#games .sign');
 if(!sign)return;
 const banner=document.createElement('div');
 banner.className='member-demo';
 banner.textContent=en?'You can play without an account.':'ゲームは登録なしで遊べます。';
 const a=document.createElement('a');
 a.href='https://denkicontrol-members.syasuta0819.workers.dev'+(en?'/en':'')+'/account-check/';
 a.textContent=en?'My Account':'マイアカウント';
 a.referrerPolicy='no-referrer';
 banner.append(a);sign.after(banner);
})();