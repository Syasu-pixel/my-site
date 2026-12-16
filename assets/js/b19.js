for (const root of document.querySelectorAll('.e19-live')) {
 const get=s=>root.querySelector(s),steps=JSON.parse(root.dataset.steps),bar=get('input'),prev=get('[data-prev]'),next=get('[data-next]');
 function set(i){
  const [name,bits,note]=steps[i];
  markSample(root,steps,i);
  bar.value=i;bar.setAttribute('aria-valuetext',name);
  get('label').textContent=(i+1)+' / '+steps.length+' · '+name;
  get('output').textContent=note;
  root.querySelectorAll('.e19-trace span').forEach((el,j)=>{el.dataset.lit=bits[j];el.querySelector('b').textContent=bits[j]==='1'?'ON':'OFF'});
  root.querySelectorAll('[data-led]').forEach(el=>{el.setAttribute('class',bits[el.dataset.led]==='1'?(root.dataset.key==='buzzer'?'alarm':'on'):'glow')});
  if(get('[data-car]'))get('[data-car]').style.transform='translateX('+[0,124,121,115,94][i]+'px)';
  if(get('[data-sound]'))get('[data-sound]').classList.toggle('hide',bits[3]==='0');
  if(get('[data-push]'))get('[data-push]').style.transform='translateY('+(bits[0]==='1'?18:0)+'px)';
  prev.disabled=i===0;next.textContent=i===steps.length-1?'Start over':'Next step →';
 }
 get('[data-controls]').hidden=false;prev.onclick=()=>set(Math.max(0,+bar.value-1));next.onclick=()=>set((+bar.value+1)%steps.length);bar.oninput=()=>set(+bar.value);set(0);
}

// Only yield where the compact TOC would cover a teaching figure.
document.addEventListener('DOMContentLoaded', () => {
 const button = document.querySelector('.dc-toc-button');
 const figures = [...document.querySelectorAll('#trace, .b17-figure, .ld-example')];
 if (!button || !figures.length) return;
 function place() {
  const compact = document.documentElement.classList.contains('dc-toc-compact');
  const b = button.getBoundingClientRect();
  button.classList.toggle('e19-yield', compact && figures.some(figure => {
   const r = figure.getBoundingClientRect();
   return r.top < b.bottom + 8 && r.bottom > b.top - 8 && r.left < b.right && r.right > b.left;
  }));
 }
 let frame;
 function update() {
  if (!frame) frame = requestAnimationFrame(() => {frame = 0; place()});
 }
 for (const event of ['scroll','resize','pageshow']) window.addEventListener(event,update,{passive:true});
 const observer = new ResizeObserver(update);
 for (const el of [...figures, button, document.body]) observer.observe(el);
 document.getElementById('dc-toc-dialog')?.addEventListener('close',update);
 place();
});

function markLadder(root,read,write,action={}){
 const sheet=root.querySelector('.ld-sheet');
 if(!sheet)return;
 for(const contact of sheet.querySelectorAll('[data-test]')){
  const key=contact.dataset.test, nc=key.startsWith('!');
  const yes=Boolean(read[nc?key.slice(1):key])!==nc;
  contact.dataset.yes=+yes;
 }
 for(const coil of sheet.querySelectorAll('[data-coil]')){
  const {coil:name,op}=coil.dataset;
  const bit=op && op!=='OUT'?action[op]:write[name];
  coil.dataset.yes=+bit;
  const mark=coil.querySelector('.ld-mark');
  const label=op==='ALTP'?(bit?'EDGE':'—'):op==='RST'?(bit?'RESET':'—'):op==='OUT'?(bit?'DONE':read.M0?'TIMING':'IDLE'):bit?'ON':'OFF';
  if(mark.textContent!==label)mark.textContent=label;
 }
 const summary=Array.from(sheet.querySelectorAll("[data-coil]"),c=>[c.dataset.op,c.dataset.coil,c.querySelector(".ld-mark").textContent].join(" ")).join("; ");
 const desc=sheet.querySelector("title").textContent+" "+summary;
 if(sheet.getAttribute("aria-label")!==desc)sheet.setAttribute("aria-label",desc);
}
function markSample(root,steps,i) {
 const bits=steps[i][1].split('').map(Number),old=(i?steps[i-1][1]:'00000').split('').map(Number);
 const [a,b,c,d,e]=bits;
 switch(root.dataset.key) {
  case 'while-pressed':return markLadder(root,{X0:a},{Y0:c});
  case 'alternate-operation':return markLadder(root,{X0:a,X1:b,M0:c},{Y0:d,Y1:e},{ALTP:a&&!old[0],RST:b});
  case 'home-return':return markLadder(root,{X4:a,M20:b,M21:c},{Y0:a,Y1:b,Y2:c});
  case 'buzzer': {
   markLadder(root,{M0:a,M1:b,M2:old[2],M4:old[0]},{M2:c,M3:d,M4:a});
   root.querySelector('[data-test="!M2"]').dataset.yes=+(!c);
  }
 }
}
