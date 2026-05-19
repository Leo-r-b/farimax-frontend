import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  Users, UserPlus, Pencil, Trash2, Lock, Shield, ChevronLeft,
  Check, X, RefreshCw, Search, AlertCircle, ShieldCheck, ShieldOff, KeyRound, Eye, EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { SECTOR_LABELS, type SectorId } from '../lib/authStore';
import {
  adminGetUsers, adminCreateUser, adminUpdateUser, adminDeleteUser, adminResetPassword,
  adminBlockUser, adminUnblockUser, adminForcePasswordChange, adminGetUserAudit,
  type AdminUser, type UserAuditEntry,
} from '../lib/api';

const ALL_MODULES: { key: string; label: string }[] = [
  { key: 'control-tower', label: 'Torre de Controle' },
  { key: 'portaria', label: 'Portaria' },
  { key: 'balanca', label: 'Balança' },
  { key: 'laboratorio', label: 'Laboratório' },
  { key: 'comercial', label: 'Comercial' },
  { key: 'producao', label: 'Produção' },
  { key: 'descanso', label: 'Descanso' },
  { key: 'tridecanter', label: 'Tridecanter' },
  { key: 'estoque', label: 'Estoque' },
  { key: 'admin-database', label: 'Banco de Dados' },
  { key: 'alertas', label: 'Alertas' },
];

const SECTORS: SectorId[] = [
  'portaria','balanca','laboratorio','comercial','producao','descanso','tridecanter','estoque','gerencia','admin-database','alertas',
];

export function AdminUsersPanel({ onBack }: { onBack: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [audit, setAudit] = useState<UserAuditEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<'data' | 'password' | 'permissions' | 'audit'>('data');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form states
  const [formSector, setFormSector] = useState<SectorId>('portaria');
  const [formUsername, setFormUsername] = useState('');
  const [formLabel, setFormLabel] = useState('');
  const [formDisplayName, setFormDisplayName] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formIsAdmin, setFormIsAdmin] = useState(false);
  const [formModules, setFormModules] = useState<string[]>([]);
  const [showPw, setShowPw] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [u, a] = await Promise.all([adminGetUsers(), adminGetUserAudit()]);
      setUsers(u);
      setAudit(a);
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (message) {
      const t = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(t);
    }
  }, [message]);

  function openCreate() {
    setEditingUser(null);
    setFormSector('portaria');
    setFormUsername('');
    setFormLabel('');
    setFormDisplayName('');
    setFormPassword('');
    setFormActive(true);
    setFormIsAdmin(false);
    setFormModules([]);
    setActiveTab('data');
    setModalOpen(true);
  }

  function openEdit(user: AdminUser) {
    setEditingUser(user);
    setFormSector(user.sectorId as SectorId);
    setFormUsername(user.username);
    setFormLabel(user.label);
    setFormDisplayName(user.displayName || '');
    setFormPassword('');
    setFormActive(user.active);
    setFormIsAdmin(user.isAdmin);
    setFormModules(user.allowedModules || []);
    setActiveTab('data');
    setModalOpen(true);
  }

  async function handleSave() {
    setLoading(true);
    try {
      if (editingUser) {
        await adminUpdateUser(editingUser.id, {
          sectorId: formSector,
          label: formLabel,
          displayName: formDisplayName || undefined,
          active: formActive ? 1 : 0,
          isAdmin: formIsAdmin,
          allowedModules: formModules.length > 0 ? formModules : null,
        });
        if (formPassword) {
          await adminResetPassword(editingUser.id, formPassword);
        }
        setMessage({ type: 'success', text: 'Usuário atualizado!' });
      } else {
        if (!formUsername.trim() || !formPassword) {
          setMessage({ type: 'error', text: 'Preencha usuário e senha.' });
          setLoading(false);
          return;
        }
        await adminCreateUser({
          sectorId: formSector,
          username: formUsername.trim(),
          password: formPassword,
          label: formLabel || formSector,
        });
        setMessage({ type: 'success', text: 'Usuário criado!' });
      }
      setModalOpen(false);
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(user: AdminUser) {
    if (!confirm(`Excluir o usuário "${user.username}" permanentemente?`)) return;
    setLoading(true);
    try {
      await adminDeleteUser(user.id);
      setMessage({ type: 'success', text: 'Usuário excluído.' });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(user: AdminUser, newPassword: string) {
    setLoading(true);
    try {
      await adminResetPassword(user.id, newPassword);
      toast.success(`Senha alterada para "${user.username}". Troca obrigatória no próximo login.`);
      await load();
    } catch (e: any) {
      toast.error(`Erro: ${e.response?.data?.error || e.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleBlock(user: AdminUser) {
    if (!confirm(`Bloquear o usuário "${user.username}"? Ele não poderá fazer login até ser desbloqueado.`)) return;
    setLoading(true);
    try {
      await adminBlockUser(user.id);
      setMessage({ type: 'success', text: `Usuário "${user.username}" bloqueado.` });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleUnblock(user: AdminUser) {
    setLoading(true);
    try {
      await adminUnblockUser(user.id);
      setMessage({ type: 'success', text: `Usuário "${user.username}" desbloqueado.` });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleForcePasswordChange(user: AdminUser) {
    if (!confirm(`Forçar troca de senha para "${user.username}"? No próximo login, ele precisará definir uma nova senha.`)) return;
    setLoading(true);
    try {
      await adminForcePasswordChange(user.id);
      setMessage({ type: 'success', text: `Troca de senha obrigatória ativada para "${user.username}".` });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleActive(user: AdminUser) {
    setLoading(true);
    try {
      await adminUpdateUser(user.id, { active: user.active ? 0 : 1 });
      setMessage({ type: 'success', text: `Usuário ${user.active ? 'desativado' : 'ativado'}.` });
      await load();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    (u.displayName || u.label).toLowerCase().includes(search.toLowerCase()) ||
    u.sectorId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {message && (
        <div className={`fixed top-4 right-4 z-50 max-w-md rounded-xl border px-4 py-3 shadow-2xl flex items-center gap-3 animate-fade-in ${
          message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span className="text-sm font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-current opacity-50 hover:opacity-100">&times;</button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#e8f2e8] transition-all shadow-sm">
            <ChevronLeft className="h-4 w-4 text-[#3d5c3d]" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-[#1a2e1a] leading-tight">Gerenciamento de Usuários</h2>
            <p className="text-xs text-[#6b8a6b] mt-0.5">Criar, editar, bloquear e controlar permissões</p>
          </div>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-xl bg-[#2d5a27] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3a7231] transition-all shadow-lg shadow-[#2d5a27]/30">
          <UserPlus className="h-4 w-4" />
          Novo Usuário
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ab09a]" />
          <input
            type="text"
            placeholder="Buscar por usuário, nome ou setor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#d4dbd4] bg-white pl-10 pr-4 py-2.5 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
          />
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm font-medium text-[#3d5c3d] hover:bg-[#f0f2f0] transition-all shadow-sm disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      <div className="rounded-xl border border-[#d4dbd4] bg-white shadow-sm overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-[#f0f2f0]">
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Usuário</th>
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Setor</th>
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Admin</th>
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Permissões</th>
              <th className="px-4 py-3 text-left font-semibold text-[#3d5c3d]">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-[#9ab09a]">Nenhum usuário encontrado</td>
              </tr>
            )}
            {filtered.map((u) => (
              <tr key={u.id} className="border-t border-[#e8ece8] hover:bg-[#f8faf8]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-[#e8f2e8] flex items-center justify-center text-[10px] font-bold text-[#2d5a27]">
                      {u.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#1a2e1a]">{u.displayName || u.label}</p>
                      <p className="text-[10px] text-[#9ab09a]">@{u.username}</p>
                      {u.mustChangePassword && (
                        <p className="text-[10px] text-amber-600 font-medium">Trocar senha obrigatória</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#f0f2f0] text-[#3d5c3d] border border-[#d4dbd4]">
                    {SECTOR_LABELS[u.sectorId as SectorId] || u.sectorId}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.isAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      <ShieldCheck className="h-3 w-3" /> Admin
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#9ab09a]">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border transition-all ${
                        u.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}
                    >
                      {u.active ? <><Check className="h-3 w-3" /> Ativo</> : <><X className="h-3 w-3" /> Inativo</>}
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {u.allowedModules && u.allowedModules.length > 0 ? (
                    <span className="text-[10px] text-[#6b8a6b]">Custom ({u.allowedModules.length})</span>
                  ) : (
                    <span className="text-[10px] text-[#9ab09a]">Padrão do setor</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      onClick={() => openEdit(u)}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-[#2d5a27] hover:bg-[#e8f2e8] border border-[#d4dbd4] transition-all"
                    >
                      <Pencil className="h-3 w-3" /> Editar
                    </button>
                    {u.active ? (
                      <button
                        onClick={() => handleBlock(u)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-all"
                        title="Bloquear conta"
                      >
                        <ShieldOff className="h-3 w-3" /> Bloquear
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUnblock(u)}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition-all"
                        title="Desbloquear conta"
                      >
                        <Shield className="h-3 w-3" /> Desbloquear
                      </button>
                    )}
                    <button
                      onClick={() => handleForcePasswordChange(u)}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-amber-700 hover:bg-amber-50 border border-amber-200 transition-all"
                      title="Forçar troca de senha"
                    >
                      <KeyRound className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDelete(u)}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-all"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit log */}
      <div className="rounded-xl border border-[#d4dbd4] bg-white shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-[#d4dbd4] flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#4a8a42]" />
          <h3 className="text-sm font-bold text-[#1a2e1a]">Log de Auditoria</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#f0f2f0]">
                <th className="px-4 py-2 text-left font-semibold text-[#3d5c3d]">Ação</th>
                <th className="px-4 py-2 text-left font-semibold text-[#3d5c3d]">Alvo</th>
                <th className="px-4 py-2 text-left font-semibold text-[#3d5c3d]">Executor</th>
                <th className="px-4 py-2 text-left font-semibold text-[#3d5c3d]">Data/Hora</th>
              </tr>
            </thead>
            <tbody>
              {audit.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-4 text-center text-[#9ab09a]">Nenhum registro</td></tr>
              )}
              {audit.map((a) => (
                <tr key={a.id} className="border-t border-[#e8ece8]">
                  <td className="px-4 py-2">
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold bg-[#f0f2f0] text-[#3d5c3d]">
                      {a.action}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-[#1a2e1a]">{a.targetUser}</td>
                  <td className="px-4 py-2 text-[#3d5c3d]">{a.performedBy}</td>
                  <td className="px-4 py-2 text-[#9ab09a]">{a.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <Modal
          editingUser={editingUser}
          formSector={formSector} setFormSector={setFormSector}
          formUsername={formUsername} setFormUsername={setFormUsername}
          formLabel={formLabel} setFormLabel={setFormLabel}
          formDisplayName={formDisplayName} setFormDisplayName={setFormDisplayName}
          formPassword={formPassword} setFormPassword={setFormPassword}
          formActive={formActive} setFormActive={setFormActive}
          formIsAdmin={formIsAdmin} setFormIsAdmin={setFormIsAdmin}
          formModules={formModules} setFormModules={setFormModules}
          showPw={showPw} setShowPw={setShowPw}
          activeTab={activeTab} setActiveTab={setActiveTab}
          loading={loading}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
          onResetPassword={editingUser ? (pw) => handleResetPassword(editingUser, pw) : undefined}
        />
      )}
    </div>
  );
}

// ─── Modal component ──────────────────────────────────────────────────────────

function Modal({
  editingUser,
  formSector, setFormSector,
  formUsername, setFormUsername,
  formLabel, setFormLabel,
  formDisplayName, setFormDisplayName,
  formPassword, setFormPassword,
  formActive, setFormActive,
  formIsAdmin, setFormIsAdmin,
  formModules, setFormModules,
  showPw, setShowPw,
  activeTab, setActiveTab,
  loading,
  onSave,
  onClose,
  onResetPassword,
}: {
  editingUser: AdminUser | null;
  formSector: SectorId; setFormSector: (v: SectorId) => void;
  formUsername: string; setFormUsername: (v: string) => void;
  formLabel: string; setFormLabel: (v: string) => void;
  formDisplayName: string; setFormDisplayName: (v: string) => void;
  formPassword: string; setFormPassword: (v: string) => void;
  formActive: boolean; setFormActive: (v: boolean) => void;
  formIsAdmin: boolean; setFormIsAdmin: (v: boolean) => void;
  formModules: string[]; setFormModules: React.Dispatch<React.SetStateAction<string[]>>;
  showPw: boolean; setShowPw: React.Dispatch<React.SetStateAction<boolean>>;
  activeTab: 'data' | 'password' | 'permissions' | 'audit'; setActiveTab: (v: 'data' | 'password' | 'permissions' | 'audit') => void;
  loading: boolean;
  onSave: () => void;
  onClose: () => void;
  onResetPassword?: (pw: string) => void;
}) {
  const [resetPw, setResetPw] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#d4dbd4] shadow-2xl p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#1a2e1a]">{editingUser ? 'Editar Usuário' : 'Novo Usuário'}</h3>
          <button onClick={onClose} className="text-[#9ab09a] hover:text-[#1a2e1a]"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex gap-2 mb-4 border-b border-[#e8ece8]">
          {(['data','password','permissions'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 text-xs font-bold transition-all ${
                activeTab === tab ? 'text-[#2d5a27] border-b-2 border-[#2d5a27]' : 'text-[#9ab09a]'
              }`}
            >
              {tab === 'data' && 'Dados'}
              {tab === 'password' && 'Senha'}
              {tab === 'permissions' && 'Setor / Permissões'}
            </button>
          ))}
        </div>

        {activeTab === 'data' && (
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#3d5c3d]">Usuário</span>
              <input
                value={formUsername}
                onChange={(e) => setFormUsername(e.target.value)}
                disabled={!!editingUser}
                className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all disabled:bg-[#f0f2f0]"
                placeholder="nome.sobrenome"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#3d5c3d]">Label (identificação do setor)</span>
              <input
                value={formLabel}
                onChange={(e) => setFormLabel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                placeholder="Ex: Portaria"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#3d5c3d]">Nome de exibição</span>
              <input
                value={formDisplayName}
                onChange={(e) => setFormDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                placeholder="Ex: João da Silva"
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formActive}
                onChange={(e) => setFormActive(e.target.checked)}
                className="h-4 w-4 accent-[#2d5a27]"
              />
              <span className="text-sm text-[#1a2e1a]">Usuário ativo</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formIsAdmin}
                onChange={(e) => setFormIsAdmin(e.target.checked)}
                className="h-4 w-4 accent-[#2d5a27]"
              />
              <span className="text-sm text-[#1a2e1a]">Administrador</span>
            </label>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="space-y-3">
            {editingUser ? (
              <>
                <div className="rounded-xl bg-[#f0f2f0] border border-[#d4dbd4] p-3 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#9ab09a]" />
                  <span className="text-xs text-[#6b8a6b]">Senha protegida — não é possível visualizar a senha atual.</span>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#3d5c3d]">Definir nova senha</span>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showPw ? 'text' : 'password'}
                        value={resetPw}
                        onChange={(e) => setResetPw(e.target.value)}
                        placeholder="Nova senha (mínimo 6 caracteres)"
                        className="w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 pr-10 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ab09a] hover:text-[#2d5a27]"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        if (resetPw.length < 6) {
                          toast.error('A senha deve ter pelo menos 6 caracteres.');
                          return;
                        }
                        onResetPassword?.(resetPw);
                        setResetPw('');
                      }}
                      disabled={loading || resetPw.length < 6}
                      className="rounded-xl bg-[#2d5a27] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3a7231] transition-all disabled:opacity-50"
                    >
                      Definir
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#3d5c3d]">Senha inicial</span>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Senha inicial (mínimo 8 caracteres)"
                    className="w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 pr-10 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9ab09a] hover:text-[#2d5a27]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'permissions' && (
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#3d5c3d]">Setor (Role base)</span>
              <select
                value={formSector}
                onChange={(e) => setFormSector(e.target.value as SectorId)}
                className="mt-1 w-full rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>{SECTOR_LABELS[s] || s}</option>
                ))}
              </select>
            </label>
            <div className="rounded-xl border border-[#d4dbd4] p-3">
              <p className="text-xs font-semibold text-[#3d5c3d] mb-2">Módulos permitidos (deixe vazio para usar padrão do setor)</p>
              <div className="grid grid-cols-2 gap-2">
                {ALL_MODULES.map((m) => (
                  <label key={m.key} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formModules.includes(m.key)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setFormModules((prev) => [...prev, m.key]);
                        } else {
                          setFormModules((prev) => prev.filter((x) => x !== m.key));
                        }
                      }}
                      className="h-4 w-4 accent-[#2d5a27]"
                    />
                    <span className="text-xs text-[#1a2e1a]">{m.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2 justify-end mt-5">
          <button onClick={onClose} className="rounded-xl border border-[#d4dbd4] px-4 py-2 text-sm font-medium text-[#3d5c3d] hover:bg-[#f0f2f0] transition-all">Cancelar</button>
          <button onClick={onSave} disabled={loading} className="rounded-xl bg-[#2d5a27] px-4 py-2 text-sm font-bold text-white hover:bg-[#3a7231] transition-all disabled:opacity-50">
            {loading ? 'Salvando...' : editingUser ? 'Salvar Alterações' : 'Criar Usuário'}
          </button>
        </div>
      </div>
    </div>
  );
}