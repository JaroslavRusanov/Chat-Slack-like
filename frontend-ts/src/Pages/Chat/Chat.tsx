import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Spinner } from 'react-bootstrap';

import useAuth from '../../auth/hook';
import { activeChannelSelector, setActiveChannel } from '../../store/Slices/activeChannel';
import { channelsSelectors, setChannels } from '../../store/Slices/channels';
import { messagesSelectors, setMessages } from '../../store/Slices/messages';
import { useGetChannelsQuery, useGetMessagesQuery } from '../../store/api';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import defaultChannel from '../../utils/defaultChannel';
import type { Channel } from '../../store/types';

import Channels from '../../components/Channels/Channels';
import ChatBox from '../../components/ChatBox/ChatBox';
import ChannelButtonSVG from '../../assets/ChannelButtonSVG';
import getModal from '../../components/modals';
import type { ModalState, ModalType, ValidationState } from '../../components/modals/types';

// auth guard: RTK Query error shape ({ status: 401, ... })
const isUnauthorized = (err: unknown): boolean =>
  typeof err === 'object' && err !== null && 'status' in err && err.status === 401;

const Chat = () => {
  const dispatch = useAppDispatch();
  const activeChannel = useAppSelector(activeChannelSelector);
  const { t } = useTranslation();
  const { logOut } = useAuth();

  const {
    data: channelsData,
    isLoading: channelsLoading,
    error: channelsError,
  } = useGetChannelsQuery();

  const {
    data: messagesData,
    isLoading: messagesLoading,
    error: messagesError,
  } = useGetMessagesQuery();

  // auth guard
  useEffect(() => {
    if (isUnauthorized(channelsError) || isUnauthorized(messagesError)) {
      logOut();
    }
  }, [channelsError, messagesError, logOut]);

  // Слайсы — источник истины: сюда же приходят realtime-события из socket.
  useEffect(() => {
    if (channelsData) {
      dispatch(setChannels(channelsData));
    }
  }, [channelsData, dispatch]);

  useEffect(() => {
    if (messagesData) {
      dispatch(setMessages(messagesData));
    }
  }, [messagesData, dispatch]);

  const channels = useAppSelector(channelsSelectors.selectAll);
  const messages = useAppSelector(messagesSelectors.selectAll);

  // defaultChannel — только начальный fallback. Когда каналы загружены,
  // синхронизируем активный канал с реальным general из состояния.
  useEffect(() => {
    if (channels.length === 0 || activeChannel.id !== defaultChannel.id) return;

    const general = channels.find((channel) => channel.name === 'general');

    if (general && general.id !== activeChannel.id) {
      dispatch(setActiveChannel(general));
    }
  }, [channels, activeChannel, dispatch]);

  const [modalType, setModalType] = useState<ModalState>({ type: null, currentChannel: null });
  const [errorValidation, setErrorValidation] = useState<ValidationState>({ isInvalid: false, error: '' });

  const handleChannelClick = (channel: Channel) => {
    dispatch(setActiveChannel(channel));
  };

  const handleModal = (type: ModalType, currentChannel: Channel | null = null) => {
    setModalType({ type, currentChannel });
  };

  const closeModal = () => {
    setModalType((prev) => ({ ...prev, type: null }));
  };

  if (channelsLoading || messagesLoading) {
    return (
      <Spinner
        animation="border"
        variant="primary"
        className="position-fixed top-50 start-50"
      />
    );
  }

  const ActiveModal = modalType.type ? getModal(modalType.type) : null;

  return (
    <div className="container h-100 my-4 overflow-hidden rounded shadow">
      <div className="row h-100 bg-white flex-md-row">
        <div className="col-4 col-md-2 border-end px-0 bg-light d-flex flex-column h-100">
          <div className="d-flex justify-content-between align-items-center p-4">
            <b>{t('chatPage.header')}</b>
            <button
              type="button"
              className="p-0 text-primary btn"
              onClick={() => handleModal('adding')}
            >
              <ChannelButtonSVG />
              <span className="visually-hidden">+</span>
            </button>
          </div>

          <Channels
            channels={channels ?? []}
            activeChannel={activeChannel}
            onChannelClick={handleChannelClick}
            onOpenModal={handleModal}
          />
        </div>

        <ChatBox
          messages={messages ?? []}
          activeChannel={activeChannel}
        />

        {ActiveModal && (
          <ActiveModal
            modalType={modalType}
            closeModal={closeModal}
            activeChannnelClick={handleChannelClick}
            errorValidation={errorValidation}
            setErrorValidation={setErrorValidation}
          />
        )}
      </div>
    </div>
  );
};

export default Chat;
