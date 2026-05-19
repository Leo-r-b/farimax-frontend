import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useChatStore } from '../../lib/chatStore';
import { ConversationList } from './ConversationList';
import { ConversationView } from './ConversationView';

interface Props {
  onClose: () => void;
}

export function ChatWindow({ onClose }: Props) {
  const activeId = useChatStore((s) => s.activeConversationId);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="fixed bottom-24 right-6 z-50 flex h-[560px] w-[380px] flex-col overflow-hidden rounded-2xl border border-[#d4dbd4] bg-white shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#e8ece8] bg-[#2d5a27] px-4 py-3">
        {activeId && (
          <button onClick={() => setActiveConversation(null)} className="text-white/80 hover:text-white transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-white" />
          <h3 className="text-sm font-bold text-white">
            {activeId ? 'Conversa' : 'Chat Interno'}
          </h3>
        </div>
        <button onClick={onClose} className="ml-auto text-white/80 hover:text-white transition-colors">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeId ? (
            <ConversationView key={activeId} conversationId={activeId} />
          ) : (
            <ConversationList key="list" />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function X({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}