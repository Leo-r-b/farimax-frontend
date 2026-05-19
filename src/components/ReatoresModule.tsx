import * as React from 'react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Thermometer, Droplets, Clock, AlertTriangle } from 'lucide-react';
import type { Reator, ReatFase } from '../types';
import { updateReator } from '../lib/api';

interface Props { reatores: Reator[]; onRefresh: () => void; }

const FASES: { value: ReatFase; label: string; color: string }[] = [
  { value: 'inicio', label: 'Início', color: '#6366f1' },
  { value: 'autorizacao', label: 'Autorização', color: '#d97706' },
  { value: 'aquecimento', label: 'Aquecimento', color: '#f59e0b' },
  { value: 'acidificacao', label: 'Acidificação', color: '#ef4444' },
  { value: 'ph_check', label: 'Verif. pH (1,5–2,0)', color: '#8b5cf6' },
  { value: 'cozimento', label: 'Cozimento (60 min)', color: '#f97316' },
  { value: 'transferencia', label: 'Transferência', color: '#22c55e' },
];

function PhProgressBar({ ph }: { ph: number }) {
  const min = 0, max = 14, target_min = 1.5, target_max = 2.0;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const isOk = ph >= target_min && ph <= target_max;
  return (
    <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden">
      <div className="absolute top-0 bottom-0 bg-emerald-500/20 rounded-full"
        style={{ left: `${pct(target_min)}%`, width: `${pct(target_max) - pct(target_min)}%` }} />
      <div className={`absolute top-0 bottom-0 w-1 rounded-full transition-all duration-500 ${isOk ? 'bg-emerald-400' : 'bg-red-400'}`}
        style={{ left: `${Math.max(0, Math.min(100, pct(ph)))}%` }} />
      <div className="absolute left-0 top-0 bottom-0 rounded-l-full transition-all duration-700"
        style={{ width: `${Math.max(0, Math.min(100, pct(ph)))}%`, background: isOk ? '#10b98155' : '#ef444455' }} />
    </div>
  );
}

export function ReatoresModule({ reatores, onRefresh }: Props) {
  const [updating, setUpdating] = useState<string | null>(null);

  const updateFase = async (r: Reator, newFase: ReatFase) => {
    setUpdating(r.nodeId);
    try {
      await updateReator(r.nodeId, { fase: newFase });
      onRefresh();
    } finally {
      setUpdating(null);
    }
  };

  const updatePh = async (r: Reator, ph: number) => {
    setUpdating(r.nodeId);
    try {
      const tentativas = (r.tentativas ?? 0) + 1;
      await updateReator(r.nodeId, { ph, tentativas });
      onRefresh();
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/5 bg-[#0f1117] p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
          <Thermometer className="h-4 w-4 text-orange-400" />
          Controle de Reatores
        </h3>
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-950/20 px-4 py-2 text-xs text-amber-400 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
          Regra: Aquecer a 80°C → Adicionar ácido (mín. 10 min) → Loop pH até atingir 1,5–2,0
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reatores.map((r) => {
            const isActive = r.fase !== 'inicio';
            const phInRange = r.ph >= 1.5 && r.ph <= 2.0;
            const tempOk = r.temp >= 80;
            const faseInfo = FASES.find((f) => f.value === r.fase) ?? FASES[0];
            const isUpdating = updating === r.nodeId;
            return (
              <motion.div key={r.num} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="rounded-xl border p-4"
                style={{ borderColor: `${faseInfo.color}33`, background: isActive ? `${faseInfo.color}0a` : '#0d1117' }}>
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`h-2.5 w-2.5 rounded-full ${isActive ? 'animate-pulse' : ''}`} style={{ background: faseInfo.color }} />
                    <span className="font-bold text-base" style={{ color: faseInfo.color }}>
                      Reator {r.num.replace('r', '')}
                    </span>
                  </div>
                  {r.lotId && <span className="font-mono text-[11px] text-slate-500">{r.lotId}</span>}
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="flex items-center gap-1 mb-1">
                      <Thermometer className="h-3 w-3 text-slate-600" />
                      <span className="text-[10px] text-slate-600">Temperatura</span>
                    </div>
                    <span className={`text-xl font-bold tabular-nums ${tempOk && isActive ? 'text-orange-400' : 'text-slate-400'}`}>
                      {r.temp}°C
                    </span>
                    {isActive && !tempOk && <p className="text-[10px] text-amber-500 mt-0.5">Abaixo do alvo</p>}
                  </div>
                  <div className="rounded-lg bg-black/30 p-2">
                    <div className="flex items-center gap-1 mb-1">
                      <Droplets className="h-3 w-3 text-slate-600" />
                      <span className="text-[10px] text-slate-600">pH Atual</span>
                    </div>
                    <span className={`text-xl font-bold tabular-nums ${['acido','ph_loop'].includes(r.fase) ? (phInRange ? 'text-emerald-400' : 'text-red-400') : 'text-slate-400'}`}>
                      {r.ph.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* pH bar */}
                {['acido', 'ph_loop'].includes(r.fase) && (
                  <div className="mb-3">
                    <div className="flex justify-between text-[10px] text-slate-600 mb-1">
                      <span>pH 0</span>
                      <span className="text-emerald-600">Alvo: 1,5–2,0</span>
                      <span>pH 14</span>
                    </div>
                    <PhProgressBar ph={r.ph} />
                    {r.tentativas !== undefined && r.tentativas > 0 && (
                      <p className="text-[10px] text-slate-600 mt-1">
                        <Clock className="h-3 w-3 inline mr-1" />{r.tentativas} medição(ões) realizadas
                        {r.minAcido !== undefined && ` · ${r.minAcido} min com ácido`}
                      </p>
                    )}
                  </div>
                )}

                {/* Fase selector */}
                <div className="mb-3">
                  <p className="text-[10px] text-slate-600 mb-1.5">Fase atual</p>
                  <div className="flex flex-wrap gap-1">
                    {FASES.map((f) => (
                      <button key={f.value} disabled={isUpdating || r.fase === f.value}
                        onClick={() => updateFase(r, f.value)}
                        className="rounded px-2 py-1 text-[10px] font-semibold transition-all disabled:opacity-50"
                        style={{
                          background: r.fase === f.value ? `${f.color}33` : 'transparent',
                          color: r.fase === f.value ? f.color : '#475569',
                          border: `1px solid ${r.fase === f.value ? `${f.color}55` : 'transparent'}`,
                        }}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* pH loop input */}
                {['acido', 'ph_loop'].includes(r.fase) && (
                  <div className="rounded-lg border border-violet-500/20 bg-violet-950/20 p-3">
                    <p className="text-[11px] text-violet-400 font-semibold mb-2">
                      Registrar nova medição de pH:
                    </p>
                    <div className="flex gap-2">
                      <input type="number" step="0.01" min="0" max="14" id={`ph-${r.num}`}
                        className="flex-1 rounded border border-white/10 bg-white/5 px-2 py-1.5 text-sm text-slate-200 outline-none focus:border-violet-500/50"
                        placeholder="Ex: 1.75" />
                      <button disabled={isUpdating}
                        onClick={() => {
                          const el = document.getElementById(`ph-${r.num}`) as HTMLInputElement;
                          const val = parseFloat(el?.value ?? '');
                          if (!isNaN(val)) { updatePh(r, val); el.value = ''; }
                        }}
                        className="rounded bg-violet-700 hover:bg-violet-600 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition-all">
                        {isUpdating ? '...' : 'Registrar'}
                      </button>
                    </div>
                    {phInRange && (
                      <p className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
                        ✓ pH no range — pode avançar para Decantação
                      </p>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
