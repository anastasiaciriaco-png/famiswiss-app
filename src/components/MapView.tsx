import { useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Entry } from '../data/schema';
import { CATEGORY_META } from '../data/categories';
import type { Bounds } from '../lib/data';

const SWISSTOPO_STYLE = 'https://vectortiles.geo.admin.ch/styles/ch.swisstopo.lightbasemap.vt/style.json';
const CH_BOUNDS: [[number, number], [number, number]] = [[5.9, 45.8], [10.5, 47.85]];
const BASE = import.meta.env.BASE_URL;

/** Offline fallback: border, cantons and lakes from our own data, used when swisstopo is unreachable. */
function fallbackStyle(dark: boolean): StyleSpecification {
  return {
    version: 8,
    sources: { ch: { type: 'geojson', data: new URL(`${BASE}data/ch-base.json`, location.href).href } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': dark ? '#0a0a0a' : '#f2f2f0' } },
      { id: 'land', type: 'fill', source: 'ch', filter: ['==', ['get', 'kind'], 'country'], paint: { 'fill-color': dark ? '#161616' : '#ffffff' } },
      { id: 'lakes', type: 'fill', source: 'ch', filter: ['==', ['get', 'kind'], 'lake'], paint: { 'fill-color': dark ? '#16303d' : '#cfe0ea' } },
      { id: 'cantons', type: 'line', source: 'ch', filter: ['==', ['get', 'kind'], 'canton-line'], paint: { 'line-color': dark ? '#333' : '#d4d4d4', 'line-width': 0.8 } },
      { id: 'border', type: 'line', source: 'ch', filter: ['==', ['get', 'kind'], 'country'], paint: { 'line-color': dark ? '#666' : '#8a8a8a', 'line-width': 1.4 } },
    ],
  };
}

/** Tones swisstopo's light base map down to the app's grey-and-white look. */
function tintSwisstopo(map: maplibregl.Map, dark: boolean) {
  if (!dark) return;
  for (const layer of map.getStyle().layers ?? []) {
    try {
      if (layer.type === 'background') map.setPaintProperty(layer.id, 'background-color', '#0a0a0a');
      if (layer.type === 'fill') map.setPaintProperty(layer.id, 'fill-opacity', 0.35);
    } catch {
      /* some layers have data-driven paint; leave them */
    }
  }
}

function toGeoJSON(entries: Entry[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: entries.map((e) => ({ type: 'Feature', id: undefined, properties: { id: e.id, c: e.category }, geometry: { type: 'Point', coordinates: [e.lon, e.lat] } })),
  };
}

const colorExpr = ['match', ['get', 'c'], ...Object.entries(CATEGORY_META).flatMap(([k, v]) => [k, v.color]), '#555'] as unknown as maplibregl.ExpressionSpecification;

type Props = {
  entries: Entry[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBounds: (b: Bounds) => void;
  dark: boolean;
  me?: { lat: number; lon: number };
  focus?: { lat: number; lon: number; zoom?: number } | null;
};

export default function MapView({ entries, selectedId, onSelect, onBounds, dark, me, focus }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const latest = useRef({ onSelect, onBounds, entries });
  latest.current = { onSelect, onBounds, entries };

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const map = new maplibregl.Map({
      container: box.current!,
      style: SWISSTOPO_STYLE,
      bounds: CH_BOUNDS,
      fitBoundsOptions: { padding: 24 },
      maxBounds: [[4.5, 45.2], [11.8, 48.4]],
      attributionControl: { compact: true, customAttribution: '© swisstopo · © OpenStreetMap-Mitwirkende' },
      fadeDuration: reduce ? 0 : 200,
      dragRotate: true,
      pitchWithRotate: false,
    });
    mapRef.current = map;
    map.touchZoomRotate.enableRotation();

    let fellBack = false;
    const fallBack = () => {
      if (fellBack) return;
      fellBack = true;
      setOffline(true);
      map.setStyle(fallbackStyle(dark));
    };
    const timer = window.setTimeout(() => !map.isStyleLoaded() && fallBack(), 8000);
    map.on('error', (ev) => {
      const msg = String((ev as { error?: Error }).error?.message ?? '');
      if (!map.isStyleLoaded() || /style/i.test(msg)) fallBack();
    });

    map.on('style.load', () => {
      window.clearTimeout(timer);
      if (!fellBack) tintSwisstopo(map, dark);
      if (!map.getSource('entries')) {
        map.addSource('entries', { type: 'geojson', data: toGeoJSON(latest.current.entries), cluster: true, clusterRadius: 46, clusterMaxZoom: 13 });
      }
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'entries',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': dark ? '#f4f4f4' : '#0b0b0b',
          'circle-radius': ['step', ['get', 'point_count'], 14, 10, 17, 50, 21, 200, 25],
          'circle-stroke-width': 3,
          'circle-stroke-color': dark ? '#000' : '#fff',
          'circle-radius-transition': { duration: reduce ? 0 : 300 },
        },
      });
      map.addLayer({
        id: 'points',
        type: 'circle',
        source: 'entries',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': colorExpr,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 6, 13, 9],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#fff',
          'circle-opacity': 1,
          'circle-opacity-transition': { duration: reduce ? 0 : 250 },
        },
      });
      map.addLayer({
        id: 'selected',
        type: 'circle',
        source: 'entries',
        filter: ['==', ['get', 'id'], ''],
        paint: { 'circle-color': colorExpr, 'circle-radius': 13, 'circle-stroke-width': 4, 'circle-stroke-color': dark ? '#fff' : '#0b0b0b' },
      });
      setReady(true);
    });

    // Cluster numbers as HTML labels: needs no font files, so it also works on the offline map.
    const labels = new Map<number, maplibregl.Marker>();
    const syncLabels = () => {
      if (!map.getSource('entries')) return;
      const seen = new Set<number>();
      for (const f of map.querySourceFeatures('entries', { filter: ['has', 'point_count'] })) {
        const cid = f.properties.cluster_id as number;
        if (seen.has(cid)) continue;
        seen.add(cid);
        const at = (f.geometry as GeoJSON.Point).coordinates as [number, number];
        const text = String(f.properties.point_count_abbreviated);
        const old = labels.get(cid);
        if (old) {
          old.setLngLat(at);
          if (old.getElement().textContent !== text) old.getElement().textContent = text;
          continue;
        }
        const el = document.createElement('div');
        el.className = 'pointer-events-none text-[13px] font-bold tabular-nums ' + (dark ? 'text-black' : 'text-white');
        el.textContent = text;
        labels.set(cid, new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map));
      }
      for (const [cid, m] of labels) if (!seen.has(cid)) (m.remove(), labels.delete(cid));
    };
    map.on('render', () => map.getSource('entries') && map.isSourceLoaded('entries') && syncLabels());

    const report = () => {
      const b = map.getBounds();
      latest.current.onBounds([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
    };
    map.on('moveend', report);
    map.on('load', report);

    map.on('click', 'clusters', async (ev) => {
      const f = ev.features?.[0];
      if (!f) return;
      const src = map.getSource('entries') as GeoJSONSource;
      const zoom = await src.getClusterExpansionZoom(f.properties.cluster_id as number);
      map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.3, duration: reduce ? 0 : 500 });
    });
    map.on('click', 'points', (ev) => {
      const id = ev.features?.[0]?.properties?.id as string | undefined;
      if (id) latest.current.onSelect(id);
    });
    map.on('click', (ev) => {
      const hits = map.queryRenderedFeatures(ev.point, { layers: ['points', 'clusters'] });
      if (!hits.length) latest.current.onSelect(null);
    });
    for (const l of ['points', 'clusters']) {
      map.on('mouseenter', l, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', l, () => (map.getCanvas().style.cursor = ''));
    }
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [dark]);

  useEffect(() => {
    if (!ready) return;
    (mapRef.current?.getSource('entries') as GeoJSONSource | undefined)?.setData(toGeoJSON(entries));
  }, [entries, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setFilter('selected', ['==', ['get', 'id'], selectedId ?? '']);
  }, [selectedId, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !focus) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.flyTo({ center: [focus.lon, focus.lat], zoom: Math.max(map.getZoom(), focus.zoom ?? 12.5), offset: [0, -90], duration: reduce ? 0 : 900, essential: true });
  }, [focus, ready]);

  const meMarker = useRef<maplibregl.Marker | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    meMarker.current?.remove();
    if (!me) return;
    const el = document.createElement('div');
    el.className = 'size-4 rounded-full bg-[#1d6fe8] ring-4 ring-white shadow-[0_0_0_10px_rgb(29_111_232/0.18)]';
    el.setAttribute('aria-label', 'Mein Standort');
    meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lon, me.lat]).addTo(map);
  }, [me, ready]);

  return (
    <div className="absolute inset-0">
      <div ref={box} className="h-full w-full" role="region" aria-label="Karte der Schweiz mit Einträgen. Alle Einträge gibt es auch in der Liste unter Entdecken." />
      {offline && (
        <p className="glass pointer-events-none absolute top-[calc(128px+env(safe-area-inset-top))] left-4 rounded-full px-3 py-1 text-xs text-mute">Vereinfachte Karte: swisstopo gerade nicht erreichbar</p>
      )}
    </div>
  );
}
