/* Keep this article's desktop contents control in the same sticky column as its cards.
   The common contents component still owns the dialog, scroll lock and navigation. */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';
  const rail = document.querySelector('aside.side-rail');
  const button = document.querySelector('.dc-toc-button');
  const dialog = document.querySelector('#dc-toc-dialog');
  if (!rail || !button || !dialog) return;
  const wide = matchMedia('(min-width: 1181px)');
  function alignContents() {
    if (dialog.open) return;
    const parent = wide.matches ? rail : document.body;
    if (button.parentElement === parent) return;
    const hadFocus = document.activeElement === button;
    if (wide.matches) rail.prepend(button);
    else dialog.before(button);
    if (hadFocus) button.focus({preventScroll: true});
  }
  alignContents();
  new MutationObserver(alignContents).observe(document.body, {childList:true});
  wide.addEventListener('change', alignContents);
  dialog.addEventListener('close', alignContents);
}, {once:true});
