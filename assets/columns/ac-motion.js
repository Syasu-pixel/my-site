(() => {
 const input=document.getElementById('ac-less-motion');
 if(!input)return;
 const root=document.documentElement;
 try{input.checked=localStorage.getItem('column-reduce-diagram')==='yes';}catch{}
 function update(){root.toggleAttribute('data-diagram-static',input.checked);}
 update();
 input.addEventListener('change',()=>{update();try{localStorage.setItem('column-reduce-diagram',input.checked?'yes':'no');}catch{}});
})();
