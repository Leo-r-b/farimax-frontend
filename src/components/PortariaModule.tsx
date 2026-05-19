import * as React from 'react';
import { useState, useMemo } from 'react';
import { Truck, Plus, Pencil, Trash2, X, Check, Search, Calendar, Eye, Lock, AlertCircle } from 'lucide-react';
import type { Lote } from '../types';
import { StatusBadge } from './ui/StatusBadge';
import { SectionCard, StatsCard, SearchBar, EmptyState, FlowNote } from './ui/SharedUI';
import { createLote, deleteLote, updateLote } from '../lib/api';
import { maskPlaca, maskCpf, maskNf } from '../lib/masks';
import { FC, LC } from '../lib/theme';
import { toast } from 'sonner';

interface Props { lotes: Lote[]; onRefresh: () => void; }
const BLANK = { placa: '', motorista: '', cpf: '', fornecedor: '', produto: '', nf: '', pesoEstimado: '' };

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateBR(dateStr: string) {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function formatTimestamp(ts?: string) {
  if (!ts) return '—';
  try {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return ts;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
  } catch { return ts; }
}

function DeleteModal({ lote, onConfirm, onCancel, deleting }: { lote: Lote; onConfirm: () => void; onCancel: () => void; deleting: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl border border-red-200 bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-4 mb-5">
          <div className="h-10 w-10 flex-shrink-0 rounded-full bg-red-50 border border-red-200 flex items-center justify-center">
            <Trash2 className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <h3 className="font-semibold text-[#1a2e1a] text-sm">Excluir lançamento?</h3>
            <p className="text-xs text-[#6b8a6b] mt-1">Esta ação não pode ser desfeita.</p>
          </div>
        </div>
        <div className="rounded-xl border border-[#e4eae4] bg-[#f8faf8] px-4 py-3 mb-5 space-y-1.5">
          {[['Lote',lote.lotId],['Produto',lote.produto],['Motorista',lote.motorista],['Placa',lote.placa]].map(([label,value]) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-[10px] text-[#9ab09a] uppercase tracking-wider">{label}</span>
              <span className={`text-xs font-semibold font-mono ${label==='Lote'?'text-red-500':'text-[#1a2e1a]'}`}>{value}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={onCancel} disabled={deleting} className="flex-1 rounded-xl bg-[#f4f6f4] hover:bg-[#e8ece8] py-2.5 text-sm font-medium text-[#3d5c3d] transition-all disabled:opacity-50">Cancelar</button>
          <button onClick={onConfirm} disabled={deleting} className="flex-1 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition-all flex items-center justify-center gap-2">
            {deleting ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Excluindo...</> : <><Trash2 className="h-3.5 w-3.5" />Sim, excluir</>}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditCard({ lote, onSave, onCancel }: { lote: Lote; onSave: (fields: Partial<Lote>) => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    placa: lote.placa, motorista: lote.motorista, fornecedor: lote.fornecedor,
    produto: lote.produto, pesoEntrada: String(lote.pesoEntrada || ''), obsGeral: lote.obsGeral ?? '',
  });
  return (
    <div className="rounded-2xl border border-[#2d5a27]/30 bg-[#e8f2e8] p-4 space-y-3 animate-fade-in">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-semibold text-[#2d5a27] flex items-center gap-1.5"><Pencil className="h-3.5 w-3.5" /> Editando — {lote.lotId}</p>
        <button onClick={onCancel} className="text-[#6b8a6b] hover:text-[#1a2e1a] transition-colors"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[['Placa','placa','ABC-1234'],['Motorista','motorista','Nome completo'],['Fornecedor','fornecedor','Razão social'],['Produto','produto','Tipo de produto']].map(([label,key,ph]) => (
          <div key={key}>
            <label className={LC}>{label}</label>
            <input className={FC} placeholder={ph} value={(form as any)[key]} onChange={e => { const val = key==='placa'?maskPlaca(e.target.value):e.target.value; setForm(f=>({...f,[key]:val})); }} />
          </div>
        ))}
        <div><label className={LC}>Peso (kg)</label><input type="number" className={FC} placeholder="Ex: 25000" value={form.pesoEntrada} onChange={e=>setForm(f=>({...f,pesoEntrada:e.target.value}))} /></div>
        <div><label className={LC}>Observações</label><input className={FC} placeholder="Opcional" value={form.obsGeral} onChange={e=>setForm(f=>({...f,obsGeral:e.target.value}))} /></div>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={()=>onSave({...form,pesoEntrada:Number(form.pesoEntrada)||0})} className="flex-1 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-2 text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5"><Check className="h-3.5 w-3.5" />Salvar</button>
        <button onClick={onCancel} className="rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] px-3 py-2 text-xs text-[#6b8a6b] transition-all">Cancelar</button>
      </div>
    </div>
  );
}

function LoteCard({ lote, onEdit, onDelete, readOnly }: { lote: Lote; onEdit: () => void; onDelete: () => void; readOnly: boolean }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden hover:border-[#4a8a42]/50 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="h-2 w-2 rounded-full bg-[#4a8a42] animate-pulse flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-[#2d5a27]">{lote.lotId}</span>
            <span className="text-xs text-[#1a2e1a] font-medium">{lote.produto}</span>
            {lote.pesoEntrada > 0 && <span className="text-[10px] text-[#9ab09a] tabular-nums">{lote.pesoEntrada.toLocaleString('pt-BR')} kg</span>}
          </div>
          <p className="text-[11px] text-[#6b8a6b] mt-0.5 truncate">{lote.motorista} · {lote.placa} · {lote.fornecedor}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={lote.status} size="sm" />
          <button onClick={() => setExpanded(v => !v)} className="text-[#9ab09a] hover:text-[#2d5a27] transition-colors p-1">
            {expanded ? '▲' : '▼'}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-[#e8ece8] bg-[#f8faf8] px-4 py-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-3 sm:grid-cols-3">
            {[
              ['Placa', lote.placa],
              ['Fornecedor', lote.fornecedor],
              ['Produto', lote.produto],
              ['Peso', lote.pesoEntrada ? lote.pesoEntrada.toLocaleString('pt-BR') + ' kg' : '—'],
              ['Decisão', lote.decisaoComercial],
              ['Entrada', formatTimestamp(lote.createdAt)],
            ].map(([label, value]) => (
              <div key={label as string}><p className="text-[10px] text-[#9ab09a] uppercase tracking-wider">{label}</p><p className="text-xs text-[#1a2e1a] font-medium mt-0.5">{value || '—'}</p></div>
            ))}
          </div>
          {lote.obsGeral && <div className="rounded-xl bg-white border border-[#e4eae4] px-3 py-2 mb-3"><p className="text-[10px] text-[#9ab09a] uppercase tracking-wider mb-0.5">Observações</p><p className="text-xs text-[#3d5c3d]">{lote.obsGeral}</p></div>}
          {!readOnly && (
            <div className="flex gap-2">
              <button onClick={onEdit} className="flex items-center gap-1.5 rounded-xl border border-[#2d5a27]/30 bg-[#e8f2e8] hover:bg-[#d8ecda] px-3 py-1.5 text-xs font-semibold text-[#2d5a27] transition-all"><Pencil className="h-3.5 w-3.5" />Editar dados</button>
              {lote.status === 'portaria' && <button onClick={onDelete} className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-500 transition-all"><Trash2 className="h-3.5 w-3.5" />Excluir</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PortariaModule({ lotes, onRefresh }: Props) {
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Lote | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(true);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const isToday = selectedDate === todayStr();
  const isReadOnly = !isToday;

  // Filter lotes by selected date using createdAt
  const datedLotes = useMemo(() => {
    return lotes.filter(l => {
      if (!l.createdAt) return isToday; // If no timestamp, include only on today
      const loteDate = l.createdAt.split('T')[0].split(' ')[0]; // "2026-05-14"
      return loteDate === selectedDate;
    });
  }, [lotes, selectedDate, isToday]);

  const portariaLotes = datedLotes.filter(l => l.status === 'portaria');
  const searchFiltered = datedLotes.filter(l => {
    const q = search.toLowerCase();
    return !q || l.lotId.toLowerCase().includes(q) || l.motorista.toLowerCase().includes(q) || l.placa.toLowerCase().includes(q) || l.produto.toLowerCase().includes(q) || l.fornecedor.toLowerCase().includes(q);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const now = new Date();
      const seq = String(Math.floor(Math.random() * 900) + 100);
      const lotId = 'LOT-' + now.getFullYear() + '-' + seq;
      await createLote({ lotId, placa: form.placa, motorista: form.motorista, fornecedor: form.fornecedor, produto: form.produto, pesoEntrada: Number(form.pesoEstimado) || 0, status: 'portaria', decisaoComercial: 'pendente', _changedBy: 'portaria' });
      setSuccess(lotId); setForm(BLANK); setFormOpen(false); onRefresh();
    } catch (err: any) {
      const msg = err?.code === 'ERR_NETWORK'
        ? 'Servidor não encontrado. Verifique a conexão com o servidor.'
        : err?.code === 'ECONNABORTED'
        ? 'Tempo esgotado. O servidor demorou demais para responder.'
        : err?.response?.status === 404
        ? 'Endpoint não encontrado. Reinicie o servidor.'
        : `Erro ao salvar: ${err?.message || 'Erro desconhecido'}`;
      toast.error('Falha ao registrar caminhão', { description: msg, duration: 6000 });
      console.error('[Portaria] handleSubmit error:', err);
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLote(deleteTarget.nodeId);
      setDeleteTarget(null);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao excluir', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado. Verifique a conexão.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
      console.error('[Portaria] handleDelete error:', err);
    } finally { setDeleting(false); }
  };

  const handleEdit = async (lote: Lote, fields: Partial<Lote>) => {
    try {
      await updateLote(lote.nodeId, { ...fields, _changedBy: 'portaria' });
      setEditTarget(null);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao atualizar', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado. Verifique a conexão.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
      console.error('[Portaria] handleEdit error:', err);
    }
  };

  // Quick date navigation
  const goToDate = (offset: number) => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + offset);
    setSelectedDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  };

  return (
    <div className="space-y-5">
      {deleteTarget && <DeleteModal lote={deleteTarget} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} deleting={deleting} />}

      {success && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#4a8a42]/40 bg-[#e8f2e8] px-4 py-3 animate-fade-in">
          <Truck className="h-5 w-5 text-[#2d5a27] flex-shrink-0" />
          <div className="flex-1"><p className="text-sm font-semibold text-[#2d5a27]">Lote registrado!</p><p className="text-xs text-[#4a8a42] font-mono mt-0.5">ID: {success}</p></div>
          <button onClick={() => setSuccess('')} className="text-[#6b8a6b] hover:text-[#1a2e1a] transition-colors"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Date Navigator */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#2d5a27]" />
            <span className="text-sm font-bold text-[#1a2e1a]">Filtro de Data</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => goToDate(-1)} className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] text-[#6b8a6b] hover:text-[#2d5a27] transition-all text-sm font-bold">‹</button>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="rounded-xl border border-[#d0dcd0] bg-[#f8faf8] px-3 py-1.5 text-sm text-[#1a2e1a] font-mono outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/10 transition-all"
              />
            </div>
            <button onClick={() => goToDate(1)} className="h-8 w-8 flex items-center justify-center rounded-lg border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] text-[#6b8a6b] hover:text-[#2d5a27] transition-all text-sm font-bold">›</button>
            {!isToday && (
              <button
                onClick={() => setSelectedDate(todayStr())}
                className="flex items-center gap-1.5 rounded-xl border border-[#2d5a27]/30 bg-[#e8f2e8] hover:bg-[#d8ecda] px-3 py-1.5 text-xs font-semibold text-[#2d5a27] transition-all"
              >
                Hoje
              </button>
            )}
          </div>
        </div>
        {/* Status indicator */}
        <div className="mt-2 flex items-center gap-2">
          {isReadOnly ? (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#fff8e6] border border-[#d9770633] px-2.5 py-1">
              <Lock className="h-3 w-3 text-[#a35a00]" />
              <span className="text-[11px] font-semibold text-[#a35a00]">Modo Histórico — {formatDateBR(selectedDate)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#e8f2e8] border border-[#4a8a4233] px-2.5 py-1">
              <Eye className="h-3 w-3 text-[#2d5a27]" />
              <span className="text-[11px] font-semibold text-[#2d5a27]">Dia Atual — Entradas Ativas</span>
            </div>
          )}
          <span className="text-[10px] text-[#9ab09a]">{datedLotes.length} registro(s) neste dia</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatsCard label="Na Portaria" value={portariaLotes.length} color="#2d5a27" bg="#e8f2e8" border="#4a8a4244" />
        <StatsCard label="Em Processo" value={lotes.filter(l => !['portaria','concluido','reprovado'].includes(l.status)).length} color="#a35a00" bg="#fff7ed" border="#f9731644" />
        <StatsCard label="Concluídos" value={lotes.filter(l => l.status === 'concluido').length} color="#15572a" bg="#dcfce7" border="#22c55e44" />
      </div>

      {/* Registration form — only visible for today */}
      {!isReadOnly && (
        <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden shadow-sm">
          <button onClick={() => setFormOpen(v => !v)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#f8faf8] transition-all">
            <span className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2"><Plus className="h-4 w-4 text-[#2d5a27]" />Registrar Entrada de Veículo</span>
            {formOpen ? '▲' : '▼'}
          </button>
          {formOpen && (
            <div className="px-5 pb-5 border-t border-[#e8ece8] animate-fade-in">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-4">
                <div><label className={LC}>Placa do Veículo *</label><input required className={FC} placeholder="ABC-1234" value={form.placa} onChange={e=>setForm({...form,placa:maskPlaca(e.target.value)})} /></div>
                <div><label className={LC}>Nome do Motorista *</label><input required className={FC} placeholder="Nome completo" value={form.motorista} onChange={e=>setForm({...form,motorista:e.target.value})} /></div>
                <div><label className={LC}>CPF do Motorista</label><input className={FC} placeholder="000.000.000-00" value={form.cpf} onChange={e=>setForm({...form,cpf:maskCpf(e.target.value)})} /></div>
                <div><label className={LC}>Fornecedor *</label><input required className={FC} placeholder="Razão social" value={form.fornecedor} onChange={e=>setForm({...form,fornecedor:e.target.value})} /></div>
                <div><label className={LC}>Produto *</label><input required className={FC} placeholder="Ex: Farinha de Trigo" value={form.produto} onChange={e=>setForm({...form,produto:e.target.value})} /></div>
                <div><label className={LC}>Nota Fiscal</label><input className={FC} placeholder="NF-00000000" value={form.nf} onChange={e=>setForm({...form,nf:maskNf(e.target.value)})} /></div>
                <div><label className={LC}>Peso Estimado (kg)</label><input type="number" className={FC} placeholder="Ex: 25000" value={form.pesoEstimado} onChange={e=>setForm({...form,pesoEstimado:e.target.value})} /></div>
                <div className="flex items-end gap-2">
                  <button type="submit" disabled={saving} className="flex-1 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20 flex items-center justify-center gap-2">
                    {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Registrando...</> : 'Gerar ID de Rastreio'}
                  </button>
                  <button type="button" onClick={() => setForm(BLANK)} className="rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] px-3 py-2.5 text-[#6b8a6b] transition-all text-xs">Limpar</button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Read-only banner for past dates */}
      {isReadOnly && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#d9770633] bg-[#fff8e6] px-4 py-3">
          <AlertCircle className="h-5 w-5 text-[#a35a00] flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#a35a00]">Visualização Histórica</p>
            <p className="text-xs text-[#6b8a6b] mt-0.5">Os registros de {formatDateBR(selectedDate)} são somente leitura. Novos lançamentos e edições estão disponíveis apenas no dia atual.</p>
          </div>
        </div>
      )}

      <SectionCard icon={<Truck className="h-4 w-4 text-[#2d5a27]" />} title={isReadOnly ? `Registros de ${formatDateBR(selectedDate)}` : 'Lotes Registrados'} badge={`${portariaLotes.length} no pátio`} action={<SearchBar value={search} onChange={setSearch} placeholder="Buscar lote, placa..." />}>
        {searchFiltered.length === 0 ? (
          <EmptyState icon={<Truck className="h-8 w-8" />} message={search ? 'Nenhum resultado encontrado' : isToday ? 'Nenhum lote registrado hoje — pronto para o primeiro caminhão' : `Nenhum registro em ${formatDateBR(selectedDate)}`} />
        ) : (
          <div className="space-y-2">
            {searchFiltered.map(lote => editTarget === lote.nodeId && !isReadOnly
              ? <EditCard key={lote.nodeId} lote={lote} onSave={fields => handleEdit(lote, fields)} onCancel={() => setEditTarget(null)} />
              : <LoteCard key={lote.nodeId} lote={lote} onEdit={() => setEditTarget(lote.nodeId)} onDelete={() => setDeleteTarget(lote)} readOnly={isReadOnly} />
            )}
          </div>
        )}
      </SectionCard>
      <FlowNote text="<strong>Portaria → Balança → Laboratório → Comercial → Produção → Descanso → Tridecanter → Estoque</strong>" />
    </div>
  );
}