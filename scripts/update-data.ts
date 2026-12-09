/**
 * Weekly update: `npm run update-data`.
 *
 * Stage 2 version: validates the store, removes events that have ended, republishes the canton
 * files and writes changelog/YYYY-Www.json. Source adapters (scripts/sources/*) follow in stage 6.
 * Options: --today YYYY-MM-DD (for tests), --dry (report only, write nothing).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, isoWeek, publish, readStore, validateAll, writeStore } from './lib/store';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const dry = process.argv.includes('--dry');
const today = arg('--today') ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });

const entries = validateAll(readStore());
const expired = entries.filter((e) => e.category === 'event' && (e.end ?? e.start) && (e.end ?? e.start)! < today);
const kept = entries.filter((e) => !expired.includes(e));

const now = new Date(`${today}T12:00:00Z`);
const week = isoWeek(now);
const changelog = {
  week,
  generatedAt: new Date().toISOString(),
  added: [] as string[],
  changed: [] as string[],
  removed: expired.map((e) => ({ id: e.id, name: e.name, reason: 'abgelaufen' })),
  total: kept.length,
};

console.log(`${week}: ${entries.length} entries, ${expired.length} expired, ${kept.length} kept`);
if (!dry) {
  writeStore(kept);
  publish(kept);
  mkdirSync(join(ROOT, 'changelog'), { recursive: true });
  writeFileSync(join(ROOT, 'changelog', `${week}.json`), JSON.stringify(changelog, null, 1) + '\n');
}
