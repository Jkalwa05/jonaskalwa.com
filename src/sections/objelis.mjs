import { esc, img, arrow, contactLink, still, loop } from '../lib-html.mjs';

const dims = '<div class="dims" aria-hidden="true"><span data-dim><b>146,7 mm</b></span><span data-dim><b>71,5 mm</b></span><span data-dim><b>7,8 mm</b></span></div>';

export default function objelis() {
  return `<section id="objelis" class="scene" data-section style="--n:1" aria-labelledby="objelis-title">
  ${dims}
  <div class="layer layer--word" data-at="0" data-gl="phone">
    ${still('objelis-scan')}
    <div class="wrap copy copy--low"><h2 id="objelis-title">${loop('objelis')}</h2><div class="copy-end"><p class="lead">Mein eigenes Produkt: Aus einem Video wird ein 3D-Modell mit Maßen.</p><a class="link" href="/projekte/objelis/">Mehr über objelis ${arrow}</a></div></div>
  </div>
</section>`;
}

/** Fachlicher Stand: 23.12.2026 */
export function objelisPage(site) {
  const a = site.assets;
  const steps = [
    ['Hinlegen', 'Das Teil kommt auf Karopapier oder ein A4-Blatt. Daran erkennt die Software den Maßstab.'],
    ['Filmen', 'Mit der normalen Kamera-App einmal rundherum. Umdrehen, noch einmal rundherum.'],
    ['Hochladen', 'Das Video im Browser hochladen. Heraus kommt ein 3D-Modell in Millimetern, als STL oder 3MF für den 3D-Druck.'],
  ];
  const state = [
    ['Scannen aus Video', 'Läuft, gerechnet wird auf meinem Mac.'],
    ['CAD aus Datenblättern', 'Läuft. Bei bekannten Produkten sucht die KI Zeichnungen und Herstellermaße und baut daraus ein Modell aus benannten Teilen.'],
    ['Nullpunkt per Kamera', 'Geplant, für das Einrichten von Werkstücken an der Maschine.'],
    ['Soll/Ist-Vergleich', 'Geplant, um eine Aufspannung zu prüfen, bevor die Maschine läuft.'],
    ['Datenschutz', 'Personen werden ausgegraut, bevor ein Bild den Rechner verlässt. Gesichter verlassen ihn nie.'],
  ];
  return `<section class="case" aria-labelledby="objelis-title">
  <div class="stagehead" data-gl="phone-auto">${dims}${still('objelis')}
    <div class="wrap copy"><h1 id="objelis-title">Vom ${loop('Objekt')} zum Modell mit Maßen.</h1><p class="lead">objelis ist mein eigenes Produkt. Für Teile ohne Zeichnung: ein Clip, den es nicht mehr gibt, oder ein Teil vom Oldtimer. In Entwicklung, noch kein fertiges Produkt.</p><a class="link" href="${contactLink('objelis')}">Über objelis sprechen ${arrow}</a></div>
  </div>
  <div class="wrap columns">${steps.map(([t, d]) => `<div data-rise><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join('')}</div>
  <div class="wrap split split--media" data-rise><div><h2>Ein echter Test</h2><p class="lead">Eine Spritze auf Karopapier. Mit dem Messschieber ist sie 105&nbsp;mm lang, im Scan 104,5&nbsp;mm.</p><p class="muted">Die Länge passt auf einen halben Millimeter. An feinen Kanten und durchsichtigem Kunststoff arbeite ich noch.</p></div><div class="shot">${img(a.oiSpritze, { sizes: '(min-width: 900px) 52vw, 94vw' })}</div></div>
  <div class="wrap split split--media split--turn" data-rise><div><h2>Jedes Maß sagt, woher es kommt</h2><p class="lead">Gemessen, aus dem Datenblatt oder geschätzt: Das steht in der App bei jedem Wert. Passen die Quellen nicht zusammen, wird das angezeigt statt geglättet.</p></div><div class="shot">${img(a.oiApp, { sizes: '(min-width: 900px) 52vw, 94vw' })}</div></div>
  <div class="wrap split" data-rise><h2>Stand Dezember 2026</h2><dl class="facts">${state.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>
</section>`;
}
