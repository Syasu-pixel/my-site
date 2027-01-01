// Called only through the authenticated administrator page. Messages never enter HTML, logs or cache.
export function mountMemberSupport(container,request,active,{onCount=()=>{},english=document.documentElement.lang==='en'}={}){
 const tr=(ja,en)=>english?en:ja;
 const node=(tag,text='',klass='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(klass)e.className=klass;return e};
 const status=node('p',tr('相談を取得しています…','Loading conversations…'));status.setAttribute('role','status');
 const toolbar=node('div','','choices'),label=node('label',tr('表示順・状態','Order and status'));
 const filter=node('select');label.append(filter);toolbar.append(label);
 for(const [value,label] of [['latest',tr('最新順','Newest first')],['pending',tr('未返信','Awaiting reply')],['resolved',tr('対応済み','Resolved')]]){
  const option=node('option',label);option.value=value;filter.append(option);
 }
 const searchForm=node('form','','member-support-search'),searchLabel=node('label',tr('会員番号で検索','Search member ID')),search=node('input');search.type='search';search.maxLength=10;search.autocomplete='off';search.placeholder=tr('番号の先頭から入力','Enter the ID prefix');search.setAttribute('aria-label',tr('会員番号で検索','Search member ID'));searchLabel.append(search);
 const searchSubmit=node('button',tr('検索','Search'));searchSubmit.type='submit';searchForm.append(searchLabel,searchSubmit);toolbar.append(searchForm,button(tr('更新','Refresh'),()=>firstPage(false)));
 const layout=node('div','','member-support-layout'),list=node('section','','member-support-list'),detail=node('section','','member-support-detail');
 layout.append(list,detail);container.replaceChildren(status,toolbar,layout);
 let current=null,canWrite=false,items=[],conversation=null,sequence=0,busy=false,retryDraft='',query='',cursor=null,next=null,hasMore=false;
 const alive=()=>active()&&container.isConnected;
 function button(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b}
 function when(value){return Number.isFinite(value)?new Date(value*1000).toLocaleString(english?'en-GB':'ja-JP',{timeZone:'Asia/Tokyo'}):tr('日時不明','Date unknown')}
 const state=t=>t.blocked?tr('受信停止','Messages paused'):t.status==='resolved'?tr('対応済み','Resolved'):t.awaitingReply===1?tr('未返信','Awaiting reply'):tr('対応中','Open');
 function showList(){
  if(!alive())return;
  list.replaceChildren(node('h3',tr('会員別の相談','Member conversations')));
  if(!items.length)list.append(node('p',tr('この条件の相談はありません。','No conversations match this filter.')));
  for(const row of items){
   const b=button(row.code+' ｜ '+state(row)+(row.unread?' ｜ '+tr('未読 ','Unread ')+row.unread:''),()=>open(row.code));
   b.setAttribute('aria-pressed',String(current===row.code));list.append(b);
  }
  const controls=node('div','','choices');
  if(cursor)controls.append(button(tr('先頭ページへ','First page'),()=>firstPage(true)));
  if(hasMore&&next)controls.append(button(tr('次の100件','Next 100'),()=>{if(!busy){cursor=next;dropConversation();refresh()}}));
  if(controls.childElementCount)list.append(controls);
 }
 function showConversation(){
  if(!alive()||!conversation)return;
  const h=conversation.thread,last=conversation.messages.at(-1);
  detail.replaceChildren(node('h3',tr('会員番号 ','Member ID ')+current),node('p',state({...h,awaitingReply:last?.sender==='member'?1:0})));
  if(conversation.more&&conversation.messages.length)detail.append(button(tr('以前のメッセージ','Older messages'),older));
  const stack=node('div','','member-support-messages');
  for(const m of conversation.messages){
   const msg=node('div','','member-support-message '+(m.sender==='operator'?'operator':'member'));
   msg.append(node('small',(m.sender==='operator'?tr('運営','Operator'):tr('会員','Member'))+' ｜ '+when(m.created)),node('p',m.body));stack.append(msg);
  }
  detail.append(stack);
  if(!canWrite){detail.append(node('p',tr('現在は閲覧専用です。','Read only.')));return}
  const controls=node('div','','choices');
  controls.append(button(tr('既読にする','Mark read'),()=>action('read')),button(tr('対応済みにする','Mark resolved'),()=>action('resolve')),
   button(h.blocked?tr('受信を再開','Resume messages'):tr('受信を停止','Pause messages'),()=>{
    if(window.confirm(h.blocked?tr('この会員からの受信を再開しますか？','Resume messages for this member?'):tr('この会員からの新規相談を停止しますか？','Pause new messages from this member?')))action(h.blocked?'unblock':'block');
   }));
  detail.append(controls);
  const form=node('form'),entry=node('textarea');
  entry.maxLength=800;entry.rows=4;entry.required=true;entry.value=retryDraft;
  entry.setAttribute('aria-label',tr('会員への返信','Reply to member'));
  const send=node('button',tr('返信を送信','Send reply'),'primary');send.type='submit';
  form.append(entry,send);form.addEventListener('submit',e=>{e.preventDefault();if(entry.value.trim())action('reply',entry.value)});detail.append(form);
 }
 function dropConversation(){current=null;conversation=null;retryDraft='';detail.replaceChildren()}
 function firstPage(clearDetail=true){if(busy)return;cursor=null;next=null;hasMore=false;if(clearDetail)dropConversation();refresh()}
 async function refresh(){
  const n=++sequence;onCount(null);next=null;hasMore=false;
  try{
   const params=new URLSearchParams({view:filter.value});if(query)params.set('q',query);if(cursor){params.set('beforeChanged',String(cursor.changed));params.set('beforeCode',cursor.code)}
   const body=await request('?'+params);
   if(!alive()||n!==sequence)return;
   if(!Array.isArray(body.threads)||body.threads.length>100||!Number.isSafeInteger(body.pendingCount)||body.pendingCount<0||typeof body.hasMore!=='boolean')throw Error();
   const last=body.threads.at(-1),c=body.next;
   if(body.hasMore&&(!last||!c||!Number.isSafeInteger(c.changed)||c.changed<0||!/^[0-9A-F]{10}$/.test(c.code)||c.changed!==last.changed||c.code!==last.code)||!body.hasMore&&c!==null)throw Error();
   items=body.threads;next=c;hasMore=body.hasMore;canWrite=body.canWrite===true;showList();onCount(body.pendingCount);
   status.textContent=tr('未返信の会員スレッド：','Conversations awaiting a reply: ')+body.pendingCount+' ・ '+(canWrite?tr('返信可能','Replies enabled'):tr('閲覧専用','Read only'));
   if(!current)detail.replaceChildren(node('p',tr('相談を選択してください。','Select a conversation.')));
  }catch{
   if(!alive()||n!==sequence)return;
   reset();showList();list.replaceChildren();
   status.textContent=tr('相談を取得できません。再度更新してください。','Could not load conversations. Refresh to try again.');
  }
 }
 function reset(){dropConversation();items=[];canWrite=false;next=null;hasMore=false;onCount(null);}
 async function open(number){
  if(busy||!/^[0-9A-F]{10}$/.test(number))return;
  const n=++sequence;current=null;conversation=null;retryDraft='';detail.replaceChildren();
  try{
   const body=await request('?number='+encodeURIComponent(number));
   if(!alive()||n!==sequence)return;
   current=number;conversation=body;showList();showConversation();
  }catch{if(alive()&&n===sequence)status.textContent=tr('相談を開けませんでした。','Could not open the conversation.');}
 }
 async function older(){
  const n=++sequence,number=current,before=conversation?.messages[0]?.id;
  if(!before||busy)return;
  try{
   const body=await request('?number='+encodeURIComponent(number)+'&before='+encodeURIComponent(before));
   if(!alive()||n!==sequence||current!==number)return;
   conversation={...body,messages:[...body.messages,...conversation.messages]};showConversation();
  }catch{if(alive()&&n===sequence)status.textContent=tr('以前の相談を取得できませんでした。','Could not load older messages.');}
 }
 async function action(type,body=''){
  if(!canWrite||!conversation||busy)return;
  const number=current,n=++sequence,revision=conversation.thread.revision;busy=true;toolbar.inert=true;detail.inert=true;
  try{
   const result=await request('',{number,revision,action:type,body});
   if(!alive()||n!==sequence||number!==current)return;
   conversation=result;retryDraft='';showConversation();
   cursor=null;await refresh();
  }catch{
   if(!alive()||n!==sequence)return;
   onCount(null);conversation=null;detail.replaceChildren();
   status.textContent=tr('保存を確認できません。相談を開き直し、送信済みか確かめてください。','Could not confirm the save. Reopen the conversation to check before resending.');
  }finally{busy=false;toolbar.inert=false;detail.inert=false;}
 }
 filter.addEventListener('change',()=>firstPage(true));
 searchForm.addEventListener('submit',event=>{event.preventDefault();if(busy)return;const value=search.value.trim().toUpperCase();if(value&&!/^[0-9A-F]{1,10}$/.test(value)){status.textContent=tr('会員番号は0〜9、A〜Fで入力してください。','Enter a hexadecimal member ID.');return}query=value;search.value=value;firstPage(true)});
 refresh();
 return ()=>{sequence++;reset();container.replaceChildren();};
}
