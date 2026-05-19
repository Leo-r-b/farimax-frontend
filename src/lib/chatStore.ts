import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, uploadChatMediaMultipart } from './api';
import { getSocket } from './socket';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface Conversation {
  id: string;
  type: 'direct' | 'group' | 'sector';
  sectorId?: string;
  title: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
  participants: Participant[];
  lastMessage: LastMessage | null;
  unreadCount: number;
}

export interface Participant {
  id: string;
  userId: string;
  role: 'admin' | 'member';
  lastReadAt: string;
}

export interface LastMessage {
  id: string;
  senderId: string;
  type: string;
  text: string;
  mediaUrl?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  clientMessageId?: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'file';
  text: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaSize?: number;
  mediaDuration?: number;
  mediaWidth?: number;
  mediaHeight?: number;
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
  createdAt: string;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  fileName: string;
  originalName: string;
  fileUrl: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  thumbnailUrl?: string;
}

interface ChatState {
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  activeConversationId: string | null;
  typingUsers: Record<string, string[]>;
  totalUnread: number;

  // Actions
  loadConversations: () => Promise<void>;
  loadMessages: (conversationId: string, before?: string) => Promise<void>;
  sendMessage: (conversationId: string, text: string) => Promise<void>;
  sendMediaMessage: (conversationId: string, file: File, text?: string) => Promise<void>;
  createConversation: (participantIds: string[], type?: 'direct' | 'group', title?: string) => Promise<Conversation>;
  markAsRead: (conversationId: string) => Promise<void>;
  setActiveConversation: (id: string | null) => void;
  onNewMessage: (message: Message) => void;
  onMessageRead: (data: { conversationId?: string; messageId?: string; userId: string }) => void;
  onTyping: (data: { conversationId: string; userId: string }) => void;
  clearAll: () => void;
}

// ─── Helper: get current username from session ──────────────────────────────────

function getCurrentUsername(): string {
  try {
    const raw = sessionStorage.getItem('farimax-session');
    if (raw) {
      const parsed = JSON.parse(raw);
      const state = parsed?.state || parsed;
      return state?.username || '';
    }
  } catch {}
  return '';
}

// ─── Store ────────────────────────────────────────────────────────────────────────

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      messages: {},
      activeConversationId: null,
      typingUsers: {},
      totalUnread: 0,

      loadConversations: async () => {
        try {
          const { data } = await api.get('/chat/conversations');
          const totalUnread = data.reduce((sum: number, c: Conversation) => sum + c.unreadCount, 0);
          set({ conversations: data, totalUnread });
        } catch (e) {
          console.error('[ChatStore] loadConversations error:', e);
        }
      },

      loadMessages: async (conversationId: string, before?: string) => {
        try {
          const params: any = { limit: 50 };
          if (before) params.before = before;
          const { data } = await api.get(`/chat/conversations/${conversationId}/messages`, { params });
          set((state) => ({
            messages: {
              ...state.messages,
              [conversationId]: before
                ? [...(data as Message[]), ...(state.messages[conversationId] || [])]
                : data as Message[],
            },
          }));
        } catch (e) {
          console.error('[ChatStore] loadMessages error:', e);
        }
      },

      sendMessage: async (conversationId: string, text: string) => {
        const clientMessageId = `cid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const username = getCurrentUsername();
        const tempId = `temp_${Date.now()}`;
        const tempMessage: Message = {
          id: tempId,
          conversationId,
          senderId: username,
          clientMessageId,
          type: 'text',
          text,
          status: 'sending',
          createdAt: new Date().toISOString(),
        };

        // Optimistically add message
        set((state) => ({
          messages: {
            ...state.messages,
            [conversationId]: [...(state.messages[conversationId] || []), tempMessage],
          },
        }));

        try {
          const { data } = await api.post(`/chat/conversations/${conversationId}/messages`, {
            text,
            clientMessageId,
          });
          // Replace temp message with real one
          set((state) => ({
            messages: {
              ...state.messages,
              [conversationId]: (state.messages[conversationId] || []).map((m) =>
                m.id === tempId ? { ...data, status: 'sent' } as Message : m
              ),
            },
          }));
        } catch (e) {
          // Mark as failed
          set((state) => ({
            messages: {
              ...state.messages,
              [conversationId]: (state.messages[conversationId] || []).map((m) =>
                m.id === tempId ? { ...m, status: 'failed' } : m
              ),
            },
          }));
        }
      },

      sendMediaMessage: async (conversationId: string, file: File, text?: string) => {
        const clientMessageId = `cid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const username = getCurrentUsername();
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        const isAudio = file.type.startsWith('audio/');
        const type: Message['type'] = isImage ? 'image' : isVideo ? 'video' : isAudio ? 'audio' : 'file';

        const blobUrl = URL.createObjectURL(file);
        const tempId = `temp_${Date.now()}`;
        const tempMessage: Message = {
          id: tempId,
          conversationId,
          senderId: username,
          clientMessageId,
          type,
          text: text || file.name,
          mediaUrl: blobUrl,
          mediaMimeType: file.type,
          mediaSize: file.size,
          status: 'sending',
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          messages: {
            ...state.messages,
            [conversationId]: [...(state.messages[conversationId] || []), tempMessage],
          },
        }));

        try {
          const data = await uploadChatMediaMultipart(conversationId, file, clientMessageId, text);

          // Revoke the blob URL
          URL.revokeObjectURL(blobUrl);

          // Replace temp message with real one
          set((state) => ({
            messages: {
              ...state.messages,
              [conversationId]: (state.messages[conversationId] || []).map((m) =>
                m.id === tempId ? { ...data, status: 'sent' } as Message : m
              ),
            },
          }));
        } catch (e) {
          URL.revokeObjectURL(blobUrl);
          set((state) => ({
            messages: {
              ...state.messages,
              [conversationId]: (state.messages[conversationId] || []).map((m) =>
                m.id === tempId ? { ...m, status: 'failed' } : m
              ),
            },
          }));
        }
      },

      createConversation: async (participantIds: string[], type = 'direct' as const, title = '') => {
        const { data } = await api.post('/chat/conversations', { participantIds, type, title });
        await get().loadConversations();
        return data as Conversation;
      },

      markAsRead: async (conversationId: string) => {
        try {
          await api.patch(`/chat/conversations/${conversationId}/read`);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.id === conversationId ? { ...c, unreadCount: 0 } : c
            ),
            totalUnread: Math.max(0, state.totalUnread - (state.conversations.find((c) => c.id === conversationId)?.unreadCount || 0)),
          }));
        } catch (e) {
          console.error('[ChatStore] markAsRead error:', e);
        }
      },

      setActiveConversation: (id: string | null) => {
        const prevId = get().activeConversationId;
        // Leave previous conversation room
        if (prevId && prevId !== id) {
          getSocket().emit('chat:leave', prevId);
        }
        set({ activeConversationId: id });
        if (id) {
          getSocket().emit('chat:join', id);
          get().markAsRead(id);
        }
      },

      onNewMessage: (message: Message) => {
        const { activeConversationId } = get();
        const username = getCurrentUsername();

        set((state) => {
          const existing = state.messages[message.conversationId] || [];

          // Deduplicate: check if message already exists by id or clientMessageId
          const isDuplicate = existing.some(
            (m) => m.id === message.id ||
            (message.clientMessageId && m.clientMessageId === message.clientMessageId)
          );

          if (isDuplicate) {
            // If this is a server confirmation of our optimistic message, replace it
            let replaced = false;
            const updated = existing.map((m) => {
              if (message.clientMessageId && m.clientMessageId === message.clientMessageId && m.id.startsWith('temp_')) {
                replaced = true;
                return { ...message, status: 'sent' } as Message;
              }
              if (m.id === message.id) {
                replaced = true;
                return message;
              }
              return m;
            });
            if (replaced) {
              return {
                messages: {
                  ...state.messages,
                  [message.conversationId]: updated,
                },
              };
            }
            // True duplicate, skip
            return state;
          }

          return {
            messages: {
              ...state.messages,
              [message.conversationId]: [...existing, message],
            },
          };
        });

        // Update conversation list
        get().loadConversations();

        // If message is for active conversation, mark as read
        if (message.conversationId === activeConversationId && message.senderId !== username) {
          get().markAsRead(message.conversationId);
        }
      },

      onMessageRead: (data: { conversationId?: string; messageId?: string; userId: string }) => {
        const username = getCurrentUsername();

        if (data.messageId) {
          // Single message read — only mark that specific message
          set((state) => {
            const convId = data.conversationId;
            if (!convId) return state;
            return {
              messages: {
                ...state.messages,
                [convId]: (state.messages[convId] || []).map((m) =>
                  m.id === data.messageId ? { ...m, status: 'read' as const } : m
                ),
              },
            };
          });
        } else if (data.conversationId) {
          // All messages in conversation read — only mark messages sent BY the current user
          set((state) => ({
            messages: {
              ...state.messages,
              [data.conversationId!]: (state.messages[data.conversationId!] || []).map((m) =>
                m.senderId === username ? { ...m, status: 'read' as const } : m
              ),
            },
          }));
        }
      },

      onTyping: (data: { conversationId: string; userId: string }) => {
        set((state) => {
          const current = state.typingUsers[data.conversationId] || [];
          if (!current.includes(data.userId)) {
            return {
              typingUsers: {
                ...state.typingUsers,
                [data.conversationId]: [...current, data.userId],
              },
            };
          }
          return state;
        });

        // Clear typing after 3 seconds
        setTimeout(() => {
          set((state) => ({
            typingUsers: {
              ...state.typingUsers,
              [data.conversationId]: (state.typingUsers[data.conversationId] || []).filter((u) => u !== data.userId),
            },
          }));
        }, 3000);
      },

      clearAll: () => {
        set({
          conversations: [],
          messages: {},
          activeConversationId: null,
          typingUsers: {},
          totalUnread: 0,
        });
      },
    }),
    {
      name: 'farimax-chat',
      storage: {
        getItem: (name) => {
          const str = sessionStorage.getItem(name);
          return str ? JSON.parse(str) : null;
        },
        setItem: (name, value) => {
          sessionStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: (name) => {
          sessionStorage.removeItem(name);
        },
      },
      partialize: (state) => ({
        activeConversationId: state.activeConversationId,
      } as ChatState),
    }
  )
);