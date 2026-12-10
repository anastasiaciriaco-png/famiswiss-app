import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '../components/Logo';
import { LANGS, LANG_NAME, setLang, type Lang } from '../i18n';
import { loadIndex } from '../lib/data';
import { useTheme, type Theme } from '../lib/store';

const REPO = 'https://github.com/anastasiaciriaco-png/famiswiss-app';

export default function MoreScreen() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [week, setWeek] = useState<string | null>(null);
  useEffect(() => {
    loadIndex().then((i) => setWeek(i.week), () => setWeek(null));
  }, []);

  const seg = (on: boolean) => `flex-1 rounded-lg py-2 text-sm font-semibold ${on ? 'bg-bg shadow-sm' : 'text-mute'}`;
  return (
    <main className="mx-auto max-w-xl px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(88px+env(safe-area-inset-bottom))]">
      <Logo className="mb-4" />
      <h1 className="text-[34px] font-bold">{t('more.title')}</h1>

      <section className="mt-6">
        <h2 className="mb-2 text-[15px] font-semibold text-mute">{t('more.theme')}</h2>
        <div className="flex gap-1 rounded-xl bg-panel p-1" role="radiogroup" aria-label={t('more.theme')}>
          {(['system', 'light', 'dark'] as Theme[]).map((th) => (
            <button key={th} type="button" role="radio" aria-checked={theme === th} onClick={() => setTheme(th)} className={seg(theme === th)}>
              {t(`more.${th}`)}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-[15px] font-semibold text-mute">{t('more.lang')}</h2>
        <select
          aria-label={t('more.lang')}
          value={i18n.language}
          onChange={(ev) => void setLang(ev.target.value as Lang)}
          className="w-full appearance-none rounded-xl bg-panel px-4 py-3 text-[16px] font-semibold"
        >
          {LANGS.map((l) => (
            <option key={l} value={l} lang={l}>
              {LANG_NAME[l]}
            </option>
          ))}
        </select>
        {i18n.language !== 'de' && <p className="mt-2 text-[13px] text-mute">{t('more.lang_review')}</p>}
      </section>

      <section className="mt-8 space-y-6 text-[15px] leading-relaxed">
        <div>
          <h2 className="text-[20px] font-bold">{t('more.privacy')}</h2>
          <p className="mt-1">{t('more.privacy_text')}</p>
        </div>
        <div>
          <h2 className="text-[20px] font-bold">{t('more.data')}</h2>
          <p className="mt-1">{t('more.data_text')}</p>
          {week && <p className="mt-1 text-mute">{t('more.updated', { week })}</p>}
        </div>
        <div>
          <h2 className="text-[20px] font-bold">{t('more.install')}</h2>
          <p className="mt-1">{t('more.install_hint')}</p>
        </div>
        <p>
          <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer" className="underline">
            {t('more.feedback')}
          </a>
        </p>
        <p className="text-[13px] text-mute">{t('more.map_credit')}</p>
      </section>
    </main>
  );
}
