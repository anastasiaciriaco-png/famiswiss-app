import { useTranslation } from 'react-i18next';
import { CATEGORY_META } from '../data/categories';
import type { Category } from '../data/schema';

/** Multi-select chips. An empty selection means «all». */
export default function CategoryChips({ available, selected, onChange }: { available: Category[]; selected: Category[]; onChange: (c: Category[]) => void }) {
  const { t } = useTranslation();
  const toggle = (c: Category) => onChange(selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c]);
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label={t('a11y.cats')}>
      <button
        type="button"
        onClick={() => onChange([])}
        aria-pressed={selected.length === 0}
        className={`shrink-0 rounded-chip border px-3.5 py-1.5 text-sm font-medium transition-colors ${selected.length === 0 ? 'border-ink bg-ink text-bg' : 'glass border-line text-ink'}`}
      >
        {t('map.all')}
      </button>
      {available.map((c) => {
        const on = selected.includes(c);
        const meta = CATEGORY_META[c];
        return (
          <button
            key={c}
            type="button"
            onClick={() => toggle(c)}
            aria-pressed={on}
            className={`flex shrink-0 items-center gap-1.5 rounded-chip border px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'border-transparent text-white' : 'glass border-line text-ink'}`}
            style={on ? { background: meta.color } : undefined}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={on ? '#fff' : meta.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={meta.icon} />
            </svg>
            {t(`cat.${c}`)}
          </button>
        );
      })}
    </div>
  );
}
