import type { Category } from './schema';

/**
 * Each category: label, colour (all with AA contrast against a white icon) and a 24px stroke icon.
 * Red is reserved for current events; the other hues are muted and of similar lightness.
 */
export const CATEGORY_META: Record<Category, { label: string; color: string; icon: string }> = {
  event: { label: 'Aktuelle Events', color: '#DA291C', icon: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 12l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z' },
  ausflug: { label: 'Ausflüge', color: '#2F6A9B', icon: 'M3 20h18M5 20l5-9 3 5 2-3 4 7M15 6a2 2 0 1 0 0-.01' },
  museum: { label: 'Museen & Sehenswürdigkeiten', color: '#7A5AA6', icon: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18' },
  ski: { label: 'Ski & Schlitteln', color: '#2C7C8C', icon: 'M4 18l16-6M8 7l3 3-2 4M14 5a1.6 1.6 0 1 0 0-.01M6 21h4' },
  wandern: { label: 'Wandern', color: '#2F7D55', icon: 'M13 4a1.6 1.6 0 1 0 0-.01M10 21l2-7 3 3v4M9 12l2-4 4 3 2 1M8 21l2-5' },
  spielplatz: { label: 'Spielplätze', color: '#3B7A2E', icon: 'M4 20V8l4-3 4 3v12M4 12h8M14 20l4-12M18 8l2 12M16 14h3' },
  bibliothek: { label: 'Bibliotheken', color: '#5D5AA6', icon: 'M5 4h4v16H5zM11 4h4v16h-4zM17 5l3 1-3 14-3-1' },
  restaurant: { label: 'Restaurants', color: '#9A6418', icon: 'M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 3v5M16 21V3c2 1 3 4 3 7h-3' },
  unterkunft: { label: 'Unterkünfte', color: '#8A5A2B', icon: 'M3 20V9l9-5 9 5v11M3 20h18M9 20v-6h6v6' },
  klinik: { label: 'Kliniken & Praxen', color: '#3D3D3D', icon: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z' },
  babysitter: { label: 'Babysitter-Vermittlung', color: '#4A4A4A', icon: 'M9 7a3 3 0 1 0 0-.01M17 10a2 2 0 1 0 0-.01M4 20c0-3 2.5-5 5-5s5 2 5 5M14 20c0-2 1.5-3.5 3-3.5s3 1.5 3 3.5' },
  hilfe: { label: 'Hilfe in der Nähe', color: '#555555', icon: 'M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z' },
};

export const SUBTYPE_LABEL: Record<string, string> = {
  spital: 'Spital mit Notfall',
  kinderklinik: 'Kinderklinik / Kindernotfall',
  praxis: 'Kinder-Permanence',
  geburtshaus: 'Geburtshaus',
  hotel: 'Hotel',
  ferienwohnung: 'Ferienwohnung',
  jugendherberge: 'Jugendherberge',
  camping: 'Camping',
  bauernhof: 'Ferien auf dem Bauernhof',
  skigebiet: 'Skigebiet',
  schlitteln: 'Schlittelweg',
  rodel: 'Rodelbahn',
  sommer: 'Sommerwanderung',
  winter: 'Winterwanderung',
};
