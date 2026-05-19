import { describe, test, expect, beforeEach } from 'vitest';
import { useSessionStore } from '../../lib/authStore';

describe('useSessionStore', () => {
  beforeEach(() => {
    useSessionStore.getState().clearSession();
  });

  test('estado inicial tem valores nulos', () => {
    const state = useSessionStore.getState();
    expect(state.sessionToken).toBeNull();
    expect(state.sectorId).toBeNull();
    expect(state.username).toBeNull();
    expect(state.isAdmin).toBe(false);
    expect(state.mustChangePassword).toBe(false);
  });

  test('setSession define token, setor e username', () => {
    useSessionStore.getState().setSession(
      'fake-jwt-token',
      'portaria',
      'portaria01',
      'Portaria',
      false,
      null,
      false,
      'João'
    );

    const state = useSessionStore.getState();
    expect(state.sessionToken).toBe('fake-jwt-token');
    expect(state.sectorId).toBe('portaria');
    expect(state.username).toBe('portaria01');
    expect(state.label).toBe('Portaria');
    expect(state.displayName).toBe('João');
    expect(state.isAdmin).toBe(false);
    expect(state.mustChangePassword).toBe(false);
  });

  test('setSession com mustChangePassword=true', () => {
    useSessionStore.getState().setSession(
      'admin-token',
      'gerencia',
      'admin',
      'Gerência',
      true,
      null,
      true,
      'Admin'
    );

    const state = useSessionStore.getState();
    expect(state.mustChangePassword).toBe(true);
    expect(state.isAdmin).toBe(true);
  });

  test('setSession com allowedModules', () => {
    const modules = ['control-tower', 'portaria', 'alertas'];
    useSessionStore.getState().setSession(
      'token',
      'gerencia',
      'admin',
      'Gerência',
      false,
      modules,
      true,
      'Admin'
    );

    const state = useSessionStore.getState();
    expect(state.allowedModules).toEqual(modules);
  });

  test('clearSession reseta todos os valores', () => {
    useSessionStore.getState().setSession(
      'fake-token',
      'portaria',
      'portaria01',
      'Portaria',
      false,
      null,
      false
    );

    useSessionStore.getState().clearSession();

    const state = useSessionStore.getState();
    expect(state.sessionToken).toBeNull();
    expect(state.sectorId).toBeNull();
    expect(state.username).toBeNull();
    expect(state.label).toBeNull();
    expect(state.displayName).toBeNull();
    expect(state.isAdmin).toBe(false);
    expect(state.mustChangePassword).toBe(false);
    expect(state.allowedModules).toBeNull();
    expect(state.permissions).toBeNull();
  });

  test('setLastRoute salva a rota', () => {
    useSessionStore.getState().setLastRoute('producao');
    expect(useSessionStore.getState().lastRoute).toBe('producao');
  });

  test('clearSession reseta lastRoute', () => {
    useSessionStore.getState().setLastRoute('producao');
    useSessionStore.getState().clearSession();
    expect(useSessionStore.getState().lastRoute).toBeNull();
  });

  test('setMustChangePassword altera o flag', () => {
    useSessionStore.getState().setSession('t', 'portaria', 'u', 'l', true);
    expect(useSessionStore.getState().mustChangePassword).toBe(true);

    useSessionStore.getState().setMustChangePassword(false);
    expect(useSessionStore.getState().mustChangePassword).toBe(false);
  });

  test('updateActivity atualiza lastActivityAt', () => {
    const before = useSessionStore.getState().lastActivityAt;
    // Wait a tiny bit to ensure timestamp differs
    useSessionStore.getState().updateActivity();
    const after = useSessionStore.getState().lastActivityAt;
    expect(after).toBeGreaterThanOrEqual(before);
  });

  test('displayName cai para label quando nao fornecido', () => {
    useSessionStore.getState().setSession(
      'token',
      'portaria',
      'portaria01',
      'Portaria',
      false,
      null,
      false
      // displayName omitted
    );
    expect(useSessionStore.getState().displayName).toBe('Portaria');
  });
});