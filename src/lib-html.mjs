// Kleine HTML-Helfer für die Seitenvorlagen.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Setzt ein einzelnes Wort in die eigene Akzentschrift. */
export const loop = word => `<span class="loop">${esc(word)}</span>`;

/** Bild mit gestaffelten Größen bis 3840 px. small: eigenes Hochformat für schmale Bildschirme. */
export function img(asset, { className = '', priority = false, sizes = '100vw', small = null } = {}) {
  const attr = `${className ? ` class="${className}"` : ''} alt="${esc(asset.alt)}" decoding="async"${priority ? ' fetchpriority="high"' : ' loading="lazy"'}`;
  if (asset.src) return `<img src="${asset.src}" width="${asset.width}" height="${asset.height}"${attr}>`;
  const set = a => a.widths.map(w => `/assets/${a.base}-${w}.webp ${w}w`).join(', ');
  const mid = asset.widths[1];
  const tag = `<img src="/assets/${asset.base}-${mid}.webp" srcset="${set(asset)}" sizes="${sizes}" width="${mid}" height="${Math.round(mid * asset.ratio[1] / asset.ratio[0])}"${attr}>`;
  return small ? `<picture><source media="(max-width: 599px)" srcset="${set(small)}" sizes="100vw">${tag}</picture>` : tag;
}

/** Standbild der 3D-Szene für alle, bei denen keine Animation läuft. */
export const still = (name, cls = '') => `<img class="still ${cls}" src="/assets/still-${name}-1600.webp" srcset="/assets/still-${name}-960.webp 960w, /assets/still-${name}-1600.webp 1600w, /assets/still-${name}-3200.webp 3200w" sizes="(min-width: 900px) 60vw, 100vw" width="1600" height="1600" alt="" loading="lazy" decoding="async">`;

export const arrow = '<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
export const ext = (href, text, cls = 'link') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${esc(text)}<span class="sr-only"> (öffnet in neuem Tab)</span> ${arrow}</a>`;

/** mailto-Link mit vorbereitetem Entwurf; öffnet nur das Mailprogramm der besuchenden Person. */
export function mailto(site, subject = 'Projektanfrage', body = 'Hallo Jonas,\n\nich möchte mit dir über folgende Aufgabe sprechen:\n\n\n\nViele Grüße') {
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Themen des Kontaktformulars; der Schlüssel steht in Links als ?thema=… und wählt das Thema vor. */
export const TOPICS = [
  ['website', 'Website'],
  ['software', 'Individuelle Software'],
  ['automation', 'Automatisierung & KI'],
  ['objelis', 'objelis'],
  ['anderes', 'Etwas anderes'],
];

/** Link auf das Kontaktformular, optional mit vorgewähltem Thema. */
export const contactLink = (topic = '') => topic ? `/kontakt/?thema=${topic}` : '/kontakt/';
