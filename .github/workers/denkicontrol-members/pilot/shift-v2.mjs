// Frozen combo rules, games/shiwake-line at 3c35dc81d763fd86b293e15f7a47b6b647214321.
// Pure state transitions. Times are measured on the active game clock in milliseconds.
export const DURATION=60000, PRACTICE_GOAL=12, CHARGE=10, FEVER=5000, RECOVERY=480;
// Award the new rate on the milestone shipment itself, including during Fever.
export const COMBO_STEP=5;
export const comboMultiplier=combo=>1+Math.floor(combo/COMBO_STEP)*.5;
export const shipmentPoints=(combo,fever)=>100*comboMultiplier(combo)*(fever?2:1);
export const ranks=[0,2500,5000,9000,14000,20000];
export function createShift(practice=false,random=Math.random){
  const queue=practice?[0,1,2,2]:[0,1+Math.floor(random()*2)];
  const shift={practice,queue,random,score:0,hits:0,misses:0,combo:0,top:0,charge:0,feverUntil:0,lockedUntil:0,done:false,elapsed:0};
  while(queue.length<5) append(shift);
  return shift;
}
function append(s){
  const q=s.queue,last=q.at(-1);
  let n=Math.floor(s.random()*3);
  if(n===last && last===q.at(-2)) n=(n+1+Math.floor(s.random()*2))%3;
  q.push(n);
}
export function advance(s,t){
  if(s.done)return;
  s.elapsed=Math.max(s.elapsed,t);
  if(!s.practice&&s.elapsed>=DURATION){s.elapsed=DURATION;s.done=true}
}
export function sort(s,lane,t){
  advance(s,t);
  if(s.done||t<s.lockedUntil||![0,1,2].includes(lane))return null;
  const target=s.queue[0];
  if(lane!==target){
    s.combo=0;s.charge=0;s.misses++;s.feverUntil=0;s.lockedUntil=t+RECOVERY;
    return {wrong:true,target,lane};
  }
  s.queue.shift();append(s);
  s.hits++;s.combo++;s.top=Math.max(s.combo,s.top);
  const fever=t<s.feverUntil;
  const earned=shipmentPoints(s.combo,fever);
  s.score+=earned;
  let triggered=false;
  if(!fever && ++s.charge===CHARGE){
    s.feverUntil=t+FEVER;s.charge=0;triggered=true;
  }
  if(s.practice && s.hits>=PRACTICE_GOAL)s.done=true;
  return {wrong:false,earned,fever,triggered,target,lane};
}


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
