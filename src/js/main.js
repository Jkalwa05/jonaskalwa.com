import { initNav } from './nav.js';
import { initContact } from './contact.js';
import { initContactForm } from './contact-form.js';
import { initDeck } from './deck.js';
import { state, root, glOn, glPossible } from './state.js';

initNav();
initContact();
initContactForm();
// Erst messen, wenn die Gestaltung da ist: Safari führt das Skript auf langsamen Leitungen vor dem Stylesheet aus.
await Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => !l.sheet).map(l => new Promise(done => { l.onload = l.onerror = done; })));
clearTimeout(window.__guard);

const deck = glPossible() && root.hasAttribute('data-deck') ? initDeck() : null;

// Unterseiten: Abschnitte blenden beim ersten Erscheinen ruhig ein. Verborgen ist vorher nichts, der Startwert gilt nur während der Bewegung.
if (root.classList.contains('motion')) {
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.animate([{ opacity: 0, transform: 'translateY(1.5rem)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' }); seen.unobserve(e.target); } }));
  document.querySelectorAll('[data-rise]').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) seen.observe(el); });
}
root.setAttribute('data-page-ready', '');
window.__deck = deck; // für Tests und scripts/render-stills.mjs

// Schalter „Animation“. Aus: sofort die ruhige Fassung an derselben Stelle. An: Seite neu laden, damit die 3D-Bühne startet.
let calm = null;
const motionSwitch = document.querySelector('.motion-switch');
if (motionSwitch) {
  const sections = [...document.querySelectorAll('main > [id]')];
  motionSwitch.setAttribute('aria-checked', String(glPossible()));
  motionSwitch.addEventListener('click', () => {
    const on = !glPossible();
    try { sessionStorage.setItem('animation', on ? 'an' : 'aus'); } catch { /* dann gilt die Wahl nur auf dieser Seite */ }
    const here = !on && deck ? document.querySelector('.layer.is-on')?.closest('section') : sections.filter(s => s.getBoundingClientRect().top < innerHeight / 2).pop();
    if (on) { if (here && root.hasAttribute('data-deck')) history.replaceState(null, '', here.id === 'start' ? location.pathname : '#' + here.id); location.reload(); return; }
    root.classList.remove('motion'); motionSwitch.setAttribute('aria-checked', 'false');
    calm?.(); if (deck) here?.scrollIntoView();
  });
  new IntersectionObserver(([e]) => { if (!glOn()) root.classList.toggle('at-end', e.isIntersecting); }).observe(document.querySelector('.site-footer'));
}

if (glPossible() && document.querySelector('[data-gl]')) {
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; state.pointer.x = e.clientX / innerWidth * 2 - 1; state.pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  // Ruhige Fassung ohne 3D: Standbilder statt Leinwand, normale Abschnitte.
  // Vorübergehend bei zu wenig Bildhöhe, endgültig wenn die Grafik ausfällt.
  let stage = null;
  const setStage = (on, forGood = false) => {
    if (forGood) { root.classList.remove('gl-ok'); stage = null; }
    root.classList.toggle('gl', on); root.classList.toggle('is-staged', on && !!stage); state.off = !on;
    deck?.refresh();
  };
  calm = () => setStage(false, true);
  addEventListener('resize', () => { const tall = innerHeight >= 540; if (glPossible() && tall !== glOn()) setStage(tall); });
  try {
    const { startStage } = await import('./gl/stage.js');
    state.off = !glOn();
    stage = await startStage({ state, scenes: deck?.scenes });
    stage.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setStage(false, true); });
    root.classList.toggle('is-staged', glOn());
    window.__stage = stage;
  } catch (err) {
    console.warn('3D-Bühne nicht verfügbar, zeige Standbilder.', err);
    setStage(false, true);
  }
}
