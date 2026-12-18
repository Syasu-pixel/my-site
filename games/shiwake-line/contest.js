// Same queue and scoring functions on the server and in play. Store only results.
import {createShift,sort,advance,DURATION} from './shift.js';
export function challenge(seed){
  let x=seed;
  return createShift(false,()=>{
    x=(Math.imul(1664525,x)+1013904223)>>>0;
    return x/4294967296;
  });
}
export function verify(seed,events){
  if(!Array.isArray(events)||!events.length||events.length>1200)return null;
  const run=challenge(seed);
  let prev=0;
  for(const [i,event] of events.entries()){
    if(!Array.isArray(event)||event.length!==2)return null;
    const [t,lane]=event;
    if(i>=20 && t-events[i-20][0]<1000)return null;
    if(!Number.isFinite(t)||t<prev||t>=DURATION||!sort(run,lane,t))return null;
    prev=t;
  }
  if(events[0][0]!==0||!run.hits)return null;
  advance(run,DURATION);
  return {score:run.score,boxes:run.hits,combo:run.top};
}
export const validNickname=value=>typeof value==='string'&&/^[\p{L}\p{N}_ー・-]{1,10}$/u.test(value);
export function addResult(records,entry){
  return [...records,entry].sort((a,b)=>b.score-a.score||b.combo-a.combo||a.stamp-b.stamp).slice(0,10);
}
