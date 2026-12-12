import { test, expect } from '../fixtures/test';
import {
  languageToggle,
  storedLanguage,
  switchLanguageViaKeyboard,
  switchLanguageViaUi,
} from '../helpers/language';
import { texts } from '../helpers/texts';

const ru = texts.ru;
const en = texts.en;

test.describe('локализация', () => {
  test('I18N-01: русский браузер показывает русский интерфейс', async ({
    page,
  }) => {
    await page.goto('/login');

    await expect(
      page.getByRole('heading', { name: ru.loginPage.header }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(languageToggle(page, 'ru')).toBeVisible();
  });

  test('I18N-02: переключение на English обновляет тексты и html lang', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: ru.loginPage.header }),
    ).toBeVisible();

    await switchLanguageViaUi(page, 'ru', 'en');

    await expect(
      page.getByRole('heading', { name: en.loginPage.header }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(languageToggle(page, 'en')).toBeVisible();
    await expect.poll(() => storedLanguage(page)).toBe('en');
  });

  test('I18N-03: выбранный язык сохраняется после перезагрузки', async ({
    page,
  }) => {
    await page.goto('/login');
    await switchLanguageViaUi(page, 'ru', 'en');
    await expect(
      page.getByRole('heading', { name: en.loginPage.header }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole('heading', { name: en.loginPage.header }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(languageToggle(page, 'en')).toBeVisible();
    await expect.poll(() => storedLanguage(page)).toBe('en');
  });

  test('I18N-04: английский браузер без сохранённого выбора показывает English', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      locale: 'en-US',
      viewport: testInfo.project.use.viewport,
    });

    try {
      const page = await context.newPage();
      await page.goto('/login');

      await expect(
        page.getByRole('heading', { name: en.loginPage.header }),
      ).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(languageToggle(page, 'en')).toBeVisible();
      await expect(await storedLanguage(page)).toBeNull();
    } finally {
      await context.close();
    }
  });

  test('I18N-05: переключатель доступен на login, signup и 404', async ({
    page,
  }) => {
    for (const path of ['/login', '/signup', '/no-such-page']) {
      await page.goto(path);

      await expect(languageToggle(page, 'ru')).toBeVisible();
    }
  });

  test('I18N-06: язык переключается с клавиатуры', async ({ page }) => {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: ru.loginPage.header }),
    ).toBeVisible();

    await switchLanguageViaKeyboard(page, 'ru', 'en');

    await expect(
      page.getByRole('heading', { name: en.loginPage.header }),
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect.poll(() => storedLanguage(page)).toBe('en');
  });
});
