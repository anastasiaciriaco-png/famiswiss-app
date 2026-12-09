import type { Entry } from '../data/schema';

/** Entry text in the chosen language, German when no translation exists. */
export function localized(e: Entry, lang: string) {
  const tr = lang === 'fr' || lang === 'it' || lang === 'en' ? e.tr?.[lang] : undefined;
  return {
    name: tr?.name ?? e.name,
    summary: tr?.summary ?? e.summary,
    hours: tr?.hours ?? e.hours,
    price: tr?.price ?? e.price.text,
  };
}

export const mapsHref = (e: Entry) => `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lon}`;
