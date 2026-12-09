import { NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, ICONS } from './Icon';

const TABS = [
  { to: '/', key: 'map', d: ICONS.map },
  { to: '/entdecken', key: 'explore', d: ICONS.explore },
  { to: '/sos', key: 'sos', d: '' },
  { to: '/favoriten', key: 'favorites', d: ICONS.heart },
  { to: '/mehr', key: 'more', d: ICONS.more },
] as const;

/** Five tabs; SOS sits in the middle in red so it is one tap away from every screen. */
export default function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav aria-label="Hauptnavigation" className="glass fixed inset-x-0 bottom-0 z-30 border-t border-line pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {TABS.map((tab) => (
          <li key={tab.key} className="flex">
            <NavLink
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                tab.key === 'sos'
                  ? 'm-auto grid size-13 place-items-center rounded-full bg-red font-display text-[15px] font-bold tracking-wide text-white shadow-[0_4px_14px_rgb(218_41_28/0.4)] transition-transform active:scale-95'
                  : `flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${isActive ? 'text-ink' : 'text-mute'}`
              }
            >
              {({ isActive }) =>
                tab.key === 'sos' ? (
                  <span aria-label={t('sos.title')}>SOS</span>
                ) : (
                  <>
                    <Icon d={tab.d} stroke={isActive ? 2.4 : 1.8} />
                    <span>{t(`nav.${tab.key}`)}</span>
                    <span className={`h-0.5 w-4 rounded-full ${isActive ? 'bg-red' : 'bg-transparent'}`} />
                  </>
                )
              }
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
