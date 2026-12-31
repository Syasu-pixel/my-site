import {test} from 'node:test';
import assert from 'node:assert/strict';
import {privateConfig} from './private-build.mjs';
test('private bootstrap has no public hostname, schedules, admin reads or signups',()=>{
 const config=privateConfig('11111111-1111-4111-8111-111111111111');
 assert.match(config,/^compatibility_flags = \["fetch_redirect_error"\]$/m);
 assert.doesNotMatch(config,/custom_domain|\.denkicontrol\.com|workers_dev = true|preview_urls = true|REPLACE_|\*\/10|SECRET|MAIL_FROM/);
 for(const bad of ['','test','11111111-1111-4111-8111-111111111111\n',undefined])assert.throws(()=>privateConfig(bad));
});
