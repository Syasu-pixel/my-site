import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkRegistration} from './check-registration.mjs';
test('release check rejects missing, draft, duplicate and cross-language membership links',()=>{
 const ja='<a href="https://denkicontrol.com/privacy-policy/#member-terms">Terms</a>';
 const en=ja.replace('/privacy','/en/privacy');
 const p='<section id="member-terms"><h2>会員利用規約</h2></section>'+
 '<section id="member-privacy">個人情報</section><section id="member-retention">13世代（最長91日間）</section><section id="member-safety">審査</section>';
 const q=p.replace('会員利用規約','Membership terms').replace('13世代（最長91日間）','13 encrypted weekly copies for up to 91 days');
 assert.deepEqual(checkRegistration(ja,en,p,q),[]);
 assert.deepEqual(checkRegistration(ja,en,p.replace('91日','84日'),q),['ja backup retention']);
 assert.deepEqual(checkRegistration(ja,en,p,q.replace('member-safety','other')),['en safety']);
 assert.deepEqual(checkRegistration(ja,en,p,q.replace('個人情報','during testing')),['en draft']);
 for(const args of [[en,ja,p,q],[ja,en,p,''],[ja,en,p+p,q],[ja,en,p,q.replace('</h2>','</h2>Pre-launch draft')],
  [ja.replace('denkicontrol.com','example.pages.dev'),en,p,q],[ja+ja,en,p,q]]){
  assert.ok(checkRegistration(...args).length);
 }
});
