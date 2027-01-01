import {test} from 'node:test';
import assert from 'node:assert/strict';
import {growBadges} from './growth-badges.mjs';
test('all levels stay earned after favorites/software drop, legacy preserved, no unverified awards',()=>{
 const profile={stars:Array.from({length:30},(_,i)=>String(i)),software:Object.fromEntries(Array.from({length:10},(_,i)=>[String(i),{}])),display:['shelf','watcher']};
 let p=growBadges({earned:['archive','suite','founder']},profile,100);
 assert.deepEqual(p.tiers,{shelf:3,watcher:3,debut:0});assert.ok(p.earned.includes('master'));assert.ok(p.earned.includes('founder'));assert.ok(!p.earned.includes('factory'));assert.ok(!p.earned.includes('rush'));
 const reduced=growBadges(p,{stars:[],software:{},display:['master']},200);
 assert.deepEqual(reduced.tiers,p.tiers);assert.deepEqual(reduced.badgeAt,p.badgeAt);
 assert.throws(()=>growBadges(reduced,{stars:[],software:{},display:['debut']},300));
 // Comment count can only be supplied by verified server-side evidence; client cannot set it.
 const actual=growBadges(reduced,{stars:[],software:{},display:['debut']},400,30);
 assert.equal(actual.tiers.debut,3);
});

// The existing CI entry point runs the same authenticated ledger and rendering checks.
import "./founding-owner-switch-test.mjs";
import "./owner-switch-render-test.mjs";
