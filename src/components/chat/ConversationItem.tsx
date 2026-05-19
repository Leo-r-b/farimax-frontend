import { useSessionStore, SECTOR_LABELS, SECTOR_ICONS, type SectorId } from '../../lib/authStore';
import type { Conversation } from '../../lib/chatStore';

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

function getUserLabel(userId: string): string {
  if (SECTOR_LABELS[userId as SectorId]) return SECTOR_LABELS[userId as SectorId];
  return userId;
}

function getUserIcon(userId: string): string {
  if (SECTOR_ICONS[userId as SectorId]) return SECTOR_ICONS[userId as SectorId];
  return '👤';
}

interface Props {
  conversation: Conversation;
  onClick: () => void;
}

export function ConversationItem({ conversation, onClick }: Props) {
  const currentUsername = useSessionStore((s) => s.username) || '';

  const isSector = conversation.type === 'sector';
  const otherParticipants = conversation.participants.filter(
    (p) => p.userId !== currentUsername
  );

  const displayName = isSector
    ? conversation.title
    : (conversation.title || otherParticipants.map((p) => getUserLabel(p.userId)).join(', '));

  const displayIcon = isSector
    ? '🏭'
    : (otherParticipants.length === 1
      ? getUserIcon(otherParticipants[0]?.userId || '')
      : '👥');

  const lastMsg = conversation.lastMessage;
  const lastMsgText = lastMsg
    ? lastMsg.type === 'text'
      ? lastMsg.text.length > 40 ? lastMsg.text.slice(0, 40) + '...' : lastMsg.text
      : lastMsg.type === 'image' ? '📷 Imagem'
      : lastMsg.type === 'audio' ? '🎵 Áudio'
      : lastMsg.type === 'video' ? '🎥 Vídeo'
      : '📎 Arquivo'
    : 'Nenhuma mensagem';

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#f4f6f4] transition-colors border-b border-[#f0f2f0] text-left"
    >
      <div className={`flex h-10 w-10 items-center justify-center rounded-full text-base flex-shrink-0 ${
        isSector
          ? 'bg-[#2d5a27]/10 border border-[#2d5a27]/20'
          : 'bg-[#e8f2e8] border border-[#d4e8d4]'
      }`}>
        {displayIcon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[#1a2e1a] truncate">{displayName}</p>
          {lastMsg && (
            <span className="text-[10px] text-[#9ab09a] ml-2 flex-shrink-0">{timeAgo(lastMsg.createdAt)}</span>
          )}
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-xs text-[#6b8a6b] truncate">{lastMsgText}</p>
          {conversation.unreadCount > 0 && (
            <span className="ml-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#2d5a27] px-1 text-[10px] font-bold text-white flex-shrink-0">
              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}