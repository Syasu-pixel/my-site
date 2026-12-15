import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const changes=JSON.parse(readFileSync(new URL('./ranking-policy.json',import.meta.url),'utf8'));
const hash=html=>createHash('sha256').update(html).digest('hex');

export function rankingTransition(path,before,after){
  const p=changes[path];
  return !!p && hash(before)===p.before && hash(after)===p.after;
}

// Reconstruct the accepted page for the existing checks. Both the source
// and generated versions must contain the two reviewed insertions exactly once.
export function beforeRankingPolicy(path,html,source=false){
  if(!Object.hasOwn(changes,path))return html;
  const change=changes[path];
  if(source)assert.equal(hash(html),change.after,'Ranking notice source changed: '+path);
  for(const [addition,anchor] of [[change.section,'<section class="policy-card" id="ads">'],[change.item,'<li><a href="#ads">']]){
    assert.equal(html.split(addition+anchor).length,2,'Expected one reviewed ranking notice before '+anchor);
    html=html.replace(addition+anchor,anchor);
  }
  if(source)assert.equal(hash(html),change.before,'Unexpected change outside the ranking notice: '+path);
  return html;
}
