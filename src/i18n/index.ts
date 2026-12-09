import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en';
import hi from './hi';
import ne from './ne';
import { usePrefs } from '../store/prefs';

/**
 * Translations are typed against the English catalogue, so a missing Hindi or
 * Nepali key fails the type check. Anything that still slips through at
 * runtime is recorded here and logged, never silently shown.
 */
export const missingKeys = new Set<string>();

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi }, ne: { translation: ne } },
  lng: usePrefs.getState().language,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  saveMissing: true,
  missingKeyHandler: (lngs, _ns, key) => {
    const id = `${lngs.join(',')}:${key}`;
    if (!missingKeys.has(id)) {
      missingKeys.add(id);
      console.warn(`[i18n] missing translation ${id}`);
    }
  },
});

usePrefs.subscribe((s, prev) => {
  if (s.language !== prev.language) void i18n.changeLanguage(s.language);
});

export default i18n;
