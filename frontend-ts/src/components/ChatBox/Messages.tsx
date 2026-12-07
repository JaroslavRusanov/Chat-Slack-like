import filter from '../../utils/profanity';
import { useEffect, useRef, useMemo } from 'react';
import type { Channel, Message } from '../../store/types';

interface MessagesProps {
  messages: Message[];
  activeChannel: Channel;
}

const Messages = ({ messages, activeChannel }: MessagesProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesBoxRef = useRef<HTMLDivElement>(null);
  const shouldScrollToBottom = useRef(true);
  const activeChannelID = activeChannel?.id;

  const filteredMessages = useMemo(() => {
    return messages?.filter(m => m.channelID === activeChannelID) || [];
  }, [messages, activeChannelID]);

  // при открытии канала всегда показываем последние сообщения
  useEffect(() => {
    shouldScrollToBottom.current = true;
    scrollRef.current?.scrollIntoView({ block: 'end' });
  }, [activeChannelID]);

  // новые сообщения докручиваем только если пользователь и так внизу
  useEffect(() => {
    if (shouldScrollToBottom.current) {
      scrollRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [filteredMessages]);

  const handleScroll = () => {
    const box = messagesBoxRef.current;
    if (!box) return;
    const distanceToBottom = box.scrollHeight - box.scrollTop - box.clientHeight;
    shouldScrollToBottom.current = distanceToBottom < 24;
  };

  return (
    <div
      ref={messagesBoxRef}
      id="messages-box"
      className="chat-messages overflow-auto px-5"
      onScroll={handleScroll}
    >
      {filteredMessages.map((message) => (
        <div key={message.id} className="text-break mb-2">
          <b>{message.username}</b>
          {`: ${filter.clean(message.body)}`}
        </div>
      ))}
      <div ref={scrollRef} />
    </div>
  );
};

export default Messages;
