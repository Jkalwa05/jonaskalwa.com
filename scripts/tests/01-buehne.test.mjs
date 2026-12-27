import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webkit } from 'playwright';
import { withSite } from '../lib/harness.mjs';
import { PAGES } from '../../src/pages/index.mjs';

const norm = t => t.replace(/\s+/g, ' ').trim();
const staged = page => page.waitForSelector('html.is-staged', { timeout: 20000 });
const go = async (page, scene) => { await page.evaluate(n => window.__deck.go(n, true), scene); await page.waitForTimeout(400); };
/** Wartet, bis der laufende Übergang fertig ist, und liefert die Szene. */
const scene = async page => {
  let last = -1;
  for (;;) { await page.waitForTimeout(250); const y = await page.evaluate(() => scrollY); if (y === last) break; last = y; }
  return page.evaluate(() => Math.round(scrollY / document.querySelector('.scene').offsetHeight * 100) / 100);
};
const open = async (newPage, origin, opts) => { const page = await newPage(opts); await page.goto(origin + '/', { waitUntil: 'networkidle' }); await staged(page); return page; };
const inside = (r, v) => r && r.x >= -1 && r.y >= -1 && r.x + r.width <= v.width + 1 && r.y + r.height <= v.height + 1;

test('Bühne: startet auf jeder Seite fehlerfrei, ist für Hilfstechnik unsichtbar und lädt nichts von außen', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const path of [...PAGES.map(p => p.path).filter(p => !p.endsWith('.html')), '/404.html']) {
      const page = await newPage();
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      if (await page.locator('[data-gl]').count()) {
        await staged(page);
        assert.equal(await page.locator('canvas.stage').getAttribute('aria-hidden'), 'true', path);
      } else assert.equal(await page.locator('canvas.stage').count(), 0, 'keine 3D-Bühne ohne Inhalt dafür: ' + path);
      assert.deepEqual(page.errors, [], path); assert.deepEqual(page.outside, [], path);
      await page.close();
    }
  });
});

test('Feste Struktur: ein Wisch, eine Taste oder ein Klick ist genau eine Szene', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin);
    const wheel = () => page.evaluate(async () => { const s = [5, 30, 80, 100]; for (let v = 95; v > 1; v *= 0.93) s.push(v); for (const d of s) { dispatchEvent(new WheelEvent('wheel', { deltaY: d, cancelable: true })); await new Promise(r => setTimeout(r, 16)); } });
    await wheel(); assert.equal(await scene(page), 1, 'ein Wisch mit Nachlauf');
    await page.keyboard.press('ArrowDown'); assert.equal(await scene(page), 2, 'Pfeil nach unten');
    await page.keyboard.press('ArrowUp'); assert.equal(await scene(page), 1, 'Pfeil nach oben');
    await page.keyboard.press('Space'); assert.equal(await scene(page), 2, 'Leertaste');
    await page.getByRole('button', { name: 'Nächste Szene' }).click(); assert.equal(await scene(page), 3, 'Knopf');
    await page.locator('.deck-nav a[href="#objelis"]').click(); await page.waitForTimeout(600); assert.equal(await scene(page), 5, 'Szenen-Navigation');
    assert.equal(await page.locator('.deck-nav a[aria-current="true"]').getAttribute('href'), '#objelis');
    await page.evaluate(() => scrollTo({ top: innerHeight * 5.3, behavior: 'instant' })); await page.waitForTimeout(300); assert.equal(await scene(page), 5, 'Bildlaufleiste rastet ein');
    await page.keyboard.press('Home'); await page.waitForTimeout(600); assert.equal(await scene(page), 0);
    await go(page, 6); await page.locator('.brand').click(); await page.waitForTimeout(600); assert.equal(await scene(page), 0, 'der Name springt nach ganz oben');
    assert.deepEqual(page.errors, []);
  });
});

test('Handy: ein Wisch mit dem Finger ist genau eine Szene, auch wenn er schnell ist', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (from, to, steps) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: from }] });
      for (let i = 1; i <= steps; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 190, y: from + (to - from) * i / steps }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(700, 200, 3); assert.equal(await scene(page), 1, 'schnell');
    await swipe(700, 500, 20); assert.equal(await scene(page), 2, 'langsam');
    await swipe(300, 700, 5); assert.equal(await scene(page), 1, 'zurück');
  });
});

test('Jede Szene: Text vollständig im Bild, wenig Fläche, nur eine Überschrift sichtbar', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 1190, height: 675 }, { width: 1280, height: 600 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 375, height: 667 }, { width: 320, height: 640 }]) {
      const page = await open(newPage, origin, { viewport });
      const last = await page.evaluate(() => window.__deck.last);
      for (let n = 0; n < last; n++) {
        await go(page, n);
        const layers = page.locator('.layer.is-on'); assert.equal(await layers.count(), 1, `Szene ${n}`);
        let area = 0;
        for (const el of await layers.locator('h1,h2:not(:has(.line)),.line,h3,p:not([aria-hidden]),.actions>a,.copy a.link').all()) {
          const r = await el.boundingBox(); if (!r || r.width < 2) continue;
          assert.ok(inside(r, viewport), `Szene ${n} @${viewport.width}x${viewport.height}: „${norm(await el.innerText())}“ abgeschnitten ${JSON.stringify(r)}`);
          area += r.width * r.height;
        }
        assert.ok(area / (viewport.width * viewport.height) < 0.4, `Szene ${n} @${viewport.width}: zu viel Text (${Math.round(area / viewport.width / viewport.height * 100)} %)`);
      }
      await page.close();
    }
  });
});

test('Schluss: der Satz läuft durch 2027, der neue Job steht nur im Lebenslauf', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin); await go(page, 7);
    assert.ok(await page.getByRole('heading', { name: 'Was willst du 2027 leichter machen?' }).isVisible());
    for (const path of ['/', '/ueber-mich/', '/leistungen/', '/kontakt/']) assert.doesNotMatch(await (await fetch(origin + path)).text(), /Pöppelmann/, path);
  });
});

test('Langsame Leitung in Safari: Kommt das Stylesheet erst nach dem Skript, stimmen die Sprünge trotzdem', async () => {
  await withSite(async ({ origin }) => {
    const safari = await webkit.launch();
    try {
      for (const viewport of [{ width: 1190, height: 675 }, { width: 390, height: 844 }]) {
        const page = await safari.newPage({ viewport });
        await page.route('**/styles.css', async route => { await new Promise(r => setTimeout(r, 900)); await route.continue(); });
        await page.goto(origin + '/'); await staged(page);
        await go(page, 4); assert.equal(await page.evaluate(() => scrollY), 4 * viewport.height, 'Szene 4');
        await go(page, 8); assert.equal(await page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight - scrollY)), 0, 'Fuß'); await page.close();
      }
    } finally { await safari.close(); }
  });
});

test('Schräger Schnitt: beide Projektnamen stehen in jeder Fenstergröße ganz im Bild, mit Abstand zum Rand', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [900, 700], [1190, 675], [1440, 900], [1920, 1080], [3840, 2160]]) {
      const page = await open(newPage, origin, { viewport: { width, height } }); await go(page, 4);
      const gaps = await page.locator('.half .copy h3').evaluateAll(all => all.map(e => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return Math.min(b.left, innerWidth - b.right); }));
      assert.equal(gaps.length, 2); gaps.forEach(g => assert.ok(g >= 16, `${width}x${height}: nur ${Math.round(g)} px Abstand`)); await page.close();
    }
  });
});

test('Schräger Schnitt: zwei Projekte in einer Szene, jede Hälfte führt auf ihr Projekt', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const [viewport, a, b] of [[{ width: 1440, height: 900 }, [250, 300], [1200, 600]], [{ width: 390, height: 844 }, [200, 300], [200, 600]]]) for (const [point, href] of [[a, '/projekte/polarstahl/'], [b, '/projekte/ak-rund-ums-haus/']]) {
      const page = await open(newPage, origin, { viewport }); await go(page, 4);
      assert.equal(await page.locator('#praxis .layer').count(), 1);
      await page.mouse.click(...point); await page.waitForURL(origin + href);
      assert.deepEqual(page.errors, []); await page.close();
    }
  });
});

test('Akzentschrift: wird geladen und steht höchstens einmal je Überschrift, nie auf Knöpfen', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin);
    assert.ok(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('Kalwa Display') && f.status === 'loaded')));
    for (const h of await page.locator('h1,h2,h3').all()) assert.ok(await h.locator('.loop').count() <= 1);
    assert.equal(await page.locator('.button .loop, p .loop').count(), 0);
    assert.equal(await page.locator('.brand img').count(), 0, 'oben links steht nur der Name');
    assert.equal(await page.locator('.brand').innerText(), 'kalwa software'); assert.match(await page.locator('.brand').evaluate(e => getComputedStyle(e).fontFamily), /^"?Kalwa Display/);
    for (const b of await page.locator('.button').all()) assert.ok(await b.evaluate(e => parseFloat(getComputedStyle(e).borderRadius) >= 22), 'Knöpfe sind rund');
  });
});

test('Nichts blendet: die 3D-Szenen bleiben unter der festen Helligkeitsgrenze', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin); await page.waitForTimeout(2200);
    await page.addStyleTag({ content: 'body>*:not(.stage){opacity:0!important}' }); // nur die 3D-Szene messen, nicht den weißen Text
    for (const [n, x, y] of [[0, 100, 100], [0, 1300, 200], [0, 720, 800], [3, 900, 450], [4, 300, 300], [4, 1150, 500], [7, 1000, 500]]) {
      await go(page, n); await page.mouse.move(x, y); await page.waitForTimeout(900);
      const shot = (await page.screenshot({ clip: { x: 640, y: 90, width: 680, height: 720 } })).toString('base64');
      const bright = await page.evaluate(async data => {
        const i = new Image(); i.src = 'data:image/png;base64,' + data; await i.decode();
        const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2] > 190) n++; return n / (d.length / 4);
      }, shot);
      if (process.env.SHOW) console.log(`Szene ${n}: ${(bright * 100).toFixed(3)} %`);
      assert.ok(bright < 0.005, `Szene ${n}: ${(bright * 100).toFixed(2)} % der Fläche ist grell`);
    }
  });
});

test('4K: große Bildschirme bekommen die 3840er Bilder und eine Leinwand in voller Auflösung', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage({ viewport: { width: 3840, height: 2160 } });
    await page.goto(origin + '/?gl=max', { waitUntil: 'networkidle' }); await staged(page);
    assert.deepEqual(await page.locator('canvas.stage').evaluate(c => [c.width, c.height]), [3840, 2160]);
    await go(page, 4); await page.waitForTimeout(1500);
    const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name));
    for (const name of ['polarstahl-start', 'polarstahl-konfigurator', 'ak-start']) assert.ok(loaded.some(u => u.endsWith(`${name}-3840.webp`)), name);
  });
});

test('Schalter „Animation“: aus zeigt sofort die ruhige Seite an derselben Stelle, die Wahl gilt auf allen Seiten, an startet die Bühne wieder', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await open(newPage, origin); const toggle = page.getByRole('switch', { name: 'Animation' });
    assert.equal(await toggle.getAttribute('aria-checked'), 'true');
    assert.equal(await page.evaluate(() => sessionStorage.length + localStorage.length + document.cookie.length), 0, 'ohne Klick wird nichts gespeichert');
    await go(page, 5); await toggle.click();
    assert.equal(await toggle.getAttribute('aria-checked'), 'false');
    assert.ok(await page.locator('#objelis').evaluate(e => Math.abs(e.getBoundingClientRect().top) < innerHeight / 2), 'bleibt bei objelis');
    const y = await page.evaluate(() => scrollY); await page.mouse.move(600, 400); await page.mouse.wheel(0, 250); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => scrollY), y + 250, 'normales Scrollen');
    const a = await page.screenshot(); await page.waitForTimeout(700); assert.ok(a.equals(await page.screenshot()), 'nichts bewegt sich');
    await page.goto(origin + '/projekte/polarstahl/', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('canvas.stage').count(), 0, 'gilt auch auf Unterseiten'); assert.ok(await page.locator('.stagehead .cut img').isVisible());
    await page.getByRole('switch', { name: 'Animation' }).click(); await staged(page);
    assert.deepEqual(page.errors, []);
  });
});

test('Ohne JavaScript, ohne WebGL und mit reduzierter Bewegung: alle Texte, Bilder und Links stehen da', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const [name, opts, prepare] of [
      ['ohne JavaScript', { javaScriptEnabled: false }],
      ['reduzierte Bewegung', { reducedMotion: 'reduce' }],
      ['ohne WebGL', {}, page => page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; })],
    ]) {
      const page = await newPage(opts); await prepare?.(page);
      await page.goto(origin + '/', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('canvas.stage').count(), 0, name);
      assert.ok(await page.locator('.layer--hero .still').isVisible(), name + ': Standbild fehlt');
      for (const t of ['Software, die für dich arbeitet.', 'Polarstahl', 'AK rund ums Haus', 'objelis', 'Ich baue Software, weil ich es gerne tue.', 'Was willst du 2027 leichter machen?']) assert.ok(await page.getByRole('heading', { name: t }).first().isVisible(), `${name}: ${t}`);
      assert.ok(await page.locator('main').evaluate(m => m.getBoundingClientRect().height / innerHeight) < 18, name + ': keine leeren Scrollstrecken');
      await page.close();
    }
  });
});

test('Fällt die Grafik mitten im Lauf aus, wechselt die Seite auf die ruhige Fassung', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/', { waitUntil: 'networkidle' }); await staged(page);
    await page.evaluate(() => window.__stage.renderer.forceContextLoss());
    await page.waitForFunction(() => !document.documentElement.classList.contains('gl'));
    assert.ok(await page.locator('.layer--hero .still').isVisible());
    await page.evaluate(() => scrollTo(0, 3000)); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => scrollY), 3000, 'normales Scrollen');
  });
});

test('Tastatur: wer mit Tab weitergeht, sieht immer die Szene, in der der Fokus steht', async () => {
  await withSite(async ({ origin, newPage }) => {
    const viewport = { width: 1440, height: 900 }; const page = await open(newPage, origin, { viewport });
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab'); await page.waitForTimeout(60);
      const s = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(); const l = e.closest('.layer'); return { name: e.textContent.trim() || e.getAttribute('aria-label'), x: r.x, y: r.y, width: r.width, height: r.height, shown: !l || Number(getComputedStyle(l).getPropertyValue('--on')) === 1, footer: !!e.closest('footer') }; });
      if (!s) break;
      assert.ok(s.shown && inside(s, viewport), 'Fokus nicht sichtbar: ' + JSON.stringify(s));
    }
  });
});

test('Menü am Handy: öffnet, schließt mit Escape, gibt den Fokus zurück', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await page.goto(origin + '/', { waitUntil: 'networkidle' }); await staged(page);
    const button = page.locator('.menu-toggle');
    await button.click();
    assert.equal(await button.getAttribute('aria-expanded'), 'true'); await page.waitForTimeout(500);
    assert.ok(await page.locator('#navigation a[href="/projekte/"]').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await button.getAttribute('aria-expanded'), 'false');
    assert.ok(await button.evaluate(b => b === document.activeElement));
  });
});

test('Wenig Bildhöhe (200 % Zoom, Handy quer): ruhige Fassung, und zurück, sobald wieder Platz ist', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage({ viewport: { width: 844, height: 390 } });
    await page.goto(origin + '/', { waitUntil: 'networkidle' }); await page.waitForFunction(() => window.__stage);
    const flat = () => page.evaluate(() => document.querySelector('main').getBoundingClientRect().height);
    assert.equal(await page.locator('html.gl').count(), 0); assert.ok(await page.locator('.layer--hero .still').isVisible());
    const low = await flat();
    await page.setViewportSize({ width: 390, height: 844 }); await staged(page); await page.waitForTimeout(400);
    assert.ok(Math.abs(await flat() - 8 * 844) < 4, 'Szenen sind wieder fest');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForFunction(() => !document.documentElement.classList.contains('gl')); await page.waitForTimeout(400);
    assert.ok(Math.abs(await flat() - low) < 40, 'kommt sauber in die ruhige Fassung zurück');
    assert.equal(await page.locator('.layer').first().getAttribute('style') || null, null);
    assert.deepEqual(page.errors, []);
  });
});
