export const SUPPORTED_LANGUAGES = ['ru', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'ru';
export const LANGUAGE_STORAGE_KEY = 'language';

export const LANGUAGE_NAMES: Record<Language, string> = {
  ru: 'Русский',
  en: 'English',
};

export const isLanguage = (value: string | null | undefined): value is Language =>
  value !== null
  && value !== undefined
  && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

export const normalizeLanguage = (value: string | null | undefined): Language | null => {
  if (!value) return null;
  const base = value.trim().toLowerCase().split('-')[0];
  return isLanguage(base) ? base : null;
};

export const getStoredLanguage = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const storeLanguage = (language: Language): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // localStorage may be unavailable; the choice still works until reload
  }
};

const getBrowserLanguages = (): string[] => {
  if (typeof navigator === 'undefined') return [];
  const languages = navigator.languages;
  if (languages && languages.length > 0) {
    return [...languages];
  }
  return navigator.language ? [navigator.language] : [];
};

export const getInitialLanguage = (): Language => {
  const stored = normalizeLanguage(getStoredLanguage());
  if (stored) return stored;

  for (const candidate of getBrowserLanguages()) {
    const language = normalizeLanguage(candidate);
    if (language) return language;
  }

  return DEFAULT_LANGUAGE;
};
