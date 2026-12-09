import type { Entry } from '../../src/data/schema';

const R = 6371000, rad = Math.PI / 180;
export function metres(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Same thing twice: same category and either within 60 m, or within 400 m with overlapping names. */
export function isDuplicate(a: Entry, b: Entry): boolean {
  if (a.category !== b.category) return false;
  const d = metres(a, b);
  if (d < 60) return true;
  if (d > 400) return false;
  const na = norm(a.name), nb = norm(b.name);
  return na === nb || na.includes(nb) || nb.includes(na);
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
  for (const f of fresh) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    const prev = old.get(f.id);
    if (!prev) {
      const dup = others.find((o) => isDuplicate(o, f));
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
