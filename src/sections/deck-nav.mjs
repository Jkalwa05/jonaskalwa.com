import { esc } from '../lib-html.mjs';

/** Szenen-Navigation: ein Strich je Abschnitt der Startseite. */
export const deckNav = sections => `<nav class="deck-nav" aria-label="Abschnitte"><ol>${sections.map(s => `<li><a href="#${s.id}"><span>${esc(s.label)}</span></a></li>`).join('')}</ol></nav>`;
