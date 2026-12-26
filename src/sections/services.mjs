import { esc, arrow, contactLink, still, loop } from '../lib-html.mjs';

const SERVICES = [
  { still: 'website', title: 'Websites', head: loop('Websites'), short: 'Dein Angebot, klar gezeigt und leicht zu finden.', cta: ['Beispiel ansehen', '/projekte/polarstahl/'],
    text: 'Eine Website, auf der Menschen dein Angebot verstehen und den nächsten Schritt finden. Mit klaren Inhalten, guter Bedienung und Suchmaschinenoptimierung.', ziel: 'Dass dich Menschen finden, verstehen und ohne Umweg Kontakt aufnehmen.', topic: 'website' },
  { still: 'software', title: 'Eigene Software', head: `Eigene ${loop('Software')}`, short: 'Eine Anwendung, die zu deinen Abläufen passt.', cta: ['Mehr dazu', '/leistungen/'],
    text: 'Eine Anwendung für deine Abläufe: etwa ein Kundenportal, ein internes Werkzeug oder eine Verwaltung, in der deine Daten zusammenkommen.', ziel: 'Deine Daten und Abläufe an einem Ort, passend zu deiner Arbeit.', topic: 'software' },
  { still: 'automation', title: 'Automatisierung', head: loop('Automatisierung'), short: 'Wiederkehrendes läuft von selbst. KI nur dort, wo sie hilft.', cta: ['Ablauf besprechen', contactLink('automation')],
    text: 'Wiederkehrende Aufgaben verbinden und vereinfachen. Zum Beispiel Anfragen vorsortieren, Daten übertragen oder Dokumente verarbeiten. KI dort, wo sie zur Aufgabe passt.', ziel: 'Weniger Handarbeit bei Wiederkehrendem.', topic: 'automation' },
];

const PLACE = ['copy--low', 'copy--high', 'copy--low'];
export default function services() {
  return `<section id="leistungen" class="scene" data-section style="--n:${SERVICES.length}" aria-labelledby="leistungen-title">
  <h2 id="leistungen-title" class="sr-only">Leistungen</h2>
  ${SERVICES.map((s, i) => `<div class="layer" data-at="${i}"${i ? '' : ' data-gl="swarm"'}>
    ${still(s.still)}
    <div class="wrap copy copy--split ${PLACE[i]}">
      <h3>${s.head}</h3>
      <div class="copy-end"><p class="lead">${esc(s.short)}</p>
      <a class="link" href="${esc(s.cta[1])}">${esc(s.cta[0])} ${arrow}</a></div>
    </div>
  </div>`).join('\n  ')}
</section>`;
}

export function servicesPage() {
  return `<section class="page-first" aria-labelledby="leistungen-title">
  <div class="wrap page-title"><h1 id="leistungen-title">Was ich für dich ${loop('baue.')}</h1><p class="lead">Du brauchst keine fertige Spezifikation. Erzähl mir, was du vorhast oder was dich Zeit kostet.</p></div>
  <div class="wrap rows">${SERVICES.map(s => `<article class="row" data-rise>
    <div class="row-media">${still(s.still, 'still--page')}</div>
    <div class="row-copy"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p><p class="muted">Ziel: ${esc(s.ziel)}</p><a class="link" href="${contactLink(s.topic)}">Darüber sprechen ${arrow}</a></div>
  </article>`).join('')}</div>
</section>`;
}
