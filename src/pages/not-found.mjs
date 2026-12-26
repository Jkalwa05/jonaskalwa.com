import { arrow, still } from '../lib-html.mjs';
export function notFound() {
  return `<section class="stagehead" data-gl="cursor-broken">${still('zeiger-404', 'still--right')}<div class="wrap copy"><h1>Diese Seite gibt es nicht.</h1><p class="lead">Hier hat ein Schnitt nicht gestimmt.</p><a class="button" href="/">Zur Startseite ${arrow}</a></div></section>`;
}
