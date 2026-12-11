import { test, expect } from '../fixtures/test';
import { loginViaUi, logoutViaUi } from '../helpers/auth';
import { texts } from '../helpers/texts';

const ru = texts.ru;

test.describe('навигация', () => {
  test('NAV-01: неизвестный URL показывает страницу 404', async ({ page }) => {
    await page.goto('/no-such-page');

    await expect(
      page.getByRole('heading', { name: ru.notFoundPage.header }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: ru.notFoundPage.link }),
    ).toBeVisible();
  });

  test('NAV-02: после выхода корневой маршрут защищён', async ({ page }) => {
    await loginViaUi(page);
    await expect(page).toHaveURL(/\/$/);

    await logoutViaUi(page);
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { name: ru.loginPage.header }),
    ).toBeVisible();
  });
});
