import type { Locator, Page } from '@playwright/test';
import {
  LANGUAGE_NAMES,
  LANGUAGE_STORAGE_KEY,
} from '../../frontend-ts/src/locales/languages';
import type { Language } from '../../frontend-ts/src/locales/languages';
import { texts } from './texts';

export const languageToggle = (page: Page, current: Language): Locator =>
  page.getByRole('button', {
    name: `${texts[current].languageSwitcher.label}: ${LANGUAGE_NAMES[current]}`,
    exact: true,
  });

export const languageMenuItem = (page: Page, language: Language): Locator =>
  page.getByRole('button', { name: LANGUAGE_NAMES[language], exact: true });

export const switchLanguageViaUi = async (
  page: Page,
  from: Language,
  to: Language,
): Promise<void> => {
  await languageToggle(page, from).click();
  await languageMenuItem(page, to).click();
};

export const switchLanguageViaKeyboard = async (
  page: Page,
  from: Language,
  to: Language,
): Promise<void> => {
  await languageToggle(page, from).focus();
  await page.keyboard.press('Enter');

  const item = languageMenuItem(page, to);
  await item.focus();
  await page.keyboard.press('Enter');
};

export const storedLanguage = (page: Page): Promise<string | null> =>
  page.evaluate((key) => window.localStorage.getItem(key), LANGUAGE_STORAGE_KEY);
