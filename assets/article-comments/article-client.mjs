export const COMMENT_API_ORIGIN='https://comments.denkicontrol.com';
export function commentApiBase(apiOrigin='') {
 if(apiOrigin!==''&&apiOrigin!==COMMENT_API_ORIGIN)throw new Error('コメントの接続先を確認できません。');
 return apiOrigin+'/api/article-comments/';
}
// Reader transport, mounted only on a registered Japanese article page.
export function makeArticleClient({path,apiOrigin='',releaseSha,fetcher=fetch,newId=()=>crypto.randomUUID()}){
 if(apiOrigin===COMMENT_API_ORIGIN&&!/^[a-f0-9]{64}$/.test(releaseSha??''))throw new Error('コメントの公開版を確認できません。');
 if(!/^\/articles\/[a-z0-9-]+\.html$/.test(path))throw new Error('対象外の記事です。');
 const base=commentApiBase(apiOrigin);
 const url=name=>base+name+'?article='+encodeURIComponent(path)+(releaseSha?'&release='+releaseSha:'');
 async function request(name,body){
  let response;
  try {response=await fetcher(url(name),{credentials:name==='public'?'omit':apiOrigin?'include':'same-origin',cache:'no-store',redirect:'error',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});}
  catch {throw new Error('通信できませんでした。入力は残っています。');}
  if(!response.ok)throw Object.assign(new Error(response.status===409?'内容が変わりました。入力を確認してください。':response.status===429?'続けて投稿できません。少し時間をおいてお試しください。入力は残っています。':'コメントを処理できませんでした。入力は残っています。'),{status:response.status});
  return response.json();
 }
 let bootstrap;
 const establish=()=>bootstrap??=(request('session',{}).then(r=>{if(r.ready!==true)throw new Error('投稿の準備ができませんでした。');}).finally(()=>{bootstrap=null;}));
 return {
  nextId:newId,
  publicRows:async()=> (await request('public')).rows,
  pendingRows:async()=> (await request('own')).rows,
  submit:async data=>{
   // Establish the author before writing. Retries after uncertainty reuse the caller's request ID.
   await establish();
   return (await request('post',data)).rows;
  }
 };
}
export function mountArticleComments({root,client,doc=document}){
 const publicList=root.querySelector('[data-public]'),pending=root.querySelector('[data-pending]');
 const form=root.querySelector('form'),status=root.querySelector('[role=status]');
 const text=form.querySelector('textarea'),nick=form.querySelector('input[name=nickname]'),consent=form.querySelector('input[name=consent]'),send=form.querySelector('[type=submit]');
 const mode=form.querySelector('[data-mode]'),cancel=form.querySelector('[data-cancel]');
 const publicCount=root.querySelector('[data-comment-count]'),ownSection=root.querySelector('[data-own-section]');
 const length=root.querySelector('[data-comment-length]');
 let publicRows=[],ownRows=[],publicFailed=false,ownFailed=false;
 let requestId, draftMode=null, busy=false, composing=false;
 const el=(tag,value)=>{const n=doc.createElement(tag);if(value)n.textContent=value;return n;};
 const styled=(tag,cls,value)=>{const n=el(tag,value);n.className=cls;return n;};
 const notify=(message,tone='')=>{status.textContent=message;if(tone)status.setAttribute('data-tone',tone);else status.removeAttribute('data-tone');};
 const paintLength=()=>{if(length)length.textContent=text.value.length+' / '+text.maxLength;};
 const message=content=>styled('p','dc-thread-message',content);
 const targetKey=m=>m?.edit?'edit:'+m.id:m?.parent?'reply:'+m.parent:'new';
 const fields=()=>[text.value,nick.value,consent.checked];
 let baseline=fields();
 const dirty=()=>fields().some((value,index)=>value!==baseline[index]);
 function setMode(next,{discard=false}={}){
  if(busy)return;
  if(!discard&&targetKey(next)===targetKey(draftMode)){text.focus();return;}
  if(!discard&&dirty()){
   cancel.hidden=false;
   notify('入力中の内容は元のコメントに残しています。別のコメントへ移るには、先に投稿するか、キャンセルしてください。','warning');
   text.focus();return;
  }
  draftMode=next;requestId=undefined;form.reset();
  cancel.hidden=!next;mode.textContent=next?.edit?'コメントを修正する':next?'返信を書く':'コメントを書く';
  if(next?.edit){text.value=next.body;nick.value=next.nickname==='匿名'?'':next.nickname;}
  consent.checked=false; baseline=fields();
  notify('');paintLength();text.focus();
 }
 function makeCard(row,{own=null,isPrivate=false}={}){
  const card=styled('article',row.parent?'reader-card reader-reply':'reader-card');
  const head=styled('div','reader-card-head');
  const avatar=styled('span','reader-avatar',Array.from(row.nickname??'')[0]||'匿');
  avatar.setAttribute('aria-hidden','true');
  head.append(avatar,el('strong',row.nickname));
  if(isPrivate)head.append(styled('small','reader-label',row.state==='published'?'公開中':'承認待ち'));
  if(row.editor==='運営')head.append(styled('small','reader-label','運営が編集'));
  card.append(head,styled('p','reader-body',row.body));
  const tools=styled('div','reader-tools');
  function addAction(label,next){
   const button=el('button',label);button.type='button';
   button.addEventListener('click',()=>setMode(next));tools.append(button);
  }
  if(!isPrivate&&!row.parent)addAction('返信する',{parent:row.id});
  if(own)addAction('修正する',{...own,edit:true});
  if(tools.childElementCount)card.append(tools);
  return card;
 }
 function render(){
  publicList.replaceChildren();
  pending.replaceChildren();
  const editable=new Map(ownRows.filter(r=>r.state==='published').map(r=>[r.id,r]));
  const visible=new Set();
  if(publicFailed){
   publicList.append(message('コメントを読み込めませんでした。'));
  }else if(!publicRows.length){
   publicList.append(message('まだコメントはありません。'));
  }else{
   const replies=new Map();
   for(const row of publicRows){
    if(!row.parent)continue;
    if(!replies.has(row.parent))replies.set(row.parent,[]);
    replies.get(row.parent).push(row);
   }
   for(const rootRow of publicRows.filter(r=>!r.parent)){
    const thread=styled('div','reader-group');
    visible.add(rootRow.id);
    thread.append(makeCard(rootRow,{own:editable.get(rootRow.id)}));
    if(replies.has(rootRow.id)){
     const children=styled('div','reader-replies');
     for(const row of replies.get(rootRow.id)){
      visible.add(row.id);
      children.append(makeCard(row,{own:editable.get(row.id)}));
     }
     thread.append(children);
    }
    publicList.append(thread);
   }
  }
  if(publicCount){publicCount.hidden=publicFailed;publicCount.textContent=publicFailed?'':visible.size+'件';}
  // A pending edit remains private and does not replace its existing public version.
  // A published entry already on screen gets its edit action on that card, not a second card.
  const ownVisible=ownRows.filter(row=>row.state!=='published'||!visible.has(row.id));
  if(ownFailed)pending.append(message('自分の承認待ちを読み込めませんでした。'));
  else for(const row of ownVisible)pending.append(makeCard(row,{own:row,isPrivate:true}));
  if(ownSection)ownSection.hidden=!ownFailed&&!ownVisible.length;
 }
 const getRows=(get)=>Promise.resolve().then(get).then(rows=>{
  if(!Array.isArray(rows))throw new Error('コメントを読み込めませんでした。');
  return rows;
 });
 const refresh=({allow=()=>true,source=client}={})=>Promise.allSettled([
  getRows(()=>source.publicRows()),getRows(()=>source.pendingRows())
 ]).then(([shared,own])=>{
  if(!allow())return false;
  publicFailed=shared.status==='rejected'; ownFailed=own.status==='rejected';
  publicRows=publicFailed?[]:shared.value; ownRows=ownFailed?[]:own.value;
  render();
  return !publicFailed;
 });
 form.addEventListener('input',()=>{requestId=undefined;cancel.hidden=!draftMode&&!dirty();paintLength();});
 form.addEventListener('compositionstart',()=>{composing=true;});
 form.addEventListener('compositionend',()=>{composing=false;});
 cancel.addEventListener('click',()=>setMode(null,{discard:true}));
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy||composing||e.isComposing||!form.reportValidity())return;
  busy=true; send.disabled=true;
  [text,nick,consent,cancel].forEach(input=>{input.disabled=true;});
  const data={body:text.value,nickname:nick.value,consent:consent.checked};
  const edit=draftMode?.edit;
  try{
   const rows=await client.submit(edit?{...data,action:'edit',id:draftMode.id,rev:draftMode.rev,requestId:requestId??=client.nextId()}:{...data,action:'post',requestId:requestId??=client.nextId(),parent:draftMode?.parent});
   if(!Array.isArray(rows))throw new Error('コメントを読み込めませんでした。');
   ownRows=rows;ownFailed=false;render();
   form.reset();baseline=fields();requestId=undefined;draftMode=null;cancel.hidden=true;mode.textContent='コメントを書く';paintLength();
   notify('受け付けました。運営の承認後に公開されます。');
  }catch(e){notify(e.message,'warning');}
  finally{[text,nick,consent,cancel,send].forEach(input=>{input.disabled=false;});busy=false;}
 });
 return {refresh};
}

