import {challenge,addResult} from './contest.js';
import {createShift} from './shift.js';
const $=id=>document.getElementById(id);
async function api(route,data={}){
 const r=await fetch('/member-api/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-DC-Account':'1'},
 credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000),body:JSON.stringify(data)});
 if(!r.ok)throw Error(r.status===401?'login':'unavailable');
 return r.json();
}
export function rankingUI(storage,getText){
 const view=$('rankingView'),body=$('records').tBodies[0],t=(ja,en)=>getText().lang.startsWith('en')?en:ja;
 let run,local=false,busy=0,history=[],state='',standing;
 try{const list=JSON.parse(storage.get('scores','[]'));if(Array.isArray(list))history=list.filter(x=>x&&Number.isFinite(x.score)&&Number.isFinite(x.stamp))}catch{}
 $('enroll').hidden=true;
 async function start(){
  try{
   const {scope}=await api('me'),ticket=await api('game/start',{scope});
   run={...ticket,scope,events:[]};return challenge(run.seed);
  }catch{run=null;return createShift()}
 }
 function showEntry(practice){
  $('contest').hidden=practice;
  if(practice)return;
  const own=standing?.results.find(x=>x.mine);
  const notes={pending:t('運営確認中','Under review'),sending:t('照合中…','Checking…'),local:t('この端末に保存','Saved on this device'),offline:t('ランキングに送信できませんでした','Ranking unavailable'),unchanged:t('自己ベスト更新なし','Personal best unchanged'),best:t('自己ベスト更新','New personal best')};
  $('entryStatus').textContent=(notes[state]||'')+(own?t(' ・ 世界'+own.place+'位',' · World #'+own.place):'');
 }
 async function finish(s){
  history=addResult(history,{score:s.score,combo:s.top,stamp:Date.now()});storage.set('scores',JSON.stringify(history));
  const current=run;standing=null;
  if(!current||!s.score){state='local';return}
  if(s.score<=current.best){state='unchanged';return}
  state='sending';
  try{
   const {scope,token,events}=current;
   const result=await api('game/finish',{scope,token,events,score:s.score});
   if(current!==run)return;
   standing=result;state=result.status;
  }catch{if(current!==run)return;state='offline'}
  showEntry(false);if(view.open&&!local)paint();
 }
 async function paint(){
  const id=++busy;
  body.replaceChildren();$('personalPlace').hidden=true;
  $('who').textContent=local?getText().date:getText().player;
  $('boardNote').textContent=local?getText().localNote:t('試験ランキング。同点は同順位で、先に達成した人から表示します。','Trial ranking. Ties share a rank, earliest score first.');
  $('fromBoard').textContent=t('戻る','Back');
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(local===(b.dataset.mode==='local')));
  $('boardMessage').textContent=getText().loading;
  try{
   const rows=local?history:(await api('game/top',{scope:(await api('me')).scope})).results;
   if(id!==busy||!view.open)return;
   $('boardMessage').textContent=rows.length?'':getText().empty;
   rows.slice(0,10).forEach((x,i)=>{
    const tr=body.insertRow();tr.dataset.place=x.place||i+1;if(x.mine)tr.classList.add('mine');
    for(const val of [x.place||i+1,local?new Date(x.stamp).toLocaleDateString(getText().lang):x.nickname,x.score.toLocaleString(),local?x.combo:'—'])tr.insertCell().textContent=val;
   });
   const mine=rows.find(x=>x.mine);if(mine){$('personalPlace').hidden=false;$('personalPlace').textContent=getText().myPlace(mine.place,mine.score)}
  }catch(error){
   if(id!==busy||!view.open)return;
   const message=$('boardMessage');
   if(error.message!=='login'){
    message.textContent=t('ランキングを取得できません。時間をおいて再度お試しください。','Rankings unavailable. Please try again later.');
    return;
   }
   const link=document.createElement('a');
   link.href=t('/mypage/#login','/en/mypage/#login');
   link.textContent=t('ログインして試験ランキングを見る','Sign in to view trial rankings');
   message.replaceChildren(link);
  }
 }
 function open(){view.showModal();paint()}
 $('closeBoard').onclick=$('fromBoard').onclick=()=>view.close();$('toBoard').onclick=open;
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{local=b.dataset.mode==='local';paint()};
 document.addEventListener('game-language',()=>{if(view.open)paint()});
 return {start,record(lane,time){run?.events.push([time,lane])},finish,showEntry,open,reset(){run=null;standing=null;state=''}};
}
