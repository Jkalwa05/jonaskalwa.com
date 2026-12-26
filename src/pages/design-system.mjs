import { arrow } from '../lib-html.mjs';

const swatch = (name, token) => `<li><span style="background:var(--${token})"></span><strong>${name}</strong> --${token}</li>`;

/** Interne Referenz der Bausteine; nicht verlinkt, noindex. */
export function designSystem() {
  return `<div class="wrap prose page-first ds">
  <h1>Design-System</h1>
  <p>Schwarz als Raum, Cyan und Magenta als zwei gedämpfte Lichter. Eine schlichte Schrift, eine Aussage pro Szene.</p>
  <h2>Farben</h2><ul class="ds-swatches">${swatch('Schwarz', 'bg')}${swatch('Weiß', 'ink')}${swatch('Cyan', 'cyan')}${swatch('Magenta', 'magenta')}${swatch('Zweitschrift', 'ink-2')}${swatch('Drittschrift', 'ink-3')}${swatch('Platte', 'plate')}</ul>
  <h2>Schrift</h2><p class="ds-type">Helvetica Neue, Helvetica, Arial</p><p class="ds-type"><span class="loop">Kalwa Display</span></p><p>Die geschwungene Schrift steht höchstens auf einem Wort je Überschrift, nie auf Knöpfen oder im Fließtext.</p>
  <h2>Bedienelemente</h2><div class="actions"><a class="button" href="#inhalt">Primär ${arrow}</a><a class="button button--ghost" href="#inhalt">Sekundär</a><a class="button button--small" href="#inhalt">Klein</a><a class="link" href="#inhalt">Textlink ${arrow}</a></div>
</div>`;
}
