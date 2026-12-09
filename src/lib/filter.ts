import type { Category, Entry } from '../data/schema';
import { isCurrent } from './data';

const norm = (s: string) => s.toLocaleLowerCase('de-CH').normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Category filter (empty = all), hides past events, then matches every search word in name, place or summary. */
export function filterEntries(list: Entry[], cats: Category[], query: string, today?: string): Entry[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return list.filter((e) => {
    if (cats.length && !cats.includes(e.category)) return false;
    if (!isCurrent(e, today)) return false;
    if (!words.length) return true;
    const hay = norm(`${e.name} ${e.city ?? ''} ${e.address ?? ''} ${e.canton} ${e.summary} ${e.subtype ?? ''}`);
    return words.every((w) => hay.includes(w));
  });
}

export function parseCats(v: string | null, valid: readonly string[]): Category[] {
  return (v ?? '').split(',').filter((c) => valid.includes(c)) as Category[];
}
