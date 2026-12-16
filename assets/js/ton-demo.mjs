export function sampleTon(time, interrupted) {
  const t = Math.max(0, Math.min(7, Number(time) || 0));
  const input = !interrupted || t < 2 || t >= 3;
  const origin = interrupted && t >= 3 ? 3 : 0;
  const elapsed = input ? Math.min(3, t - origin) : 0;
  return { input, elapsed, output: input && elapsed >= 3 };
}
for (const fig of (typeof document === "undefined" ? [] : document.querySelectorAll("[data-ton]"))) {
  const control = fig.querySelector("input");
  const play = fig.querySelector("[data-play]");
  const position = fig.querySelector("output");
  const sections = Array.from(fig.querySelectorAll("[data-case]")).map(section => ({
    interrupted: section.dataset.case === "gap",
    readInput: section.querySelector("[data-in]"),
    readElapsed: section.querySelector("[data-et]"),
    readOutput: section.querySelector("[data-q]"),
    hands: section.querySelectorAll("[data-hand]"),
  }));
  let frame = 0, playing = false, started = 0, origin = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const render = (t) => {
    control.value = t.toFixed(1);
    control.setAttribute("aria-valuetext", t.toFixed(1) + " seconds");
    position.value = t.toFixed(1) + " s";
    for (const s of sections) {
      const state = sampleTon(t, s.interrupted);
      window.markLadder?.(s.readInput.closest("[data-case]"),{M0:state.input,T0:state.output},{T0:state.output,Y0:state.input && state.output});
      s.readInput.textContent = state.input ? "ON" : "OFF";
      s.readElapsed.textContent = state.elapsed.toFixed(1) + " s";
      s.readOutput.textContent = state.output ? "ON" : "OFF";
      s.readOutput.dataset.active = String(state.output);
      for (const hand of s.hands) hand.setAttribute("transform", "translate(" + Math.min(699, 100*t) + " 0)");
    }
  };
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    playing = false;
    play.textContent = "Play";
  };
  const tick = (now) => {
    if (!playing) return;
    const t = Math.min(7, Math.floor((origin + (now - started) / 1000) * 10) / 10);
    render(t);
    if (t === 7) stop(); else frame = requestAnimationFrame(tick);
  };
  play.addEventListener("click", () => {
    if (playing) return stop();
    origin = Number(control.value);
    if (origin >= 7) origin = 0;
    render(origin);
    playing = true;
    play.textContent = "Pause";
    started = performance.now();
    frame = requestAnimationFrame(tick);
  });
  control.addEventListener("input", () => { stop(); render(Number(control.value)); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  reduced.addEventListener("change", event => { if (event.matches) stop(); });
  fig.querySelector(".ton-controls").hidden = false;
  fig.querySelectorAll(".ton-values").forEach(el => { el.hidden = false; });
  fig.dataset.ready = "true";
  render(0);
}
