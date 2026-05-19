import * as React from 'react';
import { useState } from 'react';
import { Scale, ArrowRight, Truck, Check, Printer, ChevronDown, ChevronUp, Clock, Weight, FileText, Pencil, AlertTriangle, ShieldCheck, ShieldX } from 'lucide-react';
import type { Lote, Analiselab } from '../types';
import { StatusBadge } from './ui/StatusBadge';
import { SectionCard, StatsCard, EmptyState, FlowNote } from './ui/SharedUI';
import { updateLote, fetchLoteAudit } from '../lib/api';
import { FC, LC } from '../lib/theme';
import { toast } from 'sonner';

interface Props { lotes: Lote[]; analises: Analiselab[]; onRefresh: () => void; }

function formatDT(ts?: string) {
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

function formatKg(v?: number | null) {
  if (v == null) return '—';
  return v.toLocaleString('pt-BR');
}

// ─── Audit Log Entry ─────────────────────────────────────────────────────────

interface AuditEntry {
  id: string;
  lot_id: string;
  field: string;
  old_value: string;
  new_value: string;
  changed_by: string;
  changed_at: string;
}

function AuditLogModal({ entries, onClose }: { entries: AuditEntry[]; onClose: () => void }) {
  const fieldLabels: Record<string, string> = { peso_bruto: 'Peso Bruto', peso_tara: 'Peso Tara' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-[#d4dbd4] bg-white shadow-2xl overflow-hidden max-h-[80vh]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e8ece8] bg-[#f8faf8]">
          <h3 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[#d97706]" />Histórico de Alterações de Peso</h3>
          <button onClick={onClose} className="text-[#6b8a6b] hover:text-[#1a2e1a] text-lg font-bold leading-none">&times;</button>
        </div>
        <div className="overflow-y-auto max-h-[60vh] p-4 space-y-2">
          {entries.length === 0 ? (
            <p className="text-center text-sm text-[#9ab09a] py-8">Nenhuma alteração registrada</p>
          ) : entries.map(e => (
            <div key={e.id} className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#2d5a27]">{fieldLabels[e.field] || e.field}</span>
                <span className="text-[10px] text-[#9ab09a] font-mono">{formatDT(e.changed_at)}</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-red-500 line-through font-mono">{Number(e.old_value || 0).toLocaleString('pt-BR')} kg</span>
                <span className="text-[#9ab09a]">→</span>
                <span className="text-sm text-[#2d5a27] font-bold font-mono">{Number(e.new_value || 0).toLocaleString('pt-BR')} kg</span>
              </div>
              <p className="text-[10px] text-[#9ab09a] mt-0.5">Operador: {e.changed_by || '—'}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Professional A4 Two-Via Ticket ───────────────────────────────────────────

function TicketOverlay({ lote, onClose }: { lote: Lote; onClose: () => void }) {
  const bruto = lote.pesoBruto ?? 0;
  const tara = lote.pesoTara ?? 0;
  const liquido = lote.pesoLiquido ?? Math.max(0, bruto - tara);

  const viaData = (viaLabel: string) => (
    <div className="ticket-via">
      {/* Header */}
      <div className="ticket-header">
        <div className="ticket-logo">FARIMAX</div>
        <div className="ticket-subtitle">Indústria de Óleos e Farinhas</div>
        <div className="ticket-via-label">{viaLabel}</div>
      </div>

      {/* Lote + Data */}
      <div className="ticket-row-bar">
        <div><span className="ticket-label">Lote:</span> <strong className="ticket-mono">{lote.lotId}</strong></div>
        <div><span className="ticket-label">Produto:</span> <strong>{lote.produto}</strong></div>
      </div>

      {/* Dados do Veículo */}
      <div className="ticket-section">
        <div className="ticket-section-title">Dados do Veículo</div>
        <table className="ticket-table">
          <tbody>
            <tr><td className="ticket-label-cell">Motorista</td><td className="ticket-value-cell">{lote.motorista || '—'}</td><td className="ticket-label-cell">Fornecedor</td><td className="ticket-value-cell">{lote.fornecedor || '—'}</td></tr>
            <tr><td className="ticket-label-cell">Placa Cavalo</td><td className="ticket-value-cell ticket-mono">{lote.placa || '—'}</td><td className="ticket-label-cell">Placa Carreta</td><td className="ticket-value-cell ticket-mono">{lote.placaCarreta || '—'}</td></tr>
            <tr><td className="ticket-label-cell">Chegada</td><td className="ticket-value-cell ticket-mono">{formatDT(lote.dataEntrada || lote.createdAt)}</td><td className="ticket-label-cell">Saída</td><td className="ticket-value-cell ticket-mono">{formatDT(lote.horaSaida)}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Dados de Pesagem */}
      <div className="ticket-section">
        <div className="ticket-section-title">Dados de Pesagem</div>
        <table className="ticket-table">
          <tbody>
            <tr><td className="ticket-label-cell">Peso Bruto (Pesagem Inicial)</td><td className="ticket-value-cell ticket-mono ticket-weight">{formatKg(bruto)} kg</td><td className="ticket-label-cell">Horário P1</td><td className="ticket-value-cell ticket-mono">{formatDT(lote.dataPesagem1)}</td></tr>
            <tr><td className="ticket-label-cell">Peso Tara (Pesagem Final)</td><td className="ticket-value-cell ticket-mono ticket-weight">{formatKg(tara)} kg</td><td className="ticket-label-cell">Horário P2</td><td className="ticket-value-cell ticket-mono">{formatDT(lote.dataPesagem2)}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Peso Líquido */}
      <div className="ticket-net-weight">
        <span>Peso Líquido da Carga</span>
        <strong>{formatKg(liquido)} kg</strong>
      </div>

      {/* Assinaturas */}
      <div className="ticket-signatures">
        <div className="ticket-sig-box">
          <div className="ticket-sig-line"></div>
          <span>Operador da Balança</span>
        </div>
        <div className="ticket-sig-box">
          <div className="ticket-sig-line"></div>
          <span>Motorista</span>
        </div>
      </div>
    </div>
  );

  const handlePrint = () => {
    const el = document.getElementById('ticket-print-area');
    if (!el) return;
    const win = window.open('', '_blank', 'width=800,height=1000');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Ticket de Pesagem — ${lote.lotId}</title>
<style>
  @page { size: A4; margin: 1.5cm; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-size: 11px; color: #1a2e1a; }
  .ticket-page { width: 100%; }
  .ticket-via { border: 2px solid #1a2e1a; padding: 12px; margin-bottom: 14mm; }
  .ticket-header { text-align: center; border-bottom: 2px solid #2d5a27; padding-bottom: 8px; margin-bottom: 10px; }
  .ticket-logo { font-size: 22px; font-weight: 800; letter-spacing: 3px; color: #2d5a27; }
  .ticket-subtitle { font-size: 9px; color: #6b8a6b; letter-spacing: 1px; }
  .ticket-via-label { display: inline-block; background: #2d5a27; color: #fff; font-size: 9px; font-weight: 700; padding: 2px 10px; margin-top: 6px; letter-spacing: 1px; border-radius: 2px; }
  .ticket-row-bar { display: flex; justify-content: space-between; background: #f0f2f0; padding: 6px 10px; margin-bottom: 8px; border-radius: 3px; font-size: 11px; }
  .ticket-section { margin-bottom: 8px; }
  .ticket-section-title { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #2d5a27; border-bottom: 1px solid #d4dbd4; padding-bottom: 3px; margin-bottom: 5px; }
  .ticket-table { width: 100%; border-collapse: collapse; }
  .ticket-table td { padding: 4px 6px; border-bottom: 1px solid #e8ece8; font-size: 11px; }
  .ticket-label-cell { color: #6b8a6b; font-weight: 600; width: 30%; }
  .ticket-value-cell { color: #1a2e1a; }
  .ticket-mono { font-family: 'Consolas', 'Courier New', monospace; font-weight: 700; }
  .ticket-weight { font-size: 12px; }
  .ticket-net-weight { display: flex; justify-content: space-between; align-items: center; background: #e8f2e8; border: 2px solid #2d5a27; padding: 10px 14px; margin: 10px 0; border-radius: 4px; }
  .ticket-net-weight span { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #2d5a27; font-weight: 700; }
  .ticket-net-weight strong { font-size: 22px; color: #2d5a27; font-family: 'Consolas', 'Courier New', monospace; }
  .ticket-signatures { display: flex; justify-content: space-between; margin-top: 14px; }
  .ticket-sig-box { width: 42%; text-align: center; }
  .ticket-sig-line { border-top: 1px solid #1a2e1a; margin-bottom: 4px; margin-top: 28px; }
  .ticket-sig-box span { font-size: 9px; color: #6b8a6b; }
  .ticket-label { font-weight: 600; color: #6b8a6b; }
</style></head><body>`);
    win.document.write(el.innerHTML);
    win.document.write('</body></html>');
    win.document.close();
    win.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-[#d4dbd4] bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e8ece8] bg-[#f8faf8] flex-shrink-0">
          <h2 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2"><FileText className="h-4 w-4 text-[#2d5a27]" />Ticket de Pesagem — Duas Vias A4</h2>
          <button onClick={onClose} className="text-[#6b8a6b] hover:text-[#1a2e1a] transition-colors text-lg font-bold leading-none">&times;</button>
        </div>
        <div className="overflow-y-auto flex-1 p-4">
          <div id="ticket-print-area" className="ticket-page">
            {viaData('1ª VIA — MOTORISTA')}
            {viaData('2ª VIA — EMPRESA')}
          </div>
        </div>
        <div className="px-5 py-3 border-t border-[#e8ece8] bg-[#f8faf8] flex gap-2 flex-shrink-0">
          <button onClick={handlePrint} className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
            <Printer className="h-4 w-4" />Imprimir Ticket A4
          </button>
          <button onClick={onClose} className="rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] px-4 py-2.5 text-sm text-[#6b8a6b] transition-all">Fechar</button>
        </div>
      </div>
    </div>
  );
}

// ─── Patio Truck Card ──────────────────────────────────────────────────────────

function PatioCard({ lote, selected, onSelect }: { lote: Lote; selected: boolean; onSelect: () => void }) {
  return (
    <button onClick={onSelect}
      className={`w-full text-left rounded-xl border-2 px-4 py-3 transition-all ${selected ? 'border-[#2d5a27] bg-[#e8f2e8] shadow-sm' : 'border-[#e8ece8] bg-white hover:border-[#4a8a42]/50 hover:shadow-sm'}`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${selected ? 'bg-[#2d5a27]/10' : 'bg-[#f0f2f0]'}`}>
          <Truck className={`h-[18px] w-[18px] ${selected ? 'text-[#2d5a27]' : 'text-[#9ab09a]'}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold text-[#2d5a27] leading-tight">{lote.lotId}</span>
            <StatusBadge status={lote.status} size="sm" />
          </div>
          <p className="text-[10px] text-[#6b8a6b] truncate leading-snug mt-0.5">{lote.placa} · {lote.produto}</p>
        </div>
      </div>
      {lote.pesoBruto ? (
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#2d5a27] font-semibold leading-none">
          <Check className="h-3 w-3" /> P1: {lote.pesoBruto.toLocaleString('pt-BR')} kg
          {lote.pesoTara ? <span className="ml-1">| P2: {lote.pesoTara.toLocaleString('pt-BR')} kg</span> : ''}
        </div>
      ) : (
        <div className="mt-2 text-[10px] text-[#d97706] font-semibold leading-none">Aguardando pesagem</div>
      )}
    </button>
  );
}

// ─── 1st Weighing Panel (balanca status) ─────────────────────────────────────

function FirstWeighingPanel({ lote, onRefresh, lotes }: { lote: Lote; onRefresh: () => void; lotes: Lote[] }) {
  const [peso1, setPeso1] = useState(lote.pesoBruto ? String(lote.pesoBruto) : '');
  const [saving, setSaving] = useState(false);
  const [showPlacaCarreta, setShowPlacaCarreta] = useState(false);
  const [placaCarreta, setPlacaCarreta] = useState(lote.placaCarreta || '');
  const [showAudit, setShowAudit] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [editing1, setEditing1] = useState(false);

  const step1Done = !!lote.pesoBruto || !!lote.dataPesagem1;

  const handlePeso1 = async () => {
    if (!peso1 || Number(peso1) <= 0) return;
    setSaving(true);
    try {
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await updateLote(lote.nodeId, { pesoBruto: Number(peso1), pesoEntrada: Number(peso1), dataPesagem1: now, status: 'balanca', ...(placaCarreta ? { placaCarreta } : {}), _changedBy: 'balanca' } as any);
      setEditing1(false);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao salvar pesagem', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    } finally { setSaving(false); }
  };

  const handleAdvance = async () => {
    try {
      await updateLote(lote.nodeId, { status: 'laboratorio', _changedBy: 'balanca' });
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao avançar lote', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  const handleViewAudit = async () => {
    try {
      const entries = await fetchLoteAudit(lote.nodeId);
      setAuditEntries(entries);
      setShowAudit(true);
    } catch (err: any) {
      toast.error('Falha ao carregar histórico', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  return (
    <>
      {showAudit && <AuditLogModal entries={auditEntries} onClose={() => setShowAudit(false)} />}

      <div className="rounded-2xl border-2 border-[#065f46]/30 bg-white overflow-hidden shadow-md">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#065f46] to-[#2d5a27] px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold leading-tight">{lote.lotId}</p>
              <p className="text-xs text-white/80 mt-0.5 leading-snug">{lote.motorista} · {lote.produto}</p>
            </div>
            <div className="flex-shrink-0">
              <StatusBadge status={lote.status} size="sm" />
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/90">
            <span><strong>Placa:</strong> {lote.placa}</span>
            {lote.placaCarreta && <span><strong>Carreta:</strong> {lote.placaCarreta}</span>}
            <span><strong>Fornecedor:</strong> {lote.fornecedor}</span>
            <span><strong>Chegada:</strong> {formatDT(lote.dataEntrada || lote.createdAt)}</span>
          </div>
        </div>

        {/* Placa da Carreta */}
        <div className="px-5 pt-4">
          <button onClick={() => setShowPlacaCarreta(v => !v)} className="text-[10px] text-[#2d5a27] font-semibold flex items-center gap-1 hover:underline">
            {showPlacaCarreta ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {lote.placaCarreta ? `Carreta: ${lote.placaCarreta} (editar)` : 'Adicionar placa da carreta'}
          </button>
          {showPlacaCarreta && (
            <div className="mt-2 flex gap-2 items-end">
              <div className="flex-1">
                <label className={LC}>Placa da Carreta</label>
                <input className={FC} placeholder="ABC-1D23" value={placaCarreta}
                  onChange={e => setPlacaCarreta(e.target.value.toUpperCase())} />
              </div>
              <button onClick={async () => { await updateLote(lote.nodeId, { placaCarreta, _changedBy: 'balanca' }); onRefresh(); setShowPlacaCarreta(false); }}
                className="rounded-xl bg-[#f4f6f4] border border-[#d0dcd0] hover:bg-[#e8ece8] px-3 py-2.5 text-xs font-semibold text-[#3d5c3d] transition-all">Salvar</button>
            </div>
          )}
        </div>

        {/* Step 1: Peso Bruto */}
        <div className="px-5 pt-4 pb-2">
          <div className={`rounded-xl border-2 p-4 transition-all ${step1Done ? 'border-[#2d5a27]/30 bg-[#f0faf0]' : 'border-[#d97706]/40 bg-[#fff8e6]'}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${step1Done ? 'bg-[#2d5a27] text-white' : 'bg-[#d97706] text-white'}`}>1</div>
              <span className="text-sm font-bold text-[#1a2e1a]">Pesagem Inicial — Peso Bruto</span>
              {step1Done && !editing1 && <button onClick={() => setEditing1(true)} className="ml-auto text-[#6b8a6b] hover:text-[#2d5a27] transition-colors" title="Editar peso"><Pencil className="h-3.5 w-3.5" /></button>}
              {step1Done && <Check className="h-4 w-4 text-[#2d5a27]" />}
            </div>

            {step1Done && !editing1 ? (
              <div className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-[#2d5a27]/20">
                <div>
                  <p className="text-[10px] text-[#9ab09a] uppercase tracking-wider">Peso Bruto Registrado</p>
                  <p className="text-lg font-bold text-[#2d5a27] font-mono">{(lote.pesoBruto ?? 0).toLocaleString('pt-BR')} kg</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#9ab09a]">Horário</p>
                  <p className="text-xs font-mono text-[#3d5c3d]">{formatDT(lote.dataPesagem1)}</p>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className={LC}>Peso Bruto (kg) *</label>
                  <input type="number" className={FC + ' text-lg font-mono font-bold'} placeholder="Ex: 28000" value={peso1} onChange={e => setPeso1(e.target.value)}
                    autoFocus={!step1Done || editing1} />
                </div>
                <button onClick={handlePeso1} disabled={saving || !peso1 || Number(peso1) <= 0}
                  className="flex items-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20 whitespace-nowrap">
                  {saving ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Salvando...</> : step1Done ? <><Check className="h-4 w-4" />Atualizar</> : <><Scale className="h-4 w-4" />Capturar Peso</>}
                </button>
                {editing1 && <button onClick={() => { setEditing1(false); setPeso1(lote.pesoBruto ? String(lote.pesoBruto) : ''); }} className="rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] px-3 py-2.5 text-xs text-[#6b8a6b] transition-all">Cancelar</button>}
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 pb-4 pt-2 flex flex-wrap gap-2">
          {step1Done && (
            <button onClick={handleAdvance}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-3 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
              <ArrowRight className="h-4 w-4" />Enviar p/ Laboratório
            </button>
          )}
          <button onClick={handleViewAudit}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] px-3 py-2 text-xs font-semibold text-[#6b8a6b] transition-all">
            <Clock className="h-3.5 w-3.5" />Histórico
          </button>
        </div>
      </div>
    </>
  );
}

// ─── 2nd Weighing Panel (pesagem_final status) ────────────────────────────────

function FinalWeighingPanel({ lote, analise, onRefresh, lotes }: { lote: Lote; analise?: Analiselab | null; onRefresh: () => void; lotes: Lote[] }) {
  const [peso2, setPeso2] = useState(lote.pesoTara ? String(lote.pesoTara) : '');
  const [saving, setSaving] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [editing2, setEditing2] = useState(false);

  const step2Done = !!lote.pesoTara || !!lote.dataPesagem2;
  const blocked = !lote.cargaConcluida;

  const pesoBruto = lote.pesoBruto ?? 0;
  const pesoTara = lote.pesoTara ?? Number(peso2) ?? 0;
  const pesoLiquido = step2Done ? Math.max(0, pesoBruto - pesoTara) : null;

  const handlePeso2 = async () => {
    if (!peso2 || Number(peso2) <= 0) return;
    setSaving(true);
    try {
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await updateLote(lote.nodeId, { pesoTara: Number(peso2), pesoSaida: Number(peso2), dataPesagem2: now, _changedBy: 'balanca' } as any);
      setEditing2(false);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao salvar pesagem', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    } finally { setSaving(false); }
  };

  const handleGenerateTicket = async () => {
    try {
      const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      await updateLote(lote.nodeId, { horaSaida: now, _changedBy: 'balanca' });
      await onRefresh();
      setShowTicket(true);
    } catch (err: any) {
      toast.error('Falha ao gerar ticket', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  const handleAdvanceToProducao = async () => {
    try {
      await updateLote(lote.nodeId, { status: 'producao', _changedBy: 'balanca' });
      toast.success('Lote enviado para Produção!');
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao avançar lote', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  const handleViewAudit = async () => {
    try {
      const entries = await fetchLoteAudit(lote.nodeId);
      setAuditEntries(entries);
      setShowAudit(true);
    } catch (err: any) {
      toast.error('Falha ao carregar histórico', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  const ticketLote = showTicket ? (lotes.find(l => l.nodeId === lote.nodeId) ?? lote) : lote;

  return (
    <>
      {showTicket && <TicketOverlay lote={ticketLote} onClose={() => setShowTicket(false)} />}
      {showAudit && <AuditLogModal entries={auditEntries} onClose={() => setShowAudit(false)} />}

      <div className="rounded-2xl border-2 border-[#0e7490]/30 bg-white overflow-hidden shadow-md">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0e7490] to-[#15572a] px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold leading-tight">{lote.lotId} <span className="text-white/70 text-xs font-normal">— Pesagem Final</span></p>
              <p className="text-xs text-white/80 mt-0.5 leading-snug">{lote.motorista} · {lote.produto}</p>
            </div>
            <div className="flex-shrink-0">
              <StatusBadge status={lote.status} size="sm" />
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/90">
            <span><strong>Placa:</strong> {lote.placa}</span>
            {lote.placaCarreta && <span><strong>Carreta:</strong> {lote.placaCarreta}</span>}
            <span><strong>Fornecedor:</strong> {lote.fornecedor}</span>
          </div>
        </div>

        {/* 1st Weighing Summary */}
        <div className="px-5 pt-4">
          <div className="rounded-xl border border-[#065f46]/20 bg-[#f0faf0] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d5a27] mb-2">Pesagem Inicial</p>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[#9ab09a]">Peso Bruto</p>
                <p className="font-bold text-[#1a2e1a] font-mono">{(lote.pesoBruto ?? 0).toLocaleString('pt-BR')} kg</p>
              </div>
              <div>
                <p className="text-[#9ab09a]">Horário</p>
                <p className="font-mono text-[#3d5c3d]">{formatDT(lote.dataPesagem1)}</p>
              </div>
              <div>
                <p className="text-[#9ab09a]">Entrada</p>
                <p className="font-mono text-[#3d5c3d]">{formatDT(lote.dataEntrada || lote.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lab Data Summary */}
        {analise && (
          <div className="px-5 pt-3">
            <div className="rounded-xl border border-[#7a4f00]/20 bg-[#fff8e6] p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7a4f00] mb-2">Dados Laboratoriais</p>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <p className="text-[#9ab09a]">AGT</p>
                  <p className="font-bold text-[#1a2e1a]">{analise.agt}%</p>
                </div>
                <div>
                  <p className="text-[#9ab09a]">Umid./Imp.</p>
                  <p className="font-bold text-[#1a2e1a]">{analise.umidadeImpureza || '—'}</p>
                </div>
                <div>
                  <p className="text-[#9ab09a]">Cor</p>
                  <p className="font-bold text-[#1a2e1a]">{analise.cor}</p>
                </div>
                <div>
                  <p className="text-[#9ab09a]">pH Produto</p>
                  <p className="font-bold text-[#1a2e1a]">{analise.phProduto ?? '—'}</p>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {analise.resultado === 'aprovado' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2d5a27]"><ShieldCheck className="h-3.5 w-3.5" /> Laudo Aprovado</span>
                ) : analise.resultado === 'reprovado' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#ef4444]"><ShieldX className="h-3.5 w-3.5" /> Laudo Reprovado</span>
                ) : (
                  <span className="text-xs text-[#9ab09a]">Resultado: {analise.resultado}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Commercial Decision */}
        <div className="px-5 pt-3">
          <div className="rounded-xl border border-[#1a4a7a]/20 bg-[#e6f0ff] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#1a4a7a] mb-1">Decisão Comercial</p>
            <p className="text-sm font-bold">
              {lote.decisaoComercial === 'aprovado' ? (
                <span className="text-[#2d5a27] flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> Carga Aprovada</span>
              ) : lote.decisaoComercial === 'recusado' ? (
                <span className="text-[#ef4444] flex items-center gap-1.5"><ShieldX className="h-4 w-4" /> Carga Recusada</span>
              ) : (
                <span className="text-[#d97706]">Pendente</span>
              )}
            </p>
          </div>
        </div>

        {/* Blocked alert */}
        {blocked && (
          <div className="px-5 pt-3">
            <div className="rounded-xl border-2 border-[#d97706]/50 bg-[#fff8e6] p-3 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-[#d97706] flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#a35a00]">Aguardando Carga Concluída</p>
                <p className="text-xs text-[#9ab09a]">A 2ª pesagem será desbloqueada quando Produção confirmar a descarga.</p>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Peso Tara */}
        <div className="px-5 py-3">
          <div className={`rounded-xl border-2 p-4 transition-all ${blocked ? 'border-[#d4dbd4] bg-[#f4f6f4] opacity-60' : step2Done ? 'border-[#2d5a27]/30 bg-[#f0faf0]' : 'border-[#0e7490]/40 bg-[#ecfeff]'}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${step2Done ? 'bg-[#2d5a27] text-white' : blocked ? 'bg-[#d4dbd4] text-[#9ab09a]' : 'bg-[#0e7490] text-white'}`}>2</div>
              <span className={`text-sm font-bold ${blocked ? 'text-[#9ab09a]' : 'text-[#1a2e1a]'}`}>Pesagem Final — Peso Tara</span>
              {step2Done && !editing2 && !blocked && <button onClick={() => setEditing2(true)} className="ml-auto text-[#6b8a6b] hover:text-[#2d5a27] transition-colors" title="Editar peso"><Pencil className="h-3.5 w-3.5" /></button>}
              {step2Done && <Check className="h-4 w-4 text-[#2d5a27]" />}
            </div>
            {blocked ? (
              <p className="text-xs text-[#9ab09a]">Desbloqueado após confirmação de Carga Concluída pela Produção.</p>
            ) : step2Done && !editing2 ? (
              <div className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-[#2d5a27]/20">
                <div>
                  <p className="text-[10px] text-[#9ab09a] uppercase tracking-wider">Peso Tara Registrado</p>
                  <p className="text-lg font-bold text-[#2d5a27] font-mono">{(lote.pesoTara ?? 0).toLocaleString('pt-BR')} kg</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#9ab09a]">Horário</p>
                  <p className="text-xs font-mono text-[#3d5c3d]">{formatDT(lote.dataPesagem2)}</p>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className={LC}>Peso Tara / Vazio (kg) *</label>
                  <input type="number" className={FC + ' text-lg font-mono font-bold'} placeholder="Ex: 12000" value={peso2} onChange={e => setPeso2(e.target.value)}
                    autoFocus={editing2} disabled={blocked} />
                </div>
                <button onClick={handlePeso2} disabled={saving || !peso2 || Number(peso2) <= 0 || blocked}
                  className="flex items-center gap-2 rounded-xl bg-[#0e7490] hover:bg-[#0c5e74] disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#0e7490]/20 whitespace-nowrap">
                  {saving ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Salvando...</> : step2Done ? <><Check className="h-4 w-4" />Atualizar</> : <><Scale className="h-4 w-4" />Capturar Peso</>}
                </button>
                {editing2 && <button onClick={() => { setEditing2(false); setPeso2(lote.pesoTara ? String(lote.pesoTara) : ''); }} className="rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] px-3 py-2.5 text-xs text-[#6b8a6b] transition-all">Cancelar</button>}
              </div>
            )}
          </div>
        </div>

        {/* Result: Peso Líquido */}
        {step2Done && pesoLiquido !== null && !blocked && (
          <div className="px-5 pb-2">
            <div className="rounded-xl border-2 border-[#2d5a27] bg-gradient-to-r from-[#e8f2e8] to-[#f0faf0] p-4 text-center">
              <p className="text-[10px] uppercase tracking-wider text-[#2d5a27] font-semibold mb-1">Peso Líquido da Carga</p>
              <p className="text-3xl font-bold text-[#2d5a27] font-mono">{pesoLiquido!.toLocaleString('pt-BR')} <span className="text-lg">kg</span></p>
              <p className="text-[10px] text-[#6b8a6b] mt-1">{pesoBruto.toLocaleString('pt-BR')} (bruto) − {pesoTara.toLocaleString('pt-BR')} (tara)</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="px-5 pb-4 pt-2 flex flex-wrap gap-2">
          {step2Done && !blocked && (
            <>
              <button onClick={handleGenerateTicket}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#065f46] hover:bg-[#064e3b] py-3 text-sm font-bold text-white transition-all shadow-md shadow-[#065f46]/20">
                <FileText className="h-4 w-4" />Gerar Ticket
              </button>
              <button onClick={handleAdvanceToProducao}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] py-3 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
                <ArrowRight className="h-4 w-4" />Enviar p/ Produção
              </button>
            </>
          )}
          <button onClick={handleViewAudit}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] px-3 py-2 text-xs font-semibold text-[#6b8a6b] transition-all">
            <Clock className="h-3.5 w-3.5" />Histórico
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Main Module ───────────────────────────────────────────────────────────────

export function BalancaModule({ lotes, analises, onRefresh }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const patioLotes = lotes.filter(l => l.status === 'portaria');
  const balancaLotes = lotes.filter(l => l.status === 'balanca');
  const pesagemFinalLotes = lotes.filter(l => l.status === 'pesagem_final');
  const selectedLote = lotes.find(l => l.nodeId === selectedId) ?? null;

  const handleChamarBalanca = async (lote: Lote) => {
    try {
      await updateLote(lote.nodeId, { status: 'balanca', _changedBy: 'balanca' });
      setSelectedId(lote.nodeId);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao chamar caminhão', { description: err?.code === 'ERR_NETWORK' ? 'Servidor não encontrado.' : `Erro: ${err?.message || 'desconhecido'}`, duration: 5000 });
    }
  };

  // Find the analysis for a lote
  const getAnalise = (lote: Lote) => analises.find(a => a.lotId === lote.lotId) ?? null;

  return (
    <div className="space-y-5">
      {/* Sticky stats bar */}
      <div className="sticky top-0 z-10 bg-[#f0f2f0] py-3 -mx-1 px-1">
        <div className="grid grid-cols-4 gap-3">
          <StatsCard label="No Pátio" value={patioLotes.length} color="#a35a00" bg="#fff7ed" border="#f9731644" />
          <StatsCard label="Na Balança" value={balancaLotes.length} color="#2d5a27" bg="#e8f2e8" border="#4a8a4244" />
          <StatsCard label="Pesagem Final" value={pesagemFinalLotes.length} color="#0e7490" bg="#ecfeff" border="#06b6d444" />
          <StatsCard label="Pesados Hoje" value={lotes.filter(l => l.dataPesagem1 && l.createdAt && l.createdAt.startsWith(new Date().toISOString().split('T')[0])).length} color="#15572a" bg="#dcfce7" border="#22c55e44" />
        </div>
      </div>

      <div className="flex gap-5 flex-col lg:flex-row">
        {/* Pátio Visual — Sidebar */}
        <div className="w-full lg:w-72 flex-shrink-0">
          <SectionCard icon={<Truck className="h-4 w-4 text-[#a35a00]" />} title="Caminhões no Pátio" badge={`${patioLotes.length + balancaLotes.length}`} className="!p-0">
            <div className="max-h-[60vh] overflow-y-auto space-y-2.5 p-3">
              {patioLotes.length === 0 && balancaLotes.length === 0 ? (
                <EmptyState icon={<Truck className="h-8 w-8" />} message="Nenhum caminhão aguardando" />
              ) : (
                <>
                  {balancaLotes.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d5a27] px-1">Na Balança</p>
                      {balancaLotes.map(lote => (
                        <PatioCard key={lote.nodeId} lote={lote} selected={selectedId === lote.nodeId} onSelect={() => setSelectedId(lote.nodeId)} />
                      ))}
                    </div>
                  )}
                  {patioLotes.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#d97706] px-1">Aguardando</p>
                      {patioLotes.map(lote => (
                        <div key={lote.nodeId} className="rounded-xl border border-[#d9770633] bg-[#fff8e6] px-4 py-3 hover:border-[#d97706] transition-all">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-[#d97706]/10">
                              <Truck className="h-[18px] w-[18px] text-[#d97706]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-mono text-[11px] font-bold text-[#a35a00] leading-tight">{lote.lotId}</p>
                              <p className="text-[10px] text-[#6b8a6b] truncate leading-snug">{lote.placa} · {lote.produto}</p>
                            </div>
                          </div>
                          <button onClick={() => handleChamarBalanca(lote)}
                            className="mt-2.5 w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] py-2 text-[11px] font-bold text-white leading-none transition-all">
                            <Scale className="h-3 w-3" />Chamar para Balança
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </SectionCard>

          {/* Pesagem Final queue */}
          {pesagemFinalLotes.length > 0 && (
            <SectionCard icon={<Scale className="h-4 w-4 text-[#0e7490]" />} title="Pesagem Final (Retorno)" badge={`${pesagemFinalLotes.length}`} className="!p-0 mt-4">
              <div className="max-h-[30vh] overflow-y-auto space-y-2 p-3">
                {pesagemFinalLotes.map(lote => (
                  <PatioCard key={lote.nodeId} lote={lote} selected={selectedId === lote.nodeId} onSelect={() => setSelectedId(lote.nodeId)} />
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        {/* Weighing Area — Main */}
        <div className="flex-1 min-w-0">
          {selectedLote ? (
            selectedLote.status === 'pesagem_final' ? (
              <FinalWeighingPanel key={selectedLote.nodeId} lote={selectedLote} analise={getAnalise(selectedLote)} onRefresh={onRefresh} lotes={lotes} />
            ) : (
              <FirstWeighingPanel key={selectedLote.nodeId} lote={selectedLote} onRefresh={onRefresh} lotes={lotes} />
            )
          ) : (
            <SectionCard icon={<Scale className="h-4 w-4 text-[#2d5a27]" />} title="Pesagem" badge="Selecione um caminhão">
              <div className="py-12 text-center">
                <Scale className="h-12 w-12 text-[#d4dbd4] mx-auto mb-3" />
                <p className="text-sm text-[#6b8a6b]">Selecione um caminhão no painel ao lado</p>
                <p className="text-xs text-[#9ab09a] mt-1">Clique em "Chamar para Balança" ou selecione um que já está na balança</p>
              </div>
            </SectionCard>
          )}
        </div>
      </div>

      <FlowNote text="Fluxo: <strong>Portaria → Pesagem Inicial → Laboratório → Comercial → Produção → Pesagem Final → Produção</strong>" />
    </div>
  );
}