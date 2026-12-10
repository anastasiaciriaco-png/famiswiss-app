/** Constants shared by the app and the data scripts. Kept free of Zod so the app bundle stays small. */
export const CATEGORIES = [
  'event',
  'ausflug',
  'museum',
  'ski',
  'wandern',
  'spielplatz',
  'bibliothek',
  'restaurant',
  'unterkunft',
  'klinik',
  'babysitter',
  'hilfe',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CANTONS = [
  'AG', 'AI', 'AR', 'BE', 'BL', 'BS', 'FR', 'GE', 'GL', 'GR', 'JU', 'LU', 'NE',
  'NW', 'OW', 'SG', 'SH', 'SO', 'SZ', 'TG', 'TI', 'UR', 'VD', 'VS', 'ZG', 'ZH',
] as const;
export type Canton = (typeof CANTONS)[number];

export const AGES = ['0-3', '4-6', '7-12', '13+'] as const;

/** Family-friendliness of an entry: yes, only partly (e.g. from a certain age), or rather for adults. */
export const FAMILY_LEVELS = ['ja', 'bedingt', 'erwachsene'] as const;
export type FamilyLevel = (typeof FAMILY_LEVELS)[number];

/** Short family hints shown as tags. Labels in src/i18n/<lang>.json under "fam". */
export const FAMILY_TAGS = [
  'pram', 'noPram', 'playground', 'playCorner', 'kidsMenu', 'highchair', 'changing',
  'kidsSkiSchool', 'kidsLand', 'shortRun', 'kidsSection', 'storytime', 'ludo', 'theme', 'handsOn',
] as const;
export type FamilyTag = (typeof FAMILY_TAGS)[number];
