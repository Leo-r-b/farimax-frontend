import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Cog, ArrowRight, Scale, Thermometer, Droplets, Gauge, Beaker } from 'lucide-react';
import type { Lote, Reator, Analiselab, TanquePulmao, TanqueResumo, ReactorBatch, AcidificationCycle, RestTankBatch, ReanalysisRequest, ProducaoData } from '../types';
import { StatusBadge } from './ui/StatusBadge';
import { SectionCard, StatsCard, FlowNote } from './ui/SharedUI';
import { updateLote, fetchTanqueResumo, fetchBateladas, fetchDescansoBateladas, fetchReanalisesPendentes, fetchTankComposition } from '../lib/api';
import { onProducaoUpdate } from '../lib/socket';
import { ReatorStateMachineCard } from './producao/ReatorStateMachineCard';
import { DescansoTimerPanel } from './producao/DescansoTimerPanel';
import { EfficiencyReportPanel } from './producao/EfficiencyReportPanel';

interface Props {
  lotes: Lote[];
  reatores: Reator[];
  analises: Analiselab[];
  tanquePulmao: TanquePulmao[];
  onRefresh: () => void;
}

function LoteProducaoCard({ lote, onAdvance }: { lote: Lote; onAdvance: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleCargaConcluida = async () => {
    setSaving(true);
    try {
      await updateLote(lote.nodeId, { cargaConcluida: true, status: 'pesagem_final', _changedBy: 'producao' } as any);
      onAdvance();
    } catch (err: any) {
      console.error('[Producao] handleCargaConcluida error:', err);
    } finally { setSaving(false); }
  };

  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden hover:border-orange-300 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-orange-700">{lote.lotId}</span>
            <span className="text-xs text-[#1a2e1a] font-medium">{lote.produto}</span>
            {lote.pesoEntrada > 0 && <span className="text-[10px] text-[#9ab09a] tabular-nums">{lote.pesoEntrada.toLocaleString('pt-BR')} kg</span>}
          </div>
          <p className="text-[11px] text-[#6b8a6b] mt-0.5 truncate">{lote.fornecedor} · {lote.placa}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={lote.status} size="sm" />
          <button onClick={() => setExpanded(v => !v)} className="text-[#9ab09a] hover:text-orange-500 transition-colors p-1">{expanded ? '▲' : '▼'}</button>
        </div>
      </div>
      {expanded && !lote.cargaConcluida && (
        <div className="border-t border-[#e8ece8] bg-[#f8faf8] px-4 py-3 animate-fade-in">
          <button onClick={handleCargaConcluida} disabled={saving} className="flex items-center gap-2 rounded-xl bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-40 px-4 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Enviando...</> : <><Scale className="h-4 w-4" />Carga Concluída → Pesagem Final</>}
          </button>
        </div>
      )}
    </div>
  );
}

function StockIndicator({ resumo }: { resumo: TanqueResumo | null }) {
  const vol = resumo?.volumeTotal || 0;
  const agt = resumo?.agtMedioPonderado || 0;
  const oleo = resumo?.oleoDisponivel || 0;
  const pct = Math.min(100, (vol / 25000) * 100);

  return (
    <div className="rounded-2xl border border-[#0e7490]/25 bg-white overflow-hidden shadow-sm">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e8ece8] bg-[#ecfeff]">
        <Droplets className="h-3.5 w-3.5 text-[#0e7490]" />
        <span className="text-xs font-bold text-[#0e7490]">Saldo Tanque Pulmão</span>
        <span className="ml-auto text-[9px] font-semibold text-[#6b8a6b]">Ver detalhes na aba Estoque →</span>
      </div>
      <div className="p-3">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold tabular-nums text-[#1a2e1a]">{vol.toLocaleString('pt-BR')}</span>
              <span className="text-[10px] text-[#6b8a6b]">kg</span>
            </div>
            <div className="w-full h-1.5 bg-[#e8ece8] rounded-full overflow-hidden mt-1">
              <div className="h-full bg-[#0e7490] rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="text-center px-3 border-l border-[#e8ece8]">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-[#6b8a6b] block">AGT</span>
            <span className="text-lg font-bold tabular-nums text-[#2d5a27]">{agt.toFixed(1)}%</span>
          </div>
          <div className="text-center px-3 border-l border-[#e8ece8]">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-[#6b8a6b] block">Óleo</span>
            <span className="text-lg font-bold tabular-nums text-[#0e7490]">{oleo.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</span>
            <span className="text-[8px] text-[#6b8a6b]"> kg</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProducaoModule({ lotes, reatores, analises, tanquePulmao, onRefresh }: Props) {
  const [tanqueResumo, setTanqueResumo] = useState<TanqueResumo | null>(null);
  const [bateladas, setBateladas] = useState<ReactorBatch[]>([]);
  const [restBatches, setRestBatches] = useState<RestTankBatch[]>([]);
  const [reanalises, setReanalises] = useState<ReanalysisRequest[]>([]);

  const loadResumo = useCallback(async () => {
    try {
      const [resumo, bats, rests, reans] = await Promise.all([
        fetchTanqueResumo(),
        fetchBateladas(),
        fetchDescansoBateladas(),
        fetchReanalisesPendentes(),
      ]);
      setTanqueResumo(resumo);
      setBateladas(bats);
      setRestBatches(rests);
      setReanalises(reans);
    } catch {}
  }, []);

  useEffect(() => { loadResumo(); }, [loadResumo, tanquePulmao]);

  // Listen for real-time production updates
  useEffect(() => {
    const off = onProducaoUpdate((data: ProducaoData) => {
      if (data.batches) setBateladas(data.batches);
      if (data.restBatches) setRestBatches(data.restBatches);
      if (data.reanalyses) setReanalises(data.reanalyses);
    });
    return () => { off(); };
  }, []);

  const lotesAprovados = lotes.filter(l => l.status === 'comercial' && l.decisaoComercial === 'aprovado');
  const emProducao = lotes.filter(l => l.status === 'producao');
  const reatoresAtivos = reatores.filter(r => r.fase !== 'inicio').length;

  // Cargas aprovadas aguardando destino — lotes with pesoLiquido and aprovado status but not yet in production
  const cargasAprovadas = lotes.filter(l =>
    (l.status === 'pesagem_final' || l.status === 'comercial') &&
    l.decisaoComercial === 'aprovado' &&
    l.pesoLiquido &&
    l.pesoLiquido > 0
  );

  return (
    <div className="space-y-5">
      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatsCard label="Aprovados p/ produção" value={lotesAprovados.length} color="#7c2d00" bg="#fff3e8" border="#f9731644" />
        <StatsCard label="Em produção" value={emProducao.length} color="#c2410c" bg="#fef3e8" border="#ea580c44" />
        <StatsCard label="Vol. Tanque" value={`${(tanqueResumo?.volumeTotal || 0).toLocaleString('pt-BR')} kg`} color="#0e7490" bg="#ecfeff" border="#06b6d444" />
        <StatsCard label="AGT Médio" value={`${(tanqueResumo?.agtMedioPonderado || 0).toFixed(1)}%`} color="#2d5a27" bg="#e8f2e8" border="#4a8a4244" />
      </div>

      {/* Stock indicator — compact */}
      <StockIndicator resumo={tanqueResumo} />

      {/* Reanalises pendentes alert */}
      {reanalises.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-xs font-bold text-amber-700 flex items-center gap-2">
            <Beaker className="h-4 w-4" />
            {reanalises.length} reanálise(s) pendente(s) do laboratório
          </p>
        </div>
      )}

      {/* Cargas aprovadas aguardando destino */}
      {cargasAprovadas.length > 0 && (
        <div className="rounded-2xl border border-[#2d5a27]/30 bg-[#e8f2e8] p-4 space-y-2">
          <p className="text-xs font-bold text-[#2d5a27] flex items-center gap-2">
            <Scale className="h-4 w-4" />
            Cargas Aprovadas Aguardando Destino ({cargasAprovadas.length})
          </p>
          {cargasAprovadas.map(lote => (
            <div key={lote.nodeId} className="flex items-center justify-between gap-3 bg-white rounded-xl border border-[#4a8a42]/20 px-4 py-2.5">
              <div className="flex-1 min-w-0">
                <span className="font-mono text-xs font-bold text-[#2d5a27]">{lote.lotId}</span>
                <span className="text-xs text-[#6b8a6b] ml-2">{lote.produto} · {lote.placa}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold tabular-nums text-[#1a2e1a]">{(lote.pesoLiquido || 0).toLocaleString('pt-BR')} kg</span>
                {lote.agtReal && <span className="text-[10px] text-[#6b8a6b] ml-1">AGT {lote.agtReal.toFixed(1)}%</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main layout: reatores left, panels right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Reatores + Approved lots + Em Produção */}
        <div className="lg:col-span-2 space-y-5">
          {/* Reatores State Machine — Grid 2x2 */}
          <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2">
                <Thermometer className="h-4 w-4 text-orange-500" />
                Reatores — State Machine
                <span className="rounded-full bg-[#e8f2e8] border border-[#4a8a42]/30 px-2 py-0.5 text-[10px] font-bold text-[#2d5a27]">{reatoresAtivos}/4 ativos</span>
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {reatores.map(r => {
                const batch = bateladas.find(b => b.reactorId === r.num && !['concluido', 'vazio'].includes(b.status));
                return (
                  <ReatorStateMachineCard
                    key={r.num}
                    reator={r}
                    lotesAprovados={lotesAprovados}
                    tanqueResumo={tanqueResumo}
                    operador="Operador"
                    batch={batch || null}
                    onRefresh={onRefresh}
                  />
                );
              })}
            </div>
          </div>

          {/* Aprovados para produção */}
          {lotesAprovados.length > 0 && (
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 space-y-2">
              <p className="text-xs font-bold text-orange-700 flex items-center gap-2"><Cog className="h-4 w-4" />Lotes aprovados ({lotesAprovados.length}) — referência para rastreabilidade</p>
              {lotesAprovados.map(lote => (
                <div key={lote.nodeId} className="flex items-center justify-between gap-3 bg-white rounded-xl border border-orange-100 px-4 py-2.5">
                  <div className="flex-1 min-w-0"><span className="font-mono text-xs font-bold text-orange-700">{lote.lotId}</span><span className="text-xs text-[#6b8a6b] ml-2">{lote.produto} · {lote.placa}</span></div>
                  <span className="text-[10px] text-[#9ab09a]">{lote.fornecedor}</span>
                </div>
              ))}
            </div>
          )}

          {/* Em produção (carga concluída) */}
          {emProducao.length > 0 && (
            <SectionCard icon={<Cog className="h-4 w-4 text-orange-600" />} title="Em Produção" badge={`${emProducao.length} lote(s)`}>
              <div className="space-y-2">{emProducao.map(lote => <LoteProducaoCard key={lote.nodeId} lote={lote} onAdvance={onRefresh} />)}</div>
            </SectionCard>
          )}
        </div>

        {/* Right: Descanso + Eficiência */}
        <div className="space-y-5">
          <DescansoTimerPanel lotes={lotes} restBatches={restBatches} onRefresh={onRefresh} />
          <EfficiencyReportPanel lotes={lotes} />
        </div>
      </div>

      <FlowNote text="Fluxo: <strong>... Comercial → Produção (consumo por volume do tanque) → Acidificação → pH Check → Descanso (24h) → Tridecanter → Estoque</strong>" />
    </div>
  );
}