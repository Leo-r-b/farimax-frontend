import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type SectorId = 'portaria' | 'balanca' | 'laboratorio' | 'comercial' | 'producao' | 'pesagem_final' | 'descanso' | 'tridecanter' | 'estoque' | 'gerencia' | 'manutencao' | 'administracao' | 'qualidade' | 'diretoria' | 'admin-database' | 'alertas';

export const SECTOR_LABELS: Record<SectorId, string> = {
  portaria:    'Portaria',
  balanca:     'Balança',
  laboratorio: 'Laboratório',
  comercial:   'Comercial',
  producao:    'Produção',
  pesagem_final: 'Pesagem Final',
  descanso:    'Descanso',
  tridecanter: 'Tridecanter',
  estoque:     'Estoque',
  gerencia:    'Gerência / Torre de Controle',
  manutencao:  'Manutenção',
  administracao: 'Administração',
  qualidade:   'Qualidade',
  diretoria:   'Diretoria / Gerência',
  'admin-database': 'Banco de Dados',
  alertas:     'Alertas',
};

export const SECTOR_ICONS: Record<SectorId, string> = {
  portaria:    '🚛',
  balanca:     '⚖️',
  laboratorio: '🧪',
  comercial:   '📊',
  producao:    '⚙️',
  pesagem_final: '⚖️',
  descanso:    '🫙',
  tridecanter: '🔄',
  estoque:     '📦',
  gerencia:    '🏭',
  manutencao:  '🔧',
  administracao: '📋',
  qualidade:   '✅',
  diretoria:   '🏢',
  'admin-database': '🗄️',
  alertas:     '🔔',
};

// ─── Session Store (sessionStorage — cleared when tab closes) ────

interface SessionState {
  sessionToken: string | null;
  sectorId: SectorId | null;
  username: string | null;
  label: string | null;
  displayName: string | null;
  isAdmin: boolean;
  lastActivityAt: number;
  lastRoute: string | null;
  mustChangePassword: boolean;
  allowedModules: string[] | null;
  permissions: Record<string, string[]> | null;
  // Actions
  setSession: (token: string, sectorId: SectorId, username: string, label: string, mustChangePassword?: boolean, allowedModules?: string[] | null, isAdmin?: boolean, displayName?: string | null, permissions?: Record<string, string[]> | null) => void;
  clearSession: () => void;
  updateActivity: () => void;
  setLastRoute: (route: string) => void;
  setMustChangePassword: (value: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      sessionToken: null,
      sectorId: null,
      username: null,
      label: null,
      displayName: null,
      isAdmin: false,
      lastActivityAt: Date.now(),
      lastRoute: null,
      mustChangePassword: false,
      allowedModules: null,
      permissions: null,

      setSession: (token, sectorId, username, label, mustChangePassword = false, allowedModules = null, isAdmin = false, displayName = null, permissions = null) => {
        set({
          sessionToken: token,
          sectorId,
          username,
          label,
          displayName: displayName || label,
          isAdmin,
          lastActivityAt: Date.now(),
          mustChangePassword,
          allowedModules,
          permissions,
        });
      },

      clearSession: () => {
        set({
          sessionToken: null,
          sectorId: null,
          username: null,
          label: null,
          displayName: null,
          isAdmin: false,
          lastActivityAt: 0,
          lastRoute: null,
          mustChangePassword: false,
          allowedModules: null,
          permissions: null,
        });
      },

      updateActivity: () => {
        set({ lastActivityAt: Date.now() });
      },

      setLastRoute: (route) => {
        set({ lastRoute: route });
      },

      setMustChangePassword: (value) => {
        set({ mustChangePassword: value });
      },
    }),
    {
      name: 'farimax-session',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

// ─── Inactivity timeout ────

const INACTIVITY_TIMEOUT = 25 * 60 * 1000; // 25 minutes
const INACTIVITY_WARNING = 1 * 60 * 1000; // 1 minute before expiry
let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
let warningTimer: ReturnType<typeof setTimeout> | null = null;

export function setupInactivityMonitor(onWarning: () => void, onExpire: () => void) {
  // Clear any existing timers
  if (inactivityTimer) clearTimeout(inactivityTimer);
  if (warningTimer) clearTimeout(warningTimer);

  const resetTimers = () => {
    useSessionStore.getState().updateActivity();

    if (warningTimer) clearTimeout(warningTimer);
    if (inactivityTimer) clearTimeout(inactivityTimer);

    warningTimer = setTimeout(() => {
      onWarning();
    }, INACTIVITY_TIMEOUT - INACTIVITY_WARNING);

    inactivityTimer = setTimeout(() => {
      onExpire();
    }, INACTIVITY_TIMEOUT);
  };

  const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'visibilitychange'] as const;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const handler = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(resetTimers, 1000); // Debounce 1s
  };

  events.forEach((event) => {
    window.addEventListener(event, handler, { passive: true });
  });

  // Start timers immediately
  resetTimers();

  // Return cleanup function
  return () => {
    events.forEach((event) => {
      window.removeEventListener(event, handler);
    });
    if (inactivityTimer) clearTimeout(inactivityTimer);
    if (warningTimer) clearTimeout(warningTimer);
    if (debounceTimer) clearTimeout(debounceTimer);
  };
}

export function clearInactivityTimers() {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  if (warningTimer) clearTimeout(warningTimer);
}