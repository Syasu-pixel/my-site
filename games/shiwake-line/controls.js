// Bind physical keys so IME and Shift do not change the three lanes.
export const presets=[
  ['KeyA','KeyS','KeyD'], ['KeyJ','KeyK','KeyL'],
  ['ArrowLeft','ArrowDown','ArrowRight'], ['Digit1','Digit2','Digit3']
];
export const defaults=()=>({primary:[...presets[0],'Space'],extras:true});
const aliases=[
  ['Digit1','Numpad1','ArrowLeft'],['Digit2','Numpad2','ArrowDown'],
  ['Digit3','Numpad3','ArrowRight'],['KeyP']
];
const names={
  ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'Space',Escape:'Esc',
  Enter:'Enter',Backspace:'⌫',Delete:'Del',NumpadEnter:'N↵',NumpadDecimal:'N.',
  NumpadAdd:'N+',NumpadSubtract:'N−',NumpadMultiply:'N×',NumpadDivide:'N÷',
  Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',
  Quote:"'",Comma:',',Period:'.',Slash:'/',Backquote:'`',IntlYen:'¥',IntlRo:'ろ'
};
export const canBind=code=>typeof code==='string'&&code!=='Escape'&&
  (/^(Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(code)||Object.hasOwn(names,code));
export const keyName=code=>names[code]??code.replace(/^(Key|Digit)/,'').replace('Numpad','N');
export function readKeys(raw){
  try{
    const {primary,extras}=JSON.parse(raw);
    if(Array.isArray(primary)&&primary.length===4&&primary.every(canBind)&&
       new Set(primary).size===4&&typeof extras==='boolean')return {primary,extras};
  }catch{}
  return defaults();
}
// If the new key belongs to a different action, swap instead of unbinding it.
export function bindKey(primary,slot,code){
  const old=primary.indexOf(code),next=primary.slice();
  if(old>=0)next[old]=primary[slot];
  next[slot]=code;
  return next;
}
export function keyGroups({primary,extras}){
  const groups=primary.map((key,i)=>[key,...(extras?aliases[i].filter(k=>!primary.includes(k)):[])]);
  groups[3].push('Escape'); // A reliable way to pause even after an unusual remap.
  return groups;
}
export function keySettings(storage,getText){
  const $=id=>document.getElementById(id);
  const dialog=$('keySettings'),rows=[...dialog.querySelectorAll('[data-key-slot]')];
  const tips=$('keyHint'),sets=$('keyPresets');
  const docks=[...document.querySelectorAll('.dock')],samples=[...document.querySelectorAll('.marks kbd')];
  let live=readKeys(storage.get('keys',null)),groups=keyGroups(live),draft,armed=-1;
  function apply(){
    groups=keyGroups(live);
    const labels=live.primary.map(keyName);
    for(const trigger of document.querySelectorAll('[data-open-keys]'))trigger.title=getText().keyTitle;
    const shortcuts=i=>groups[i].filter(code=>!code.startsWith('Numpad')).map(code=>
      /^(Key|Digit)/.test(code)?keyName(code):code.startsWith('Arrow')||['Space','Enter','Escape','Delete','Backspace'].includes(code)?code:keyName(code)).join(' ');
    docks.forEach((dock,i)=>{
      const badge=dock.querySelector('kbd');
      badge.textContent=samples[i].textContent=labels[i];
      badge.classList.toggle('wideKey',labels[i].length>2);
      dock.setAttribute('aria-keyshortcuts',shortcuts(i));
      dock.title=groups[i].map(keyName).join(' / ');
    });
    $('pauseGame').setAttribute('aria-keyshortcuts',shortcuts(3));
    $('pauseGame').title=getText().pause+' · '+groups[3].map(keyName).join(' / ');
    $('guideKeys').textContent=getText().guideKeys(labels.slice(0,3),labels[3]);
  }
  function draw(message=''){
    const t=getText(),labels=[...t.shapes,t.pause],keys=keyGroups(draft);
    for(const [i,row] of rows.entries()){
      const waiting=armed===i,caption=keyName(keys[i][0]);
      row.setAttribute('aria-pressed',String(waiting));
      row.querySelector('kbd').textContent=waiting?'…':caption;
      row.querySelector('small').textContent=keys[i].slice(1).map(keyName).join('  /  ');
      row.setAttribute('aria-label',labels[i]+' · '+caption+' · '+(waiting?t.cancelKey:t.changeKey));
    }
    for(const [i,button] of [...sets.children].entries()){
      button.setAttribute('aria-pressed',String(presets[i].every((k,j)=>draft.primary[j]===k)));
    }
    $('extraKeys').checked=draft.extras;
    $('saveKeys').disabled=armed!==-1;
    tips.classList.toggle('listening',armed!==-1);
    tips.textContent=message||(armed===-1?t.keyHelp:t.pressKey(labels[armed]));
  }
  function endCapture(message){armed=-1;draw(message)}
  function open(){
    draft={primary:live.primary.slice(),extras:live.extras};
    endCapture();dialog.showModal();dialog.scrollTop=0;
  }
  for(const trigger of document.querySelectorAll('[data-open-keys]'))trigger.addEventListener('click',open);
  for(const [i,row] of rows.entries()){
    row.onclick=()=>{row.focus({preventScroll:true});armed=armed===i?-1:i;draw()};
    row.onblur=()=>{if(armed===i)endCapture()};
  }
  for(const preset of presets){
    const button=document.createElement('button');
    button.type='button';button.textContent=preset.map(keyName).join(' ');
    button.onclick=()=>{
      draft.primary=preset.reduce((p,key,i)=>bindKey(p,i,key),draft.primary);
      endCapture();
    };
    sets.append(button);
  }
  $('extraKeys').onchange=e=>{draft.extras=e.target.checked;endCapture()};
  $('resetKeys').onclick=()=>{draft=defaults();endCapture(getText().resetHint)};
  $('closeKeys').onclick=()=>dialog.close();
  $('saveKeys').onclick=()=>{
    if(armed!==-1)return;
    live=draft;apply();
    if(storage.set('keys',JSON.stringify(live))===false){
      draw(getText().keysTemporary);
      $('closeKeys').focus();
      return;
    }
    dialog.close();
  };
  dialog.addEventListener('cancel',event=>{
    if(armed!==-1){event.preventDefault();endCapture()}
  });
  dialog.addEventListener('close',()=>{armed=-1});
  dialog.addEventListener('keydown',ev=>{
    if(armed===-1||ev.key==='Tab'||ev.isComposing)return;
    if(ev.ctrlKey||ev.altKey||ev.metaKey)return;
    ev.preventDefault();
    if(ev.repeat)return;
    if(ev.code==='Escape'){endCapture();return}
    const t=getText();
    if(!canBind(ev.code)){draw(t.badKey);return}
    const other=draft.primary.indexOf(ev.code);
    draft.primary=bindKey(draft.primary,armed,ev.code);
    endCapture(other!==-1&&other!==armed?t.swapHint:'');
  });
  return {
    get open(){return dialog.open},
    action:code=>groups.findIndex(keys=>keys.includes(code)),
    refresh(){apply();if(dialog.open)draw()}
  };
}
