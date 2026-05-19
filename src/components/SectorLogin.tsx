import * as React from 'react';
import { useState } from 'react';
import { Eye, EyeOff, LogIn, AlertCircle, Volume2 } from 'lucide-react';
import { useSessionStore, SECTOR_LABELS, SECTOR_ICONS, type SectorId } from '../lib/authStore';
import { unlockAudio } from '../lib/sounds';

function getApiUrl(): string {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  const { hostname } = window.location;
  if (window.location.port === '3000' && (hostname === 'localhost' || hostname === '127.0.0.1')) return '';
  const { protocol } = window.location;
  return `${protocol}//${hostname}:3001`;
}

interface Props { onSuccess: (sectorId: SectorId) => void; }

export function SectorLogin({ onSuccess }: Props) {
  const session = useSessionStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const apiBase = getApiUrl();
      const res = await fetch(`${apiBase ? apiBase : ''}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim().toLowerCase(), password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setLoading(false);
        if (res.status === 423) {
          setError(data.error || 'Conta bloqueada. Tente novamente mais tarde.');
        } else if (res.status === 403) {
          setError(data.error || 'Usuário desativado. Contate o administrador.');
        } else {
          setError(data.error || 'Usuário ou senha inválidos.');
        }
        setPassword('');
        return;
      }

      const data = await res.json();
      if (data.token && data.sectorId) {
        session.setSession(
          data.token,
          data.sectorId,
          data.username || username.trim().toLowerCase(),
          data.label || SECTOR_LABELS[data.sectorId as SectorId] || data.sectorId,
          !!data.mustChangePassword,
          data.allowedModules || null,
          !!data.isAdmin,
          data.displayName || data.label || data.sectorId,
          data.permissions || null,
        );
        setLoading(false);
        // Pre-warm AudioContext
        unlockAudio().catch(() => {});
        onSuccess(data.sectorId as SectorId);
      } else {
        setLoading(false);
        setError('Resposta inválida do servidor.');
      }
    } catch (err) {
      setLoading(false);
      setError('Servidor inacessível. Verifique a conexão.');
    }
  };

  const fc = 'w-full rounded-xl border border-[#d0dcd0] bg-white px-4 py-3 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all';

  return (
    <div className="min-h-screen bg-[#f0f2f0] flex flex-col items-center justify-center p-6">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#e8f2e8] via-[#f0f2f0] to-[#e4ece4]" />
      </div>
      <div className="relative w-full max-w-sm animate-fade-in">
        <div className="bg-white rounded-2xl border border-[#d4dbd4] shadow-xl shadow-[#1a2e1a]/10 p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="h-16 w-16 rounded-2xl bg-[#2d5a27] flex items-center justify-center shadow-lg shadow-[#2d5a27]/30 mb-4">
              <span className="text-2xl font-black text-white tracking-tighter">F</span>
            </div>
            <h1 className="text-xl font-black text-[#1a2e1a] tracking-tight">Farimax</h1>
            <p className="text-[11px] text-[#6b8a6b] mt-0.5 text-center leading-snug">Indústria e Comércio de Farinha LTDA</p>
            <div className="mt-3 h-px w-16 bg-[#d4dbd4]" />
            <p className="text-xs text-[#4a8a42] font-semibold mt-3 uppercase tracking-widest">Acesso ao Sistema</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5c3d] mb-1.5">Usuário</label>
              <input required autoFocus className={fc} placeholder="Digite seu usuário" value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3d5c3d] mb-1.5">Senha</label>
              <div className="relative">
                <input required type={showPw ? 'text' : 'password'} className={fc + ' pr-10'} placeholder="Digite sua senha" value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ab09a] hover:text-[#2d5a27] transition-colors">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5">
                <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 leading-snug">{error}</p>
              </div>
            )}
            <button type="submit" disabled={loading}
              className="w-full rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-60 py-3 text-sm font-bold text-white transition-all shadow-lg shadow-[#2d5a27]/30 flex items-center justify-center gap-2 mt-2">
              {loading ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Verificando...</> : <><LogIn className="h-4 w-4" />Entrar</>}
            </button>
          </form>

          {/* Activation notice */}
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#f0f7f0] border border-[#d4e8d4] px-3 py-2">
            <Volume2 className="h-3.5 w-3.5 text-[#4a8a42] flex-shrink-0" />
            <p className="text-[10px] text-[#4a7a42] leading-snug">Ao entrar, sons e notificações serão ativados automaticamente.</p>
          </div>

          <div className="mt-5 pt-5 border-t border-[#e8ece8]">
            <p className="text-[10px] text-[#9ab09a] uppercase tracking-widest text-center mb-3">Setores com acesso</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.entries(SECTOR_LABELS) as [SectorId, string][]).map(([id, label]) => (
                <div key={id} className="flex flex-col items-center gap-1 rounded-lg bg-[#f4f6f4] border border-[#e4eae4] px-2 py-2">
                  <span className="text-sm">{SECTOR_ICONS[id]}</span>
                  <span className="text-[9px] text-[#6b8a6b] font-medium text-center leading-tight">{label.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] text-[#9ab09a] mt-4">Sistema de Rastreabilidade Industrial · Farimax © 2024</p>
      </div>
    </div>
  );
}