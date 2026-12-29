// The engine is always presented inside the common game page.
(() => {
  let allowed = false;
  try {
    allowed = parent !== window && !!parent.gamePref &&
      parent.arcadeAccess?.active(location.pathname.split('/')[2]);
  } catch { /* Frames on other origins cannot authorise a game. */ }
  if (!allowed) {
    window.stop();
    location.replace('./' + location.search + location.hash);
    return;
  }
  document.documentElement.lang = parent.gamePref.current();
  document.addEventListener('pointerdown', parent.gamePref.closeMenus, {capture:true});
})();
