import { test, expect } from '../fixtures/test';
import { loginViaUi } from '../helpers/auth';
import { createChannelViaApi } from '../helpers/api';
import {
  cancelChannelForm,
  clickChannelMenuAction,
  createChannelViaUi,
  fillChannelName,
  openAddChannelModal,
  openChannelMenu,
  removeChannelViaUi,
  renameChannelViaUi,
  submitChannelForm,
} from '../helpers/channels';
import { uniqueChannel } from '../helpers/data';
import {
  activeChannelButton,
  channelButton,
  channelManageButton,
  channelTitle,
  dialog,
} from '../helpers/selects';
import { texts } from '../helpers/texts';

const ru = texts.ru;

test.describe('каналы', () => {
  test('CH-01: в чате видны каналы general и random', async ({
    authenticatedPage,
  }) => {
    await expect(channelButton(authenticatedPage, 'general')).toBeVisible();
    await expect(channelButton(authenticatedPage, 'random')).toBeVisible();
  });

  test('CH-02: создание канала делает его активным', async ({
    authenticatedPage,
  }) => {
    const name = uniqueChannel('ch');

    await createChannelViaUi(authenticatedPage, name);

    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(
      authenticatedPage.getByRole('alert'),
    ).toHaveText(ru.toastify.success.channel.add);
    await expect(channelButton(authenticatedPage, name)).toBeVisible();
    await expect(activeChannelButton(authenticatedPage)).toContainText(name);
    await expect(channelTitle(authenticatedPage, name)).toBeVisible();
  });

  test('CH-03: имя короче 3 или длиннее 20 символов не создаётся', async ({
    authenticatedPage,
  }) => {
    const shortName = 'ab';
    const longName = 'x'.repeat(21);

    await openAddChannelModal(authenticatedPage);
    await fillChannelName(authenticatedPage, shortName);
    await submitChannelForm(authenticatedPage);

    await expect(dialog(authenticatedPage)).toBeVisible();
    await expect(
      dialog(authenticatedPage).getByText(ru.modal.validation.range, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(channelButton(authenticatedPage, shortName)).toHaveCount(0);

    await fillChannelName(authenticatedPage, longName);
    await submitChannelForm(authenticatedPage);

    await expect(dialog(authenticatedPage)).toBeVisible();
    await expect(
      dialog(authenticatedPage).getByText(ru.modal.validation.range, {
        exact: true,
      }),
    ).toBeVisible();
    await expect(channelButton(authenticatedPage, longName)).toHaveCount(0);

    await cancelChannelForm(authenticatedPage);
    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(authenticatedPage.getByRole('alert')).toHaveCount(0);
  });

  test('CH-04: дубликат имени канала отклоняется', async ({
    page,
    request,
    user,
  }) => {
    const name = uniqueChannel('dup');
    await createChannelViaApi(request, user.token, name);
    await loginViaUi(page, user);
    await expect(channelButton(page, name)).toBeVisible();

    await createChannelViaUi(page, name);

    await expect(dialog(page)).toBeVisible();
    await expect(
      dialog(page).getByText(ru.modal.validation.notOneOf, { exact: true }),
    ).toBeVisible();
    await expect(channelButton(page, name)).toHaveCount(1);

    await cancelChannelForm(page);
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('CH-05: переименование канала обновляет список и заголовок', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const oldName = uniqueChannel('ren');
    const newName = uniqueChannel('new');
    await createChannelViaApi(request, user.token, oldName);
    await authenticatedPage.reload();
    await expect(channelButton(authenticatedPage, oldName)).toBeVisible();

    await renameChannelViaUi(authenticatedPage, oldName, newName);

    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(
      authenticatedPage.getByRole('alert'),
    ).toHaveText(ru.toastify.success.channel.rename);
    await expect(channelButton(authenticatedPage, oldName)).toHaveCount(0);
    await expect(channelButton(authenticatedPage, newName)).toBeVisible();
    await expect(channelTitle(authenticatedPage, newName)).toBeVisible();
    await expect(activeChannelButton(authenticatedPage)).toContainText(newName);
  });

  test('CH-06: удаление канала переключает на general', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const name = uniqueChannel('del');
    await createChannelViaApi(request, user.token, name);
    await authenticatedPage.reload();

    await channelButton(authenticatedPage, name).click();
    await expect(channelTitle(authenticatedPage, name)).toBeVisible();

    await removeChannelViaUi(authenticatedPage, name);

    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(
      authenticatedPage.getByRole('alert'),
    ).toHaveText(ru.toastify.success.channel.remove);
    await expect(channelButton(authenticatedPage, name)).toHaveCount(0);
    await expect(activeChannelButton(authenticatedPage)).toContainText(
      'general',
    );
    await expect(channelTitle(authenticatedPage, 'general')).toBeVisible();
  });

  test('CH-07: у general и random нет меню управления', async ({
    authenticatedPage,
  }) => {
    await expect(
      channelManageButton(authenticatedPage, 'general'),
    ).toHaveCount(0);
    await expect(
      channelManageButton(authenticatedPage, 'random'),
    ).toHaveCount(0);
  });

  test('CH-08: отмена модалки не создаёт и не переименовывает канал', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const existing = uniqueChannel('ext');
    const pending = uniqueChannel('canc');
    const renamed = uniqueChannel('cancrn');
    await createChannelViaApi(request, user.token, existing);
    await authenticatedPage.reload();
    await channelButton(authenticatedPage, existing).click();
    await expect(channelTitle(authenticatedPage, existing)).toBeVisible();

    await openAddChannelModal(authenticatedPage);
    await fillChannelName(authenticatedPage, pending);
    await cancelChannelForm(authenticatedPage);

    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(channelButton(authenticatedPage, pending)).toHaveCount(0);

    await openChannelMenu(authenticatedPage, existing);
    await clickChannelMenuAction(
      authenticatedPage,
      existing,
      ru.channels.renameButton,
    );
    await fillChannelName(authenticatedPage, renamed);
    await cancelChannelForm(authenticatedPage);

    await expect(dialog(authenticatedPage)).toBeHidden();
    await expect(channelButton(authenticatedPage, existing)).toBeVisible();
    await expect(channelButton(authenticatedPage, renamed)).toHaveCount(0);
    await expect(channelTitle(authenticatedPage, existing)).toBeVisible();
  });

  test('CH-09: удаление неактивного канала не меняет активный', async ({
    authenticatedPage,
    request,
    user,
  }) => {
    const activeName = uniqueChannel('keep');
    const inactiveName = uniqueChannel('drop');
    await createChannelViaApi(request, user.token, activeName);
    await createChannelViaApi(request, user.token, inactiveName);
    await authenticatedPage.reload();

    await channelButton(authenticatedPage, activeName).click();
    await expect(channelTitle(authenticatedPage, activeName)).toBeVisible();

    await removeChannelViaUi(authenticatedPage, inactiveName);

    await expect(channelButton(authenticatedPage, inactiveName)).toHaveCount(0);
    await expect(activeChannelButton(authenticatedPage)).toContainText(
      activeName,
    );
    await expect(channelTitle(authenticatedPage, activeName)).toBeVisible();
  });
});
