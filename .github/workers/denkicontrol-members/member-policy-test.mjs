import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inactivityPlan,inactivityDue,closurePlan,pictureDecision,recommendAction} from './member-policy.mjs';
const day=86400000;
test('leap day, missed notice and activity reset',()=>{
 const lastActive=Date.UTC(2024,1,29);
 const plan=inactivityPlan(lastActive);
 assert.equal(plan.closes,Date.UTC(2029,1,28));
 const notice=at=>({forActivity:lastActive,delivered:true,at});
 const row={lastActive,now:plan.closes,first:notice(plan.first),final:notice(plan.final)};
 assert.equal(inactivityDue(row),true);
 assert.equal(inactivityDue({...row,first:undefined}),false);
 assert.equal(inactivityDue({...row,final:notice(plan.final+day)}),false);
 assert.equal(inactivityDue({...row,lastActive:lastActive+day,now:plan.closes+day}),false);
});
test('cancellation window and copy limit are separate',()=>{
 assert.deepEqual(closurePlan(0),{purgeAfter:30*day,latestCopyExpiryIfPurgedOnTime:(30+91)*day});
 assert.throws(()=>closurePlan(NaN));
});
test('only a matching negative image result is eligible',()=>{
 const categories={sexual:false,violence:false,'violence/graphic':false,'self-harm':false};
 const data={current:'a',revision:'a',screenedRevision:'a',result:{model:'omni-moderation-latest',results:[{flagged:false,categories}]}};
 assert.equal(pictureDecision(data),'eligible');
 assert.equal(pictureDecision({...data,current:'b'}),'ignore-stale');
 assert.equal(pictureDecision({...data,reported:true}),'review');
 assert.equal(pictureDecision({...data,result:null}),'retry');
 assert.equal(pictureDecision({...data,result:null,attempt:3}),'review');
 assert.equal(pictureDecision({...data,screenedRevision:'b'}),'retry');
 data.result.results[0].flagged=true;
 assert.equal(pictureDecision(data),'review');
});
test('escalation recommends, never bans',()=>{
 assert.deepEqual([0,1,2,3].map(confirmedSimilarWithin90Days=>recommendAction({confirmedSimilarWithin90Days})),['warn','suspend-7d','suspend-30d','human-review']);
 assert.equal(recommendAction({urgent:true}),'protect-and-review');
});