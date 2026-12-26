// Einzige Quelle aller Seiten: Build, Kopfnavigation, Footer und Szenen-Navigation lesen diese Liste.
import { home, SECTIONS } from './home.mjs';
import { servicesPage } from '../sections/services.mjs';
import projectsIndex from '../sections/projects-index.mjs';
import { polarstahl, ak, nextPolarstahl } from './case.mjs';
import { objelisPage } from '../sections/objelis.mjs';
import { aboutPage } from '../sections/about.mjs';
import contact from '../sections/contact.mjs';
import { lebenslauf } from './lebenslauf.mjs';
import { impressum, datenschutz } from './legal.mjs';
import { designSystem } from './design-system.mjs';
import { notFound } from './not-found.mjs';

const T = t => `${t} | Kalwa Software`;

/**
 * nav: Beschriftung in der Kopfzeile. Die Szenen-Navigation gehört nur zum Onepager auf / (SECTIONS).
 * file: Ausgabedatei in dist/, sonst <path>index.html.
 */
export const PAGES = [
  { path: '/', title: 'Kalwa Software | Software, Websites und Automatisierungen', description: 'Jonas Kalwa entwickelt Websites, individuelle Anwendungen und Automatisierungen für Menschen und Betriebe in ganz Deutschland.', render: site => home(site) },
  { path: '/leistungen/', nav: 'Leistungen', title: T('Leistungen'), description: 'Websites, individuelle Software und Automatisierungen mit KI: was Jonas Kalwa für dich baut.', render: site => servicesPage(site) },
  { path: '/projekte/', nav: 'Projekte', title: T('Projekte'), description: 'Projekte von Kalwa Software: der Onlineshop von Polarstahl, die Website von AK rund ums Haus und das eigene Produkt objelis.', render: site => projectsIndex(site) },
  { path: '/projekte/polarstahl/', title: T('Polarstahl'), description: 'Onlineshop mit Konfigurator für Polarstahl, Designmöbel aus Stahl und Holz aus Damme.', render: site => polarstahl(site) },
  { path: '/projekte/ak-rund-ums-haus/', title: T('AK rund ums Haus'), description: 'Website und lokale Suchmaschinenoptimierung für den Handwerksbetrieb AK rund ums Haus in Vechta.', render: site => ak(site) },
  { path: '/projekte/objelis/', title: T('objelis'), description: 'objelis: aus einem Video wird ein 3D-Modell mit Maßen. Ein eigenes Produkt von Jonas Kalwa, in Entwicklung.', render: site => objelisPage(site) + nextPolarstahl() },
  { path: '/ueber-mich/', nav: 'Über mich', title: T('Über mich'), description: 'Jonas Kalwa: Entwickler und Gründer von Kalwa Software in Vechta.', render: site => aboutPage(site) },
  { path: '/kontakt/', title: T('Kontakt'), description: 'Schreib Jonas Kalwa, was du brauchst: eine Website, einen eigenen Ablauf oder eine Idee für Software.', render: site => contact(site, { page: true }) },
  { path: '/lebenslauf/', nav: 'Lebenslauf', title: T('Lebenslauf'), description: 'Werdegang von Jonas Kalwa: Beruf, Bildung, Hackathons und Schwerpunkte.', render: (site, cv) => lebenslauf(site, cv) },
  { path: '/impressum/', title: T('Impressum'), description: 'Impressum von Jonas Kalwa, Kalwa Software.', render: site => impressum(site) },
  { path: '/datenschutz/', title: T('Datenschutz'), description: 'Datenschutzhinweise von Kalwa Software.', render: site => datenschutz(site) },
  { path: '/design-system/', title: T('Design-System'), description: 'Interne Komponentenreferenz.', noindex: true, render: () => designSystem() },
  { path: '/404.html', file: '404.html', title: T('Seite nicht gefunden'), description: 'Diese Seite gibt es nicht.', noindex: true, render: site => notFound(site) },
];

/** Wahr, wenn pagePath zu navPath gehört (gleich oder darunter). Die Startseite gilt nur für sich selbst. */
export function isCurrent(pagePath, navPath) {
  if (navPath === '/') return pagePath === '/';
  return pagePath === navPath || pagePath.startsWith(navPath);
}

export const NAV = PAGES.filter(p => p.nav);
export { SECTIONS };
