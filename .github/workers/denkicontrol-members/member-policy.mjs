// Pure policy for the future general-member service. Trusted server inputs only.
// No scheduling, provider calls, publication, deletion or disciplinary action.
const DAY = 86400000;
export const rules = Object.freeze({
  inactiveYears:5, cancellationDays:30, recoveryDays:7, weeklyCopies:13,
  copyMaxDays:91, securityDays:90, caseDays:365, appealDays:30,
  retryMinutes:Object.freeze([1,5,30]), hourlyImageChanges:5,
  dailyImageChanges:20, dailyMailWarning:70, dailyMailReserveAt:80,
  monthlyMailReserveAt:2400
});
function time(ms) {
  if(!Number.isSafeInteger(ms)||ms<0||!Number.isFinite(new Date(ms).getTime()))throw RangeError('timestamp');
  return ms;
}
export function inactivityPlan(lastActive) {
  const d=new Date(time(lastActive)),month=d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear()+rules.inactiveYears);
  if(d.getUTCMonth()!==month)d.setUTCDate(0);
  const closes=time(d.getTime());
  return {first:closes-60*DAY,final:closes-7*DAY,closes};
}
// Only queue a review. Recheck activity and notification delivery at execution.
export function inactivityDue({lastActive,first,final,now}) {
  const plan=inactivityPlan(lastActive);
  return time(now)>=plan.closes&&first?.delivered===true&&final?.delivered===true&&
    first.forActivity===lastActive&&final.forActivity===lastActive&&
    time(first.at)>=plan.first&&first.at<=now-60*DAY&&
    time(final.at)>=plan.final&&final.at<=now-7*DAY&&first.at<final.at;
}
export function closurePlan(requested){
  const purgeAfter=time(requested)+rules.cancellationDays*DAY;
  return {purgeAfter,latestCopyExpiryIfPurgedOnTime:purgeAfter+rules.copyMaxDays*DAY};
}
// The server must bind the response to the current image revision.
// A report creates a review ticket, not a strike. No model can ban a user.
export function pictureDecision({current,revision,screenedRevision,reported,result,attempt=0}){
  if(!revision||current!==revision)return 'ignore-stale';
  if(reported===true)return 'review';
  const item=result?.results?.[0];
  if(revision===screenedRevision&&result?.results?.length===1&&result.model?.startsWith?.('omni-moderation-')){
    if(item?.flagged===true)return 'review';
    const flags=item?.categories;
    if(item?.flagged===false&&flags&&['sexual','violence','violence/graphic','self-harm'].every(k=>Object.hasOwn(flags,k)&&flags[k]===false)
       &&Object.values(flags).every(x=>x===false))return 'eligible';
  }
  return Number.isInteger(attempt)&&attempt>=0&&attempt<rules.retryMinutes.length?'retry':'review';
}
export function recommendAction({confirmedSimilarWithin90Days,urgent=false,serious=false}){
  if(urgent)return 'protect-and-review';
  if(serious||!Number.isSafeInteger(confirmedSimilarWithin90Days)||confirmedSimilarWithin90Days<0||confirmedSimilarWithin90Days>2)return 'human-review';
  return ['warn','suspend-7d','suspend-30d'][confirmedSimilarWithin90Days];
}
