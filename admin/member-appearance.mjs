// Read-only operator appearance inspector. No session/token/image storage, writes,
// member account impersonation or raw profile projection.
const code=/^(?!0000000000$|FFFFFFFFFF$)[A-F0-9]{10}$/,ticketPattern=/^\d{10}\.[a-f0-9]{64}$/;
const names={helmet:'ヘルメット',bolt:'電気',chip:'制御',tool:'工具',games:'ゲーム'};
const paths={helmet:'M2 16h20v4H2zM4 16q0-9 6-10m4 0q6 1 6 10M10 11V4h4v7',bolt:'M14 2 3 14h8l-1 8L21 9h-8z',chip:'M5 5h14v14H5zM9 9h6v6h-6zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',tool:'M21 6a6 6 0 0 1-7 8l-7 7a3 3 0 0 1-4-4l7-7a6 6 0 0 1 8-7l-4 4 3 3z',games:'M8 6h8q4 0 5 6l1 5c0 3-3 4-5 1l-2-2H9l-2 2c-2 3-5 2-5-1l1-5q1-6 5-6zM6 11h4M8 9v4m7-1h.2m2-2h.2'};
const coverNames={panel:'制御盤',dinrail:'DINレール',hmi:'表示器',plc:'PLC',badge:'バッジ',gold:'ゴールド',crystal:'クリスタル',copper:'銅色',terminal:'端子台',circuit:'回路',plain:'無地'};
const backgroundNames={plain:'無地',circuit:'回路',graphite:'グラファイト',violet:'バイオレット',bronze:'ブロンズ',teal:'ティール'};
const labels={avatar:'アイコン',cover:'カバー画像',background:'背景画像'};
const has=(map,key)=>Object.hasOwn(map,key);
function validImage(v,map){return !!v&&typeof v==='object'&&(v.kind==='custom'&&Object.keys(v).length===1||v.kind==='preset'&&Object.keys(v).length===2&&has(map,v.value))}
function validMetadata(v,number){return v&&Object.keys(v).sort().join(',')==='avatar,background,cover,expiresIn,name,number,registeredDate,registeredRegion,status,ticket'&&v.number===number&&typeof v.name==='string'&&v.name.length<=64&&['利用中','停止中'].includes(v.status)&&(v.registeredDate===null||typeof v.registeredDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.registeredDate))&&(v.registeredRegion===null||typeof v.registeredRegion==='string'&&v.registeredRegion.length<=40&&(v.registeredRegion==='日本'||/^海外（[^<>]+）$/.test(v.registeredRegion)))&&v.expiresIn===120&&ticketPattern.test(v.ticket)&&validImage(v.avatar,names)&&validImage(v.cover,coverNames)&&validImage(v.background,backgroundNames)}
const element=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function iconImage(value){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','48');svg.setAttribute('height','48');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.85');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('stroke-linecap','round');svg.setAttribute('aria-hidden','true');p.setAttribute('d',paths[value]);svg.append(p);return svg}
export function createAppearanceInspector(dialog,read,isCurrent){
 const title=dialog.querySelector('#appearance-title'),content=dialog.querySelector('#appearance-content');
 let generation=0,controller=null,expiry=null,urls=[];
 function reset(){generation++;controller?.abort();controller=null;clearTimeout(expiry);expiry=null;for(const u of urls)URL.revokeObjectURL(u);urls=[];content.replaceChildren();title.textContent='会員情報'}
 function close(){reset();if(dialog.open)dialog.close()}
 dialog.querySelector('[data-appearance-close]').addEventListener('click',close);
 dialog.addEventListener('close',()=>{if(!dialog.open)reset()});dialog.addEventListener('cancel',close);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
 const active=(g)=>g===generation&&dialog.open&&isCurrent();
 function requireActive(g){if(!active(g))throw Error('appearance-view-ended')}
 async function open(number){
  close();if(!code.test(number)||!isCurrent())return;
  const g=generation,abort=new AbortController();controller=abort;
  content.append(element('p','会員情報を確認中…','appearance-note'));dialog.showModal();
  // Automatically clear on expiration instead of retaining review images in hidden tab history.
  expiry=setTimeout(()=>{if(active(g))close()},120000);
  try{
   const r=await read('/appearance',{number},{},abort.signal);requireActive(g);if(!r.ok)throw Error('view');
   const v=await r.json();requireActive(g);if(!validMetadata(v,number))throw Error('invalid view');
   title.textContent=v.name||'表示名未設定';
   const identity=element('div',null,'appearance-identity');identity.append(element('span','会員番号 '+v.number),element('span',v.status),element('span','登録日（日本時間）：'+(v.registeredDate||'未確認')),element('span','国・地域（本人設定）：'+(v.registeredRegion||'未設定')));content.replaceChildren(identity);
   content.append(element('p','国・地域は本人の選択設定です。居住地や接続元の所在地ではありません。','appearance-note'));
   const grid=element('div',null,'appearance-review-grid');content.append(grid);
   for(const kind of ['avatar','cover','background']){
    requireActive(g);const value=v[kind],box=element('section',null,'appearance-review-item'),frame=element('div',null,'appearance-review-frame appearance-review-'+kind),caption=element('p',value.kind==='custom'?'アップロード済み画像':(kind==='avatar'?names:kind==='cover'?coverNames:backgroundNames)[value.value],'appearance-note');
    box.append(element('h3',labels[kind]),frame,caption);grid.append(box);
    if(value.kind==='preset'&&kind==='avatar'){frame.append(iconImage(value.value));continue}
    if(value.kind==='preset'&&kind==='background'){frame.append(element('span','標準背景：'+backgroundNames[value.value]));caption.textContent='保存された標準背景の名称（個別画像なし）';continue}
    if(value.kind==='preset'&&value.value==='plain'){frame.append(element('span','無地'));continue}
    frame.textContent='読み込み中…';
    try{
     const media=await read('/appearance-image',{number,kind},{'X-DC-Appearance':v.ticket},abort.signal);requireActive(g);
     const type=kind==='avatar'?'application/octet-stream':value.kind==='custom'?'image/jpeg':'image/webp';
     const max=kind==='avatar'?65536:value.kind==='custom'?315000:1050000,expected=Number(media.headers.get('Content-Length'));
     if(!media.ok)throw Error('stale view');
     if(media.headers.get('Content-Type')!==type||!Number.isSafeInteger(expected)||expected<=0||expected>max)throw Error('media');
     const raw=await media.arrayBuffer();requireActive(g);if(raw.byteLength!==expected)throw Error('media size');
     if(kind==='avatar'){
      if(raw.byteLength!==65536)throw Error('avatar size');const canvas=element('canvas');canvas.width=128;canvas.height=128;canvas.setAttribute('aria-label','現在のアイコン');
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raw),128,128),0,0);frame.replaceChildren(canvas);
     }else{
      const img=element('img');img.alt='現在の'+labels[kind];img.decoding='async';
      const object=URL.createObjectURL(new Blob([raw],{type}));urls.push(object);img.src=object;
      img.onerror=()=>{if(active(g))frame.textContent='画像を確認できませんでした。'};frame.replaceChildren(img);
     }
    }catch(error){
     if(!active(g))return;
     if(error.message==='stale view'||error.message==='session'){reset();content.textContent='会員情報が更新されたため閲覧を終了しました。閉じてから再度開いてください。';return}
     frame.textContent='画像を確認できませんでした。';
    }
   }
   if(active(g))content.append(element('p','会員情報と外観の確認のみ。編集・承認・削除はできません。','appearance-note'));
  }catch{if(active(g))content.textContent='会員情報を確認できませんでした。権限、利用状態または接続を確認してください。'}
 }
 return Object.freeze({open,close});
}
