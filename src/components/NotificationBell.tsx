import * as React from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useNotificationStore, type Notification } from '../lib/notificationStore';
import { useSessionStore } from '../lib/authStore';
import { MODULE_COLORS, STATION_LABELS } from '../lib/theme';
import { SECTOR_ICONS } from '../lib/authStore';

const TYPE_ICONS: Record<string, string> = {
  truck_arrived: '🚛',
  truck_called: '⚖️',
  analysis_ready: '🧪',
  status_changed: '🔄',
  weight_complete: '⚖️',
  ticket_generated: '🎫',
  return_to_scale: '⚖️',
  timer_expired: '⏱️',
  temp_in_range: '🌡️',
  ph_alert: '🧪',
};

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

export function NotificationBell() {
  const { notifications, markAsReadServer, markAllAsReadServer, clearAll, removeNotification } = useNotificationStore();
  const { sectorId: loggedInSector } = useSessionStore();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  const unread = notifications.filter((n) => !n.read);
  const unreadCount = unread.length;

  // Close on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#e8f2e8] transition-all shadow-sm"
      >
        <Bell className="h-[18px] w-[18px] text-[#3d5c3d]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-[380px] max-h-[520px] flex flex-col rounded-2xl border border-[#d4dbd4] bg-white shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8ece8] bg-[#f8faf8] flex-shrink-0">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#2d5a27]" />
              <span className="text-sm font-bold text-[#1a2e1a]">Notificações</span>
              {unreadCount > 0 && (
                <span className="flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button onClick={() => markAllAsReadServer(loggedInSector || 'all')} title="Marcar todas como lidas"
                  className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[#e8f2e8] transition-colors">
                  <CheckCheck className="h-4 w-4 text-[#4a8a42]" />
                </button>
              )}
              {notifications.length > 0 && (
                <button onClick={clearAll} title="Limpar todas"
                  className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-red-50 transition-colors">
                  <Trash2 className="h-4 w-4 text-red-400" />
                </button>
              )}
            </div>
          </div>

          {/* Notification list */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#9ab09a]">
                <Bell className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">Nenhuma notificação</p>
              </div>
            ) : (
              notifications.slice(0, 50).map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onRead={() => markAsReadServer(n.id)}
                  onRemove={() => removeNotification(n.id)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification, onRead, onRemove }: { notification: Notification; onRead: () => void; onRemove: () => void }) {
  const colors = MODULE_COLORS[notification.sector] || MODULE_COLORS['control-tower'];
  const sectorLabel = STATION_LABELS[notification.sector] || notification.sector;
  const sectorIcon = SECTOR_ICONS[notification.sector as keyof typeof SECTOR_ICONS] || '📌';
  const typeIcon = TYPE_ICONS[notification.type] || '🔔';

  return (
    <div
      className={`group flex gap-3 px-4 py-3 border-b border-[#f0f2f0] hover:bg-[#f8faf8] cursor-pointer transition-colors ${!notification.read ? 'bg-[#f0faf0]' : ''}`}
      onClick={onRead}
    >
      {/* Icon */}
      <div
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-base"
        style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
      >
        {typeIcon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          {!notification.read && (
            <span className="h-2 w-2 rounded-full bg-[#4a8a42] flex-shrink-0" />
          )}
          <span className="text-xs font-semibold text-[#1a2e1a] truncate">{notification.title}</span>
        </div>
        <p className="text-[11px] text-[#6b8a6b] leading-snug line-clamp-2">{notification.message}</p>
        <div className="flex items-center gap-2 mt-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none"
            style={{ background: colors.bg, color: colors.color, border: `1px solid ${colors.border}` }}
          >
            {sectorIcon} {sectorLabel}
          </span>
          <span className="text-[10px] text-[#9ab09a]">{timeAgo(notification.timestamp)}</span>
        </div>
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 transition-all"
      >
        <Trash2 className="h-3.5 w-3.5 text-red-300" />
      </button>
    </div>
  );
}