// Compile the same game rules used by solo play into a per-match closure.
// No eval or client-supplied code is executed by the worker.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const dir=fileURLToPath(new URL('.',import.meta.url));
const client=join(dir,'../../../games/circuit-rush');
const src=file=>readFileSync(file,'utf8');
const rules=src(join(client,'world.js'));
const bundle=src(join(dir,'engine.js')).replace('/* SHARED RULES */',()=>rules)
 .replace('/* TEAMMATE */',()=>src(join(dir,'teammate.js')))+'\n'+src(join(dir,'worker.js'));
mkdirSync(join(dir,'build'),{recursive:true});
writeFileSync(join(dir,'build/worker.mjs'),bundle);
const preview=join(dir,'build/client');
mkdirSync(preview,{recursive:true});
for(const file of readdirSync(client))if(/\.(js|webp|json|woff|css|txt)$/.test(file))
 copyFileSync(join(client,file),join(preview,file));
writeFileSync(join(preview,'index.html'),src(join(client,'play.html')).replace('<script src="../stage.js"></script>',''));
