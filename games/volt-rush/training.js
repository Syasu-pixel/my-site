export const LEVEL_CAP=20, COSTS=[40,80,140,220,320];
export const emptyRanks=()=>[0,0,0,0,0,0];
export const newPilot=()=>({xp:0,ranks:emptyRanks()});
export const newTeam=()=>({coins:80,pilots:Array.from({length:4},newPilot),bot:false,botXP:0,escort:true,secret:0,parts:0});
export const threshold=level=>(level-1)*(60+level*10);
export function pilotLevel(xp){
  let n=1;
  while(n<LEVEL_CAP&&xp>=threshold(n+1))n++;
  return n
}
export const earnedXP=s=>Math.floor(s.elapsed/2+s.kills/6)+s.elites*40+(s.phase==='won'?100:0);
export function reward(team,s){
  const pilot=team.pilots[s.kit],old=pilotLevel(pilot.xp);
  const xp=Math.min(earnedXP(s),threshold(LEVEL_CAP)-pilot.xp);
  pilot.xp+=xp;team.coins+=s.money;
  const payout={old,level:pilotLevel(pilot.xp),xp,robot:null};
  if(s.base?.bot&&!s.daily){
    team.botXP??=0;
    const prev=botLevel(team.botXP),gain=Math.min(botReward(s),botThreshold(BOT_CAP)-team.botXP);
    team.botXP+=gain;
    payout.robot={old:prev,level:botLevel(team.botXP),xp:gain}
  }
  return payout
}
export function invest(team,kit,i){
  const a=team.pilots[kit].ranks,price=COSTS[a[i]];
  if(!price||price>team.coins)return false;
  team.coins-=price;a[i]++;return true
}
export function refund(team,kit){
  const pilot=team.pilots[kit];
  for(const n of pilot.ranks)for(let i=0;i<n;i++)team.coins+=COSTS[i];
  pilot.ranks=emptyRanks()
}
export const baseline=()=>({level:1,ranks:emptyRanks(),bot:false,botLevel:0,secret:0});
export function loadout(team,kit){
  const p=team.pilots[kit];
  return {level:pilotLevel(p.xp),ranks:[...p.ranks],bot:team.bot&&team.escort,...(team.bot&&team.escort&&team.mk2?{mk2:true,...(team.mk3?{mk3:true}:{})}:{}),botLevel:team.bot&&team.escort?botLevel(team.botXP):0,secret:team.secret}
}
export function validBase(b,revision=3){
  return b&&Number.isInteger(b.level)&&b.level>=1&&b.level<=LEVEL_CAP&&typeof b.bot==='boolean'&&
    (b.mk2===undefined||revision>=9&&b.bot&&b.mk2===true)&&
    (b.mk3===undefined||revision>=10&&b.mk2===true&&b.mk3===true)&&
    (revision===2||Number.isInteger(b.botLevel)&&(b.bot?b.botLevel>=1&&b.botLevel<=BOT_CAP:b.botLevel===0))&&
    Number.isInteger(b.secret)&&b.secret>=0&&b.secret<=3&&Array.isArray(b.ranks)&&b.ranks.length===6&&
    b.ranks.every(n=>Number.isInteger(n)&&n>=0&&n<=COSTS.length)
}
export function stats({level,ranks:r}){
  return {hp:2*(level-1)+8*r[0],power:level-1+4*r[1],speed:3*r[2],rate:3*r[3],range:12*r[4],armor:3*r[5]}
}
export function assemble(team){
  if(team.parts!==31||team.bot)return false;
  team.bot=true;team.escort=true;return true
}

// Companion training is earned by fighting together, separately from pilot XP.
export const BOT_CAP=10;
export const botThreshold=n=>(n-1)*(65+18*n);
export function botLevel(xp=0){
  let n=1;
  while(n<BOT_CAP&&xp>=botThreshold(n+1))n++;
  return n
}
export const botTier=b=>b.mk3?3:b.mk2?2:b.bot?1:0;
export function botStats(n,wave=1,tier=1,revision=10){
  const base=Math.round((9+wave*3)*(1+(n-1)*.065));
  const bonus=tier-1,modern=revision>=10;
  return {power:Math.round(base*(modern?1+bonus*.2:1)),range:270+10*(n-1),
    cooldown:33-(n-1),targets:(n>=10?3:n>=5?2:1)+bonus,
    pulse:modern&&tier>=2?Math.round(base*(tier===3?1.35:1.1)):0,
    pulseSeconds:tier===3?2.5:3,radius:tier===3?184:162,
    bitPower:modern&&tier===3?Math.round(base*.8):0,bitSeconds:1.6}
}
export function botReward(s){
  if(!s.base?.bot||s.daily)return 0;
  return Math.floor(s.elapsed/2+(s.damage[9]||0)/85)+s.elites*20+(s.phase==='won'?75:0)
}

// A saved run belongs to the collection round in which it started.
// Keep the original assembly flags and XP intact on older devices.
export const partRound=botTier;
export const partMask=(team,round=partRound(team))=>round===0?team.parts:round===1?(team.evoParts||0):round===2?(team.finalParts||0):31;
export function collectPart(team,round,map){
  if(round>=3||round!==partRound(team)||!Number.isInteger(map)||map<0||map>4||partMask(team)&(1<<map))return false;
  team[['parts','evoParts','finalParts'][round]]=partMask(team)|1<<map;
  return true
}
export function evolveRobot(team){
  if(!team.bot||team.mk3||partMask(team)!==31)return false;
  if(team.mk2)team.mk3=true;
  else team.mk2=true;
  return true
}
