import { test, expect } from '../fixtures/test';
import {
  createChannelViaUi,
  removeChannelViaUi,
  renameChannelViaUi,
} from '../helpers/channels';
import { uniqueChannel, uniqueMessage } from '../helpers/data';
import { sendMessageViaUi } from '../helpers/messages';
import {
  activeChannelButton,
  channelButton,
  channelTitle,
  messageByText,
} from '../helpers/selects';

test.describe('realtime', () => {
  test('RT-01: A отправляет сообщение, B видит его без reload', async ({
    authenticatedPage: pageA,
    secondPage: pageB,
  }) => {
    const body = uniqueMessage('rt');

    await channelButton(pageA, 'general').click();
    await channelButton(pageB, 'general').click();
    await expect(channelTitle(pageA, 'general')).toBeVisible();
    await expect(channelTitle(pageB, 'general')).toBeVisible();

    await sendMessageViaUi(pageA, body);

    await expect(messageByText(pageB, body)).toBeVisible();
  });

  test('RT-02: A создаёт канал, B видит его без reload', async ({
    authenticatedPage: pageA,
    secondPage: pageB,
  }) => {
    const name = uniqueChannel('rtch');
    await expect(channelButton(pageB, 'general')).toBeVisible();

    await createChannelViaUi(pageA, name);

    await expect(channelButton(pageA, name)).toBeVisible();
    await expect(channelButton(pageB, name)).toBeVisible();
  });

  test('RT-03: A переименовывает канал, B видит новое имя', async ({
    authenticatedPage: pageA,
    secondPage: pageB,
  }) => {
    const oldName = uniqueChannel('rtren');
    const newName = uniqueChannel('rtnew');
    await expect(channelButton(pageB, 'general')).toBeVisible();

    await createChannelViaUi(pageA, oldName);
    await expect(channelButton(pageB, oldName)).toBeVisible();

    await renameChannelViaUi(pageA, oldName, newName);

    await expect(channelButton(pageB, newName)).toBeVisible();
    await expect(channelButton(pageB, oldName)).toHaveCount(0);
  });

  test('RT-04: A удаляет канал, B теряет его без reload', async ({
    authenticatedPage: pageA,
    secondPage: pageB,
  }) => {
    const name = uniqueChannel('rtdel');
    await expect(channelButton(pageB, 'general')).toBeVisible();

    await createChannelViaUi(pageA, name);
    await expect(channelButton(pageB, name)).toBeVisible();

    await removeChannelViaUi(pageA, name);

    await expect(channelButton(pageB, name)).toHaveCount(0);
  });

  test('RT-05: B переключается на general после удаления активного канала', async ({
    authenticatedPage: pageA,
    secondPage: pageB,
  }) => {
    const name = uniqueChannel('rtact');
    await expect(channelButton(pageB, 'general')).toBeVisible();

    await createChannelViaUi(pageA, name);
    await expect(channelButton(pageB, name)).toBeVisible();

    await channelButton(pageB, name).click();
    await expect(channelTitle(pageB, name)).toBeVisible();

    await removeChannelViaUi(pageA, name);

    await expect(channelButton(pageB, name)).toHaveCount(0);
    await expect(activeChannelButton(pageB)).toContainText('general');
    await expect(channelTitle(pageB, 'general')).toBeVisible();
  });
});
