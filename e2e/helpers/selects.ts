import type { Locator, Page } from '@playwright/test';

export const channelsBox = (page: Page): Locator =>
  page.locator('#channels-box');

export const channelItem = (page: Page, name: string): Locator =>
  page.locator('#channels-box li').filter({ hasText: name });

export const channelButton = (page: Page, name: string): Locator =>
  page.getByRole('button', { name: `#${name}`, exact: true });

export const activeChannelButton = (page: Page): Locator =>
  page.locator('#channels-box button.btn-secondary').first();

export const channelManageButton = (page: Page, name: string): Locator =>
  channelItem(page, name).getByRole('button', { name: /Управление каналом|Manage channel/ });

export const messagesBox = (page: Page): Locator =>
  page.locator('#messages-box');

export const messageInput = (page: Page): Locator =>
  page.locator('#body');

export const messageByText = (page: Page, text: string): Locator =>
  messagesBox(page).getByText(text, { exact: false });

export const dialog = (page: Page): Locator =>
  page.getByRole('dialog');

export const dialogButton = (page: Page, name: string): Locator =>
  dialog(page).getByRole('button', { name });
