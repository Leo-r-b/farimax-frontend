import * as React from 'react';
import { useState, useEffect } from 'react';
import { Timer, Droplets, ArrowRight, Check } from 'lucide-react';
import type { Lote, RestTankBatch } from '../../types';
import { updateLote, finalizarDescanso } from '../../lib/api';

interface Props {
  lotes: Lote[];
  restBatches: RestTankBatch[];
  onRefresh: () => void;
}

function Countdown24h({ dataFim, onDone }: { dataFim: string; onDone?: () => void }) {
  const [remaining, setRemaining] = useState(() => {
    const diff = new Date(dataFim).getTime() - Date.now();
    return Math.max(0, diff);
  });

  useEffect(() => {
    const iv = setInterval(() => {
      const diff = new Date(dataFim).getTime() - Date.now();
      const r = Math.max(0, diff);
      setRemaining(r);
      if (r === 0 && onDone) onDone();
    }, 1000);
    return () => clearInterval(iv);
  }, [dataFim, onDone]);

  const totalMs = 24 * 60 * 60 * 1000;
  const pct = Math.min(100, Math.max(0, ((totalMs - remaining) / totalMs) * 100));

  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const done = remaining === 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`font-mono text-xl font-bold tabular-nums ${done ? 'text-[#2d5a27]' : 'text-[#0e7490]'}`}>
          {done ? 'CONCLUÍDO' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}
        </span>
        <span className="text-[10px] text-[#6b8a6b]">{pct.toFixed(0)}% decantado</span>
      </div>
      <div className="w-full h-2 bg-[#f4f6f4] rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-1000 ${done ? 'bg-[#2d5a27]' : 'bg-[#0e7490]'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function DescansoTimerPanel({ lotes, restBatches, onRefresh }: Props) {
  const [advancing, setAdvancing] = useState<string | null>(null);

  // Merge: show both legacy lotes in descanso and new rest batches
  const descansando = lotes.filter(l => l.status === 'descanso' && l.dataFimDescanso);
  const allRestBatches = restBatches || [];

  const handleDrenarAgua = async (lote: Lote) => {
    setAdvancing(lote.nodeId);
    try {
      await updateLote(lote.nodeId, { obsGeral: (lote.obsGeral || '') + ' | Água drenada', _changedBy: 'descanso' } as any);
      onRefresh();
    } finally { setAdvancing(null); }
  };

  const handleEnviarTridecanter = async (lote: Lote) => {
    setAdvancing(lote.nodeId);
    try {
      await updateLote(lote.nodeId, { status: 'tridecanter', _changedBy: 'descanso' } as any);
      onRefresh();
    } finally { setAdvancing(null); }
  };

  const handleFinalizarDescanso = async (id: string) => {
    setAdvancing(id);
    try {
      await finalizarDescanso(id);
      onRefresh();
    } finally { setAdvancing(null); }
  };

  const hasItems = descansando.length > 0 || allRestBatches.length > 0;
  if (!hasItems) return null;

  return (
    <div className="rounded-2xl border border-[#06b6d4]/30 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e8ece8] bg-[#ecfeff]">
        <Timer className="h-4 w-4 text-[#0e7490]" />
        <span className="text-sm font-bold text-[#0e7490]">Descanso 24h</span>
        <span className="ml-auto text-[10px] font-semibold rounded-full bg-[#0e7490]/10 text-[#0e7490] px-2 py-0.5">{descansando.length + allRestBatches.length}</span>
      </div>
      <div className="p-3 space-y-3">
        {/* New rest batch items */}
        {allRestBatches.map(rb => {
          const isDone = rb.expectedFinishAt && new Date(rb.expectedFinishAt).getTime() <= Date.now();
          const isAdv = advancing === rb.id;

          return (
            <div key={rb.id} className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0e7490]">R{rb.sourceReactorId.replace('r', '')} → Descanso</span>
                {isDone && <span className="text-[10px] font-bold text-[#2d5a27] bg-[#e8f2e8] rounded-full px-2 py-0.5">✓ 24h</span>}
              </div>
              <div className="text-xs text-[#6b8a6b]">{rb.quantity.toLocaleString('pt-BR')} kg · AGT {rb.agtPercentual?.toFixed(1) || '—'}% · pH {rb.phFinal?.toFixed(2) || '—'}</div>
              {rb.expectedFinishAt && <Countdown24h dataFim={rb.expectedFinishAt} />}
              {isDone && (
                <div className="flex gap-2">
                  <button onClick={() => handleFinalizarDescanso(rb.id)} disabled={isAdv} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2 text-xs font-bold text-white transition-all">
                    <Check className="h-3.5 w-3.5" />Finalizar Descanso
                  </button>
                  <button onClick={() => handleFinalizarDescanso(rb.id)} disabled={isAdv} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#4c1d95] hover:bg-[#5b21b6] disabled:opacity-40 py-2 text-xs font-bold text-white transition-all">
                    <ArrowRight className="h-3.5 w-3.5" />Enviar p/ Tridecanter
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Legacy lotes in descanso */}
        {descansando.map(lote => {
          const isDone = lote.dataFimDescanso && new Date(lote.dataFimDescanso).getTime() <= Date.now();
          const isAdv = advancing === lote.nodeId;

          return (
            <div key={lote.nodeId} className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0e7490]">{lote.lotId}</span>
                {isDone && <span className="text-[10px] font-bold text-[#2d5a27] bg-[#e8f2e8] rounded-full px-2 py-0.5">✓ 24h</span>}
              </div>
              {lote.dataFimDescanso && <Countdown24h dataFim={lote.dataFimDescanso} />}
              {isDone && (
                <div className="flex gap-2">
                  <button onClick={() => handleDrenarAgua(lote)} disabled={isAdv} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-40 py-2 text-xs font-bold text-white transition-all">
                    <Droplets className="h-3.5 w-3.5" />Drenar Água
                  </button>
                  <button onClick={() => handleEnviarTridecanter(lote)} disabled={isAdv} className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#4c1d95] hover:bg-[#5b21b6] disabled:opacity-40 py-2 text-xs font-bold text-white transition-all">
                    <ArrowRight className="h-3.5 w-3.5" />Enviar p/ Tridecanter
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}