import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import CategoryChips from '../components/CategoryChips';
import SearchBar from '../components/SearchBar';
import EntryCard from '../components/EntryCard';
import { Icon, ICONS } from '../components/Icon';
import { CATEGORIES } from '../data/constants';
import { distanceKm, isNewThisWeek, useEntries } from '../lib/data';
import { filterEntries } from '../lib/filter';
import { useGeolocation } from '../lib/store';
import { useFilters } from '../lib/useFilters';

type Sort = 'near' | 'date' | 'name';
const PAGE = 40;

/** The same entries as the map, as a list: the accessible way to browse everything. */
export default function ExploreScreen() {
  const { t } = useTranslation();
  const { cats, q, set, search } = useFilters();
  const { index, entries, loading } = useEntries(null);
  const geo = useGeolocation();
  const [sort, setSort] = useState<Sort>('date');
  const [onlyNew, setOnlyNew] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const available = useMemo(() => CATEGORIES.filter((c) => !index || (index.counts[c] ?? 0) > 0), [index]);

  const list = useMemo(() => {
    let l = filterEntries(entries, cats, q).map((e) => ({ e, km: geo.pos ? distanceKm(geo.pos, e) : undefined }));
    if (onlyNew) l = l.filter(({ e }) => isNewThisWeek(e));
    const byName = (a: (typeof l)[0], b: (typeof l)[0]) => a.e.name.localeCompare(b.e.name, 'de-CH');
    if (sort === 'near' && geo.pos) l.sort((a, b) => a.km! - b.km!);
    else if (sort === 'date') l.sort((a, b) => (a.e.start ?? '9999').localeCompare(b.e.start ?? '9999') || byName(a, b));
    else l.sort(byName);
    return l;
  }, [entries, cats, q, sort, geo.pos, onlyNew]);

  const pickNear = () => {
    setSort('near');
    if (!geo.pos) geo.ask();
  };
  const sortBtn = (s: Sort, label: string, onClick = () => setSort(s)) => (
    <button type="button" onClick={onClick} aria-pressed={sort === s} className={`shrink-0 whitespace-nowrap rounded-chip px-3 py-1.5 text-sm font-medium ${sort === s ? 'bg-ink text-bg' : 'bg-panel'}`}>
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-3xl px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(88px+env(safe-area-inset-bottom))]">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[34px] font-bold">{t('explore.title')}</h1>
        <Link to={`/${search ? `?${search}` : ''}`} className="mb-1 flex items-center gap-1.5 rounded-full bg-panel px-3 py-1.5 text-sm font-semibold">
          <Icon d={ICONS.map} size={18} />
          {t('nav.map')}
        </Link>
      </div>
      <div className="sticky top-0 z-10 -mx-4 space-y-2 bg-bg/95 px-4 pt-3 pb-2 backdrop-blur">
        <SearchBar value={q} onChange={(v) => set({ q: v })} />
        <CategoryChips available={available} selected={cats} onChange={(c) => set({ cats: c })} />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {sortBtn('date', t('explore.sort_date'))}
          {sortBtn('near', geo.status === 'asking' ? t('map.locating') : t('explore.sort_near'), pickNear)}
          {sortBtn('name', t('explore.sort_name'))}
          <button type="button" onClick={() => setOnlyNew((v) => !v)} aria-pressed={onlyNew} className={`shrink-0 rounded-chip px-3 py-1.5 text-sm font-medium ${onlyNew ? 'bg-red text-white' : 'bg-panel'}`}>
            {t('explore.week')}
          </button>
        </div>
      </div>
      <p className="mt-2 text-sm text-mute" role="status">
        {loading ? t('map.loading') : t('map.count', { count: list.length })}
        {geo.status === 'denied' && ` · ${t('map.denied')}`}
      </p>
      {!loading && list.length === 0 && <p className="mt-8 text-center text-mute">{t('search.none')}</p>}
      <ul className="mt-3 grid gap-3">
        {list.slice(0, shown).map(({ e, km }) => (
          <li key={e.id}>
            <EntryCard e={e} km={km} />
          </li>
        ))}
      </ul>
      {list.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 w-full rounded-xl bg-panel py-3 font-semibold">
          {t('explore.more', { count: Math.min(PAGE, list.length - shown) })}
        </button>
      )}
    </main>
  );
}
