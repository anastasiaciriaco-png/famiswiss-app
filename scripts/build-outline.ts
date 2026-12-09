/**
 * Writes public/data/ch-base.json: Swiss border, canton borders and lakes as GeoJSON.
 * The map uses it as an offline fallback when the swisstopo vector tiles cannot be loaded.
 * Source: swiss-maps (Interactive Things, BSD-3-Clause), geometry from swisstopo swissBOUNDARIES3D 2021.
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { feature, mesh } from 'topojson-client';
import { PUBLIC_DATA } from './lib/store';

const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const topo: any = require('swiss-maps/2021/ch-combined.json');

const round = (x: unknown): unknown => (Array.isArray(x) ? (typeof x[0] === 'number' ? x.map((n: number) => Math.round(n * 1e4) / 1e4) : x.map(round)) : x);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tidy = (g: any) => ({ ...g, coordinates: round(g.coordinates) });

const country = feature(topo, topo.objects.country) as unknown as { features: { geometry: unknown }[] };
const lakes = feature(topo, topo.objects.lakes) as unknown as { features: { geometry: unknown }[] };
const cantonLines = mesh(topo, topo.objects.cantons, (a: unknown, b: unknown) => a !== b);

const fc = {
  type: 'FeatureCollection',
  features: [
    ...country.features.map((f) => ({ type: 'Feature', properties: { kind: 'country' }, geometry: tidy(f.geometry) })),
    ...lakes.features.map((f) => ({ type: 'Feature', properties: { kind: 'lake' }, geometry: tidy(f.geometry) })),
    { type: 'Feature', properties: { kind: 'canton-line' }, geometry: tidy(cantonLines) },
  ],
};
mkdirSync(PUBLIC_DATA, { recursive: true });
writeFileSync(join(PUBLIC_DATA, 'ch-base.json'), JSON.stringify(fc));
console.log('wrote ch-base.json');
