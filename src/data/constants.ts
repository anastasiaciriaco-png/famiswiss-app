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
