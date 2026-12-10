# Neas Studio

Internes AI-Studio von Neas Media: Video- und Bildgenerierung mit vielen Modellen, Preis vor dem Generieren und automatischem Routing zum günstigsten Anbieter.

## Funktionen
- **Video-Studio**: Startbild/Referenzen, Prompt, Modell, Dauer, Format, Qualität, 1–4 Varianten, Live-Preis, Verlauf mit „Wiederverwenden“
- **Bilder**: Prompt-Leiste, Referenzen, 1–4 Bilder pro Durchgang
- **Routing**: Jedes Modell hat mehrere Anbieter mit Preisen (`src/lib/catalog.ts`). Es wird der günstigste Anbieter mit API-Key genommen; schlägt er fehl, automatisch der nächste.
- **Kunden-Mappen**: Referenzbilder und Notizen pro Kunde/Marke, im Studio auswählbar
- **Bibliothek**, **Kosten** (nach Tag, Modell, Anbieter, Mappe, Teammitglied), **Team** (Logins)
- Ergebnisse werden lokal gespeichert (Anbieter-Links laufen ab).

## Anbieter
| Anbieter | Status | Env |
|---|---|---|
| kie.ai | Adapter fertig | `KIE_API_KEY` |
| fal.ai | Adapter fertig | `FAL_KEY` |
| Replicate | Adapter fertig | `REPLICATE_API_TOKEN` |
| reAPI | Adapter fertig | `REAPI_API_KEY` |
| WaveSpeed, Google Vertex, Kling, VideoRouter, WhatsToken, Runware | Preise im Katalog, Adapter folgt | – |

Modell-IDs (`endpoint`) in `catalog.ts` vor dem ersten echten Lauf mit der Doku des Anbieters abgleichen. Preise wurden am 09.12.2026 recherchiert und sollten regelmäßig geprüft werden.

## API-Zugang (Skripte / Claude)
Optional `STUDIO_API_KEY` setzen (mindestens 24 Zeichen, z. B. `openssl rand -hex 32`). Dann akzeptieren alle `/api/*`-Routen zusätzlich den Header `Authorization: Bearer <STUDIO_API_KEY>`. Jobs laufen dann auf den Nutzer `STUDIO_API_USER_ID` (Standard: 1, der Admin) und erscheinen unter „API (Claude)“ in Verlauf und Kosten. Ohne die Variable ist der Zugang aus.

## Lokal starten
```bash
cp .env.example .env   # Werte eintragen
npm install
npm run dev
```

## Deploy auf Railway
1. Neues Projekt → „Deploy from GitHub repo“ → dieses Repo (nutzt das `Dockerfile`).
2. **Volume** anlegen und auf `/data` mounten (Datenbank + Dateien).
3. Variablen aus `.env.example` setzen (`APP_URL` = deine Subdomain).
4. Unter Settings → Networking die eigene Domain (z. B. `studio.deine-domain.de`) hinzufügen und den CNAME beim Domain-Anbieter eintragen.
