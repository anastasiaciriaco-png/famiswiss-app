import { useEffect, useMemo, useState } from 'react';
import type { Canton, CantonFile, DataIndex, Entry } from '../data/schema';

// The data is validated with Zod when it is built (scripts/lib/store.ts), so the app only checks the shape.

const BASE = import.meta.env.BASE_URL;
const cache = new Map<Canton, Promise<Entry[]>>();
let indexPromise: Promise<DataIndex> | null = null;

export function loadIndex(): Promise<DataIndex> {
  indexPromise ??= fetch(`${BASE}data/index.json`).then(async (r) => {
    if (!r.ok) throw new Error(`index ${r.status}`);
    const j = (await r.json()) as DataIndex;
    if (!Array.isArray(j.cantons)) throw new Error('index: bad format');
    return j;
  });
  return indexPromise;
}

export function loadCanton(kt: Canton): Promise<Entry[]> {
  let p = cache.get(kt);
  if (!p) {
    p = fetch(`${BASE}data/cantons/${kt}.json`).then(async (r) => {
      if (!r.ok) throw new Error(`${kt} ${r.status}`);
      const j = (await r.json()) as CantonFile;
      if (!Array.isArray(j.entries)) throw new Error(`${kt}: bad format`);
      return j.entries;
    });
    p.catch(() => cache.delete(kt));
    cache.set(kt, p);
  }
  return p;
}

export type Bounds = [number, number, number, number];
const overlaps = (a: Bounds, b: Bounds) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];

/**
 * Loads only the cantons whose entries can be seen in `bounds` (all of them when bounds is null,
 * none when it is 'none').
 * Already loaded cantons stay in memory, so panning back costs nothing.
 */
export function useEntries(bounds: Bounds | null | 'none') {
  const [index, setIndex] = useState<DataIndex | null>(null);
  const [loaded, setLoaded] = useState<Map<Canton, Entry[]>>(new Map());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadIndex().then(setIndex, (e) => setError(String(e)));
  }, []);

  const wanted = useMemo(() => {
    if (!index || bounds === 'none') return [];
    return index.cantons.filter((c) => !bounds || overlaps(bounds as Bounds, c.bbox as Bounds)).map((c) => c.canton);
  }, [index, bounds]);

  useEffect(() => {
    let alive = true;
    const missing = wanted.filter((kt) => !loaded.has(kt));
    if (!missing.length) return;
    // Load the missing cantons together and update once, so the map re-clusters only once.
    Promise.allSettled(missing.map((kt) => loadCanton(kt).then((list) => [kt, list] as const))).then((results) => {
      if (!alive) return;
      const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      const failed = results.find((r) => r.status === 'rejected');
      if (failed) setError(String((failed as PromiseRejectedResult).reason));
      if (ok.length) setLoaded((m) => { const n = new Map(m); for (const [kt, list] of ok) n.set(kt, list); return n; });
    });
    return () => {
      alive = false;
    };
  }, [wanted, loaded]);

  const entries = useMemo(() => [...loaded.values()].flat(), [loaded]);
  return { index, entries, error, loading: !index || wanted.some((k) => !loaded.has(k)) };
}

/** Finds one entry by id across all cantons (for deep links). */
export async function findEntry(id: string): Promise<Entry | undefined> {
  const index = await loadIndex();
  for (const c of index.cantons) {
    const hit = (await loadCanton(c.canton)).find((e) => e.id === id);
    if (hit) return hit;
  }
  return undefined;
}

export function todayIso(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Events that ended before today are hidden even if the weekly update has not run yet. */
export function isCurrent(e: Entry, today = todayIso()): boolean {
  const last = e.end ?? e.start;
  return e.category !== 'event' || !last || last >= today;
}

/** Running today (started and not ended). */
export const isRunning = (e: Entry, today = todayIso()) => !!e.start && e.start <= today && (e.end ?? e.start) >= today;

/** Entries taken over from the earlier famiswiss on this day are not marked as new. */
const BASELINE = '2026-12-09';
export function isNewThisWeek(e: Entry, today = todayIso()): boolean {
  if (e.firstSeen <= BASELINE) return false;
  const days = (Date.parse(today) - Date.parse(e.firstSeen)) / 864e5;
  return days >= 0 && days < 7;
}

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
export function formatDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d}. ${MONTHS[m - 1]}`;
}
export function formatRange(e: Entry): string | null {
  if (!e.start) return null;
  if (!e.end || e.end === e.start) return formatDate(e.start);
  return `${formatDate(e.start)} – ${formatDate(e.end)}`;
}
