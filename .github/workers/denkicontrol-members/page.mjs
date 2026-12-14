import {titles,games,products,badges} from './catalog.mjs';

// Owner-only acceptance screen. Shared bilingual layout, no sample data or local tokens.
export function render(en,nonce) {
  const t=(ja,english)=>en?english:ja;
  const catalog=JSON.stringify({titles,games,products,badges}).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="${en?'en':'ja'}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${t('マイアカウント｜電気コントロール','My account | Denki Control')}</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{font:16px/1.65 system-ui,sans-serif;color:#182e43;background:#f3f7fa;margin:0}
header,main{width:min(94%,760px);margin:auto}header,.row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{justify-content:space-between;padding:24px 0 10px;font-weight:bold}
a{color:#08706e}h1,h2,p{margin:0 0 12px}h1{font-size:1.48em}h2{font-size:1.1em}
section{border:1px solid #d6e3ec;background:white;border-radius:14px;padding:clamp(16px,4vw,30px);margin-bottom:16px}
input,button,select{font:inherit;max-width:100%;min-width:0;padding:10px 13px;border:1px solid #9bb3c5;border-radius:8px;background:transparent;color:inherit}
button{font-weight:650;cursor:pointer}button:disabled{opacity:.55;cursor:wait}
.primary{background:#066661;border-color:#066661;color:white}label{display:block;margin:10px 0}input:not([type=checkbox]),select{display:block;width:100%;margin:5px 0 12px}
input[type=checkbox]{width:20px;height:20px;vertical-align:middle;accent-color:#067c76;margin:0 8px 0 0}
small,#status{display:block;font-size:.9rem;color:#496278}#status{font-weight:650;position:sticky;bottom:8px;padding:10px;border-radius:8px;background:#e1f5ee;color:#06493d}
#status:empty{display:none}#status.error{background:#ffebe8;color:#922d15}
code{font-size:1rem;letter-spacing:.06em}.row>*{flex:1 1 auto}
@media(prefers-color-scheme:dark){body{color:#eef5fc;background:#101c28}section,option{background:#192e40}small,a{color:#9bdeda}}
.pin{display:block;width:100%;text-align:center;font:700 clamp(21px,6vw,32px)/1.5 monospace;letter-spacing:.14em;border:2px solid #09877e;background:#f1fffc;color:#133b4c}.pin:focus{outline:3px solid #60c9bc;outline-offset:2px}.pin::placeholder{color:#859b9f}form .primary{width:100%;margin:14px 0;min-height:48px}
</style><header><span>${t('電気コントロール','Denki Control')}</span><a href="${en?'/account-check/':'/en/account-check/'}">${t('English','日本語')}</a></header>
<main><h1>${t('マイアカウント','My account')}</h1><p>${t('運営者の確認用です。一般登録はまだ受け付けていません。','Owner access only. Public registration is closed.')}</p>
<div id="app"></div><p id="status" role="status"></p></main>
<script nonce="${nonce}">(${client.toString()})(${catalog})</script></html>`;
}

function client({titles,games,products,badges}) {
  const lang=document.documentElement.lang,en=lang==='en', t=(ja,eng)=>en?eng:ja;
  const app=document.querySelector('#app'),status=document.querySelector('#status');
  const localName=item=>typeof item==='string'?item:item[Number(en)];
  const element=(parent,tag,text,attrs={})=>{
    const node=document.createElement(tag);
    if(text!==null) node.textContent=text;
    Object.assign(node,attrs);
    parent.append(node);
    return node;
  };
  const block=title=>{
    const section=element(app,'section',null);
    element(section,'h2',title);
    return section;
  };
  const message=(text,error=false)=>{status.className=error?'error':'';status.textContent=text;};
  let busy=false,dirty=false;
  const action=async task=>{
    if(busy) return;
    busy=true;
    message(t('確認しています…','Checking…'));
    app.inert=true;
    try {await task();}
    catch(error) {
      if(error.message==='login') signIn();
      const errors={
        code:t('コードが違うか期限が切れています。最新のコードを同じブラウザで入力してください。','Check your latest code and enter it in the same browser before it expires.'),
        login:t('メールで本人確認してください。','Verify your email to sign in.'),
        stale:t('別の画面で更新されました。入力を控えてから再読み込みしてください。','Another page saved changes. Copy your edits and reload.'),
        changed:t('アカウントが変わりました。再読み込みしてください。','Account changed in another tab. Reload this page.'),
        invalid:t('名前・バージョン・バッジの数を確認してください。','Check your name, versions and badge count.'),
        cooldown:t('表示名は前回の変更から72時間後に変更できます。','You can change your name after 72 hours.')
      };
      message(Object.hasOwn(errors,error.message)?errors[error.message]:t('接続できません。変更は確認できていません。','Could not confirm the change. Try again.'),true);
    } finally {app.inert=false;busy=false;}
  };
  const button=(parent,text,fn,main=false)=>{
    const node=element(parent,'button',text,{type:'button',className:main?'primary':''});
    node.onclick=()=>action(fn);
    return node;
  };
  const call=async(route,data={})=>{
    const response=await fetch('/member-api/'+route,{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-DC-Account':'1'},body:JSON.stringify(data)});
    const json=await response.json();
    if(!response.ok) throw new Error(json.error);
    return json;
  };
  const field=(where,text,props)=>element(element(where,'label',text),'input',null,props);
  function signIn(verify=false,filled='') {
    dirty=false; app.replaceChildren();message('');
    const section=block(verify?t('確認コードの入力','Enter your code'):t('メールでログイン','Sign in by email'));
    if(verify) element(section,'p',filled?t('コードを自動入力しました。「ログイン」を押してください。','Code filled in. Select Sign in to continue.'):t('メールに届いた8桁を下の枠に貼り付けて「ログイン」を押してください。発行から10分間有効です。','Paste the eight digits from your email below and select Sign in within 10 minutes.'));
    else element(section,'p',t('登録済みのメールアドレスに、10分間有効な確認コードを送ります。','We’ll send a code to your registered email. It expires in 10 minutes.'));
    const form=element(section,'form',null);
    const input=verify?field(form,t('8桁のコード','8-digit code'),{required:true,inputMode:'numeric',pattern:'[0-9]{8}',maxLength:8})
      :field(form,t('メールアドレス','Email'),{type:'email',required:true,autocomplete:'email',maxLength:254});
    input.autocomplete=verify?'one-time-code':'email';
    if(verify) {
      input.className='pin';input.value=filled;input.placeholder='00000000';
      input.addEventListener('paste',event=>{
        const digits=event.clipboardData.getData('text').normalize('NFKC').replace(/[\s-]/g,'');
        if(/^[0-9]{8}$/.test(digits)){event.preventDefault();input.value=digits;}
      });
      if(!filled)setTimeout(()=>input.focus(),0);
    }
    element(form,'button',verify?t('ログイン','Sign in'):t('確認コードを送る','Send code'),{className:'primary',type:'submit'});
    form.onsubmit=event=>{
      event.preventDefault();
      action(async()=>{
        if(verify) { await call('verify',{code:input.value});await home(); }
        else { await call('request',{email:input.value,lang});signIn(true); }
      });
    };
    if(verify) button(section,t('新しいコードをリクエスト','Request a new code'),()=>signIn());
    else button(section,t('コードをお持ちの方はこちら','I already have a code'),()=>signIn(true));
  }
  function multi(where,label,catalog,initial) {
    const select=element(element(where,'label',label),'select',null);
    element(select,'option',t('選択して追加','Choose to add'),{value:''});
    const list=element(where,'div',null), selected=new Set(initial);
    function draw() {
      list.replaceChildren();
      for(const id of selected) {
        const item=field(list,localName(catalog[id]),{type:'checkbox',checked:true});
        item.parentElement.prepend(item);
        item.onchange=()=>{selected.delete(id);draw();};
      }
    }
    select.onchange=()=>{if(select.value)selected.add(select.value);select.value='';draw();};
    for(const [id,name] of Object.entries(catalog)) element(select,'option',localName(name),{value:id});
    draw();return ()=>Array.from(selected);
  }
  async function home() {
    const {number,kind,profile,scope,revision,saves,renamedAt}=await call('me');
    dirty=false; app.replaceChildren(); message('');
    const personal=kind==='personal';
    const identity=block(personal?t('個人用','Personal'):t('運営公式用','Official'));
    element(identity,'code',number);
    const session=element(identity,'div',null,{className:'row'});
    const proceed=()=>!dirty || confirm(t('保存していない入力を破棄しますか？','Discard unsaved edits?'));
    button(session,personal?t('公式用に切替','Switch to official'):t('個人用に切替','Switch to personal'),async()=>{
      if(!proceed()) {message('');return;}
      await call('switch',{scope});await home();window.scrollTo(0,0);
    });
    for(const all of [false,true]) button(session,all?t('全端末でログアウト','Sign out everywhere'):t('ログアウト','Sign out'),async()=>{
      if(!proceed()) {message('');return;}
      await call(all?'logout-all':'logout',{scope});signIn();
    });
    const details=block(t('プロフィール','Profile'));
    const name=field(details,t('表示名（12文字まで）','Display name (up to 12 characters)'),{value:profile.name});
    if(renamedAt) element(details,'small',t('次回の変更可能日時　','Next name change available ')+new Date((renamedAt+259200)*1000).toLocaleString(lang));
    const stars=multi(details,t('お気に入り記事','Favorite articles'),titles,profile.stars);
    const favorites=multi(details,t('お気に入りゲーム','Favorite games'),games,profile.favorites);
    const software=block(t('使用ソフト','My software'));
    element(software,'small',t('使用中の版と通知の希望を保存します。空欄で登録解除。メーカーの更新情報の配信は準備中です。','Save installed versions and alert preferences. Clear a version to remove it. Release feeds are pending.'));
    const versions={};
    for(const [id,title] of Object.entries(products)){
      const line=element(software,'div',null,{className:'row'});
      const version=field(line,title,{placeholder:'1.000A',value:profile.software[id]?.ver||'',maxLength:10});
      const notify=field(line,t('通知を希望','Notify me'),{type:'checkbox',checked:profile.software[id]?.notify??true});
      notify.parentElement.prepend(notify);
      versions[id]={version,notify};
    }
    const medals=block(t('表示するバッジ（最大3個）','Featured badges (up to 3)'));
    const pins=[];
    for(const id of profile.earned) {
      const input=field(medals,localName(badges[id]),{type:'checkbox',checked:profile.display.includes(id)});
      input.parentElement.prepend(input);
      pins.push([id,input]);
    }
    if(!pins.length) element(medals,'p',t('記事を3件お気に入りにするか、ソフトを2本登録すると最初のバッジがもらえます。','Save three articles or track two products for your first badge.'));
    button(medals,t('このアカウントに変更を保存','Save changes to this account'),async()=>{
      const software={};
      for(const [id,{version,notify}] of Object.entries(versions)){
        const ver=version.value.trim().toUpperCase();
        if(ver) software[id]={ver,notify:notify.checked};
      }
      const display=pins.filter(pair=>pair[1].checked).map(pair=>pair[0]);
      const updated=await call('profile',{scope,revision,profile:{name:name.value.trim(),icon:profile.icon,
        photo:profile.photo,stars:stars(),favorites:favorites(),software,display}});
      dirty=false;
      await home();message(t('保存しました。','Saved. ')+number+' · '+t('獲得バッジ ','Badges ')+updated.profile.earned.length);
    },true);
    const gamesArea=block(t('ゲームの保存データ','Game saves'));
    if(!saves.some(v=>v.occupied)) element(gamesArea,'p',t('このアカウントにはまだセーブがありません。','No saves for this account yet.'));
    for(const save of saves.filter(s=>s.occupied)) element(gamesArea,'p',localName(games[save.game])+' #'+save.slot+' · '+new Date(save.written_at*1000).toLocaleString(lang));
    button(gamesArea,t('保存済みデータをダウンロード','Download saved data'),async()=>{
      const records=[];
      for(const {game,slot,occupied,revision} of saves) if(occupied){
        const saved=await call('load',{scope,game,slot});
        if(saved.revision!==revision)throw new Error('stale');
        records.push({game,slot,...saved});
      }
      const final=await call('me');
      if(final.scope!==scope || final.revision!==revision || JSON.stringify(final.saves)!==JSON.stringify(saves))throw new Error('stale');
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify({format:1,number,profile,revision,renamedAt,records})],{type:'application/json'}));
      link.download='account-'+number+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      message(t('ダウンロードを開始しました。','Download started.'));
    });
  }
  app.addEventListener('input',()=>{if(!app.querySelector('form'))dirty=true;});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  const fragment=location.hash;
  if(fragment) history.replaceState(null,'',location.pathname);
  if(fragment.startsWith('#fill=')) action(async()=>{
    try {
      const {code}=await call('prefill',{ticket:fragment.slice(6)});
      signIn(true,code);
    } catch {
      signIn(true);
      message(t('自動入力できませんでした。送信を依頼したブラウザで最新のメールを開いてください。10分を過ぎた場合は新しいコードを取得してください。','Open the latest email in the browser that requested it. After 10 minutes, request a new code.'),true);
    }
  });
  else if(fragment==='#code') signIn(true);
  else action(home);
}
