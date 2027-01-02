// Same-origin account UI adapter. Never hydrate a server profile from a sample or guest storage.
import {titles,games,badges} from './catalog.mjs';
export function memberDesk(call,activeGameIds=null){
 const activeGame=id=>Object.hasOwn(games,id)&&(!activeGameIds||activeGameIds.includes(id));
 let live=null,epoch=0;
 const check=ok=>{if(!ok)throw new Error('changed')};
 function project(){
   if(!live)return null;
   const {scope,number,profile,revision,renamedAt,closedAt}=live;
   if(closedAt)return {screen:'closure',closedAt};
   check(!!scope&&!!number&&!!profile);
   return {screen:profile.name?'home':'setup',number,kind:live.kind,revision,name:profile.name,
     country:profile.country??'GLOBAL',notices:structuredClone(live.notices||[]),icon:profile.icon,hasPhoto:!!profile.photo,photoRGBA:profile.photo,nameChangedAt:(renamedAt??0)*1000,
     stars:[...profile.stars,...profile.favorites.filter(activeGame)],software:structuredClone(profile.software),
     display:[...profile.display],earned:[...profile.earned],tiers:structuredClone(profile.tiers||{}),badgeAt:structuredClone(profile.badgeAt||{})};
 }
 async function refresh(){
   const seq=++epoch;live=null;
   const next=await call('me');
   check(seq===epoch);live=next;return project();
 }
 async function available(name){
   check(live?.profile&&!live.closedAt);
   const before=live;
   const result=await call('name-check',{scope:before.scope,name});
   check(before===live);
   return result.available;
 }
 async function save(changes){
   check(live?.profile&&!live.closedAt);
   const before=live,seq=epoch;
   const fields=Object.fromEntries(['name','icon','photo','stars','favorites','software','display','country'].filter(k=>Object.hasOwn(before.profile,k)).map(k=>[k,before.profile[k]]));
   const next=structuredClone(fields);
   for(const [k,value] of Object.entries(changes)){
     if(k==='stars'){
       check(Array.isArray(value)&&value.every(id=>typeof id==='string'&&
         (Object.hasOwn(titles,id)!==activeGame(id))));
       next.stars=value.filter(id=>Object.hasOwn(titles,id));
       next.favorites=[...before.profile.favorites.filter(id=>!activeGame(id)),...value.filter(activeGame)];
     }else{
       check(['name','icon','photo','software','display','country'].includes(k));
       next[k]=structuredClone(value);
     }
   }
   const result=await call('profile',{scope:before.scope,revision:before.revision,profile:next});
   check(live===before&&epoch===seq);
   live={...before,...result};return project();
 }
 async function download(){
   const before=live;
   check(before?.profile&&!before.closedAt);
   const result=await call('export',{scope:before.scope});
   check(live===before&&result.number===before.number&&result.format==='dc-member-v1');
   return result;
 }
 async function logout(all=false){
   check(!!live);
   const scope=live.scope;
   live=null;++epoch;
   await call(all?'logout-all':'logout',{scope});
 }
 async function switchOwner(){
   const before=live;check(before&&['personal','official'].includes(before.kind));
   const result=await call('switch',{scope:before.scope});
   check(before===live&&result.switched===true);live=null;++epoch;
 }
 async function closure(close){
   check(typeof close==='boolean'&&live?.scope&&!!live.closedAt!==close);
   const before=live;
   const result=await call(close?'close':'restore',{scope:before.scope});
   check(live===before&&result.closed===close);
   live=null;++epoch;
 }
 async function recheck(){
   const before=live;
   if(!before)return;
   try{
     const result=await call('session-check',{scope:before.scope});
     if(before!==live)return;
     check((before.closedAt??null)===result.closedAt);
   }catch(error){
     if(before!==live)return;
     live=null;++epoch;throw error;
   }
 }
 // Read the current member revision on entering/refocusing Favorites. A
 // changed result contains the full existing, scoped profile snapshot; update
 // profile and revision together, never graft a newer revision onto stale fields.
 async function refreshFavorites(){
   const before=live,seq=epoch;
   check(before?.profile?.name&&!before.closedAt&&Number.isSafeInteger(before.revision)&&before.revision>=1);
   const result=await call('favorites-refresh',{scope:before.scope,revision:before.revision});
   check(live===before&&epoch===seq);
   if(result?.changed===false){check(result.revision===before.revision);return {changed:false,view:project()};}
   const next=result?.account;
   check(result?.changed===true&&next?.scope===before.scope&&next.number===before.number&&next.kind===before.kind&&
      next.profile?.name&&!next.closedAt&&Number.isSafeInteger(next.revision)&&next.revision>before.revision);
   live=next;return {changed:true,view:project()};
 }
 async function memberResource(route,fields={},options={}){
   check(live?.profile&&!live.closedAt);
   const before=live,seq=epoch;
   const result=await call(route,{...fields,scope:before.scope},options);
   check(live===before&&epoch===seq);return result;
 }
 return {recheck,refreshFavorites,closure,switchOwner,refresh,available,save,logout,download,badges,view:project,
  appearance:()=>memberResource('appearance'),
  saveAppearance:(revision,cover,background)=>memberResource('appearance-save',{revision,cover,background}),
  softwareCatalog:()=>memberResource('software-catalog'),
  ownerSoftwareTest:product=>memberResource('software-owner-test',{product}),
  support:(before=null)=>memberResource('support',{before}),
  sendSupport:body=>memberResource('support-send',{body}),
  readSupport:id=>memberResource('support-read',{id}),
  supportAttachmentList:ids=>memberResource('support-attachment-list',{ids}),
  supportAttachmentUpload:(record,signal)=>memberResource('support-attachment-upload',{}, {raw:record.file, headers:{'Content-Type':'application/octet-stream','X-DC-Attachment-Id':record.id,'X-DC-Attachment-Name':encodeURIComponent(record.file.name),'X-DC-Attachment-Mime':record.mime},signal}),
  supportAttachmentSend:operation=>memberResource('support-attachment-send',operation),
  supportAttachmentDownload:id=>memberResource('support-attachment-download',{id},{binary:true})};
}
