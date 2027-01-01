import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateFile,chooseFiles,attachmentRows,attemptUpload,operation,receipt,fileHeaders,MAX_BYTES,MAX_TEXT_BYTES,validateCleanupStatus,offerDownload,mountAttachmentPicker,acceptPhotos} from './v39-assets/support-files.mjs';
import {memberDesk} from '../member-desk.mjs';
const f=(name,type,size)=>new File([new Uint8Array(size)],name,{type});
test('client rejects oversized, type mismatch, unsafe name, fourth item, empty file; TXT limit exact',()=>{
 assert.equal(validateFile(f('photo.jpg','image/jpeg',MAX_BYTES)).file.size,MAX_BYTES);
 assert.equal(validateFile(f('read.txt','text/plain',MAX_TEXT_BYTES)).file.size,MAX_TEXT_BYTES);
 for(const file of [f('read.txt','text/plain',MAX_TEXT_BYTES+1),f('large.pdf','application/pdf',MAX_BYTES+1),f('fake.jpg','application/pdf',3),f('script.html','text/html',3),f('bad\\x.pdf','application/pdf',3),f('empty.pdf','application/pdf',0)])assert.throws(()=>validateFile(file));
 const three=chooseFiles([],[f('a.jpg','image/jpeg',3),f('b.txt','',3),f('c.webp','image/webp',3)]);assert.equal(three.length,3);assert.throws(()=>chooseFiles(three,[f('d.pdf','application/pdf',3)]));
});
test('raw file identity remains stable between partial upload recovery and immutable message retry',async()=>{
 const records=chooseFiles([],[f('a.jpg','image/jpeg',3),f('b.pdf','application/pdf',3)]),calls=[];
 await assert.rejects(attemptUpload(async record=>{calls.push(record.id);if(calls.length===2)throw Error('unavailable');return {id:record.id,ready:true}},records,new AbortController().signal,()=>true));
 assert.equal(records[0].ready,true);assert.equal(records[1].ready,false);
 await attemptUpload(async record=>{calls.push(record.id);return {id:record.id,ready:true}},records,new AbortController().signal,()=>true);
 assert.deepEqual(calls,[records[0].id,records[1].id,records[1].id]);
 const op=operation('same body',records,4);assert.equal(op.body,'same body');assert.equal(op.revision,4);assert.deepEqual(op.files,records.map(x=>x.id));assert.equal(receipt({ok:true,messageId:5,replayed:true}).messageId,5);
 const c=new AbortController();c.abort();await assert.rejects(attemptUpload(()=>{throw Error('must not call')},records,c.signal,()=>true),/cancelled/);
 const headers=fileHeaders(records[0]);assert.equal(headers['Content-Type'],'application/octet-stream');assert.equal(headers['X-DC-Attachment-Id'],records[0].id);
});
test('attachment metadata rejects cross-message IDs and malformed expired descriptors',()=>{
 const base={id:'1'.repeat(32),message_id:3,filename:'a.pdf',mime:'application/pdf',bytes:3,expires:123,expired:0};
 assert.deepEqual(attachmentRows({attachments:[base]},[3]),[base]);assert.throws(()=>attachmentRows({attachments:[base]},[4]));
 assert.throws(()=>attachmentRows({attachments:[{...base,expired:1}]},[3]));
 assert.equal(attachmentRows({attachments:[{...base,expired:1,filename:null,mime:null,bytes:null}]},[3])[0].expired,1);
 assert.deepEqual(attachmentRows({attachments:[]},[]),[]);
});
test('actual member adapter sends raw bytes with bound live scope and identical retry payload',async()=>{
 const calls=[],desk=memberDesk(async(route,data,opts)=>{calls.push({route,data,opts});if(route==='me')return {scope:'fixture-scope',number:'0000000001',profile:{name:'Test',icon:'bolt',photo:'',stars:[],favorites:[],software:{},display:[],earned:[]}};if(route.endsWith('upload'))return {id:opts.headers['X-DC-Attachment-Id'],ready:true};if(route.endsWith('send'))return {ok:true,messageId:1,replayed:false};if(route.endsWith('download'))return new Blob(['test']);return {attachments:[]}});
 await desk.refresh();const rec=validateFile(f('file.pdf','application/pdf',4)),op=operation('body',[rec]);
 await desk.supportAttachmentUpload(rec,new AbortController().signal);await desk.supportAttachmentSend(op);await desk.supportAttachmentSend(op);await desk.supportAttachmentList([1]);assert.equal((await desk.supportAttachmentDownload(rec.id)).size,4);
 const upload=calls[1];assert.equal(upload.route,'support-attachment-upload');assert.equal(upload.data.scope,'fixture-scope');assert.strictEqual(upload.opts.raw,rec.file);assert.equal(upload.opts.headers['X-DC-Attachment-Name'],'file.pdf');assert.deepEqual(calls[2].data,calls[3].data);assert.equal(calls.at(-1).opts.binary,true);
});

test('operator cleanup status preserves unknown, verifies numeric aggregates, rejects duplicate stores',()=>{
 const make=scope=>({scope,checked:null,failures:null,due:null,retrying:null,persistentFailures:null,orphanDue:null,objects:0,bytes:0,cap:5000});
 const regular=make('regular'),owner=make('owner');const r=validateCleanupStatus({cleanupEnabled:false,stores:[regular,owner]});assert.equal(r.stores[0].due,null);assert.equal(r.stores[0].bytes,0);
 assert.throws(()=>validateCleanupStatus({cleanupEnabled:true,stores:[regular,regular]}));assert.throws(()=>validateCleanupStatus({cleanupEnabled:true,stores:[{...regular,due:-1},owner]}));assert.throws(()=>validateCleanupStatus({cleanupEnabled:true,stores:[{...regular,orphanDue:undefined},owner]}));
});

// Run the exact production aggregate fetch function in isolation. Conversation selection
// advances sequence independently; only dashboard refresh/reset advances cleanupGeneration.
test('cleanup response survives selecting a conversation; reset and later refresh reject stale status',async()=>{
 const vm=await import('node:vm'),fs=await import('node:fs');
 const source=fs.readFileSync(new URL('../../../../admin/member-support.mjs',import.meta.url),'utf8');
 const fetchBody=source.slice(source.indexOf('async function refreshCleanup(){'),source.indexOf(' function showList(){'));
 const resetBody=source.slice(source.indexOf('function reset(){'),source.indexOf(' async function open(number){'));
 const outputs=[],pending=[];let active=true;const ctx={cleanupGeneration:0,sequence:0,alive:()=>active,showCleanup:x=>outputs.push(x),validateCleanupStatus:x=>x,attachmentStatus:()=>new Promise(r=>pending.push(r)),dropConversation(){},items:[],canWrite:true,next:null,hasMore:false,onCount(){}};
 vm.createContext(ctx);vm.runInContext(fetchBody+'\n'+resetBody+'\n globalThis.start=refreshCleanup;globalThis.resetUi=reset;',ctx);
 const first=ctx.start();ctx.sequence++;pending.shift()({due:7});await first;assert.deepEqual(outputs.at(-1),{due:7});
 const older=ctx.start(),newer=ctx.start();pending.shift()({due:99});await older;pending.shift()({due:2});await newer;assert.deepEqual(outputs.at(-1),{due:2});
 const logout=ctx.start();ctx.resetUi();active=false;pending.shift()({due:99});await logout;assert.equal(outputs.at(-1),null);
});

test('explicit save link has no synthetic click, refuses stale scope, and revokes the exact Blob URL',async t=>{
 const {resolveObjectURL}=await import('node:buffer');const old=globalThis.document;
 const slots={isConnected:true,child:null,replaceChildren(...x){this.child=x[0]??null}};
 let listener,anchor,active=true;
 globalThis.document={createElement(tag){assert.equal(tag,'a');anchor={removed:false,addEventListener(kind,fn){assert.equal(kind,'click');listener=fn},remove(){this.removed=true;if(slots.child===this)slots.child=null},click(){throw Error('no synthetic click permitted')}};return anchor}};
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
 const urls=new Set(),data=new Blob(['fixture']),record={filename:'fixture.txt',bytes:7,expired:0,expires:Math.floor(Date.now()/1000)+60};
 let cleanup=offerDownload(data,record,urls,slots,'Save file',()=>active);
 const first=anchor.href;assert.equal(anchor.download,'fixture.txt');assert.ok(urls.has(first));assert.equal(await resolveObjectURL(first).text(),'fixture');assert.equal(slots.child,anchor);
 active=false;let prevented=false,stopped=false;listener({preventDefault(){prevented=true},stopPropagation(){stopped=true}});assert.equal(prevented,true);assert.equal(stopped,true);assert.equal(urls.size,0);assert.equal(resolveObjectURL(first),undefined);assert.equal(slots.child,null);cleanup();
 active=true;cleanup=offerDownload(data,record,urls,slots,'Save file',()=>active);const second=anchor.href;stopped=false;listener({preventDefault(){throw Error('authorized click must proceed')},stopPropagation(){stopped=true}});assert.equal(stopped,true);
 // Mirrors the existing member document link router's same-origin rewrite:
 // a generated blob has that origin but its path is not a mypage path.
 // A normal propagation would rewrite the capability, so it must not bubble.
 if(!stopped){const u=new URL(anchor.href);anchor.href='https://denkicontrol.com'+u.pathname+u.search+u.hash;}
 assert.equal(anchor.href,second);prevented=false;stopped=false;listener({preventDefault(){prevented=true},stopPropagation(){stopped=true}});assert.equal(prevented,true);assert.equal(stopped,true);await new Promise(r=>setTimeout(r,1100));assert.equal(urls.size,0);assert.equal(resolveObjectURL(second),undefined);cleanup();
 cleanup=offerDownload(data,record,urls,slots,'Save file',()=>true);const third=anchor.href;cleanup();assert.equal(resolveObjectURL(third),undefined);assert.equal(slots.child,null);
 assert.throws(()=>offerDownload(data,{...record,expires:0},urls,slots,'Expired',()=>true),/expired/);assert.equal(urls.size,0);
});

test('one shared picker uses real native inputs only on user action, validates drop/photo/camera through one path and rejects stale/disabled selection',t=>{
 const original=globalThis.document;
 class El{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.dataset={};this.isConnected=true;this.files=[];this.value='';this.chooserActivations=0;this.classes=new Set();this.classList={toggle:(c,on)=>on?this.classes.add(c):this.classes.delete(c),remove:c=>this.classes.delete(c)}}
  append(...x){this.children.push(...x)} replaceChildren(...x){this.children=x;}
  setAttribute(k,v){this.attrs[k]=v;} addEventListener(k,fn){this.events[k]=fn} click(){this.chooserActivations++;}
  contains(x){return this.children.includes(x)}
 }
 globalThis.document={createElement:tag=>new El(tag)};t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original});
 const container=new El('div'),selected=[];let accepted=[],enabled=true,error='';
 const picker=mountAttachmentPicker(container,{tr:(_ja,en)=>en,enabled:()=>enabled,onSelect:(files,opts)=>{selected.push(opts.source);try{accepted=chooseFiles(accepted,files,opts);error='';}catch(e){error=e.message;}}});
 const zone=container.children[0],actions=zone.children[1],by=source=>{const ix=actions.children.findIndex(x=>x.dataset.attachmentSource===source);return [actions.children[ix],actions.children[ix+1]]};const [fileButton,fileInput]=by('files'),[photoButton,photoInput]=by('photos'),[cameraButton,cameraInput]=by('camera');
 assert.equal(cameraInput.attrs.capture,'environment');assert.equal(cameraInput.multiple,false);assert.equal(photoInput.multiple,true);assert.equal(photoInput.accept,acceptPhotos);assert.equal(cameraInput.accept,acceptPhotos);assert.equal(photoInput.attrs.capture,undefined);assert.equal(selected.length,0);assert.equal(cameraInput.chooserActivations,0);
 cameraButton.events.click();assert.equal(cameraInput.chooserActivations,1);assert.equal(selected.length,0);
 cameraInput.files=[f('photo.jpg','image/jpeg',4)];cameraInput.events.change();assert.equal(accepted.length,1);assert.equal(cameraInput.value,'');
 photoButton.events.click();photoInput.files=[f('bad.heic','image/heic',4)];photoInput.events.change();assert.equal(error,'image-type');assert.equal(accepted.length,1);
 photoInput.files=[f('wrong.pdf','application/pdf',4)];photoInput.events.change();assert.equal(error,'image-type');assert.equal(accepted.length,1);
 let prevented=0;const dt={types:['Files'],files:[f('dropped.pdf','application/pdf',3)]};zone.events.dragover({dataTransfer:dt,preventDefault(){prevented++}});assert.equal(dt.dropEffect,'copy');assert.ok(zone.classes.has('support-picker-over'));zone.events.drop({dataTransfer:dt,preventDefault(){prevented++}});assert.equal(prevented,2);assert.equal(accepted.length,2);assert.ok(!zone.classes.has('support-picker-over'));
 fileButton.events.click();assert.equal(fileInput.chooserActivations,1);fileInput.files=[f('third.txt','text/plain',3)];fileInput.events.change();assert.equal(accepted.length,3);fileInput.files=[f('fourth.txt','text/plain',3)];fileInput.events.change();assert.equal(error,'count');assert.equal(accepted.length,3);
 picker.setCount(accepted.length);assert.equal(zone.children[2].textContent,'Selected 3 / 3');
 enabled=false;picker.setDisabled(true);assert.equal(fileButton.disabled,true);assert.equal(cameraInput.disabled,true);cameraButton.events.click();assert.equal(cameraInput.chooserActivations,1);
 const n=selected.length;zone.events.drop({dataTransfer:dt,preventDefault(){prevented++}});assert.equal(selected.length,n);enabled=true;container.isConnected=false;fileInput.events.change();assert.equal(selected.length,n);
});

test('attachment picker uses a more specific scoped touch rule than the compact shared desk buttons',()=>{
 const css=readFileSync(new URL('account.css',import.meta.url),'utf8'),shared=readFileSync(new URL('v39-assets/desk.css',import.meta.url),'utf8');
 assert.match(shared,/#desk \.layout :is\(\.primary,\.secondary,\.tab,\.mini,\.more\)\{min-height:42px\}/);
 assert.match(css,/#desk #member-support \.support-picker-button\{[^}]*min-height:44px[^}]*box-sizing:border-box[^}]*min-width:0/);
 assert.match(css,/@media\(max-width:768px\),\(pointer:coarse\)\{[\s\S]*#desk #member-support \.support-picker-actions\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,112px\),1fr\)\)/);
});

test('operator picker cannot reactivate native controls when only reads are enabled',async()=>{
 const vm=await import('node:vm');
 const source=readFileSync(new URL('../../../../admin/member-support.mjs',import.meta.url),'utf8');
 const start=source.indexOf('const mountPicker=()=>{'),end=source.indexOf('\n',start);
 assert.ok(start>=0&&end>start);
 const code=source.slice(start,end)+'\nmountPicker();';
 const cases=[
  {fileEnabled:true,fileIntake:false,canWrite:true,pending:null,active:true,disabled:true},
  {fileEnabled:true,fileIntake:true,canWrite:true,pending:null,active:true,disabled:false},
  {fileEnabled:false,fileIntake:false,canWrite:true,pending:null,active:true,disabled:true},
  {fileEnabled:false,fileIntake:true,canWrite:true,pending:null,active:true,disabled:true},
  {fileEnabled:true,fileIntake:true,canWrite:false,pending:null,active:true,disabled:true},
  {fileEnabled:true,fileIntake:true,canWrite:true,pending:{},active:true,disabled:true},
  {fileEnabled:true,fileIntake:true,canWrite:true,pending:null,active:false,disabled:true}
 ];
 for(const state of cases){
  let initialAllowed,finalDisabled;
  const ctx={...state,tr:(ja,en)=>en,picker:{},files:[],busy:false,alive:()=>state.active,mountAttachmentPicker(_node,options){
   initialAllowed=options.enabled();return {setDisabled(disabled){finalDisabled=disabled;},setCount(){}};
  }};
  vm.createContext(ctx);vm.runInContext(code,ctx);
  assert.equal(initialAllowed,!state.disabled);assert.equal(finalDisabled,state.disabled,'Explicit rendering must not override the current intake/access gate');
 }
});
