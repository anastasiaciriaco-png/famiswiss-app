import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import CategoryChips from '../components/CategoryChips';
import SearchBar from '../components/SearchBar';
import EntrySheet from '../components/EntrySheet';
import { Logo } from '../components/Logo';
import { Icon, ICONS } from '../components/Icon';
import { CATEGORIES, type Category } from '../data/constants';
import type { Entry } from '../data/schema';
import { findEntry, useEntries, type Bounds } from '../lib/data';
import { filterEntries, parseCats } from '../lib/filter';
import { useGeolocation } from '../lib/store';

// The map library is large; load it after the first paint so SOS and the shell appear at once.
const MapView = lazy(() => import('../components/MapView'));

export function useFilters() {
  const [params, setParams] = useSearchParams();
  const cats = parseCats(params.get('k'), CATEGORIES);
  const q = params.get('q') ?? '';
  const set = (next: { cats?: Category[]; q?: string }) => {
    const p = new URLSearchParams(params);
    const c = next.cats ?? cats;
    const query = next.q ?? q;
    if (c.length) p.set('k', c.join(','));
    else p.delete('k');
    if (query) p.set('q', query);
    else p.delete('q');
    setParams(p, { replace: true });
  };
  return { cats, q, set, search: params.toString() };
}

export default function MapScreen() {
  const { t } = useTranslation();
  const { id } = useParams();
  const nav = useNavigate();
  const { cats, q, set, search } = useFilters();
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const { index, entries, loading } = useEntries(bounds);
  const geo = useGeolocation();
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  useEffect(() => {
    const obs = new MutationObserver(() => setIsDark(document.documentElement.dataset.theme === 'dark'));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  const visible = useMemo(() => filterEntries(entries, cats, q), [entries, cats, q]);
  const available = useMemo(() => CATEGORIES.filter((c) => !index || (index.counts[c] ?? 0) > 0), [index]);

  // Selected entry: from loaded data, or looked up across all cantons for deep links.
  const [selected, setSelected] = useState<Entry | null>(null);
  const [missing, setMissing] = useState(false);
  const [focus, setFocus] = useState<{ lat: number; lon: number; zoom?: number } | null>(null);
  useEffect(() => {
    setMissing(false);
    if (!id) return setSelected(null);
    const hit = entries.find((e) => e.id === id);
    if (hit) return setSelected(hit);
    let alive = true;
    findEntry(id).then((e) => {
      if (!alive) return;
      if (e) {
        setSelected(e);
        setFocus({ lat: e.lat, lon: e.lon });
      } else setMissing(true);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const select = (next: string | null) => {
    const qs = search ? `?${search}` : '';
    if (!next) return nav(`/${qs}`, { replace: !!id });
    const e = entries.find((x) => x.id === next);
    if (e) setFocus({ lat: e.lat, lon: e.lon, zoom: 12.5 });
    nav(`/e/${next}${qs}`, { replace: !!id });
  };

  useEffect(() => {
    if (geo.status === 'ok' && geo.pos) setFocus({ ...geo.pos, zoom: 11 });
  }, [geo.status, geo.pos]);

  return (
    <div className="fixed inset-0 bottom-[calc(64px+env(safe-area-inset-bottom))]">
      <Suspense fallback={<div className="absolute inset-0 bg-panel" />}>
        <MapView entries={visible} selectedId={id ?? null} onSelect={select} onBounds={setBounds} dark={isDark} me={geo.pos} focus={focus} />
      </Suspense>

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-[calc(10px+env(safe-area-inset-top))]">
        <div className="pointer-events-auto mx-auto max-w-xl space-y-2">
          <div className="flex items-center gap-2">
            <h1 className="glass grid h-12 shrink-0 place-items-center rounded-2xl border border-line px-3">
              <Logo />
            </h1>
            <div className="min-w-0 flex-1">
              <SearchBar value={q} onChange={(v) => set({ q: v })} />
            </div>
          </div>
          <CategoryChips available={available} selected={cats} onChange={(c) => set({ cats: c })} />
        </div>
      </header>

      <div className="absolute right-4 bottom-10 z-10 flex flex-col items-end gap-2">
        <button type="button" onClick={geo.ask} className="glass flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold shadow-md">
          <Icon d={ICONS.locate} size={20} className={geo.status === 'ok' ? 'text-[#1d6fe8]' : ''} />
          {geo.status === 'asking' ? t('map.locating') : t('map.near')}
        </button>
        <button type="button" onClick={() => nav(`/entdecken${search ? `?${search}` : ''}`)} className="flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-bg shadow-md">
          <Icon d={ICONS.list} size={20} />
          {t('map.list')} · {loading ? '…' : visible.length}
        </button>
      </div>

      {(geo.status === 'denied' || missing) && (
        <p role="status" className="glass absolute inset-x-4 bottom-32 z-10 mx-auto max-w-md rounded-xl border border-line p-3 text-sm">
          {missing ? t('entry.notfound') : t('map.denied')}
        </p>
      )}

      <EntrySheet entry={id ? selected : null} onClose={() => select(null)} />
    </div>
  );
}
