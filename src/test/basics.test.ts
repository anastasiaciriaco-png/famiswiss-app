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
