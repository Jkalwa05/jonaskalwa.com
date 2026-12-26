import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, isCurrent } from '../../src/pages/index.mjs';
import { withSite } from '../lib/harness.mjs';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const read = async p => fs.readFile(path.join(dist, p === '/' ? 'index.html' : p.replace(/^\//, '') + 'index.html'), 'utf8').catch(() => '');
const MAIN = ['/', '/leistungen/', '/projekte/', '/projekte/polarstahl/', '/projekte/ak-rund-ums-haus/', '/projekte/objelis/', '/ueber-mich/', '/kontakt/'];
const area = (html, re) => [...html.matchAll(re)].map(m => m[0]).join('\n');
const hrefs = html => [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);

test('Seitenliste: alle Seiten der Spec existieren mit Titel, Beschreibung und genau einem h1', async () => {
  const paths = PAGES.map(p => p.path);
  for (const m of MAIN) assert.ok(paths.includes(m), 'fehlt in PAGES: ' + m);
  for (const m of MAIN) {
    const html = await read(m);
    assert.ok(html.length > 0, 'nicht gebaut: ' + m);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'h1: ' + m);
    assert.match(html, /<title>[^<]+ \| Kalwa Software<\/title>|<title>Kalwa Software \|/, 'title: ' + m);
    assert.match(html, /<meta name="description" content="[^"]{20,}"/, 'description: ' + m);
  }
});

test('Navigation, Footer und alle Buttons im Inhalt: keine Abschnitts-Anker, jedes Ziel ist eine gebaute Seite (die Szenen-Navigation des Onepagers darf springen)', async () => {
  for (const m of MAIN) {
    const html = await read(m);
    const parts = [area(html, /<header[\s\S]*?<\/header>/g), area(html, /<footer[\s\S]*?<\/footer>/g), area(html, /<main[\s\S]*?<\/main>/g).replace(/<nav class="deck-nav"[\s\S]*?<\/nav>/g, '')].join('\n');
    for (const h of hrefs(parts)) {
      if (h === '#top') continue; // „Nach oben“ ist kein Abschnittsverweis
      assert.ok(!h.startsWith('#') && !h.startsWith('/#'), `${m}: Anker-Link ${h}`);
      if (/^(https?:|mailto:|tel:)/.test(h)) continue;
      assert.ok((await read(h.split('?')[0])).length > 0, `${m}: Link ins Leere ${h}`);
    }
  }
});

test('aria-current: unter /projekte/objelis/ ist "Projekte" aktuell, auf der Startseite kein Nav-Link', async () => {
  assert.equal(isCurrent('/projekte/objelis/', '/projekte/'), true);
  assert.equal(isCurrent('/projekte/', '/projekte/'), true);
  assert.equal(isCurrent('/leistungen/', '/projekte/'), false);
  assert.equal(isCurrent('/', '/'), true);
  const nav = html => area(html, /<nav id="navigation"[\s\S]*?<\/nav>/g);
  assert.match(nav(await read('/projekte/objelis/')), /<a href="\/projekte\/" aria-current="page">/);
  assert.doesNotMatch(nav(await read('/')), /aria-current/);
});

test('Startseite bleibt der Onepager: sechs Abschnitte und eine Szenen-Navigation, die zu ihnen springt', async () => {
  const html = await read('/');
  const ids = [...html.matchAll(/<section id="([^"]+)"[^>]*data-section/g)].map(m => m[1]);
  assert.deepEqual(ids, ['start', 'leistungen', 'praxis', 'objelis', 'ueber-mich', 'kontakt']);
  const cuts = hrefs(area(html, /<nav class="deck-nav"[\s\S]*?<\/nav>/g));
  assert.deepEqual(cuts, ids.map(i => '#' + i));
  for (const m of MAIN.filter(m => m !== '/')) assert.doesNotMatch(await read(m), /<nav class="deck-nav"/, 'Szenen-Navigation nur auf der Startseite: ' + m);
});
