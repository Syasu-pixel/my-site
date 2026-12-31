// Generate a review copy from the approved member dashboard branch, never write into admin/.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {managementAssets} from './management-assets.mjs';
const revision='f4eb4bb716557507cc0d24db45a54c081dc518ed';
const dir=new URL('./management-review/',import.meta.url);
const files=['members.html','members.mjs','admin-shell.css','members.css'];
const inputs=files.map(name=>execFileSync('git',['show',revision+':admin/'+name],{cwd:new URL('.',import.meta.url),encoding:'utf8'}));
const out=managementAssets(...inputs);
mkdirSync(dir);
for(const [i,name] of files.entries())writeFileSync(new URL(name,dir),out[name]??inputs[i],{flag:'wx'});
