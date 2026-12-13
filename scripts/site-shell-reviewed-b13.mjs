import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const manifestPath = '.github/site-shells/reviewed-en-b13.json';
const key = x => [x.target,x.device,x.region].join('|');
const ordered = x => Array.isArray(x) ? x.map(ordered) : x && typeof x === 'object' ?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])) : x;
const json = x => JSON.stringify(ordered(x));
const same = (a,b) => json(a) === json(b);
const digest = x => createHash('sha256').update(json(x)).digest('hex');
const sha = (x,n=64) => typeof x==='string' && x.length===n && /^[a-f0-9]+$/.test(x);
const indexed = a => {
  const m = new Map(a.map(x=>[key(x),x]));
  if(m.size!==a.length) throw Error('duplicate case');
  return m;
};
const distinctSorted = a => [...new Set(a)].sort();
const target = 'en/articles/air-breaker-basic.html';
const five = [target,'en/articles/dc24v-power-troubleshooting-basic.html','en/articles/fuse-holder-basic.html','en/articles/motor-breaker-basic.html','en/articles/ssr-basic.html'];

export function computeEvidence({common,baseline,results,rawResults,contractDifferences}) {
  const prior=indexed(baseline.images),next=indexed(common.images),comp=indexed(results),raw=indexed(rawResults);
  if(!same([...prior.keys()].sort(),[...next.keys()].sort())||!same([...prior.keys()].sort(),[...comp.keys()].sort())) throw Error('incomplete compare scope');
  const footer=[...indexed(contractDifferences).keys()].sort();
  const full=[target+'|desktop|full',target+'|mobile|full'];
  if(!same(footer,five.map(p=>p+'|desktop|footer').sort())) throw Error('out-of-scope footer change');
  const expectedDiffs=distinctSorted([...footer.filter(k=>comp.get(k)?.pixels>0),...full]);
  const observedDiffs=[...comp].filter(([,x])=>x.pixels>0).map(([k])=>k).sort();
  if(!same(expectedDiffs,observedDiffs)||full.some(k=>!(comp.get(k)?.pixels>0))) throw Error('out-of-scope pixel change');
  const caseInfo=(k,footerCase)=>{
    const before=prior.get(k),after=next.get(k),r=comp.get(k);
    const {target:p}=r;
    const input=[before.sha256,after.sha256,baseline.htmlHashes[p],common.htmlHashes[p]];
    const raster=[r.pixels,r.exactPixels,r.width,r.height];
    if(!input.every(x=>sha(x))||!raster.every(x=>Number.isSafeInteger(x)&&x>=0)) throw Error('invalid compare input');
    if(!footerCase)return [k,input,raster];
    const f=before.phase,g=after.phase;
    const a=before.geometry.before.rect,b=after.geometry.before.rect;
    const core=({flowShadows,...other})=>other;
    if(!['x','width','height'].every(i=>a[i]===b[i])||Math.abs(a.y-b.y)>=1||
      !same(core(f.contract),core(g.contract))) throw Error('footer geometry or core shell differs');
    const rawRow=raw.get(k);
    return [k,input,raster,a,b,f.sha256,g.sha256,f.method,g.method,f.contract,g.contract,f.eligibility,g.eligibility,rawRow.pixels,rawRow.exactPixels];
  };
  return {targetsDigest:digest(common.targets),captureCount:comp.size,footerDigest:digest(footer.map(k=>caseInfo(k,true))),fullPageDigest:digest(full.map(k=>caseInfo(k,false)))};
}

export function inspectReviewedB13({cohort,scope,common,baseline,results,rawResults,contractDifferences,interactionChanged,newErrors,cwd,
   git=(args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']})}) {
  const reject=reason=>({accepted:false,reason});
  // Everything other than the pre-existing strict pathways and these seven
  // precise approved captures remains a hard failure. The candidate cannot
  // add or alter its own reference, and may not change this checker.
  if(cohort!=='existing'||scope!=='all'||baseline.baselineOrigin!=='immutable-main'||
    !sha(common.baseSha,40)||!sha(common.headSha,40)||common.baseSha===common.headSha||
    baseline.sourceSha!==common.baseSha||baseline.baseSha!==common.baseSha||
    baseline.headSha!==common.headSha||common.sourceSha!==common.headSha||
    !same(baseline.targets,common.targets)||interactionChanged!==false||newErrors.length!==0)
    return reject('invalid comparison provenance or scope');
  if(!results.some(x=>x.target===target&&x.region==='full'&&x.pixels>0))return reject('not the reviewed English release');
  try{
    const trusted=git(['show',common.baseSha+':'+manifestPath]);
    if(trusted!==git(['show',common.headSha+':'+manifestPath]))return reject('candidate approval differs from immutable main');
    const pins=JSON.parse(trusted);
    const scopePaths=pins.source.map(x=>x.path).sort();
    if(pins.version!==1||pins.cohort!=='english-b13'||!Number.isSafeInteger(pins.artifactId)||
      pins.source.length!==27||distinctSorted(scopePaths).length!==27||
      pins.source.filter(x=>x.status==='added'&&x.path.startsWith('assets/images/')&&x.path.endsWith('.webp')).length!==13||
      five.some(path=>!scopePaths.includes(path))||
      !same(common.environment,pins.environment)||!same(baseline.environment,pins.environment))
      return reject('invalid immutable release reference');
    const diff=git(['diff','--no-renames','--name-status','-z',common.baseSha,common.headSha,'--']).split('\0').filter(Boolean);
    const expectedStatus={added:'A',modified:'M'};
    const actual=[];
    for(let i=0;i<diff.length;i+=2) actual.push([diff[i+1],diff[i]]);
    const desired=pins.source.map(x=>[x.path,expectedStatus[x.status]]);
    const sort=(x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0;
    if(!same(actual.sort(sort),desired.sort(sort)))return reject('unapproved Git path or edit');
    const blob=(side,path)=>git(['rev-parse','--verify',side+':'+path]).trim();
    for(const x of pins.source){
      if(!sha(x.sha,40)||blob(common.headSha,x.path)!==x.sha||
        (x.status==='modified'&&(!sha(x.base,40)||blob(common.baseSha,x.path)!==x.base)))
        return reject('approved content bytes differ');
    }
    const evidence=computeEvidence({common,baseline,results,rawResults,contractDifferences});
    if(!same(evidence,pins.evidence))return reject('approved render evidence differs');
    return {accepted:true,reference:pins.artifactId};
  }catch{return reject('exact independent evidence absent or invalid');}
}
