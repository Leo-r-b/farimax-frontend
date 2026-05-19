import * as React from 'react';
import { BarChart3, TrendingUp, TrendingDown } from 'lucide-react';
import type { Lote } from '../../types';

interface Props {
  lotes: Lote[];
}

export function EfficiencyReportPanel({ lotes }: Props) {
  const completed = lotes.filter(l => l.eficiencia !== undefined && l.eficiencia !== null);

  if (completed.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#4a8a42]/30 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e8ece8] bg-[#e8f2e8]">
        <BarChart3 className="h-4 w-4 text-[#2d5a27]" />
        <span className="text-sm font-bold text-[#2d5a27]">Relatório de Eficiência</span>
      </div>
      <div className="p-3 space-y-1.5">
        {completed.map(lote => {
          const ef = lote.eficiencia || 0;
          const agtT = lote.agtEstimado || 0;
          const agtR = lote.agtReal || 0;
          const isGood = ef >= 85;

          return (
            <div key={lote.nodeId} className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold text-[#1a2e1a]">{lote.lotId}</span>
                <span className={`text-xs font-bold tabular-nums flex items-center gap-1 ${isGood ? 'text-[#2d5a27]' : 'text-[#ea580c]'}`}>
                  {ef.toFixed(1)}%
                  {isGood ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-[#6b8a6b]">
                <span>AGT t: {agtT.toFixed(1)}%</span>
                <span>AGT r: {agtR.toFixed(1)}%</span>
                {lote.volumeTanqueLimpo && <span>Vol: {lote.volumeTanqueLimpo.toLocaleString('pt-BR')}L</span>}
              </div>
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-[#f4f6f4] rounded-full overflow-hidden mt-1.5">
                <div className={`h-full rounded-full transition-all ${isGood ? 'bg-[#2d5a27]' : 'bg-[#ea580c]'}`} style={{ width: `${Math.min(100, ef)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}