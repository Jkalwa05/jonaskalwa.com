# Kalwa Software

Schwarz, Cyan und Magenta: acht feste Szenen mit 3D, eine Wischbewegung je Szene. Details: `DESIGN.md`.

```sh
npm install
npm run build   # Tokens, Seiten, CSS, JS nach dist/ und statische Prüfung
npm run dev     # nur http://127.0.0.1:4173
npm test        # Playwright-Prüfungen gegen einen lokalen Testserver (Port 4181)
```

Der Testbrowser kommt aus dem Playwright-Cache; bei Bedarf `CHROME_PATH` auf eine Chromium-Binärdatei setzen.

Entwickelt wird lokal. Ein Push auf `main` geht über Vercel direkt live und braucht vorher eine ausdrückliche Freigabe.
