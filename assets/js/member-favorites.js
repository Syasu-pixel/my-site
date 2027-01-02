(()=>{
'use strict';
// Only this first-party canonical host can read or change narrow favorite state.
if(location.origin!=='https://denkicontrol.com')return;
const endpoint='https://members.denkicontrol.com/member-api/favorites-bridge',selector='button[data-dc-favorite]';
const messages={ja:{checking:'お気に入りを確認中…',add:'お気に入り登録',remove:'お気に入り解除',login:'ログインしてお気に入り登録',setup:'マイページ設定を完了',retry:'再確認',failed:'お気に入りを確認できませんでした。もう一度お試しください。',changed:'アカウントが切り替わりました。登録状態を確認してから操作してください。',saved:'登録しました。',removed:'解除しました。'},en:{checking:'Checking favorites…',add:'Add favorite',remove:'Remove favorite',login:'Sign in to save',setup:'Complete My Page setup',retry:'Retry',failed:'Could not confirm favorites. Please try again.',changed:'Your account changed. Check the updated state before continuing.',saved:'Favorite added.',removed:'Favorite removed.'}};
const root=b=>b.closest('[data-dc-favorite-control]'),lang=b=>root(b)?.dataset.favoriteLanguage==='en'?'en':'ja',msg=(b,key)=>messages[lang(b)][key];
let state='loading',scopeTag=null,selected=new Map(),busy=false,epoch=0,activeRead=0,timer,press=null;
const buttons=()=>[...document.querySelectorAll(selector)];
function note(b,key){const n=root(b)?.querySelector('[data-dc-favorite-note]');if(n){n.textContent=key?msg(b,key):'';n.hidden=!key}}
function paint(){
 for(const b of buttons()){
  const id=b.dataset.dcFavorite,known=state==='ready'&&selected.has(id),on=known&&selected.get(id)===true;
  b.disabled=busy||state==='loading'||(state==='ready'&&!known);
  b.setAttribute('aria-pressed',String(on));
  const label=b.querySelector('[data-dc-favorite-label]');
  if(label)label.textContent=msg(b,state==='signed-out'?'login':state==='setup'?'setup':state==='error'?'retry':known?on?'remove':'add':'checking');
 }
}
async function request(body){
 const response=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'include',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-DC-Favorite':'1'},body:JSON.stringify(body)});
 if(response.status===401)throw Object.assign(Error('login'),{status:401});
 if(!response.ok)throw Object.assign(Error('unavailable'),{status:response.status});
 const data=await response.json();
 if(data?.state==='setup')return data;
 const wanted=body.op==='status'?body.ids:[body.id];
 if(data?.state!=='ready'||!(/^[a-f0-9]{64}$/).test(data.scopeTag)||!Array.isArray(data.items)||data.items.length!==wanted.length||new Set(data.items.map(x=>x.id)).size!==wanted.length||data.items.some(x=>!wanted.includes(x.id)||typeof x.selected!=='boolean'))throw Error('invalid state');
 return data;
}
async function refresh(background=false){
 if(busy||(activeRead!==0&&activeRead===epoch))return;
 const ids=[...new Set(buttons().map(b=>b.dataset.dcFavorite).filter(id=>/^[a-z0-9-]+$/.test(id)))];
 if(!ids.length||ids.length>4)return;
 // Only a fully confirmed ready state may remain interactive during a background
 // read. A real write increments epoch and invalidates every older read result.
 const keep=background&&state==='ready'&&scopeTag&&ids.every(id=>selected.has(id));
 const seq=++epoch;activeRead=seq;
 if(!keep){busy=true;state='loading';scopeTag=null;selected.clear()}
 paint();
 try{const data=await request({op:'status',ids});if(seq!==epoch)return;
  if(keep&&(pressedPointers.size||pressedKeys.size)){schedule();return}
  state=data.state;scopeTag=data.scopeTag||null;
  selected=new Map((data.items||[]).map(x=>[x.id,x.selected]));
 }catch(error){if(seq!==epoch)return;
  if(keep&&(pressedPointers.size||pressedKeys.size)){schedule();return}
  state=error.status===401?'signed-out':'error';scopeTag=null;selected.clear();
 }
 finally{if(activeRead===seq)activeRead=0;if(seq===epoch){busy=false;paint()}}
}
document.addEventListener('click',async event=>{
 const b=event.target.closest(selector);if(!b||busy)return;
 const id=b.dataset.dcFavorite,started=press?.button===b?press:null;press=null;
 // A background response between press and click must never repurpose the
 // gesture for another member or reverse the state the user actually saw.
 if(started&&(started.state!==state||started.scopeTag!==scopeTag||started.selected!==selected.get(id))){await refresh();if(b.isConnected)note(b,'changed');return}
 if(state==='signed-out'||state==='setup'){
  // Never put a token, return URL or item information in navigation/query parameters.
  window.open('https://members.denkicontrol.com/'+(lang(b)==='en'?'en/':'')+'mypage/#'+(state==='setup'?'profile':'login'),'_blank','noopener,noreferrer');return;
 }
 if(state!=='ready'||!selected.has(id)||!scopeTag){await refresh();return}
 const desired=!selected.get(id),before=scopeTag,seq=++epoch;busy=true;note(b,null);paint();
 let retry=false,notice=null;
 try{
  const data=await request({op:'set',id,selected:desired,scopeTag:before});
  if(data.state!=='ready'||data.scopeTag!==before||data.items[0]?.selected!==desired)throw Object.assign(Error('changed'),{status:409});
  selected.set(id,desired);notice=desired?'saved':'removed';
 }catch(error){retry=true;notice=error.status===409||error.status===401?'changed':'failed'}
 finally{
  if(seq===epoch){busy=false;paint();if(retry)await refresh();if(b.isConnected)note(b,notice)}
 }
});
// Native clicks are suppressed if a background status check disables a button
// after pointerdown (or Space keydown) but before release. Defer only scheduled
// reads during a real button activation; server scope checks still authorize writes.
const pressedPointers=new Set(),pressedKeys=new Set();
const enabledButton=e=>{const b=e.target?.closest?.(selector);return b&&!b.disabled?b:null};
const rememberPress=b=>{press={button:b,state,scopeTag,selected:selected.get(b.dataset.dcFavorite)}};
document.addEventListener('pointerdown',e=>{const b=enabledButton(e);if(b){pressedPointers.add(e.pointerId);rememberPress(b)}},true);
window.addEventListener('pointerup',e=>pressedPointers.delete(e.pointerId),true);
window.addEventListener('pointercancel',e=>{pressedPointers.delete(e.pointerId);press=null},true);
document.addEventListener('keydown',e=>{const b=enabledButton(e);if((e.key===' '||e.key==='Enter')&&b){pressedKeys.add(e.key);rememberPress(b)}},true);
window.addEventListener('keyup',e=>pressedKeys.delete(e.key),true);
document.addEventListener('focusout',()=>pressedKeys.clear(),true);
const clearPresses=()=>{pressedPointers.clear();pressedKeys.clear();press=null};
window.addEventListener('blur',clearPresses);
function schedule(){clearTimeout(timer);timer=setTimeout(()=>{if(busy||(activeRead!==0&&activeRead===epoch)||pressedPointers.size||pressedKeys.size){schedule();return}refresh(true)},120)}
// Arcade locale template replaces the visible cards; observe inserted controls only,
// not our own label updates. No polling/storage or optimistic mutation.
new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(selector)||n.querySelector?.(selector)))))schedule()}).observe(document.body,{childList:true,subtree:true});
window.addEventListener('focus',schedule);window.addEventListener('pageshow',schedule);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearPresses();else schedule()});
refresh();
})();
