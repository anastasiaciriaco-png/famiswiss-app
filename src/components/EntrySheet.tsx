import { useState } from 'react';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { Entry } from '../data/schema';
import { SUBTYPE_LABEL } from '../data/categories';
import { telHref } from '../data/sos';
import { formatDate, formatRange, isRunning } from '../lib/data';
import { localized, mapsHref } from '../lib/text';
import { familyInfo } from '../lib/family';
import FamilyBadge from './FamilyBadge';
import { useFavorites } from '../lib/store';
import EntryArt from './EntryArt';
import { Icon, ICONS } from './Icon';

const DAYS = [['mo', 'Mo'], ['di', 'Di'], ['mi', 'Mi'], ['do', 'Do'], ['fr', 'Fr'], ['sa', 'Sa'], ['so', 'So']] as const;
const FEATURES = new Set(['pram', 'wc', 'cafe', 'food', 'fire', 'water', 'lift', 'bookingFamily']);

/**
 * Bottom sheet for one entry. Opens at half height on phones; drag up to expand, down to close.
 * On wide screens it sits as a panel on the left.
 */
export default function EntrySheet({ entry, onClose }: { entry: Entry | null; onClose: () => void }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [full, setFull] = useState(false);
  const controls = useDragControls();
  return (
    <AnimatePresence onExitComplete={() => setFull(false)}>
      {entry && (
        <motion.section
          key={entry.id}
          role="dialog"
          aria-modal="false"
          aria-labelledby="sheet-title"
          initial={reduce ? { opacity: 0 } : { y: '100%' }}
          animate={reduce ? { opacity: 1 } : { y: 0 }}
          exit={reduce ? { opacity: 0 } : { y: '100%' }}
          transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          drag="y"
          dragControls={controls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.15, bottom: 0.6 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120 || info.velocity.y > 600) {
              if (full) setFull(false);
              else onClose();
            } else if (info.offset.y < -60) setFull(true);
          }}
          className={`fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl flex-col overflow-hidden rounded-t-sheet border border-line bg-bg shadow-[0_-8px_40px_rgb(0_0_0/0.18)] md:inset-x-auto md:bottom-[calc(76px+env(safe-area-inset-bottom))] md:start-4 md:w-[420px] md:rounded-sheet ${full ? 'h-[calc(100dvh-140px)]' : 'max-h-[58dvh]'}`}
        >
          <button type="button" onClick={() => setFull((f) => !f)} onPointerDown={(ev) => controls.start(ev)}
            className="flex shrink-0 touch-none justify-center py-2.5" aria-label={full ? t('a11y.shrink') : t('a11y.expand')}>
            <span className="h-1.5 w-10 rounded-full bg-line" />
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <SheetBody e={entry} onClose={onClose} />
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

function SheetBody({ e, onClose }: { e: Entry; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const fav = useFavorites();
  const txt = localized(e, i18n.language);
  const [copied, setCopied] = useState(false);
  const saved = fav.has(e.id);
  const when = formatRange(e);

  const share = async () => {
    const url = `${location.origin}${import.meta.env.BASE_URL}e/${e.id}`;
    try {
      if (navigator.share) await navigator.share({ title: txt.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* cancelled */
    }
  };

  const btn = 'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl bg-panel px-2 py-2.5 text-[12px] font-medium';
  return (
    <div className="px-4 pb-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-mute">
            {isRunning(e) && <span className="me-1.5 rounded bg-red px-1.5 py-0.5 text-white">{t('entry.today')}</span>}
            {e.subtype ? t(`sub.${e.subtype}`, { defaultValue: SUBTYPE_LABEL[e.subtype] ?? t(`cat.${e.category}`) }) : t(`cat.${e.category}`)} · {e.city ?? e.canton}
          </p>
          <h2 id="sheet-title" className="mt-1 text-[24px] font-bold">
            {txt.name}
          </h2>
          {when && <p className="mt-1 text-[16px] font-semibold text-red-ink">{when}</p>}
        </div>
        <button type="button" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full bg-panel" aria-label={t('entry.close')}>
          <Icon d={ICONS.x} size={20} />
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <a className={btn} href={mapsHref(e)} target="_blank" rel="noopener noreferrer">
          <Icon d={ICONS.route} />
          {t('entry.route')}
        </a>
        {e.url && (
          <a className={btn} href={e.url} target="_blank" rel="noopener noreferrer">
            <Icon d={ICONS.globe} />
            {t('entry.web')}
          </a>
        )}
        {e.phone && (
          <a className={btn} href={telHref(e.phone)}>
            <Icon d={ICONS.phone} />
            {t('entry.call')}
          </a>
        )}
        <button type="button" className={btn} onClick={() => fav.toggle(e.id)} aria-pressed={saved}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill={saved ? '#DA291C' : 'none'} stroke={saved ? '#DA291C' : 'currentColor'} strokeWidth="2" aria-hidden="true">
            <path d={ICONS.heart} />
          </svg>
          {saved ? t('nav.favorites') : t('entry.fav_add')}
        </button>
        <button type="button" className={btn} onClick={share}>
          <Icon d={ICONS.share} />
          {copied ? t('entry.copied') : t('entry.share')}
        </button>
      </div>

      <EntryArt e={e} className="mt-4 aspect-[2/1] rounded-card" />

      <p className="mt-4 text-[16px] leading-relaxed">{txt.summary}</p>

      {e.highlights.length > 0 && (
        <ul className="mt-3 space-y-1 text-[15px]">
          {e.highlights.map((h) => (
            <li key={h} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-red" />
              {h}
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-4 divide-y divide-line border-y border-line text-[15px]">
        {(txt.hours || e.week) && (
          <Row label={t('entry.hours')}>
            {txt.hours && <p>{txt.hours}</p>}
            {e.week && (
              <table className="mt-1 text-[14px]">
                <tbody>
                  {DAYS.filter(([k]) => e.week?.[k]).map(([k, l]) => (
                    <tr key={k}>
                      <th className="pe-3 text-start font-medium text-mute">{l}</th>
                      <td>{e.week?.[k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Row>
        )}
        <Row label={t('entry.price')}>{e.price.free ? t('entry.free') : (txt.price ?? '–')}</Row>
        {familyInfo(e) && (
          <Row label={t('fam.row')}>
            <FamilyBadge info={familyInfo(e)} />
          </Row>
        )}
        {e.ages.length > 0 && <Row label={t('entry.ages')}>{e.ages.join(', ')} J.</Row>}
        {e.hike && (
          <Row label="Route">
            {[e.hike.level, e.hike.km && `${e.hike.km} km`, e.hike.minutes && `${Math.floor(e.hike.minutes / 60)} h ${e.hike.minutes % 60} min`].filter(Boolean).join(' · ')}
          </Row>
        )}
        {e.features.length > 0 && <Row label={t('entry.onsite')}>{e.features.map((f) => (FEATURES.has(f) ? t(`feat.${f}`) : f)).join(' · ')}</Row>}
        {e.address && <Row label={t('entry.address')}>{e.address}</Row>}
        {e.phone && (
          <Row label={e.phoneLabel ?? t('entry.phone')}>
            <a href={telHref(e.phone)} className="underline">
              {e.phone}
            </a>
          </Row>
        )}
      </dl>

      {e.note && <p className="mt-3 rounded-xl bg-panel p-3 text-[14px]">{e.note}</p>}

      <p className="mt-4 text-[13px] text-mute">
        {t('entry.source')}:{' '}
        {e.source.url ? (
          <a href={e.source.url} target="_blank" rel="noopener noreferrer" className="underline">
            {e.source.name}
          </a>
        ) : (
          e.source.name
        )}
        {e.source.licence ? ` (${e.source.licence})` : ''}. {e.lastVerified ? t('entry.verified', { date: formatDate(e.lastVerified) }) : t('entry.unverified')}
      </p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 py-2.5">
      <dt className="text-mute">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
