import * as React from 'react';
import { useState, useEffect } from 'react';
import { Timer, Droplets, ArrowRight } from 'lucide-react';
import type { Lote } from '../types';
import { updateLote } from '../lib/api';
import { SectionCard, EmptyState, StatsCard } from './ui/SharedUI';
import { StatusBadge } from './ui/StatusBadge';

interface Props { lotes: Lote[]; onRefresh: () => void; }

function Countdown({ dataFim }: { dataFim: string }) {
  const [remaining, setRemaining] = useState(() => {
    const diff = new Date(dataFim).getTime() - Date.now();
    return Math.max(0, diff);
  });

  useEffect(() => {
    const iv = setInterval(() => {
      const diff = new Date(dataFim).getTime() - Date.now();
      setRemaining(Math.max(0, diff));
    }, 1000);
    return () => clearInterval(iv);
  }, [dataFim]);

  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const pct = Math.max(0, 100 - (remaining / (24 * 60 * 60 * 1000)) * 100);
  const done = remaining === 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className={`font-mono text-2xl font-bold tabular-nums ${done ? 'text-[#2d5a27]' : 'text-[#0e7490]'}`}>
          {done ? 'CONCLUÍDO' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}
        </span>
        <span className="text-xs text-[#6b8a6b]">{pct.toFixed(0)}% decantado</span>
      </div>
      <div className="w-full h-2 bg-[#f4f6f4] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${done ? 'bg-[#2d5a27]' : 'bg-[#0e7490]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DescansoModule({ lotes, onRefresh }: Props) {
  const [advancing, setAdvancing] = useState<string | null>(null);
  const descansando = lotes.filter(l => l.status === 'descanso');

  const advanceToTridecanter = async (lote: Lote) => {
    setAdvancing(lote.nodeId);
    try { await updateLote(lote.nodeId, { status: 'tridecanter', _changedBy: 'descanso' } as any); onRefresh(); }
    finally { setAdvancing(null); }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatsCard label="Em Descanso" value={descansando.length} color="#0e7490" bg="#ecfeff" border="#06b6d444" />
        <StatsCard label="No Tridecanter" value={lotes.filter(l => l.status === 'tridecanter').length} color="#4c1d95" bg="#f3e8ff" border="#7c3aed44" />
        <StatsCard label="Concluídos" value={lotes.filter(l => l.status === 'concluido').length} color="#14532d" bg="#dcfce7" border="#22c55e44" />
      </div>

      <SectionCard icon={<Droplets className="h-4 w-4 text-[#0e7490]" />} title="Tanque de Descanso" badge={`${descansando.length} lote(s)`}>
        <div className="mb-4 rounded-xl border border-[#06b6d4]/20 bg-[#ecfeff] px-4 py-3 text-xs text-[#0e7490] space-y-1">
          <p className="font-semibold text-[#0e7490]">Procedimento de Decantação (24h):</p>
          <p className="text-[#3d5c3d]">• Fase aquosa (água) → Lagoa de tratamento</p>
          <p className="text-[#3d5c3d]">• Fase oleosa (óleo) → Tridecanter para reprocessamento</p>
        </div>

        {descansando.length === 0 ? (
          <EmptyState icon={<Timer className="h-8 w-8" />} message="Nenhum lote em descanso no momento" />
        ) : (
          <div className="space-y-4">
            {descansando.map(lote => {
              const isAdvancing = advancing === lote.nodeId;
              const isDone = lote.dataFimDescanso && new Date(lote.dataFimDescanso).getTime() <= Date.now();
              const hasTimer = !!lote.dataFimDescanso;

              return (
                <div key={lote.lotId} className="rounded-2xl border border-[#06b6d4]/30 bg-white overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8ece8]">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-[#0e7490] animate-pulse" />
                      <span className="font-mono text-xs font-bold text-[#0e7490]">{lote.lotId}</span>
                      <span className="text-xs text-[#6b8a6b]">{lote.produto} · {lote.fornecedor}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={lote.status} size="sm" />
                      <div className="flex items-center gap-1 text-[#0e7490]">
                        <Timer className="h-3.5 w-3.5" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider">Em Repouso</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                      {[['Produto', lote.produto], ['Peso', lote.pesoEntrada ? lote.pesoEntrada.toLocaleString('pt-BR') + ' kg' : '—'], ['Fornecedor', lote.fornecedor], ['Placa', lote.placa], ['AGT Estimado', lote.agtEstimado ? lote.agtEstimado.toFixed(1) + '%' : '—']].map(([l, v]) => (
                        <div key={l as string}><p className="text-[10px] text-[#9ab09a] uppercase tracking-wider">{l}</p><p className="text-xs text-[#1a2e1a] font-medium mt-0.5">{v}</p></div>
                      ))}
                    </div>
                    {hasTimer ? (
                      <Countdown dataFim={lote.dataFimDescanso!} />
                    ) : (
                      <div className="rounded-xl border border-[#d97706]/30 bg-[#fff8e6] p-3 text-xs text-[#7a4f00]">
                        Timer não iniciado — inicie a transferência do reator
                      </div>
                    )}
                    <div className="flex gap-2">
                      {isDone && (
                        <button
                          onClick={() => {}}
                          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-[#06b6d4] bg-[#ecfeff] hover:bg-[#cffafe] py-2.5 text-sm font-bold text-[#0e7490] transition-all"
                        >
                          <Droplets className="h-4 w-4" />Drenar Água
                        </button>
                      )}
                      <button
                        onClick={() => advanceToTridecanter(lote)}
                        disabled={isAdvancing || !isDone}
                        className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#4c1d95] hover:bg-[#5b21b6] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all"
                      >
                        {isAdvancing ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Enviando...</> : <><ArrowRight className="h-4 w-4" />Avançar → Tridecanter</>}
                      </button>
                    </div>
                    {!isDone && hasTimer && <p className="text-[10px] text-[#9ab09a]">Aguarde 24h para liberar os botões de ação.</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}