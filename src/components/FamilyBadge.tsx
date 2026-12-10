import { useTranslation } from 'react-i18next';
import type { FamilyInfo } from '../lib/family';

const DOT = { ja: 'bg-[#2E7D32]', bedingt: 'bg-[#E0A100]', erwachsene: 'bg-mute' } as const;

/**
 * Family label: «familienfreundlich», «bedingt familientauglich» or «eher für Erwachsene», plus
 * «ab N Jahren» and the tags. `compact` (list cards) shows the level, the age and pram hints only.
 */
export default function FamilyBadge({ info, compact = false }: { info: FamilyInfo | null; compact?: boolean }) {
  const { t } = useTranslation();
  if (!info) return null;
  const tags = compact ? info.tags.filter((g) => g === 'pram' || g === 'noPram') : info.tags;
  const chip = 'inline-flex items-center gap-1 rounded bg-panel px-1.5 py-0.5 text-[12px] font-semibold';
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <span className={chip}>
        <span className={`size-2 rounded-full ${DOT[info.level]}`} aria-hidden="true" />
        {t(`fam.${info.level}`)}
      </span>
      {info.minAge !== undefined && <span className={chip}>{t('fam.from', { n: info.minAge })}</span>}
      {tags.map((g) => (
        <span key={g} className={chip}>
          {t(`fam.${g}`)}
        </span>
      ))}
    </span>
  );
}
