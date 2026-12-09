/**
 * Emergency numbers. These are bundled into the app (no network needed).
 *
 * Every number must match its official source. Check them before each release and record the
 * date in `checked`. A number whose `checked` is null has not yet been compared with the source
 * page from this project and must be verified before the app goes live.
 */
export type SosNumber = { number: string; label: string; detail: string; source: { name: string; url: string }; checked: string | null; urgent?: boolean };

export const SOS_NUMBERS: SosNumber[] = [
  { number: '144', label: 'Sanität / Ambulanz', detail: 'Medizinischer Notfall, Unfall, Bewusstlosigkeit', urgent: true, source: { name: 'ch.ch – Notrufnummern', url: 'https://www.ch.ch/' }, checked: null },
  { number: '117', label: 'Polizei', detail: 'Gefahr, Gewalt, Verbrechen', urgent: true, source: { name: 'ch.ch – Notrufnummern', url: 'https://www.ch.ch/' }, checked: null },
  { number: '118', label: 'Feuerwehr', detail: 'Brand, Rauch, eingeschlossene Personen', urgent: true, source: { name: 'ch.ch – Notrufnummern', url: 'https://www.ch.ch/' }, checked: null },
  { number: '112', label: 'Europäischer Notruf', detail: 'Funktioniert in ganz Europa, auch ohne SIM-Karte', urgent: true, source: { name: 'ch.ch – Notrufnummern', url: 'https://www.ch.ch/' }, checked: null },
  { number: '1414', label: 'Rega', detail: 'Luftrettung, z. B. in den Bergen', urgent: true, source: { name: 'Rega', url: 'https://www.rega.ch/' }, checked: null },
  { number: '145', label: 'Tox Info Suisse', detail: 'Vergiftung, verschluckte Mittel oder Pflanzen', source: { name: 'Tox Info Suisse', url: 'https://www.toxinfo.ch/' }, checked: null },
  { number: '147', label: 'Pro Juventute', detail: 'Beratung für Kinder und Jugendliche, rund um die Uhr', source: { name: 'Pro Juventute 147', url: 'https://www.147.ch/' }, checked: null },
  { number: '143', label: 'Die Dargebotene Hand', detail: 'Gespräch in schwierigen Situationen', source: { name: 'Die Dargebotene Hand', url: 'https://www.143.ch/' }, checked: null },
];

export const telHref = (n: string) => `tel:${n.replace(/[^0-9+]/g, '')}`;
