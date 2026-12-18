// Included inside makeShift. The bot uses the same crew, pathfinding, machine
// times, inventory, cooldowns, orders and build checks as the human player.
// Keep its small amount of planning state with the shift for snapshot/restore.
function takeover(seat){
 const p=game.crew[seat];
 move(seat,0);
 // Keep the object referenced by machines and any job in progress. Unstarted
 // taps may be stale (e.g. a second "pick up" could remove a teammate's part).
 p.tasks=[];p.saved=null;p.route=[];p.moving=false;
 game.bot={seat,next:0,plan:null,focus:null,request:'',until:0};
}
function request(code){
 const b=game.bot;
 if(!b||code===3)return;
 b.request=['A','B','T'][code];b.until=game.elapsed+20;
 b.focus=null;b.next=0;
}
function botMayUse(p,s){
 const b=game.bot,a=game.alert,human=game.crew[1-p.id],plan=b.plan;
 if(!plan||plan.s!==s||plan.hand!==p.item)return false;
 if(plan.rescue)return a===plan.rescue&&faultGoal(p)?.s===s;
 if(blocked(s)||s.busy)return false;
 if((human.tasks.includes(s)||human.saved?.includes(s))&&!parts.includes(s.k)&&s.k!=='X'&&s.k!=='D')return false;
 if(plan.order&&!game.queue.includes(plan.order))return false;
 if(s.item!==plan.item||s.run||s.items!==plan.items)return false;
 if(plan.bench){
  const bench=plan.bench;
  if(bench.item||bench.run||plan.prefix!==bench.items||human.tasks.includes(bench)||human.saved?.includes(bench))return false;
 }
 if(s.k==='D'||s.k==='T'&&p.item)return !!shipment(p.item);
 return true
}
function runTeammate(){
 const g=game,b=g.bot,p=g.crew[b.seat],human=g.crew[1-b.seat];
 if(p.job||b.next>g.elapsed)return;
 b.next=g.elapsed+.14;
 if(b.until<=g.elapsed)b.request='';
 // Give a human time to fetch a second part or press Build themselves.
 // A single R might belong to R, RR or RRR. A signal releases the bench.
 const benches=g.stations.filter(isBench);
 for(const s of benches){
  if(s.observed!==s.items){
   s.observed=s.items;
   s.humanUntil=s.contributors.at(-1)===mask(human)?g.elapsed+4.5:0
  }
  if(b.request===s.k)s.humanUntil=0
 }
 const a=g.alert,help=faultGoal(p)?.s;
 const reserved=s=>human.tasks.includes(s)||human.saved?.includes(s);
 // Let the human finish an emergency they have already claimed.
 const rescue=help&&(!reserved(help)||a.carrier===p);
 if(p.tasks.length){
  const s=p.tasks[0];
  if(botMayUse(p,s)&&(!rescue||s===help)){
   if(!p.cool&&dist(p,s)>2.3)dash(p);
   return
  }
  p.tasks=[];p.route=[]
 }
 b.plan=null;
 const go=(s,order=null,bench=null,emergency=null)=>{
  if(!s)return;
  b.plan={s,order,bench,prefix:bench?.items,hand:p.item,item:s.item,items:s.items,rescue:emergency};
  if(order&&bench)b.focus={bench,order};
  orderWalk(p,s);
  if(!p.cool&&dist(p,s)>2.3)dash(p)
 };
 if(rescue)return go(help,null,null,a);
 const near=(k,pred=()=>true)=>all(k).filter(s=>!s.busy&&!blocked(s)&&pred(s))
  .sort((x,y)=>dist(p,x)-dist(p,y))[0];
 const free=s=>!reserved(s)&&!s.item;
 const tester=near('T',free),tray=near('P',free),trash=near('X');
 const taken=held(p);
 if(taken==='Z'||(taken==='U'||taken==='V')&&!shipment(p.item))return go(trash);
 if(taken==='V')return go(near('D'));
 if(taken==='U')return go(tester||tray);
 if(taken==='C')return go(near('W',s=>!reserved(s)));
 if(taken==='I')return go(near('F',free)||tray);
 const available=benches.filter(s=>!reserved(s)&&!(s.humanUntil>g.elapsed));
 // Exclude tickets that already have a product somewhere in the workshop.
 const committed=new Set();
 for(const s of [...g.crew,...g.stations]){
  const item=s.run?.output||s.item;
  if(item&&['U','V'].includes(item.kind)){
   const o=shipment(item);
   if(o)committed.add(o.id)
  }
 }
 const options=[];
 for(const bench of available){
  if(bench.run||bench.item)continue;
  for(const order of g.queue){
   if(committed.has(order.id)||!fits(order,bench.items,bench))continue;
   let needs=order.r;
   for(const ch of bench.items)needs=needs.replace(ch,'');
   const next=g.cfg.ordered?needs.slice(0,1):needs;
   if(taken&&!next.includes(taken.toUpperCase()))continue;
   // Make progress on one order. Prefer the requested bench and nearly
   // complete or urgent work. Avoid racing a worker with the same part.
   const same=b.focus?.bench===bench&&b.focus.order===order;
   const partnerPart=held(human).toUpperCase();
   let weight=(b.request===bench.k?90:0)+(same?36:0)+bench.items.length*13
     +(order.urgent?9:0)+(1-order.life/order.max)*10-needs.length*2-dist(p,bench)*.18;
   if(!needs)weight+=30;
   if(!same&&partnerPart&&next.includes(partnerPart))weight-=8;
   if(!same&&dist(human,bench)<1.4&&b.request!==bench.k)weight-=12;
   if(!bench.items&&g.stations.some(s=>isBench(s)&&s!==bench&&s.items&&fits(order,s.items,s)))weight-=30;
   options.push({weight,bench,order,next})
  }
 }
 options.sort((a,b)=>b.weight-a.weight);
 if(taken){
  const target=options[0];
  if(target)return go(target.bench,target.order,target.bench);
  // Reuse an out-of-order part later instead of wedging the bench.
  const needed=g.queue.some(o=>o.r.includes(taken.toUpperCase()));
  return go(needed&&tray||trash)
 }
 const ready=near('T',s=>s.item&&!reserved(s)&&s.progress>=1);
 if(ready)return go(ready);
 const stored=near('P',s=>!reserved(s)&&(held(s)==='V'||held(s)==='U'&&tester));
 if(stored)return go(stored);
 const board=available.find(s=>s.item&&held(s)==='U'&&tester);
 if(board)return go(board);
 const checking=near('T',s=>s.item&&!reserved(s));
 if(checking&&(b.request==='T'||checking.progress>.48||!options.length))return go(checking);
 const bad=available.find(s=>s.item&&held(s)==='Z');
 if(bad)return go(bad);
 const ownRun=available.find(s=>s.run?.operator===p);
 if(ownRun)return;
 for(const {bench,order,next} of options){
  if(!next){
   // The short recipe might also be the start of a longer order (R / RR).
   // A teammate heading here has priority, even when their part isn't held yet.
   const exact=ticket(bench.items,bench);
   if(!exact||exact.id!==order.id||committed.has(exact.id))continue;
   const humanPart=held(human).toUpperCase();
   if(humanPart&&dist(human,bench)<2.1&&valid(bench.items+humanPart,bench)&&b.request!==bench.k)continue;
   if(pressBuild(p,bench)){
    if(bench.k===b.request)b.request='';
    b.focus=null;return
   }
   continue
  }
  const staged=near('P',s=>!reserved(s)&&s.item&&next.includes(held(s).toUpperCase()));
  if(staged)return go(staged,order,bench);
  const flashing=near('F',s=>s.item&&!reserved(s));
  if(next.includes('I')&&flashing)return go(flashing,order,bench);
  const sources=[...next].filter(ch=>ch!=='I'||near('F',free)).map(ch=>near(ch)).filter(Boolean);
  const src=sources.sort((x,y)=>dist(p,x)+dist(x,bench)-dist(p,y)-dist(y,bench))[0];
  if(src)return go(src,order,bench)
 }
 if(checking)return go(checking);
 const stale=available.find(s=>s.items&&!valid(s.items,s));
 if(stale)return go(stale);
 const leftover=near('P',s=>s.item&&!reserved(s)&&['Z','U','V'].includes(held(s))&&!shipment(s.item));
 if(leftover)return go(leftover);
}
