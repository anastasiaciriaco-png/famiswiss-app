/**
 * One-off import of the entries from the first famiswiss version (a claude.ai artifact).
 *
 *   npx tsx scripts/import-artifact-dump.ts <dump-dir> [--today 2026-12-09]
 *
 * <dump-dir> holds events/*.json and places/*.json, one document per file, as exported from the
 * artifact database. Only public facts are imported: no babysitter profiles, requests, reviews,
 * feedback or uploaded photos. Expired events are left out.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Category, Entry } from '../src/data/schema';
import { cantonNear } from './lib/canton';
import { publish, validateAll, writeStore } from './lib/store';

const args = process.argv.slice(2);
const dir = args[0];
if (!dir) throw new Error('usage: import-artifact-dump.ts <dump-dir> [--today YYYY-MM-DD]');
const ti = args.indexOf('--today');
const today = ti > 0 ? args[ti + 1] : new Date().toISOString().slice(0, 10);

type Doc = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const https = (v: unknown) => (typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v) ? v : undefined);
const host = (u?: string) => (u ? new URL(u).hostname.replace(/^www\./, '') : undefined);

const PLACE_KIND: Record<string, [Category, string?]> = {
  hotel: ['unterkunft', 'hotel'],
  fewo: ['unterkunft', 'ferienwohnung'],
  museum: ['museum'],
  spital: ['klinik', 'spital'],
  klinik: ['klinik', 'kinderklinik'],
  praxis: ['klinik', 'praxis'],
  geburt: ['klinik', 'geburtshaus'],
  restaurant: ['restaurant'],
  ski: ['ski', 'skigebiet'],
  rodel: ['ski', 'schlitteln'],
  spielplatz: ['spielplatz'],
  bibliothek: ['bibliothek'],
  wander: ['wandern', 'sommer'],
  swander: ['wandern', 'winter'],
};
const FEATURES = ['cafe', 'lift', 'pram', 'water', 'food', 'fire', 'wc', 'bookingFamily'];
const DAYS = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'];

function translations(d: Doc): Entry['tr'] {
  const tr: Entry['tr'] = {};
  for (const lang of ['fr', 'it', 'en'] as const) {
    const t = (d[`tr_${lang}`] ?? {}) as Doc;
    const x = {
      summary: str(t.desc) ?? str(d[`desc_${lang}`]),
      hours: str(t.hours),
      price: str(t.priceText),
    };
    const clean = Object.fromEntries(Object.entries(x).filter(([, v]) => v));
    if (Object.keys(clean).length) tr[lang] = clean;
  }
  return tr;
}

function convert(id: string, d: Doc, collection: 'events' | 'places'): Entry | null {
  const lat = d.lat, lon = d.lon;
  if (typeof lat !== 'number' || typeof lon !== 'number') return null; // guides without a place
  let category: Category, subtype: string | undefined;
  if (collection === 'events') {
    if (d.kind === 'event') category = 'event';
    else category = d.museum === true ? 'museum' : 'ausflug';
  } else {
    const k = PLACE_KIND[String(d.kind)];
    if (!k) return null;
    [category, subtype] = k;
  }
  const start = str(d.start), end = str(d.end);
  if (category === 'event' && (end ?? start ?? '9999') < today) return null; // expired
  const canton = cantonNear(lon, lat);
  if (!canton) throw new Error(`${id}: no canton for ${lat},${lon}`);
  const url = https(d.url);
  const infoSrc = https(d.infoSrc);
  const srcUrl = infoSrc ?? url;
  const week = d.week && typeof d.week === 'object' ? Object.fromEntries(Object.entries(d.week as Doc).filter(([k, v]) => DAYS.includes(k) && typeof v === 'string')) : undefined;
  const level = str(d.level);
  const e: Entry = {
    id,
    name: str(d.title) ?? str(d.name) ?? id,
    category,
    subtype,
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    address: str(d.address),
    city: str(d.city),
    canton,
    summary: str(d.desc) ?? '',
    hours: str(d.hours),
    start,
    end,
    ages: Array.isArray(d.ages) ? (d.ages.filter((a) => ['0-3', '4-6', '7-12', '13+'].includes(a as string)) as Entry['ages']) : [],
    indoor: typeof d.indoor === 'boolean' ? d.indoor : undefined,
    price: { free: d.free === true, text: str(d.priceText) },
    url,
    phone: str(d.phone),
    phoneLabel: str(d.phoneLabel),
    source: { name: host(srcUrl) ?? 'famiswiss', url: srcUrl },
    lastVerified: null,
    firstSeen: today,
    week: week && Object.keys(week).length ? (week as Entry['week']) : undefined,
    hike:
      level || typeof d.km === 'number' || typeof d.min === 'number'
        ? {
            level: level && ['leicht', 'mittel', 'anspruchsvoll'].includes(level) ? (level as 'leicht') : undefined,
            km: typeof d.km === 'number' ? d.km : undefined,
            minutes: typeof d.min === 'number' ? d.min : undefined,
          }
        : undefined,
    features: FEATURES.filter((f) => d[f] === true),
    highlights: Array.isArray(d.todo) ? d.todo.filter((t): t is string => typeof t === 'string') : [],
    note: str(d.weekNote),
    tr: translations(d),
  };
  // Drop undefined keys so the stored JSON stays tidy.
  return JSON.parse(JSON.stringify(e)) as Entry;
}

const out: unknown[] = [];
let skipped = 0;
for (const collection of ['events', 'places'] as const) {
  const folder = join(dir, collection);
  for (const fn of readdirSync(folder).filter((f) => f.endsWith('.json'))) {
    const id = fn.slice(0, -5);
    const e = convert(id, JSON.parse(readFileSync(join(folder, fn), 'utf8')), collection);
    if (e) out.push(e);
    else skipped++;
  }
}
const entries = validateAll(out);
writeStore(entries);
const index = publish(entries);
console.log(`imported ${entries.length} entries, skipped ${skipped} (expired events or guides without a place)`);
console.log(index.counts);
