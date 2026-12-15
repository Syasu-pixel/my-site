import test from 'node:test';
import assert from 'node:assert/strict';
import {launchShellCaptureBrowser} from '../scripts/site-shell-raster.mjs';
import {PNG} from 'pngjs';
import pixelmatch from 'pixelmatch';
import {mkdir,writeFile} from 'node:fs/promises';
import {capturePhaseStableFooter} from '../scripts/site-shell-phase.mjs';
const browser=await launchShellCaptureBrowser();
const html=(height,extra='')=>`<!doctype html><style>body{margin:0}main{height:${height}px}footer{padding:30px 20px;background:#f4f4f4;color:#333;font:17px/1.3 Arial;border-top:1px solid #ddd}p{margin:0 0 12px}a{color:#247} ${extra}</style><main></main><footer class="site-footer"><p>Footer contract 日本語の確認</p><a href="/profile/">About this site</a><p>Affiliate disclosure and policy</p></footer>`;
function pixels(a,b){a=PNG.sync.read(a);b=PNG.sync.read(b);if(a.width!==b.width||a.height!==b.height)return Infinity;return pixelmatch(a.data,b.data,null,a.width,a.height,{threshold:0.1,includeAA:false});}
for(const width of [390,1440]) test(`phase stabilization ${width}px keeps page-length-only changes and rejects real defects`,async()=>{
 const page=await browser.newPage({viewport:{width,height:1000},deviceScaleFactor:1});
 async function capture(height,css='',mutate){
   await page.setContent(html(height,css));await page.evaluate(()=>document.fonts.ready);
   if(mutate)await page.evaluate(mutate);
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   const raw=await page.locator('footer').screenshot();
   const stable=await capturePhaseStableFooter(page);
   return {raw,...stable};
 }
 const before=await capture(8219.8125),after=await capture(6809.5);
 await mkdir('.visual-phase-tests',{recursive:true});
 for(const [label,c] of [['before',before],['after',after]]){await writeFile(`.visual-phase-tests/${width}-${label}-raw.png`,c.raw);await writeFile(`.visual-phase-tests/${width}-${label}-stable.png`,c.bytes);}
 assert.deepEqual(after.contract,before.contract,'unmodified original contracts');
 assert.equal(pixels(before.bytes,after.bytes),0,'stable before/after pixels');
 assert.notEqual(pixels(before.raw,after.raw),0,'fixture exercises raw subpixel difference');
 for(const [name,css,mutate] of [
  ['color','footer{color:red}'],['position','footer p{position:relative;left:1px}'],
  ['spacing','footer{padding-top:31px}'],['clipping','footer{height:25px;overflow:hidden}'],
  ['overflow','footer p{width:2000px}'],['text','',()=>document.querySelector('p').textContent='Wrong text'],
  ['link','',()=>document.querySelector('a').href='/wrong/']
 ]){
   const changed=await capture(6809.5,css,mutate);
   assert.notDeepEqual(changed.contract,before.contract,`${name} contract must fail`);
   if(!['link','overflow'].includes(name))assert.notEqual(pixels(before.bytes,changed.bytes),0,`${name} image must fail`);
 }
 for(const [name,css,mutate] of [
  ['outside overlay','',()=>{const e=document.createElement('div');e.textContent='overlay';e.style.cssText='position:fixed;bottom:0;left:0;width:100%;height:80px;background:red;z-index:999';document.body.append(e)}],
  ['fixed descendant','footer p{position:fixed;bottom:0}'],
  ['existing transform','footer{transform:translateX(1px)}'],
  ['ancestor clip','body{clip-path:inset(1px)}'],
  ['ancestor filter','body{filter:opacity(.9)}'],
  ['ancestor transform','body{transform:translateX(1px)}'],
  ['margin collapse side effect','main{margin-top:20px}'],
  ['direct text overflow','',()=>{const e=document.createElement('div');e.textContent='overflow text';e.style.cssText='position:fixed;bottom:30px;left:0;width:1px;height:0;white-space:nowrap';document.body.append(e)}],
  ['relative z descendant','footer p{position:relative;z-index:10000}'],
  ['absolute pseudo','footer p::before{content:"x";position:absolute}'],
  ['pointerless overlay','',()=>{const e=document.createElement('div');e.style.cssText='position:fixed;bottom:0;left:0;width:100%;height:80px;background:red;pointer-events:none';document.body.append(e)}],
  ['unbounded pseudo','body::before{content:"x";position:absolute;top:6809px}'],
  ['nested negative context','aside{position:relative;z-index:-1}header{position:fixed;z-index:999;top:0}header::after{content:"x"}',()=>{const e=document.createElement('aside');e.innerHTML='<header>Header</header>';document.body.append(e)}]
 ]){
   await assert.rejects(capture(6809.5,css,mutate),undefined,name+' must fail closed');
 }
 const independentHeader=await capture(6809.5,'header{position:fixed;z-index:999;top:0;height:30px}header::after{content:"";position:absolute;width:7px;height:2px;right:-5px;bottom:-2px;transform:rotate(45deg)}',()=>{const e=document.createElement('header');e.textContent='Header';document.body.prepend(e)});
 assert.equal(pixels(before.bytes,independentHeader.bytes),0,'bounded external pseudo cannot reach footer paint');
 const weakCSS='main{margin-bottom:48px;box-shadow:0 12px 30px rgba(0,0,0,.8)}footer{background:transparent}body{background:white}';
 const weakA=await capture(6809.5,weakCSS),weakB=await capture(6809.5,weakCSS+'main{box-shadow:0 12px 30px rgba(255,0,0,.8)}');
 const weakReceipt={rawPixels:pixels(weakA.raw,weakB.raw),stablePixels:pixels(weakA.bytes,weakB.bytes),contractChanged:JSON.stringify(weakA.contract)!==JSON.stringify(weakB.contract)};
 for(const [label,c] of [['gray',weakA],['red',weakB]]){await writeFile(`.visual-phase-tests/${width}-weak-shadow-${label}-raw.png`,c.raw);await writeFile(`.visual-phase-tests/${width}-weak-shadow-${label}-stable.png`,c.bytes);}
 await writeFile(`.visual-phase-tests/${width}-weak-shadow.json`,JSON.stringify(weakReceipt,null,2));
 assert.ok(weakReceipt.contractChanged,'near-footer shadow color contract must preserve even weak paint changes');
 assert.ok(weakReceipt.rawPixels===0||weakReceipt.stablePixels>0||weakReceipt.contractChanged,'a real raw shadow difference must not escape both gates');
 const shadowCSS='main{margin-bottom:48px;box-shadow:0 48px 30px rgba(0,0,0,.8)}footer{background:transparent}body{background:white}';
 const shadowBefore=await capture(8219.8125,shadowCSS),shadowAfter=await capture(6809.5,shadowCSS);
 assert.equal(pixels(shadowBefore.bytes,shadowAfter.bytes),0,'flow shadow remains in equal comparison images');
 assert.ok(shadowAfter.eligibility.flowShadows.length,'shadow guard must record its proof scope');
 const coloredShadow=await capture(6809.5,shadowCSS+'main{box-shadow:0 48px 30px rgba(255,0,0,.8)}');
 for(const [label,c] of [['gray',shadowAfter],['red',coloredShadow]]){await writeFile(`.visual-phase-tests/${width}-visible-shadow-${label}-raw.png`,c.raw);await writeFile(`.visual-phase-tests/${width}-visible-shadow-${label}-stable.png`,c.bytes);}
 assert.notEqual(pixels(shadowAfter.raw,coloredShadow.raw),0,'negative fixture must have a visible same-height raw color difference');
 assert.notEqual(pixels(shadowAfter.bytes,coloredShadow.bytes),0,'visible shadow paint must not be masked');
 await assert.rejects(capture(6809.5,'',()=>{
   const e=document.createElement('div');e.style.cssText='position:sticky;top:780px;height:20px;box-shadow:0 48px 30px rgba(0,0,0,.8)';document.body.insertBefore(e,document.querySelector('main'));
 }),/normal flow did not move by exact dy/,'nontracking sticky must be rejected by the translation proof');
 await page.close();
});

// A real native generated arrow no longer forces comparisons to mix raw and
// normalized captures. Keep all existing disqualifiers and pixel thresholds.
test('native generated text arrow must prove disjoint paint at both footer phases',async()=>{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 try{
  const arrow='.flow-card{position:relative;height:140px}.flow-card::after{content:"→";position:absolute;right:-10px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:50%;background:#dbeafe;color:#1d4ed8;font-size:12px;display:flex;align-items:center;justify-content:center;font-weight:900}';
  async function capture(height,extra='',withArrow=true){
   await page.setContent(html(height,arrow+extra).replace('<main></main>',withArrow?'<main><div class="flow-card">Explanation</div></main>':'<main></main>'));
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   return capturePhaseStableFooter(page);
  }
  const withArrow=await capture(8219.8125),without=await capture(6809.5,'',false);
  assert.equal(withArrow.eligibility.boundedTextPseudos.length,1);
  assert.equal(withArrow.eligibility.after.boundedTextPseudos.length,1);
  assert.deepEqual(withArrow.contract,without.contract);
  assert.equal(pixels(withArrow.bytes,without.bytes),0);
  for(const extra of ['footer{background:red}','footer{padding-top:34px}','footer p{position:relative;left:4px}']){
   const changed=await capture(6809.5,extra,false);
   assert.notDeepEqual(withArrow.contract,changed.contract);
   assert.ok(pixels(withArrow.bytes,changed.bytes)>0);
  }
  for(const extra of ['.flow-card::after{top:8200px}','.flow-card::after{text-shadow:0 8000px 5px red}','.flow-card::after{content:"other unbounded text"}','.flow-card{position:sticky;top:0}','.flow-card::after{transform:scale(100)}','.flow-card::after{font-size:1000px}']){
   await assert.rejects(capture(8219.8125,extra),/ineligible/,extra);
  }
 }finally{await page.close();}
});

test('clipped SVG strokes are proven outside both capture phases',async()=>{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000},deviceScaleFactor:1});
  const plain='<main></main>';
  const make=(mode)=>'<main><svg width="76" height="48" viewBox="0 0 76 48" style="display:block;overflow:'+mode+'" stroke="black"><path d="M8 7L69 35" stroke-width="32"/><g transform="translate(4 4)"><circle cx="20" cy="20" r="5"/></g></svg></main>';
  async function capture(height,svg='',css=''){
   await page.setContent(html(height,css).replace(plain,svg||plain));
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   return capturePhaseStableFooter(page);
  }
  try{
   const before=await capture(8219.8125),clipped=await capture(6809.5,make('hidden'));
   assert.equal(clipped.eligibility.boundedSvgViewports,1);
   assert.equal(clipped.eligibility.after.boundedSvgViewports,1);
   assert.deepEqual(clipped.contract,before.contract);
   assert.equal(pixels(clipped.bytes,before.bytes),0);
   const wrong=await capture(6809.5,make('hidden'),'footer{color:red}');
   assert.notDeepEqual(wrong.contract,before.contract);
   assert.ok(pixels(wrong.bytes,before.bytes)>0);
   for(const [name,svg,css] of [
    ['unclipped',make('visible'),''],
    ['expanded clip',make('clip'),'svg{overflow-clip-margin:content-box 150px}'],
    ['clip touches capture',make('hidden'),'main{display:flex;align-items:flex-end}svg{transform:none;position:relative;top:1px}'],
    ['positioned escape',make('hidden'),'svg{position:fixed;top:0}'],
    ['transformed ancestor',make('hidden'),'main{transform:translateY(1px)}'],
    ['SVG filter',make('hidden'),'svg{filter:drop-shadow(0 40px 30px red)}'],
    ['foreign paint',make('hidden').replace('</svg>','<foreignObject width="10" height="10"><div>outside box</div></foreignObject></svg>'),''],
   ])await assert.rejects(capture(6809.5,svg,css),/ineligible/,name);
  }finally{await page.close();}
 }
});

test.after(()=>browser.close());

// Exercise the real process exit gate, not just helper comparisons. A negative
// case must make the actual baseline/compare CLI exit non-zero.
test('complete visual audit rejects defects and preserves the positive control',async()=>{
 const {mkdtemp,cp}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join,resolve}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const {rmSync,readFileSync}=await import('node:fs');
 const dir=await mkdtemp(join(tmpdir(),'shell-phase-gate-'));
 const base=join(dir,'base'),head=join(dir,'head'),out=join(dir,'evidence');
 const env={...process.env,BASE_SHA:'a'.repeat(40),HEAD_SHA:'b'.repeat(40)};
 const config={baselineCommit:env.BASE_SHA,articleCount:1,representatives:[],viewports:{desktop:{width:1440,height:1000},mobile:{width:390,height:1000}}};
 for(const root of [base,head]){
  await mkdir(join(root,'articles'),{recursive:true});await mkdir(join(root,'en/articles'),{recursive:true});await mkdir(join(root,'.github'),{recursive:true});
  await writeFile(join(root,'.github/site-shell-visual.json'),JSON.stringify(config));
 }
 const fixture=(height,css='',replace)=>{let s=html(height,css).replace('<main>','<header class="site-header"><a href="/">Home</a></header><main>');return replace?replace(s):s;};
 const contractCSS='footer{--contract-a:alpha;--contract-b:beta}';
 await writeFile(join(base,'articles/fixture.html'),fixture(8219.8125,contractCSS));
 const run=(phase,root,evidenceOut=out)=>{
   if(phase==='compare')rmSync(join(evidenceOut,'report.json'),{force:true});
   const result=spawnSync(process.execPath,[resolve('scripts/site-shell-visual.mjs'),`--phase=${phase}`,`--root=${root}`,`--out=${evidenceOut}`],{env,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
   if(phase==='compare')try{const r=JSON.parse(readFileSync(join(evidenceOut,'report.json'),'utf8'));result.audit={differences:r.differences,contractDifferences:r.contractDifferences,interactionChanged:r.interactionChanged,newErrors:r.newErrors,changedImages:r.results.filter(x=>x.pixels>0),footers:r.images.filter(x=>x.region==='footer').map(x=>({device:x.device,method:x.phase.method,eligibility:x.phase.eligibility}))};}catch{}
   return result;
 };
 const initial=run('baseline',base);assert.equal(initial.status,0,initial.stderr+initial.stdout);
 const manifest=JSON.parse(readFileSync(join(out,'baseline.json'),'utf8'));
 assert.equal(manifest.environment.captureVersion,7);
 assert.equal(manifest.environment.textRasterization,'grayscale-lcd-disabled');
 assert.equal(manifest.environment.pixelThreshold,0.1);
 assert.equal(manifest.environment.includeAntialiasing,false);
 const wrongMode=join(dir,'wrong-mode');
 await cp(out,wrongMode,{recursive:true});
 // A genuine baseline from a previous/different browser mode is not reusable.
 await writeFile(join(wrongMode,'baseline.json'),JSON.stringify({...manifest,environment:{...manifest.environment,textRasterization:'default'}}));
 await writeFile(join(head,'articles/fixture.html'),fixture(6809.5,contractCSS));
 const stale=run('compare',head,wrongMode);
 assert.equal(stale.status,1,stale.stderr+stale.stdout);
 assert.match(stale.stderr,/Baseline\/candidate environments differ/);
 assert.equal(stale.audit,undefined,'a rejected baseline must not produce comparison evidence');
 const receipts=[{name:'mixed raster mode baseline rejected',status:stale.status,stderr:stale.stderr}];
 for(const [name,css,replace] of [
  ['positive',''],['font-size','footer{font-size:21px}'],['font-weight','footer{font-weight:900}'],
  ['color','footer{color:red}'],['position','footer p{position:relative;left:1px}'],
  ['overflow','footer p{width:2000px}'],['clip','footer{height:25px;overflow:hidden}'],
  ['text','',s=>s.replace('Footer contract','Wrong contract')],['link','',s=>s.replace('href="/profile/"','href="/wrong/"')],
  ['outside spacing','main{margin-bottom:1px}'],['ancestor clip','body{clip-path:inset(0 0 50px)}'],
  ['external text','',s=>s+'<div style="position:fixed;bottom:50px;left:0;width:1px;height:0;white-space:nowrap">VISIBLE OVERFLOW</div>'],
  ['overlay','',s=>s+'<div style="position:fixed;bottom:0;left:0;width:100%;height:80px;background:red;pointer-events:none"></div>'],
  ['capture style side effect','body[style] footer{color:blue}']
 ]){
   await writeFile(join(head,'articles/fixture.html'),fixture(6809.5,contractCSS+css,replace));
   const result=run('compare',head);receipts.push({name,status:result.status,signal:result.signal,audit:result.audit,stdout:result.stdout,stderr:result.stderr});
   await mkdir('.visual-phase-tests',{recursive:true});await writeFile('.visual-phase-tests/cli-results.json',JSON.stringify(receipts,null,2));
   await cp(out,'.visual-phase-tests/cases/'+name.replace(/[^a-z0-9]+/gi,'-'),{recursive:true});
   assert.ok(result.audit,name+' must produce an actual comparison report');
   if(name==='positive')assert.equal(result.status,0,result.stderr+result.stdout);
   else assert.ok(Number.isInteger(result.status)&&result.status!==0,`${name} must fail the real CLI gate: ${result.stdout}`);
 }
 // Mutate only copied contract receipts: all screenshots and the live
 // candidate stay unchanged so these cases isolate structural equality.
 const contractOut=join(dir,'exact-contract');
 for(const [name,change,want] of [
   ['css map key order',contract=>{const node=contract.nodes[0];node.style=Object.fromEntries(Object.entries(node.style).reverse());},0],
   ['css map changed value',contract=>{contract.nodes[0].style.display='none';},1],
   ['css map new key',contract=>{contract.nodes[0].style['--contract-extra']='new';},1],
   ['ordered contract nodes',contract=>{contract.nodes.reverse();},1]
 ]){
   await cp(out,contractOut,{recursive:true});
   const original=JSON.parse(readFileSync(join(contractOut,'baseline.json'),'utf8'));
   let count=0;
   for(const image of original.images.filter(x=>x.region==='footer')){
     const contract=image.phase.contract;
     const style=contract.nodes[0].style;
     assert.ok(contract.nodes.length>1 && Object.keys(style).length>1);
     assert.ok(Object.hasOwn(style,'display') && style.display!=='none');
     assert.ok(!Object.hasOwn(style,'--contract-extra'));
     const before=JSON.stringify(contract);
     change(contract);
     assert.notEqual(JSON.stringify(contract),before,name+' must actually mutate the receipt');
     count++;
   }
   assert.equal(count,2);
   await writeFile(join(contractOut,'baseline.json'),JSON.stringify(original));
   await writeFile(join(head,'articles/fixture.html'),fixture(6809.5,contractCSS));
   const result=run('compare',head,contractOut);
   assert.ok(result.audit,name+' must produce a comparison report');
   assert.equal(result.status,want,name+': '+result.stderr+result.stdout);
   assert.equal(result.audit.contractDifferences.length,want?2:0);
   assert.equal(result.audit.differences,0,name+' must not change raster comparisons');
   assert.equal(result.audit.interactionChanged,false);
   assert.deepEqual(result.audit.newErrors,[]);
   receipts.push({name,status:result.status,audit:result.audit});
 }
 await writeFile('.visual-phase-tests/cli-results.json',JSON.stringify(receipts,null,2));
 // An ancestor-only paint regression must remain visible even when adding a
 // style attribute for capture would otherwise make both versions white.
 const paintOut=join(dir,'ancestor-paint');
 const paintCSS='footer{background:transparent}header{background:white}body[style]{background:white}';
 await writeFile(join(base,'articles/fixture.html'),fixture(8219.8125,paintCSS+'body{background:black}'));
 await writeFile(join(head,'articles/fixture.html'),fixture(6809.5,paintCSS+'body{background:red}'));
 const paintBase=run('baseline',base,paintOut);assert.equal(paintBase.status,0,paintBase.stderr+paintBase.stdout);
 const paintHead=run('compare',head,paintOut);
 receipts.push({name:'ancestor-only paint hidden by capture attribute',status:paintHead.status,audit:paintHead.audit,stdout:paintHead.stdout,stderr:paintHead.stderr});
 await writeFile('.visual-phase-tests/cli-results.json',JSON.stringify(receipts,null,2));
 assert.ok(paintHead.audit,'ancestor-paint counterexample must produce comparison report');
 assert.ok(Number.isInteger(paintHead.status)&&paintHead.status!==0,'ancestor paint regression must fail real CLI');
 await cp(paintOut,'.visual-phase-tests/ancestor-paint-evidence',{recursive:true});
 const shadowOut=join(dir,'flow-shadow');
 const shadowCSS='main{margin-bottom:48px;box-shadow:0 48px 30px rgba(0,0,0,.8)}footer{background:transparent}body{background:white}';
 await writeFile(join(base,'articles/fixture.html'),fixture(8219.8125,shadowCSS));
 const shadowBase=run('baseline',base,shadowOut);assert.equal(shadowBase.status,0,shadowBase.stderr+shadowBase.stdout);
 for(const [name,change] of [['shadow positive',''],['shadow color','main{box-shadow:0 48px 30px rgba(255,0,0,.8)}'],['shadow radius','main{border-radius:24px}'],['shadow width','main{width:calc(100% - 4px)}'],['shadow horizontal position','main{position:relative;left:2px}'],['shadow position','main{position:relative;top:1px}'],['shadow real overlap','main{margin-bottom:-10px}']]){
   await writeFile(join(head,'articles/fixture.html'),fixture(6809.5,shadowCSS+change));
   const result=run('compare',head,shadowOut);receipts.push({name,status:result.status,audit:result.audit,stdout:result.stdout,stderr:result.stderr});
   await writeFile('.visual-phase-tests/cli-results.json',JSON.stringify(receipts,null,2));
   await cp(shadowOut,'.visual-phase-tests/cases/'+name.replace(/[^a-z0-9]+/gi,'-'),{recursive:true});
   assert.ok(result.audit,name+' must produce an actual comparison report');
   if(name==='shadow positive')assert.equal(result.status,0,result.stderr+result.stdout);
   else assert.ok(Number.isInteger(result.status)&&result.status!==0,name+' must fail real CLI');
 }
 await cp(shadowOut,'.visual-phase-tests/flow-shadow-evidence',{recursive:true});
 const stickyOut=join(dir,'nontracking-sticky');
 const stickyMarkup='<div style="position:sticky;top:780px;height:20px;box-shadow:0 48px 30px rgba(0,0,0,.8)"></div><main>';
 await writeFile(join(base,'articles/fixture.html'),fixture(8219.8125).replace('<main>',stickyMarkup));
 await writeFile(join(head,'articles/fixture.html'),fixture(6809.5).replace('<main>',stickyMarkup));
 const stickyBase=run('baseline',base,stickyOut);assert.equal(stickyBase.status,0,stickyBase.stderr+stickyBase.stdout);
 const stickyHead=run('compare',head,stickyOut);
 const {readFile}=await import('node:fs/promises');
 const stickyReport=JSON.parse(await readFile(join(stickyOut,'report.json'),'utf8'));
 const stickyFooters=stickyReport.images.filter(x=>x.region==='footer');
 assert.equal(stickyFooters.length,2);
 assert.ok(stickyHead.audit,'sticky fallback must produce a comparison report');
 assert.ok(stickyReport.differences>0,'raw fallback must retain the fixture subpixel difference');
 assert.ok(Number.isInteger(stickyHead.status)&&stickyHead.status!==0,'raw fallback differences must fail the actual CLI');
 for(const image of stickyFooters){assert.equal(image.phase.method,'raw-only');assert.match(image.phase.eligibility.reason,/normal flow did not move by exact dy/);}
 receipts.push({name:'nontracking sticky preserves raw comparison',status:stickyHead.status,methods:stickyFooters.map(x=>({device:x.device,method:x.phase.method,reason:x.phase.eligibility.reason})),audit:stickyHead.audit,stdout:stickyHead.stdout,stderr:stickyHead.stderr});
 await writeFile('.visual-phase-tests/cli-results.json',JSON.stringify(receipts,null,2));
 await cp(stickyOut,'.visual-phase-tests/nontracking-sticky-evidence',{recursive:true});
 await cp(out,'.visual-phase-tests/cli-evidence',{recursive:true});
});
