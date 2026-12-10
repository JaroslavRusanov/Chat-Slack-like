import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import resources from './index';
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getInitialLanguage,
  normalizeLanguage,
  storeLanguage,
} from './languages';
import type { Language } from './languages';

const initialLanguage = getInitialLanguage();

export const syncDocumentLanguage = (language: string): void => {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = normalizeLanguage(language) ?? DEFAULT_LANGUAGE;
};

i18next.on('languageChanged', syncDocumentLanguage);
syncDocumentLanguage(initialLanguage);

void i18next
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLanguage,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    fallbackLng: DEFAULT_LANGUAGE,
    debug: true,
    interpolation: {
      escapeValue: false,
    },
  });

export const changeLanguage = async (language: Language): Promise<void> => {
  await i18next.changeLanguage(language);
  storeLanguage(language);
};

export default i18next;
