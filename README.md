# famiswiss

Familienkarte der Schweiz: Ausflüge, aktuelle Events, Spielplätze, Museen, Kliniken und Notfallnummern auf einer Karte. Installierbare Web-App (PWA), funktioniert auch offline.

## Stand

| Etappe | Inhalt | Stand |
|---|---|---|
| 1 | Plan, Designkonzept, Logo | erledigt (Logo A «Kreuznadel») |
| 2 | Designsystem, Navigation, Icons | erledigt |
| 3 | Karte (MapLibre, swisstopo), Cluster, Filter, Detailblatt, Deep Links | erledigt, swisstopo-Karte noch nicht live getestet |
| 4 | SOS, Suche, Liste, Favoriten, «In meiner Nähe» | gebaut; **Notfallnummern noch nicht gegen die Quellen geprüft** |
| 5 | Animationen, Dunkelmodus, Onboarding | teilweise |
| 6 | Montags-Pipeline mit Quellen-Adaptern, GitHub Actions | Grundgerüst (`npm run update-data`) |
| 7 | PWA-Feinschliff, Lighthouse, Barrierefreiheit | offen |

## Entwickeln

```bash
npm install
npm run dev
```

| Befehl | Zweck |
|---|---|
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm test` | Unit-Tests (Vitest) |
| `npm run update-data` | Wöchentliches Update: prüfen, abgelaufene Events entfernen, veröffentlichen, Changelog schreiben (`--dry` schreibt nichts) |
| `npm run import-dump -- <ordner>` | Einmaliger Import aus der bisherigen famiswiss |
| `npm run build-outline` | Offline-Grundkarte `public/data/ch-base.json` neu erzeugen |
| `npm run build-icons` | PWA-Icons aus dem Logo rendern (braucht Playwright/Chromium) |

## Daten

- `data/entries.json` ist der Bestand, eine Zeile pro Eintrag, geprüft mit Zod (`src/data/schema.ts`).
- Veröffentlicht wird nach `public/data/index.json` und `public/data/cantons/<KT>.json`. Die App lädt nur die Kantone im sichtbaren Kartenausschnitt.
- Startdaten: geprüfte Anlässe und Orte der bisherigen famiswiss, ohne Fotos und ohne Personendaten. `lastVerified` ist bei allen noch leer.
- Fotos nur mit freier Lizenz oder Erlaubnis; Urheber und Lizenz stehen im Eintrag (`photo.credit`, `photo.licence`).

## Notfallnummern

`src/data/sos.ts` enthält jede Nummer mit ihrer offiziellen Quelle. Vor dem Livegang muss jede Nummer mit der Quelle verglichen und das Datum in `checked` eingetragen werden. Ein Test schlägt fehl, sobald sich eine Nummer ändert.

## Datenschutz

Kein Konto, keine Tracker. Der Standort wird nur im Browser verwendet. Favoriten und Einstellungen liegen im `localStorage` des Geräts.

## Quellen und Lizenzen

- Karte: swisstopo Basiskarte (Vektor), Fallback aus [swiss-maps](https://github.com/interactivethings/swiss-maps) (BSD-3, Geometrie swisstopo)
- Schriften: Inter und Instrument Sans (SIL Open Font License)
