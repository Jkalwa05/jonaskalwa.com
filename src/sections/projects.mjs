import { arrow, img, loop } from '../lib-html.mjs';

/** Startseite: zwei Projekte in einem Bild, getrennt durch einen schrägen Schnitt (js/gl/split.js). Jede Hälfte ist ein Link. */
export default function projects(site) {
  const a = site.assets;
  const half = (key, image, title, text, href) => `<article class="half half--${key}">
      <div class="half-media">${img(image, { sizes: '(min-width: 900px) 50vw, 100vw' })}</div>
      <div class="copy" data-half><h3>${title}</h3><p class="lead">${text}</p><a class="link" href="${href}">Projekt ansehen ${arrow}</a></div>
    </article>`;
  return `<section id="praxis" class="scene" data-section style="--n:1" aria-labelledby="praxis-title">
  <h2 id="praxis-title" class="sr-only">Projekte</h2>
  <div class="layer layer--split" data-at="0" data-gl="split">
    ${half('a', a.psStart, loop('Polarstahl'), 'Onlineshop mit Konfigurator', '/projekte/polarstahl/')}
    ${half('b', a.akStart, `AK rund ums ${loop('Haus')}`, 'Website und lokale Suche', '/projekte/ak-rund-ums-haus/')}
  </div>
</section>`;
}
