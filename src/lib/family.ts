import type { FamilyLevel, FamilyTag } from '../data/constants';
import type { Entry } from '../data/schema';

export type FamilyInfo = { level: FamilyLevel; minAge?: number; tags: FamilyTag[] };

// Medical help and babysitters are for families by nature; a family label would say nothing there.
const NOT_RATED = new Set<Entry['category']>(['klinik', 'hilfe', 'babysitter']);

const norm = (s: string) => s.toLocaleLowerCase('de-CH');

/**
 * Family-friendliness of an entry. Uses `e.family` when the entry has it; otherwise it is derived
 * from what the entry already says (ages, features, hike level and phrases in the German summary),
 * so imported entries are labelled too. Returns null for categories that are not rated.
 */
export function familyInfo(e: Entry): FamilyInfo | null {
  if (NOT_RATED.has(e.category)) return null;
  if (e.family) return { level: e.family.level, minAge: e.family.minAge, tags: [...(e.family.tags ?? [])] };

  const s = norm(`${e.summary} ${e.note ?? ''}`);
  const tags: FamilyTag[] = [];
  if (/nicht (für |fuer )?(den )?kinderwagen|nicht kinderwagen/.test(s)) tags.push('noPram');
  else if (e.features.includes('pram') || /kinderwagentauglich|kinderwagengängig|mit (dem )?kinderwagen|hindernisfrei/.test(s)) tags.push('pram');

  let minAge: number | undefined;
  const m = /\bab (\d{1,2}) jahren\b/.exec(s);
  if (m) minAge = Number(m[1]);
  else if (e.ages.length && !e.ages.includes('0-3') && !e.ages.includes('4-6')) minAge = e.ages.includes('7-12') ? 7 : 13;
  if (minAge !== undefined && minAge < 3) minAge = undefined;

  let level: FamilyLevel = 'ja';
  if ((minAge ?? 0) >= 10 || e.hike?.level === 'anspruchsvoll') level = 'bedingt';
  return { level, minAge, tags };
}
