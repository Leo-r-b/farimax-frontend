import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Thermometer, FlaskConical, ChevronRight, Check, AlertTriangle, Clock, ArrowRight, Play, Droplets } from 'lucide-react';
import type { Reator, Lote, Analiselab, ReatFase, TanqueResumo, ReactorBatch } from '../../types';
import { REAT_FASES } from '../../lib/theme';
import { updateReator, updateLote, createTanquePulmao, createProcessoLog, consumirTanquePulmao, criarBatelada, adicionarTanquePulmao, marcarBateladaCompleta, atualizarTemperatura, iniciarAquecimento, iniciarAcidificacao } from '../../lib/api';

interface Props {
  reator: Reator;
  lotesAprovados: Lote[];
  tanqueResumo: TanqueResumo | null;
  operador: string;
  batch: ReactorBatch | null;
  onRefresh: () => void;
}

function CountdownTimer({ dataFim, onExpire }: { dataFim: string; onExpire?: () => void }) {
  const [remaining, setRemaining] = useState(() => {
    const diff = new Date(dataFim).getTime() - Date.now();
    return Math.max(0, diff);
  });

  useEffect(() => {
    const iv = setInterval(() => {
      const diff = new Date(dataFim).getTime() - Date.now();
      const r = Math.max(0, diff);
      setRemaining(r);
      if (r === 0 && onExpire) onExpire();
    }, 1000);
    return () => clearInterval(iv);
  }, [dataFim, onExpire]);

  const totalMs = (() => {
    const start = new Date(dataFim).getTime() - (remaining || 0);
    return new Date(dataFim).getTime() - start || 1;
  })();
  const pct = Math.min(100, Math.max(0, ((totalMs - remaining) / totalMs) * 100));

  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const done = remaining === 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={`font-mono text-lg font-bold tabular-nums ${done ? 'text-[#2d5a27]' : 'text-[#ea580c]'}`}>
          {done ? 'CONCLUÍDO' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`}
        </span>
        {done && <Check className="h-4 w-4 text-[#2d5a27]" />}
      </div>
      <div className="w-full h-1.5 bg-[#f4f6f4] rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-1000 ${done ? 'bg-[#2d5a27]' : 'bg-[#ea580c]'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TempRangeIndicator({ temp }: { temp: number }) {
  const inRange = temp >= 80 && temp <= 95;
  const pct = Math.min(100, Math.max(0, (temp / 120) * 100));
  const rangeStart = (80 / 120) * 100;
  const rangeEnd = (95 / 120) * 100;

  return (
    <div className="mt-1">
      <div className="relative h-2 bg-[#f4f6f4] rounded-full overflow-hidden">
        <div className="absolute h-full bg-[#2d5a27]/20 rounded-full" style={{ left: `${rangeStart}%`, width: `${rangeEnd - rangeStart}%` }} />
        <div className={`absolute h-2.5 w-2.5 rounded-full top-1/2 -translate-y-1/2 border-2 transition-all ${inRange ? 'bg-[#2d5a27] border-[#2d5a27]' : 'bg-[#ea580c] border-[#ea580c]'}`} style={{ left: `calc(${pct}% - 5px)` }} />
      </div>
      <p className={`text-[10px] mt-0.5 font-medium ${inRange ? 'text-[#2d5a27]' : 'text-[#9ab09a]'}`}>
        {inRange ? '✓ Faixa ideal (80-95°C)' : `Faixa ideal: 80-95°C`}
      </p>
    </div>
  );
}

export function ReatorStateMachineCard({ reator, lotesAprovados, tanqueResumo, operador, batch, onRefresh }: Props) {
  const [saving, setSaving] = useState(false);
  const [tempInput, setTempInput] = useState(String(reator.temp));
  const [phInput, setPhInput] = useState(reator.ph.toFixed(2));
  const [volumeInput, setVolumeInput] = useState(String(reator.volumeTransferido || ''));
  const [loteInput, setLoteInput] = useState(reator.lotId || '');
  const [novoTempoAcido, setNovoTempoAcido] = useState('');

  const cfg = REAT_FASES[reator.fase] || REAT_FASES.inicio;
  const tempInRange = reator.temp >= 80 && reator.temp <= 95;
  const phOk = reator.ph >= 1.5 && reator.ph <= 2.0;

  // Tank stock info
  const volumeDisponivel = tanqueResumo?.volumeTotal || 0;
  const agtMedioTanque = tanqueResumo?.agtMedioPonderado || 0;

  const volumeKg = parseFloat(volumeInput) || 0;
  const volumeExcedeEstoque = volumeKg > volumeDisponivel;

  useEffect(() => { setTempInput(String(reator.temp)); setPhInput(reator.ph.toFixed(2)); }, [reator.temp, reator.ph]);
  useEffect(() => { if (reator.lotId) setLoteInput(reator.lotId); }, [reator.lotId]);

  const logAction = useCallback(async (fase: string, acao: string, valorAnterior?: string, valorNovo?: string) => {
    try {
      await createProcessoLog({ reatorNum: reator.num, lotId: reator.lotId, fase, acao, valorAnterior, valorNovo, operador });
    } catch {}
  }, [reator.num, reator.lotId, operador]);

  // inicio → autorizacao (volume-based, no lot selection)
  const handleIniciarProcesso = async () => {
    if (!volumeKg || volumeKg <= 0 || volumeExcedeEstoque) return;
    setSaving(true);
    try {
      const agt = agtMedioTanque; // AGT = weighted average from tank
      await updateReator(reator.nodeId, {
        fase: 'autorizacao', volumeTransferido: volumeKg, agtReator: agt, dataInicioFase: new Date().toISOString(),
      });
      await logAction('inicio', 'iniciar_processo', undefined, `${volumeKg} kg / AGT ${agt.toFixed(1)}%`);
      onRefresh();
    } finally { setSaving(false); }
  };

  // autorizacao → aquecimento
  const handleAutorizar = async () => {
    setSaving(true);
    try {
      await updateReator(reator.nodeId, { fase: 'aquecimento', dataInicioFase: new Date().toISOString() });
      await logAction('autorizacao', 'autorizar_producao');
      onRefresh();
    } finally { setSaving(false); }
  };

  // aquecimento → acidificacao
  const handleIniciarAcidificacao = async () => {
    if (!tempInRange) return;
    setSaving(true);
    try {
      const tempoMin = reator.tempoAcidificacaoMin || 20;
      const dataFimAcid = new Date(Date.now() + tempoMin * 60000).toISOString();
      await updateReator(reator.nodeId, { fase: 'acidificacao', dataInicioFase: new Date().toISOString(), dataFimAcidificacao: dataFimAcid, tempoAcidificacaoMin: tempoMin });
      // Consumir volume do tanque pulmão
      if (reator.volumeTransferido && reator.volumeTransferido > 0) {
        try { await consumirTanquePulmao(reator.volumeTransferido); } catch {}
      }
      await logAction('aquecimento', 'iniciar_acidificacao', undefined, `${tempoMin} min`);
      onRefresh();
    } finally { setSaving(false); }
  };

  // acidificacao → ph_check
  const handleAvancarPhCheck = async () => {
    setSaving(true);
    try {
      await updateReator(reator.nodeId, { fase: 'ph_check', dataInicioFase: new Date().toISOString() });
      await logAction('acidificacao', 'avancar_ph_check');
      onRefresh();
    } finally { setSaving(false); }
  };

  // ph_check → acidificacao (rever)
  const handleReverAcidificacao = async () => {
    const tempo = novoTempoAcido ? Number(novoTempoAcido) : (reator.tempoAcidificacaoMin || 15);
    const tentativas = (reator.tentativasPh || 0) + 1;
    if (tentativas > 3) return;
    setSaving(true);
    try {
      const dataFimAcid = new Date(Date.now() + tempo * 60000).toISOString();
      await updateReator(reator.nodeId, { fase: 'acidificacao', dataInicioFase: new Date().toISOString(), dataFimAcidificacao: dataFimAcid, tentativasPh: tentativas, tempoAcidificacaoMin: tempo });
      await logAction('ph_check', 'rever_acidificacao', `tentativa ${tentativas - 1}`, `tentativa ${tentativas} / ${tempo} min`);
      onRefresh();
    } finally { setSaving(false); }
  };

  // ph_check → cozimento
  const handleAprovarPh = async () => {
    if (!phOk) return;
    setSaving(true);
    try {
      const dataFimCoz = new Date(Date.now() + 60 * 60000).toISOString();
      await updateReator(reator.nodeId, { fase: 'cozimento', dataInicioFase: new Date().toISOString(), dataFimCozimento: dataFimCoz });
      await logAction('ph_check', 'aprovar_ph', undefined, `pH ${reator.ph.toFixed(2)}`);
      onRefresh();
    } finally { setSaving(false); }
  };

  // cozimento → transferencia
  const handleAvancarTransferencia = async () => {
    setSaving(true);
    try {
      await updateReator(reator.nodeId, { fase: 'transferencia', dataInicioFase: new Date().toISOString() });
      await logAction('cozimento', 'avancar_transferencia');
      onRefresh();
    } finally { setSaving(false); }
  };

  // transferencia → inicio (reset + enviar para descanso)
  const handleConfirmarEnvioDescanso = async () => {
    setSaving(true);
    try {
      // Add to tanque pulmão
      await createTanquePulmao({
        reatorNum: reator.num, lotId: loteInput || `R${reator.num.replace('r', '')}`, volume: reator.volumeTransferido || 0,
        agtEntrada: reator.agtReator || 0, temperatura: reator.temp, phSaida: reator.ph,
        status: 'no_tanque',
      });
      // If there's a lot associated, update it to descanso with 24h timer
      if (loteInput) {
        const lote = lotesAprovados.find(l => l.lotId === loteInput);
        if (lote) {
          const now = new Date();
          const fimDescanso = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          await updateLote(lote.nodeId, {
            status: 'descanso', dataInicioDescanso: now.toISOString(), dataFimDescanso: fimDescanso.toISOString(),
            agtEstimado: reator.agtReator, _changedBy: 'producao',
          } as any);
        }
      }
      // Reset reator
      await updateReator(reator.nodeId, {
        fase: 'inicio', lotId: '', temp: 25, ph: 7.0, tentativasPh: 0, volumeTransferido: 0, agtReator: 0,
        dataFimAcidificacao: '', dataFimCozimento: '', dataInicioFase: '', tempoAcidificacaoMin: 0, observacoesProcesso: '',
      });
      await logAction('transferencia', 'enviar_descanso');
      onRefresh();
    } finally { setSaving(false); }
  };

  const handleSaveTemp = async () => {
    const temp = parseFloat(tempInput);
    if (isNaN(temp)) return;
    setSaving(true);
    try {
      const wasInRange = reator.temp >= 80 && reator.temp <= 95;
      await updateReator(reator.nodeId, { temp });
      const nowInRange = temp >= 80 && temp <= 95;
      if (!wasInRange && nowInRange) {
        await logAction('aquecimento', 'temp_faixa_ideal', String(reator.temp), String(temp));
      }
      onRefresh();
    } finally { setSaving(false); }
  };

  const handleSavePh = async () => {
    const ph = parseFloat(phInput);
    if (isNaN(ph)) return;
    setSaving(true);
    try {
      await updateReator(reator.nodeId, { ph });
      onRefresh();
    } finally { setSaving(false); }
  };

  // Phase progression dots
  const phases: ReatFase[] = ['inicio', 'autorizacao', 'aquecimento', 'acidificacao', 'ph_check', 'cozimento', 'transferencia'];
  const currentIdx = phases.indexOf(reator.fase);

  return (
    <div className="rounded-2xl border p-4 transition-all" style={{ borderColor: cfg.border, background: cfg.bg }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm border" style={{ borderColor: cfg.border }}>
            <Thermometer className="h-4.5 w-4.5" style={{ color: cfg.color }} />
          </div>
          <div>
            <span className="text-sm font-bold" style={{ color: cfg.color }}>R{reator.num.replace('r', '')}</span>
            {reator.lotId && <p className="text-[10px] font-mono text-[#6b8a6b] truncate max-w-[100px]">{reator.lotId}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full animate-pulse" style={{ background: cfg.dot }} />
          <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: cfg.color }}>{cfg.label}</span>
        </div>
      </div>

      {/* Phase progression */}
      <div className="flex items-center gap-1 mb-3">
        {phases.map((f, i) => {
          const fCfg = REAT_FASES[f];
          const isCurrent = reator.fase === f;
          const isPast = currentIdx > i;
          return (
            <div key={f} className="flex items-center gap-1">
              {i > 0 && <div className={`h-px w-1.5 ${isPast ? 'bg-[#2d5a27]' : 'bg-[#d4dbd4]'}`} />}
              <span className={`text-[8px] font-bold uppercase tracking-wider px-1 py-0.5 rounded-md ${isCurrent ? 'bg-[#2d5a27] text-white' : isPast ? 'bg-[#e8f2e8] text-[#2d5a27]' : 'bg-[#f4f6f4] text-[#9ab09a]'}`}>
                {fCfg.short}
              </span>
            </div>
          );
        })}
      </div>

      {/* State-specific content */}
      {reator.fase === 'inicio' && (
        <div className="space-y-2">
          {/* Tank stock indicator */}
          <div className="rounded-xl border border-[#0e7490]/30 bg-[#ecfeff] p-2.5 flex items-center gap-2">
            <Droplets className="h-4 w-4 text-[#0e7490] flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold text-[#0e7490]">Estoque Tanque Pulmão</p>
              <p className="text-sm font-bold tabular-nums text-[#1a2e1a]">{volumeDisponivel.toLocaleString('pt-BR')} kg &middot; AGT {agtMedioTanque.toFixed(1)}%</p>
            </div>
          </div>

          {/* Optional lot selection */}
          {lotesAprovados.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Lote (opcional)</label>
              <select className="w-full rounded-xl border border-[#d0dcd0] bg-white px-3 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]" value={loteInput} onChange={e => setLoteInput(e.target.value)}>
                <option value="">Nenhum</option>
                {lotesAprovados.map(l => (
                  <option key={l.lotId} value={l.lotId}>{l.lotId} — {l.produto}</option>
                ))}
              </select>
            </div>
          )}

          {/* Volume input — the primary control */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Quantidade de Borra (kg)</label>
            <input
              type="number"
              min="1"
              max={volumeDisponivel}
              className={`w-full rounded-xl border px-3 py-2.5 text-sm text-[#1a2e1a] outline-none transition-all ${volumeExcedeEstoque ? 'border-red-400 bg-red-50 focus:ring-2 focus:ring-red-400/20' : 'border-[#d0dcd0] bg-white focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/10'}`}
              placeholder={`Máx: ${volumeDisponivel.toLocaleString('pt-BR')} kg`}
              value={volumeInput}
              onChange={e => setVolumeInput(e.target.value)}
            />
            {volumeExcedeEstoque && (
              <p className="text-[10px] text-red-600 mt-1 font-medium">Excede o estoque disponível ({volumeDisponivel.toLocaleString('pt-BR')} kg)</p>
            )}
          </div>

          {/* AGT preview */}
          {volumeKg > 0 && !volumeExcedeEstoque && (
            <div className="rounded-lg border border-[#2d5a27]/20 bg-[#e8f2e8] px-3 py-2 text-xs text-[#2d5a27]">
              <span className="font-semibold">AGT aplicado:</span> {agtMedioTanque.toFixed(1)}% (média do tanque)
            </div>
          )}

          <button onClick={handleIniciarProcesso} disabled={saving || !volumeKg || volumeExcedeEstoque} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><Play className="h-4 w-4" />Iniciar Processo</>}
          </button>
        </div>
      )}

      {reator.fase === 'autorizacao' && (
        <div className="space-y-2">
          <div className="rounded-xl border border-[#d99700]/30 bg-[#fff8e6] p-3 text-xs">
            <p className="font-semibold text-[#7a4f00]">Aguardando autorização do Comercial</p>
            <p className="text-[#6b8a6b] mt-1">Volume: {reator.volumeTransferido || 0} kg &middot; AGT: {reator.agtReator || 0}%</p>
            {loteInput && <p className="text-[#6b8a6b]">Lote: {loteInput}</p>}
          </div>
          <button onClick={handleAutorizar} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><Check className="h-4 w-4" />Autorizar Produção</>}
          </button>
        </div>
      )}

      {reator.fase === 'aquecimento' && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b]">Temperatura Atual (°C)</label>
          <div className="flex items-center gap-1.5">
            <button onClick={() => { const v = parseFloat(tempInput) - 5; if (!isNaN(v) && v >= 0) setTempInput(v.toFixed(1)); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] active:scale-95 transition-all text-[#6b8a6b] text-lg font-bold flex-shrink-0">−</button>
            <div className="relative flex-1">
              <Thermometer className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ab09a]" />
              <input type="number" step="0.5" min="0" max="200" className="w-full h-11 rounded-xl border pl-9 pr-3 text-base font-semibold tabular-nums text-center outline-none transition-all border-[#d0dcd0] bg-white focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/10 text-[#1a2e1a]" value={tempInput} onChange={e => setTempInput(e.target.value)} onBlur={handleSaveTemp} onKeyDown={e => { if (e.key === 'Enter') handleSaveTemp(); }} />
            </div>
            <button onClick={() => { const v = parseFloat(tempInput) + 5; if (!isNaN(v) && v <= 200) setTempInput(v.toFixed(1)); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] active:scale-95 transition-all text-[#6b8a6b] text-lg font-bold flex-shrink-0">+</button>
          </div>
          <TempRangeIndicator temp={reator.temp} />
          <button onClick={handleIniciarAcidificacao} disabled={saving || !tempInRange} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><FlaskConical className="h-4 w-4" />Iniciar Acidificação <ChevronRight className="h-3.5 w-3.5" /></>}
          </button>
          {!tempInRange && <p className="text-[10px] text-[#9ab09a]">Aqueça para 80-95°C para habilitar</p>}
        </div>
      )}

      {reator.fase === 'acidificacao' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="h-3.5 w-3.5 text-[#ea580c]" />
            <span className="text-[11px] font-semibold text-[#ea580c]">Timer Acidificação ({reator.tempoAcidificacaoMin || 0} min)</span>
          </div>
          {reator.dataFimAcidificacao && <CountdownTimer dataFim={reator.dataFimAcidificacao} />}
          <button onClick={handleAvancarPhCheck} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <>Verificar pH <ChevronRight className="h-3.5 w-3.5" /></>}
          </button>
        </div>
      )}

      {reator.fase === 'ph_check' && (
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b]">pH Atual</label>
          <div className="flex items-center gap-1.5">
            <button onClick={() => { const v = parseFloat(phInput) - 0.1; if (!isNaN(v) && v >= 0) setPhInput(v.toFixed(2)); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] active:scale-95 transition-all text-[#6b8a6b] text-lg font-bold flex-shrink-0">−</button>
            <div className="relative flex-1">
              <FlaskConical className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ab09a]" />
              <input type="number" step="0.05" min="0" max="14" className={`w-full h-11 rounded-xl border pl-9 pr-3 text-base font-semibold tabular-nums text-center outline-none transition-all ${phOk ? 'border-[#2d5a27] ring-2 ring-[#2d5a27]/20' : 'border-red-400 ring-2 ring-red-400/20'} text-[#1a2e1a]`} value={phInput} onChange={e => setPhInput(e.target.value)} onBlur={handleSavePh} onKeyDown={e => { if (e.key === 'Enter') handleSavePh(); }} />
            </div>
            <button onClick={() => { const v = parseFloat(phInput) + 0.1; if (!isNaN(v) && v <= 14) setPhInput(v.toFixed(2)); }} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d0dcd0] bg-white hover:bg-[#f4f6f4] active:scale-95 transition-all text-[#6b8a6b] text-lg font-bold flex-shrink-0">+</button>
          </div>
          <p className={`text-[10px] font-medium ${phOk ? 'text-[#2d5a27]' : 'text-red-600'}`}>
            {phOk ? '✓ pH na faixa (1.5-2.0)' : `✗ pH fora da faixa (1.5-2.0)`}
          </p>

          {phOk && (
            <button onClick={handleAprovarPh} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
              {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><Check className="h-4 w-4" />Aprovar pH → Cozimento</>}
            </button>
          )}

          {!phOk && (
            <div className="space-y-2">
              {(reator.tentativasPh || 0) >= 3 ? (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700">
                  <AlertTriangle className="h-4 w-4 inline mr-1" />Máximo de tentativas atingido — consulte o supervisor
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1">Tempo extra de acidificação (min)</label>
                    <input type="number" className="w-full rounded-xl border border-[#d0dcd0] bg-white px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]" placeholder={String(reator.tempoAcidificacaoMin || 15)} value={novoTempoAcido} onChange={e => setNovoTempoAcido(e.target.value)} />
                  </div>
                  <button onClick={handleReverAcidificacao} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
                    {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><FlaskConical className="h-4 w-4" />Rever Acidificação (tentativa {(reator.tentativasPh || 0) + 1}/3)</>}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {reator.fase === 'cozimento' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="h-3.5 w-3.5 text-[#7c2d00]" />
            <span className="text-[11px] font-semibold text-[#7c2d00]">Timer Cozimento (60 min)</span>
          </div>
          {reator.dataFimCozimento && <CountdownTimer dataFim={reator.dataFimCozimento} />}
          <button onClick={handleAvancarTransferencia} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <>Avançar → Transferência <ChevronRight className="h-3.5 w-3.5" /></>}
          </button>
        </div>
      )}

      {reator.fase === 'transferencia' && (
        <div className="space-y-2">
          <div className="rounded-xl border border-[#4a8a42]/30 bg-[#e8f2e8] p-3 text-xs space-y-1">
            <p className="font-semibold text-[#2d5a27]">Resumo do Processo</p>
            {loteInput && <p className="text-[#3d5c3d]">Lote: {loteInput}</p>}
            <p className="text-[#3d5c3d]">Volume: {reator.volumeTransferido || 0} kg &middot; AGT: {reator.agtReator || 0}%</p>
            <p className="text-[#3d5c3d]">Temp: {reator.temp}°C &middot; pH: {reator.ph.toFixed(2)}</p>
            {reator.tentativasPh && reator.tentativasPh > 0 && <p className="text-[#d97706]">Tentativas pH: {reator.tentativasPh}</p>}
          </div>
          <button onClick={handleConfirmarEnvioDescanso} disabled={saving} className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all">
            {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />...</> : <><ArrowRight className="h-4 w-4" />Confirmar Envio para Descanso</>}
          </button>
        </div>
      )}
    </div>
  );
}