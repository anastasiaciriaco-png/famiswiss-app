import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import EntryCard from '../components/EntryCard';
import { useEntries } from '../lib/data';
import { useFavorites } from '../lib/store';

export default function FavoritesScreen() {
  const { t } = useTranslation();
  const fav = useFavorites();
  const { entries, loading } = useEntries(fav.ids.length ? null : 'none');
  const list = useMemo(() => fav.ids.map((id) => entries.find((e) => e.id === id)).filter((e) => !!e), [fav.ids, entries]);
  return (
    <main className="mx-auto max-w-3xl px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(88px+env(safe-area-inset-bottom))]">
      <h1 className="text-[34px] font-bold">{t('fav.title')}</h1>
      <p className="mt-1 text-sm text-mute">{t('fav.local')}</p>
      {fav.ids.length === 0 && <p className="mt-10 text-center text-mute">{t('fav.empty')}</p>}
      {fav.ids.length > 0 && loading && list.length === 0 && <p className="mt-6 text-mute">{t('map.loading')}</p>}
      <ul className="mt-4 grid gap-3">
        {list.map((e) => (
          <li key={e.id}>
            <EntryCard e={e} />
          </li>
        ))}
      </ul>
    </main>
  );
}
