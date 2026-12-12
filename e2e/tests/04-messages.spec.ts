import type { APIRequestContext, Page } from '@playwright/test';
import { test, expect } from '../fixtures/test';
import { createChannelViaApi, sendMessageViaApi } from '../helpers/api';
import type { AuthenticatedUser, Channel } from '../helpers/api';
import { uniqueChannel, uniqueMessage } from '../helpers/data';
import { messagesCountText, sendMessageViaUi } from '../helpers/messages';
import {
  channelButton,
  channelTitle,
  messageByText,
  messageInput,
  messagesBox,
} from '../helpers/selects';
import { texts } from '../helpers/texts';

const ru = texts.ru;

const openUniqueChannel = async (
  page: Page,
  request: APIRequestContext,
  user: AuthenticatedUser,
  prefix: string,
): Promise<Channel> => {
  const channel = await createChannelViaApi(
    request,
    user.token,
    uniqueChannel(prefix),
  );
  await page.reload();
  await channelButton(page, channel.name).click();
  await expect(channelTitle(page, channel.name)).toBeVisible();

  return channel;
};

test.describe('сообщения', () => {
  test('MSG-01: сообщение появляется в канале, поле очищается', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const body = uniqueMessage('msg');
    await openUniqueChannel(authenticatedPage, request, user, 'msg');

    await sendMessageViaUi(authenticatedPage, body);

    await expect(messageByText(authenticatedPage, body)).toBeVisible();
    await expect(messageInput(authenticatedPage)).toHaveValue('');
  });

  test('MSG-02: пустое сообщение не отправляется', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    await openUniqueChannel(authenticatedPage, request, user, 'empty');
    await expect(
      authenticatedPage.getByText(messagesCountText(0), { exact: true }),
    ).toBeVisible();

    await sendMessageViaUi(authenticatedPage, '');
    await expect(
      authenticatedPage.getByText(messagesCountText(0), { exact: true }),
    ).toBeVisible();
    await expect(messageInput(authenticatedPage)).toHaveValue('');

    await sendMessageViaUi(authenticatedPage, '   ');
    await expect(
      authenticatedPage.getByText(messagesCountText(0), { exact: true }),
    ).toBeVisible();
    await expect(messageInput(authenticatedPage)).toHaveValue('   ');
  });

  test('MSG-03: сообщения видны только в своём канале', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const channelA = await createChannelViaApi(
      request,
      user.token,
      uniqueChannel('a'),
    );
    const channelB = await createChannelViaApi(
      request,
      user.token,
      uniqueChannel('b'),
    );
    const bodyA = uniqueMessage('a');
    const bodyB = uniqueMessage('b');

    await sendMessageViaApi(request, user.token, {
      body: bodyA,
      channelID: channelA.id,
      username: user.username,
    });
    await sendMessageViaApi(request, user.token, {
      body: bodyB,
      channelID: channelB.id,
      username: user.username,
    });

    await authenticatedPage.reload();
    await channelButton(authenticatedPage, channelA.name).click();
    await expect(messageByText(authenticatedPage, bodyA)).toBeVisible();
    await expect(messageByText(authenticatedPage, bodyB)).toHaveCount(0);

    await channelButton(authenticatedPage, channelB.name).click();
    await expect(messageByText(authenticatedPage, bodyB)).toBeVisible();
    await expect(messageByText(authenticatedPage, bodyA)).toHaveCount(0);
  });

  test('MSG-04: счётчик сообщений соответствует каналу', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    await openUniqueChannel(authenticatedPage, request, user, 'cnt');
    await expect(
      authenticatedPage.getByText(messagesCountText(0), { exact: true }),
    ).toBeVisible();

    const firstBody = uniqueMessage('cnt1');
    await sendMessageViaUi(authenticatedPage, firstBody);
    await expect(messageByText(authenticatedPage, firstBody)).toBeVisible();
    await expect(
      authenticatedPage.getByText(messagesCountText(1), { exact: true }),
    ).toBeVisible();

    const secondBody = uniqueMessage('cnt2');
    await sendMessageViaUi(authenticatedPage, secondBody);
    await expect(messageByText(authenticatedPage, secondBody)).toBeVisible();
    await expect(
      authenticatedPage.getByText(messagesCountText(2), { exact: true }),
    ).toBeVisible();
  });

  test('MSG-05: HTML отображается как текст, без выполнения разметки', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const payload = '<script>alert(1)</script>';
    await openUniqueChannel(authenticatedPage, request, user, 'html');

    await sendMessageViaUi(authenticatedPage, payload);

    await expect(messageByText(authenticatedPage, payload)).toBeVisible();
    await expect(messagesBox(authenticatedPage)).toContainText(payload);
    await expect(
      messagesBox(authenticatedPage).locator('script'),
    ).toHaveCount(0);
  });

  test('MSG-06: profanity-фильтр маскирует сообщение', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const body = 'hello shit world';
    await openUniqueChannel(authenticatedPage, request, user, 'prof');

    await sendMessageViaUi(authenticatedPage, body);

    await expect(
      messageByText(authenticatedPage, 'hello **** world'),
    ).toBeVisible();
    await expect(messageByText(authenticatedPage, body)).toHaveCount(0);
  });
});
