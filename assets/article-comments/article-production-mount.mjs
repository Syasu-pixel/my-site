import {isColumnCommentRelease,isColumnCommentPath} from './column-scope.mjs';
import { COMMENT_API_ORIGIN, makeArticleClient, mountArticleComments } from './article-client.mjs';

export const SITE_ORIGIN = 'https://denkicontrol.com';
export const ARTICLE_PATH = /^\/(?:en\/)?articles\/[a-z0-9-]+\.html$/;
const EXTENSIONLESS_ARTICLE_PATH = /^\/(?:en\/)?articles\/[a-z0-9-]+$/;
const readinessKeys = ['ready','release'];
const selectors = {
 slot: '[data-article-comments-slot]',
 template: 'template[data-article-comments-template]',
 mounted: '[data-comments]',
};
const inFlight = new WeakSet();

export async function attachProductionArticleComments({
 enabled = false, location = globalThis.location, doc = globalThis.document, allowedPaths, releaseSha,
 fetcher = globalThis.fetch, makeClient = makeArticleClient, mount = mountArticleComments,
 timeoutMs = 6000
} = {}) {
 const readerPath = location?.pathname;
 const path = typeof readerPath === 'string' && (EXTENSIONLESS_ARTICLE_PATH.test(readerPath)||isColumnCommentPath(readerPath+'.html'))
   ? readerPath + '.html' : readerPath;
 if (enabled !== true || location?.origin !== SITE_ORIGIN || typeof path !== 'string'
     || !/^[a-f0-9]{64}$/.test(releaseSha??'') || (!ARTICLE_PATH.test(path) && !isColumnCommentRelease(path,releaseSha)) || !(allowedPaths instanceof Set) || !allowedPaths.has(path)
     || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 10000) return null;
 const canonical = doc?.querySelectorAll('link[rel=canonical]');
 if (canonical?.length !== 1 || canonical[0].getAttribute('href') !== SITE_ORIGIN + path) return null;
 const lang=path.startsWith('/en/')?'en':'ja';
 if (doc.documentElement?.lang.toLowerCase() !== lang) return null;
 const slots = doc.querySelectorAll(selectors.slot);
 if (slots.length !== 1) return null;
 const slot = slots[0];
 const templates = slot.querySelectorAll(selectors.template);
 if (templates.length !== 1 || !slot.hidden || !slot.isConnected || slot.querySelector(selectors.mounted)
     || inFlight.has(slot) || templates[0].content.childElementCount !== 1) return null;
 const root = templates[0].content.firstElementChild.cloneNode(true);
 if (!root.matches(selectors.mounted)) return null;

 const endpoint = COMMENT_API_ORIGIN + '/api/article-comments/readiness?article=' + encodeURIComponent(path) + '&release=' + releaseSha;
 const current = () => slot.isConnected && slot.hidden && !slot.querySelector(selectors.mounted)
   && location.origin === SITE_ORIGIN && location.pathname === readerPath;
 async function checkReady(signal) {
  const response = await fetcher(endpoint, {
   method: 'GET', mode: 'cors', credentials: 'omit', cache: 'no-store', redirect: 'error',
   referrerPolicy: 'no-referrer', signal
  });
  if (response.status !== 200 || response.redirected || response.url !== endpoint ||
      !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) return false;
  const readiness = await response.json();
  return readiness !== null && typeof readiness === 'object' &&
      Object.keys(readiness).sort().join(',') === readinessKeys.join(',') &&
      readiness.ready === true && readiness.release === releaseSha && !signal.aborted;
 }
 const controller = new AbortController();
 const win = doc.defaultView;
 const abortBootstrap = () => controller.abort();
 win?.addEventListener('pagehide', abortBootstrap);
 let bootstrap = true;
 let timer;
 inFlight.add(slot);
 try {
  const work = async () => {
   if (!await checkReady(controller.signal) || !current()) return null;

   const client = makeClient({
    path, apiOrigin: COMMENT_API_ORIGIN, releaseSha,
    fetcher: (url, options) => fetcher(url, {
     ...options, referrerPolicy: 'no-referrer', ...(bootstrap ? { signal: controller.signal } : {})
    })
   });
   let first = await client.publicRows();
   if (!Array.isArray(first) || controller.signal.aborted || !current()) return null;
   const reused = { ...client, publicRows: () => {
    if (first === null) return client.publicRows();
    const rows = first; first = null; return Promise.resolve(rows);
   }};
   const ui = mount({ root, client: reused, doc, lang });
   await ui.refresh();
   if (controller.signal.aborted || !current()) return null;
   slot.append(root);
   let restored;
   win?.addEventListener('pagehide', () => {
    restored?.abort();
    slot.hidden = true;
   });
   win?.addEventListener('pageshow', async event => {
    if (event.persisted !== true) return;
    slot.hidden = true;
    restored?.abort();
    const pending = new AbortController();
    restored = pending;
    const deadline = setTimeout(() => pending.abort(), timeoutMs);
    try {
     const stillCurrent=()=>!pending.signal.aborted&&restored===pending&&slot.isConnected&&
       slot.querySelector(selectors.mounted)===root&&location.origin===SITE_ORIGIN&&location.pathname===readerPath;
     if(!await checkReady(pending.signal)||!stillCurrent())return;
     const source=makeClient({
       path,apiOrigin:COMMENT_API_ORIGIN,releaseSha,
       fetcher:(url,options)=>fetcher(url,{...options,referrerPolicy:'no-referrer',signal:pending.signal})
     });
     if(await ui.refresh({source,allow:stillCurrent})&&stillCurrent())slot.hidden=false;
    } catch {} finally { clearTimeout(deadline); }
   });
   slot.hidden = false;
   return ui;
  };
  const stop = new Promise(resolve => {
   timer = setTimeout(() => { controller.abort(); resolve(null); }, timeoutMs);
  });
  return await Promise.race([work(), stop]);
 } catch {
  return null;
 } finally {
  clearTimeout(timer);
  win?.removeEventListener('pagehide', abortBootstrap);
  bootstrap = false;
  controller.abort();
  inFlight.delete(slot);
 }
}

