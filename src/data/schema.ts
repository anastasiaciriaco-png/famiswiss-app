import { z } from 'zod';

import { AGES, CANTONS, CATEGORIES, FAMILY_LEVELS, FAMILY_TAGS } from './constants';
export { AGES, CANTONS, CATEGORIES, FAMILY_LEVELS, FAMILY_TAGS };
export type { Canton, Category } from './constants';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const httpsUrl = z.string().url().startsWith('https://');

/** Text in one other language. German is the main text on the entry itself. */
const Translation = z
  .object({
    name: z.string().optional(),
    summary: z.string().optional(),
    hours: z.string().optional(),
    price: z.string().optional(),
  })
  .strict();

export const EntrySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    name: z.string().min(2),
    category: z.enum(CATEGORIES),
    /** Finer kind inside a category, e.g. spital, praxis, geburt, rodel. */
    subtype: z.string().optional(),
    lat: z.number().min(45.8).max(47.9),
    lon: z.number().min(5.9).max(10.6),
    address: z.string().optional(),
    city: z.string().optional(),
    canton: z.enum(CANTONS),
    summary: z.string().min(5),
    hours: z.string().optional(),
    start: isoDate.optional(),
    end: isoDate.optional(),
    ages: z.array(z.enum(AGES)).default([]),
    indoor: z.boolean().optional(),
    price: z.object({ free: z.boolean(), text: z.string().optional() }),
    url: httpsUrl.optional(),
    phone: z.string().optional(),
    phoneLabel: z.string().optional(),
    source: z.object({ name: z.string(), url: httpsUrl.optional(), licence: z.string().optional() }),
    photo: z
      .object({ file: z.string(), credit: z.string().min(3), licence: z.string().min(2), sourceUrl: httpsUrl })
      .optional(),
    /** Date somebody last checked the facts against the source. null = not known (imported data). */
    lastVerified: isoDate.nullable(),
    /** First time the entry appeared in the published data. Drives the "Neu diese Woche" badge. */
    firstSeen: isoDate,
    note: z.string().optional(),
    /** Opening hours per weekday, keys mo di mi do fr sa so. */
    week: z.record(z.enum(['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so']), z.string()).optional(),
    hike: z
      .object({ level: z.enum(['leicht', 'mittel', 'anspruchsvoll']).optional(), km: z.number().optional(), minutes: z.number().int().optional() })
      .optional(),
    /** Family facilities, e.g. pram, wc, cafe, food, fire, water, lift, bookingFamily. */
    features: z.array(z.string()).default([]),
    /** Short highlight bullets ("Das gibt es zu sehen"). */
    highlights: z.array(z.string()).default([]),
    /**
     * How family-friendly the place is. Optional: when missing the app derives it from category,
     * ages, features and summary (src/lib/family.ts).
     */
    family: z
      .object({
        level: z.enum(FAMILY_LEVELS),
        /** Recommended minimum age in years, shown as «ab N Jahren». */
        minAge: z.number().int().min(1).max(18).optional(),
        tags: z.array(z.enum(FAMILY_TAGS)).default([]),
      })
      .strict()
      .optional(),
    tr: z.object({ fr: Translation, it: Translation, en: Translation }).partial().default({}),
  })
  .strict()
  .refine((e) => !e.start || !e.end || e.end >= e.start, { message: 'end before start', path: ['end'] });

export type Entry = z.infer<typeof EntrySchema>;

/** Published per canton: public/data/cantons/<KT>.json */
export const CantonFileSchema = z.object({
  canton: z.enum(CANTONS),
  generatedAt: z.string(),
  entries: z.array(EntrySchema),
});
export type CantonFile = z.infer<typeof CantonFileSchema>;

export const IndexSchema = z.object({
  generatedAt: z.string(),
  week: z.string(),
  counts: z.record(z.string(), z.number()),
  cantons: z.array(z.object({ canton: z.enum(CANTONS), count: z.number(), bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]) })),
});
export type DataIndex = z.infer<typeof IndexSchema>;
