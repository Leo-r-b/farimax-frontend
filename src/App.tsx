import * as React from 'react';
import { useState, useEffect, useCallback, useRef, Component } from 'react';
import { RefreshCw, AlertCircle, Volume2, Lock } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import type { Lote, Reator, Analiselab, Laudo, TanquePulmao, ProcessoLog, SystemAlert, AppModule } from './types';
import type { RoleConfig } from './types/roles';
import { getRoleConfig } from './types/roles';
import { fetchLotes, fetchReatores, fetchAnalises, fetchLaudos, fetchTanquePulmao } from './lib/api';
import { api, changeOwnPassword } from './lib/api';
import { generateAlerts } from './lib/alerts';
import { onLotesUpdate, onReatoresUpdate, onAnalisesUpdate, onLaudosUpdate, onTanquePulmaoUpdate, onProcessoLogUpdate, onNotification, onNotificationBroadcast, joinSectorRoom, leaveSectorRoom, disconnectSocket, reconnectSocket } from './lib/socket';
import { SectorLogin } from './components/SectorLogin';
import { Sidebar } from './components/Sidebar';
import { useSessionStore, type SectorId, setupInactivityMonitor, clearInactivityTimers } from './lib/authStore';
import { useNotificationStore } from './lib/notificationStore';
import { playNotificationSound, unlockAudio, isAudioUnlocked } from './lib/sounds';
import { NotificationBell } from './components/NotificationBell';
import { SoundSettings } from './components/SoundSettings';
import { ControlTower } from './components/ControlTower';
import { PortariaModule } from './components/PortariaModule';
import { BalancaModule } from './components/BalancaModule';
import { LaboratorioModule } from './components/LaboratorioModule';
import { LaudoView } from './components/LaudoView';
import { ComercialModule } from './components/ComercialModule';
import { ProducaoModule } from './components/ProducaoModule';
import { DescansoModule } from './components/DescansoModule';
import { TridecantadorModule } from './components/TridecantadorModule';
import { EstoqueModule } from './components/EstoqueModule';
import { AdminDatabaseModule } from './components/AdminDatabaseModule';

const TITLES: Record<AppModule, [string, string]> = {
  'control-tower': ['Torre de Controle', 'Visão geral do sistema em tempo real'],
  portaria:        ['Portaria & Veículos', 'Registro de entrada de veículos e geração de ID'],
  balanca:         ['Balança', 'Pesagem inicial e final de veículos'],
  laboratorio:     ['Laboratório de Análise', 'Umidade, Impureza, Cor, AGT, pH — análise de qualidade'],
  comercial:       ['Módulo Comercial', 'Decisão de aprovação/recusa baseada em dados laboratoriais'],
  producao:        ['Produção', 'Controle de reatores e processo de produção'],
  descanso:        ['Descanso', 'Tanque de decantação — repouso de 24h após reator'],
  tridecanter:     ['Tridecanter', 'Separação tridecanter — controle de rotação e vazão'],
  estoque:         ['Estoque', 'Tanque Pulmão — volume, AGT médio, óleo disponível e rastreabilidade'],
  'admin-database': ['Banco de Dados', 'Visualizar, exportar e gerenciar dados do sistema'],
  alertas:         ['Configurações de Alerta', 'Personalize sons e notificações por setor'],
};

const MODULES: AppModule[] = ['control-tower','portaria','balanca','laboratorio','comercial','producao','descanso','tridecanter','estoque','admin-database','alertas'];

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean; error: Error | null }> {
  state = { hasError: false, error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f0f2f0] p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#d4dbd4] shadow-lg p-8 text-center">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-red-100 flex items-center justify-center mb-4">
              <AlertCircle className="h-7 w-7 text-red-500" />
            </div>
            <h2 className="text-lg font-bold text-[#1a2e1a] mb-2">Erro inesperado</h2>
            <p className="text-sm text-[#6b8a6b] mb-1">Ocorreu um erro ao renderizar esta página.</p>
            <p className="text-xs text-[#9ab09a] font-mono bg-[#f8faf8] rounded-lg p-2 mb-4 break-all">{this.state.error?.message}</p>
            <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
              className="rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] px-6 py-2.5 text-sm font-bold text-white transition-all shadow-md">
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const App: React.FC = function () {
  const { sectorId: loggedInSector } = useSessionStore();
  const mustChangePassword = useSessionStore((s) => s.mustChangePassword);
  const [authLoading, setAuthLoading] = useState(true);
  const [inactivityWarning, setInactivityWarning] = useState(false);
  const [role, setRole] = useState<RoleConfig | null>(null);
  const [module, setModule] = useState<AppModule>('control-tower');
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [reatores, setReatores] = useState<Reator[]>([]);
  const [analises, setAnalises] = useState<Analiselab[]>([]);
  const [laudos, setLaudos] = useState<Laudo[]>([]);
  const [tanquePulmao, setTanquePulmao] = useState<TanquePulmao[]>([]);
  const [processoLog, setProcessoLog] = useState<ProcessoLog[]>([]);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [viewingLaudo, setViewingLaudo] = useState<{ lote: Lote; analise: Analiselab; laudo: Laudo } | null>(null);
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const { addNotification } = useNotificationStore();
  const sectorRef = useRef<string | null>(null);

  function buildRole(sectorId: SectorId, allowedModules?: string[] | null): RoleConfig {
    const base = getRoleConfig(sectorId as any);
    if (allowedModules && allowedModules.length > 0) {
      return { ...base, allowedModules: allowedModules as AppModule[], defaultModule: allowedModules[0] as AppModule };
    }
    return base;
  }

  const handleLogin = (sectorId: SectorId) => {
    const session = useSessionStore.getState();
    const cfg = buildRole(sectorId, session.allowedModules);
    setRole(cfg);
    setModule(cfg.defaultModule);
    // Audio unlock is handled in SectorLogin, but check here too
    if (isAudioUnlocked()) setAudioReady(true);
    // Save route to session store
    useSessionStore.getState().setLastRoute(cfg.defaultModule);
    // Reconnect socket with auth token
    reconnectSocket();
  };

  const handleLogout = useCallback(async () => {
    const token = useSessionStore.getState().sessionToken;
    if (token) {
      try {
        await api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } });
      } catch (error) {
        console.error('[Auth] Failed to revoke session:', error);
      }
    }
    useSessionStore.getState().clearSession();
    useNotificationStore.getState().clearAll();
    setRole(null);
    setModule('control-tower');
    disconnectSocket();
    clearInactivityTimers();
  }, []);

  // Restore session from sessionStorage on boot
  useEffect(() => {
    const session = useSessionStore.getState();
    if (session.sectorId && session.sessionToken) {
      // Validate session with server
      api.get('/auth/me', { headers: { Authorization: `Bearer ${session.sessionToken}` } })
        .then((res: any) => {
          const allowedMods = res.data?.allowedModules || session.allowedModules;
          const mustChange = !!res.data?.mustChangePassword;
          const isAdmin = !!res.data?.isAdmin;
          const displayName = res.data?.displayName || session.displayName;
          const permissions = res.data?.permissions || session.permissions;
          useSessionStore.getState().setMustChangePassword(mustChange);
          useSessionStore.setState({ isAdmin, displayName, permissions });
          if (allowedMods) {
            useSessionStore.setState({ allowedModules: allowedMods });
          }
          const cfg = buildRole(session.sectorId as any, allowedMods);
          setRole(cfg);
          // Restore last route or default module
          const lastRoute = session.lastRoute;
          if (lastRoute && cfg.allowedModules.includes(lastRoute as any)) {
            setModule(lastRoute as AppModule);
          } else {
            setModule(cfg.defaultModule);
          }
          setAuthLoading(false);
          // Reconnect socket with validated token
          reconnectSocket();
        })
        .catch(() => {
          // Session invalid — clear and show login
          useSessionStore.getState().clearSession();
          useNotificationStore.getState().clearAll();
          setAuthLoading(false);
        });
    } else if (session.sectorId) {
      // No token but have sector — restore locally (offline mode)
      useSessionStore.getState().clearSession();
      useNotificationStore.getState().clearAll();
      setAuthLoading(false);
    } else {
      setAuthLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Inactivity monitor
  useEffect(() => {
    if (!role) return;
    const cleanup = setupInactivityMonitor(
      () => setInactivityWarning(true),
      () => {
        handleLogout();
        toast.success('Sessão expirada por inatividade.');
      }
    );
    return cleanup;
  }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save route when module changes
  useEffect(() => {
    if (role) {
      useSessionStore.getState().setLastRoute(module);
    }
  }, [module, role]);

  const loadAll = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [l, r, a, ld, tp] = await Promise.all([fetchLotes(), fetchReatores(), fetchAnalises(), fetchLaudos(), fetchTanquePulmao()]);
      setLotes(l); setReatores(r); setAnalises(a); setLaudos(ld); setTanquePulmao(tp);
      setAlerts(prev => {
        const generated = generateAlerts(l, r, a);
        const acked = new Set(prev.filter(p => p.acknowledged).map(p => p.id));
        return generated.map(g => ({ ...g, acknowledged: acked.has(g.id) }));
      });
      setLastRefresh(new Date());
      setConnectionError(null);
    } catch (err: any) {
      console.error('Failed to load data', err);
      if (err?.code === 'ERR_NETWORK' || err?.code === 'ECONNABORTED') {
        setConnectionError('Servidor não encontrado. Verifique a conexão.');
      } else {
        setConnectionError(`Erro ao carregar dados: ${err?.message || 'desconhecido'}`);
      }
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  // Join sector room when logged-in sector changes
  useEffect(() => {
    if (loggedInSector && loggedInSector !== sectorRef.current) {
      // Leave old room first
      if (sectorRef.current) {
        leaveSectorRoom(sectorRef.current);
      }
      // Join new room
      joinSectorRoom(loggedInSector);
      sectorRef.current = loggedInSector;
      // Sync missed notifications from server
      useNotificationStore.getState().syncFromServer(loggedInSector);
    }
  }, [loggedInSector]);

  // Socket.IO real-time updates + notification listeners
  // Only activate after authentication to avoid 401 → reload loops
  useEffect(() => {
    if (!role) return; // not logged in — skip data loading and socket listeners

    loadAll();

    const unsubLotes = onLotesUpdate((data) => {
      console.log('[Socket] Received lotes:updated →', data.length, 'lotes');
      setLotes(data);
      setAlerts(prev => {
        const generated = generateAlerts(data, reatores, analises);
        const acked = new Set(prev.filter(p => p.acknowledged).map(p => p.id));
        return generated.map(g => ({ ...g, acknowledged: acked.has(g.id) }));
      });
      setLastRefresh(new Date());
    });

    const unsubReatores = onReatoresUpdate((data) => {
      console.log('[Socket] Received reatores:updated →', data.length, 'reatores');
      setReatores(data);
      setAlerts(prev => {
        const generated = generateAlerts(lotes, data, analises);
        const acked = new Set(prev.filter(p => p.acknowledged).map(p => p.id));
        return generated.map(g => ({ ...g, acknowledged: acked.has(g.id) }));
      });
      setLastRefresh(new Date());
    });

    const unsubAnalises = onAnalisesUpdate((data) => {
      console.log('[Socket] Received analises:updated →', data.length, 'analises');
      setAnalises(data);
      setAlerts(prev => {
        const generated = generateAlerts(lotes, reatores, data);
        const acked = new Set(prev.filter(p => p.acknowledged).map(p => p.id));
        return generated.map(g => ({ ...g, acknowledged: acked.has(g.id) }));
      });
      setLastRefresh(new Date());
    });

    const unsubLaudos = onLaudosUpdate((data) => {
      console.log('[Socket] Received laudos:updated →', data.length, 'laudos');
      setLaudos(data);
      setLastRefresh(new Date());
    });

    const unsubTanquePulmao = onTanquePulmaoUpdate((data) => {
      console.log('[Socket] Received tanque_pulmao:updated →', data.length, 'entries');
      setTanquePulmao(data);
      setLastRefresh(new Date());
    });

    const unsubProcessoLog = onProcessoLogUpdate((data) => {
      console.log('[Socket] Received processo_log:updated →', data.length, 'entries');
      setProcessoLog(data);
      setLastRefresh(new Date());
    });

    // Notification listener — uses Zustand store directly to avoid stale closures
    const unsubNotification = onNotification((event) => {
      console.log('[Socket] Received notification →', event.type, event.title, 'sector:', event.sector);

      // Add to notification store (dedup built into addNotification)
      useNotificationStore.getState().addNotification({
        id: event.id,
        type: event.type,
        sector: event.sector,
        title: event.title,
        message: event.message,
        lotId: event.lotId,
        changedBy: event.changedBy,
        timestamp: event.timestamp,
      });

      // Read latest settings from store (not stale closure)
      const { soundEnabled: se, volume: vol, sectorSounds: ss } = useNotificationStore.getState();
      const shouldPlay = se && ss[event.sector] !== false;
      if (shouldPlay) {
        console.log('[Audio] Playing sound:', event.type, 'volume:', vol);
        playNotificationSound(event.type, vol);
      } else {
        console.log('[Audio] Sound skipped — enabled:', se, 'sector sound:', ss[event.sector]);
      }

      // Show toast
      toast(event.title, {
        description: event.message,
        duration: 5000,
      });
    });

    // Broadcast listener — adds to store if not already present (avoid duplicates)
    const unsubBroadcast = onNotificationBroadcast((event) => {
      console.log('[Socket] Received notification:broadcast →', event.type, event.title);
      // Dedup is handled by addNotification, but we skip entirely if it's already there
      const existing = useNotificationStore.getState().notifications.find(n => n.id === event.id);
      if (!existing) {
        useNotificationStore.getState().addNotification({
          id: event.id,
          type: event.type,
          sector: event.sector,
          title: event.title,
          message: event.message,
          lotId: event.lotId,
          changedBy: event.changedBy,
          timestamp: event.timestamp,
        });
      }
    });

    return () => {
      unsubLotes();
      unsubReatores();
      unsubAnalises();
      unsubLaudos();
      unsubTanquePulmao();
      unsubProcessoLog();
      unsubNotification();
      unsubBroadcast();
      disconnectSocket();
    };
  }, [role]);

  const acknowledgeAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  const activeAlerts = alerts.filter(a => !a.acknowledged);
  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length;

  const handleActivateAudio = async () => {
    const ok = await unlockAudio();
    setAudioReady(ok);
    if ('Notification' in window) {
      Notification.requestPermission().catch(() => {});
    }
  };

  // Auth loading spinner
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f0f2f0]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#2d5a27] border-t-transparent" />
          <span className="text-sm text-[#6b8a6b]">Verificando sessão...</span>
        </div>
      </div>
    );
  }

  if (!role) return <SectorLogin onSuccess={handleLogin} />;

  // Must change password — shown before anything else (even audio activation)
  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    if (pwForm.newPw.length < 8) {
      setPwError('Nova senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (pwForm.newPw !== pwForm.confirm) {
      setPwError('As senhas não coincidem.');
      return;
    }
    setPwLoading(true);
    try {
      // For forced password changes (mustChangePassword), current password is optional
      await changeOwnPassword(pwForm.newPw, mustChangePassword ? pwForm.current || undefined : pwForm.current);
      useSessionStore.getState().setMustChangePassword(false);
      setPwForm({ current: '', newPw: '', confirm: '' });
      toast.success('Senha alterada com sucesso!');
    } catch (err: any) {
      setPwError(err.response?.data?.error || 'Erro ao alterar senha.');
    } finally {
      setPwLoading(false);
    }
  }

  if (mustChangePassword) {
    return (
      <ErrorBoundary>
        <Toaster position="top-right" richColors closeButton duration={5000} />
        <div className="min-h-screen flex items-center justify-center bg-[#f0f2f0] p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#d4dbd4] shadow-2xl p-8 animate-fade-in">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-[#2d5a27] flex items-center justify-center shadow-lg shadow-[#2d5a27]/30 mb-5">
              <Lock className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-lg font-bold text-[#1a2e1a] mb-2 text-center">Redefinir Senha</h2>
            <p className="text-sm text-[#6b8a6b] leading-snug mb-6 text-center">
              Por segurança, defina uma nova senha para continuar.
            </p>
            <form onSubmit={handleChangePassword} className="space-y-3">
              {mustChangePassword && (
                <label className="block">
                  <span className="text-xs font-semibold text-[#3d5c3d]">Senha atual</span>
                  <input
                    type="password"
                    placeholder="Senha atual (opcional se foi resetada)"
                    value={pwForm.current}
                    onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-3 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                  />
                </label>
              )}
              <label className="block">
                <span className="text-xs font-semibold text-[#3d5c3d]">Nova senha</span>
                <input
                  type="password"
                  placeholder="Mínimo 8 caracteres"
                  value={pwForm.newPw}
                  onChange={(e) => setPwForm((p) => ({ ...p, newPw: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-3 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                  required
                  minLength={8}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[#3d5c3d]">Confirmar nova senha</span>
                <input
                  type="password"
                  placeholder="Repita a nova senha"
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-3 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                  required
                  minLength={8}
                />
              </label>
              {pwError && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2">
                  <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-600 leading-snug">{pwError}</p>
                </div>
              )}
              <button
                type="submit"
                disabled={pwLoading}
                className="w-full rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-3 text-sm font-bold text-white transition-all shadow-lg shadow-[#2d5a27]/30 disabled:opacity-60"
              >
                {pwLoading ? 'Salvando...' : 'Definir Nova Senha'}
              </button>
            </form>
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  // Inactivity warning overlay
  const inactivityOverlay = inactivityWarning && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setInactivityWarning(false)}>
      <div className="mx-4 max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-[#1a2e1a]">Sessão expirando</h3>
        <p className="mt-2 text-sm text-[#6b8a6b]">Sua sessão expirará por inatividade em 1 minuto. Clique para continuar.</p>
        <button onClick={() => setInactivityWarning(false)}
          className="mt-4 w-full rounded-lg bg-[#2d5a27] px-4 py-2 text-sm font-bold text-white hover:bg-[#3a7231]">
          Continuar
        </button>
      </div>
    </div>
  );

  // Mandatory audio activation overlay — blocks UI until user clicks
  if (!audioReady) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a2e1a]/80 backdrop-blur-sm">
        <div className="w-full max-w-sm bg-white rounded-2xl border border-[#d4dbd4] shadow-2xl p-8 text-center animate-fade-in">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-[#2d5a27] flex items-center justify-center shadow-lg shadow-[#2d5a27]/30 mb-5">
            <Volume2 className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-lg font-bold text-[#1a2e1a] mb-2">Ativar Monitoramento Sonoro</h2>
          <p className="text-sm text-[#6b8a6b] leading-snug mb-6">
            O navegador requer uma interação para permitir alertas sonoros e notificações em tempo real.
          </p>
          <button onClick={handleActivateAudio}
            className="w-full rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-3 text-sm font-bold text-white transition-all shadow-lg shadow-[#2d5a27]/30 flex items-center justify-center gap-2">
            <Volume2 className="h-4 w-4" />
            Ativar Sons e Notificações
          </button>
          <p className="text-[10px] text-[#9ab09a] mt-4 leading-snug">
            Sem esta ativação, os alertas sonoros não funcionarão.
            <br />Você pode ativar depois clicando no ícone de som no cabeçalho.
          </p>
        </div>
      </div>
    );
  }

  const [title, subtitle] = TITLES[module];

  const handleViewLaudo = (lote: Lote, analise: Analiselab, laudo: Laudo) => {
    setViewingLaudo({ lote, analise, laudo });
  };

  if (viewingLaudo) {
    return (
      <ErrorBoundary>
        <Toaster position="top-right" richColors closeButton duration={5000} />
        <LaudoView
          lote={viewingLaudo.lote}
          analise={viewingLaudo.analise}
          laudo={viewingLaudo.laudo}
          onBack={() => setViewingLaudo(null)}
        />
      </ErrorBoundary>
    );
  }

  const renderModule = () => {
    const refresh = () => loadAll(true);
    switch (module) {
      case 'control-tower': return <ControlTower lotes={lotes} reatores={reatores} alerts={alerts} onAcknowledge={acknowledgeAlert} loading={loading} />;
      case 'portaria':       return <PortariaModule lotes={lotes} onRefresh={refresh} />;
      case 'balanca':        return <BalancaModule lotes={lotes} analises={analises} onRefresh={refresh} />;
      case 'laboratorio':    return <LaboratorioModule lotes={lotes} analises={analises} laudos={laudos} onRefresh={refresh} onViewLaudo={handleViewLaudo} />;
      case 'comercial':      return <ComercialModule lotes={lotes} analises={analises} onRefresh={refresh} />;
      case 'producao':       return <ProducaoModule lotes={lotes} reatores={reatores} analises={analises} tanquePulmao={tanquePulmao} onRefresh={refresh} />;
      case 'descanso':       return <DescansoModule lotes={lotes} onRefresh={refresh} />;
      case 'tridecanter':    return <TridecantadorModule lotes={lotes} onRefresh={refresh} />;
      case 'estoque':        return <EstoqueModule lotes={lotes} tanquePulmao={tanquePulmao} onRefresh={refresh} />;
      case 'admin-database': return <AdminDatabaseModule onRefresh={refresh} />;
      case 'alertas':        return <SoundSettings onBack={() => setModule(role.defaultModule)} />;
    }
  };

  return (
    <ErrorBoundary>
      <Toaster position="top-right" richColors closeButton duration={5000} />
      {inactivityOverlay}

      <div className="flex min-h-screen bg-[#f0f2f0] text-[#1a2e1a]">
      <Sidebar active={module} onChange={setModule} alertCount={activeAlerts.length} role={role} onLogout={handleLogout} />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#d4dbd4] bg-[#f0f2f0]/95 backdrop-blur-sm shadow-sm">
          <div className="flex items-center justify-between px-6 py-3 lg:pl-6 pl-16">
            <div>
              <h1 className="text-base font-bold text-[#1a2e1a]">{title}</h1>
              <p className="text-[11px] text-[#6b8a6b] mt-0.5">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              {criticalCount > 0 && (
                <div className="flex items-center gap-1.5 rounded-full bg-red-50 border border-red-300 px-3 py-1.5 animate-pulse">
                  <span className="text-xs font-semibold text-red-500">{criticalCount} crítico(s)</span>
                </div>
              )}
              <NotificationBell />
              <div className="text-right hidden sm:block">
                <p className="text-[10px] text-[#9ab09a]">Atualização em tempo real</p>
                <p className="text-[11px] text-[#6b8a6b] font-mono">{lastRefresh.toLocaleTimeString('pt-BR')}</p>
              </div>
              <button onClick={() => loadAll(true)} disabled={refreshing}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d4dbd4] bg-white hover:bg-[#e8f2e8] transition-all disabled:opacity-50 shadow-sm">
                <RefreshCw className={`h-3.5 w-3.5 text-[#4a8a42] ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
          {connectionError && (
            <div className="bg-red-50 border-b border-red-200 px-6 py-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
              <span className="text-xs text-red-700 font-medium">{connectionError}</span>
              <button onClick={() => loadAll(true)} className="ml-auto text-xs text-red-500 hover:text-red-700 font-semibold underline">Tentar novamente</button>
            </div>
          )}
        </header>
        <div className="flex-1 p-4 sm:p-6">
          <div className="animate-fade-in">{renderModule()}</div>
        </div>
      </main>
      </div>
    </ErrorBoundary>
  );
};

export default App;
