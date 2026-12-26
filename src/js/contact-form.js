// Kontaktformular: eigene Prüfung mit Hinweisen am Feld, Thema aus ?thema=…, Versand an data-endpoint.
// Solange kein Endpunkt eingetragen ist, wird nichts verschickt: das Formular sagt das offen und bietet
// den fertigen E-Mail-Entwurf mit der eingegebenen Nachricht an.

const MESSAGES = {
  name: { valueMissing: 'Bitte gib deinen Namen an.' },
  email: { valueMissing: 'Bitte gib deine E-Mail-Adresse an, damit ich antworten kann.', typeMismatch: 'Diese E-Mail-Adresse sieht unvollständig aus, zum Beispiel name@firma.de.' },
  nachricht: { valueMissing: 'Bitte schreib kurz, worum es geht.' },
};

export function initContactForm(root = document) {
  const form = root.querySelector('#kontaktformular');
  if (!form) return;
  form.noValidate = true;
  const status = form.querySelector('[data-form-status]');
  const fallback = form.querySelector('[data-form-fallback]');
  const fallbackLink = form.querySelector('[data-fallback-link]');
  const done = root.querySelector('[data-form-done]');
  const submit = form.querySelector('button[type="submit"]');

  const topic = new URLSearchParams(location.search).get('thema');
  const radio = topic && form.querySelector(`input[name="thema"][value="${CSS.escape(topic)}"]`);
  if (radio) radio.checked = true;

  const showError = (input, text) => {
    const box = form.querySelector(`#${input.id}-error`);
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (!box) return;
    box.textContent = text;
    box.hidden = !text;
  };
  const check = input => {
    const m = MESSAGES[input.name];
    if (!m) return true;
    if (input.type !== 'radio') input.value = input.value.trim() === '' ? '' : input.value;
    const v = input.validity;
    const text = v.valueMissing ? m.valueMissing : v.typeMismatch ? m.typeMismatch : '';
    showError(input, text || '');
    return !text;
  };
  const fields = () => [...form.querySelectorAll('input[name], textarea[name]')].filter(i => MESSAGES[i.name]);
  // Fehler erst nach dem ersten Absenden live korrigieren, nicht schon beim ersten Tippen.
  let tried = false;
  form.addEventListener('input', e => { if (tried && MESSAGES[e.target.name]) check(e.target); });

  const data = () => {
    const f = new FormData(form);
    const label = form.querySelector(`input[name="thema"][value="${f.get('thema')}"]`)?.nextElementSibling?.textContent || '';
    return { name: (f.get('name') || '').trim(), email: (f.get('email') || '').trim(), firma: (f.get('firma') || '').trim(), thema: f.get('thema') || '', themaLabel: label, nachricht: (f.get('nachricht') || '').trim(), website: f.get('website') || '' };
  };
  const draft = d => {
    const subject = d.themaLabel ? `Projektanfrage: ${d.themaLabel}` : 'Projektanfrage';
    const body = `${d.nachricht}\n\n${d.name}${d.firma ? `\n${d.firma}` : ''}\n${d.email}`;
    return `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    tried = true;
    status.textContent = '';
    fallback.hidden = true;
    const invalid = fields().filter(i => !check(i));
    if (invalid.length) {
      status.textContent = invalid.length === 1 ? 'Bitte ergänze ein Feld.' : `Bitte ergänze ${invalid.length} Felder.`;
      invalid[0].focus();
      return;
    }
    const d = data();
    if (d.website) return; // Falle für Bots: still nichts tun
    fallbackLink.href = draft(d);
    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      fallback.hidden = false;
      fallbackLink.focus();
      return;
    }
    submit.disabled = true;
    status.textContent = 'Wird gesendet …';
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (!res.ok) throw new Error(String(res.status));
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      status.textContent = 'Das hat leider nicht geklappt. Deine Eingaben sind noch da.';
      fallback.querySelector('p').textContent = 'Du kannst die Nachricht auch als E-Mail-Entwurf öffnen und selbst abschicken.';
      fallback.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });
}
