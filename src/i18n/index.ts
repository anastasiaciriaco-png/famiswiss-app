import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './de.json';

/**
 * German is complete and always bundled, so the app (and SOS) works before anything else loads.
 * The other languages are loaded on demand and are precached by the service worker for offline use.
 * All translations other than German still need a review by native speakers. Missing keys fall
 * back to German.
 */
export const LANGS = ['de', 'fr', 'it', 'rm', 'en', 'es', 'pt', 'sq', 'uk', 'tr', 'hr', 'ta', 'ti', 'ar', 'fa', 'prs'] as const;
export type Lang = (typeof LANGS)[number];

/** Native names, as in the earlier famiswiss. */
export const LANG_NAME: Record<Lang, string> = {
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  rm: 'Rumantsch',
  en: 'English',
  es: 'Español',
  pt: 'Português',
  sq: 'Shqip',
  uk: 'Українська',
  tr: 'Türkçe',
  hr: 'Bosanski/Hrvatski/Srpski',
  ta: 'தமிழ்',
  ti: 'ትግርኛ',
  ar: 'العربية',
  fa: 'فارسی',
  prs: 'دری',
};

const RTL = new Set<string>(['ar', 'fa', 'prs']);
const SWISS = new Set<string>(['de', 'fr', 'it', 'rm', 'en']);

const loaders = import.meta.glob<{ default: Record<string, unknown> }>(['./*.json', '!./de.json']);

function initial(): Lang {
  try {
    const saved = JSON.parse(localStorage.getItem('fs.lang') ?? 'null');
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* ignore */
  }
  // German first. The other languages are offered in «Mehr».
  return 'de';
}

function applyDocument(l: string) {
  document.documentElement.lang = SWISS.has(l) ? `${l}-CH` : l;
  document.documentElement.dir = RTL.has(l) ? 'rtl' : 'ltr';
}

/** Loads a language if needed, then switches to it. Stays on the current language if loading fails. */
export async function setLang(l: Lang) {
  if (l !== 'de' && !i18n.hasResourceBundle(l, 't')) {
    try {
      const mod = await loaders[`./${l}.json`]();
      i18n.addResourceBundle(l, 't', mod.default);
    } catch {
      return;
    }
  }
  await i18n.changeLanguage(l);
}

i18n.use(initReactI18next).init({
  resources: { de: { t: de } },
  defaultNS: 't',
  lng: 'de',
  fallbackLng: 'de',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (l) => {
  applyDocument(l);
  try {
    localStorage.setItem('fs.lang', JSON.stringify(l));
  } catch {
    /* ignore */
  }
});
applyDocument('de');

const start = initial();
if (start !== 'de') void setLang(start);

export default i18n;
