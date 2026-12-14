import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SOS_NUMBERS, telHref } from '../data/sos';
import { distanceKm, useEntries } from '../lib/data';
import { useGeolocation } from '../lib/store';
import { Icon, ICONS } from '../components/Icon';

/**
 * Emergency screen. The numbers are bundled in the app, so this screen works offline.
 * Each number links to the source it was checked against (see src/data/sos.ts).
 */
export default function SosScreen() {
  const { t } = useTranslation();
  const geo = useGeolocation();
  const { entries } = useEntries(geo.pos ? null : 'none');
  const urgent = SOS_NUMBERS.filter((n) => n.urgent);
  const other = SOS_NUMBERS.filter((n) => !n.urgent);
  const unchecked = SOS_NUMBERS.some((n) => !n.checked);

  const hospitals = useMemo(() => {
    if (!geo.pos) return [];
    return entries
      .filter((e) => e.category === 'klinik' && (e.subtype === 'spital' || e.subtype === 'kinderklinik'))
      .map((e) => ({ e, km: distanceKm(geo.pos!, e) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);
  }, [entries, geo.pos]);

  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(88px+env(safe-area-inset-bottom))]">
      <h1 className="text-[34px] font-bold">{t('sos.title')}</h1>
      <p className="mt-1 text-[16px] text-mute">{t('sos.lead')}</p>

      <ul className="mt-5 grid grid-cols-2 gap-3">
        {urgent.map((n, i) => (
          <li key={n.number} className={i === 0 ? 'col-span-2' : ''}>
            <a href={telHref(n.number)} className={`flex h-full flex-col justify-between rounded-card p-4 text-white active:scale-[0.98] ${i === 0 ? 'bg-red' : 'bg-[#0b0b0b] dark:bg-[#1a1a1a]'}`}>
              <span className={`font-display font-bold tracking-[-0.03em] ${i === 0 ? 'text-[64px] leading-none' : 'text-[44px] leading-none'}`}>{n.number}</span>
              <span className="mt-2 block text-[17px] font-semibold">{t(`sosn.${n.number}.label`, { defaultValue: n.label })}</span>
              <span className="mt-0.5 block text-[13px] text-white"><LtrNumbers text={t(`sosn.${n.number}.detail`, { defaultValue: n.detail })} /></span>
            </a>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-[20px] font-bold">{t('sos.more')}</h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {other.map((n) => (
          <li key={n.number}>
            <a href={telHref(n.number)} className="flex items-center gap-4 py-3">
              <span className="w-16 font-display text-[26px] font-bold">{n.number}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t(`sosn.${n.number}.label`, { defaultValue: n.label })}</span>
                <span className="block text-sm text-mute"><LtrNumbers text={t(`sosn.${n.number}.detail`, { defaultValue: n.detail })} /></span>
              </span>
              <Icon d={ICONS.phone} className="shrink-0 text-mute" />
            </a>
          </li>
        ))}
      </ul>

      <section className="mt-8 rounded-card bg-panel p-4">
        <h2 className="text-[18px] font-bold">{t('sos.position')}</h2>
        <p className="mt-1 text-sm text-mute">{t('sos.position_hint')}</p>
        {geo.pos ? (
          <p className="mt-3 font-mono text-[18px] font-semibold" aria-live="polite">
            {geo.pos.lat.toFixed(5)}° N, {geo.pos.lon.toFixed(5)}° E
          </p>
        ) : (
          <button type="button" onClick={geo.ask} className="mt-3 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-bg">
            <Icon d={ICONS.locate} size={18} />
            {geo.status === 'asking' ? t('map.locating') : t('map.near')}
          </button>
        )}
        {geo.status === 'denied' && <p className="mt-2 text-sm">{t('map.denied')}</p>}
        {hospitals.length > 0 && (
          <>
            <h3 className="mt-4 font-semibold">{t('sos.hospital')}</h3>
            <ul className="mt-1 space-y-1 text-[15px]">
              {hospitals.map(({ e, km }) => (
                <li key={e.id}>
                  <Link to={`/e/${e.id}`} className="underline">
                    {e.name}
                  </Link>{' '}
                  <span className="text-mute">· {km.toFixed(1)} km</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <p className="mt-6 text-[13px] text-mute">
        {t('sos.source')}:{' '}
        {[...new Map(SOS_NUMBERS.map((n) => [n.source.url, n.source])).values()].map((s, i) => (
          <span key={s.url}>
            {i > 0 && ' · '}
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
              {s.name}
            </a>
          </span>
        ))}
      </p>
      {unchecked && <p className="mt-2 text-[13px] text-mute">{t('sos.unchecked')}</p>}
    </main>
  );
}

/** Keeps phone numbers like +41 333 333 333 readable left to right, also in Arabic, Persian and Dari. */
function LtrNumbers({ text }: { text: string }) {
  return text.split(/(\+?\d[\d ]*\d)/).map((part, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" className="whitespace-nowrap">
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}
