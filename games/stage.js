// The engine is always presented inside the common game page.
(() => {
  if (parent === window || !parent.gamePref) {
    location.replace('./' + location.search + location.hash);
    return;
  }
  document.documentElement.lang = parent.gamePref.current();
  document.addEventListener('pointerdown', parent.gamePref.closeMenus, {capture:true});
})();
