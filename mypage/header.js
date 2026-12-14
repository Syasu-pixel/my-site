// This label is cosmetic. Account state is local to this preview tab.
(() => {
 function updateMemberLabel(){
   const item=document.querySelector('.dc-shell .dc-account-menu');
   if(!item)return;
   const en=document.documentElement.lang==='en';
   let active=false;
   try{active=JSON.parse(sessionStorage.getItem('dc.member.preview.1'))?.active===true}catch{}
   item.href=(en?'/en':'')+'/mypage/'+(active?'#settings':'');
   item.querySelector('small').textContent=active?(en?'Account settings':'アカウント管理'):(en?'Register or sign in':'新規登録・ログイン');
 }
 window.addEventListener('pageshow',updateMemberLabel);
 window.addEventListener('hashchange',updateMemberLabel);
 document.addEventListener('dc-preview-profile',updateMemberLabel);
 updateMemberLabel();
})();