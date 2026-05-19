import * as React from 'react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, X, Check, AlertTriangle, Shield, UserCheck, RefreshCw } from 'lucide-react';
import { SECTOR_LABELS, SECTOR_ICONS, type SectorId } from '../lib/authStore';
import { api } from '../lib/api';

const SECTORS = Object.keys(SECTOR_LABELS) as SectorId[];

interface ServerCredential {
  id: string;
  sector_id: string;
  username: string;
  label: string;
  created_at: string;
}

function DeleteConfirm({ cred, onConfirm, onCancel }: {
  cred: ServerCredential; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
      onClick={onCancel}>
      <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-2xl border border-red-200 shadow-xl p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="h-9 w-9 rounded-full bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <div>
            <h3 className="font-semibold text-[#1a2e1a] text-sm">Remover acesso?</h3>
            <p className="text-xs text-[#6b8a6b] mt-0.5">
              O usuário <strong>{cred.username}</strong> ({SECTOR_LABELS[cred.sector_id as SectorId] || cred.sector_id}) perderá acesso ao sistema.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-xl bg-[#f4f6f4] hover:bg-[#e8ece8] py-2 text-sm font-medium text-[#3d5c3d] transition-all">Cancelar</button>
          <button onClick={onConfirm} className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 py-2 text-sm font-semibold text-white transition-all flex items-center justify-center gap-1.5">
            <Trash2 className="h-3.5 w-3.5" /> Remover
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function UserManagementPanel() {
  const [credentials, setCredentials] = useState<ServerCredential[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServerCredential | null>(null);
  const [form, setForm] = useState({ sectorId: 'portaria' as SectorId, username: '', password: '', label: '' });
  const [showNewPw, setShowNewPw] = useState(false);
  const [addError, setAddError] = useState('');
  const [saving, setSaving] = useState(false);
  const fc = 'w-full rounded-xl border border-[#d0dcd0] bg-[#f8faf8] px-3 py-2.5 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/10 transition-all';

  const fetchCredentials = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/credentials');
      setCredentials(res.data || res);
    } catch {
      setCredentials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCredentials(); }, []);

  const handleAdd = async () => {
    if (!form.username.trim() || !form.password.trim()) {
      setAddError('Usuário e senha são obrigatórios.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/auth/credentials', {
        sectorId: form.sectorId,
        username: form.username.trim(),
        password: form.password,
        label: form.label.trim() || SECTOR_LABELS[form.sectorId],
      });
      setForm({ sectorId: 'portaria', username: '', password: '', label: '' });
      setShowAdd(false);
      setAddError('');
      await fetchCredentials();
    } catch (err: any) {
      setAddError(err?.response?.data?.error || 'Erro ao criar usuário.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/auth/credentials/${deleteTarget.username}/${deleteTarget.sector_id}`);
      setDeleteTarget(null);
      await fetchCredentials();
    } catch {
      // Error handled silently
    }
  };

  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white shadow-sm overflow-hidden">
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirm
            cred={deleteTarget}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#e8ece8] bg-[#f4f6f4]">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[#2d5a27]/10 flex items-center justify-center">
            <Shield className="h-4 w-4 text-[#2d5a27]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#1a2e1a]">Gestão de Acessos</h3>
            <p className="text-[10px] text-[#6b8a6b]">{credentials.length} usuário(s) cadastrado(s)</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchCredentials} className="flex items-center gap-1.5 rounded-xl bg-[#f4f6f4] hover:bg-[#e8ece8] border border-[#d4dbd4] px-3 py-2 text-xs font-medium text-[#3d5c3d] transition-all">
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => { setShowAdd((v) => !v); setAddError(''); }}
            className="flex items-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] px-3 py-2 text-xs font-semibold text-white transition-all"
          >
            {showAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAdd ? 'Cancelar' : 'Novo Acesso'}
          </button>
        </div>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-[#e8ece8]"
          >
            <div className="p-5 bg-[#f8faf8] space-y-3">
              <p className="text-xs font-semibold text-[#3d5c3d] uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Cadastrar novo usuário
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Setor</label>
                  <select
                    value={form.sectorId}
                    onChange={(e) => setForm({ ...form, sectorId: e.target.value as SectorId })}
                    className={fc}
                  >
                    {SECTORS.map((s) => (
                      <option key={s} value={s}>{SECTOR_ICONS[s]} {SECTOR_LABELS[s]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Nome / Descrição</label>
                  <input className={fc} placeholder={SECTOR_LABELS[form.sectorId]} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Usuário *</label>
                  <input className={fc} placeholder="ex: portaria01" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Senha *</label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      className={fc + ' pr-9'}
                      placeholder="Senha de acesso"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ab09a] hover:text-[#2d5a27] transition-colors"
                    >
                      {showNewPw ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
              {addError && (
                <p className="text-xs text-red-500 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" /> {addError}
                </p>
              )}
              <button onClick={handleAdd} disabled={saving} className="flex items-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition-all">
                {saving ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Check className="h-4 w-4" />}
                Salvar Acesso
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Credentials list */}
      <div className="divide-y divide-[#e8ece8]">
        {loading ? (
          <div className="p-8 text-center text-[#9ab09a]">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
            <p className="text-xs">Carregando...</p>
          </div>
        ) : SECTORS.map((sector) => {
          const sc = credentials.filter((c) => c.sector_id === sector);
          if (sc.length === 0) return null;
          return (
            <div key={sector} className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base">{SECTOR_ICONS[sector]}</span>
                <span className="text-xs font-bold text-[#2d5a27] uppercase tracking-wider">{SECTOR_LABELS[sector]}</span>
                <span className="ml-auto text-[10px] text-[#9ab09a]">{sc.length} acesso(s)</span>
              </div>
              <div className="space-y-2">
                {sc.map((cred) => (
                  <motion.div
                    key={cred.id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    className="flex items-center gap-3 rounded-xl border border-[#e4eae4] bg-[#f8faf8] px-4 py-2.5"
                  >
                    <UserCheck className="h-4 w-4 text-[#4a8a42] flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1a2e1a]">{cred.label || cred.username}</p>
                      <p className="text-[10px] text-[#9ab09a] font-mono">{cred.username}</p>
                    </div>
                    <div className="hidden sm:flex items-center gap-1 text-[10px] text-[#9ab09a] flex-shrink-0">
                      {cred.created_at?.split('T')[0]}
                    </div>
                    <button
                      onClick={() => setDeleteTarget(cred)}
                      className="rounded-lg p-1.5 text-[#9ab09a] hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-[#e8ece8] bg-[#f4f6f4]">
        <p className="text-[10px] text-[#9ab09a] flex items-center gap-1.5">
          <Shield className="h-3 w-3" /> Somente a gerência pode gerenciar acessos ao sistema.
        </p>
      </div>
    </div>
  );
}