import {validateCleanupStatus,mountAttachmentPicker,chooseFiles,attachmentRows,operation,receipt,attemptUpload,fileError,sizeLabel,downloadFile,revokeDownloads} from './support-files.mjs';
// Called only through the authenticated administrator page. Messages never enter HTML, logs or cache.
export function mountMemberSupport(container,request,active,{onCount=()=>{},english=document.documentElement.lang==='en',attachment=null,attachmentUpload=null,attachmentStatus=null}={}){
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
 layout.append(list,detail);const cleanup=node('details','','member-support-cleanup'),cleanupSummary=node('summary',tr('添付ファイルの保存・自動削除','Attachment storage and cleanup')),cleanupStatus=node('div');cleanup.append(cleanupSummary,cleanupStatus);container.replaceChildren(status,toolbar,...(attachmentStatus?[cleanup]:[]),layout);
 let current=null,canWrite=false,items=[],conversation=null,sequence=0,busy=false,retryDraft='',query='',cursor=null,next=null,hasMore=false;
 let files=[],fileRows=new Map(),fileEnabled=false,fileIntake=false,pending=null,controller=null,uploadDialog=null,cleanupGeneration=0;const urls=new Set();
 const alive=()=>active()&&container.isConnected;
 function button(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b}
 function when(value){return Number.isFinite(value)?new Date(value*1000).toLocaleString(english?'en-GB':'ja-JP',{timeZone:'Asia/Tokyo'}):tr('日時不明','Date unknown')}
 const state=t=>t.blocked?tr('受信停止','Messages paused'):t.status==='resolved'?tr('対応済み','Resolved'):t.awaitingReply===1?tr('未返信','Awaiting reply'):tr('対応中','Open');
 function showCleanup(result){
  if(!result){cleanupSummary.textContent=tr('添付の保管・削除状況：未取得','Attachment storage and cleanup: unavailable');cleanupStatus.replaceChildren(node('p',tr('状態を取得できませんでした。再度更新してください。','Could not read the status. Refresh to try again.')));return;}
  const aggregate=result.stores.every(s=>s.due!==null)?result.stores.reduce((n,s)=>n+s.due,0):null;
  cleanupSummary.textContent=tr('添付の保管・削除状況：','Attachment storage and cleanup: ')+(aggregate===null?tr('未計測','Not measured'):tr('期限超過・未回収 ','Expired or awaiting cleanup ')+aggregate);
  cleanupStatus.replaceChildren(node('p',result.cleanupEnabled?tr('自動削除の設定：有効（実行結果は下記）','Automatic cleanup setting: enabled (last results below)'):tr('自動削除の設定：停止中','Automatic cleanup setting: disabled')));
  const value=x=>String(x??tr('未取得','Unknown'));
  for(const row of result.stores){const section=node('section','','member-support-cleanup-store');section.append(node('h4',row.scope==='owner'?tr('本人専用枠','Owner-only store'):tr('一般会員','General member store')),node('p',tr('最終回収確認：','Last cleanup check: ')+(row.checked===null?tr('未取得','Unknown'):when(row.checked))),node('p',tr('未回収：','Awaiting cleanup: ')+value(row.due)+' ｜ '+tr('今回の失敗：','Last-run failures: ')+value(row.failures)+' ｜ '+tr('再試行中：','Retrying: ')+value(row.retrying)),node('p',tr('繰返失敗：','Repeated failures: ')+value(row.persistentFailures)+' ｜ '+tr('未紐付け残：','Orphan objects: ')+value(row.orphanDue)+' ｜ '+tr('管理対象：','Tracked objects: ')+row.objects),node('p',tr('容量：','Storage: ')+sizeLabel(row.bytes)+' / '+sizeLabel(row.cap)));cleanupStatus.append(section);}
 }
 async function refreshCleanup(){if(!attachmentStatus)return;const generation=++cleanupGeneration;showCleanup(null);try{const raw=await attachmentStatus();if(!alive()||generation!==cleanupGeneration)return;showCleanup(validateCleanupStatus(raw));}catch{if(alive()&&generation===cleanupGeneration)showCleanup(null);}}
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
   msg.append(node('small',(m.sender==='operator'?tr('運営','Operator'):tr('会員','Member'))+' ｜ '+when(m.created)),node('p',m.body));
   for(const file of fileRows.get(m.id)||[])msg.append(file.expired?node('small',tr('添付の保存期限が終了','Attachment expired')):button(file.filename+' · '+sizeLabel(file.bytes)+' · '+tr('保存','Download'),()=>getFile(file)));stack.append(msg);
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
  entry.maxLength=800;entry.rows=4;entry.required=true;entry.value=retryDraft;entry.disabled=!!pending;entry.oninput=()=>{retryDraft=entry.value;};
  entry.setAttribute('aria-label',tr('会員への返信','Reply to member'));
  const send=node('button',tr('返信を送信','Send reply'),'primary');send.type='submit';send.disabled=files.length>0&&!fileIntake;
  const label=node('p',tr('添付ファイル（任意）','Attachments (optional)'),'support-picker-title'),picker=node('div');const hint=node('small',tr('最大3件、JPEG/PNG/WebP/PDF各5 MiB、TXT各512 KiB。添付は30日で保存期限終了、本文は残ります。','Up to 3 files: JPEG/PNG/WebP/PDF 5 MiB each; TXT 512 KiB each. Files expire after 30 days; messages remain.'));
  const selected=node('div','','member-support-files');for(const [i,file] of files.entries()){const row=node('div','','member-support-file');const remove=button(tr('外す','Remove'),()=>{if(!pending&&!busy){files.splice(i,1);showConversation();}});remove.disabled=!!pending;remove.setAttribute('aria-label',tr('外す：','Remove: ')+file.file.name);row.append(node('span',file.file.name+' · '+sizeLabel(file.file.size)),remove);selected.append(row);}
  form.append(entry,label,picker,hint,selected);
  // Picker is mounted after the form is attached below, preserving the real
  // click's browser file/camera activation and avoiding stale detached state.
  const mountPicker=()=>{const controller=mountAttachmentPicker(picker,{tr,id:'admin-support-files',enabled:()=>alive()&&canWrite&&fileEnabled&&fileIntake&&!pending&&!busy,onSelect:(chosen,options)=>{try{files=chooseFiles(files,chosen,options);}catch(e){status.textContent=fileError(e.message,tr);}showConversation();}});controller.setDisabled(!alive()||!canWrite||!fileEnabled||!fileIntake||!!pending);controller.setCount(files.length);};
if(!fileEnabled)form.append(node('small',tr('添付機能は未接続です。本文のみ送信できます。','Attachments unavailable. Text-only messages remain available.')));else if(!fileIntake)form.append(node('small',tr('自動削除の確認が取れないため新規添付は停止中です。本文のみ送信する場合は選択した添付を外してください。期限内の添付は保存できます。','New attachments are paused pending cleanup verification. Remove selected files to send text only. Existing unexpired attachments remain downloadable.')));
  if(pending){form.append(button(tr('同じ送信を確認・再試行','Retry identical submission'),()=>sendFiles(true)),button(tr('保留入力を破棄','Discard pending draft'),()=>{if(window.confirm(tr('送信済みの場合もあります。入力を破棄しますか？','The message may have been sent. Discard draft?'))){pending=null;files=[];retryDraft='';showConversation();}}));}else form.append(send);
  form.addEventListener('submit',e=>{e.preventDefault();if(entry.value.trim()){retryDraft=entry.value;if(files.length)sendFiles();else action('reply',entry.value);}});detail.append(form);mountPicker();
 }
 function clearFiles(){controller?.abort();controller=null;uploadDialog?.remove();uploadDialog=null;files=[];fileRows.clear();fileEnabled=false;fileIntake=false;pending=null;revokeDownloads(urls);}
 function dropConversation(){current=null;conversation=null;retryDraft='';clearFiles();detail.replaceChildren()}
 function firstPage(clearDetail=true){if(busy)return;cursor=null;next=null;hasMore=false;if(clearDetail)dropConversation();refresh()}
 async function refresh(){
  const n=++sequence;++cleanupGeneration;onCount(null);next=null;hasMore=false;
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
   void refreshCleanup();
  }catch{
   if(!alive()||n!==sequence)return;
   reset();showList();list.replaceChildren();showCleanup(null);
   status.textContent=tr('相談を取得できません。再度更新してください。','Could not load conversations. Refresh to try again.');
  }
 }
 function reset(){++cleanupGeneration;dropConversation();items=[];canWrite=false;next=null;hasMore=false;onCount(null);showCleanup(null);}
 async function open(number){
  if(busy||!/^[0-9A-F]{10}$/.test(number))return;
  const n=++sequence;dropConversation();
  try{
   const body=await request('?number='+encodeURIComponent(number));
   if(!alive()||n!==sequence)return;
   current=number;conversation=body;if(!await loadFiles(number,body.messages,n,true))return;showList();showConversation();
  }catch{if(alive()&&n===sequence)status.textContent=tr('相談を開けませんでした。','Could not open the conversation.');}
 }
 async function older(){
  const n=++sequence,number=current,before=conversation?.messages[0]?.id;
  if(!before||busy)return;
  try{
   const body=await request('?number='+encodeURIComponent(number)+'&before='+encodeURIComponent(before));
   if(!alive()||n!==sequence||current!==number)return;
   conversation={...body,messages:[...body.messages,...conversation.messages]};if(!await loadFiles(number,body.messages,n,false))return;showConversation();
  }catch{if(alive()&&n===sequence)status.textContent=tr('以前の相談を取得できませんでした。','Could not load older messages.');}
 }
 async function action(type,body=''){
  if(!canWrite||!conversation||busy||pending)return;
  const number=current,n=++sequence,revision=conversation.thread.revision;busy=true;toolbar.inert=true;detail.inert=true;
  try{
   const result=await request('',{number,revision,action:type,body});
   if(!alive()||n!==sequence||number!==current)return;
   conversation=result;retryDraft='';if(!await loadFiles(number,result.messages,n,true))return;showConversation();
   cursor=null;await refresh();
  }catch{
   if(!alive()||n!==sequence)return;
   onCount(null);conversation=null;detail.replaceChildren();
   status.textContent=tr('保存を確認できません。相談を開き直し、送信済みか確かめてください。','Could not confirm the save. Reopen the conversation to check before resending.');
  }finally{busy=false;toolbar.inert=false;detail.inert=false;}
 }
 async function loadFiles(number,messages,n,reset){
  if(reset)fileRows.clear();fileEnabled=false;fileIntake=false;let intake=true;
  if(!attachment)return true;
  const ids=messages.map(m=>m.id);
  try{for(let i=0;i<Math.max(1,ids.length);i+=50){const group=ids.slice(i,i+50),result=await attachment(number,'list',{ids:group});if(!alive()||n!==sequence||current!==number)return false;intake=intake&&result.intakeReady===true;const rows=attachmentRows(result,group);for(const id of group)fileRows.set(id,rows.filter(x=>x.message_id===id));}
   fileEnabled=true;fileIntake=intake;return true;
  }catch{if(!alive()||n!==sequence||current!==number)return false;fileRows.clear();return true;}
 }
 async function getFile(record){
  if(!fileEnabled||busy||!current||!attachment)return;
  const n=sequence,number=current;
  try{const blob=await attachment(number,'download',{id:record.id});if(!alive()||n!==sequence||current!==number)return;await request('?number='+encodeURIComponent(number));if(!alive()||n!==sequence||current!==number)return;downloadFile(blob,record,urls);}catch(e){if(alive()&&n===sequence)status.textContent=fileError(e.message,tr);}
 }
 async function sendFiles(retry=false){
  if(!canWrite||!conversation||!fileEnabled||(!retry&&!fileIntake)||!attachment||!attachmentUpload||busy||(!files.length&&!pending)||(!retry&&pending))return;
  const n=++sequence,number=current,selected=files.slice(),saved=pending;busy=true;toolbar.inert=true;detail.inert=true;
  const ctl=new AbortController();controller=ctl;let dialog=null;
  try{
   if(!saved){
    dialog=node('dialog','','member-support-upload-dialog');uploadDialog=dialog;
    dialog.append(node('p',tr('添付を送信準備中…','Preparing attachments…')),button(tr('中止','Cancel'),()=>ctl.abort()));dialog.addEventListener('cancel',e=>{e.preventDefault();ctl.abort();});document.body.append(dialog);dialog.showModal();
    await attemptUpload((record,signal)=>attachmentUpload(number,record,signal),selected,ctl.signal,()=>alive()&&n===sequence&&number===current);
    if(!alive()||n!==sequence||current!==number)return;
    if(ctl.signal.aborted)throw Error('cancelled');
    // Existing revision is part of the immutable retry request.
    pending=operation(retryDraft,selected,conversation.thread.revision);dialog.remove();uploadDialog=null;dialog=null;
   }
   receipt(await attachment(number,'send',pending));if(!alive()||n!==sequence||current!==number)return;
   pending=null;files=[];retryDraft='';const updated=await request('?number='+encodeURIComponent(number));
   if(!alive()||n!==sequence||current!==number)return;
   conversation=updated;if(!await loadFiles(number,updated.messages,n,true))return;showConversation();cursor=null;await refresh();
  }catch(e){
   if(!alive()||n!==sequence||current!==number)return;
   // Retaining an uncertain send is safe only if the original thread remains authenticated.
   try{const fresh=await request('?number='+encodeURIComponent(number));if(!alive()||n!==sequence||current!==number)return;conversation=fresh;}catch{if(alive()&&n===sequence){dropConversation();status.textContent=tr('権限を確認できません。相談を開き直してください。','Access could not be confirmed. Reopen the conversation.');}return;}
   if(e.message==='cleanup')fileIntake=false;
   status.textContent=(pending?tr('送信結果が不明です。同じ送信の再試行だけが可能です。','Delivery uncertain. Retry only the identical submission.')+' ':'')+fileError(ctl.signal.aborted?'cancelled':e.message,tr);showConversation();
  }finally{dialog?.remove();if(uploadDialog===dialog)uploadDialog=null;if(controller===ctl)controller=null;busy=false;toolbar.inert=false;detail.inert=false;}
 }
 filter.addEventListener('change',()=>firstPage(true));
 searchForm.addEventListener('submit',event=>{event.preventDefault();if(busy)return;const value=search.value.trim().toUpperCase();if(value&&!/^[0-9A-F]{1,10}$/.test(value)){status.textContent=tr('会員番号は0〜9、A〜Fで入力してください。','Enter a hexadecimal member ID.');return}query=value;search.value=value;firstPage(true)});
 refresh();
 return ()=>{sequence++;reset();container.replaceChildren();};
}
