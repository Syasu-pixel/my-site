// Memory-only support attachments. Never render content inline, persist files or log metadata.
export const MAX_BYTES=5*1024*1024,MAX_FILES=3,MAX_TEXT_BYTES=512*1024;
export const mimeExtensions={'image/jpeg':['jpg','jpeg'],'image/png':['png'],'image/webp':['webp'],'application/pdf':['pdf'],'text/plain':['txt']};
export const acceptFiles=Object.keys(mimeExtensions).join(',')+',.jpg,.jpeg,.png,.webp,.pdf,.txt';
export const acceptPhotos='image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
// The same validated file-selection path handles desktop drops, normal files,
// photo library selection and a native rear-camera hint. No selection uploads.
export function mountAttachmentPicker(container,{tr,onSelect,enabled=()=>true,id='support-files'}){
 const make=(tag,text='',className='')=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
 const drop=make('div','','support-picker-drop'),label=make('p',tr('ここにファイルをドロップ','Drop files here'),'support-picker-desktop'),tip=make('small',tr('対応端末では写真・カメラからも選択できます。選択だけでは送信されません。','Supported devices can also choose photos or use the camera. Selection alone does not send files.'),'support-picker-tip'),actions=make('div','','support-picker-actions'),count=make('small','','support-picker-count');
 drop.setAttribute('role','group');drop.setAttribute('aria-label',tr('添付ファイルの選択','Select attachments'));count.setAttribute('aria-live','polite');
 const controls=[];
 const allowed=()=>container.isConnected&&enabled();
 const sources=[['files',tr('ファイルを選択','Choose files'),acceptFiles,true,false],['photos',tr('写真を選択','Choose photos'),acceptPhotos,true,true],['camera',tr('カメラで撮影','Take photo'),acceptPhotos,false,true]];
 for(const [source,name,accept,multiple,imagesOnly] of sources){
  const input=make('input','','support-picker-native');input.type='file';input.id=source==='files'?id:id+'-'+source;input.accept=accept;input.multiple=multiple;input.tabIndex=-1;input.setAttribute('aria-hidden','true');
  if(source==='camera')input.setAttribute('capture','environment');
  const button=make('button',name,'secondary support-picker-button'+(source==='files'?'':' support-picker-mobile'));button.type='button';button.dataset.attachmentSource=source;button.setAttribute('aria-controls',input.id);button.setAttribute('aria-label',source==='camera'?tr('カメラで撮影（対応端末）','Take photo (supported devices)'):name);
  button.addEventListener('click',()=>{if(allowed())input.click();});
  input.addEventListener('change',()=>{const files=Array.from(input.files||[]);input.value='';if(allowed()&&files.length)onSelect(files,{imagesOnly,source});});
  actions.append(button,input);controls.push({input,button});
 }
 const isFiles=event=>Array.from(event.dataTransfer?.types||[]).includes('Files');
 drop.addEventListener('dragover',event=>{if(!isFiles(event))return;event.preventDefault();event.dataTransfer.dropEffect=allowed()?'copy':'none';drop.classList.toggle('support-picker-over',allowed());});
 drop.addEventListener('dragleave',event=>{if(!drop.contains(event.relatedTarget))drop.classList.remove('support-picker-over');});
 drop.addEventListener('drop',event=>{if(!isFiles(event))return;event.preventDefault();drop.classList.remove('support-picker-over');const files=Array.from(event.dataTransfer?.files||[]);if(allowed()&&files.length)onSelect(files,{imagesOnly:false,source:'drop'});});
 drop.append(label,actions,count,tip);container.replaceChildren(drop);
 const setDisabled=disabled=>{drop.setAttribute('aria-disabled',String(!!disabled));for(const {input,button} of controls){input.disabled=!!disabled;button.disabled=!!disabled;}if(disabled)drop.classList.remove('support-picker-over');};
 const setCount=number=>{count.textContent=tr('選択済み ','Selected ')+number+' / '+MAX_FILES;};
 setDisabled(!allowed());setCount(0);
 return {setDisabled,setCount};
}

export const attachmentId=()=>crypto.randomUUID().replaceAll('-','').toLowerCase();
const idOK=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id);
const filenameOK=name=>typeof name==='string'&&name.length>0&&name.length<=120&&!/[\u0000-\u001f\u007f/\\]/.test(name);
export function validateFile(file){
 if(!file||!filenameOK(file.name))throw Error('filename');
 if(!Number.isInteger(file.size)||file.size<1||file.size>MAX_BYTES)throw Error('size');
 const ext=file.name.split('.').at(-1).toLowerCase();
 const mime=file.type||Object.keys(mimeExtensions).find(m=>mimeExtensions[m].includes(ext));
 if(!Object.hasOwn(mimeExtensions,mime)||!mimeExtensions[mime].includes(ext))throw Error('type');
 if(mime==='text/plain'&&file.size>MAX_TEXT_BYTES)throw Error('size');
 return {file,mime,id:attachmentId(),ready:false};
}
export function chooseFiles(current,files,{imagesOnly=false}={}){
 if(current.length+files.length>MAX_FILES)throw Error('count');
 let records;try{records=Array.from(files,validateFile);}catch(error){if(imagesOnly&&error.message==='type')throw Error('image-type');throw error;}if(imagesOnly&&records.some(record=>!record.mime.startsWith('image/')))throw Error('image-type');
 return [...current,...records];
}
export function attachmentRows(data,ids){
 if(!Array.isArray(data?.attachments)||data.attachments.length>ids.length*MAX_FILES)throw Error('attachments');
 const seen=new Set(),counts=new Map();
 for(const item of data.attachments){
  if(!idOK(item.id)||seen.has(item.id)||!ids.includes(item.message_id)||![0,1].includes(item.expired)||!Number.isSafeInteger(item.expires))throw Error('attachments');
  seen.add(item.id);counts.set(item.message_id,(counts.get(item.message_id)||0)+1);if(counts.get(item.message_id)>MAX_FILES)throw Error('attachments');
  if(item.expired===1){if(item.filename!==null||item.mime!==null||item.bytes!==null)throw Error('attachments');}
  else if(!filenameOK(item.filename)||!Object.hasOwn(mimeExtensions,item.mime)||!Number.isInteger(item.bytes)||item.bytes<1||item.bytes>(item.mime==='text/plain'?MAX_TEXT_BYTES:MAX_BYTES))throw Error('attachments');
 }
 return data.attachments;
}
export function fileHeaders(record){return {'Content-Type':'application/octet-stream','X-DC-Attachment-Id':record.id,'X-DC-Attachment-Name':encodeURIComponent(record.file.name),'X-DC-Attachment-Mime':record.mime};}
export function operation(body,files,revision=null){if(!body.trim()||!files.length||files.length>MAX_FILES)throw Error('form');return Object.freeze({id:attachmentId(),body:body.trim(),files:Object.freeze(files.map(f=>f.id)),revision});}
export const sizeLabel=n=>n===0?'0 KiB':n<1024*1024?Math.max(1,Math.round(n/1024))+' KiB':(n/1024/1024).toFixed(2)+' MiB';
export function receipt(result){if(result?.ok!==true||!Number.isSafeInteger(result.messageId)||result.messageId<1||typeof result.replayed!=='boolean')throw Error('receipt');return result;}
export function attemptUpload(upload,records,signal,alive){
 return (async()=>{for(const record of records){if(signal?.aborted||!alive())throw Error('cancelled');if(record.ready)continue;
 const result=await upload(record,signal);if(signal?.aborted||!alive())throw Error('cancelled');if(result?.id!==record.id||result.ready!==true)throw Error('receipt');record.ready=true;}})();
}
export function fileError(code,tr){return ({filename:tr('ファイル名を確認してください。','Check the file name.'),size:tr('写真・PDFは5 MiB、TXTは512 KiB以下です。','Photos/PDF: up to 5 MiB. TXT: up to 512 KiB.'),type:tr('JPEG・PNG・WebP・PDF・TXTのみ添付できます。HEIC/HEIFはJPEGに変換してから選択してください。','Only JPEG, PNG, WebP, PDF and TXT are supported. Convert HEIC/HEIF photos to JPEG before selecting.'),'image-type':tr('写真・カメラはJPEG・PNG・WebPのみ対応しています。HEIC/HEIFはJPEGに変換してください。','Photos and camera support JPEG, PNG and WebP only. Convert HEIC/HEIF to JPEG.'),count:tr('添付は3件までです。','Choose at most three files.'),limited:tr('連続操作が多いため、時間をおいて再試行してください。','Too many requests. Wait before retrying.'),blocked:tr('現在、送信を受け付けていません。','Sending is paused.'),cleanup:tr('自動削除の確認が取れないため新規添付は一時停止中です。添付を外して本文のみ送信できます。','New attachments are temporarily paused pending cleanup verification. Remove selected files to send text only.'),closed:tr('添付機能は未接続です。本文のみ送信できます。','Attachments are unavailable. Text-only messages remain available.'),cancelled:tr('送信前に中止しました。準備済みの一時ファイルが残る場合があります。','Cancelled before sending. Prepared temporary files may remain until cleanup.'),expired:tr('添付の保存期限が終了しました。','The attachment has expired.'),missing:tr('添付ファイルを取得できません。','The attachment is unavailable.'),stale:tr('相談の状態、添付期限、または送信回数の制限により確認できません。少し時間をおいて状態を更新してください。','Could not confirm due to a conversation change, attachment expiration or send limit. Wait and refresh.'),duplicate:tr('以前の送信と一致しません。再送せず確認してください。','Submission does not match the previous attempt. Check before retrying.')})[code]||tr('添付処理を確認できませんでした。時間をおいて再試行してください。','Could not confirm the attachment operation. Try again later.');}
export function downloadFile(blob,record,urls){
 if(!(blob instanceof Blob)||blob.size!==record.bytes||blob.size>MAX_BYTES)throw Error('attachments');
 const url=URL.createObjectURL(blob);urls.add(url);try{const a=document.createElement('a');a.href=url;a.download=record.filename;a.rel='noopener';document.body.append(a);a.click();a.remove();}finally{setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url)},0);}
}
export function revokeDownloads(urls){for(const url of urls)URL.revokeObjectURL(url);urls.clear();}
// Private member save is a separate, real user click after bytes and scope were
// verified. It avoids a synthetic click after asynchronous requests, and leaves
// no permanent URL or inline preview. Caller revokes on every view/scope change.
export function offerDownload(blob,record,urls,container,label,available){
 if(!(blob instanceof Blob)||blob.size!==record.bytes||blob.size>MAX_BYTES||!container?.isConnected||record.expired!==0)throw Error('attachments');
 const remaining=Math.min(30000,record.expires*1000-Date.now());if(!(remaining>0))throw Error('expired');
 const url=URL.createObjectURL(blob);urls.add(url);
 const anchor=document.createElement('a');anchor.href=url;anchor.download=record.filename;anchor.rel='noopener';anchor.className='secondary support-ready-save';anchor.textContent=label;
 let timer,used=false,live=true;
 function revoke(){if(!live)return;live=false;clearTimeout(timer);anchor.remove();URL.revokeObjectURL(url);urls.delete(url);}
 anchor.addEventListener('click',event=>{
  // This is the locally generated, authenticated Blob capability only.
  // Keep the site's ordinary-link rewrite/allowlist from rewriting its URL.
  // As for the existing software PDF, do not change the global link policy.
  event.stopPropagation();
  if(!live||used||!available()||Date.now()>=record.expires*1000){event.preventDefault();if(!used)revoke();return;}
  used=true;clearTimeout(timer);timer=setTimeout(revoke,1000);
 });
 container.replaceChildren(anchor);timer=setTimeout(revoke,remaining);
 return revoke;
}


// Aggregate operator-only cleanup result; unknown is never rendered as zero.
export function validateCleanupStatus(value){
 if(typeof value?.cleanupEnabled!=='boolean'||!Array.isArray(value.stores)||value.stores.length!==2)throw Error('status');
 const keys=['checked','failures','due','retrying','persistentFailures','orphanDue'],nat=x=>Number.isSafeInteger(x)&&x>=0,seen=new Set();
 const stores=value.stores.map(s=>{if(!['regular','owner'].includes(s.scope)||seen.has(s.scope)||!nat(s.objects)||!nat(s.bytes)||!nat(s.cap)||s.cap===0||keys.some(k=>s[k]!==null&&!nat(s[k])))throw Error('status');seen.add(s.scope);return Object.fromEntries(['scope',...keys,'objects','bytes','cap'].map(k=>[k,s[k]]));});
 return {cleanupEnabled:value.cleanupEnabled,stores};
}
