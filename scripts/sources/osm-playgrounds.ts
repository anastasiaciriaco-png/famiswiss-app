import type { Entry } from '../../src/data/schema';
import { cantonNear } from '../lib/canton';
import type { SourceAdapter } from './types';

/**
 * Named public playgrounds in Switzerland from OpenStreetMap, via the Overpass API.
 * Licence: ODbL, © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
 * Only facts present in the OSM tags are used; nothing is added by hand.
 */
const ENDPOINT = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';
const QUERY = `[out:json][timeout:120];
area["ISO3166-1"="CH"][admin_level=2]->.ch;
nwr["leisure"="playground"]["name"](area.ch);
out center tags;`;

const EQUIPMENT: Record<string, string> = {
  slide: 'Rutschbahn', swing: 'Schaukel', basketswing: 'Nestschaukel', sandpit: 'Sandkasten', climbingframe: 'Klettergerüst',
  seesaw: 'Wippe', springy: 'Wipptier', roundabout: 'Karussell', zipwire: 'Seilbahn', water: 'Wasserspiel', trampoline: 'Trampolin',
  playhouse: 'Spielhaus', balancebeam: 'Balancierbalken', aerialrotator: 'Drehkarussell',
};
// Names that only repeat the category say nothing; such playgrounds are left out.
const GENERIC = /^(spielplatz|kinderspielplatz|place de jeux?|parco giochi|parco giochi per bambini|playground|spielwiese)$/i;

type El = { type: 'node' | 'way' | 'relation'; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> };

export function mapPlayground(el: El, today: string): Entry | null {
  const t = el.tags;
  const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
  const name = t.name?.trim();
  if (lat == null || lon == null || !name || GENERIC.test(name)) return null;
  if (t.access && ['private', 'no', 'customers'].includes(t.access)) return null;
  const canton = cantonNear(lon, lat);
  if (!canton) return null;

  const equipment = new Set<string>();
  for (const [k, v] of Object.entries(t)) {
    const m = /^playground:(\w+)$/.exec(k);
    if (m && v !== 'no' && EQUIPMENT[m[1]]) equipment.add(EQUIPMENT[m[1]]);
  }
  const city = t['addr:city'];
  const street = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ');
  const parts = ['Öffentlicher Spielplatz'];
  if (equipment.size) parts.push(`mit ${[...equipment].slice(0, 5).join(', ')}`);
  let summary = parts.join(' ') + '.';
  if (t.wheelchair === 'yes') summary += ' Rollstuhlgängig.';
  if (t.covered === 'yes' || t.indoor === 'yes') summary += ' Überdacht.';

  const features: string[] = [];
  if (t.toilets === 'yes') features.push('wc');
  if (t.drinking_water === 'yes') features.push('water');

  return {
    id: `osm-${el.type[0]}${el.id}`,
    name,
    category: 'spielplatz',
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    ...(street ? { address: [street, [t['addr:postcode'], city].filter(Boolean).join(' ')].filter(Boolean).join(', ') } : {}),
    ...(city ? { city } : {}),
    canton,
    summary,
    ...(t.opening_hours ? { hours: t.opening_hours } : {}),
    ages: [],
    ...(t.indoor === 'yes' ? { indoor: true } : {}),
    price: { free: t.fee !== 'yes' },
    ...(t.website?.startsWith('https://') ? { url: t.website } : {}),
    source: { name: 'OpenStreetMap', url: `https://www.openstreetmap.org/${el.type}/${el.id}`, licence: 'ODbL' },
    lastVerified: today,
    firstSeen: today,
    features,
    highlights: [],
    tr: {},
  };
}

export const osmPlaygrounds: SourceAdapter = {
  name: 'osm-playgrounds',
  idPrefix: 'osm-',
  enabled: () => true,
  async fetch({ today }) {
    // Overpass answers 429/503 when busy: wait and try again (30 s, 60 s, 120 s).
    let res: Response | null = null;
    for (const wait of [0, 30, 60, 120]) {
      if (wait) await new Promise((r) => setTimeout(r, wait * 1000));
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'famiswiss-data/1.0 (weekly family map update)' },
        body: new URLSearchParams({ data: QUERY }),
      });
      if (res.ok || (res.status !== 429 && res.status !== 503 && res.status !== 504)) break;
    }
    if (!res?.ok) throw new Error(`Overpass ${res?.status}`);
    const json = (await res.json()) as { elements: El[] };
    return json.elements.map((el) => mapPlayground(el, today)).filter((e): e is Entry => !!e);
  },
};
