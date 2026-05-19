import { describe, test, expect, beforeEach, vi } from 'vitest';

// Mock the API module before importing the store
vi.mock('../../lib/api', () => ({
  fetchNotifications: vi.fn().mockResolvedValue([]),
  markNotificationRead: vi.fn().mockResolvedValue(undefined),
  markAllNotificationsRead: vi.fn().mockResolvedValue(undefined),
}));

import { useNotificationStore } from '../../lib/notificationStore';

describe('useNotificationStore', () => {
  beforeEach(() => {
    useNotificationStore.getState().clearAll();
    useNotificationStore.setState({ soundEnabled: true, volume: 0.6 });
  });

  const makeNotification = (id: string, overrides = {}) => ({
    id,
    type: 'truck_arrived' as const,
    sector: 'portaria',
    title: 'Caminhão Registrado',
    message: 'Novo caminhão entrou',
    timestamp: new Date().toISOString(),
    ...overrides,
  });

  test('addNotification adiciona notificação', () => {
    const n = makeNotification('n1');
    useNotificationStore.getState().addNotification(n);

    const state = useNotificationStore.getState();
    expect(state.notifications).toHaveLength(1);
    expect(state.notifications[0].id).toBe('n1');
    expect(state.notifications[0].read).toBe(false);
  });

  test('addNotification faz dedup por id', () => {
    const n = makeNotification('n1');
    useNotificationStore.getState().addNotification(n);
    useNotificationStore.getState().addNotification(n);

    expect(useNotificationStore.getState().notifications).toHaveLength(1);
  });

  test('addNotification permite múltiplas notificações com ids diferentes', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    useNotificationStore.getState().addNotification(makeNotification('n2'));

    expect(useNotificationStore.getState().notifications).toHaveLength(2);
  });

  test('addNotification limita a 200 notificações', () => {
    for (let i = 0; i < 210; i++) {
      useNotificationStore.getState().addNotification(makeNotification(`n-${i}`));
    }

    const notifications = useNotificationStore.getState().notifications;
    expect(notifications.length).toBe(200);
    // Most recent first
    expect(notifications[0].id).toBe('n-209');
  });

  test('addNotification adiciona no início (mais recente primeiro)', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1', { title: 'Primeira' }));
    useNotificationStore.getState().addNotification(makeNotification('n2', { title: 'Segunda' }));

    const notifications = useNotificationStore.getState().notifications;
    expect(notifications[0].title).toBe('Segunda');
    expect(notifications[1].title).toBe('Primeira');
  });

  test('markAsRead marca notificação como lida', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    expect(useNotificationStore.getState().notifications[0].read).toBe(false);

    useNotificationStore.getState().markAsRead('n1');
    expect(useNotificationStore.getState().notifications[0].read).toBe(true);
  });

  test('markAsRead não afeta outras notificações', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    useNotificationStore.getState().addNotification(makeNotification('n2'));

    useNotificationStore.getState().markAsRead('n1');

    const state = useNotificationStore.getState();
    const n1 = state.notifications.find(n => n.id === 'n1');
    const n2 = state.notifications.find(n => n.id === 'n2');
    expect(n1?.read).toBe(true);
    expect(n2?.read).toBe(false);
  });

  test('markAllAsRead marca todas como lidas', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    useNotificationStore.getState().addNotification(makeNotification('n2'));

    useNotificationStore.getState().markAllAsRead();

    const state = useNotificationStore.getState();
    expect(state.notifications.every(n => n.read)).toBe(true);
  });

  test('clearAll remove todas as notificações', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    useNotificationStore.getState().addNotification(makeNotification('n2'));

    useNotificationStore.getState().clearAll();

    expect(useNotificationStore.getState().notifications).toEqual([]);
  });

  test('removeNotification remove notificação específica', () => {
    useNotificationStore.getState().addNotification(makeNotification('n1'));
    useNotificationStore.getState().addNotification(makeNotification('n2'));

    useNotificationStore.getState().removeNotification('n1');

    const state = useNotificationStore.getState();
    expect(state.notifications).toHaveLength(1);
    expect(state.notifications[0].id).toBe('n2');
  });

  test('setSoundEnabled altera flag de som', () => {
    useNotificationStore.getState().setSoundEnabled(false);
    expect(useNotificationStore.getState().soundEnabled).toBe(false);

    useNotificationStore.getState().setSoundEnabled(true);
    expect(useNotificationStore.getState().soundEnabled).toBe(true);
  });

  test('setVolume altera volume', () => {
    useNotificationStore.getState().setVolume(0.8);
    expect(useNotificationStore.getState().volume).toBe(0.8);
  });

  test('toggleSectorSound alterna som por setor', () => {
    expect(useNotificationStore.getState().sectorSounds.portaria).toBe(true);

    useNotificationStore.getState().toggleSectorSound('portaria');
    expect(useNotificationStore.getState().sectorSounds.portaria).toBe(false);

    useNotificationStore.getState().toggleSectorSound('portaria');
    expect(useNotificationStore.getState().sectorSounds.portaria).toBe(true);
  });

  test('toggleSectorSound cria entrada para setor novo', () => {
    // undefined is falsy, so !undefined = true, toggling sets it to true (stays enabled)
    expect(useNotificationStore.getState().sectorSounds.novo_setor).toBeUndefined();
    useNotificationStore.getState().toggleSectorSound('novo_setor');
    // !undefined = true, so toggle flips to true
    expect(useNotificationStore.getState().sectorSounds.novo_setor).toBe(true);
  });

  test('markAsReadServer marca como lida e chama API', async () => {
    const { markNotificationRead } = await import('../../lib/api');
    useNotificationStore.getState().addNotification(makeNotification('n1'));

    await useNotificationStore.getState().markAsReadServer('n1');

    expect(useNotificationStore.getState().notifications[0].read).toBe(true);
    expect(markNotificationRead).toHaveBeenCalledWith('n1');
  });
});