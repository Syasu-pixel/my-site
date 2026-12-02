import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { approvedFullPageTarget as target, approvedFullPageManifest as manifest, approvedFullPageGitInputs, inspectApprovedFullPage } from '../scripts/site-shell-approved-full-page.mjs';
const load=x=>JSON.parse(readFileSync(new URL(x,import.meta.url),'utf8'));
const make=()=>{
  const evidence=load('./site-shell-approved-full-page.fixture.json'), m=load('../'+manifest);
  const head={[target]:m.candidate.sourceBlob,...m.candidate.assets}, base={[target]:m.baseline.sourceBlob};
  const input={...evidence,readInputs:()=>({trusted:JSON.stringify(m),blob:(side,path)=>(side==='base'?base:head)[path]})};
  return {input,m,head,base};
};
test('accepts only the two observed expected full-page changes (actual #2034/#2071 image digests)',()=>{
  const {input}=make();
  const result=inspectApprovedFullPage(input);
  assert.equal(result.accepted,true,JSON.stringify(result));
  assert.deepEqual(result.approvedDifferences.map(x=>[x.device,x.pixels]),[['desktop',10193760],['mobile',3789240]]);
  assert.equal(input.results.filter(x=>x.pixels>0).length,2,'raw evidence is not silently removed');
});
const fail=[
  ['wrong current full PNG', x=>x.input.common.images[0].sha256='1'.repeat(64), /PNG/],
  ['wrong baseline full PNG', x=>x.input.baseline.images[1].sha256='1'.repeat(64), /PNG/],
  ['missing device full photograph', x=>x.input.common.images.pop(), /PNG/],
  ['duplicate device evidence', x=>x.input.common.images.push(x.input.common.images[0]), /PNG/],
  ['missing full diff', x=>x.input.results.find(x=>x.region==='full').pixels=0, /difference/],
  ['wrong device result', x=>x.input.results.find(x=>x.region==='full').device='tablet', /difference/],
  ['undeclared extra device in manifest', x=>x.m.candidate.fullPngSha256.tablet='1'.repeat(64), /device/],
  ['changed PC shell', x=>x.input.results.find(x=>x.region==='footer').pixels=1, /difference/],
  ['missing clear header', x=>x.input.results.splice(x.input.results.findIndex(o=>o.region==='header'),1), /shell evidence/],
  ['shell document contract diff', x=>x.input.contractDifferences.push({target}), /difference/],
  ['wrong cohort', x=>x.input.cohort='added', /scope/],
  ['wrong scope', x=>x.input.scope='pilot', /scope/],
  ['wrong baseline source commit', x=>x.input.baseline.sourceSha='1'.repeat(40), /provenance/],
  ['different complete target inventory', x=>x.input.common.targets.push('articles/other.html'), /scope/],
  ['wrong target in approved metadata', x=>x.m.target='articles/other.html', /approval/],
  ['other article full regression', x=>x.input.results.push({target:'articles/other.html',device:'mobile',region:'full',pixels:2}), /difference/],
  ['changed interaction', x=>x.input.interactionChanged=true, /interaction/],
  ['new console error', x=>x.input.newErrors.push({target}), /difference/],
  ['changed generated HTML', x=>x.input.common.htmlHashes[target]='1'.repeat(64), /HTML/],
  ['wrong baseline raw article blob', x=>x.base[target]='1'.repeat(40), /HTML/],
  ['wrong candidate raw article blob', x=>x.head[target]='1'.repeat(40), /HTML/],
  ['wrong candidate image object', x=>x.head[Object.keys(x.m.candidate.assets)[0]]='1'.repeat(40), /asset/],
  ['missing asset pin', x=>delete x.m.candidate.assets[Object.keys(x.m.candidate.assets)[0]], /asset/],
  ['obsolete current capture version', x=>x.input.common.environment.captureVersion=6, /environment/],
  ['invalid historic capture version', x=>x.m.environment.captureVersion=7, /environment/],
  ['environment drift', x=>x.input.common.environment.browser='999', /environment/],
  ['missing trusted declaration', x=>x.input.readInputs=()=>{throw Error('no base file')}, /trusted/],
];
for(const [name,mutate,reason] of fail)test(`rejects ${name}`,()=>{const x=make();mutate(x);const r=inspectApprovedFullPage(x.input);assert.equal(r.accepted,false);assert.match(r.reason,reason)});

test('only unchanged committed base metadata is read; head substitution or bootstrap cannot authorize itself',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'site-shell-acb-trust-'));
  const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  const commit=()=>{git('add','--all');git('commit','-qm','fixture');return git('rev-parse','HEAD')};
  try {
    git('init','-q');git('config','user.name','Audit Fixture'); git('config','user.email','audit@example.invalid');
    writeFileSync(join(cwd,'ordinary.txt'),'initial');const absentBase=commit();
    mkdirSync(dirname(join(cwd,manifest)),{recursive:true});
    writeFileSync(join(cwd,manifest),'{"approved":"old"}\n'); const pinnedBase=commit();
    writeFileSync(join(cwd,'ordinary.txt'),'approved article diff');const normalHead=commit();
    writeFileSync(join(cwd,manifest),'{"approved":"attacker working tree"}\n');
    const approve=(baseSha,headSha)=>approvedFullPageGitInputs({cwd,baseSha,headSha});
    assert.equal(approve(pinnedBase,normalHead).trusted,'{"approved":"old"}\n');
    assert.throws(()=>approve(absentBase,pinnedBase));
    const modified=commit();assert.throws(()=>approve(pinnedBase,modified),/Approval file changed/);
    rmSync(join(cwd,manifest)); const removed=commit();assert.throws(()=>approve(pinnedBase,removed));
  } finally {rmSync(cwd,{recursive:true,force:true});}
});

const {reviewedFooterRasterRegistry,inspectReviewedFooterRaster}=await import('../scripts/site-shell-reviewed-footer-raster.mjs');
function makeReviewedFooter(){
 const e=reviewedFooterRasterRegistry.transitions[0],side=old=>e.rows.map(r=>({target:r.target,device:r.device,region:r.region,
 geometry:{before:{rect:{x:0,y:old?r.oldY:r.newY,width:r.width,height:r.cssHeight}}},
 phase:{sha256:old?r.oldPNG:r.newPNG,method:'raw-only',eligibility:{reason:old?r.oldReason:r.newReason},contract:{identical:true}}}));
 const html=old=>Object.fromEntries(e.rows.map(r=>[r.target,old?r.oldSource:r.newSource]));
 return {cohort:'existing',contractDifferences:[],interactionChanged:false,newErrors:[],
  common:{environment:structuredClone(e.environment),images:side(false),htmlHashes:html(false)},
  baseline:{environment:structuredClone(e.environment),images:side(true),htmlHashes:html(true)},
  results:e.rows.map(r=>({target:r.target,device:r.device,region:r.region,width:r.width,height:Math.max(r.oldCrop[1],r.newCrop[1]),pixels:1}))};
}
test('accepts only the nine reviewed #2099 subpixel footer capture pairs',()=>{
 assert.equal(inspectReviewedFooterRaster(makeReviewedFooter()).accepted,true);
});
for(const [label,mutate] of Object.entries({
 'new image bytes':x=>x.common.images[0].phase.sha256='0'.repeat(64),
 'header change':x=>x.results[0].region='header',
 'additional difference':x=>x.results.push({...x.results[0],target:'articles/unreviewed.html'}),
 'unreviewed source':x=>x.common.htmlHashes[x.results[0].target]='0'.repeat(64),
 'at the exact one pixel limit':x=>x.common.images[0].geometry.before.rect.y=x.baseline.images[0].geometry.before.rect.y+1,
 'changed footer link':x=>x.common.images[0].phase.contract.href='/changed-contact/',
 'changed interactions':x=>x.interactionChanged=true,
 'changed layout contract':x=>x.common.images[0].phase.contract.changed=true,
 'shift larger than one pixel':x=>x.common.images[0].geometry.before.rect.y+=1,
 'different viewport':x=>x.common.environment.viewports.mobile.width=400,
 'page error':x=>x.newErrors.push({error:'new'}),
 'different method':x=>x.common.images[0].phase.method='phase-stable',
 'unexpected dimensions':x=>x.results[0].height+=1
}))test('does not accept reviewed footer with '+label,()=>{
 const input=makeReviewedFooter();mutate(input);
 assert.equal(inspectReviewedFooterRaster(input).accepted,false);
});
