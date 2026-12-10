import en from '../../frontend-ts/src/locales/en/en';
import ru from '../../frontend-ts/src/locales/ru/ru';

export const texts = {
  ru: ru.translation,
  en: en.translation,
} as const;

export type TestLanguage = keyof typeof texts;
