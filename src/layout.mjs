import { esc } from './lib-html.mjs';
import { NAV, isCurrent } from './pages/index.mjs';

// Läuft vor dem ersten Bild: Bewegung nur, wenn sie erlaubt ist; 3D nur mit WebGL2 und genug Bildhöhe
// (bei 200 % Zoom oder quer gehaltenem Handy würden fixierte Szenen sonst Text abschneiden).
// Springt app.js nicht an, fällt die Seite nach 5 s auf die ruhige Fassung ohne Animation zurück.
const bootScript = `(function(d,w){var c=d.documentElement,k=c.classList,a=null;k.add('js');try{a=sessionStorage.getItem('animation')}catch(e){}var on=a?a==='an':!matchMedia('(prefers-reduced-motion: reduce)').matches;if(on)k.add('motion');try{var g=d.createElement('canvas').getContext('webgl2');if(g){k.add('gl-can');if(on){k.add('gl-ok');if(innerHeight>=540)k.add('gl')}var x=g.getExtension('WEBGL_lose_context');x&&x.loseContext()}}catch(e){}w.__guard=setTimeout(function(){k.remove('motion','gl','gl-ok','gl-can')},5000)})(document,window)`;

export function header(site, path = '/') {
  const links = NAV.map(p => {
    const current = isCurrent(path, p.path) ? ' aria-current="page"' : '';
    return `<a href="${p.path}"${current}>${esc(p.nav)}</a>`;
  }).join('');
  return `<header class="site-header">
  <a class="brand" href="/" aria-label="${esc(site.name)}, Startseite">kalwa software</a>
  <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="navigation" aria-label="Menü öffnen"><span></span><span></span></button>
  <nav id="navigation" class="main-nav" aria-label="Hauptnavigation">
    ${links}
    <a class="button button--small button--ghost" href="/kontakt/">Projekt besprechen</a>
  </nav>
</header>`;
}

export function footer(site) {
  const col = (title, items) => `<div class="footer-col"><h2>${esc(title)}</h2><ul>${items.map(([href, label, ext]) => `<li><a href="${href}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(label)}${ext ? '<span class="sr-only"> (öffnet in neuem Tab)</span>' : ''}</a></li>`).join('')}</ul></div>`;
  return `<footer class="site-footer">
  <div class="wrap footer-top">
    <div class="footer-brand">
      <p class="footer-tagline">${esc(site.tagline)}</p>
      <a class="link" href="mailto:${site.email}">${esc(site.email)}</a>
    </div>
    ${col('Projekte', [['/projekte/polarstahl/', 'Polarstahl'], ['/projekte/ak-rund-ums-haus/', 'AK rund ums Haus'], ['/projekte/objelis/', 'objelis']])}
    ${col('Kalwa Software', [['/leistungen/', 'Leistungen'], ['/ueber-mich/', 'Über mich'], ['/lebenslauf/', 'Lebenslauf'], ['/kontakt/', 'Kontakt']])}
    ${col('Woanders', [[site.links.linkedin, 'LinkedIn', true], [site.links.github, 'GitHub', true]])}
    ${col('Rechtliches', [['/impressum/', 'Impressum'], ['/datenschutz/', 'Datenschutz']])}
  </div>
  <div class="wrap footer-bottom">
    <span>© 2026 Jonas Kalwa</span>
    <span>Vechta / Osnabrück</span>
    <a href="#top">Nach oben</a>
  </div>
  <p class="wordmark" aria-hidden="true">kalwa software</p>
</footer>`;
}

/** Schalter „Animation“: aus heißt normale Seite mit Standbildern und gewöhnlichem Scrollen. Die Wahl gilt, bis der Tab geschlossen wird. */
const motionSwitch = `<button class="motion-switch" type="button" role="switch" aria-checked="true">Animation<i aria-hidden="true"></i></button>`;

/** Sichtbarer Knopf für den Sprung zur nächsten Szene; Wischen, Mausrad und Pfeiltasten tun dasselbe. */
const nextButton = `<button class="deck-next" type="button" aria-label="Nächste Szene"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M8 2.5v10.5M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>`;

export function document({ site, title, description, path, body, sections = '', deck = false, noindex = false }) {
  return `<!doctype html>
<html lang="de"${deck ? ' data-deck' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="dark">
${noindex ? '<meta name="robots" content="noindex,nofollow">\n' : ''}<script>${bootScript}</script>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/kalwa-display.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/styles.css">
<script type="module" src="/app.js"></script>
</head>
<body id="top">
<a class="skip-link" href="#inhalt">Zum Inhalt springen</a>
${header(site, path)}
${body.includes('data-gl=') ? `<div class="controls">${motionSwitch}${deck ? nextButton : ''}</div>` : ''}
${sections}
<main id="inhalt">
${body}
</main>
${footer(site)}
</body>
</html>
`;
}
