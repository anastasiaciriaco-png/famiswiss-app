import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import type { Feature, MultiPolygon, Polygon, Position } from 'geojson';
import type { Canton } from '../../src/data/schema';

// Canton borders: swiss-maps (Interactive Things, BSD-3-Clause), geometry from swisstopo swissBOUNDARIES3D 2021.
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const topo: any = require('swiss-maps/2021/ch-combined.json');
const features = (feature(topo, topo.objects.cantons) as unknown as { features: Feature<Polygon | MultiPolygon>[] }).features;

// BFS canton numbers used as feature ids in swiss-maps.
const BFS: Record<number, Canton> = {
  1: 'ZH', 2: 'BE', 3: 'LU', 4: 'UR', 5: 'SZ', 6: 'OW', 7: 'NW', 8: 'GL', 9: 'ZG', 10: 'FR', 11: 'SO', 12: 'BS', 13: 'BL',
  14: 'SH', 15: 'AR', 16: 'AI', 17: 'SG', 18: 'GR', 19: 'AG', 20: 'TG', 21: 'TI', 22: 'VD', 23: 'VS', 24: 'NE', 25: 'GE', 26: 'JU',
};

function inRing(p: Position, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(p: Position, poly: Position[][]): boolean {
  return inRing(p, poly[0]) && !poly.slice(1).some((hole) => inRing(p, hole));
}

/** Canton for a point, or null if outside every canton polygon (e.g. right on a border). */
export function cantonAt(lon: number, lat: number): Canton | null {
  for (const f of features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    if (polys.some((poly) => inPolygon([lon, lat], poly))) return BFS[Number(f.id)] ?? null;
  }
  return null;
}

/** Nearest canton by testing small offsets, for points that fall just outside the simplified borders. */
export function cantonNear(lon: number, lat: number): Canton | null {
  const hit = cantonAt(lon, lat);
  if (hit) return hit;
  for (const d of [0.003, 0.006, 0.012, 0.025]) {
    for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) {
      const c = cantonAt(lon + dx, lat + dy);
      if (c) return c;
    }
  }
  return null;
}
