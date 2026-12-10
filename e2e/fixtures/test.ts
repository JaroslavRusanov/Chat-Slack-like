import { test as base, expect } from '@playwright/test';
import type { APIRequestContext, BrowserContext, Page } from '@playwright/test';
import { signupViaApi } from '../helpers/api';
import type { AuthResponse, AuthenticatedUser } from '../helpers/api';
import { uniqueUser } from '../helpers/data';

interface Fixtures {
  user: AuthenticatedUser;
  secondUser: AuthenticatedUser;
  authenticatedPage: Page;
  secondPage: Page;
}

const seedAuth = async (context: BrowserContext, auth: AuthResponse): Promise<void> => {
  await context.addInitScript(
    ({ token, username }) => {
      localStorage.setItem('token', token);
      localStorage.setItem('userName', username);
    },
    { token: auth.token, username: auth.username },
  );
};

const createUser = async (request: APIRequestContext): Promise<AuthenticatedUser> => {
  const credentials = uniqueUser();
  const auth = await signupViaApi(request, credentials);

  return { ...credentials, ...auth };
};

export const test = base.extend<Fixtures>({
  user: async ({ request }, use) => {
    await use(await createUser(request));
  },

  secondUser: async ({ request }, use) => {
    await use(await createUser(request));
  },

  authenticatedPage: async ({ context, page, user }, use) => {
    await seedAuth(context, user);
    await page.goto('/');

    await use(page);
  },

  secondPage: async ({ browser, secondUser }, use, testInfo) => {
    const context = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      locale: testInfo.project.use.locale,
      viewport: testInfo.project.use.viewport,
    });

    try {
      await seedAuth(context, secondUser);
      const page = await context.newPage();
      await page.goto('/');

      await use(page);
    } finally {
      await context.close();
    }
  },
});

export { expect };
