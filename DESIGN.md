# Kalwa Software: Schwarz, Cyan, Magenta

Die Startseite ist eine Folge von acht festen Szenen plus Fuß: eine Wischbewegung springt genau eine Szene weiter. 3D-Objekte auf schwarzem Grund mit cyanem und magentafarbenem Licht tragen das Bild, der Text bleibt kurz. Leitmotiv ist der Schnitt: ein Mauszeiger aus 20 Scheiben, ein schräger Schnitt zwischen zwei Projekten, ein Gerät aus 20 Messschichten.

## Regeln aus dem Feedback vom 26.12.2026
- **Gesunde Mitte:** Schrift und Bedienung ruhig, Bühne auffällig. Keine zwei benachbarten Szenen sind gleich aufgebaut.
- **Grundschrift:** Helvetica Neue, Helvetica, Arial in 400 und 500, nichts Fettes.
- **Akzentschrift „Kalwa Display“:** eigene Monolinie mit Schlaufen (`brand/schrift/`). Höchstens ein Wort je Überschrift, nie auf Knöpfen oder im Fließtext. Im Template `loop('Wort')`.
- **Name:** „kalwa software“ komplett in der Akzentschrift. Kein Bildzeichen in der Kopfzeile, kein großes k auf der Bühne. Ein Klick auf den Namen springt an den Anfang der Startseite.
- **Rund statt eckig:** Knöpfe, Eingabefelder und Themen-Auswahl sind Pillen, Bilder haben runde Ecken.
- **Text:** pro Szene eine kurze Überschrift und höchstens ein Satz. Längere Texte stehen auf den Unterseiten.
- **Beispiele:** Polarstahl und AK teilen sich eine Szene, getrennt durch einen schrägen Schnitt: links Cyan, rechts Magenta (`js/gl/split.js`). Der Zeiger verschiebt den Schnitt, jede Hälfte ist ein Link. objelis hat eine eigene Szene.
- **Schluss:** „Was willst du 2027 leichter machen?“ läuft durch die Jahreszahl aus Blöcken. Der neue Job steht nur im Lebenslauf.
- **Wörter** blenden nur ein und aus. Kein Zerlegen, kein Farbversatz.
- **Licht:** feste Obergrenze in `js/gl/post.js` (`CEIL`). Der Farbton bleibt erhalten, Cyan wird nie zu Weiß.
- **Nichts blitzt.** Gemessen je Bildfeld (1/144 des Bildes, strenger als WCAG 2.3.1): höchstens 3 Wechsel pro Sekunde.

## Quellen und Build
- `src/`: Seiten (`pages/`, `sections/`), Inhalte (`content/`), CSS (`css/`), JS (`js/`, 3D in `js/gl/`).
- `brand/tokens.json` ist die einzige Quelle der Tokens und wird zu `dist/tokens.css`.
- `npm run build` erzeugt `dist/`. `dist/assets/` wird dabei nicht angefasst.
- `brand/schrift/build.py` erzeugt `dist/assets/kalwa-display.woff2` (braucht Python mit fonttools und brotli).
- `npm run dev` liefert ausschließlich auf `127.0.0.1:4173`.
- Nach Änderungen an Licht oder Objekten: `BASE_URL=http://127.0.0.1:<Port> node scripts/render-stills.mjs`, damit die Standbilder dazu passen.

## Szenen der Startseite
0 Mauszeiger · 1 Websites · 2 Eigene Software · 3 Automatisierung · 4 Polarstahl und AK · 5 objelis · 6 Über mich · 7 Was willst du 2027 leichter machen? · 8 Fuß

- Jede Szene ist ein `.layer` mit `data-at` in seinem Abschnitt, der Abschnitt nennt mit `--n` die Zahl seiner Szenen.
- `js/gesture.js` erkennt einzelne Wischgesten und filtert den Nachlauf von Trackpads. `js/deck.js` führt die Szene `state.t`, zieht die echte Scrollposition mit und legt die Dauer je Übergang fest. `js/gl/stage.js` zeichnet aus `state.t`.
- Bedienung: Wischen, Mausrad, Pfeiltasten, Leertaste, Bild auf/ab, Pos1/Ende, Knopf unten rechts, Striche am rechten Rand. Weite Sprünge blenden kurz ab.
- Unterseiten scrollen normal.

## Ruhige Fassung
Schalter „Animation“ unten rechts (`sessionStorage`, bis der Tab geschlossen wird). Dieselbe Fassung erscheint ohne JavaScript, ohne WebGL, bei reduzierter Bewegung oder unter 540 px Bildhöhe: normale Abschnitte mit Standbildern, alle Inhalte vorhanden.

## Prüfung
`npm run build && npm test`: Gestenerkennung, eine Geste gleich eine Szene (Trackpad, Finger, Tastatur), Text je Szene vollständig im Bild von 320 bis 1440 px, Helligkeitsgrenze, 4K, Pause, ruhige Fassung, Formular, axe WCAG 2.2 AA, Überlauf, Tastatur, LCP/CLS.

## Grenzen
Nur lokal. Keine Veröffentlichung, kein Deployment, kein Push ohne ausdrückliche neue Freigabe durch Jonas (AGENTS.md). Die Rechtstexte sind für die lokale Vorschau formuliert und müssen vor einer Veröffentlichung hostingabhängig ergänzt werden.

## Kontaktformular (Stand 25.11.2026)

- `/kontakt/` trägt ein Formular (Name, E-Mail, Unternehmen optional, Thema optional, Nachricht) auf dunkler Platte. Alle „besprechen“-Buttons führen auf `/kontakt/`, Leistungen und objelis mit `?thema=…` (Themen in `src/lib-html.mjs` `TOPICS`).
- Versand: `site.json` `contactEndpoint`. **Leer, bis Jonas einen Dienst anschließt.** Solange leer, verschickt das Formular nichts, sagt das offen und bietet den E-Mail-Entwurf mit der eingegebenen Nachricht an. Mit Endpunkt: POST als JSON (`name`, `email`, `firma`, `thema`, `themaLabel`, `nachricht`, `website` als Bot-Falle), Danke erst nach Antwort 2xx, bei Fehler bleiben die Eingaben stehen.
- Ohne JavaScript: `action="mailto:…"`, der Browser öffnet einen Entwurf.
- Vor dem Anschließen: Datenschutzerklärung um den Versanddienst ergänzen.
