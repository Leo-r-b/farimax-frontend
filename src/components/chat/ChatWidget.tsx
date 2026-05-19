import * as React from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useChatStore } from '../../lib/chatStore';
import { ChatWindow } from './ChatWindow';

export function ChatWidget() {
  const [open, setOpen] = React.useState(false);
  const totalUnread = useChatStore((s) => s.totalUnread);
  const loadConversations = useChatStore((s) => s.loadConversations);

  const handleToggle = () => {
    if (!open) {
      loadConversations();
    }
    setOpen(!open);
  };

  return (
    <>
      {open && (
        <ChatWindow onClose={() => setOpen(false)} />
      )}
      <button
        onClick={handleToggle}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2d5a27] text-white shadow-lg shadow-[#2d5a27]/30 transition-all hover:bg-[#3a7231] hover:scale-105 active:scale-95"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && totalUnread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>
    </>
  );
}