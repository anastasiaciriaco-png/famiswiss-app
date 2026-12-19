/**
 * Adds hand-checked entries from a JSON file to data/entries.json and publishes.
 *
 *   npx tsx scripts/add-manual-entries.ts <file.json> [--dry]
 *
 * Every entry gets its canton from the coordinates. Entries that duplicate an existing one (same
 * rules as the Monday import) or reuse an id are skipped and listed. Manual entries use the id prefix
 * `fs-`, which no import source owns, so the Monday update never removes or overwrites them.
 */
import { readFileSync } from 'node:fs';
import type { Entry } from '../src/data/schema';
import { cantonNear } from './lib/canton';
import { commonWords, isDuplicate, sameOuting } from './lib/merge';
import { publish, readStore, validateAll, writeStore } from './lib/store';

const [file, ...rest] = process.argv.slice(2);
if (!file) throw new Error('usage: add-manual-entries.ts <file.json> [--dry]');
const dry = rest.includes('--dry');
const incoming = JSON.parse(readFileSync(file, 'utf8')) as Entry[];
const store = readStore();
const common = commonWords(store);
const ids = new Set(store.map((e) => e.id));
const added: Entry[] = [];
for (const raw of incoming) {
  if (!raw.id.startsWith('fs-')) throw new Error(`${raw.id}: manual ids start with fs-`);
  const canton = cantonNear(raw.lon, raw.lat);
  if (!canton) throw new Error(`${raw.id}: no canton for ${raw.lat},${raw.lon}`);
  const e = { ...raw, canton } as Entry;
  if (ids.has(e.id)) { console.log(`skip ${e.id}: id exists`); continue; }
  const dup = [...store, ...added].find((o) => isDuplicate(o, e, common) || sameOuting(o, e));
  if (dup) { console.log(`skip ${e.id}: like ${dup.id} (${dup.name})`); continue; }
  added.push(e);
  ids.add(e.id);
}
const all = validateAll([...store, ...added]);
console.log(`${added.length} added, ${incoming.length - added.length} skipped`);
if (!dry) {
  writeStore(all);
  publish(all);
}
