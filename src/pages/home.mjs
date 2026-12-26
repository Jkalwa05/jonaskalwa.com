import hero from '../sections/hero.mjs';
import services from '../sections/services.mjs';
import projects from '../sections/projects.mjs';
import objelis from '../sections/objelis.mjs';
import about from '../sections/about.mjs';
import contact from '../sections/contact.mjs';

// Reihenfolge und Beschriftung der Abschnitte; die Szenen-Navigation liest dieselbe Liste.
export const SECTIONS = [
  { id: 'start', label: 'Start', render: hero },
  { id: 'leistungen', label: 'Leistungen', render: services },
  { id: 'praxis', label: 'Projekte', render: projects },
  { id: 'objelis', label: 'objelis', render: objelis },
  { id: 'ueber-mich', label: 'Über mich', render: about },
  { id: 'kontakt', label: 'Kontakt', render: contact },
];

export const home = site => SECTIONS.map(s => s.render(site)).join('\n');
