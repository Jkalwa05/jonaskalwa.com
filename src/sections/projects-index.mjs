import { esc, img, loop } from '../lib-html.mjs';

/** Breites Standbild der 3D-Szene */
const wide = (name, alt) => ({ base: `still-${name}-breit`, widths: [960, 1600, 3200], ratio: [16, 10], alt });

/** Projekte-Übersicht: je Projekt eine breite Zeile, die auf die eigene Seite führt. */
export default function projectsIndex(site) {
  const a = site.assets;
  const rows = [
    { href: '/projekte/polarstahl/', cut: true, image: a.psStart, title: 'Polarstahl', kind: 'Kunde, Onlineshop', text: 'Designmöbel und Wohnaccessoires aus Stahl und Holz, handgefertigt in Damme.' },
    { href: '/projekte/ak-rund-ums-haus/', cut: true, image: a.akStart, title: 'AK rund ums Haus', kind: 'Kunde, Website und lokale Suche', text: 'Der Handwerksbetrieb meines Vaters in Vechta, dazu die gedruckten Visitenkarten.' },
    { href: '/projekte/objelis/', image: wide('objelis', 'Smartphone im Scan: Eine Laserebene zerlegt es in Schnitte aus Cyan und Magenta.'), title: 'objelis', kind: 'Eigenes Produkt, in Entwicklung', text: 'Teil auf Karopapier legen, filmen, hochladen: Heraus kommt ein 3D-Modell mit Maßen.' },
  ];
  return `<section id="projekte" class="work-index" aria-labelledby="projekte-title">
  <div class="wrap page-title page-first"><h1 id="projekte-title">Woran ich ${loop('arbeite.')}</h1>
    <p class="lead">Zwei Websites für Betriebe aus der Region und ein eigenes Produkt.</p></div>
  <div class="wrap work-rows">
    ${rows.map(r => `<a class="work-row" data-rise href="${r.href}">
      <span class="work-media${r.cut ? ' work-media--cut' : ''}">${img(r.image, { sizes: '(min-width: 900px) 62vw, 100vw' })}</span>
      <span class="work-copy"><h2>${esc(r.title)}</h2><span class="work-kind">${esc(r.kind)}</span><span>${esc(r.text)}</span></span>
    </a>`).join('\n    ')}
  </div>
</section>`;
}
