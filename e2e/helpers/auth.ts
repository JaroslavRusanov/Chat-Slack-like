import type { Page } from '@playwright/test';
import type { TestUserCredentials } from './data';
import { texts } from './texts';

interface SignupFormValues extends TestUserCredentials {
  confirmPassword?: string;
}

export const loginViaUi = async (
  page: Page,
  user: TestUserCredentials = { username: 'admin', password: 'admin' },
): Promise<void> => {
  await page.goto('/login');
  await page.locator('#username').fill(user.username);
  await page.locator('#password').fill(user.password);
  await page.getByRole('button', { name: texts.ru.loginPage.form.button }).click();
};

export const signupViaUi = async (
  page: Page,
  values: SignupFormValues,
): Promise<void> => {
  await page.goto('/signup');
  await page.locator('#newUsername').fill(values.username);
  await page.locator('#newPassword').fill(values.password);
  await page.locator('#newPasswordConfirmation').fill(
    values.confirmPassword ?? values.password,
  );
  await page.getByRole('button', { name: texts.ru.signupPage.form.button }).click();
};

export const logoutViaUi = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: texts.ru.authButton }).click();
};
