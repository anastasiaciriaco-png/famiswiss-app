import type { Entry } from '../../src/data/schema';

const R = 6371000, rad = Math.PI / 180;
export function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Categories that can describe the same place (a gorge can be a «tip» here and an attraction elsewhere).
const GROUP: Record<string, string> = { ausflug: 'sight', museum: 'sight' };
const group = (c: string) => GROUP[c] ?? c;
// Words too common to tell two places apart.
const STOP = new Set(
  (
    'schweiz suisse svizzera swiss erlebnis erlebnisse park parks bahn bahnen garten museum musee museo schloss chateau castello ' +
    'spielplatz kinder family familie familien winter sommer abenteuer wasser berg berge rundweg weg trail tour tours ' +
    'zentrum center centre grosse kleine hotel restaurant panorama berner zurcher basler luzerner genfer ' +
    'berggasthaus bergrestaurant gasthaus gasthof landgasthof camping campingplatz bibliothek bibliotheque biblioteca ' +
    'ludothek ludotheque ludoteca jugendherberge auberge albergo ferienwohnung ferienhaus'
  ).split(' '),
);
const words = (s: string) => new Set(norm(s).split(' ').filter((w) => w.length >= 5 && !STOP.has(w)));

/**
 * Same thing twice: same category group and either within 60 m, within 400 m with overlapping
 * names, or within 3 km sharing a distinctive name word (sources differ by a few hundred metres).
 * `common` lists words that do not count, see commonWords().
 */
export function isDuplicate(a: Entry, b: Entry, common: Set<string> = new Set()): boolean {
  if (group(a.category) !== group(b.category)) return false;
  const d = metres(a, b);
  if (d < 60 && a.category === b.category) return true;
  if (d > 3000) return false;
  const na = norm(a.name), nb = norm(b.name);
  if (d <= 400 && (na === nb || na.includes(nb) || nb.includes(na))) return true;
  const wb = words(b.name);
  // A place name (the town of either entry) does not tell two places apart.
  const place = new Set([...words(a.city ?? ''), ...words(b.city ?? '')]);
  return [...words(a.name)].some((w) => wb.has(w) && !place.has(w) && !common.has(w) && !common.has(w.replace(/s$/, '')));
}

// Outings that one source files under «Ski & Schlitteln» or «Wandern» and another under «Ausflug».
const OUTING = new Set(['ausflug', 'museum', 'ski', 'wandern']);

/**
 * Used when adding hand-checked entries (not in the Monday import, where it would also match e.g.
 * «Seilpark in Saas-Fee» and the ski area «Saas-Fee»). Across those categories only near-identical names count: the same name within 1 km, or within
 * 400 m one name inside the other, where the shorter has two words or the rest is only the town
 * («Solarbob Langenbruck» = «Solarbob», but «Snowliland Lauchernalp» is not «Lauchernalp»).
 */
export function sameOuting(a: Entry, b: Entry): boolean {
  if (!OUTING.has(a.category) || !OUTING.has(b.category) || group(a.category) === group(b.category)) return false;
  const d = metres(a, b);
  const na = norm(a.name), nb = norm(b.name);
  if (na === nb) return d <= 1000;
  if (d > 400) return false;
  const [short, long] = na.length < nb.length ? [na, nb] : [nb, na];
  if (!` ${long} `.includes(` ${short} `)) return false;
  if (short.split(' ').length >= 2) return true;
  const town = new Set(norm(`${a.city ?? ''} ${b.city ?? ''}`).split(' '));
  return long.split(' ').every((w) => short.split(' ').includes(w) || town.has(w));
}

/** Words used in the names of three or more entries (mostly place names): not distinctive. */
export function commonWords(list: Entry[]): Set<string> {
  const count = new Map<string, number>();
  for (const e of list) for (const w of words(e.name)) count.set(w, (count.get(w) ?? 0) + 1);
  for (const e of list) if (e.city) for (const w of words(e.city)) count.set(w, 99);
  return new Set([...count].filter(([, n]) => n >= 3).map(([w]) => w));
}

/** Fields that count as a real change (dates of the check itself do not). */
export function sameContent(a: Entry, b: Entry): boolean {
  const strip = ({ lastVerified: _l, firstSeen: _f, ...rest }: Entry) => rest;
  return JSON.stringify(strip(a)) === JSON.stringify(strip(b));
}

export type Change = { id: string; name: string; source: string; reason?: string };
export type MergeResult = { entries: Entry[]; added: Change[]; changed: Change[]; removed: Change[]; duplicates: Change[] };

/**
 * Replaces one source's entries with its fresh list. New entries that duplicate an entry from
 * another source are skipped; entries the source no longer lists are removed.
 */
export function mergeSource(current: Entry[], source: string, idPrefix: string, fresh: Entry[]): MergeResult {
  const old = new Map(current.filter((e) => e.id.startsWith(idPrefix)).map((e) => [e.id, e]));
  const others = current.filter((e) => !e.id.startsWith(idPrefix));
  const res: MergeResult = { entries: [...others], added: [], changed: [], removed: [], duplicates: [] };
  const seen = new Set<string>();
  const common = commonWords(others);
  for (const f of fresh) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    const prev = old.get(f.id);
    if (!prev) {
      const dup = others.find((o) => isDuplicate(o, f, common));
      if (dup) {
        res.duplicates.push({ id: f.id, name: f.name, source, reason: `wie ${dup.id}` });
        continue;
      }
      res.added.push({ id: f.id, name: f.name, source });
      res.entries.push(f);
      continue;
    }
    const next = { ...f, firstSeen: prev.firstSeen };
    if (!sameContent(prev, next)) res.changed.push({ id: f.id, name: f.name, source });
    res.entries.push(next);
  }
  for (const [id, e] of old) if (!seen.has(id)) res.removed.push({ id, name: e.name, source, reason: 'nicht mehr in der Quelle' });
  return res;
}
