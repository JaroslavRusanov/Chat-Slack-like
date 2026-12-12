import type { Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { loginViaUi, logoutViaUi, signupViaUi } from '../helpers/auth';
import { uniqueUser } from '../helpers/data';
import { channelsBox } from '../helpers/selects';
import { texts } from '../helpers/texts';

const ru = texts.ru;

const readAuthStorage = (page: Page) =>
  page.evaluate(() => ({
    token: localStorage.getItem('token'),
    userName: localStorage.getItem('userName'),
  }));

test.describe('авторизация', () => {
  test('AUTH-01: неавторизованный пользователь попадает на страницу входа', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole('heading', { name: ru.loginPage.header }),
    ).toBeVisible();
  });

  test('AUTH-02: admin входит в чат', async ({ page }) => {
    await loginViaUi(page);

    await expect(page).toHaveURL(/\/$/);
    await expect(channelsBox(page)).toBeVisible();
    await expect(
      page.getByRole('button', { name: ru.authButton }),
    ).toBeVisible();
  });

  test('AUTH-03: неверный пароль не авторизует пользователя', async ({ page }) => {
    await loginViaUi(page, { username: 'admin', password: 'wrong-password' });

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('#username')).toHaveClass(/is-invalid/);
    await expect(page.locator('#password')).toHaveClass(/is-invalid/);
    await expect(page.getByRole('alert')).toHaveText(ru.loginPage.form.error);
    await expect.poll(async () => (await readAuthStorage(page)).token).toBeNull();
  });

  test('AUTH-04: выход очищает сессию и возвращает на login', async ({ page }) => {
    await loginViaUi(page);
    await expect(page).toHaveURL(/\/$/);

    await logoutViaUi(page);

    await expect(page).toHaveURL(/\/login$/);
    await expect.poll(() => readAuthStorage(page)).toEqual({
      token: null,
      userName: null,
    });
  });

  test('AUTH-05: сессия сохраняется после перезагрузки', async ({ page }) => {
    await loginViaUi(page);
    await expect(page).toHaveURL(/\/$/);

    await page.reload();

    await expect(page).toHaveURL(/\/$/);
    await expect(channelsBox(page)).toBeVisible();
    await expect(
      page.getByRole('button', { name: ru.authButton }),
    ).toBeVisible();
  });

  test('AUTH-06: регистрация нового пользователя авторизует его', async ({ page }) => {
    const newUser = uniqueUser();

    await signupViaUi(page, newUser);

    await expect(page).toHaveURL(/\/$/);
    await expect(channelsBox(page)).toBeVisible();
    await expect.poll(() => readAuthStorage(page)).toEqual({
      token: expect.any(String),
      userName: newUser.username,
    });
  });

  test('AUTH-07: регистрация показывает ошибки валидации', async ({ page }) => {
    await signupViaUi(page, {
      username: 'ab',
      password: '123',
      confirmPassword: '456',
    });

    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByText(ru.signupPage.form.errors.usernameRange, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(ru.signupPage.form.errors.passwordRange, { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(ru.signupPage.form.errors.passwordConfirm, { exact: true }),
    ).toBeVisible();
  });

  test('AUTH-08: существующий пользователь не регистрируется повторно', async ({
    page,
    user,
  }) => {
    await signupViaUi(page, user);

    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByText(ru.signupPage.form.errors.usernameExist, { exact: true }),
    ).toBeVisible();
    await expect(page.locator('#newPasswordConfirmation')).toHaveClass(/is-invalid/);
    await expect.poll(async () => (await readAuthStorage(page)).token).toBeNull();
  });
});
