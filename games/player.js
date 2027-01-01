// One persistent game frame per page. Only the surrounding copy changes language.
(() => {
  const {key, auto, ja, title, description} = window.arcadeInit;
  let {lang, selected} = window.arcadeInit;
  delete window.arcadeInit;
  const en = document.getElementById('en');
  const view = document.getElementById('view');
  const help = view.querySelector('.game-help');
  const frame = document.createElement('iframe');

  function closeMenus() {
    view.querySelector('.dc-icon-button[aria-expanded="true"]')?.click();
  }
  function updateLinks() {
    const url = '/games/' + (selected === 'auto' ? '' : '?lang=' + lang);
    view.querySelectorAll('[data-arcade], .game-bar a:first-child').forEach(a => a.href = url);
    frame.title = view.querySelector('.game-bar h1').textContent;
  }
  function translateShell() {
    const english = lang === 'en';
    const source = english ? en.content : ja;
    document.documentElement.lang = lang;
    document.title = english ? en.dataset.title : title;
    document.querySelector('meta[name="description"]').content = english ? en.dataset.description : description;
    view.querySelector('header').dataset.lang = lang;

    // Retain the common menu, theme and search listeners and the live game.
    const fields = '.dc-brand, .dc-consult, .dc-icon-button, .dc-search-form, .search-box-input, .dc-menu-drawer, .dc-contact';
    const originals = source.querySelectorAll(fields);
    view.querySelectorAll(fields).forEach((node, i) => {
      for (const attr of ['aria-label','placeholder','href']) {
        if (originals[i].hasAttribute(attr)) node.setAttribute(attr, originals[i].getAttribute(attr));
      }
    });
    const copy = '.dc-brand span, .dc-consult strong, .arc-nav span, .dc-icon-button span, .dc-search-label, .dc-submit, .search-box-empty, .dc-contact span:first-child, .dc-language, .dc-country-settings, .game-bar, .game-help';
    const translated = source.querySelectorAll(copy);
    view.querySelectorAll(copy).forEach((node,i) => node.replaceChildren(...translated[i].cloneNode(true).childNodes));
    // The optional My Page overlay retains the existing live shell and game frame.
    // Copy only its localized header links; with entrances disabled none are present.
    for (const field of ['.dc-member', '.dc-account-menu', '.dc-consult-menu']) {
      const link = view.querySelector(field);
      const counterpart = source.querySelector(field);
      if (!link && !counterpart) continue;
      if (!link || !counterpart) throw Error('Inconsistent member header');
      link.setAttribute('href', counterpart.getAttribute('href'));
      link.replaceChildren(...counterpart.cloneNode(true).childNodes);
    }
    view.querySelector('footer').replaceWith(source.querySelector('footer').cloneNode(true));
    view.querySelector('.search-box-input').value = '';
    view.querySelector('.search-box-panel').hidden = true;
    document.dispatchEvent(new CustomEvent('dc:arcade-language-change'));
  }
  function select(choice) {
    if (!['ja','en','auto'].includes(choice)) return;
    closeMenus();
    try {
      if (choice === 'auto') localStorage.removeItem(key);
      else localStorage.setItem(key,choice);
    } catch {}
    selected = choice;
    const next = choice === 'auto' ? auto : choice;
    if (next !== lang) {
      lang = next;
      translateShell();
      frame.contentWindow.dispatchEvent(new Event('arcade-language'));
    }
    updateLinks();
    frame.contentWindow.postMessage({type:'denko-locale', value:lang},location.origin);
  }
  window.gamePref = {select, closeMenus, current:() => lang, mode:() => selected};
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
    if (event.data?.type === 'denko-select') select(event.data.value);
  });
  view.addEventListener('click', event => {
    const button = event.target.closest('[data-pick], [data-help], [data-dismiss]');
    if (!button) return;
    event.preventDefault();
    if (button.hasAttribute('data-pick')) select(button.dataset.pick);
    else if (button.hasAttribute('data-help')) help.showModal();
    else help.close();
  });
  function openGuide() {
    if (location.hash === '#how' && !help.open) help.showModal();
  }
  // Only the catalogue’s How to play link opens a guide before play.
  if (location.hash === '#how') document.body.setAttribute('data-intro-guide', '');
  help.addEventListener('close', () => {
    document.body.removeAttribute('data-intro-guide');
    if (location.hash === '#how') history.replaceState(history.state,'',location.pathname+location.search);
    frame.focus();
  });
  window.addEventListener('hashchange',openGuide);
  frame.allowFullscreen = true;
  frame.src = 'play.html';
  updateLinks();
  view.querySelector('.play-area').appendChild(frame);
  openGuide();
})();
