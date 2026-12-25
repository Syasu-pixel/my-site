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
