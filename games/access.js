// All game launchers share this file. No permits or player data in persistent storage.
(() => {
  const services = {
    'shiwake-line':'denki-shiwake-line', 'volt-rush':'denki-volt-rush',
    'circuit-rush':'denko-workshop-online', 'ponkotsu-robo':'denki-shiwake-line',
    'factory-tycoon':'denki-shiwake-line', 'midnight-factory':'denki-shiwake-line',
    'denko-biyori':'denki-shiwake-line'
  };
  const preview = /^(?:[a-z0-9-]+\.)?denkicontrol-preview\.pages\.dev$/.test(location.hostname) ||
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let game, ready = false, permit, refreshAt = 0, pending;
  const automatic = () => navigator.webdriver === true ||
    /\b(?:Claude-Agent|Google-Agent|ChatGPT-User|Claude-User|GPTBot|ClaudeBot|HeadlessChrome)\b/i.test(navigator.userAgent);
  const english = () => document.documentElement.lang === 'en';
  function challenge(sitekey) {
    return new Promise((resolve,reject) => {
      const slot = document.createElement('div');
      slot.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2147483647';
      document.body.appendChild(slot);
      let widget, done = false;
      const timer = setTimeout(() => finish(), 90000);
      function finish(value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (widget !== undefined) window.turnstile.remove(widget);
        slot.remove();
        if (value) resolve(value);
        else reject(Error('unavailable'));
      }
      function render() {
        if (done) return;
        try {
          widget = window.turnstile.render(slot,{
            sitekey, action:'arcade_'+game, appearance:'interaction-only',
            language:english() ? 'en' : 'ja', retry:'never',
            callback:finish, 'error-callback':() => finish(),
            'expired-callback':() => finish(), 'timeout-callback':() => finish()
          });
        } catch { finish(); }
      }
      if (window.turnstile) return render();
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = render;
      script.onerror = () => finish();
      document.head.appendChild(script);
    });
  }
  async function request(proof) {
    const url = 'https://'+services[game]+'.hushed-ridge-8788.chatgpt.site/api/arcade';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),12000);
    try {
      const r = await fetch(url,{
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
        body:JSON.stringify({game,proof}), signal:controller.signal
      });
      const data = await r.json();
      if (r.status === 403 && data.error === 'automation') throw Error('automation');
      if (!r.ok) throw Error('unavailable');
      return data;
    } finally { clearTimeout(timer); }
  }
  async function verify() {
    const {sitekey} = await request();
    if (!sitekey) throw Error('unavailable');
    const result = await request(await challenge(sitekey));
    if (!result.permit || !(result.ttl > 60)) throw Error('unavailable');
    permit = result.permit;
    refreshAt = performance.now() + (result.ttl-60)*1000;
    return permit;
  }
  async function ticket() {
    if (automatic()) throw Error('automation');
    if (!game || preview) throw Error('offline');
    if (permit && performance.now() < refreshAt) return permit;
    if (!pending) pending = verify().finally(() => {pending = null;});
    return pending;
  }
  async function launch(name,area,start) {
    if (game || !Object.hasOwn(services,name)) return;
    game = name;
    try {
      if (automatic()) throw Error('automation');
      // Review builds have local play only. Public services also enforce Origin.
      if (!preview) await ticket();
    } catch (e) {
      const denied = e.message === 'automation';
      const status = document.createElement('p');
      status.setAttribute('role','alert');
      status.style.cssText = 'position:absolute;inset:0;margin:0;display:grid;place-content:center;gap:1em;padding:1em;text-align:center;color:white;background:#101f34;z-index:100';
      status.textContent = denied
        ? (english() ? 'Human play only. Automated play is prohibited.' : 'このゲームは人によるプレイ専用です。自動操作はできません。')
        : (english() ? 'Unable to verify the connection. Please try again.' : '接続を確認できませんでした。もう一度お試しください。');
      if (!denied) {
        const retry = document.createElement('button');
        retry.textContent = english() ? 'Retry' : '再試行';
        retry.onclick = () => location.reload();
        status.appendChild(retry);
      }
      area.replaceChildren(status);
      return;
    }
    ready = true;
    start();
  }
  window.arcadeAccess = Object.freeze({launch, ticket, preview, active:name => ready && game === name});
})();
