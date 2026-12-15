import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkRegistration} from './check-registration.mjs';
test('release check rejects missing, draft, duplicate and cross-language membership links',()=>{
 const ja='<a href="https://denkicontrol.com/privacy-policy/#member-terms">Terms</a>';
 const en=ja.replace('/privacy','/en/privacy');
 const p='<section id="member-terms"><h2>会員利用規約</h2></section>';
 const q=p.replace('会員利用規約','Membership terms');
 assert.deepEqual(checkRegistration(ja,en,p,q),[]);
 for(const args of [[en,ja,p,q],[ja,en,p,''],[ja,en,p+p,q],[ja,en,p,q.replace('</h2>','</h2>Pre-launch draft')],
  [ja.replace('denkicontrol.com','example.pages.dev'),en,p,q],[ja+ja,en,p,q]]){
  assert.ok(checkRegistration(...args).length);
 }
});
