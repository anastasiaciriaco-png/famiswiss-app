/**
 * Emergency numbers. These are bundled into the app (no network needed).
 *
 * Every number must match its official source. Check them before each release and record the
 * date in `checked`. A number whose `checked` is null has not yet been compared with the source
 * page from this project and must be verified before the app goes live.
 */
export type SosNumber = { number: string; label: string; detail: string; source: { name: string; url: string }; checked: string | null; urgent?: boolean };

// All numbers compared with the sources on 2026-12-09.
const CH = { name: 'ch.ch – Notfälle in der Schweiz', url: 'https://www.ch.ch/de/sicherheit-und-recht/gefahren-und-notfalle/' };
const D = '2026-12-09';

export const SOS_NUMBERS: SosNumber[] = [
  { number: '144', label: 'Sanität / Ambulanz', detail: 'Medizinischer Notfall, Unfall, Bewusstlosigkeit', urgent: true, source: CH, checked: D },
  { number: '117', label: 'Polizei', detail: 'Gefahr, Gewalt, Verbrechen, Unfall auf der Strasse', urgent: true, source: CH, checked: D },
  { number: '118', label: 'Feuerwehr', detail: 'Brand, Rauch, eingeschlossene Personen', urgent: true, source: CH, checked: D },
  { number: '112', label: 'Europäischer Notruf', detail: 'Alarmzentrale der Polizei. Geht auch mit ausländischer SIM-Karte oder Prepaid ohne Guthaben', urgent: true, source: CH, checked: D },
  { number: '1414', label: 'Rega', detail: 'Luftrettung, z. B. in den Bergen. Aus dem Ausland: +41 333 333 333', urgent: true, source: { name: 'Rega – Alarmnummern', url: 'https://www.rega.ch/' }, checked: D },
  { number: '145', label: 'Tox Info Suisse', detail: 'Vergiftung, verschluckte Mittel oder Pflanzen, rund um die Uhr', source: { name: 'Tox Info Suisse', url: 'https://www.toxinfo.ch/' }, checked: D },
  { number: '147', label: 'Pro Juventute', detail: 'Beratung für Kinder und Jugendliche, jederzeit erreichbar', source: { name: 'Pro Juventute 147', url: 'https://www.147.ch/' }, checked: D },
  { number: '143', label: 'Die Dargebotene Hand', detail: 'Gespräch in schwierigen Situationen, anonym. 20 bis 70 Rappen pro Gespräch', source: { name: 'Die Dargebotene Hand', url: 'https://www.143.ch/' }, checked: D },
];

export const telHref = (n: string) => `tel:${n.replace(/[^0-9+]/g, '')}`;
