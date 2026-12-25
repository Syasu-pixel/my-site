// Same-origin account UI adapter. Never hydrate a server profile from a sample or guest storage.
import {titles,games,badges} from './catalog.mjs';
export function memberDesk(call){
 let live=null,epoch=0;
 const check=ok=>{if(!ok)throw new Error('changed')};
 function project(){
   if(!live)return null;
   const {scope,number,profile,revision,renamedAt,closedAt}=live;
   if(closedAt)return {screen:'closure',closedAt};
   check(!!scope&&!!number&&!!profile);
   return {screen:profile.name?'home':'setup',number,revision,name:profile.name,
     notices:structuredClone(live.notices||[]),icon:profile.icon,hasPhoto:!!profile.photo,photoRGBA:profile.photo,nameChangedAt:(renamedAt??0)*1000,
     stars:[...profile.stars,...profile.favorites],software:structuredClone(profile.software),
     display:[...profile.display],earned:[...profile.earned]};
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
   const {earned,...fields}=before.profile;
   const next=structuredClone(fields);
   for(const [k,value] of Object.entries(changes)){
     if(k==='stars'){
       check(Array.isArray(value)&&value.every(id=>typeof id==='string'&&
         (Object.hasOwn(titles,id)!==Object.hasOwn(games,id))));
       next.stars=value.filter(id=>Object.hasOwn(titles,id));
       next.favorites=value.filter(id=>Object.hasOwn(games,id));
     }else{
       check(['name','icon','photo','software','display'].includes(k));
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
 return {recheck,closure,refresh,available,save,logout,download,badges,view:project};
}
