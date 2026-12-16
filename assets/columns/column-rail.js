(() => {
  const rail = document.getElementById('column-rail');
  if (!rail) return;
  const find = selector => rail.querySelector(selector);
  const items = [...find('template').content.querySelectorAll('a')];
  const cover = find('.dc-column-cover'), image = cover.querySelector('img');
  const title = find('.dc-column-title'), count = find('.dc-column-count');
  const toggle = find('.dc-column-play'), dialog = find('dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer, visible = false, hovering = false, paused = reduced.matches;

  function schedule() {
    clearTimeout(timer);
    toggle.dataset.stopped = String(paused);
    toggle.title = paused ? toggle.dataset.play : toggle.dataset.pause;
    toggle.setAttribute('aria-label', toggle.title);
    if (!paused && visible && !hovering && !document.hidden && !dialog.open) {
      timer = setTimeout(() => move(1), 7000);
    }
  }
  function move(step, manual = false) {
    if (manual) paused = true;
    index = (index + step + items.length) % items.length;
    const item = items[index];
    title.setAttribute('aria-live', manual ? 'polite' : 'off');
    title.lang = item.lang;
    title.textContent = item.textContent;
    title.href = cover.href = item.href;
    image.src = item.dataset.cover;
    count.textContent = (index + 1) + ' / ' + items.length;
    schedule();
  }
  if (typeof dialog.showModal === 'function') {
    cover.setAttribute('aria-haspopup', 'dialog');
    cover.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Preview cover' : '表紙を拡大');
    cover.removeAttribute('aria-labelledby');
    cover.querySelector('svg').removeAttribute('hidden');
    cover.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      find('dialog img').src = image.src;
      find('dialog strong').textContent = title.textContent;
      find('dialog strong').lang = title.lang;
      find('dialog a').href = title.href;
      dialog.showModal();
      schedule();
    });
    find('dialog button').onclick = () => dialog.close();
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', schedule);
  }
  if (items.length < 2) return;
  rail.querySelectorAll('[data-move]').forEach(button => {
    button.onclick = () => move(Number(button.dataset.move), true);
  });
  toggle.onclick = () => { paused = !paused; schedule(); };
  rail.addEventListener('focusin', e => {
    if (e.target !== toggle && !dialog.contains(e.target)) { paused = true; schedule(); }
  });
  rail.addEventListener('keydown', e => {
    if (dialog.open || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    move(e.key === 'ArrowLeft' ? -1 : 1, true);
  });
  let start;
  cover.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  cover.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0], dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      if (e.cancelable) e.preventDefault();
      move(dx < 0 ? 1 : -1, true);
    }
    start = null;
  }, {passive:false});
  rail.addEventListener('pointerenter', e => { hovering = e.pointerType === 'mouse'; schedule(); });
  rail.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => { if (reduced.matches) { paused = true; schedule(); } });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .4;
    schedule();
  }, {threshold:[0,.4]}).observe(rail);
  schedule();
  find('.dc-column-controls').hidden = false;
})();
