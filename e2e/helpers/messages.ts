import type { Page } from '@playwright/test';
import { messageInput } from './selects';
import { texts } from './texts';

const ru = texts.ru;

export const sendMessageViaUi = async (
  page: Page,
  body: string,
): Promise<void> => {
  await messageInput(page).fill(body);
  await page
    .getByRole('button', { name: ru.messageInput.button, exact: true })
    .click();
};

export const messagesCountText = (count: number): string => {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return ru.chatBox.messages_one.replace('{{count}}', String(count));
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return ru.chatBox.messages_few.replace('{{count}}', String(count));
  }

  return ru.chatBox.messages_many.replace('{{count}}', String(count));
};
