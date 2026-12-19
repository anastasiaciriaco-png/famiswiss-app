# famiswiss

Familienkarte der Schweiz: Ausflüge, aktuelle Events, Spielplätze, Museen, Kliniken und Notfallnummern auf einer Karte. Installierbare Web-App (PWA), funktioniert auch offline.

## Stand

| Etappe | Inhalt | Stand |
|---|---|---|
| 1 | Plan, Designkonzept, Logo | erledigt (Logo A «Kreuznadel») |
| 2 | Designsystem, Navigation, Icons | erledigt |
| 3 | Karte (MapLibre, swisstopo), Cluster, Filter, Detailblatt, Deep Links | erledigt, mit swisstopo-Karte getestet |
| 4 | SOS, Suche, Liste, Favoriten, «In meiner Nähe» | erledigt; Notfallnummern am 9.12.2026 gegen die Quellen geprüft |
| 5 | Animationen, Dunkelmodus, Onboarding | erledigt (Willkommensfenster nie auf der SOS-Seite) |
| 6 | Montags-Pipeline mit Quellen-Adaptern, GitHub Actions | erledigt: OpenStreetMap-Spielplätze; MySwitzerland wartet auf Zugang |
| 7 | PWA-Feinschliff, Lighthouse, Barrierefreiheit | SOS-Seite ≥ 90 in allen Kategorien; Kartenseite siehe unten |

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
- Von Hand geprüfte Einträge haben die ID-Vorsilbe `fs-` und kommen mit `npx tsx scripts/add-manual-entries.ts <datei.json>` dazu (Kanton aus den Koordinaten, Dubletten werden übersprungen). Keine Import-Quelle besitzt diese Vorsilbe, darum überschreibt oder löscht das Montags-Update sie nie.
- Familienfreundlichkeit: Feld `family` (`ja`, `bedingt`, `erwachsene`, dazu `minAge` und Hinweise wie `pram`, `noPram`, `playground`). Fehlt das Feld, leitet die App es aus Alter, Ausstattung und Beschreibung ab (`src/lib/family.ts`). Kliniken, Hilfe und Babysitter bekommen kein Label.

## Montags-Update

`.github/workflows/update-data.yml` läuft jeden Montag um 04:00 Zürcher Zeit (zwei UTC-Zeitpläne, ein Schritt lässt nur den 04:00-Lauf durch) und lässt sich von Hand starten.

1. Jede Quelle in `scripts/sources/` liefert Einträge über eine offizielle API, kein Scraping.
2. Zod prüft jeden Eintrag; ungültige werden verworfen und gezählt.
3. Neue Einträge, die einem bestehenden entsprechen (gleiche Kategorie, unter 60 m oder unter 400 m mit ähnlichem Namen), werden als Dublette übersprungen.
4. Was eine Quelle nicht mehr liefert, fällt weg. Fällt eine Quelle aus, bleiben ihre bisherigen Einträge.
5. Abgelaufene Anlässe werden entfernt.
6. `changelog/YYYY-Www.json` hält fest, was neu, geändert, entfernt und übersprungen wurde.

| Quelle | Adapter | Stand |
|---|---|---|
| OpenStreetMap (Overpass API, ODbL) | `osm-playgrounds.ts` | aktiv: benannte öffentliche Spielplätze |
| MySwitzerland (ST OpenData API, `opendata.myswitzerland.io/v1`) | `myswitzerland.ts` | aktiv, sobald das Secret `MYSWITZERLAND_API_KEY` und die Variable `MYSWITZERLAND_FACET_FILTER=suitablefortype:family` gesetzt sind (Probelauf: 280 Ziele, 26 Dubletten) (Schlüssel: [developer.myswitzerland.io](https://developer.myswitzerland.io/sign-up)) |

Lokal: `npm run update-data` (Optionen `--dry`, `--only <quelle>`, `--skip <quelle>`, `--today JJJJ-MM-TT`).

`.github/workflows/deploy.yml` baut nach jedem Push auf `main` und nach jedem Montags-Update und schreibt das Ergebnis in den Zweig `gh-pages`. In den Pages-Einstellungen muss «Deploy from a branch» mit `gh-pages` / `(root)` gewählt sein.

## Sprachen

16 Sprachen wie in der bisherigen famiswiss: Deutsch, Français, Italiano, Rumantsch, English, Español, Português, Shqip, Українська, Türkçe, Bosanski/Hrvatski/Srpski, தமிழ், ትግርኛ, العربية, فارسی, دری. Arabisch, Persisch und Dari werden von rechts nach links angezeigt. Deutsch ist immer im Paket, die anderen Sprachen werden bei Bedarf geladen und offline zwischengespeichert. Alle Übersetzungen ausser Deutsch sind maschinennah erstellt und müssen noch von Muttersprachigen geprüft werden. Einträge und SOS-Beschreibungen erscheinen in der Originalsprache; Einträge mit Übersetzung zusätzlich auf FR, IT und EN.

## Lighthouse

Gemessen lokal (Mobil-Profil, 19. Dezember 2026, erster Besuch):

| Seite | Leistung | LCP | Blockierzeit (TBT) |
|---|---|---|---|
| `/sos` | 97 | 2,3 s | 90 ms |
| `/` (Karte) | 61–62 (vorher 41–42) | 2,8 s (vorher 5,9–6,7 s) | 4,8–6,4 s |

Das Willkommensfenster gehört jetzt zum Hauptpaket und erscheint ohne Einblenden; das hat die Anzeige (LCP) mehr als halbiert. Die verbleibende Blockierzeit kommt fast ganz vom Zeichnen der swisstopo-Karte ohne Grafikkarte (WebGL in Software, Messumgebung). Ohne den Kartenstil liegt sie bei 1,3 s. Auf echten Geräten zeichnet die Grafikkarte; 90 Punkte erreicht die Kartenseite in dieser Messumgebung aber nur, wenn die Karte erst nach dem ersten Antippen lädt.

## Notfallnummern

`src/data/sos.ts` enthält jede Nummer mit ihrer offiziellen Quelle. Jede Nummer wurde mit der Quelle verglichen; das Datum steht in `checked`. Vor jedem Release erneut prüfen. Ein Test schlägt fehl, sobald sich eine Nummer ändert.

## Datenschutz

Kein Konto, keine Tracker. Der Standort wird nur im Browser verwendet. Favoriten und Einstellungen liegen im `localStorage` des Geräts.

## Quellen und Lizenzen

- Karte: swisstopo Basiskarte (Vektor), Fallback aus [swiss-maps](https://github.com/interactivethings/swiss-maps) (BSD-3, Geometrie swisstopo)
- Spielplätze: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright)
- Ausflugsziele (Quelle MySwitzerland): Schweiz Tourismus, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), mit Link zur Originalseite bei jedem Eintrag; Bilder werden nicht übernommen ([Nutzungsbedingungen](https://developer.myswitzerland.io/terms-and-conditions/))
- Schriften: Inter und Instrument Sans (SIL Open Font License)
