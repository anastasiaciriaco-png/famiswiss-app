import { describe, expect, it } from 'vitest';
import { mapPlayground } from '../../scripts/sources/osm-playgrounds';
import { isDuplicate, mergeSource, sameOuting } from '../../scripts/lib/merge';
import type { Entry } from '../data/schema';

const pg = (id: string, name: string, lat: number, lon: number, extra: Partial<Entry> = {}): Entry => ({
  id, name, category: 'spielplatz', lat, lon, canton: 'ZH', summary: 'Öffentlicher Spielplatz.', ages: [], price: { free: true },
  source: { name: 'x' }, lastVerified: null, firstSeen: '2026-12-01', features: [], highlights: [], tr: {}, ...extra,
});

describe('OSM mapping', () => {
  it('uses only facts from the tags', () => {
    const e = mapPlayground({ type: 'way', id: 42, center: { lat: 47.3769, lon: 8.5417 }, tags: { leisure: 'playground', name: 'Spielplatz Lindenhof', 'playground:slide': 'yes', 'addr:city': 'Zürich' } }, '2026-12-14')!;
    expect(e.id).toBe('osm-w42');
    expect(e.canton).toBe('ZH');
    expect(e.summary).toBe('Öffentlicher Spielplatz mit Rutschbahn.');
    expect(e.source).toEqual({ name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/way/42', licence: 'ODbL' });
  });
  it('skips generic names and private playgrounds', () => {
    expect(mapPlayground({ type: 'node', id: 1, lat: 47.37, lon: 8.54, tags: { name: 'Spielplatz' } }, '2026-12-14')).toBeNull();
    expect(mapPlayground({ type: 'node', id: 2, lat: 47.37, lon: 8.54, tags: { name: 'Hofspielplatz', access: 'private' } }, '2026-12-14')).toBeNull();
  });
});

describe('merge', () => {
  const curated = pg('zh-lindenhof', 'Lindenhof', 47.3729, 8.5409);
  it('detects duplicates by distance and name', () => {
    expect(isDuplicate(curated, pg('osm-n1', 'Spielplatz Lindenhof', 47.3731, 8.5412))).toBe(true);
    expect(isDuplicate(curated, pg('osm-n2', 'Rietberg', 47.36, 8.53))).toBe(false);
    const tip = pg('tip-gornerschlucht', 'Gornerschlucht', 46.0057, 7.7387, { category: 'ausflug' });
    expect(isDuplicate(tip, pg('mys-1', 'Gornerschlucht ', 46.0091, 7.7365, { category: 'ausflug' }))).toBe(true);
    expect(isDuplicate(tip, pg('mys-2', 'Gornerschlucht', 46.0091, 7.7365, { category: 'museum' }))).toBe(true);
    expect(isDuplicate(tip, pg('mys-3', 'Park Hotel', 46.0091, 7.7365, { category: 'ausflug' }))).toBe(false);
    const bourbaki = pg('m-bourbaki', 'Bourbaki Panorama', 47.05696, 8.31123, { category: 'museum' });
    expect(isDuplicate(bourbaki, pg('mys-4', 'Panorama-Yacht Saphir', 47.0525, 8.3105, { category: 'ausflug' }))).toBe(false);
    // Sharing only the place name is not enough: a hotel and a hostel in the same village.
    const resort = pg('h-valbella', 'Valbella Resort', 46.745, 9.555, { category: 'unterkunft', city: 'Lenzerheide' });
    expect(isDuplicate(resort, pg('fs-jh', 'Jugendherberge Valbella-Lenzerheide', 46.749, 9.546, { category: 'unterkunft', city: 'Valbella' }))).toBe(false);
  });
  it('adds, keeps firstSeen, removes what the source dropped', () => {
    const old = pg('osm-n5', 'Alt', 47.4, 8.6, { firstSeen: '2026-11-01' });
    const gone = pg('osm-n6', 'Weg', 47.41, 8.61);
    const r = mergeSource([curated, old, gone], 'osm', 'osm-', [pg('osm-n5', 'Alt', 47.4, 8.6, { firstSeen: '2026-12-14', summary: 'Neu beschrieben.' }), pg('osm-n7', 'Neu', 47.45, 8.65)]);
    expect(r.added.map((c) => c.id)).toEqual(['osm-n7']);
    expect(r.changed.map((c) => c.id)).toEqual(['osm-n5']);
    expect(r.removed.map((c) => c.id)).toEqual(['osm-n6']);
    expect(r.entries.find((e) => e.id === 'osm-n5')!.firstSeen).toBe('2026-11-01');
    expect(r.entries.find((e) => e.id === 'zh-lindenhof')).toBeTruthy();
  });
});

describe('sameOuting (manual entries)', () => {
  const o = (name: string, category: Entry['category'], lat: number, lon: number, city?: string) =>
    ({ id: name, name, category, lat, lon, city, canton: 'SZ', summary: '', ages: [], price: { free: false }, source: { name: 's' }, lastVerified: '2026-12-10', firstSeen: '2026-12-10', features: [], highlights: [], tr: {} }) as unknown as Entry;
  it('matches the same outing filed under another category', () => {
    expect(sameOuting(o('Kronberg Bobbahn', 'ski', 47.3, 9.3), o('Kronberg Bobbahn', 'ausflug', 47.3001, 9.3))).toBe(true);
    expect(sameOuting(o('Solarbob Langenbruck', 'ski', 47.35, 7.77, 'Langenbruck'), o('Solarbob', 'ausflug', 47.35, 7.77))).toBe(true);
  });
  it('keeps a kids area apart from the region it is in', () => {
    expect(sameOuting(o('Snowliland Lauchernalp', 'ski', 46.41, 7.77, 'Wiler'), o('Lauchernalp', 'ausflug', 46.4103, 7.77))).toBe(false);
  });
});
