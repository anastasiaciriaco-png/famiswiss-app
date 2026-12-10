import type { Entry } from '../../src/data/schema';
import { cantonNear } from '../lib/canton';
import type { SourceAdapter } from './types';

/**
 * Switzerland Tourism «ST OpenData API» (MySwitzerland), attractions.
 * Spec: https://swagger.myswitzerland.io/opendata.json (v1.3.13) – base https://opendata.myswitzerland.io/v1,
 * key in header x-api-key, key from https://developer.myswitzerland.io/sign-up.
 * Licence per object in subjectOf.license; it is stored with each entry.
 *
 * Needs MYSWITZERLAND_API_KEY. MYSWITZERLAND_FACET_FILTER can override the family filter (form
 * <facet>:<value>, chosen from the facets the API reports; see `npm run update-data -- --facets`).
 */
const BASE = process.env.MYSWITZERLAND_API_URL ?? 'https://opendata.myswitzerland.io/v1';
const KEY = process.env.MYSWITZERLAND_API_KEY;
// Family filter chosen from the API's facets on 2026-12-10 (suitablefortype: family, 284 objects).
const FILTER = process.env.MYSWITZERLAND_FACET_FILTER || 'suitablefortype:family';

type Attraction = {
  identifier: string;
  name?: string;
  abstract?: string;
  geo?: { latitude: number; longitude: number };
  address?: { streetAddress?: string; postalCode?: string; addressLocality?: string }[];
  url?: string;
  openingHours?: string;
  isAccessibleForFree?: boolean;
  telephone?: string;
  classification?: { name: string; values?: { name: string }[] }[];
  subjectOf?: { license?: string };
};

async function get(path: string, params: Record<string, string>) {
  const url = `${BASE}${path}?${new URLSearchParams(params)}`;
  for (const wait of [0, 5, 20]) {
    if (wait) await new Promise((r) => setTimeout(r, wait * 1000));
    const res = await fetch(url, { headers: { 'x-api-key': KEY!, accept: 'application/json' } });
    if (res.ok) return res.json();
    if (res.status !== 429 && res.status < 500) throw new Error(`MySwitzerland ${res.status} ${path}`);
  }
  throw new Error(`MySwitzerland unavailable ${path}`);
}

/** Lists the available facets and values, to pick MYSWITZERLAND_FACET_FILTER. */
export async function listFacets() {
  const j = await get('/attractions/', { lang: 'de', hitsPerPage: '1', facets: '*', 'facets.translate': 'true' });
  return j.meta?.facets ?? j.meta;
}

function licenceName(uri?: string) {
  const m = uri && /licenses\/([a-z-]+)\/([\d.]+)/i.exec(uri);
  return m ? `CC ${m[1].toUpperCase()} ${m[2]}` : uri;
}

export function mapAttraction(a: Attraction, today: string): Entry | null {
  if (!a.name || !a.geo || !a.abstract || a.abstract.length < 5) return null;
  const lat = a.geo.latitude, lon = a.geo.longitude;
  const canton = cantonNear(lon, lat);
  if (!canton) return null;
  const adr = a.address?.[0];
  const types = (a.classification ?? []).flatMap((c) => (c.values ?? []).map((v) => v.name.toLowerCase()));
  return {
    id: `mys-${a.identifier.toLowerCase()}`,
    name: a.name,
    category: types.some((t) => t.includes('museum')) ? 'museum' : 'ausflug',
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    ...(adr?.streetAddress ? { address: [adr.streetAddress, [adr.postalCode, adr.addressLocality].filter(Boolean).join(' ')].filter(Boolean).join(', ') } : {}),
    ...(adr?.addressLocality ? { city: adr.addressLocality } : {}),
    canton,
    summary: a.abstract.trim(),
    ...(a.openingHours ? { hours: a.openingHours } : {}),
    ages: [],
    price: { free: a.isAccessibleForFree === true },
    ...(a.url?.startsWith('https://') ? { url: a.url } : {}),
    ...(a.telephone ? { phone: a.telephone } : {}),
    source: { name: 'MySwitzerland (Schweiz Tourismus)', ...(a.url?.startsWith('https://') ? { url: a.url } : {}), ...(a.subjectOf?.license ? { licence: licenceName(a.subjectOf.license) } : {}) },
    lastVerified: today,
    firstSeen: today,
    features: [],
    highlights: [],
    tr: {},
  };
}

export const mySwitzerland: SourceAdapter = {
  name: 'myswitzerland',
  idPrefix: 'mys-',
  enabled: () => (!KEY ? 'MYSWITZERLAND_API_KEY fehlt' : !FILTER ? 'MYSWITZERLAND_FACET_FILTER (Familien-Filter) fehlt' : true),
  async fetch({ today }) {
    const out: Entry[] = [];
    for (let page = 0; page < 60; page++) {
      const j = (await get('/attractions/', { lang: 'de', hitsPerPage: '50', page: String(page), expand: 'true', striphtml: 'true', 'facet.filter': FILTER! })) as { data: Attraction[] };
      for (const a of j.data ?? []) {
        const e = mapAttraction(a, today);
        if (e) out.push(e);
      }
      if (!j.data || j.data.length < 50) break;
    }
    return out;
  },
};
