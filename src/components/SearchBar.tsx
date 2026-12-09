import { useTranslation } from 'react-i18next';
import { Icon, ICONS } from './Icon';

export default function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  return (
    <label className="glass flex h-12 items-center gap-2 rounded-2xl border border-line px-3.5 shadow-[0_2px_12px_rgb(0_0_0/0.08)]">
      <Icon d={ICONS.search} size={20} className="shrink-0 text-mute" />
      <span className="sr-only">{t('search.placeholder')}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('search.placeholder')}
        className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-mute"
        enterKeyHint="search"
        autoComplete="off"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="grid size-8 place-items-center rounded-full text-mute" aria-label={t('search.clear')}>
          <Icon d={ICONS.x} size={18} />
        </button>
      )}
    </label>
  );
}
