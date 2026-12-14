import {titles,games,products,badges} from './catalog.mjs';

// Owner-only acceptance screen. Shared bilingual layout, no sample data or local tokens.
export function render(en,nonce,pilot=false,notice,at,end) {
  const t=(ja,english)=>en?english:ja;
  const banner=maintenanceNotice(en,pilot,notice,at,end);
  const catalog=JSON.stringify({pilot,titles,games,products,badges}).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="${en?'en':'ja'}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${t('マイアカウント｜電気コントロール','My account | Denki Control')}</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
:root{color-scheme:light;--bg:#f1f5f8;--panel:white;--ink:#132d43;--sub:#526b7c;--edge:#d6e1e8;--accent:#007569;--pale:#e6f6f2;--field:#f7fafc}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.65 system-ui,"Yu Gothic UI",sans-serif;overflow-wrap:anywhere}
header{border-bottom:1px solid var(--edge);background:var(--panel)}
header>div,main{width:min(94%,930px);margin:auto}
header>div,.row,nav,.savebar,.hero,.meta{display:flex;align-items:center;gap:12px}
header>div{height:66px;justify-content:space-between;font-weight:800;font-size:17px}
header span{display:flex;align-items:center;gap:10px}
header span:before{content:"";background:#009888;width:24px;height:32px;clip-path:polygon(48% 0,100% 0,61% 38%,96% 38%,14% 100%,38% 55%,4% 55%)}
a{color:var(--accent);font-size:14px;text-decoration:none}
main{padding:24px 0 48px}h1,h2,p{margin:0}h1{font-size:24px;letter-spacing:.02em;margin-bottom:16px}h2{font-size:19px;margin-bottom:15px}
section,.savebar,nav{background:var(--panel);border:1px solid var(--edge);border-radius:18px;box-shadow:0 5px 18px #0b294207}
section{padding:clamp(18px,3vw,30px);margin-top:16px}
section[hidden]{display:none}
.hero{position:relative;isolation:isolate;overflow:hidden;color:white;background:linear-gradient(113deg,#102841 8%,#123c54 64%,#086461);border:0;gap:22px;min-height:164px}
.hero:before{position:absolute;inset:0;content:"";background:radial-gradient(#b9fff82b 1px,transparent 1.4px) 0 0/16px 16px;mask-image:linear-gradient(95deg,transparent 30%,black);z-index:-1}
.hero h2{font-size:clamp(22px,3vw,30px);margin:3px 0 6px;line-height:1.25}
.hero code{color:#c7e1ef;font:14px monospace;letter-spacing:.095em}
.hero strong{font-size:12px;letter-spacing:.08em;color:#79efcf}
.hero strong:before{content:"";display:inline-block;width:8px;height:8px;background:#51e2b5;box-shadow:0 0 0 4px #40d7b31c;border-radius:50%;margin:0 9px 1px 3px}
.hero svg{width:108px;flex:none}.hero .row{margin-left:auto;flex-wrap:wrap;justify-content:end}
.hero button{background:#ffffff10;border:1px solid #ffffff60;color:white}
nav{margin-top:16px;padding:6px;gap:4px;border-radius:14px}
nav button{flex:1;border-color:transparent;padding:12px 3px;background:none;color:var(--sub)}
nav button[aria-pressed=true]{background:var(--pale);color:var(--accent)}
button,input,select{font:inherit;color:inherit;min-width:0;max-width:100%;border:1px solid var(--edge);border-radius:10px;background:var(--field);padding:11px 14px}
button{font-size:14px;font-weight:700;cursor:pointer;transition:background .15s,border-color .15s}
button:hover{border-color:#10b7a3}button:disabled{opacity:.65;cursor:wait}
.primary{background:#00796c;border-color:#00796c;color:#fff;padding-inline:26px}
.primary:hover{background:#00675c}
label{display:block;margin-top:14px;font-weight:650;font-size:14px;min-width:0}
input:not([type=checkbox]),select{display:block;width:100%;margin:6px 0;font-weight:400;font-size:16px;min-height:48px}
:focus-visible{outline:3px solid #11bfa555;outline-offset:2px;border-color:#00a492}
small,section p,.meta,#status{font-size:13px;color:var(--sub)}
small{display:block}
.picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:10px;border-top:1px solid var(--edge);padding-top:6px}
.picks label:has(input){background:var(--pale);padding:8px 10px;border-radius:10px;font-weight:500}
input[type=checkbox]{accent-color:var(--accent);width:18px;height:18px;vertical-align:middle;margin-right:9px}
.software .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px;border-top:1px solid var(--edge);margin-top:14px}
.software .row label:last-child{margin-top:30px;font-size:13px}
.savebar{position:sticky;bottom:10px;margin:14px 0;background:var(--panel);padding:12px 18px;justify-content:space-between;box-shadow:0 5px 24px #0b294213}
.savebar button{flex:none}
#status{font-weight:600;color:var(--accent)}#status.error{color:#cd4b3c}
.meta{justify-content:end;flex-wrap:wrap}.meta button{border:0;background:none;color:var(--sub);font-size:13px;padding:10px}
.login{max-width:480px;margin:5vh auto}.login section{margin:0 auto;padding:clamp(20px,5vw,36px)}
.login section:before{display:block;content:"DENKI CONTROL";letter-spacing:.15em;color:var(--accent);font-size:12px;font-weight:bold;margin-bottom:14px}
.login section h2{font-size:23px}.login #status{margin-top:14px}
.login button{width:100%;margin-top:12px}
.login .pin{text-align:center;font:700 clamp(21px,6vw,32px)/1.5 monospace;letter-spacing:.14em;color:var(--accent)}
.games p,.medals p{padding:16px;background:var(--field);margin:10px 0 16px;border-radius:10px}
@media(max-width:620px){header>div{height:56px;font-size:15px}main{padding-top:16px}h1{font-size:20px;margin-bottom:10px}.hero{gap:12px;flex-wrap:wrap;min-height:0}.hero svg{width:72px}.hero .row{width:100%}.hero button{width:100%;padding:8px}.picks{grid-template-columns:minmax(0,1fr);gap:0}nav button{font-size:12px;line-height:1.4;padding:11px 0}nav{gap:2px;padding:4px}.savebar{padding:10px;bottom:6px}.savebar button{padding-inline:13px}.software .row{gap:8px}.software .row label:last-child{font-size:12px}#status{font-size:12px}}
@media(prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#0b1521;--panel:#132335;--ink:#edf5fb;--sub:#b0c4d4;--edge:#2a4056;--field:#0f1d2b;--pale:#123c3b;--accent:#67e0c5}#status.error{color:#ffa696}}
.available{color:#128657}.taken{color:#d4444d} @media(prefers-color-scheme:dark){.available{color:#78e1b5}.taken{color:#ffa1ac}}dialog.signout{background:var(--panel);color:var(--ink);border:1px solid var(--edge);border-radius:18px;padding:24px;width:min(420px,92vw)}
dialog.signout::backdrop{background:#071c38a6}
dialog.signout .row{flex-wrap:wrap;margin-top:20px}
dialog.signout button{flex:1 1 130px;min-height:44px}
dialog.signout button:last-child{background:#af3040;border-color:#af3040;color:white}
</style><header><div><span>${t('電気コントロール','Denki Control')}</span><a href="${en?'/account-check/':'/en/account-check/'}">${t('English','日本語')}</a></div></header>
<template><svg viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<circle cx="60" cy="60" r="58" fill="#173c53" stroke="#538197" stroke-width="2"/>
<circle cx="60" cy="60" r="50" fill="#235a6b"/>
<path d="M27 94Q60 76 93 94L85 103Q60 117 35 103Z" fill="#1a324a"/>
<rect x="17" y="57" width="86" height="23" rx="9" fill="#77aaa9"/>
<rect x="24" y="39" width="72" height="56" rx="23" fill="#dfeff1"/>
<rect x="31" y="53" width="58" height="33" rx="15" fill="#102b40"/>
<path d="M47 65v8m26-8v8" stroke="#64ffde" stroke-width="6" stroke-linecap="round"/>
<path d="M23 48A37 34 0 0 1 97 48Z" fill="#ffbd36"/>
<path d="M34 37Q37 28 47 26" stroke="#ffe8a4" stroke-width="5" stroke-linecap="round" fill="none"/>
<rect x="50" y="12" width="20" height="35" rx="6" fill="#ffd660"/>
<path d="M59 18h8l-6 9h5L54 40l4-10h-5Z" fill="#7e4c13"/>
<rect x="17" y="44" width="86" height="10" rx="5" fill="#e8981a"/><rect x="17" y="43" width="86" height="7" rx="4" fill="#ffd563"/>
</svg></template><main>${banner?'<section role="status"><strong>'+banner+'</strong></section>':''}<h1>${t('マイアカウント','My account')}</h1>
<div id="app"></div><p id="status" role="status"></p></main>
<script nonce="${nonce}">(${client.toString()})(${catalog})</script></html>`;
}

function client({pilot,titles,games,products,badges}) {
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
        access:t('この操作には再ログインが必要です。未保存の変更を保存してからログアウトし、もう一度ログインしてください。','Save any changes, sign out and sign back in before retrying.'),
        code:t('コードが違うか期限が切れています。最新のコードを同じブラウザで入力してください。','Check your latest code and enter it in the same browser before it expires.'),
        login:t('メールで本人確認してください。','Verify your email to sign in.'),
        stale:t('別の画面で更新されました。入力を控えてから再読み込みしてください。','Another page saved changes. Copy your edits and reload.'),
        changed:t('アカウントが変わりました。再読み込みしてください。','Account changed in another tab. Reload this page.'),
        limited:t('操作回数の上限に達しました。入力内容を残したまま、時間をおいてお試しください。','Too many attempts. Keep this page open and try again later.'),
        address:t('メールアドレスの形式を確認してください。@より前は半角の英数字・記号で入力してください。','Check the address. Use English letters, numbers and ASCII punctuation before @. International domain names are supported.'),
        invalid:t('名前・バージョン・バッジの数を確認してください。','Check your name, versions and badge count.'),
        duplicate:t('この名前は重複しています。別の名前を入力してください。','Display name taken. Choose another.'),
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
  let panel=0;
  const main=app.parentElement;
  let requestedEmail='',retryAt=0;
  function signIn(verify=false,filled='') {
    panel=0;main.className='login';main.append(status);
    dirty=false; app.replaceChildren();message('');
    const section=block(verify?t('確認コードの入力','Enter your code'):t('メールでログイン','Sign in by email'));
    if(verify) element(section,'p',filled?t('コードを自動入力しました。「ログイン」を押してください。','Code filled in. Select Sign in to continue.'):t('メールに届いた8桁を下の枠に貼り付けて「ログイン」を押してください。発行から10分間有効です。','Paste the eight digits from your email below and select Sign in within 10 minutes.'));
    else element(section,'p',t('登録済みのメールアドレスに、10分間有効な確認コードを送ります。','We’ll send a code to your registered email. It expires in 10 minutes.'));
    if(!verify&&pilot)element(section,'small',t('招待された方の先行確認用です。一般受付は停止中です。','Invitation-only preview. Public registration is closed.'));
    if(!verify&&!pilot)element(section,'small',t('運営者専用です。一般登録は準備中です。','Owner access only. Public registration is closed.'));
    if(pilot){
      const help=element(section,'details',null);
      element(help,'summary',t('登録したメールを使えないとき','Lost access to your email?'));
      element(help,'p',t('まずメール提供元で受信を復旧してください。現在、予備メールでの復旧は準備中です。会員番号やゲームの記録だけでは登録先を変更できません。','First try to recover your inbox through your email provider. Backup email recovery is not available yet. A member ID or game history alone cannot authorize a change.'));
      element(help,'p',t('届かない場合は、送信を試した日時・タイムゾーンとメールサービス名を support@denkicontrol.com へ。確認コードやログインリンクは送らないでください。','For delivery help, contact support@denkicontrol.com with the time of your request, time zone and email provider. Never send your code or sign-in link.'));
    }
    const form=element(section,'form',null);
    const input=verify?field(form,t('8桁のコード','8-digit code'),{required:true,inputMode:'numeric',pattern:'[0-9]{8}',maxLength:8})
      :field(form,t('メールアドレス','Email'),{type:'text',inputMode:'email',autocapitalize:'none',dir:'ltr',spellcheck:false,required:true,autocomplete:'email',maxLength:512});
    input.autocomplete=verify?'one-time-code':'email';
    const langLink=document.querySelector('header a');
    if(langLink)langLink.href=(en?'/account-check/':'/en/account-check/')+(verify?'#code':'');
    if(!verify)input.value=requestedEmail;
    if(verify){
      const info=element(section,'details',null);
      element(info,'summary',t('メールが届かない・別の端末で開いた場合','Didn’t get the email or opened it on another device?'));
      element(info,'p',t('迷惑メールやプロモーション、会社の隔離フォルダーで denkicontrol.com を検索してください。受信制限がある場合は、登録したアドレスと受信設定を確認してください。','Search for denkicontrol.com in spam, promotions and work quarantine folders. Check the spelling of your address and any mail filters.'));
      element(info,'p',t('メールを別の端末で開いた場合は、送信を依頼したブラウザーに戻って8桁を貼り付けてください。再送したら最新のコードを使います。','If you opened the email elsewhere, paste the eight digits into the browser you started in. Use the latest code after requesting a new one.'));
      element(info,'p',t('サポートにはコードもリンクも送らないでください。','Do not share the code or link, even with support.'));
      element(info,'a','support@denkicontrol.com',{href:'mailto:support@denkicontrol.com'});
    }
    if(verify) {
      input.className='pin';input.value=filled;input.placeholder='00000000';
      input.addEventListener('paste',event=>{
        const digits=event.clipboardData.getData('text').normalize('NFKC').replace(/[\s-]/g,'');
        if(/^[0-9]{8}$/.test(digits)){event.preventDefault();input.value=digits;}
      });
      if(!filled)setTimeout(()=>input.focus(),0);
    }
    if(pilot&&!verify){
      const terms=element(form,'a',t('会員規約・個人情報の取り扱い（案）','Draft membership terms and privacy'),{href:'https://ai-editorial-mypage-demo-202.denkicontrol-preview.pages.dev/'+(lang==='en'?'en/':'')+'privacy-policy/#member-terms',target:'_blank',rel:'noopener noreferrer'});
      field(form,t('先行確認の内容に同意します','I agree to these pilot terms'),{type:'checkbox',required:true});
    }
    let device;
    if(pilot&&verify){
      const label=element(form,'label',t('利用する端末','Device'));
      device=element(label,'select',null);
      element(device,'option',t('個人用・最終利用から90日間','Personal · 90 days from last use'),{value:'personal'});
      element(device,'option',t('共有端末・最長12時間','Shared · up to 12 hours'),{value:'shared'});
      element(form,'small',t('個人用では会員機能を使うたびに期限が延びます。共有端末では利用後にログアウトしてください。','Using member features renews your personal session. Always sign out on a shared device.'));
    }
    const submitCode=element(form,'button',verify?t('ログイン','Sign in'):t('確認コードを送る','Send code'),{className:'primary',type:'submit'});
    if(!verify&&retryAt>Date.now()){
      const update=()=>{
        if(!form.isConnected)return;
        const seconds=Math.ceil((retryAt-Date.now())/1000);
        submitCode.disabled=seconds>0;
        submitCode.textContent=seconds>0?t('再送まであと'+seconds+'秒','Try again in '+seconds+'s'):t('確認コードを送る','Send code');
        if(seconds>0)setTimeout(update,500);
      };
      update();
    }
    form.onsubmit=event=>{
      event.preventDefault();
      action(async()=>{
        if(verify) { await call('verify',{code:input.value,...(pilot?{device:device.value}:{})});await home(); }
        else { if(retryAt>Date.now())return;
          await call('request',{email:input.value,lang,...(pilot?{consent:true}:{})});
          requestedEmail=input.value.trim();retryAt=Date.now()+60000;signIn(true);
        }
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
  async function signOut(scope,all=false){
    const d=element(document.body,'dialog',null,{className:'signout'});
    d.setAttribute('aria-labelledby','signout-title');
    d.setAttribute('aria-describedby','signout-detail');
    element(d,'h2',all?t('すべての端末でログアウトしますか？','Sign out on all devices?'):t('本当にログアウトしてもよろしいですか？','Are you sure you want to sign out?'),{id:'signout-title'});
    element(d,'p',(dirty?t('未保存の変更は失われます。','Unsaved changes will be lost. '):'')+
      (all?t('ほかの端末を含め、次回はメールでの再認証が必要です。','You’ll need to verify your email again on every device.'):t('次回はメールで届く確認コードが必要です。','You’ll need a new email code to sign in again.')),{id:'signout-detail'});
    const actions=element(d,'div',null,{className:'row'});
    const cancel=element(actions,'button',t('キャンセル','Cancel'),{type:'button',autofocus:true});
    const accept=element(actions,'button',all?t('全端末でログアウト','Sign out everywhere'):t('ログアウトする','Sign out'),{type:'button'});
    const yes=await new Promise(resolve=>{
      d.addEventListener('close',()=>resolve(d.returnValue==='yes'),{once:true});
      cancel.onclick=()=>d.close();
      accept.onclick=()=>d.close('yes');
      d.showModal();
    });
    d.remove();
    if(!yes){message(dirty?t('未保存の変更があります','Unsaved changes'):'');return;}
    await call(all?'logout-all':'logout',{scope});
    requestedEmail='';retryAt=0;signIn();
  }
  async function home() {
    const {number,kind,profile,scope,revision,saves,renamedAt,closedAt}=await call('me');
    dirty=false; app.replaceChildren(); message('');
    if(closedAt){
      const pending=block(t('退会申請中','Closure pending'));
      element(pending,'p',new Date((closedAt+2592000)*1000).toLocaleString(lang));
      button(pending,t('申請を取り消す','Cancel closure'),async()=>{await call('restore',{scope});await home()});
      button(pending,t('ログアウト','Sign out'),()=>signOut(scope));return;
    }
    requestedEmail='';retryAt=0;
    const langLink=document.querySelector('header a');
    if(langLink)langLink.href=en?'/account-check/':'/en/account-check/';
    const personal=kind==='personal';
    main.className='';
    const identity=element(app,'section',null,{className:'hero'});
    identity.append(document.querySelector('template').content.cloneNode(true));
    const info=element(identity,'div',null);
    element(info,'strong',pilot?t('先行会員','Pilot member'):personal?t('個人用','Personal'):t('運営公式用','Official'));
    element(info,'h2',profile.name||t('名前を設定する','Set a display name'));
    element(info,'code','ID  '+number);
    const meta=element(app,'div',null,{className:'meta'});
    const nav=element(app,'nav',null);
    const bar=element(app,'div',null,{className:'savebar'});
    bar.append(status);
    const session=element(identity,'div',null,{className:'row'});
    const proceed=()=>!dirty || confirm(t('保存していない入力を破棄しますか？','Discard unsaved edits?'));
    if(!pilot)button(session,personal?t('公式用に切替','Switch to official'):t('個人用に切替','Switch to personal'),async()=>{
      if(!proceed()) {message('');return;}
      await call('switch',{scope});await home();window.scrollTo(0,0);
    });
    if(pilot){
      button(meta,t('違反を報告','Report abuse'),async()=>{
        const number=prompt(t('対象の会員番号','Member ID'))?.trim().toUpperCase();if(!number)return;
        const reason=prompt(t('内容（120文字まで、個人情報を除く）','Details, up to 120 characters. Omit personal data.'))?.trim();if(!reason)return;
        await call('report',{scope,number,reason});message(t('送信しました','Report sent'));
      });
      button(meta,t('自分のデータを保存','Download my data'),async()=>{
        if(!confirm(t('保存済みのプロフィール（写真を含む）、本棚、設定、バッジをJSONで保存します。ゲームのセーブデータやログイン情報は含みません。復元用ではありません。共有端末には保存しないでください。続けますか？','Download your saved profile (including photo), library, preferences and badges as JSON? This excludes game saves and sign-in details. It cannot restore an account. Use a private device.'))){message('');return;}
        const data=await call('export',{scope});
        const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
        const link=document.createElement('a');
        link.href=url;link.download='denki-control-'+data.exportedAt.slice(0,10)+'.json';
        document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        message(t('ダウンロード先でファイルを確認してください。','Check your downloads for the file.'));
      });
      button(meta,t('退会申請','Request closure'),async()=>{
        if(!proceed()||!confirm(t('必要なデータは先に「自分のデータを保存」で取得してください。申請中はダウンロードできません。端末のゲーム記録は残ります。ログイン後10分以内に申請でき、30日間は取り消せます。退会を申請しますか？','Download your data first. Downloads are unavailable while closure is pending. Local game saves stay on this device. Request closure within 10 minutes of sign-in. You have 30 days to cancel. Proceed?'))){message('');return;}
        await call('close',{scope});await home();
      });
    }
    for(const all of [false,true]) button(meta,all?t('全端末でログアウト','Sign out everywhere'):t('ログアウト','Sign out'),()=>signOut(scope,all));
    const details=block(t('プロフィール','Profile'));
    const name=field(details,t('表示名（2〜16文字）','Display name (2–16 characters)'),{value:profile.name});
    if(pilot){
      const chooser=field(details,t('プロフィール画像（確認後に公開）','Picture for review'),{type:'file',accept:'image/jpeg,image/png,image/webp'});
      const canvas=element(details,'canvas',null,{width:128,height:128});
      const pen=canvas.getContext('2d');
      canvas.hidden=!profile.photo;
      if(profile.photo)pen.putImageData(new ImageData(Uint8ClampedArray.from(atob(profile.photo),v=>v.charCodeAt(0)),128,128),0,0);
      chooser.onchange=()=>action(async()=>{
        const file=chooser.files[0];if(!file)return;
        if(file.size>4000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('size');
        const bmp=await createImageBitmap(file),side=Math.min(bmp.width,bmp.height);
        pen.clearRect(0,0,128,128);pen.drawImage(bmp,(bmp.width-side)/2,(bmp.height-side)/2,side,side,0,0,128,128);bmp.close();
        canvas.hidden=false;profile.photo=btoa(Array.from(pen.getImageData(0,0,128,128).data,n=>String.fromCharCode(n)).join(''));dirty=true;message(t('保存すると審査に進みます。','Save to submit for review.'));
      });
      button(details,t('写真を外す','Remove picture'),async()=>{profile.photo='';canvas.hidden=true;chooser.value='';dirty=true});
    }
    const availability=element(details,'small','',{role:'status'});
    let ticket=0;
    name.oninput=()=>{
      const current=++ticket, proposed=name.value.trim();
      availability.textContent='';
      if(!proposed||proposed===profile.name)return;
      if([...proposed.normalize('NFC')].length<2||[...proposed.normalize('NFC')].length>16){availability.textContent=t('2〜16文字で入力してください。','Use 2–16 characters.');return}
      setTimeout(async()=>{
        if(current!==ticket)return;
        try{
          const {available}=await call('name-check',{scope,name:proposed});
          if(current!==ticket)return;
          availability.textContent=available?t('✓ 使用できます','✓ Available'):t('× 重複しています','× Already taken');
          availability.className=available?'available':'taken';
        }catch{if(current===ticket)availability.textContent=t('名前を確認できません。','Cannot check this name.')}
      },300);
    };
    if(renamedAt) element(details,'small',t('次回の変更可能日時　','Next name change available ')+new Date((renamedAt+259200)*1000).toLocaleString(lang));
    if(!renamedAt)element(details,'small',t('表示名を変更すると、次の変更まで72時間かかります。','You can change your display name once every 72 hours.'));
    const picks=element(details,'div',null,{className:'picks'});
    const stars=multi(element(picks,'div',null),t('お気に入り記事','Favorite articles'),titles,profile.stars);
    const favorites=multi(element(picks,'div',null),t('お気に入りゲーム','Favorite games'),games,profile.favorites);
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
    button(bar,t('変更を保存','Save changes'),async()=>{
      const software={};
      for(const [id,{version,notify}] of Object.entries(versions)){
        const ver=version.value.trim().toUpperCase();
        if(ver) software[id]={ver,notify:notify.checked};
      }
      const display=pins.filter(pair=>pair[1].checked).map(pair=>pair[0]);
      if(name.value.trim()!==profile.name){
        const proposed=name.value.trim();
        const {available}=await call('name-check',{scope,name:proposed});
        if(!available)throw new Error('duplicate');
        if(!confirm(profile.name?t('「'+proposed+'」に変更しますか？ 元の名前は30日間、本人専用です。次の変更は3日（72時間）後です。','Change to '+proposed+'? Your old name is reserved for 30 days. You must then wait 72 hours to rename again.'):t('「'+proposed+'」で進めますか？ 初回の名前変更はすぐにできます。','Use '+proposed+'? Your first rename is available immediately.'))) {message('');return}
      }
      const updated=await call('profile',{scope,revision,profile:{name:name.value.trim(),icon:profile.icon,
        photo:profile.photo,stars:stars(),favorites:favorites(),software,display}});
      dirty=false;
      await home();message(t('保存しました。','Saved. ')+number+' · '+t('獲得バッジ ','Badges ')+updated.profile.earned.length);
    },true);
    const gamesArea=block(t('ゲームの保存データ','Game saves'));
    software.className='software';medals.className='medals';gamesArea.className='games';
    const panels=[details,software,medals,gamesArea];
    const labels=[t('プロフィール','Profile'),t('使用ソフト','Software'),t('バッジ','Badges'),t('セーブ','Saves')];
    const show=i=>{
      panel=i;
      panels.forEach((node,j)=>{node.hidden=i!==j;nav.children[j].setAttribute('aria-pressed',String(i===j));});
    };
    labels.forEach((label,i)=>{
      element(nav,'button',label,{type:'button'}).onclick=()=>show(i);
    });
    show(panel);app.append(bar,meta);
    message(t('保存済み','Saved'));
    if(pilot){
      element(gamesArea,'p',t('ゲームの記録は遊んだブラウザに残ります。会員登録によるコピーや別端末への同期はありません。','Game saves stay in the browser you played in. Signing up does not copy or sync them to other devices.'));
      element(gamesArea,'p',t('同じ端末・ブラウザ・プロフィールで遊んでください。サイトデータを消すと記録が失われる場合があります。','Use the same device, browser and browser profile. Clearing site data may erase your progress.'));
      return;
    }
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
  app.addEventListener('input',()=>{if(!app.querySelector('form')){dirty=true;message(t('未保存の変更があります','Unsaved changes'));}});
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

export function maintenanceNotice(en,pilot,notice,at,end){
  const t=(ja,english)=>en?english:ja;
  // Notices only describe a separately confirmed maintenance action. No session changes here.
  const when=Date.parse(at),until=Date.parse(end),now=Date.now();
  const date=Number.isFinite(when)?new Intl.DateTimeFormat(en?'en-GB':'ja-JP',{
    timeZone:en?'UTC':'Asia/Tokyo',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).format(when)+(en?' UTC':'（日本時間）'):'';
  let banner='';
  if(pilot&&date&&until>when&&now<until){
    if(notice==='planned'&&now<when)banner=t('メンテナンスのお知らせ｜'+date+' に全員がログアウトします。終了後はメールで再ログインしてください。','Maintenance · Everyone will be signed out at '+date+'. Sign in again by email afterwards.');
    if(notice==='completed'&&now>=when)banner=t('お知らせ｜'+date+' に全員のログインを解除しました。メールで再ログインしてください。アカウントやブラウザ内のゲーム記録は削除されていません。','Notice · Everyone was signed out at '+date+'. Sign in again by email. Your account and local game saves were not deleted.');
  }
  return banner;
}
