import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { test, before, after } from 'node:test';
import { resolve } from 'node:path';

const root = resolve(process.env.REPO_NODE_MODULES_ROOT || '.');
const use = (file) => import(pathToFileURL(resolve(root,'node_modules',file)).href);
const require = createRequire(resolve(root,'package.json'));
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const { default: pixelmatch } = await use('pixelmatch/index.js');
const { capturePhaseStableFooter, shellContract } = await import(
  pathToFileURL(resolve(process.env.PHASE_HELPER || 'scripts/site-shell-phase.mjs')).href
);
let browser;
before(async () => {
  const executablePath = process.env.TEST_CHROMIUM_PATH;
  browser = await chromium.launch({ headless:true, args:['--disable-lcd-text'],
    ...(executablePath ? {executablePath} : {}) });
});
after(async () => { await browser?.close(); });

const fixture = (mainHeight, extra = '', aside = '<section class="rigid-card"><strong>Sticky controls</strong><p>Same sidebar throughout capture.</p></section>') =>
  `<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  html,body{margin:0;padding:0;scroll-behavior:auto}
  body{font:16px/1.3 Arial,sans-serif;background:#f8fbff;color:#223142}
  .article{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:24px;align-items:start;margin:0 auto 48px;width:calc(100% - 100px)}
  main{height:${mainHeight}px;padding-top:8px}
  aside{position:sticky;top:98px}
  .rigid-card{box-shadow:0 12px 30px rgba(15,23,42,.08);background:white;border-radius:12px;padding:16px}
  p{margin:0}
  footer{height:184.875px;padding:26px 0;border-top:1px solid #dbe7f3;text-align:center;background:#edf4fb}
  ${extra}</style><div class=article><main>Article body</main><aside>${aside}</aside></div>
  <footer class=site-footer><p>Unchanged footer text</p><p><a href="/policy/">Policy</a></p></footer>`;

async function collect(markup, verify, width = 1440) {
  const page = await browser.newPage({ viewport:{width,height:1000},deviceScaleFactor:1,locale:'ja-JP',reducedMotion:'reduce' });
  try {
    await page.setContent(markup);
    await page.evaluate(async () => {await document.fonts.ready;window.scrollTo(0,document.documentElement.scrollHeight);});
    const footer = page.locator('footer');
    const raw = await footer.screenshot({animations:'disabled'});
    const meta = await page.evaluate(() => {
      const rail=document.querySelector('aside'), foot=document.querySelector('footer'), f=foot.getBoundingClientRect();
      return {docY:f.y+scrollY, footerTop:f.top, railBottom:rail.getBoundingClientRect().bottom,
              railTop:rail.getBoundingClientRect().top, position:getComputedStyle(rail).position};
    });
    const before = await shellContract(page,'footer');
    const originalStyle=await page.locator('body').evaluate(e=>e.style.cssText);
    try {
      return await verify({page,meta,raw,before,capture:()=>capturePhaseStableFooter(page)});
    } finally {
      assert.equal(await page.locator('body').evaluate(e=>e.style.cssText),originalStyle,'temporary body change must be restored');
      assert.deepEqual(await shellContract(page,'footer'),before,'footer contract must be restored');
    }
  } finally {
    await page.close();
  }
}

function dimensions(buf) {
  const x=PNG.sync.read(buf);return [x.width,x.height];
}
function difference(a,b) {
  const x=PNG.sync.read(a),y=PNG.sync.read(b);
  assert.equal(x.width,y.width);assert.equal(x.height,y.height);
  return pixelmatch(x.data,y.data,null,x.width,x.height,{threshold:.1,includeAA:false});
}
async function captured({capture,raw,meta,before}) {
  const out=await capture();
  return {out,raw,meta,before};
}

test('stationary disjoint sticky subtree leaves identical actual phase images for two fractional footer origins',async () => {
  const a=await collect(fixture(7612.703125),captured);
  const b=await collect(fixture(9080.125),captured);
  for(const k of [a,b]) {
    assert.equal(k.meta.position,'sticky');
    assert.equal(k.meta.railTop,98,'fixture must actually enter the stationary sticky state');
    assert.ok(k.meta.footerTop-k.meta.railBottom>500);
    assert.ok(k.out.translationY>0&&k.out.translationY<1);
  }
  assert.notEqual(a.meta.docY%1,b.meta.docY%1);
  assert.notDeepEqual(dimensions(a.raw),dimensions(b.raw),'old raw route should have a genuine clip-size mismatch');
  assert.deepEqual(a.before,b.before);
  assert.deepEqual(a.out.contract,b.out.contract,'only stable proof, not transient positions, may enter comparable footer contract');
  assert.equal(difference(a.out.bytes,b.out.bytes),0);
});

test('sticky shadow with a border box clear of footer but paint reaching it remains ineligible',async () => {
  // display:contents intentionally avoids a short grid containing block
  // that would otherwise push the rail upward in phase with the footer.
  const near='.article{display:contents}main{margin-bottom:48px}aside{top:700px}footer{background:transparent}';
  const nearArticle = (css) => fixture(7612.703125,near+css).replace(/(<main>Article body<\/main>)(<aside>.*?<\/aside>)/,'$2$1');
  const plain=await collect(nearArticle('.rigid-card{box-shadow:none}'),({raw})=>raw);
  await collect(nearArticle('.rigid-card{box-shadow:0 52px 36px rgba(193,0,22,.95)}'),async ({capture,meta,raw})=>{
    assert.equal(meta.position,'sticky');
    assert.equal(meta.railTop,700,'nearby rail must truly be in the sticky state');
    assert.ok(meta.railBottom<meta.footerTop,'test must exercise paint and not just border overlap');
    assert.ok(difference(plain,raw)>0,'red sticky shadow must be observable in the raw footer capture');
    await assert.rejects(capture(),/Footer phase capture ineligible:/);
  });
});

test('unknown filter or text pseudo falls back, even on a far sticky element',async () => {
  for(const extra of ['aside{filter:blur(10px)}','aside::after{content:"unknown pseudo";position:absolute;top:710px;left:0}']){
    await collect(fixture(7612.703125,extra),async ({capture,meta})=>{
      assert.ok(meta.footerTop-meta.railBottom>500);
      await assert.rejects(capture(),/Footer phase capture ineligible:/);
    });
  }
});

test('a stationary box in the subpixel crop-rounding fringe is not assumed disjoint',async () => {
  const css='.article{display:contents}main{margin-bottom:48px}'
    +'aside{top:794.546875px;height:20px}.rigid-card{box-shadow:none;padding:0;height:20px;border-radius:0}'
    +'footer{background:transparent;border-top-color:transparent}';
  const render=(color)=>fixture(7612.703125,css+'.rigid-card{background:'+color+'}','<section class=rigid-card></section>')
    .replace(/(<main>Article body<\/main>)(<aside>.*?<\/aside>)/,'$2$1');
  const plain=await collect(render('transparent'),({raw})=>raw);
  await collect(render('#d80e26'),async ({capture,meta,raw})=>{
    const gap=meta.footerTop-meta.railBottom;
    assert.ok(gap>0&&gap<1,'must be outside ideal box but inside the rounded capture fringe: '+gap);
    assert.ok(difference(plain,raw)>0,'paint must really reach the raster-rounded capture fringe');
    await assert.rejects(capture(),/Footer phase capture ineligible:/);
  });
});

test('native CSS border-image outset cannot paint inside a footer despite a disjoint sticky border box',async () => {
  const near='.article{display:contents}main{margin-bottom:48px}aside{top:700px}footer{background:transparent}';
  const render=(css)=>fixture(7612.703125,near+'.rigid-card{box-shadow:none;border:1px solid transparent;'+css+'}').replace(/(<main>Article body<\/main>)(<aside>.*?<\/aside>)/,'$2$1');
  const plain=await collect(render(''),({raw})=>raw);
  await collect(render('border-image:linear-gradient(#da3050,#da3050) 1 / 52px / 64px'),async ({capture,meta,raw})=>{
    assert.equal(meta.railTop,700);
    assert.ok(meta.railBottom<meta.footerTop);
    assert.ok(difference(plain,raw)>0,'border-image has observable out-of-box footer paint');
    await assert.rejects(capture(),/Footer phase capture ineligible:/);
  });
});

test('unverified media and unenumerated custom shadow paint cannot enter the exemption',async () => {
  const img='<section class=rigid-card><img width=12 height=12 alt="" src="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E"></section>';
  const custom='<section class=rigid-card><sticky-ink>Custom visual</sticky-ink></section>'
    +'<script>customElements.define("sticky-ink",class extends HTMLElement{connectedCallback(){this.attachShadow({mode:"closed"}).innerHTML="<b>Custom shadow content</b>"}})</script>';
  for(const html of [img,custom])await collect(fixture(7612.703125,'',html),async ({capture,meta})=>{
    assert.equal(meta.railTop,98);
    assert.ok(meta.footerTop-meta.railBottom>500);
    await assert.rejects(capture(),/Footer phase capture ineligible:/);
  });
});

test('non-rigid sticky child cannot qualify just because the outer rail stayed still',async () => {
  await collect(fixture(7612.703125,'body[style*="padding-top"] .rigid-card{position:relative;top:2px}'),async ({capture,meta})=>{
    assert.equal(meta.railTop,98);
    await assert.rejects(capture(),/Footer phase capture ineligible:/);
  });
});

test('true footer color change still differs under identical geometry and unchanged pixel threshold',async () => {
  const a=await collect(fixture(7612.703125),captured);
  const b=await collect(fixture(9080.125,'footer{background:#ca2538}'),captured);
  assert.deepEqual(dimensions(a.out.bytes),dimensions(b.out.bytes));
  assert.ok(difference(a.out.bytes,b.out.bytes)>1000,'footer paint still reaches the actual comparator');
  assert.notDeepEqual(a.out.contract,b.out.contract,'computed footer colors must not disappear from shell contract');
});
