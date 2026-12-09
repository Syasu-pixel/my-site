// English general inquiries: same Cloudflare Worker and action as the Japanese Contact page.
(()=>{
  const d=document;
  const form=d.getElementById('generalConsultationForm');
  if(!form)return;

  const API='https://gxworks2-support-api.syasuta0819.workers.dev';
  const STORAGE_KEY='dc-general-consultation-key-v1';
  const STORAGE_PAYLOAD='dc-general-consultation-payload-v1';
  const button=d.getElementById('consultation-submit');
  const status=d.getElementById('consultation-status');
  const success=d.getElementById('consultation-success');
  const successCode=d.getElementById('consultation-success-code');
  const turnstileHost=d.getElementById('consultation-turnstile');
  let turnstileWidgetId=null;
  let turnstileToken='';

  function newKey(){
    const now=new Date();
    const y=now.getFullYear(),m=String(now.getMonth()+1).padStart(2,'0'),day=String(now.getDate()).padStart(2,'0');
    const date=`${y}${m}${day}`;
    if(globalThis.crypto?.randomUUID)return `web_${date}_${crypto.randomUUID()}`;
    const b=new Uint8Array(24);crypto.getRandomValues(b);
    return `web_${date}_${Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')}`;
  }

  function payload(){
    const fd=new FormData(form);
    return {
      name:String(fd.get('name')||'').trim(),
      email:String(fd.get('email')||'').trim(),
      company:String(fd.get('company')||'').trim(),
      category:String(fd.get('category')||'').trim(),
      relatedUrl:String(fd.get('relatedUrl')||'').trim(),
      message:String(fd.get('message')||'').trim(),
      replyWanted:String(fd.get('replyWanted')||'yes')!=='no',
      privacyAccepted:fd.get('privacyAccepted')==='on',
    };
  }

  function requestKey(p){
    const snapshot=JSON.stringify(p);
    const oldKey=sessionStorage.getItem(STORAGE_KEY)||'';
    const oldPayload=sessionStorage.getItem(STORAGE_PAYLOAD)||'';
    if(oldKey&&oldPayload===snapshot)return oldKey;
    const key=newKey();
    sessionStorage.setItem(STORAGE_KEY,key);
    sessionStorage.setItem(STORAGE_PAYLOAD,snapshot);
    return key;
  }

  function showStatus(message,type=''){
    status.textContent=message;
    status.className='consultation-status'+(type?` is-${type}`:'');
  }

  function resetTurnstile(){
    turnstileToken='';
    button.disabled=true;
    if(globalThis.turnstile&&turnstileWidgetId!==null){
      try{turnstile.reset(turnstileWidgetId);}catch{}
    }
  }

  async function waitForTurnstile(timeoutMs=10000){
    const started=Date.now();
    while(!globalThis.turnstile){
      if(Date.now()-started>timeoutMs)throw new Error('Turnstile script timeout');
      await new Promise(r=>setTimeout(r,100));
    }
  }

  async function initTurnstile(){
    button.disabled=true;
    showStatus('Loading the spam protection check…');
    try{
      const [configRes]=await Promise.all([
        fetch(API+'/general-consultations/config',{method:'GET'}),
        waitForTurnstile(),
      ]);
      const config=await configRes.json().catch(()=>({}));
      if(!configRes.ok||!config.ok||!config.turnstileSiteKey)throw new Error(config.error||'Turnstile config unavailable');
      turnstileWidgetId=turnstile.render(turnstileHost,{
        sitekey:config.turnstileSiteKey,
        action:'general_consultation',
        language:'en',
        callback:token=>{turnstileToken=token;button.disabled=false;showStatus('');},
        'expired-callback':()=>{turnstileToken='';button.disabled=true;showStatus('The check expired. Please try again.','error');},
        'error-callback':()=>{turnstileToken='';button.disabled=true;showStatus('The spam protection check failed. Reload the page to try again.','error');},
      });
    }catch(error){
      console.error(error);
      showStatus('The spam protection check could not load. Try reloading in a moment.','error');
      button.disabled=true;
    }
  }

  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled)return;
    const p=payload();

    if(!p.name||!p.email||!p.category||!p.message||!p.privacyAccepted){
      showStatus('Complete all required fields and accept the Privacy Policy before sending.','error');
      return;
    }
    if(p.message.length>2000){
      showStatus('Keep your message to 2,000 characters or fewer.','error');
      return;
    }
    if(!turnstileToken){
      showStatus('Complete the spam protection check before sending.','error');
      return;
    }

    const key=requestKey(p);
    button.disabled=true;
    button.textContent='Sending…';
    showStatus('Sending your inquiry…');

    try{
      const res=await fetch(API+'/general-consultations',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...p,requestKey:key,turnstileToken}),
      });
      const data=await res.json().catch(()=>({}));

      if(!res.ok||!data.ok){
        if(data.ownerSent&&data.caseNumber){
          successCode.textContent=data.caseNumber;
          showStatus('We received your inquiry, but couldn’t send the confirmation email. Submit again to retry the email.','error');
        }else{
          showStatus(
            res.status===429
              ? 'Too many attempts. Wait a moment before trying again.'
              : 'We couldn’t send your inquiry. Check your details and connection, then try again.',
            'error'
          );
        }
        resetTurnstile();
        button.textContent='Send inquiry';
        return;
      }

      successCode.textContent=data.caseNumber||'Received';
      success.hidden=false;
      form.hidden=true;
      showStatus('');
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_PAYLOAD);
      success.scrollIntoView({behavior:'smooth',block:'center'});
    }catch(error){
      console.error(error);
      showStatus('We couldn’t send your inquiry. Check your connection and try again.','error');
      resetTurnstile();
      button.textContent='Send inquiry';
    }
  });

  initTurnstile();
})();
