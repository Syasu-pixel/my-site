// Server-only monotonic achievement records. Existing earned achievements are retained.
const limits={shelf:[3,10,30],watcher:[2,5,10],debut:[1,10,30]};
const tier=(id,count)=>limits[id].filter(n=>Number.isSafeInteger(count)&&count>=n).length;
export const growthFamilies=new Set(['shelf','watcher','debut','master','rush','founder']);
const canonical=id=>({archive:'shelf',suite:'watcher'})[id]||id;
// Account number is issued by the server's monotonic registration ledger. Retired numbers
// stay as tombstones; neither owner account nor later registrations may consume these slots.
export function grantFoundingMember(profile,member,now){
 if(member?.kind!=='regular'||!/^000000000[1-9A-F]$/.test(member?.code||'')||!Number.isSafeInteger(member.verified_at)||member.verified_at<1||member.verified_at>now)return profile;
 const earned=[...(profile.earned||[])];if(earned.includes('founder'))return profile;
 return {...profile,earned:[...earned,'founder'],badgeAt:{...(profile.badgeAt||{}),founder:member.verified_at}};
}
export function growBadges(previous,profile,now,approvedCommentCount=null){
 const earned=new Set(previous.earned||[]);
 const old=previous.tiers||{},at={...(previous.badgeAt||{})};
 const counts={shelf:profile.stars.length,watcher:Object.keys(profile.software).length,debut:approvedCommentCount};
 const tiers={};
 for(const id of Object.keys(limits)){
  let best=Number.isInteger(old[id])&&old[id]>=0&&old[id]<=3?old[id]:earned.has(id)?1:0;
  const fresh=tier(id,counts[id]);
  tiers[id]=Math.max(best,fresh);
  if(tiers[id])earned.add(id);
  if(tiers[id]>best)at[id]=now;
 }
 // Legacy awards remain in earned; no new awards for removed games or unverified comment/Survivor records.
 if(tiers.shelf===3&&tiers.watcher===3){if(!earned.has('master'))at.master=now;earned.add('master')}
 const pins=[...new Set(profile.display.map(canonical))];
 if(pins.length>3||pins.some(id=>!growthFamilies.has(id)||!earned.has(id)))throw Object.assign(Error('badges'),{status:400});
 return {...profile,display:pins,earned:[...earned],tiers,badgeAt:at};
}
