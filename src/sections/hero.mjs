import { arrow, contactLink, still, loop } from '../lib-html.mjs';

// Jede .layer ist eine Szene. Auf der Bühne liegt sie fest im Bild, sonst steht sie als normaler Abschnitt im Text.
export default function hero() {
  return `<section id="start" class="scene" data-section style="--n:1" aria-labelledby="hero-title">
  <div class="layer layer--hero" data-at="0" data-gl="cursor-hero">
    ${still('zeiger')}
    <div class="wrap copy">
      <h1 id="hero-title">Software, die für dich ${loop('arbeitet.')}</h1>
      <div class="copy-end"><p class="lead">Websites, Anwendungen und Automatisierungen aus Vechta.</p>
      <div class="actions"><a class="button" href="${contactLink()}">Projekt besprechen ${arrow}</a><a class="link" href="/projekte/">Projekte ansehen ${arrow}</a></div></div>
    </div>
  </div>
</section>`;
}
