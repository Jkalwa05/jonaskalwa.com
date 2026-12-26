// Erzeugt dist/ aus src/: Seiten, styles.css, app.js. Fasst dist/assets nie an.
import fs from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { document } from '../src/layout.mjs';
import { PAGES, SECTIONS } from '../src/pages/index.mjs';
import { deckNav } from '../src/sections/deck-nav.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const site = JSON.parse(await fs.readFile(path.join(root, 'src/content/site.json'), 'utf8'));
const cv = JSON.parse(await fs.readFile(path.join(root, 'src/content/cv.json'), 'utf8'));

async function write(rel, content) {
  const file = path.join(dist, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

for (const p of PAGES) {
  const rel = p.file || (p.path === '/' ? 'index.html' : p.path.slice(1) + 'index.html');
  // Die Startseite ist eine Folge fester Szenen; die Szenen-Navigation steht nur dort.
  const onepager = p.path === '/';
  await write(rel, document({ site, title: p.title, description: p.description, path: p.path, noindex: p.noindex, body: p.render(site, cv), ...(onepager ? { deck: true, sections: deckNav(SECTIONS) } : {}) }));
}
await write('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /design-system/\n');

// Alter Lebenslauf-Link bleibt erreichbar.
await write('cv.html', `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/lebenslauf/"><title>Lebenslauf | Kalwa Software</title><meta name="robots" content="noindex,nofollow"></head><body><h1>Lebenslauf</h1><p><a href="/lebenslauf/">Zum Lebenslauf</a></p></body></html>\n`);

await build({ absWorkingDir: root, entryPoints: { styles: 'src/css/main.css' }, outdir: 'dist', bundle: true, minify: true, loader: { '.woff2': 'file' }, external: ['/assets/*'], logLevel: 'warning' });
// app.js bleibt klein; die 3D-Bühne liegt in einem eigenen Paket und lädt erst danach.
await fs.rm(path.join(dist, 'chunks'), { recursive: true, force: true });
await build({ absWorkingDir: root, entryPoints: { app: 'src/js/main.js' }, outdir: 'dist', bundle: true, splitting: true, chunkNames: 'chunks/[name]-[hash]', format: 'esm', minify: true, target: ['es2022'], legalComments: 'eof', logLevel: 'warning' });
console.log(`Site gebaut: ${PAGES.length} Seiten, ${SECTIONS.length} Abschnitte auf der Startseite, styles.css, app.js.`);
