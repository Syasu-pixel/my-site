// Owner-only review rules; production must award against authenticated server-side evidence.
export const thresholds=Object.freeze({shelf:[3,10,30],watcher:[2,5,10],debut:[1,10,30]});
export const levels=Object.freeze(['shelf','watcher','debut']);
export const badgeFamilies=Object.freeze(['shelf','watcher','debut','master','rush','founder']);
export function tierFor(id,count){return thresholds[id]?.filter(n=>Number.isFinite(count)&&count>=n).length||0}
export function bestTiers(old,counts){return Object.fromEntries(levels.map(id=>[id,Math.max(Math.min(3,Math.max(0,Number(old?.[id])||0)),tierFor(id,counts[id]))]))}
export function canonicalPins(ids){return [...new Set(ids.map(id=>({archive:'shelf',suite:'watcher'})[id]||id))].filter(id=>badgeFamilies.includes(id)).slice(0,3)}
