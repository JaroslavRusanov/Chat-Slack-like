import type { ThunkAction, UnknownAction } from '@reduxjs/toolkit';
import defaultChannel from '../utils/defaultChannel';
import type { RootState } from './index';
import type { Channel } from './types';
import { channelsSelectors, removeChannel } from './Slices/channels';
import { activeChannelSelector, setActiveChannel } from './Slices/activeChannel';

const findGeneralChannel = (state: RootState): Channel | undefined =>
  channelsSelectors
    .selectAll(state)
    .find((channel) => channel.name === 'general');

export const removeChannelAndSelectFallback = (
  id: string,
): ThunkAction<void, RootState, unknown, UnknownAction> => (dispatch, getState) => {
  dispatch(removeChannel(id));

  const state = getState();

  if (activeChannelSelector(state).id !== id) return;

  dispatch(setActiveChannel(findGeneralChannel(state) ?? defaultChannel));
};
