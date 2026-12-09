/**
 * Weekly update, run every Monday by GitHub Actions and locally with `npm run update-data`.
 *
 * 1. fetch every enabled source adapter (scripts/sources), validate with Zod
 * 2. merge: add new, update changed, drop what a source no longer lists, skip duplicates
 * 3. remove events that have ended
 * 4. write data/entries.json, public/data/* and changelog/YYYY-Www.json
 *
 * Options: --facets (list MySwitzerland facets and stop), --today YYYY-MM-DD, --dry (report only), --only <adapter>, --skip <adapter> (repeatable).
 * A source that fails keeps its previous entries; the run still succeeds.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EntrySchema, type Entry } from '../src/data/schema';
import { ROOT, isoWeek, publish, readStore, validateAll, writeStore } from './lib/store';
import { mergeSource, type Change } from './lib/merge';
import type { SourceAdapter } from './sources/types';
import { osmPlaygrounds } from './sources/osm-playgrounds';
import { listFacets, mySwitzerland } from './sources/myswitzerland';

const ADAPTERS: SourceAdapter[] = [osmPlaygrounds, mySwitzerland];

if (process.argv.includes('--facets')) {
  // Shows the MySwitzerland facets, to choose MYSWITZERLAND_FACET_FILTER.
  console.log(JSON.stringify(await listFacets(), null, 1));
  process.exit(0);
}

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const dry = process.argv.includes('--dry');
const today = arg('--today') ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
const only = arg('--only');
const skip = process.argv.flatMap((v, i) => (process.argv[i - 1] === '--skip' ? [v] : []));

let entries: Entry[] = validateAll(readStore());
const log = { added: [] as Change[], changed: [] as Change[], removed: [] as Change[], duplicates: [] as Change[], sources: [] as { name: string; status: string; count?: number }[] };

for (const a of ADAPTERS) {
  if ((only && a.name !== only) || skip.includes(a.name)) continue;
  const ok = a.enabled();
  if (ok !== true) {
    log.sources.push({ name: a.name, status: `übersprungen: ${ok}` });
    console.log(`- ${a.name}: skipped (${ok})`);
    continue;
  }
  try {
    const raw = await a.fetch({ today, existing: entries });
    const fresh: Entry[] = [];
    let invalid = 0;
    for (const r of raw) {
      const p = EntrySchema.safeParse(r);
      if (p.success) fresh.push(p.data);
      else invalid++;
    }
    const m = mergeSource(entries, a.name, a.idPrefix, fresh);
    entries = m.entries;
    log.added.push(...m.added);
    log.changed.push(...m.changed);
    log.removed.push(...m.removed);
    log.duplicates.push(...m.duplicates);
    log.sources.push({ name: a.name, status: invalid ? `ok, ${invalid} ungültig verworfen` : 'ok', count: fresh.length });
    console.log(`- ${a.name}: ${fresh.length} valid, ${invalid} invalid, +${m.added.length} ~${m.changed.length} -${m.removed.length}, ${m.duplicates.length} duplicates`);
  } catch (err) {
    log.sources.push({ name: a.name, status: `Fehler, alte Einträge behalten: ${String(err)}` });
    console.warn(`- ${a.name}: FAILED, keeping previous entries (${err})`);
  }
}

// Events whose last day is before today.
const ended = entries.filter((e) => e.category === 'event' && (e.end ?? e.start) && (e.end ?? e.start)! < today);
entries = entries.filter((e) => !ended.includes(e));
log.removed.push(...ended.map((e) => ({ id: e.id, name: e.name, source: e.source.name, reason: 'abgelaufen' })));

entries = validateAll(entries);
const week = isoWeek(new Date(`${today}T12:00:00Z`));
const changelog = { week, date: today, total: entries.length, ...log };
console.log(`${week}: ${entries.length} entries · +${log.added.length} ~${log.changed.length} -${log.removed.length} · ${log.duplicates.length} duplicates skipped`);

if (!dry) {
  writeStore(entries);
  publish(entries, new Date(`${today}T05:00:00Z`));
  mkdirSync(join(ROOT, 'changelog'), { recursive: true });
  writeFileSync(join(ROOT, 'changelog', `${week}.json`), JSON.stringify(changelog, null, 1) + '\n');
}
