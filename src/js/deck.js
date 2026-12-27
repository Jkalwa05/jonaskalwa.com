// Die Startseite als Folge fester Szenen: eine Geste, ein Sprung. Das Tempo bestimmt die Szene, nicht die Scrollgeschwindigkeit.
// Die echte Scrollposition läuft mit, damit Bildlaufleiste, Anker und Zurück-Taste normal funktionieren.
import { state, root, glOn, clamp, smooth, lerp } from './state.js';
import { createWheelGesture } from './gesture.js';

const ease = x => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

export function initDeck() {
  const scenes = [...document.querySelectorAll('main > .scene')];
  const footer = document.querySelector('.site-footer');
  let count = 0;
  const bases = scenes.map(el => { const base = count; count += Number(el.style.getPropertyValue('--n')); return { el, base }; });
  const layers = [...document.querySelectorAll('.layer')].map(el => {
    const { base } = bases.find(b => b.el.contains(el));
    return { el, at: base + Number(el.dataset.at) };
  });
  const last = count; // letzte Station: der Fuß der Seite
  const gl = Object.fromEntries(layers.filter(l => l.el.dataset.gl).map(l => [l.el.dataset.gl, l.at]));
  // Wie lange der Weg zwischen zwei Szenen dauert, in Sekunden. Große Verwandlungen bekommen mehr Zeit.
  const time = { [gl['cursor-hero']]: 2.6, [gl.split - 1]: 1.9, [gl.split]: 1.8, [gl.phone]: 1.9, [gl.ring]: 2 };
  const seconds = (a, b) => time[Math.min(a, b)] ?? 1.6;

  let H = 1, F = 1, run = null, queued = 0, locked = false, settle = 0;
  const px = t => (t <= last - 1 ? t * H : (last - 1) * H + (t - last + 1) * F);
  const toT = y => (y <= (last - 1) * H ? y / H : last - 1 + (y - (last - 1) * H) / F);
  const measure = () => { H = scenes[0].offsetHeight || innerHeight; F = Math.max(1, root.scrollHeight - innerHeight - (last - 1) * H); };

  const links = [...document.querySelectorAll('.deck-nav a')];
  const nextButton = document.querySelector('.deck-next');
  const veil = document.createElement('div'); veil.className = 'veil'; document.body.append(veil);

  function draw() {
    const t = state.t;
    for (const l of layers) {
      const d = t - l.at, on = 1 - smooth(Math.abs(d), 0.08, 0.42);
      l.el.style.setProperty('--on', on.toFixed(3));
      l.el.classList.toggle('is-on', Math.abs(d) < 0.3);
    }
    const near = Math.round(t);
    let current = 0; bases.forEach((b, i) => { if (near >= b.base) current = i; });
    links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    root.classList.toggle('at-end', near >= last);
  }
  const set = t => { state.t = t; scrollTo({ top: px(t), behavior: 'instant' }); draw(); };

  function tick(now) {
    if (!run) return;
    const k = clamp((now - run.start) / run.ms);
    set(k === 1 ? run.to : lerp(run.from, run.to, ease(k)));
    if (k < 1) { requestAnimationFrame(tick); return; }
    run = null;
    if (queued) { const q = queued; queued = 0; step(q); }
  }
  function slide(to, sec) {
    if (to === state.t) return;
    run = { from: state.t, to, ms: sec * 1000, start: performance.now() };
    requestAnimationFrame(tick);
  }
  /** Eine Szene weiter oder zurück. Eine zweite Geste kurz vor dem Ziel wird vorgemerkt. */
  function step(dir) {
    if (locked) return;
    if (run) { if ((performance.now() - run.start) / run.ms > 0.55 && run.to - run.from > 0 === dir > 0) queued = dir; return; }
    const from = Math.round(state.t), to = clamp(from + dir, 0, last);
    if (to !== from) slide(to, seconds(from, to));
  }
  /** Direkter Sprung: Nachbarn laufen normal, weitere Wege blenden kurz ab, statt durch alle Szenen zu rasen. */
  async function go(to, instant = false) {
    to = clamp(to, 0, last); queued = 0;
    if (instant) { run = null; set(to); return; }
    if (run || to === state.t) return;
    if (Math.abs(to - state.t) <= 1) { slide(to, seconds(Math.round(state.t), to)); return; }
    locked = true; veil.classList.add('is-on');
    await new Promise(r => setTimeout(r, 260));
    set(to); await new Promise(r => setTimeout(r, 120));
    veil.classList.remove('is-on'); locked = false;
  }

  const active = () => glOn() && !menu;
  let menu = false;
  document.addEventListener('kalwa:menu', e => { menu = e.detail; });

  const wheel = createWheelGesture();
  addEventListener('wheel', e => {
    if (!glOn() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // Zoomen und Zurückwischen gehören dem Browser
    e.preventDefault();
    if (menu) return;
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1;
    const dir = wheel(e.deltaY * unit, e.timeStamp);
    if (dir) step(dir);
  }, { passive: false });

  let touch = null;
  addEventListener('touchstart', e => { touch = active() && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!active() || e.touches.length > 1) { touch = null; return; }
    if (e.cancelable) e.preventDefault();
    if (!touch) return;
    const dx = touch.x - e.touches[0].clientX, dy = touch.y - e.touches[0].clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 32) return;
    touch = null; step(Math.sign(Math.abs(dy) >= Math.abs(dx) ? dy : dx)); // hoch oder nach links: weiter
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
    const onControl = e.target.closest?.('a,button,input,textarea,select');
    const dir = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, ' ': onControl ? 0 : e.shiftKey ? -1 : 1 }[e.key];
    if (dir) { e.preventDefault(); if (!e.repeat) step(dir); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(last); }
  });

  // Bildlaufleiste oder Browsersprung: mitgehen und danach in der nächsten Szene einrasten.
  addEventListener('scroll', () => {
    if (!glOn() || run || Math.abs(scrollY - px(state.t)) < 2) return;
    state.t = clamp(toT(scrollY), 0, last); draw();
    clearTimeout(settle); settle = setTimeout(() => { if (!run && glOn()) slide(Math.round(state.t), 0.5); }, 160);
  }, { passive: true });

  const sceneOf = el => {
    const layer = layers.find(l => l.el.contains(el));
    if (layer) return layer.at;
    return footer.contains(el) ? last : null;
  };
  document.addEventListener('focusin', e => { if (!glOn()) return; const to = sceneOf(e.target); if (to !== null && to !== Math.round(run ? run.to : state.t)) go(to, true); });
  const target = hash => (hash === '#top' ? 0 : bases.find(b => '#' + b.el.id === hash)?.base);
  document.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // neuer Tab bleibt möglich
    const a = e.target.closest?.('a[href^="#"],a.brand'); if (!a || !glOn()) return;
    const to = a.matches('.brand') ? 0 : target(a.getAttribute('href')); if (to === undefined) return;
    e.preventDefault(); go(to);
  });
  nextButton.addEventListener('click', () => step(1));

  const refresh = () => {
    if (glOn()) { measure(); run = null; set(clamp(Math.round(state.t), 0, last)); }
    else { layers.forEach(l => l.el.removeAttribute('style')); root.classList.remove('at-end'); }
  };
  addEventListener('resize', refresh);
  // Ändert sich eine Höhe nachträglich (etwa durch die Schrift im Fuß), gelten sofort die neuen Maße.
  const sizes = new ResizeObserver(() => { if (run) measure(); else refresh(); });
  sizes.observe(scenes[0]); sizes.observe(footer);
  measure();
  history.scrollRestoration = 'manual';
  const saved = history.state?.scene; // Zurück-Taste: dieselbe Szene wie beim Verlassen
  addEventListener('pagehide', () => { try { history.replaceState({ ...history.state, scene: Math.round(state.t) }, ''); } catch { /* ohne Verlauf kein Problem */ } });
  state.t = clamp(target(location.hash) ?? saved ?? 0, 0, last);
  refresh();
  return { step, go, refresh, scenes: gl, last };
}
