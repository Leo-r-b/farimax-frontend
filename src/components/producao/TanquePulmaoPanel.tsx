import * as React from 'react';
import { Droplets, Gauge, TrendingUp } from 'lucide-react';
import type { TanquePulmao, TanqueResumo } from '../../types';

interface Props {
  tanquePulmao: TanquePulmao[];
  resumo: TanqueResumo | null;
}

export function TanquePulmaoPanel({ tanquePulmao, resumo }: Props) {
  const volumeTotal = resumo?.volumeTotal || 0;
  const agtMedio = resumo?.agtMedioPonderado || 0;
  const oleoDisponivel = resumo?.oleoDisponivel || 0;
  const totalEntradas = resumo?.totalEntradas || 0;
  const maxCapacity = 20000; // 20,000L assumed max
  const pct = Math.min(100, (volumeTotal / maxCapacity) * 100);

  return (
    <div className="rounded-2xl border border-[#06b6d4]/30 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e8ece8] bg-[#ecfeff]">
        <Droplets className="h-4 w-4 text-[#0e7490]" />
        <span className="text-sm font-bold text-[#0e7490]">Tanque Pulmão</span>
      </div>
      <div className="p-4 space-y-3">
        {/* Volume */}
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-[#1a2e1a]">{volumeTotal.toLocaleString('pt-BR')}</span>
            <span className="text-xs text-[#6b8a6b]">litros</span>
          </div>
          <div className="w-full h-2.5 bg-[#f4f6f4] rounded-full overflow-hidden mt-1">
            <div className="h-full bg-[#0e7490] rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[10px] text-[#9ab09a] mt-0.5">{pct.toFixed(0)}% da capacidade</p>
        </div>

        {/* AGT + Óleo */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Gauge className="h-3 w-3 text-[#2d5a27]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6b8a6b]">AGT Médio</span>
            </div>
            <span className="text-lg font-bold tabular-nums text-[#2d5a27]">{agtMedio.toFixed(1)}%</span>
          </div>
          <div className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className="h-3 w-3 text-[#0e7490]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6b8a6b]">Óleo Est.</span>
            </div>
            <span className="text-lg font-bold tabular-nums text-[#0e7490]">{oleoDisponivel.toLocaleString('pt-BR')}L</span>
          </div>
        </div>

        {/* Recent entries */}
        {tanquePulmao.length > 0 && (
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9ab09a]">Entradas recentes</p>
            {tanquePulmao.slice(0, 4).map(tp => (
              <div key={tp.nodeId} className="flex items-center justify-between text-[11px] py-1 border-b border-[#f4f6f4]">
                <span className="font-mono text-[#6b8a6b]">R{tp.reatorNum.replace('r', '')} · {tp.lotId}</span>
                <span className="tabular-nums font-medium text-[#1a2e1a]">{tp.volume.toLocaleString('pt-BR')}L · AGT {tp.agtEntrada.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        )}

        {totalEntradas === 0 && (
          <p className="text-[11px] text-[#9ab09a] text-center py-2">Nenhuma entrada no tanque</p>
        )}
      </div>
    </div>
  );
}