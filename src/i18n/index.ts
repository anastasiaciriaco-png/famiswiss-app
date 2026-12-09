import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './de.json';
import fr from './fr.json';
import it from './it.json';
import en from './en.json';

/**
 * German is complete. French, Italian and English cover the app's interface and still need a
 * review by native speakers before launch. Missing keys fall back to German.
 */
export const LANGS = ['de', 'fr', 'it', 'en'] as const;
export type Lang = (typeof LANGS)[number];

function initial(): Lang {
  try {
    const saved = JSON.parse(localStorage.getItem('fs.lang') ?? 'null');
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* ignore */
  }
  // German first. French, Italian and English are offered in «Mehr» until they are reviewed.
  return 'de';
}

i18n.use(initReactI18next).init({
  resources: { de: { t: de }, fr: { t: fr }, it: { t: it }, en: { t: en } },
  defaultNS: 't',
  lng: initial(),
  fallbackLng: 'de',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (l) => {
  document.documentElement.lang = l === 'de' ? 'de-CH' : `${l}-CH`;
  try {
    localStorage.setItem('fs.lang', JSON.stringify(l));
  } catch {
    /* ignore */
  }
});
document.documentElement.lang = i18n.language === 'de' ? 'de-CH' : `${i18n.language}-CH`;

export default i18n;
