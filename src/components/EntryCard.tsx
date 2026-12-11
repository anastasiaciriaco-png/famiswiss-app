import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { Entry } from '../data/schema';
import { SUBTYPE_LABEL } from '../data/categories';
import { formatRange, isNewThisWeek, isRunning } from '../lib/data';
import { localized } from '../lib/text';
import { familyInfo } from '../lib/family';
import FamilyBadge from './FamilyBadge';
import { useFavorites } from '../lib/store';
import EntryArt from './EntryArt';
import { ICONS } from './Icon';

/** List card: big image on top (left from 640px container width), title, place, date and key facts. */
export default function EntryCard({ e, km }: { e: Entry; km?: number }) {
  const { t, i18n } = useTranslation();
  const fav = useFavorites();
  const txt = localized(e, i18n.language);
  const when = formatRange(e);
  const saved = fav.has(e.id);
  return (
    <article className="@container relative">
      <Link to={`/e/${e.id}`} className="grid overflow-hidden rounded-card border border-line bg-bg transition-transform active:scale-[0.99] @[560px]:grid-cols-[220px_minmax(0,1fr)]">
        <EntryArt e={e} className="aspect-[2/1] @[560px]:aspect-auto @[560px]:h-full @[560px]:min-h-36" />
        <div className="min-w-0 p-3.5 pe-12">
          <div className="mb-1 flex flex-wrap gap-1.5 text-[12px] font-semibold">
            {isRunning(e) && <span className="rounded bg-red px-1.5 py-0.5 text-white">{t('entry.today')}</span>}
            {isNewThisWeek(e) && <span className="rounded bg-ink px-1.5 py-0.5 text-bg">{t('entry.new')}</span>}
            <span className="py-0.5 text-mute">{e.subtype ? t(`sub.${e.subtype}`, { defaultValue: SUBTYPE_LABEL[e.subtype] ?? t(`cat.${e.category}`) }) : t(`cat.${e.category}`)}</span>
          </div>
          <h3 className="text-[18px] font-semibold">{txt.name}</h3>
          <p className="mt-1 text-[14px] text-mute">
            {[when, e.city ?? e.canton, km != null ? `${km < 10 ? km.toFixed(1) : Math.round(km)} km` : null].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug">{txt.summary}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <FamilyBadge info={familyInfo(e)} compact />
            {e.price.free && <p className="inline-block rounded bg-panel px-1.5 py-0.5 text-[12px] font-semibold">{t('entry.free')}</p>}
          </div>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => fav.toggle(e.id)}
        aria-pressed={saved}
        aria-label={saved ? t('entry.fav_remove') : t('entry.fav_add')}
        className="absolute end-2 top-2 grid size-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur @[560px]:top-auto @[560px]:bottom-2"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? '#DA291C' : 'none'} stroke={saved ? '#DA291C' : 'currentColor'} strokeWidth="2" aria-hidden="true">
          <path d={ICONS.heart} />
        </svg>
      </button>
    </article>
  );
}
