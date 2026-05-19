import * as React from 'react';
import { useChatStore } from '../../lib/chatStore';
import { useSessionStore, SECTOR_ICONS, SECTOR_LABELS, type SectorId } from '../../lib/authStore';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';

interface Props {
  conversationId: string;
}

export function ConversationView({ conversationId }: Props) {
  const messages = useChatStore((s) => s.messages[conversationId] || []);
  const conversations = useChatStore((s) => s.conversations);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const sendMediaMessage = useChatStore((s) => s.sendMediaMessage);
  const typingUsers = useChatStore((s) => s.typingUsers[conversationId] || []);
  const currentUsername = useSessionStore((s) => s.username) || '';
  const loadMessages = useChatStore((s) => s.loadMessages);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);

  const conversation = conversations.find((c) => c.id === conversationId);

  // Build conversation title
  const convTitle = React.useMemo(() => {
    if (!conversation) return 'Conversa';
    if (conversation.title) return conversation.title;
    const otherParticipants = conversation.participants.filter(
      (p) => p.userId !== currentUsername
    );
    return otherParticipants
      .map((p) => {
        if (SECTOR_LABELS[p.userId as SectorId]) return SECTOR_LABELS[p.userId as SectorId];
        return p.userId;
      })
      .join(', ');
  }, [conversation, currentUsername]);

  // Scroll to bottom when messages change
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Load more messages on scroll to top
  const handleScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop === 0 && messages.length > 0) {
      setLoadingMore(true);
      loadMessages(conversationId, messages[0]?.createdAt).finally(() => setLoadingMore(false));
    }
  }, [conversationId, messages, loadMessages]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#e8ece8] px-4 py-3 bg-[#f8faf8]">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2d5a27]/10 text-base">
          {conversation?.type === 'sector' ? '🏭' :
           conversation?.type === 'group' ? '👥' : (() => {
            const otherP = conversation?.participants.find((p) => p.userId !== currentUsername);
            return SECTOR_ICONS[otherP?.userId as SectorId] || '👤';
          })()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-[#1a2e1a] truncate">{convTitle}</p>
          {typingUsers.length > 0 && (
            <TypingIndicator userIds={typingUsers} />
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 bg-[#f0f2f0]" onScroll={handleScroll}>
        {loadingMore && (
          <div className="flex justify-center py-2">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#9ab09a] border-t-[#2d5a27]" />
          </div>
        )}
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isOwn={msg.senderId === currentUsername}
            senderLabel={
              SECTOR_LABELS[msg.senderId as SectorId] || msg.senderId
            }
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <MessageInput
        conversationId={conversationId}
        onSend={(text) => sendMessage(conversationId, text)}
        onSendMedia={(file) => sendMediaMessage(conversationId, file)}
      />
    </div>
  );
}