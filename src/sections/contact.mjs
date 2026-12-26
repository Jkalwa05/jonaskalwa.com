import { esc, arrow, mailto, TOPICS, loop } from '../lib-html.mjs';

/**
 * Kontaktseite mit Formular. Versand: site.contactEndpoint (leer = noch nicht angeschlossen).
 * Ohne JavaScript schickt das Formular als E-Mail-Entwurf (mailto, text/plain).
 */
/** Letzte Szene der Startseite: Der Satz läuft durch die Jahreszahl, die auf der Bühne aus Blöcken gebaut wird. */
function contactSection(site) {
  return `<section id="kontakt" class="scene" data-section style="--n:1" aria-labelledby="kontakt-title">
  <div class="layer layer--year" data-at="0" data-gl="year">
    <div class="wrap copy">
      <h2 id="kontakt-title"><span class="line">Was willst du</span> <span class="year" data-year>2027</span> <span class="line">${loop('leichter')} machen?</span></h2>
      <div class="copy-end"><div class="actions"><a class="button" href="/kontakt/">Projekt besprechen ${arrow}</a></div>
      <p><a class="link" href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></div>
    </div>
  </div>
</section>`;
}

export default function contact(site, { page = false } = {}) {
  if (!page) return contactSection(site);
  const field = (id, label, input, { optional = false, hint = '' } = {}) => `<div class="field">
            <label for="f-${id}">${esc(label)}${optional ? ' <span class="field__optional">(optional)</span>' : ''}</label>
            ${hint ? `<p class="field__hint" id="f-${id}-hint">${esc(hint)}</p>` : ''}${input}
            <p class="field__error" id="f-${id}-error" hidden></p>
          </div>`;
  const topics = TOPICS.map(([key, label]) => `<label class="choice"><input type="radio" name="thema" value="${key}"><span>${esc(label)}</span></label>`).join('');
  return `<section id="kontakt" class="contact-page page-first" aria-labelledby="kontakt-title">
  <div class="wrap">
    <div class="contact-page-grid">
      <div class="contact-intro">
        <h1 id="kontakt-title">Was möchtest du ${loop('leichter')} machen?</h1>
        <p class="lead">Schreib mir, was du brauchst. Ich melde mich persönlich.</p>
        <div class="contact-direct-box">
          <p>Lieber direkt? <a class="link" href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>
          <button class="button button--ghost button--small" type="button" data-copy-email="${esc(site.email)}" hidden>Adresse kopieren</button>
          <p class="status" data-copy-status role="status" aria-live="polite"></p>
        </div>
      </div>
      <div class="contact-form-wrap">
        <form class="contact-form" id="kontaktformular" action="${esc(mailto(site, 'Projektanfrage', ''))}" method="post" enctype="text/plain" data-endpoint="${esc(site.contactEndpoint || '')}" data-email="${esc(site.email)}" aria-labelledby="form-title">
          <h2 id="form-title" class="form-title">Deine Anfrage</h2>
          ${field('name', 'Name', '<input id="f-name" name="name" type="text" autocomplete="name" required aria-describedby="f-name-error">')}
          ${field('email', 'E-Mail-Adresse', '<input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="f-email-error">')}
          ${field('firma', 'Unternehmen', '<input id="f-firma" name="firma" type="text" autocomplete="organization" aria-describedby="f-firma-error">', { optional: true })}
          <fieldset class="field field--choices">
            <legend>Worum geht es? <span class="field__optional">(optional)</span></legend>
            <div class="choices">${topics}</div>
          </fieldset>
          ${field('nachricht', 'Deine Nachricht', '<textarea id="f-nachricht" name="nachricht" rows="6" required aria-describedby="f-nachricht-hint f-nachricht-error"></textarea>', { hint: 'Was soll leichter werden, was kostet dich gerade Zeit? Ein paar Sätze reichen.' })}
          <div class="field field--trap" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
          <p class="form-note">Ich nutze deine Angaben nur, um deine Anfrage zu beantworten. Mehr dazu in der <a class="link" href="/datenschutz/">Datenschutzerklärung</a>.</p>
          <div class="form-actions"><button class="button" type="submit">Anfrage senden ${arrow}</button></div>
          <p class="status form-status" data-form-status role="status" aria-live="polite"></p>
          <div class="form-fallback" data-form-fallback hidden>
            <p>Der Versand über das Formular ist noch nicht freigeschaltet. Deine Nachricht geht nicht verloren: Öffne sie als E-Mail-Entwurf und schick sie selbst ab.</p>
            <a class="button" data-fallback-link href="mailto:${esc(site.email)}">E-Mail mit deiner Nachricht öffnen ${arrow}</a>
          </div>
        </form>
        <div class="form-done" data-form-done hidden tabindex="-1">
          <h2>Danke, deine Anfrage ist angekommen.</h2>
          <p>Ich lese sie persönlich und melde mich bei dir.</p>
        </div>
      </div>
    </div>
  </div>
</section>`;
}
