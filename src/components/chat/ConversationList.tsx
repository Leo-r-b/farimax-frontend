import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Search } from 'lucide-react';
import { useChatStore, type Conversation } from '../../lib/chatStore';
import { SECTOR_LABELS, SECTOR_ICONS, type SectorId } from '../../lib/authStore';
import { api } from '../../lib/api';
import { ConversationItem } from './ConversationItem';

export function ConversationList() {
  const conversations = useChatStore((s) => s.conversations);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);
  const createConversation = useChatStore((s) => s.createConversation);
  const loadMessages = useChatStore((s) => s.loadMessages);
  const [availableUsers, setAvailableUsers] = React.useState<{username: string; sectorId: string; label: string}[]>([]);
  const [showNew, setShowNew] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [selectedUsers, setSelectedUsers] = React.useState<string[]>([]);

  // Fetch available users from server when opening new conversation
  React.useEffect(() => {
    if (showNew && availableUsers.length === 0) {
      api.get('/auth/users').then((res: any) => {
        const users = (res.data || res).filter(
          (c: any) => c.sector_id !== 'admin-database' && c.sector_id !== 'alertas'
        ).map((c: any) => ({
          username: c.username,
          sectorId: c.sector_id,
          label: c.label || SECTOR_LABELS[c.sector_id as SectorId] || c.sector_id,
        }));
        setAvailableUsers(users);
      }).catch(() => {});
    }
  }, [showNew]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredConversations = conversations.filter((c) => {
    if (!search) return true;
    const title = c.title || c.participants.map((p) => p.userId).join(', ');
    return title.toLowerCase().includes(search.toLowerCase());
  });

  const handleSelectConversation = async (conv: Conversation) => {
    setActiveConversation(conv.id);
    await loadMessages(conv.id);
  };

  const handleCreateConversation = async () => {
    if (selectedUsers.length === 0) return;
    const type = selectedUsers.length === 1 ? 'direct' : 'group';
    const conv = await createConversation(selectedUsers, type);
    setActiveConversation(conv.id);
    await loadMessages(conv.id);
    setShowNew(false);
    setSelectedUsers([]);
  };

  const toggleUser = (username: string) => {
    setSelectedUsers((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]
    );
  };

  return (
    <div className="flex h-full flex-col">
      {/* Search bar */}
      <div className="border-b border-[#e8ece8] px-4 py-3">
        <div className="flex items-center gap-2 rounded-xl bg-[#f4f6f4] border border-[#d0dcd0] px-3 py-2">
          <Search className="h-4 w-4 text-[#9ab09a]" />
          <input
            type="text"
            placeholder="Buscar conversa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none"
          />
          <button
            onClick={() => setShowNew(!showNew)}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2d5a27] text-white hover:bg-[#3a7231] transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* New conversation panel */}
      <AnimatePresence>
        {showNew && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-[#e8ece8]"
          >
            <div className="p-4 bg-[#f8faf8]">
              <p className="text-xs font-semibold text-[#3d5c3d] uppercase tracking-wider mb-2">Nova conversa</p>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {availableUsers.map((cred) => {
                  const icon = SECTOR_ICONS[cred.sectorId as SectorId] || '👤';
                  const label = SECTOR_LABELS[cred.sectorId as SectorId] || cred.sectorId;
                  const selected = selectedUsers.includes(cred.username);
                  return (
                    <button
                      key={cred.username}
                      onClick={() => toggleUser(cred.username)}
                      className={`w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                        selected ? 'bg-[#2d5a27]/10 border border-[#2d5a27]/30' : 'hover:bg-[#e8f2e8]'
                      }`}
                    >
                      <span className="text-base">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#1a2e1a] truncate">{cred.label || cred.username}</p>
                        <p className="text-[10px] text-[#6b8a6b]">{label}</p>
                      </div>
                      {selected && (
                        <div className="h-4 w-4 rounded-full bg-[#2d5a27] flex items-center justify-center">
                          <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedUsers.length > 0 && (
                <button
                  onClick={handleCreateConversation}
                  className="mt-3 w-full rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-2 text-sm font-bold text-white transition-colors"
                >
                  Iniciar conversa {selectedUsers.length === 1 ? '' : `(${selectedUsers.length})`}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[#9ab09a]">
            <svg className="h-10 w-10 mb-2 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <p className="text-sm">Nenhuma conversa ainda</p>
            <p className="text-xs mt-1">Clique em + para iniciar uma conversa</p>
          </div>
        ) : (
          filteredConversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conversation={conv}
              onClick={() => handleSelectConversation(conv)}
            />
          ))
        )}
      </div>
    </div>
  );
}
