import * as React from 'react';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Timer, Waves, ArrowRight } from 'lucide-react';
import type { Lote } from '../types';
import { updateLote } from '../lib/api';

interface Props { lotes: Lote[]; onRefresh: () => void; }

function Countdown({ startTime }: { startTime: number }) {
  const [remaining, setRemaining] = useState(() => {
    const elapsed = Date.now() - startTime;
    return Math.max(0, 24 * 60 * 60 * 1000 - elapsed);
  });

  useEffect(() => {
    const iv = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setRemaining(Math.max(0, 24 * 60 * 60 * 1000 - elapsed));
    }, 1000);
    return () => clearInterval(iv);
  }, [startTime]);

  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const pct = Math.max(0, 100 - (remaining / (24 * 60 * 60 * 1000)) * 100);
  const done = remaining === 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className={`font-mono text-2xl font-bold tabular-nums ${done ? 'text-emerald-400' : 'text-cyan-400'}`}>
          {done ? 'CONCLUÍDO' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}
        </span>
        <span className="text-xs text-slate-600">{pct.toFixed(0)}% decantado</span>
      </div>
      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${done ? 'bg-emerald-400' : 'bg-cyan-500'}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
}

const MOCK_DECANT_TIMES: Record<string, number> = {};

export function DecantacaoModule({ lotes, onRefresh }: Props) {
  const [advancing, setAdvancing] = useState<string | null>(null);
  const decantando = lotes.filter((l) => l.status === 'decantacao');
  const centrifuga = lotes.filter((l) => l.status === 'centrifuga');

  const startDecant = (nodeId: string) => {
    if (!MOCK_DECANT_TIMES[nodeId]) {
      MOCK_DECANT_TIMES[nodeId] = Date.now();
    }
  };

  decantando.forEach((l) => startDecant(l.nodeId));

  const advance = async (lote: Lote, to: 'centrifuga' | 'expedicao') => {
    setAdvancing(lote.nodeId);
    try {
      await updateLote(lote.nodeId, { status: to, _changedBy: 'decantacao' });
      onRefresh();
    } finally {
      setAdvancing(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Decantação */}
      <div className="rounded-xl border border-white/5 bg-[#0f1117] p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
          <Droplets className="h-4 w-4 text-cyan-400" />
          Decantação (Timer 24h)
          <span className="ml-auto rounded-full bg-cyan-900/60 px-2 py-0.5 text-[10px] font-bold text-cyan-400">
            {decantando.length} em repouso
          </span>
        </h3>

        {/* Info box */}
        <div className="mb-4 rounded-lg border border-cyan-500/20 bg-cyan-950/20 px-4 py-2 text-xs text-cyan-400 space-y-1">
          <p className="font-semibold">Procedimento de Drenagem (após 24h):</p>
          <p>• <span className="text-slate-300">Fase aquosa (água)</span> → Lagoa de tratamento</p>
          <p>• <span className="text-slate-300">Fase oleosa (óleo)</span> → Centrífuga para reprocessamento</p>
        </div>

        {decantando.length === 0 ? (
          <p className="text-sm text-slate-600 py-4 text-center">Nenhum lote em decantação no momento</p>
        ) : (
          <div className="space-y-4">
            {decantando.map((lote) => {
              const startTime = MOCK_DECANT_TIMES[lote.nodeId] ?? Date.now() - 8 * 3600000;
              const isAdvancing = advancing === lote.nodeId;
              return (
                <div key={lote.lotId} className="rounded-lg border border-cyan-500/20 bg-cyan-950/10 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-cyan-400">{lote.lotId}</span>
                      <p className="text-xs text-slate-500 mt-0.5">{lote.produto} · {lote.fornecedor}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-cyan-600">
                      <Timer className="h-3.5 w-3.5" />
                      <span className="text-xs">Em repouso</span>
                    </div>
                  </div>
                  <Countdown startTime={startTime} />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button disabled={isAdvancing}
                      onClick={() => advance(lote, 'centrifuga')}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-violet-800/60 hover:bg-violet-700/60 disabled:opacity-40 py-2 text-xs font-semibold text-violet-300 transition-all">
                      <ArrowRight className="h-3.5 w-3.5" />
                      Óleo → Centrífuga
                    </button>
                    <button disabled={isAdvancing}
                      onClick={() => advance(lote, 'expedicao')}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800/60 hover:bg-emerald-700/60 disabled:opacity-40 py-2 text-xs font-semibold text-emerald-300 transition-all">
                      <ArrowRight className="h-3.5 w-3.5" />
                      Água → Lagoa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Centrífuga */}
      <div className="rounded-xl border border-white/5 bg-[#0f1117] p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
          <Waves className="h-4 w-4 text-violet-400" />
          Centrífuga
        </h3>
        {centrifuga.length === 0 ? (
          <p className="text-sm text-slate-600 py-2 text-center">Nenhum lote na centrífuga</p>
        ) : (
          <div className="space-y-2">
            {centrifuga.map((lote) => (
              <div key={lote.lotId} className="flex items-center justify-between rounded-lg border border-violet-500/20 bg-violet-950/10 px-4 py-3">
                <div>
                  <span className="font-mono text-sm font-bold text-violet-400">{lote.lotId}</span>
                  <p className="text-xs text-slate-500 mt-0.5">{lote.produto}</p>
                </div>
                <div className="flex gap-2">
                  <button disabled={advancing === lote.nodeId}
                    onClick={() => advance(lote, 'expedicao')}
                    className="rounded bg-emerald-800/60 hover:bg-emerald-700/60 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-all">
                    → Expedição
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
