(() => {
 const dialog = document.querySelector('.b17-dialog');
 if (!dialog || typeof dialog.showModal !== 'function') return;
 const mq = matchMedia('(max-width: 1100px)');
 const view = dialog.querySelector('.b17-dialog-view');
 const frame = dialog.querySelector('.b17-dialog-frame');
 const image = frame.querySelector('img');
 const close = dialog.querySelector('.b17-dialog-close');
 const tools = dialog.querySelector('.b17-diagram-tools');
 const help = dialog.querySelector('.b17-dialog-help');
 const status = dialog.querySelector('.b17-diagram-status');
 const controls = Object.fromEntries([...tools.querySelectorAll('[data-zoom]')].map(b => [b.dataset.zoom, b]));
 const figures = [...document.querySelectorAll('.b17-zoom-trigger')].map(link => ({
  link, button: link.hasAttribute('data-diagram') ? link.nextElementSibling : null,
  href: link.getAttribute('href'), label: link.getAttribute('aria-label')
 }));
 let selected, trigger, scale = 1, fitW = 0, fitH = 0;
 const pointers = new Map();
 let blankPress = null;
 const limit = n => Math.max(1, Math.min(n, 4));
 const interactive = () => dialog.hasAttribute('data-interactive');
 const center = () => ({ x: view.clientWidth / 2, y: view.clientHeight / 2 });
 const inset = (viewport, fit, zoom) => Math.max(0, (viewport - fit * zoom) / 2);
 function size() {
  frame.style.width = fitW * scale + 'px';
  frame.style.height = fitH * scale + 'px';
  image.style.width = fitW * scale + 'px';
  image.style.height = fitH * scale + 'px';
  dialog.toggleAttribute('data-zoomed', scale > 1);
  for (const [name, b] of Object.entries(controls)) {
   b.setAttribute('aria-disabled', String(!fitW || (name === 'in' ? scale >= 4 : scale <= 1)));
  }
 }
 function fit() {
  if (!interactive() || !image.naturalWidth || !view.clientWidth || !view.clientHeight) return;
  const ratio = Math.min(view.clientWidth / image.naturalWidth, view.clientHeight / image.naturalHeight);
  fitW = Math.floor(image.naturalWidth * ratio);
  fitH = Math.floor(image.naturalHeight * ratio);
  scale = 1;
  size();
  view.scrollLeft = view.scrollTop = 0;
 }
 function zoom(next, from = center(), to = from) {
  if (!fitW) return;
  const w = view.clientWidth, h = view.clientHeight;
  const x = (view.scrollLeft + from.x - inset(w, fitW, scale)) / scale;
  const y = (view.scrollTop + from.y - inset(h, fitH, scale)) / scale;
  scale = limit(next);
  size();
  view.scrollLeft = x * scale + inset(w, fitW, scale) - to.x;
  view.scrollTop = y * scale + inset(h, fitH, scale) - to.y;
 }
 function announce() {
  status.textContent = scale === 1 ? 'Fit to view' : Math.round(scale * 100) + '% of fit size';
 }
 function mode() {
  const diagram = Boolean(mq.matches && selected?.button);
  dialog.toggleAttribute('data-interactive', diagram);
  tools.hidden = help.hidden = !diagram;
  if (diagram) {
   view.tabIndex = 0;
   view.setAttribute('role', 'region');
   view.setAttribute('aria-label', 'Zoomable diagram');
   view.setAttribute('aria-describedby', help.id);
   fit();
  } else {
   for (const name of ['tabindex', 'role', 'aria-label', 'aria-describedby']) view.removeAttribute(name);
   frame.removeAttribute('style');
   image.removeAttribute('style');
   dialog.removeAttribute('data-zoomed');
  }
 }
 function sync() {
  for (const item of figures) {
   if (mq.matches) {
    item.link.removeAttribute('href');
    item.link.removeAttribute('aria-label');
   } else {
    item.link.setAttribute('href', item.href);
    item.link.setAttribute('aria-label', item.label);
   }
   if (item.button) item.button.hidden = !mq.matches;
  }
  if (dialog.open) {
   if (mq.matches && !selected?.button) dialog.close();
   else { mode(); close.focus(); }
  }
 }
 function open(item, source) {
  if (dialog.open) return;
  selected = item;
  trigger = source;
  scale = 1;
  fitW = fitH = 0;
  status.textContent = '';
  image.alt = item.link.querySelector('img').alt;
  image.src = item.href;
  dialog.showModal();
  document.body.classList.add('b17-image-dialog-open');
  mode();
  close.focus();
 }
 for (const item of figures) {
  item.link.addEventListener('click', event => {
   if (mq.matches || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
   event.preventDefault();
   open(item, item.link);
  });
  item.button?.addEventListener('click', () => open(item, item.button));
 }
 for (const [name, button] of Object.entries(controls)) {
  button.addEventListener('click', () => {
   if (button.getAttribute('aria-disabled') === 'true') return;
   zoom(name === 'reset' ? 1 : scale * (name === 'in' ? 1.5 : 1 / 1.5));
   announce();
  });
 }
 image.addEventListener('load', fit);
 mq.addEventListener('change', sync);
 window.addEventListener('resize', () => { if (dialog.open) fit(); });
 close.addEventListener('click', () => dialog.close());
 const blankTarget = target => target === view || target === frame;
 dialog.addEventListener('pointerdown', event => {
  // Keep one candidate per primary press. Any second touch invalidates it.
  if (!event.isPrimary) { blankPress = null; return; }
  blankPress = (event.target === dialog || blankTarget(event.target)) && event.button === 0
   ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
 });
 dialog.addEventListener('pointermove', event => {
  if (blankPress?.id === event.pointerId &&
      Math.hypot(event.clientX - blankPress.x, event.clientY - blankPress.y) > 5) blankPress = null;
 });
 dialog.addEventListener('pointercancel', () => { blankPress = null; });
 dialog.addEventListener('click', event => {
  if (blankPress && (event.target === dialog || blankTarget(event.target)) &&
      Math.hypot(event.clientX - blankPress.x, event.clientY - blankPress.y) <= 5) dialog.close();
  blankPress = null;
 });
 dialog.addEventListener('close', () => {
  document.body.classList.remove('b17-image-dialog-open');
  image.removeAttribute('src');
  image.alt = '';
  pointers.clear();
  blankPress = null;
  const visible = mq.matches ? selected?.button : selected?.link;
  if (visible) (visible === trigger ? trigger : visible).focus({preventScroll:true});
  else {
   const figure = selected?.link.closest('figure');
   if (figure) {
    figure.tabIndex = -1;
    figure.focus({preventScroll:true});
    figure.addEventListener('blur', () => figure.removeAttribute('tabindex'), {once:true});
   }
  }
  trigger = selected = null;
  mode();
 });
 view.addEventListener('keydown', event => {
  if (!interactive() || scale <= 1) return;
  const movement = {ArrowLeft: [-42, 0], ArrowRight: [42, 0], ArrowUp: [0, -42], ArrowDown: [0, 42]}[event.key];
  if (!movement) return;
  event.preventDefault();
  view.scrollLeft += movement[0];
  view.scrollTop += movement[1];
 });
 function point(event) {
  const rect = view.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
 }
 const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
 const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
 view.addEventListener('pointerdown', event => {
  if (!interactive() || !fitW || pointers.size >= 2 || event.button !== 0) return;
  if (scale <= 1 && event.pointerType === 'mouse') return;
  // Keep the original blank target at fit size, while tracking both fingers.
  const capture = !blankTarget(event.target) || scale > 1;
  pointers.set(event.pointerId, point(event));
  if (capture) view.setPointerCapture(event.pointerId);
 });
 view.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return;
  const before = [...pointers.values()];
  pointers.set(event.pointerId, point(event));
  const after = [...pointers.values()];
  if (before.length === 2) {
   const start = distance(...before);
   if (start > 2) zoom(scale * distance(...after) / start, midpoint(...before), midpoint(...after));
  } else if (scale > 1) {
   view.scrollLeft += before[0].x - after[0].x;
   view.scrollTop += before[0].y - after[0].y;
  }
 });
 for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  view.addEventListener(type, event => {
   if (pointers.size === 2 && pointers.has(event.pointerId)) announce();
   pointers.delete(event.pointerId);
  });
 }
 sync();
})();
