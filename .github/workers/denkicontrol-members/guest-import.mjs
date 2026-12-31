// Run only on the games' origin, after verified signup on a personal device.
// The caller supplies the authenticated same-origin API. No cross-origin bridge.
const den='denko-biyori.v1.', factory='dc.factory-tycoon.line01.v1';
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const bytes=s=>new TextEncoder().encode(s).length;
export function scanGuest(store,decodeFactory=JSON.parse,only=null){
  const requested=(game,slot)=>!only||(only.game===game&&only.slot===slot);
  const items=[], issues=[];
  function capture(game,slot,fn){
    if(!requested(game,slot))return;
    try{
      const parts={};
      function add(key,valid,decode=JSON.parse){
        const raw=store.getItem(key);
        if(raw===null||raw==='null')return;
        const v=decode(raw);
        if(!valid(v))throw Error('invalid');
        parts[key]=v;
      }
      fn(add);
      if(!Object.keys(parts).length)return;
      const payload={guestFormat:1,parts};
      if(bytes(JSON.stringify(payload))>131072)throw Error('large');
      items.push({game,slot,payload});
    }catch(e){issues.push({game,slot,state:e.message==='large'?'oversize':'unreadable'})}
  }
  capture('ponkotsu-robo',1,add=>add('ponkotsu-town-v1',v=>v?.ver===1&&Array.isArray(v.lv)&&Array.isArray(v.team)));
  capture('midnight-factory',1,add=>add('dcl.escape.midnight.v1',v=>v?.version===1&&Array.isArray(v.stars)));
  capture('shiwake-line',1,add=>add('denki.line.v1.best',v=>Number.isSafeInteger(v)&&v>=0));
  capture('volt-rush',1,add=>{
    add('vr1.book',v=>obj(v)&&(obj(v.team)||Array.isArray(v.history)));
    add('vr1.run2',v=>obj(v)&&v.session?.seed!=null&&v.log!=null,raw=>{
      const v=JSON.parse(raw);
      // Never copy leaderboard credentials or a submission ID.
      if(v?.session)v.session={seed:v.session.seed,day:v.session.day};
      return v;
    });
    for(const k of ['pilot','map'])add('vr1.'+k,Number.isSafeInteger);
  });
  const state=v=>v?.version===1&&!v.demo;
  for(let slot=1;slot<=10;slot++)capture('denko-biyori',slot,add=>{
    add(den+slot,state);
    if(slot===1){
      add(den+'auto',state);
      for(const k of ['records','unlocked','cupMedals'])add(den+k,Array.isArray);
    }
  });
  for(let i=0;i<3;i++)capture('factory-tycoon',i+1,add=>{
    const k=factory+(i?'.slot'+i:'');
    const valid=v=>v?.version===1&&v.level&&v.pos;
    try{add(k,valid,decodeFactory);if(store.getItem(k)!=null&&store.getItem(k)!=='null')return}
    catch(e){if(!store.getItem(k+'.bak'))throw e}
    if(store.getItem(k+'.bak')){
      add(k+'.bak',valid,decodeFactory);
      issues.push({game:'factory-tycoon',slot:i+1,state:'backup'});
    }
  });
  return {items,issues};
}
// No local game writes. Lock the source to one account BEFORE issuing writes.
// Call at verification or on retry, never automatically on an account switch.
export async function migrateGuest({api,store,locks,verifiedSignup,decodeFactory,decide,sharedDevice=false}){
  if(sharedDevice)return {state:"shared-device"};
  if(!locks?.request)return {state:'unsupported'};
  return locks.request('dc.guest.v1',async()=>{
    const {number,scope,kind}=await api('me',{});
    if(!scope||!/^([0-9A-F]{10})$/.test(number)||!['personal','regular','founder'].includes(kind))return {state:'blocked'};
    const owner='dc.guest.v1.owner';
    const prior=store.getItem(owner);
    if(prior!==null&&prior!==number)return {state:'other-account'};
    if(prior===null&&!verifiedSignup)return {state:'unclaimed'};

    const {items,issues}=scanGuest(store,decodeFactory);
    const snapshotKey=owner+'.manifest';
    const fingerprint=async payload=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))),v=>v.toString(16).padStart(2,'0')).join('');
    if(prior===null){
      const manifest={};
      for(const item of items)manifest[item.game+':'+item.slot]=await fingerprint(item.payload);
      store.setItem(snapshotKey,JSON.stringify(manifest));
      store.setItem(owner,number);
    }
    if(store.getItem(owner)!==number)return {state:"blocked"};
    const manifest=JSON.parse(store.getItem(snapshotKey)||'{}');
    const results=[...issues];
    for(const id of Object.keys(manifest)){
      const [game,slot]=id.split(':');
      if(!items.some(x=>x.game===game&&x.slot===Number(slot))&&!issues.some(x=>x.game===game&&x.slot===Number(slot)))results.push({game,slot:Number(slot),state:'missing'});
    }
    for(const {game,slot,payload} of items){
      const id={scope,game,slot},key=owner+'.'+number+'.'+game+'.'+slot;
      const report=state=>results.push({game,slot,state});
      try{
        if(store.getItem(key)==='done'){report('done');continue}
        if(manifest[game+':'+slot]!==await fingerprint(payload)){report('changed');continue}
        const forSlot=n=>({guestFormat:1,parts:{[factory+(n===1?'':'.slot'+n)]:Object.values(payload.parts)[0]}});
        const pending=Number(store.getItem(key+'.target'));
        if(game==='factory-tycoon'&&[1,2,3].includes(pending)&&pending!==slot){
          const check=await api('load',{scope,game,slot:pending});
          if(JSON.stringify(check.payload)===JSON.stringify(forSlot(pending))){
            store.setItem(key,'done');report('matched');continue;
          }
        }
        let remote=await api('load',id);
        if(!Number.isSafeInteger(remote.revision)||remote.revision<0)throw Error('invalid');
        const same=v=>JSON.stringify(v)===JSON.stringify(payload);
        let state='matched';
        if(!same(remote.payload)){
          if(remote.revision!==0||remote.payload!==null){
            // Only offer a never-written factory slot with no local save or backup.
            let free=0;
            if(game==='factory-tycoon'&&decide){
              for(let n=1;n<=3;n++){
                if(n===slot||[...items,...issues].some(i=>i.game===game&&i.slot===n))continue;
                const candidate=await api('load',{scope,game,slot:n});
                if(candidate.revision===0&&candidate.payload===null){free=n;break}
              }
            }
            const choice=await decide?.({game,slot,free,local:payload,cloud:remote.payload,revision:remote.revision,writtenAt:remote.writtenAt});
            if(choice==='cloud'){store.setItem(key,'done');report('kept-cloud');continue}
            if(free&&choice==='separate'){
              const target=scanGuest(store,decodeFactory,{game,slot:free});
              if(target.items.length||target.issues.length){report('changed');continue}
              id.slot=free;
              remote={revision:0,payload:null};
            }else if(choice!=='local'){report('conflict');continue}
          }
          const now=scanGuest(store,decodeFactory,{game,slot}).items[0];
          if(!same(now?.payload)||store.getItem(owner)!==number){report('changed');continue}
          const outgoing=id.slot===slot?payload:forSlot(id.slot);
          if(id.slot!==slot)store.setItem(key+'.target',String(id.slot));
          const ack=await api('save',{...id,revision:remote.revision,payload:outgoing});
          const copy=await api('load',id);
          if(copy.revision!==ack.revision||JSON.stringify(copy.payload)!==JSON.stringify(outgoing))throw Error('retry');
          state='copied';
        }
        store.setItem(key,'done');report(state);
      }catch(e){report(e.message==='stale'?'conflict':'retry');if(['login','changed'].includes(e.message))break}
    }
    return {state:results.some(r=>!['matched','copied','kept-cloud','done'].includes(r.state))?'review':'complete',results};
  });
}

// Mount in the Saves panel ONLY after the account and games share the canonical origin.
// verifiedSignup must come from the successful new-registration response, never a URL.
export async function onVerifiedAccount({verifiedSignup,sharedDevice=false,api,container,names,lang,decodeFactory}){
  if(location.origin!=='https://denkicontrol.com'||window.top!==window)return {state:'wrong-origin'};
  const t=(ja,en)=>lang==='en'?en:ja;
  const title=game=>names[game]?.[lang==='en'?1:0]||game;
  const add=(node,tag,text)=>{const child=document.createElement(tag);child.textContent=text;node.append(child);return child};
  const region=add(container,'section','');
  region.setAttribute('aria-live','polite');
  function decide({game,slot,free,local,cloud,writtenAt}){
    return new Promise(resolve=>{
      const d=add(region,'dialog','');
      add(d,'h3',title(game)+' · '+t('保存枠 ','Slot ')+slot);
      add(d,'p',t('記録が異なります。端末の元データはそのまま残ります。','These saves differ. Your original stays on this device.'));
      for(const [caption,payload] of [[t('端末','Device'),local],[t('クラウド','Cloud'),cloud]]){
        const details=add(d,'details','');
        add(details,'summary',caption+' · '+(payload?bytes(JSON.stringify(payload))+' B':t('削除済み','Deleted')));
        if(payload===cloud&&writtenAt)add(details,'p',new Date(writtenAt*1000).toLocaleString(lang));
        if(payload)add(details,'pre',JSON.stringify(payload,null,2));
      }
      for(const [value,label] of [...(free?[['separate',t('空き枠 '+free+' に保存','Save in empty slot '+free)]]:[]),['later',t('保留','Decide later')],['cloud',t('クラウドを維持','Keep cloud')],['local',t('端末の記録でクラウドを更新','Replace cloud with device')]]){
        const b=add(d,'button',label);b.type='button';
        b.onclick=()=>{if(value!=='local'||confirm(t('クラウドのこの枠を上書きしますか？','Overwrite this cloud slot?')))d.close(value)};
      }
      d.onclose=()=>{resolve(d.returnValue||'later');d.remove()};
      d.showModal();
    });
  }
  async function run(){
    region.replaceChildren();
    const label=add(region,'h3',t('セーブを確認しています','Checking saves'));
    try{
      const result=await migrateGuest({verifiedSignup,sharedDevice,api,store:localStorage,locks:navigator.locks,decodeFactory,decide});
      if(!result.results){label.textContent=result.state==='shared-device'?t('共有端末のため引き継ぎを保留しました。','Transfer paused on a shared device.'):t('自動引き継ぎは行っていません。','No automatic transfer.');return result}
      const states={copied:t('引き継ぎ済み','Copied'),matched:t('一致','Matched'),conflict:t('選択を保留中','Pending choice'),retry:t('通信を再確認','Retry connection'),changed:t('端末の内容が変更されています','Device data changed'),oversize:t('容量超過','Too large'),backup:t('予備データを検出','Backup found'),unreadable:t('読み取り不可','Unreadable'),missing:t('元データなし','Source missing'),'kept-cloud':t('クラウドを維持','Cloud kept')};
      const items=result.results.filter(r=>r.state!=='done');
      label.textContent=items.length?t('ゲームの引き継ぎ結果','Game transfer results'):t('新しい引き継ぎはありません','No new saves to transfer');
      for(const {game,slot,state} of items)add(region,'p',title(game)+' #'+slot+' · '+states[state]);
      if(result.state==='review')retry();
      return result;
    }catch{label.textContent=t('引き継ぎを確認できません。','Unable to check saves.');retry()}
  }
  function retry(){
    const b=add(region,'button',t('もう一度確認','Check again'));b.type='button';b.onclick=run;
  }
  return run();
}
