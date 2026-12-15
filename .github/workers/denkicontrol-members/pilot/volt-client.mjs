async function call(route,body){
 const res=await fetch('/member-api/'+route,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
  headers:{'Content-Type':'application/json','X-DC-Account':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error(res.status===401?'login':'unavailable');
 return res.json();
}
export async function startVolt(mode,speed,kit,map){
 const {scope}=await call('me',{});
 return call('game/volt/start',{scope,mode,speed,kit,map});
}
export async function topVolt(mode,speed){
 const {scope}=await call('me',{});
 return call('game/volt/top',{scope,mode,speed});
}
export async function finishVolt(ticket,run,log){
 if(run.retired||!ticket?.id)return {status:'local'};
 if(run.points<=ticket.best)return {status:'old'};
 const {scope}=await call('me',{});
 const {best,results}=await call('game/volt/finish',{scope,id:ticket.id,score:run.points,log});
 return {status:best?'ok':'old',place:results.find(x=>x.mine)?.place};
}