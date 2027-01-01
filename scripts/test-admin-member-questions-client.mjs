import assert from 'node:assert/strict';
import {test} from 'node:test';
import {memberQuestionsClient} from '../admin/member-questions-nav.mjs';
const copy=()=>({user:{id:'fixture-owner'},access_token:'fixture-token',expires_at:Math.ceil(Date.now()/1000)+60});
test('owner client includes no-store without cookies or redirects and rejects stale completion',async()=>{
 let session=copy(),route,request,out,notices=0;
 const sb={auth:{getSession:async()=>({data:{session}})}};
 const client=memberQuestionsClient(sb,(url,opts)=>{route=url;request=opts;return new Promise(r=>{out=r})});
 client.onInvalidation(()=>notices++);
 const old=client.run('?summary=1');
 await Promise.resolve();assert.match(route,/^https:\/\/members\.denkicontrol\.com\/admin\/members\/support\?summary=1$/);
 assert.equal(request.cache,'no-store');assert.equal(request.credentials,'omit');assert.equal(request.redirect,'error');
 session={...copy(),user:{id:'other-user'}};client.invalidate();
 out(Response.json({pendingCount:91}));await assert.rejects(old,/unauthorized/);assert.ok(request.signal.aborted);assert.equal(notices,1);
 const fresh=client.run('?summary=1');await Promise.resolve();out(Response.json({pendingCount:0}));assert.deepEqual(await fresh,{pendingCount:0});
 session=null;await assert.rejects(client.run('?summary=1'),/unauthorized/);
 client.invalidate();
});
test('owner client rejects invalid authority and clears on direct 403',async()=>{
 let session=copy(),count=0;
 const sb={auth:{getSession:async()=>({data:{session}})}};
 const transport=memberQuestionsClient(sb,async()=>{count++;return new Response(null,{status:403});});
 session.expires_at=Math.floor(Date.now()/1000)-1;
 await assert.rejects(transport.run('?summary=1'),/unauthorized/);assert.equal(count,0);
 session=copy();await assert.rejects(transport.run('?summary=1'),/unauthorized/);assert.equal(count,1);
 transport.invalidate();
});
test('all known administrative pages except login, unrelated and public paths; authenticated badge hides until verified and after invalidation',async t=>{
 const {isMemberQuestionsAdminPath,mountMemberQuestionsNav}=await import('../admin/member-questions-nav.mjs');
 for(const p of ['', 'index','inquiries','comments','articles','cases','health','search','affiliate','modelike','members','software-audit','member-questions']){
  assert.equal(isMemberQuestionsAdminPath('/admin/'+p),true);if(p)assert.equal(isMemberQuestionsAdminPath('/admin/'+p+'.html'),true)
 }
 for(const p of ['/admin/login','/admin/login.html','/admin/.html','/admin/unknown.html','/mypage/','/admin/whatever/'])assert.equal(isMemberQuestionsAdminPath(p),false);
 const old={document:globalThis.document,window:globalThis.window,HTMLAnchorElement:globalThis.HTMLAnchorElement};
 class Node{constructor(){this.children=[];this.attrs={};this.classList={add(){}};this.hidden=false}append(...nodes){this.children.push(...nodes)}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}after(node){this.parent?.append(node)}}
 class Anchor extends Node{}
 const navs=[new Node(),new Node()];for(const nav of navs){const a=new Anchor();a.href='https://denkicontrol.com/admin/members.html';a.parent=nav;nav.append(a)}
 globalThis.HTMLAnchorElement=Anchor;globalThis.document={hidden:false,documentElement:{lang:'ja'},querySelectorAll:()=>navs,createElement:tag=>tag==='a'?new Anchor():new Node(),addEventListener(){}};globalThis.window={addEventListener(){}};
 t.after(()=>{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}});
 let callback,resolve,reject;
 const transport={onInvalidation:cb=>{callback=cb},invalidate:()=>callback(),run:()=>new Promise((a,b)=>{resolve=a;reject=b})};
 const client={auth:{getSession:async()=>{},onAuthStateChange(){}}};
 const mount=mountMemberQuestionsNav(client,{locationObject:{origin:'https://denkicontrol.com',pathname:'/admin/index.html'},transport});
 const links=navs.map(n=>n.children.at(-1));assert.ok(links.every(a=>a.hidden&&a.children[1].hidden));
 resolve({pendingCount:3});await Promise.resolve();await Promise.resolve();assert.ok(links.every(a=>!a.hidden&&!a.children[1].hidden&&a.children[1].textContent==='3'));
 let refreshing=mount.refresh();assert.ok(links.every(a=>a.hidden));resolve({pendingCount:0});await refreshing;assert.ok(links.every(a=>!a.hidden&&a.children[1].hidden));
 refreshing=mount.refresh();reject(Error('offline'));await refreshing;assert.ok(links.every(a=>a.hidden&&a.children[1].textContent===''));
 refreshing=mount.refresh();transport.invalidate();resolve({pendingCount:7});await refreshing;assert.ok(links.every(a=>a.hidden&&a.children[1].textContent===''));
});
