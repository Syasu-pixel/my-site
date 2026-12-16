import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const njk=createRequire(require.resolve('@11ty/eleventy'))('nunjucks');
const renderer=new njk.Environment(null,{autoescape:true,throwOnUndefined:true});

// Article and additional-page shells have different builders. Keep one pair of links.
export async function footerAccounts(root){
  const dir=resolve(root,'.github/site-shells/components');
  const template=await readFile(resolve(dir,'footer-accounts.njk'),'utf8');
  const css=await readFile(resolve(dir,'footer-accounts.css'),'utf8');
  const render=(lang,footerBrand,footerSocialAria)=>renderer.renderString(template,{lang,footerBrand,footerSocialAria}).trim();
  return {css,ja:render('ja','電気コントロール','SNS'),en:render('en','Denkicontrol','Social media')};
}
