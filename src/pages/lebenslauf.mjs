import { esc } from '../lib-html.mjs';

export function lebenslauf(site, cv) {
  const id = t => 'cv-' + t.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const entry = e => `<li class="entry"><p class="entry-time">${esc(e.period)}</p><div><h3>${esc(e.title)}</h3>${e.text ? `<p>${esc(e.text)}</p>` : ''}</div></li>`;
  const group = g => `<section class="wrap cv-group" aria-labelledby="${id(g.title)}"><h2 id="${id(g.title)}">${esc(g.title)}</h2><ol class="entries">${g.entries.map(entry).join('')}</ol></section>`;
  return `<div class="cv">
  <header class="wrap page-title page-first">
    <h1>Lebenslauf</h1>
    <p class="lead">Jonas Kalwa, Entwickler, <span class="nowrap">AI-Innovationsmanager</span> und Gründer von ${esc(site.name)}.</p>
    <p class="cv-date">Stand Januar 2027</p>
  </header>
  ${cv.groups.map(group).join('\n  ')}
  <section class="wrap cv-group" aria-labelledby="cv-mehr"><h2 id="cv-mehr">Weitere Angaben</h2><dl class="facts">${cv.extras.map(x => `<div><dt>${esc(x.title)}</dt><dd>${esc(x.text)}</dd></div>`).join('')}</dl></section>
</div>`;
}
