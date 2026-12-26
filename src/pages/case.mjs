import { esc, img, arrow, ext, loop } from '../lib-html.mjs';

const next = (href, title) => `<a class="next wrap" href="${href}"><span>Nächstes Projekt</span><strong>${esc(title)}</strong>${arrow}</a>`;
const facts = rows => `<dl class="facts">${rows.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${d}</dd></div>`).join('')}</dl>`;
const big = (asset, priority = false) => `<div class="wrap"><div class="shot" data-rise>${img(asset, { priority, sizes: '94vw' })}</div></div>`;
const text = (title, body) => `<div class="wrap split" data-rise><h2>${esc(title)}</h2><div>${body}</div></div>`;

const steps = list => `<div class="wrap columns">${list.map(([t, d]) => `<div data-rise><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join('')}</div>`;
const duo = (wide, phone) => `<div class="wrap" data-rise><div class="pair"><div class="shot">${img(wide, { sizes: '(min-width: 900px) 84vw, 94vw' })}</div><div class="shot shot--phone">${img(phone, { sizes: '(min-width: 900px) 20vw, 30vw' })}</div></div></div>`;

export function polarstahl(site) {
  const a = site.assets;
  return `<article class="case" aria-labelledby="praxis-title">
  <div class="stagehead" data-gl="split-ps"><div class="cut">${img(a.psStart, { sizes: '(min-width: 900px) 62vw, 100vw' })}</div><div class="wrap copy"><h1 id="praxis-title">${loop('Polarstahl')}</h1><p class="lead">Onlineshop mit Konfigurator für Möbel aus Stahl und Eiche.</p>${ext(site.links.polarstahl, 'polarstahl.de')}</div></div>
  ${text('Das Projekt', `<p class="lead">Polarstahl baut Couchtische, Garderoben und eine Espressobar von Hand in Damme. Der Shop zeigt die Stücke groß und führt ohne Umweg zum Kauf oder zur Anfrage.</p>${facts([['Kunde', 'Polarstahl, Damme'], ['Art', 'Onlineshop mit Konfigurator'], ['Kollektion', 'Sieben Stücke, von der Kerzenplatte bis zur Espressobar'], ['System', 'Shopify'], ['Website', ext(site.links.polarstahl, 'polarstahl.de')]])}`)}
  ${text('Erst das Highlight, dann die Kollektion', '<p class="lead">Ganz oben steht das auffälligste Stück: die Espressobar Buna, mit Foto, Maßen und Preis in einer Karte. Darunter folgt die ganze Kollektion.</p>')}
  ${duo(a.psBuna, a.psMobilBuna)}
  ${big(a.psProdukte)}
  ${text('Der Konfigurator', '<p class="lead">Fünf Ölfarben für das Holz, sechs Farben für den Stahl. Die Vorschau zeigt das Möbel sofort in der gewählten Kombination.</p>')}
  ${duo(a.psKonfigurator, a.psMobilKonf)}
  ${steps([['Möbel wählen', 'Eines der sieben Stücke oder eine eigene Idee, die es noch nicht gibt.'], ['Farben kombinieren', 'Holzöl und Stahlfarbe antippen, das Bild wechselt mit.'], ['Anfrage senden', 'Die Auswahl geht direkt an die Werkstatt. Zurück kommen Angebot und Lieferzeit.']])}
  ${text('In Gebrauch', '<p class="lead">Drei Fotos zeigen die Stücke an ihrem Platz: im Flur, im Wohnzimmer und auf der Terrasse.</p>')}
  ${big(a.psGebrauch)}
  ${next('/projekte/ak-rund-ums-haus/', 'AK rund ums Haus')}
</article>`;
}

export function ak(site) {
  const a = site.assets;
  return `<article class="case" aria-labelledby="praxis-title">
  <div class="stagehead" data-gl="split-ak"><div class="cut">${img(a.akStart, { sizes: '(min-width: 900px) 62vw, 100vw' })}</div><div class="wrap copy"><h1 id="praxis-title">AK rund ums ${loop('Haus')}</h1><p class="lead">Website und lokale Suchmaschinenoptimierung für den Handwerksbetrieb meines Vaters.</p>${ext(site.links.ak, 'ak-rundum.com')}</div></div>
  ${text('Das Projekt', `<p class="lead">Wer in Vechta jemanden für einen Türeinbau sucht, soll genau diese Leistung finden und direkt anfragen können. Darauf ist die ganze Website ausgelegt.</p>${facts([['Aufgabe', 'Website und lokale Suche'], ['Region', 'Vechta und 50 km Umkreis'], ['Umfang', 'Neun Leistungsseiten, 13 Orte, häufige Fragen'], ['Website', ext(site.links.ak, 'ak-rundum.com')]])}`)}
  ${duo(a.akLeistungen, a.akMobil)}
  ${steps([['Eine Seite je Leistung', 'Möbelaufbau, Türen, Böden, Trockenbau: Jede Leistung hat eine eigene Seite, so wie Menschen danach suchen.'], ['Eine Seite je Ort', 'Von Vechta über Lohne und Damme bis Quakenbrück. So findet ihn auch, wer im Nachbarort sucht.'], ['Ein kurzer Weg', 'Auf dem Smartphone sind Anruf, WhatsApp und Anfrage immer griffbereit.']])}
  ${text('Lesbar für Suchmaschinen', '<p class="lead">Betrieb, Leistungen und Einsatzgebiet stehen zusätzlich als strukturierte Daten auf der Seite. Das sind Angaben im Hintergrund, die Google direkt auslesen kann.</p>')}
  <div class="wrap split split--media" data-rise><div><h2>Auch auf Papier</h2><p class="lead">Die gedruckten Visitenkarten gehören zum Auftritt des Betriebs.</p></div><div class="shot shot--card">${img(a.akCardDesign)}</div></div>
  ${next('/projekte/objelis/', 'objelis')}
</article>`;
}
export const nextPolarstahl = () => next('/projekte/polarstahl/', 'Polarstahl');
