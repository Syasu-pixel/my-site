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

// The separate production Worker uses HTTP with one D1 row per room. Include
// only its shared simulation and connection state transitions, not WS setup.
const http=join(dir,'build/http');
const api='return {command,move,snapshot,step,takeover,request}';
const persist='return {command,move,snapshot,step,takeover,request,dump:()=>({game,prefs,state,keys:[...input]}),load(data){game=data.game;prefs=data.prefs;state=data.state;for(const key of data.keys)input.add(key)}}';
for(const marker of [api,'export default','function send(',' fetch(req){',' reject(c,why){',' loop(){']){
 if(!bundle.includes(marker))throw Error('HTTP build: missing '+marker)
}
const portable=bundle.replace(api,persist)
 .replace(/export default[^]*?(?=function send\()/,'')
 .replace(/ fetch\(req\)\{[^]*?(?= reject\(c,why\)\{)/,'')
 .split(' loop(){')[0]+'}\nexport {makeShift};\n';
mkdirSync(http,{recursive:true});
writeFileSync(join(http,'game.js'),'// Built from Syasu-pixel/my-site / circuit-rush using the same workshop simulation.\n'+portable);
copyFileSync(join(dir,'pool.js'),join(http,'pool.js'));
