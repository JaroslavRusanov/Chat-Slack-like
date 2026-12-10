import { test, expect } from '@playwright/test';

test('неавторизованный пользователь попадает на страницу входа', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Войти' })).toBeVisible();
});
