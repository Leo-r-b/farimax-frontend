import * as React from 'react';
import { Truck, Thermometer, Package, CheckCircle, XCircle, TrendingUp, Activity, Zap } from 'lucide-react';
import type { Lote, Reator, SystemAlert } from '../types';
import { MetricCard } from './ui/MetricCard';
import { StatusBadge } from './ui/StatusBadge';
import { AlertPanel } from './ui/AlertPanel';
import { UserManagementPanel } from './UserManagementPanel';
import { STATIONS, STATION_LABELS, MODULE_COLORS } from '../lib/theme';

interface Props { lotes: Lote[]; reatores: Reator[]; alerts: SystemAlert[]; onAcknowledge: (id: string) => void; loading: boolean; }

export function ControlTower({ lotes, reatores, alerts, onAcknowledge, loading }: Props) {
  const lotesAtivos = lotes.filter(l => !['concluido','reprovado'].includes(l.status)).length;
  const lotesReprovados = lotes.filter(l => l.status === 'reprovado').length;
  const lotesOk = lotes.filter(l => l.status === 'concluido').length;
  const criticalAlerts = alerts.filter(a => a.severity === 'critical' && !a.acknowledged).length;
  const reatoresAtivos = reatores.filter(r => r.fase !== 'inicio').length;
  const stationCounts = STATIONS.reduce<Record<string, number>>((acc, s) => { acc[s] = lotes.filter(l => l.status === s).length; return acc; }, {});
  const rendArr = lotes.filter(l => l.rendimento !== undefined);
  const rendMedio = rendArr.length > 0 ? rendArr.reduce((sum, l) => sum + (l.rendimento ?? 0), 0) / rendArr.length : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2d5a27] border-t-transparent" />
          <span className="text-sm text-[#6b8a6b]">Carregando dados...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard label="Lotes Ativos" value={lotesAtivos} icon={<Activity className="h-4 w-4" />} status="neutral" subtitle="em processamento" />
        <MetricCard label="Reatores" value={`${reatoresAtivos}/4`} icon={<Thermometer className="h-4 w-4" />} status={reatoresAtivos > 0 ? 'ok' : 'neutral'} />
        <MetricCard label="Alertas Críticos" value={criticalAlerts} icon={<Zap className="h-4 w-4" />} status={criticalAlerts > 0 ? 'crit' : 'ok'} />
        <MetricCard label="Concluídos" value={lotesOk} icon={<CheckCircle className="h-4 w-4" />} status="ok" />
        <MetricCard label="Reprovados" value={lotesReprovados} icon={<XCircle className="h-4 w-4" />} status={lotesReprovados > 0 ? 'warn' : 'neutral'} />
        <MetricCard label="Rendimento Médio" value={rendMedio > 0 ? rendMedio.toFixed(1) : '—'} unit={rendMedio > 0 ? '%' : ''} icon={<TrendingUp className="h-4 w-4" />} status={rendMedio >= 85 ? 'ok' : rendMedio > 0 ? 'warn' : 'neutral'} />
      </div>

      {/* Heatmap */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2"><Package className="h-4 w-4 text-[#2d5a27]" />Mapa de Calor — Fluxo de Produção</h3>
          <span className="text-xs text-[#9ab09a]">{lotes.length} lotes totais</span>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {STATIONS.map((station) => {
            const count = stationCounts[station] ?? 0;
            const mc = MODULE_COLORS[station];
            const alpha = Math.round((count === 0 ? 0.08 : Math.min(0.15 + count * 0.25, 0.9)) * 255).toString(16).padStart(2, '0');
            return (
              <div key={station} className="flex flex-col items-center gap-2 rounded-lg p-3 transition-all" style={{ background: mc.color + alpha }}>
                <span className="text-2xl font-bold tabular-nums" style={{ color: count > 0 ? mc.color : '#374151' }}>{count}</span>
                <span className="text-center text-[9px] font-semibold uppercase tracking-wide leading-tight" style={{ color: count > 0 ? mc.color + 'cc' : '#374151' }}>{STATION_LABELS[station]}</span>
              </div>
            );
          })}
        </div>
        <p className="text-center mt-3 text-[10px] text-slate-700 tracking-widest">PORTARIA → PESAGEM INICIAL → LAB → COMERCIAL → PRODUÇÃO → PESAGEM FINAL → ESTOQUE</p>
      </div>

      {/* Reatores */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#1a2e1a] mb-4 flex items-center gap-2"><Thermometer className="h-4 w-4 text-orange-500" />Status dos Reatores</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {reatores.map(r => {
            const phOk = r.ph >= 1.5 && r.ph <= 2.0;
            const isActive = r.fase !== 'inicio';
            const phRelevant = ['acidificacao','ph_check','cozimento'].includes(r.fase);
            return (
              <div key={r.num} className="rounded-xl border p-3 transition-all"
                style={{ borderColor: isActive ? '#f9731680' : '#d4dbd4', background: isActive ? '#fff7ed' : '#f8faf8' }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-orange-600">R{r.num.replace('r','')}</span>
                  <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-orange-500 animate-pulse' : 'bg-[#d4dbd4]'}`} />
                </div>
                {r.lotId && <p className="text-[10px] text-[#6b8a6b] mb-1 truncate">{r.lotId}</p>}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#9ab09a]">Temp</span>
                    <span className={`text-xs font-semibold tabular-nums ${r.temp >= 75 && isActive ? 'text-orange-600' : 'text-[#6b8a6b]'}`}>{r.temp}°C</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#9ab09a]">pH</span>
                    <span className={`text-xs font-semibold tabular-nums ${phRelevant ? (phOk ? 'text-[#2d5a27]' : 'text-red-600 animate-pulse') : 'text-[#6b8a6b]'}`}>{r.ph.toFixed(2)}</span>
                  </div>
                </div>
                <div className="mt-2">
                  <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: isActive ? '#ea580c' : '#9ab09a' }}>
                    {r.fase === 'inicio' ? 'Livre' : r.fase.replace('_',' ')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lotes Table */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#1a2e1a] mb-4 flex items-center gap-2"><Truck className="h-4 w-4 text-[#2d5a27]" />Lotes em Processamento</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#e8ece8]">
                {['Lote','Produto','Fornecedor','Placa','Peso (kg)','Status','Comercial'].map(h => (
                  <th key={h} className="py-2 pr-4 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f4f0]">
              {lotes.filter(l => !['concluido','reprovado'].includes(l.status)).map(lote => {
                const isAprov = lote.decisaoComercial === 'aprovado';
                const isRecus = lote.decisaoComercial === 'recusado';
                return (
                  <tr key={lote.lotId} className="hover:bg-[#f8faf8] transition-colors">
                    <td className="py-2.5 pr-4 font-mono font-bold text-[#2d5a27]">{lote.lotId}</td>
                    <td className="py-2.5 pr-4 text-[#1a2e1a]">{lote.produto}</td>
                    <td className="py-2.5 pr-4 text-[#6b8a6b]">{lote.fornecedor}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#3d5c3d]">{lote.placa}</td>
                    <td className="py-2.5 pr-4 text-[#1a2e1a] tabular-nums">{lote.pesoEntrada.toLocaleString('pt-BR')}</td>
                    <td className="py-2.5 pr-4"><StatusBadge status={lote.status} size="sm" /></td>
                    <td className="py-2.5 pr-4">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isAprov ? 'text-[#2d5a27] bg-[#e8f2e8]' : isRecus ? 'text-red-600 bg-red-50' : 'text-amber-700 bg-amber-50'}`}>
                        {isAprov ? '✓ Aprovado' : isRecus ? '✗ Recusado' : '⏳ Pendente'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alertas */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#1a2e1a] mb-4 flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500" />Central de Alertas
          {criticalAlerts > 0 && <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{criticalAlerts}</span>}
        </h3>
        <AlertPanel alerts={alerts} onAcknowledge={onAcknowledge} />
      </div>

      <UserManagementPanel />
    </div>
  );
}