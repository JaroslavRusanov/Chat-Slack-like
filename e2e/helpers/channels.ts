import type { Page } from '@playwright/test';
import {
  addChannelButton,
  channelManageButton,
  channelMenuItem,
  dialog,
  dialogButton,
  modalInput,
} from './selects';
import { texts } from './texts';

const ru = texts.ru;

export const openAddChannelModal = async (page: Page): Promise<void> => {
  await addChannelButton(page).click();
};

export const fillChannelName = async (page: Page, name: string): Promise<void> => {
  await modalInput(page).fill(name);
};

export const submitChannelForm = async (page: Page): Promise<void> => {
  await dialogButton(page, ru.modal.add.sendButton).click();
};

export const cancelChannelForm = async (page: Page): Promise<void> => {
  await dialogButton(page, ru.modal.add.cancelButton).click();
};

export const createChannelViaUi = async (
  page: Page,
  name: string,
): Promise<void> => {
  await openAddChannelModal(page);
  await fillChannelName(page, name);
  await submitChannelForm(page);
};

export const openChannelMenu = async (
  page: Page,
  channelName: string,
): Promise<void> => {
  await channelManageButton(page, channelName).click();
};

export const clickChannelMenuAction = async (
  page: Page,
  channelName: string,
  actionName: string,
): Promise<void> => {
  await channelMenuItem(page, channelName, actionName).click();
};

export const renameChannelViaUi = async (
  page: Page,
  oldName: string,
  newName: string,
): Promise<void> => {
  await openChannelMenu(page, oldName);
  await clickChannelMenuAction(page, oldName, ru.channels.renameButton);
  await fillChannelName(page, newName);
  await dialogButton(page, ru.modal.rename.sendButton).click();
};

export const removeChannelViaUi = async (
  page: Page,
  channelName: string,
): Promise<void> => {
  await openChannelMenu(page, channelName);
  await clickChannelMenuAction(page, channelName, ru.channels.removeButton);
  await dialogButton(page, ru.modal.remove.removeButton).click();
};
