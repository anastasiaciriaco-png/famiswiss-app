import { describe, expect, it } from 'vitest';
import { SOS_NUMBERS, telHref } from '../data/sos';
import { filterEntries } from '../lib/filter';
import { isCurrent } from '../lib/data';
import type { Entry } from '../data/schema';

const base: Entry = {
  id: 'x', name: 'Zoo Zürich', category: 'ausflug', lat: 47.38, lon: 8.57, canton: 'ZH', city: 'Zürich',
  summary: 'Tiere aus aller Welt', ages: [], price: { free: false }, source: { name: 'test' },
  lastVerified: null, firstSeen: '2026-12-01', features: [], highlights: [], tr: {},
};

describe('SOS', () => {
  it('keeps the emergency numbers unchanged (any change must be checked against the source)', () => {
    expect(SOS_NUMBERS.map((n) => n.number)).toEqual(['144', '117', '118', '112', '1414', '145', '147', '143']);
    for (const n of SOS_NUMBERS) {
      expect(n.source.url).toMatch(/^https:\/\//);
      expect(n.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it('builds tel links', () => expect(telHref('044 123 45 67')).toBe('tel:0441234567'));
});

describe('filter', () => {
  const ev = { ...base, id: 'e', category: 'event' as const, name: 'Räbeliechtli', start: '2026-11-01', end: '2026-11-02' };
  it('hides past events', () => expect(isCurrent(ev, '2026-12-09')).toBe(false));
  it('matches words without accents', () => expect(filterEntries([base], [], 'zurich zoo', '2026-12-09')).toHaveLength(1));
  it('filters by category', () => expect(filterEntries([base], ['museum'], '', '2026-12-09')).toHaveLength(0));
});

describe('translations', () => {
  const files = import.meta.glob<Record<string, unknown>>('../i18n/*.json', { eager: true, import: 'default' });
  const flat = (o: Record<string, unknown>, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`]));
  const keys = (o: Record<string, unknown>) => new Set(flat(o).filter((k) => !k.startsWith('map.count_')));
  const de = keys(files['../i18n/de.json']);
  it('has 16 languages', () => expect(Object.keys(files)).toHaveLength(16));
  for (const [file, data] of Object.entries(files)) {
    it(`${file} has every German key`, () => expect([...de].filter((k) => !keys(data).has(k))).toEqual([]));
  }
});

describe('family label', async () => {
  const { familyInfo } = await import('../lib/family');
  it('uses the stored label', () =>
    expect(familyInfo({ ...base, family: { level: 'erwachsene', tags: [] } })).toEqual({ level: 'erwachsene', minAge: undefined, tags: [] }));
  it('derives age and pram hints from the summary', () =>
    expect(familyInfo({ ...base, summary: 'Aufstieg über Treppen, nicht kinderwagentauglich. Ab 10 Jahren.' })).toEqual({ level: 'bedingt', minAge: 10, tags: ['noPram'] }));
  it('derives a minimum age from the age groups', () => expect(familyInfo({ ...base, ages: ['7-12', '13+'] })?.minAge).toBe(7));
  it('does not rate clinics', () => expect(familyInfo({ ...base, category: 'klinik' })).toBeNull());
});

describe('SOS translations', () => {
  const files = import.meta.glob<{ sosn: Record<string, { label: string; detail: string }> }>('../i18n/*.json', { eager: true, import: 'default' });
  for (const [file, data] of Object.entries(files)) {
    it(`${file} matches the German SOS facts`, () => {
      expect(Object.keys(data.sosn).sort()).toEqual(SOS_NUMBERS.map((n) => n.number).sort());
      // Numbers and prices must survive translation unchanged.
      expect(data.sosn['1414'].detail.replace(/[\u2066\u2069\u200e]/g, '').replace(/\u00a0/g, ' ')).toContain('+41 333 333 333');
      expect(data.sosn['143'].detail).toMatch(/20\D+70/);
      for (const v of Object.values(data.sosn)) expect(v.label.length * v.detail.length).toBeGreaterThan(0);
    });
  }
  it('German SOS texts equal sos.ts', () => {
    const de = files['../i18n/de.json'].sosn;
    for (const n of SOS_NUMBERS) expect(de[n.number]).toEqual({ label: n.label, detail: n.detail });
  });
});
