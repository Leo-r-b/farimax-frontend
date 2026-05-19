import * as React from 'react';
import { useState } from 'react';
import { RefreshCw, Check, ArrowRight, Gauge, Droplets, TrendingUp } from 'lucide-react';
import type { Lote } from '../types';
import { StatusBadge } from './ui/StatusBadge';
import { SectionCard, StatsCard, SearchBar, EmptyState, FlowNote } from './ui/SharedUI';
import { updateLote } from '../lib/api';
import { FC, LC } from '../lib/theme';

interface Props { lotes: Lote[]; onRefresh: () => void; }

type TriFase = 'aguardando' | 'alimentando' | 'separando' | 'concluido';
const FASE_CONFIG: Record<TriFase, { label: string; color: string; bg: string }> = {
  aguardando:  { label: 'Aguardando',  color: '#6b8a6b', bg: '#f4f6f4' },
  alimentando: { label: 'Alimentando', color: '#d97706', bg: '#fff8e6' },
  separando:   { label: 'Separando',   color: '#4f46e5', bg: '#eef2ff' },
  concluido:   { label: 'Concluído',   color: '#14532d', bg: '#dcfce7' },
};

function LoteTridecantCard({ lote, onAdvance }: { lote: Lote; onAdvance: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [fase, setFase] = useState<TriFase>('aguardando');
  const [rotacao, setRotacao] = useState('');
  const [vazao, setVazao] = useState('');
  const [obs, setObs] = useState('');
  const [volumeTanqueLimpo, setVolumeTanqueLimpo] = useState(String(lote.volumeTanqueLimpo || ''));
  const [agtReal, setAgtReal] = useState(String(lote.agtReal || ''));
  const [saving, setSaving] = useState(false);

  const handleAvancar = async () => {
    setSaving(true);
    try {
      const agtR = agtReal ? Number(agtReal) : undefined;
      const agtE = lote.agtEstimado;
      const eficiencia = (agtR && agtE && agtE > 0) ? (agtR / agtE) * 100 : undefined;
      await updateLote(lote.nodeId, {
        status: 'estoque', obsGeral: obs || lote.obsGeral,
        volumeTanqueLimpo: volumeTanqueLimpo ? Number(volumeTanqueLimpo) : undefined,
        agtReal: agtR, eficiencia,
        _changedBy: 'tridecanter',
      } as any);
      onAdvance();
    } finally { setSaving(false); }
  };

  const faseCfg = FASE_CONFIG[fase];
  const hasEfficiencyData = lote.agtEstimado && agtReal;

  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden hover:border-indigo-300 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-indigo-700">{lote.lotId}</span>
            <span className="text-xs text-[#1a2e1a] font-medium">{lote.produto}</span>
            {lote.pesoEntrada > 0 && <span className="text-[10px] text-[#9ab09a] tabular-nums">{lote.pesoEntrada.toLocaleString('pt-BR')} kg</span>}
          </div>
          <p className="text-[11px] text-[#6b8a6b] mt-0.5 truncate">{lote.motorista} · {lote.placa}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ color: faseCfg.color, background: faseCfg.bg }}>{faseCfg.label}</span>
          <StatusBadge status={lote.status} size="sm" />
          <button onClick={() => setExpanded(v => !v)} className="text-[#9ab09a] hover:text-indigo-500 transition-colors p-1">{expanded ? '▲' : '▼'}</button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-[#e8ece8] bg-[#f8faf8] px-4 py-4 space-y-3 animate-fade-in">
          <div>
            <label className={LC}>Fase do processo</label>
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(FASE_CONFIG) as TriFase[]).map(f => {
                const cfg = FASE_CONFIG[f];
                const isSel = fase === f;
                return <button key={f} onClick={() => setFase(f)} className="rounded-xl px-3 py-1.5 text-xs font-semibold transition-all border" style={{ color: isSel ? cfg.color : '#9ab09a', background: isSel ? cfg.bg : 'white', borderColor: isSel ? cfg.color + '55' : '#e4eae4' }}>{cfg.label}</button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LC}>Rotação (RPM)</label><div className="relative"><Gauge className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9ab09a]" /><input type="number" className={FC+' pl-8'} placeholder="Ex: 3500" value={rotacao} onChange={e=>setRotacao(e.target.value)} /></div></div>
            <div><label className={LC}>Vazão (L/h)</label><div className="relative"><Droplets className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9ab09a]" /><input type="number" className={FC+' pl-8'} placeholder="Ex: 2000" value={vazao} onChange={e=>setVazao(e.target.value)} /></div></div>
          </div>
          {/* Volume Tanque Limpo + AGT Real */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LC}>Volume Tanque Limpo (L)</label><input type="number" className={FC} placeholder="Ex: 4500" value={volumeTanqueLimpo} onChange={e=>setVolumeTanqueLimpo(e.target.value)} /></div>
            <div><label className={LC}>AGT Real (%)</label><input type="number" step="0.1" className={FC} placeholder="Ex: 85.3" value={agtReal} onChange={e=>setAgtReal(e.target.value)} /></div>
          </div>
          {/* Efficiency preview */}
          {hasEfficiencyData && (
            <div className="rounded-xl border border-[#4a8a42]/30 bg-[#e8f2e8] p-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#2d5a27]" />
              <div>
                <p className="text-[10px] font-semibold text-[#6b8a6b] uppercase tracking-wider">Eficiência Estimada</p>
                <p className="text-sm font-bold text-[#2d5a27]">{((Number(agtReal) / lote.agtEstimado!) * 100).toFixed(1)}%</p>
              </div>
            </div>
          )}
          <div><label className={LC}>Observações do processo</label><textarea className={FC+' resize-none'} rows={2} placeholder="Anotações sobre a separação..." value={obs} onChange={e=>setObs(e.target.value)} /></div>
          <button onClick={handleAvancar} disabled={saving || fase !== 'concluido'} className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 px-4 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Avançando...</> : <><Check className="h-4 w-4" />Concluir → Estoque <ArrowRight className="h-3.5 w-3.5" /></>}
          </button>
          {fase !== 'concluido' && <p className="text-[10px] text-[#9ab09a]">Marque a fase como "Concluído" para avançar ao Estoque.</p>}
        </div>
      )}
    </div>
  );
}

export function TridecantadorModule({ lotes, onRefresh }: Props) {
  const [search, setSearch] = useState('');
  const emProducao = lotes.filter(l => l.status === 'producao');
  const noTridecanter = lotes.filter(l => l.status === 'tridecanter');
  const filtered = noTridecanter.filter(l => {
    const q = search.toLowerCase();
    return !q || l.lotId.toLowerCase().includes(q) || l.placa.toLowerCase().includes(q) || l.motorista.toLowerCase().includes(q) || l.produto.toLowerCase().includes(q);
  });

  const handleChamarDoProducao = async (lote: Lote) => { await updateLote(lote.nodeId, { status: 'tridecanter', _changedBy: 'tridecanter' } as any); onRefresh(); };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatsCard label="Aguard. produção" value={emProducao.length} color="#7c2d00" bg="#fff3e8" border="#f9731644" />
        <StatsCard label="No Tridecanter" value={noTridecanter.length} color="#4f46e5" bg="#eef2ff" border="#4f46e544" />
        <StatsCard label="Concluídos" value={lotes.filter(l=>['estoque','concluido'].includes(l.status)).length} color="#14532d" bg="#dcfce7" border="#22c55e44" />
      </div>

      {emProducao.length > 0 && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 space-y-2">
          <p className="text-xs font-bold text-orange-700 flex items-center gap-2"><RefreshCw className="h-4 w-4" />Prontos para o Tridecanter ({emProducao.length})</p>
          {emProducao.map(lote => (
            <div key={lote.nodeId} className="flex items-center justify-between gap-3 bg-white rounded-xl border border-orange-100 px-4 py-2.5">
              <div className="flex-1 min-w-0"><span className="font-mono text-xs font-bold text-orange-700">{lote.lotId}</span><span className="text-xs text-[#6b8a6b] ml-2">{lote.produto} · {lote.placa}</span></div>
              <button onClick={()=>handleChamarDoProducao(lote)} className="flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 px-3 py-1.5 text-xs font-semibold text-white transition-all whitespace-nowrap">Enviar ao tridecanter →</button>
            </div>
          ))}
        </div>
      )}

      <SectionCard icon={<RefreshCw className="h-4 w-4 text-indigo-600" />} title="Separação Tridecanter" badge={`${noTridecanter.length} lote(s)`} action={<SearchBar value={search} onChange={setSearch} placeholder="Buscar lote, placa..." />}>
        {filtered.length === 0 ? (
          <EmptyState icon={<RefreshCw className="h-8 w-8" />} message={search ? 'Nenhum resultado encontrado' : 'Nenhum lote no tridecanter'} />
        ) : (
          <div className="space-y-2">{filtered.map(lote => <LoteTridecantCard key={lote.nodeId} lote={lote} onAdvance={onRefresh} />)}</div>
        )}
      </SectionCard>
      <FlowNote text="Fluxo: <strong>... Produção → Tridecanter → Estoque</strong>" />
    </div>
  );
}