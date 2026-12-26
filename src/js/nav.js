// Kopf und Menü: aria-expanded, Escape, Fokus, Breakpoint.
export function initNav() {
  const header = document.querySelector('.site-header');
  const button = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  const isOpen = () => button?.getAttribute('aria-expanded') === 'true';
  function setOpen(open, returnFocus = false) {
    if (!button || !nav) return;
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    nav.classList.toggle('is-open', open);
    document.dispatchEvent(new CustomEvent('kalwa:menu', { detail: open }));
    if (!open && returnFocus) button.focus();
  }
  button?.addEventListener('click', () => setOpen(!isOpen()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) setOpen(false, true); });
  nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  matchMedia('(min-width: 900px)').addEventListener('change', () => { if (isOpen()) setOpen(false); });
  header?.addEventListener('focusout', e => { if (isOpen() && e.relatedTarget && !header.contains(e.relatedTarget)) setOpen(false); });
  // Auf normalen Seiten bekommt der Kopf Grund, sobald Inhalt darunter durchläuft.
  if (document.documentElement.hasAttribute('data-deck')) return;
  const update = () => header?.classList.toggle('is-solid', scrollY > 12);
  addEventListener('scroll', update, { passive: true }); update();
}
