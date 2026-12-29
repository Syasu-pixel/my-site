import {addResult,validNickname,challenge} from './contest.js';
import {createShift} from './shift.js';

export function rankingUI(storage,getText){
  const $=id=>document.getElementById(id);
  const buttons=[...document.querySelectorAll('[data-mode]')];
  const view=$('rankingView'),msg=$('boardMessage'),tbody=$('records').tBodies[0];
  let history=[];
  try{
    const data=JSON.parse(storage.get('scores','[]'));
    if(Array.isArray(data))history=data.filter(e=>e&&Number.isFinite(e.score)&&Number.isFinite(e.stamp)&&Number.isFinite(e.combo));
  }catch{}
  let player=storage.get('player',null);
  let run,mode='today',loading=0,busy=false,entry='',fromReport=false;
  async function api(body){
    if(parent.arcadeAccess.preview)throw Error('offline');
    if(body)body={...body,permit:await parent.arcadeAccess.ticket()};
    const headers={};
    if(!body&&player)headers['X-Line-Player']=player;
    if(body)headers['Content-Type']='application/json';
    const timeout=new AbortController();
    const timer=setTimeout(()=>timeout.abort(),body?.action==='start'?2200:6500);
    try{
      const response=await fetch('https://denki-shiwake-line.hushed-ridge-8788.chatgpt.site/api/board'+(body?'':'?period='+mode),{
        method:body?'POST':'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',headers,body:body?JSON.stringify(body):undefined,signal:timeout.signal
      });
      const data=await response.json();
      if(!response.ok&&!data.error)throw Error();
      return data;
    }finally{clearTimeout(timer)}
  }
  async function start(){
    const ticket=await api({action:'start'}).catch(()=>null);
    run={token:ticket?.token,events:[]};
    return run.token?challenge(ticket.seed):createShift();
  }
  function record(lane,time){
    if(run?.token)run.events.push([time,lane]);
  }
  function finish(s){
    history=addResult(history,{score:s.score,combo:s.top,stamp:Date.now()});
    storage.set('scores',JSON.stringify(history));
    run.score=s.score;
    busy=false;
    entry=!s.score?'noScore':!run.token?'deviceOnly':'registerNote';
    $('nickname').value=storage.get('nickname','');
  }
  function showEntry(practice){
    $('contest').hidden=practice;
    if(practice)return;
    const t=getText();
    $('enroll').hidden=['saved','held','noScore','deviceOnly','expired','invalid','review'].includes(entry);
    $('nickname').disabled=$('sendScore').disabled=busy;
    $('entryStatus').textContent=entry==='review'
      ?(t.lang==='en'?'This score is pending review. It is saved on this device.':'この記録は確認のため掲載を保留しています。端末には保存済みです。')
      :t[entry];
    $('sendScore').textContent=busy?t.busy:t.sendScore;
    $('entryStatus').className=['saved','held'].includes(entry)?'registered':'';
    $('toBoard').disabled=busy;
  }
  $('enroll').onsubmit=async event=>{
    event.preventDefault();
    if(busy||$('enroll').hidden)return;
    const nickname=$('nickname').value.normalize('NFC').trim();
    if(!validNickname(nickname)){entry='invalidNick';showEntry(false);$('nickname').focus();return}
    const current=run;
    if(!player){
      player=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
      storage.set('player',player);
    }
    busy=true;showEntry(false);
    const data=await api({action:'submit',...current,nickname,player}).catch(()=>({error:'error'}));
    if(run!==current)return;
    busy=false;
    if(data.error)entry=['expired','invalid','review'].includes(data.error)?data.error:'error';
    else{
      storage.set('nickname',nickname);
      entry=data.saved?'saved':'held';
      mode='today';
    }
    showEntry(false);
  };
  function row(entry,index){
    const tr=tbody.insertRow(),t=getText(),place=entry.place||index+1;
    const date=()=>new Date(entry.stamp).toLocaleString(t.lang,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
    const values=[place,mode==='local'?date():entry.nickname,entry.score.toLocaleString(t.lang),entry.combo];
    tr.dataset.place=place;
    for(const v of values)tr.insertCell().textContent=v;
    if(entry.mine)tr.classList.add('mine');
  }
  async function paint(){
    const id=++loading,t=getText();
    const local=mode==='local';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    $('who').textContent=local?t.date:t.player;
    $('boardNote').textContent=t[mode+'Note'];
    $('fromBoard').textContent=fromReport?t.backReport:t.challenge;
    $('recordsScroll').scrollTop=0;
    $('personalPlace').hidden=true;
    tbody.replaceChildren();
    msg.textContent=t.loading;
    const data=local?{results:history}:await api().catch(()=>null);
    if(id!==loading||!view.open)return;
    if(!data?.results){
      msg.textContent=t.offline;
      const retry=document.createElement('button');retry.className='lite';retry.textContent=t.retry;
      retry.onclick=paint;msg.append(retry);return;
    }
    msg.textContent='';
    if(!data.results.length){
      const title=document.createElement('strong');
      title.textContent=t.empty;
      msg.append(title,local?t.localInvite:t.invite);
    }
    data.results.slice(0,10).forEach(row);
    const own=data.results.find(e=>e.mine);
    if(own){
      $('personalPlace').textContent=t.myPlace(own.place,own.score.toLocaleString(t.lang));
      $('personalPlace').hidden=false;
    }
  }
  function open(report){
    fromReport=report;
    view.showModal();
    paint();
  }
  $('closeBoard').onclick=()=>view.close();
  $('toBoard').onclick=()=>open(true);
  $('fromBoard').onclick=()=>{view.close();if(!fromReport)$('challenge').click()};
  buttons.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;paint()});
  document.addEventListener('game-language',()=>{if(view.open)paint()});
  return {start,record,finish,showEntry,open,reset(){run=null}};
}
