import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CANTONS, EntrySchema, type Canton, type Entry, type DataIndex } from '../../src/data/schema';

export const ROOT = join(import.meta.dirname, '..', '..');
export const STORE = join(ROOT, 'data', 'entries.json');
export const PUBLIC_DATA = join(ROOT, 'public', 'data');

export function readStore(): Entry[] {
  if (!existsSync(STORE)) return [];
  return JSON.parse(readFileSync(STORE, 'utf8')) as Entry[];
}

/** Validates every entry; throws with a readable list when something is wrong. */
export function validateAll(entries: unknown[]): Entry[] {
  const ok: Entry[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const raw of entries) {
    const r = EntrySchema.safeParse(raw);
    const id = (raw as { id?: string }).id ?? '?';
    if (!r.success) errors.push(`${id}: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    else if (seen.has(r.data.id)) errors.push(`${id}: duplicate id`);
    else {
      seen.add(r.data.id);
      ok.push(r.data);
    }
  }
  if (errors.length) throw new Error(`${errors.length} invalid entries:\n` + errors.slice(0, 40).join('\n'));
  return ok;
}

/** One line per entry keeps git diffs readable. */
export function writeStore(entries: Entry[]) {
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  mkdirSync(dirname(STORE), { recursive: true });
  writeFileSync(STORE, '[\n' + sorted.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');
}

export function isoWeek(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

/** Writes public/data/index.json and one file per canton, so the app loads only what it shows. */
export function publish(entries: Entry[], now = new Date()) {
  mkdirSync(join(PUBLIC_DATA, 'cantons'), { recursive: true });
  const generatedAt = now.toISOString();
  const index: DataIndex = { generatedAt, week: isoWeek(now), counts: {}, cantons: [] };
  for (const e of entries) index.counts[e.category] = (index.counts[e.category] ?? 0) + 1;
  for (const kt of CANTONS) {
    const list = entries.filter((e) => e.canton === kt).sort((a, b) => a.id.localeCompare(b.id));
    if (!list.length) continue;
    const lons = list.map((e) => e.lon), lats = list.map((e) => e.lat);
    index.cantons.push({ canton: kt as Canton, count: list.length, bbox: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)] });
    writeFileSync(join(PUBLIC_DATA, 'cantons', `${kt}.json`), JSON.stringify({ canton: kt, generatedAt, entries: list }));
  }
  writeFileSync(join(PUBLIC_DATA, 'index.json'), JSON.stringify(index, null, 1));
  return index;
}
