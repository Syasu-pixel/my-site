document.addEventListener('DOMContentLoaded', () => {
  const dialog = document.querySelector('.b05-zoom');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const expanded = dialog.querySelector('img');
  const closeButton = dialog.querySelector('.b05-zoom-close');
  if (!expanded || !closeButton) return;
  let opener = null;
  const close = () => { if (dialog.open) dialog.close(); };
  closeButton.addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => {
    expanded.removeAttribute('src');
    expanded.alt = '';
    const previous = opener;
    opener = null;
    if (previous?.isConnected) previous.focus({preventScroll:true});
  });
  // Blank space both around the dialog and inside its frame closes it.
  // A pointer gesture that began on the image does not dismiss on release.
  let beganOnImage = false;
  dialog.addEventListener('pointerdown', event => { beganOnImage = expanded.contains(event.target); });
  dialog.addEventListener('click', event => {
    const wasImage = beganOnImage;
    beganOnImage = false;
    if (event.detail === 0 || wasImage || expanded.contains(event.target) || event.target.closest('button, a')) return;
    close();
  });
  for (const link of document.querySelectorAll('.editorial-figure a, .b05-real-art a')) {
    const source = link.querySelector('img');
    if (!source) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || dialog.open) return;
      event.preventDefault();
      opener = link;
      expanded.src = source.currentSrc || source.src;
      expanded.alt = source.alt;
      dialog.showModal();
      closeButton.focus();
    });
  }
});
