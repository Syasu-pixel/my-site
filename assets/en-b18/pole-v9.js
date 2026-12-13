(() => {
  const movie = document.getElementById('pole-v9');
  const button = document.getElementById('pole-v9-toggle');
  if (!movie || !button) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, hold = false, programPause = 0;
  function label() {
    button.textContent = movie.paused ? '▶ Play animation' : 'Ⅱ Pause animation';
  }
  function stop() {
    if (!movie.paused) {
      programPause++;
      movie.pause();
    }
  }
  function play() {
    movie.muted = true;
    movie.play().catch(label);
  }
  function sync() {
    if (!visible || document.hidden) stop();
    else if (!hold && !motion.matches && movie.paused) play();
  }
  movie.addEventListener('play', () => { hold = false; label(); });
  movie.addEventListener('pause', () => {
    if (programPause) programPause--;
    else hold = true;
    label();
  });
  button.addEventListener('click', () => {
    if (movie.paused) { hold = false; play(); }
    else { hold = true; movie.pause(); }
  });
  label();
  button.hidden = false;
  movie.loop = !motion.matches;
  motion.addEventListener?.('change', () => {
    movie.loop = !motion.matches;
    if (motion.matches) stop();
    else sync();
  });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .25;
      sync();
    }, { threshold: [0, .25] }).observe(movie);
  }
})();
