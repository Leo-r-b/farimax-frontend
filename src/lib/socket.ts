import { io, Socket } from 'socket.io-client';
import type { Lote, Reator, Analiselab, Laudo, TanquePulmao, ProcessoLog, ProducaoData } from '../types';
import type { NotificationType } from './notificationStore';
import { useSessionStore } from './authStore';

// Dynamic Socket URL — works with localhost, LAN IPs, tunnels, and production
// Priority: VITE_SOCKET_URL env var → same-origin proxy for localhost → direct connection for LAN
function getSocketUrl(): string {
  // 1. Explicit env var (for production on Vercel, tunnels, etc.)
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  // 2. On localhost:3000, the Vite dev proxy handles /socket.io
  const { hostname } = window.location;
  if (window.location.port === '3000' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
    return ''; // same-origin → Vite proxy handles it
  }
  // 3. LAN/remote access — connect directly to backend port 3001
  const { protocol } = window.location;
  return `${protocol}//${hostname}:3001`;
}

const SOCKET_URL = getSocketUrl();

let socket: Socket | null = null;

function createSocket(authToken?: string): Socket {
  const opts: any = {
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: authToken ? { token: authToken } : undefined,
  };
  if (!SOCKET_URL) {
    opts.path = '/socket.io';
  }
  const url = SOCKET_URL || undefined;
  const s = io(url, opts);

  s.on('connect', () => {
    console.log('[Socket] Connected:', s.id, '→', SOCKET_URL || 'same-origin (proxy)');
  });

  s.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
  });

  s.on('connect_error', (err) => {
    console.error('[Socket] Connection error:', err.message);
  });

  return s;
}

export function getSocket(): Socket {
  if (!socket) {
    const token = useSessionStore.getState().sessionToken;
    socket = createSocket(token || undefined);
    if (token) {
      socket.connect();
    }
  }
  return socket;
}

/** Reconnect socket with current session token (call after login or session restore). */
export function reconnectSocket() {
  const token = useSessionStore.getState().sessionToken;
  if (!token) {
    if (socket) socket.disconnect();
    return;
  }
  if (!socket) {
    getSocket();
    return;
  }
  socket.auth = { token };
  if (socket.connected) {
    socket.disconnect().connect();
  } else {
    socket.connect();
  }
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

// ─── Data subscriptions ────────────────────────────────────────

export function onLotesUpdate(callback: (data: Lote[]) => void) {
  const s = getSocket();
  s.on('lotes:updated', callback);
  return () => s.off('lotes:updated', callback);
}

export function onReatoresUpdate(callback: (data: Reator[]) => void) {
  const s = getSocket();
  s.on('reatores:updated', callback);
  return () => s.off('reatores:updated', callback);
}

export function onAnalisesUpdate(callback: (data: Analiselab[]) => void) {
  const s = getSocket();
  s.on('analises:updated', callback);
  return () => s.off('analises:updated', callback);
}

export function onLaudosUpdate(callback: (data: Laudo[]) => void) {
  const s = getSocket();
  s.on('laudos:updated', callback);
  return () => s.off('laudos:updated', callback);
}

export function onTanquePulmaoUpdate(callback: (data: TanquePulmao[]) => void) {
  const s = getSocket();
  s.on('tanque_pulmao:updated', callback);
  return () => s.off('tanque_pulmao:updated', callback);
}

export function onProcessoLogUpdate(callback: (data: ProcessoLog[]) => void) {
  const s = getSocket();
  s.on('processo_log:updated', callback);
  return () => s.off('processo_log:updated', callback);
}

// ─── Sector rooms ──────────────────────────────────────────────

export function joinSectorRoom(sectorId: string) {
  const s = getSocket();
  s.emit('join:sector', sectorId);
  console.log('[Socket] Joined sector room:', sectorId);
}

export function leaveSectorRoom(sectorId: string) {
  const s = getSocket();
  s.emit('leave:sector', sectorId);
}

// ─── Notification subscriptions ─────────────────────────────────

export interface ServerNotification {
  id: string;
  type: NotificationType;
  sector: string;
  title: string;
  message: string;
  lotId?: string;
  changedBy?: string;
  timestamp: string;
}

export function onNotification(callback: (event: ServerNotification) => void) {
  const s = getSocket();
  s.on('notification', callback);
  return () => s.off('notification', callback);
}

export function onNotificationBroadcast(callback: (event: ServerNotification) => void) {
  const s = getSocket();
  s.on('notification:broadcast', callback);
  return () => s.off('notification:broadcast', callback);
}

// ─── Production batch subscriptions ──────────────────────────────────

export function onProducaoUpdate(callback: (data: ProducaoData) => void) {
  const s = getSocket();
  s.on('producao:updated', callback);
  return () => s.off('producao:updated', callback);
}
