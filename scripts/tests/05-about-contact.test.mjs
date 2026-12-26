import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { withSite } from '../lib/harness.mjs';

const site = JSON.parse(await fs.readFile(new URL('../../src/content/site.json', import.meta.url), 'utf8'));
const norm = t => t.replace(/\s+/g, ' ').trim();

test('Über mich: Porträt, Text und Eckdaten sichtbar als Tabelle mit sicheren externen Links', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/ueber-mich/', { waitUntil: 'networkidle' });
    assert.ok(await page.getByRole('heading', { level: 1, name: 'Ich baue Software, weil ich es gerne tue.' }).isVisible());
    const portrait = page.locator('#ueber-mich img');
    assert.equal(await portrait.getAttribute('src'), site.assets.portrait.src);
    assert.ok((await portrait.getAttribute('alt')).length > 10);
    const labels = (await page.locator('#ueber-mich .facts dt').allInnerTexts()).map(norm);
    for (const l of ['Beruf', 'Ausbildung', 'Zertifikat', 'LinkedIn', 'GitHub']) assert.ok(labels.some(x => x.toLowerCase().includes(l.toLowerCase())), `${l} fehlt in ${labels.join('|')}`);
    const text = await page.locator('#ueber-mich .facts').innerText();
    for (const t of ['Industriekaufmann', 'AI-Innovationsmanager', 'IBM AI Developer']) assert.ok(text.includes(t), t);
    for (const url of [site.links.linkedin, site.links.github]) {
      const a = page.locator(`#ueber-mich a[href="${url}"]`);
      assert.equal(await a.getAttribute('target'), '_blank');
      assert.match(await a.getAttribute('rel'), /noopener noreferrer/);
      assert.match(await a.textContent(), /öffnet in neuem Tab/);
    }
    assert.equal(await page.locator('#ueber-mich a[href="/lebenslauf/"]').count(), 1);
    assert.equal(await page.locator('#ueber-mich .process > div').count(), 3);
  });
});

test('Kontakt: Headline und Formular als Hauptaktion; kein Projekt-Button öffnet mehr das Mailprogramm', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    assert.ok(await page.getByRole('heading', { level: 1, name: 'Was möchtest du leichter machen?' }).isVisible());
    const form = page.locator('#kontaktformular');
    assert.equal(await form.count(), 1);
    for (const [id, label] of [['f-name', 'Name'], ['f-email', 'E-Mail-Adresse'], ['f-firma', 'Unternehmen (optional)'], ['f-nachricht', 'Deine Nachricht']]) {
      assert.equal(norm(await page.locator(`label[for="${id}"]`).innerText()), label, id);
    }
    assert.equal(await page.locator('#f-email').getAttribute('autocomplete'), 'email');
    assert.equal(await page.locator('input[name="thema"]').count(), 5);
    assert.match(await form.locator('button[type="submit"]').innerText(), /Anfrage senden/);
    assert.equal(await page.locator('#kontakt a[href="/datenschutz/"]').count(), 1);
    // Projekt-Buttons auf allen Seiten führen auf das Formular, nicht ins Mailprogramm
    for (const url of ['/', '/leistungen/', '/projekte/objelis/']) {
      await page.goto(origin + url, { waitUntil: 'networkidle' });
      const buttons = await page.locator('main a.button, main a.link').evaluateAll(a => a.filter(x => /besprechen|sprechen/i.test(x.textContent)).map(x => x.getAttribute('href')));
      assert.ok(buttons.length > 0, url);
      assert.ok(buttons.every(h => h.startsWith('/kontakt/')), url + ': ' + buttons);
    }
  });
});

test('Kontaktformular: Pflichtfelder melden sich am Feld, Fokus springt zum ersten Fehler', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    await page.click('#kontaktformular button[type="submit"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'f-name');
    for (const id of ['f-name', 'f-email', 'f-nachricht']) {
      assert.equal(await page.locator('#' + id).getAttribute('aria-invalid'), 'true', id);
      assert.ok(await page.locator(`#${id}-error`).isVisible(), id);
    }
    assert.match(await page.locator('[data-form-status]').innerText(), /3 Felder/);
    assert.equal(await page.locator('[data-form-fallback]').isVisible(), false);
    await page.fill('#f-email', 'erika@');
    assert.match(await page.locator('#f-email-error').innerText(), /unvollständig/);
    await page.fill('#f-email', 'erika@firma.de');
    assert.equal(await page.locator('#f-email-error').isVisible(), false);
    assert.equal(await page.locator('#f-email').getAttribute('aria-invalid'), 'false');
  });
});

test('Kontaktformular: ?thema= wählt das Thema vor; ohne Versanddienst bietet es ehrlich den E-Mail-Entwurf mit der Nachricht an', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/kontakt/?thema=software', { waitUntil: 'networkidle' });
    assert.equal(await page.locator('input[name="thema"]:checked').getAttribute('value'), 'software');
    const sent = [];
    page.on('request', r => { if (r.method() === 'POST') sent.push(r.url()); });
    await page.fill('#f-name', 'Erika Muster');
    await page.fill('#f-email', 'erika@firma.de');
    await page.fill('#f-nachricht', 'Wir brauchen ein Kundenportal.');
    await page.click('#kontaktformular button[type="submit"]');
    const fallback = page.locator('[data-form-fallback]');
    assert.ok(await fallback.isVisible());
    assert.match(await fallback.innerText(), /noch nicht freigeschaltet/);
    assert.equal(await page.locator('[data-form-done]').isVisible(), false, 'kein falsches Danke');
    assert.deepEqual(sent, [], 'nichts wurde verschickt');
    const href = await page.locator('[data-fallback-link]').getAttribute('href');
    assert.ok(href.startsWith('mailto:' + site.email + '?'));
    const q = new URLSearchParams(href.split('?')[1]);
    assert.equal(q.get('subject'), 'Projektanfrage: Individuelle Software');
    assert.match(q.get('body'), /Kundenportal[\s\S]*Erika Muster[\s\S]*erika@firma\.de/);
    assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-fallback-link')), true);
  });
});

test('Kontaktformular: mit eingetragenem Versanddienst schickt es JSON und dankt erst nach Erfolg; Fehler behalten die Eingaben', async () => {
  await withSite(async ({ origin, newPage }) => {
    for (const status of [200, 500]) {
      const page = await newPage();
      let body = null;
      await page.route('**/api/kontakt-test', r => { body = JSON.parse(r.request().postData()); r.fulfill({ status, body: '{}' }); });
      await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
      await page.evaluate(() => { document.getElementById('kontaktformular').dataset.endpoint = '/api/kontakt-test'; });
      await page.fill('#f-name', 'Erika Muster');
      await page.fill('#f-email', 'erika@firma.de');
      await page.fill('#f-nachricht', 'Wir brauchen eine Website.');
      await page.click('#kontaktformular button[type="submit"]');
      await page.waitForTimeout(300);
      assert.equal(body.name, 'Erika Muster'); assert.equal(body.email, 'erika@firma.de');
      if (status === 200) {
        assert.ok(await page.locator('[data-form-done]').isVisible());
        assert.equal(await page.locator('#kontaktformular').isVisible(), false);
      } else {
        assert.equal(await page.locator('[data-form-done]').isVisible(), false);
        assert.match(await page.locator('[data-form-status]').innerText(), /nicht geklappt/);
        assert.equal(await page.locator('#f-nachricht').inputValue(), 'Wir brauchen eine Website.');
        assert.ok(await page.locator('[data-form-fallback]').isVisible());
      }
      await page.close();
    }
  });
});

test('Kontaktformular: das Bot-Feld ist für Menschen unsichtbar und nicht per Tab erreichbar', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    const trap = page.locator('#f-website');
    assert.equal(await trap.getAttribute('tabindex'), '-1');
    const box = await trap.boundingBox();
    assert.ok(!box || box.x < 0, 'außerhalb des Bildes');
  });
});

test('Kontakt: Adresse kopieren schreibt in die Zwischenablage und meldet Erfolg', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage({ permissions: ['clipboard-read', 'clipboard-write'] });
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    const btn = page.getByRole('button', { name: 'Adresse kopieren' });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), site.email);
    assert.match(await page.locator('[data-copy-status]').innerText(), /kopiert/i);
  });
});

test('Kontakt: verweigerte Zwischenablage zeigt eine Meldung, der Link bleibt nutzbar', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } }));
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    const btn = page.getByRole('button', { name: 'Adresse kopieren' });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    await page.waitForTimeout(200);
    const status = await page.locator('[data-copy-status]').innerText();
    assert.match(status, /nicht möglich/i);
    assert.ok(status.includes(site.email));
    assert.equal(await page.locator('#kontakt a[href^="mailto:"]').count() >= 1, true);
  });
});

test('Kontakt: ohne Zwischenablage-Unterstützung gibt es keinen toten Knopf', async () => {
  await withSite(async ({ origin, newPage }) => {
    const page = await newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    assert.equal(await page.getByRole('button', { name: 'Adresse kopieren' }).isVisible(), false);
    assert.ok(await page.locator('#kontakt a[href^="mailto:"]').first().isVisible());
  });
});

test('Über mich und Kontakt: kein Überlauf, keine Verstöße (390, 1440), ohne JS vollständig', async () => {
  await withSite(async ({ origin, newPage, axe }) => {
    for (const url of ['/ueber-mich/', '/kontakt/']) for (const width of [390, 1440]) {
      const page = await newPage({ viewport: { width, height: 900 } });
      await page.goto(origin + url, { waitUntil: 'networkidle' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual((await axe(page)).map(v => v.id + ': ' + v.nodes.map(n => n.target).join(' ')), []);
      await page.close();
    }
    const nojs = await newPage({ javaScriptEnabled: false });
    await nojs.goto(origin + '/kontakt/', { waitUntil: 'networkidle' });
    assert.equal(await nojs.getByRole('button', { name: 'Adresse kopieren' }).isVisible(), false);
    assert.ok(await nojs.locator('#kontakt h1').isVisible());
    assert.ok(await nojs.locator('#kontaktformular').isVisible(), 'Formular auch ohne JavaScript');
    assert.match(await nojs.locator('#kontaktformular').getAttribute('action'), /^mailto:/, 'ohne JavaScript wird daraus ein E-Mail-Entwurf');
    await nojs.goto(origin + '/ueber-mich/', { waitUntil: 'networkidle' });
    assert.ok(await nojs.locator('#ueber-mich .facts').isVisible());
  });
});
