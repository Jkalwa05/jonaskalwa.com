// Rendert die Standbilder der 3D-Szenen aus der laufenden Seite (npm run dev in einem zweiten Terminal). Braucht eine echte GPU.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import path from 'node:path'; import os from 'node:os'; import fs from 'node:fs';
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const out = path.resolve('dist/assets'); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-'));
const shots = [ // Name, Seite, Szene der Startseite (oder null), Höhe
  ['zeiger', '/', 0], ['website', '/', 1], ['software', '/', 2], ['automation', '/', 3], 
  ['objelis-scan', '/', 5], ['objelis', '/projekte/objelis/', null], ['objelis-breit', '/', 5, 1000], ['zeiger-404', '/404.html', null],
];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [name, route, scene, height = 1600] of shots) {
  const page = await browser.newPage({ viewport: { width: 1600, height }, deviceScaleFactor: 2 });
  await page.goto(`${base}${route}?still&gl=max`); await page.waitForSelector('html.is-staged');
  await page.addStyleTag({ content: 'body>*:not(.stage){visibility:hidden!important}*{visibility:inherit}' });
  if (scene !== null) await page.evaluate(n => window.__deck.go(n, true), scene);
  await page.waitForTimeout(6500);
  const file = path.join(tmp, `${name}.png`); await page.screenshot({ path: file });
  // Der Lichtschein läuft zum Rand hin ins Schwarz aus, damit keine Bildkante sichtbar wird.
  const f = "clip(min(min(X,W-X),min(Y,H-Y))/260,0,1)"; const soft = path.join(tmp, `${name}-soft.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `format=gbrp,geq=r='r(X,Y)*${f}':g='g(X,Y)*${f}':b='b(X,Y)*${f}'`, soft]);
  for (const w of [960, 1600, 3200]) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', soft, '-vf', `scale=${w}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '86', path.join(out, `still-${name}-${w}.webp`)]);
  console.log('Standbild', name); await page.close();
}
await browser.close();
