for(const lab of document.querySelectorAll('.fxlab')){
const data=JSON.parse(lab.dataset.scans),q=s=>lab.querySelector(s),all=s=>Array.from(lab.querySelectorAll(s)),slider=q("input"),prev=q('[data-prev]'),next=q('[data-next]');
const svg=q('svg'),title=svg.getAttribute('aria-label');
function show(i){
 const f=data[i],name='Scan '+(i+1)+' / '+data.length+' · '+f.name;
 slider.value=i+1;slider.setAttribute('aria-valuetext',name);q('label').textContent=name;
 all('.fxrow').forEach((el,j)=>{el.dataset.on=f.paths[j];el.querySelector('.fxpath').textContent=f.paths[j]?'TRUE':'FALSE';let a=el.querySelector('.fxact');a.textContent=f.action[j];a.dataset.hot=+!['—','OFF'].includes(f.action[j])});
 all('.fxmeters div').forEach((el,j)=>{let bit=el.dataset.num==='0';el.dataset.active=+(bit&&!!f.values[j]);el.querySelector('b').textContent=bit?(f.values[j]?'ON':'OFF'):f.values[j];el.style.setProperty('--travel', (f.values[j]/Math.max(1,...data.map(s=>s.values[j]))*100)+'%')});
 svg.setAttribute('aria-label',title+'. '+name+'. '+f.action.join(', '));q('output').textContent=f.note;
 prev.disabled=i===0;next.textContent=(i+1===data.length?'Start over ↺':'Next scan →');
}
q('.fxctl').hidden=false;prev.onclick=()=>show(Math.max(0,+slider.value-2));next.onclick=()=>show(+slider.value%data.length);slider.oninput=()=>show(+slider.value-1);show(0)
}
