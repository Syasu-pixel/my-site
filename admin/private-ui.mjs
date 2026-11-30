const site='https://denkicontrol.com',base='https://comments.denkicontrol.com/api/article-comments/private-test/';
export async function mountPrivateTest({root,getToken,fetcher=fetch,pageOrigin=location.origin,doc=document}){
 if(pageOrigin!==site)throw Error('Wrong site');
 let busy=false,stopped=false;
 const clear=()=>{stopped=true;root.replaceChildren()};
 async function request(op,body){
  if(stopped)throw Error('Session ended');
  const token=await getToken();if(!token){clear();throw Error('Login required')}
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
  try{const r=await fetcher(base+op,{method:body?'POST':'GET',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:ctrl.signal});
   if(stopped||await getToken()!==token){clear();throw Error('Session changed')}
   if(r.status===401||r.status===403)clear();
   if(!r.ok||r.redirected||r.url!==base+op||!r.headers.get('content-type')?.startsWith('application/json'))throw Error('試験操作を確認できません。再送せず一覧を確認してください。');const data=await r.json();
   if(stopped||await getToken()!==token){clear();throw Error('Session changed')}
   return data;
  }finally{clearTimeout(timer)}
 }
 const proof=await request('form');if(proof.form!=='private-synthetic-v1')throw Error('Invalid form');
 const el=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e};
 const title=el('h3','非公開の合成コメント試験'),label=el('label','合成コメント本文'),input=el('textarea');input.value='SYNTHETIC production private test';input.maxLength=500;label.append(input);
 const status=el('p');status.setAttribute('role','status');const rows=el('div');
 const buttons=[];const button=(text,action)=>{const b=el('button',text);b.type='button';buttons.push(b);b.addEventListener('click',async()=>{if(busy||stopped)return;busy=true;buttons.forEach(x=>x.disabled=true);try{await action()}catch(e){status.textContent=e.message}finally{busy=false;if(!stopped)buttons.forEach(x=>x.disabled=false)}});return b};
 const refresh=async()=>{const data=await request('list');rows.replaceChildren();status.textContent=`承認待ち ${data.pending.length} / 限定表示 ${data.visible.length}`;for(const row of [...data.pending,...data.published]){const box=el('div');box.append(el('p',row.body));box.append(button(row.state==='pending'?'承認':'非表示',async()=>{await request(row.state==='pending'?'approve':'hide',{id:row.id,rev:row.rev});await refresh()}));rows.append(box)}};
 const submit=button('合成1件を投稿',async()=>{await request('post',{body:input.value,nickname:'Synthetic',consent:false});await refresh()});
 const reload=button('試験一覧を更新',refresh);root.replaceChildren(title,label,submit,reload,status,rows);await refresh();return{clear};
}
