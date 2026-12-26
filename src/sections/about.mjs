import { esc, img, arrow, ext, loop } from '../lib-html.mjs';

const WAY = [['2023', 'Ausbildung zum Industriekaufmann'], ['2025', 'Marketing und KI'], ['2026', 'objelis und Kalwa Software gegründet']];

export default function about(site) {
  return `<section id="ueber-mich" class="scene" data-section style="--n:1" aria-labelledby="ueber-mich-title">
  <div class="layer layer--about" data-at="0" data-gl="ring">
    <div class="wrap about-grid">
      <figure class="portrait" data-ring>${img(site.assets.portrait)}</figure>
      <div class="copy"><h2 id="ueber-mich-title">Ich baue Software, weil ich es ${loop('gerne')} tue.</h2><div class="copy-end"><p class="lead">Ich bin Jonas. Du sprichst direkt mit mir, von der ersten Idee bis zur Umsetzung.</p><a class="link" href="/ueber-mich/">Mehr über mich ${arrow}</a></div></div>
    </div>
  </div>
</section>`;
}

export function aboutPage(site) {
  const facts = [
    ['Beruf', 'AI-Innovationsmanager'], ['Ausbildung', 'Industriekaufmann'], ['Zertifikat', 'IBM AI Developer, September 2026'],
  ].map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('') + `<div><dt>LinkedIn</dt><dd>${ext(site.links.linkedin, 'jonas-kalwa')}</dd></div><div><dt>GitHub</dt><dd>${ext(site.links.github, 'Jkalwa05')}</dd></div>`;
  const steps = [['Aufgabe verstehen', 'Du erzählst mir, was dich Zeit kostet oder was fehlt. Ich frage nach, bis die Aufgabe klar ist.'], ['Lösung entwickeln', 'Ich baue die Lösung selbst und zeige dir früh, was schon funktioniert.'], ['Gemeinsam ausprobieren', 'Du testest im Alltag, ich passe nach, bis es zu deiner Arbeit passt.']];
  return `<section id="ueber-mich" class="page-first" aria-labelledby="ueber-mich-title">
  <div class="wrap about-grid">
    <figure class="portrait">${img(site.assets.portrait, { priority: true })}</figure>
    <div class="copy"><h1 id="ueber-mich-title">Ich baue Software, weil ich es ${loop('gerne')} tue.</h1><p class="lead">Ich bin Jonas: Entwickler, <span class="nowrap">AI-Innovationsmanager</span> und Gründer von Kalwa Software.</p><p class="muted">Mich interessiert, was Software für einen Menschen verändern kann: ein Betrieb wird gefunden, ein umständlicher Ablauf wird kürzer, eine Idee wird zu einer nutzbaren Anwendung.</p><a class="link" href="/lebenslauf/">Lebenslauf ansehen ${arrow}</a></div>
  </div>
  <div class="wrap split" data-rise><h2>Eckdaten</h2><dl class="facts">${facts}</dl></div>
  <div class="wrap split" data-rise><h2>Mein Weg</h2><ol class="way">${WAY.map(([y, d]) => `<li><span>${y}</span>${esc(d)}</li>`).join('')}</ol></div>
  <div class="wrap columns process">${steps.map(([t, d]) => `<div data-rise><h2>${esc(t)}</h2><p>${esc(d)}</p></div>`).join('')}</div>
</section>`;
}
