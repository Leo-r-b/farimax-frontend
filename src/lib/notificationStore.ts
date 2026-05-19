import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fetchNotifications, markNotificationRead, markAllNotificationsRead } from './api';

export type NotificationType = 'truck_arrived' | 'truck_called' | 'analysis_ready' | 'status_changed' | 'weight_complete' | 'ticket_generated' | 'return_to_scale' | 'timer_expired' | 'temp_in_range' | 'ph_alert';

export interface Notification {
  id: string;
  type: NotificationType;
  sector: string;
  title: string;
  message: string;
  lotId?: string;
  changedBy?: string;
  timestamp: string;
  read: boolean;
}

interface NotificationState {
  notifications: Notification[];
  soundEnabled: boolean;
  volume: number;
  // Sector-specific sound toggles
  sectorSounds: Record<string, boolean>;
  // Actions
  addNotification: (n: Omit<Notification, 'read'>) => void;
  markAsRead: (id: string) => void;
  markAsReadServer: (id: string) => void;
  markAllAsRead: () => void;
  markAllAsReadServer: (sector: string) => void;
  clearAll: () => void;
  removeNotification: (id: string) => void;
  setSoundEnabled: (v: boolean) => void;
  setVolume: (v: number) => void;
  toggleSectorSound: (sector: string) => void;
  syncFromServer: (sector: string) => void;
}

function hasId(notifications: Notification[], id: string): boolean {
  return notifications.some((n) => n.id === id);
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      soundEnabled: true,
      volume: 0.6,
      sectorSounds: {
        portaria: true,
        balanca: true,
        laboratorio: true,
        comercial: true,
        producao: true,
        pesagem_final: true,
        descanso: true,
        tridecanter: true,
        estoque: true,
        gerencia: true,
      },

      addNotification: (n) => {
        set((s) => {
          // Deduplicate by ID
          if (hasId(s.notifications, n.id)) return s;
          return {
            notifications: [{ ...n, read: false }, ...s.notifications].slice(0, 200),
          };
        });
      },

      markAsRead: (id) => {
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
      },

      markAsReadServer: async (id) => {
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
        try { await markNotificationRead(id); } catch (e) { console.error('[Notifications] Failed to mark read on server:', e); }
      },

      markAllAsRead: () => {
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        }));
      },

      markAllAsReadServer: async (sector) => {
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        }));
        try { await markAllNotificationsRead(sector); } catch (e) { console.error('[Notifications] Failed to mark all read on server:', e); }
      },

      clearAll: () => set({ notifications: [] }),

      removeNotification: (id) => {
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        }));
      },

      setSoundEnabled: (v) => set({ soundEnabled: v }),
      setVolume: (v) => set({ volume: v }),
      toggleSectorSound: (sector) => {
        set((s) => ({
          sectorSounds: { ...s.sectorSounds, [sector]: !s.sectorSounds[sector] },
        }));
      },

      syncFromServer: async (sector) => {
        try {
          const serverNotifications = await fetchNotifications(sector, 100, 0);
          set((s) => {
            const localIds = new Set(s.notifications.map((n) => n.id));
            const newFromServer = serverNotifications
              .filter((sn: any) => !localIds.has(sn.id))
              .map((sn: any) => ({
                id: sn.id,
                type: sn.type,
                sector: sn.sector,
                title: sn.title,
                message: sn.message,
                lotId: sn.lot_id || sn.lotId,
                changedBy: sn.changed_by || sn.changedBy,
                timestamp: sn.created_at || sn.timestamp,
                read: !!sn.read,
              }));
            return {
              notifications: [...newFromServer, ...s.notifications].slice(0, 200),
            };
          });
        } catch (e) {
          console.error('[Notifications] Failed to sync from server:', e);
        }
      },
    }),
    { name: 'farimax-notifications' }
  )
);

// Selector for unread count — reactive
export const useUnreadCount = () => useNotificationStore((s) => s.notifications.filter((n) => !n.read).length);