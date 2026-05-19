import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Package, Check, Scale, FileText, Droplets, Gauge, TrendingUp, Info, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import type { Lote, TanquePulmao, TanqueResumo } from '../types';
import { StatusBadge } from './ui/StatusBadge';
import { SectionCard, StatsCard, SearchBar, EmptyState, FlowNote } from './ui/SharedUI';
import { updateLote, fetchTanqueResumo } from '../lib/api';
import { FC, LC } from '../lib/theme';

interface Props { lotes: Lote[]; tanquePulmao: TanquePulmao[]; onRefresh: () => void; }

// ── SVG Cylindrical Tank (full-size for Estoque tab) ──────────────────────────────

const MAX_CAPACITY = 25000;

function CylindricalTank({ level, agtMedio }: { level: number; agtMedio: number }) {
  const pct = Math.min(100, Math.max(0, level));
  const liquidHeight = (pct / 100) * 260;
  const liquidY = 290 - liquidHeight;

  const liquidBaseColor = agtMedio >= 95 ? '#b87333' : agtMedio >= 85 ? '#c68642' : '#d4a458';
  const liquidHighlight = agtMedio >= 95 ? '#d4944a' : agtMedio >= 85 ? '#daa060' : '#e0b870';
  const liquidDeep = agtMedio >= 95 ? '#8b5a2b' : agtMedio >= 85 ? '#a06830' : '#b88040';

  return (
    <svg viewBox="0 0 200 380" className="w-full max-w-[240px] mx-auto drop-shadow-xl">
      <defs>
        <linearGradient id="tankBodyE" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a0a8a0" />
          <stop offset="10%" stopColor="#c0c8c0" />
          <stop offset="35%" stopColor="#d8e0d8" />
          <stop offset="50%" stopColor="#e4ece4" />
          <stop offset="65%" stopColor="#d8e0d8" />
          <stop offset="90%" stopColor="#c0c8c0" />
          <stop offset="100%" stopColor="#a0a8a0" />
        </linearGradient>
        <linearGradient id="liquidFillE" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={liquidDeep} stopOpacity="0.92" />
          <stop offset="25%" stopColor={liquidBaseColor} stopOpacity="0.88" />
          <stop offset="50%" stopColor={liquidHighlight} stopOpacity="0.82" />
          <stop offset="75%" stopColor={liquidBaseColor} stopOpacity="0.88" />
          <stop offset="100%" stopColor={liquidDeep} stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="meniscusE" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={liquidHighlight} stopOpacity="0.7" />
          <stop offset="100%" stopColor={liquidBaseColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="glassReflectE" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="white" stopOpacity="0.18" />
          <stop offset="20%" stopColor="white" stopOpacity="0.08" />
          <stop offset="50%" stopColor="white" stopOpacity="0.02" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="depthShadeE" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={liquidDeep} stopOpacity="0" />
          <stop offset="100%" stopColor={liquidDeep} stopOpacity="0.35" />
        </linearGradient>
        <clipPath id="tankClipE">
          <path d="M35,40 L35,290 Q35,305 50,305 L150,305 Q165,305 165,290 L165,40 Q165,25 150,25 L50,25 Q35,25 35,40 Z" />
        </clipPath>
        <filter id="bubbleFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.06" numOctaves="2" seed="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" />
        </filter>
      </defs>

      {/* Tank shadow */}
      <ellipse cx="100" cy="335" rx="68" ry="8" fill="#00000012" />

      {/* Stand/legs */}
      <rect x="42" y="308" width="12" height="22" rx="2" fill="#8a928a" />
      <rect x="146" y="308" width="12" height="22" rx="2" fill="#8a928a" />
      <rect x="56" y="318" width="88" height="5" rx="2" fill="#9aa29a" />

      {/* Tank body */}
      <path d="M35,40 Q35,25 50,25 L150,25 Q165,25 165,40 L165,290 Q165,305 150,305 L50,305 Q35,305 35,290 Z"
        fill="url(#tankBodyE)" stroke="#8a928a" strokeWidth="1.8" />

      {/* Bottom rim */}
      <ellipse cx="100" cy="305" rx="65" ry="7" fill="#9aa29a" stroke="#8a928a" strokeWidth="0.5" />

      {/* Top rim */}
      <ellipse cx="100" cy="25" rx="65" ry="7" fill="#b8c0b8" stroke="#8a928a" strokeWidth="0.5" />

      {/* Top cap */}
      <ellipse cx="100" cy="21" rx="58" ry="5" fill="#d0d8d0" stroke="#8a928a" strokeWidth="0.5" />

      {/* Inlet pipe */}
      <rect x="88" y="3" width="24" height="18" rx="3" fill="#a8b0a8" stroke="#8a928a" strokeWidth="0.8" />
      <rect x="93" y="-2" width="14" height="8" rx="2" fill="#c0c8c0" stroke="#8a928a" strokeWidth="0.5" />
      <ArrowDownToLine className="absolute" style={{ display: 'none' }} />

      {/* Outlet pipe bottom */}
      <rect x="92" y="307" width="16" height="12" rx="2" fill="#8a928a" stroke="#6b7a6b" strokeWidth="0.5" />
      <circle cx="100" cy="322" r="4" fill="#6b7a6b" stroke="#5a6a5a" strokeWidth="0.5" />

      {/* Liquid */}
      <g clipPath="url(#tankClipE)">
        {pct > 0 && (
          <>
            <rect x="36" y={liquidY} width="128" height={liquidHeight + 2} fill="url(#liquidFillE)" />
            <ellipse cx="100" cy={liquidY} rx="64" ry="6" fill="url(#meniscusE)" />
            <rect x="36" y={liquidY} width="128" height={liquidHeight + 2} fill="url(#depthShadeE)" />

            {/* Bubble effects */}
            <g filter="url(#bubbleFilter)" opacity="0.12">
              <circle cx="70" cy={liquidY + liquidHeight * 0.7} r="3" fill={liquidHighlight} />
              <circle cx="110" cy={liquidY + liquidHeight * 0.5} r="2" fill={liquidHighlight} />
              <circle cx="85" cy={liquidY + liquidHeight * 0.3} r="1.5" fill={liquidHighlight} />
              <circle cx="125" cy={liquidY + liquidHeight * 0.8} r="2.5" fill={liquidHighlight} />
            </g>

            {/* Wave line */}
            <path d={`M36,${liquidY + 3} Q70,${liquidY - 2} 100,${liquidY + 3} Q130,${liquidY + 8} 164,${liquidY + 3}`}
              fill="none" stroke={liquidHighlight} strokeWidth="1" opacity="0.35" />
            <path d={`M36,${liquidY + 8} Q70,${liquidY + 4} 100,${liquidY + 8} Q130,${liquidY + 12} 164,${liquidY + 8}`}
              fill="none" stroke={liquidHighlight} strokeWidth="0.6" opacity="0.2" />
          </>
        )}
      </g>

      {/* Glass reflection */}
      <path d="M35,40 Q35,25 50,25 L150,25 Q165,25 165,40 L165,290 Q165,305 150,305 L50,305 Q35,305 35,290 Z"
        fill="url(#glassReflectE)" />

      {/* Level ruler — right side */}
      <g transform="translate(170, 25)">
        {[0, 25, 50, 75, 100].map((mark) => {
          const y = 280 - (mark / 100) * 260;
          return (
            <g key={mark}>
              <line x1="0" y1={y} x2="12" y2={y} stroke="#6b8a6b" strokeWidth="1" />
              <text x="15" y={y + 4} fontSize="9" fill="#3d5c3d" fontFamily="monospace" fontWeight="600">{mark}%</text>
            </g>
          );
        })}
        {Array.from({ length: 21 }, (_, i) => {
          const mark = i * 5;
          if (mark % 25 === 0) return null;
          const y = 280 - (mark / 100) * 260;
          const len = mark % 10 === 0 ? 7 : 4;
          return <line key={mark} x1="0" y1={y} x2={len} y2={y} stroke="#9ab09a" strokeWidth="0.5" />;
        })}
      </g>

      {/* Level pointer */}
      {pct > 0 && (
        <g transform={`translate(170, ${280 - (pct / 100) * 260})`}>
          <polygon points="-6,-5 -6,5 3,0" fill="#ea580c" />
          <text x="6" y="4" fontSize="10" fill="#ea580c" fontWeight="700" fontFamily="monospace">{pct.toFixed(0)}%</text>
        </g>
      )}

      {/* Volume label inside tank */}
      {pct > 10 && (
        <text x="100" y={liquidY + liquidHeight / 2 + 5} textAnchor="middle" fontSize="14" fontWeight="700" fontFamily="monospace" fill="white" opacity="0.5">
          {pct.toFixed(0)}%
        </text>
      )}
    </svg>
  );
}

// ── Lot completion card ──────────────────────────────────────────────────────────

function LoteEstoqueCard({ lote, onAdvance }: { lote: Lote; onAdvance: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [pesoSaida, setPesoSaida] = useState(String(lote.pesoSaida || ''));
  const [obs, setObs] = useState(lote.obsGeral || '');
  const [saving, setSaving] = useState(false);

  const hasPeso = lote.pesoEntrada > 0 && Number(pesoSaida) > 0;
  const rendimento = hasPeso ? ((Number(pesoSaida) / lote.pesoEntrada) * 100).toFixed(1) : null;

  const handleConcluir = async () => {
    setSaving(true);
    try {
      await updateLote(lote.nodeId, { status: 'concluido', pesoSaida: Number(pesoSaida) || undefined, rendimento: rendimento ? Number(rendimento) : undefined, obsGeral: obs || lote.obsGeral, _changedBy: 'estoque' });
      onAdvance();
    } finally { setSaving(false); }
  };

  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden hover:border-emerald-300 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold text-emerald-700">{lote.lotId}</span>
            <span className="text-xs text-[#1a2e1a] font-medium">{lote.produto}</span>
            {lote.pesoEntrada > 0 && <span className="text-[10px] text-[#9ab09a] tabular-nums">entrada: {lote.pesoEntrada.toLocaleString('pt-BR')} kg</span>}
          </div>
          <p className="text-[11px] text-[#6b8a6b] mt-0.5 truncate">{lote.fornecedor} · {lote.placa}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={lote.status} size="sm" />
          <button onClick={() => setExpanded(v => !v)} className="text-[#9ab09a] hover:text-emerald-600 transition-colors p-1">{expanded ? '▲' : '▼'}</button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-[#e8ece8] bg-[#f8faf8] px-4 py-4 space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
            {[['Fornecedor',lote.fornecedor],['Produto',lote.produto],['Peso Entrada',lote.pesoEntrada?lote.pesoEntrada.toLocaleString('pt-BR')+' kg':'—']].map(([l,v]) => (
              <div key={l as string}><p className="text-[10px] text-[#9ab09a] uppercase tracking-wider">{l}</p><p className="text-xs text-[#1a2e1a] font-medium mt-0.5">{v}</p></div>
            ))}
          </div>
          <div className="rounded-xl border border-[#d0dcd0] bg-white p-3 space-y-3">
            <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5"><Scale className="h-3.5 w-3.5" />Pesagem de Saída & Conclusão</p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className={LC}>Peso Saída (kg)</label><input type="number" className={FC} placeholder="Ex: 26000" value={pesoSaida} onChange={e=>setPesoSaida(e.target.value)} /></div>
              <div><label className={LC}>Nº Laudo / NF Saída</label><div className="relative"><FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9ab09a]" /><input className={FC+' pl-8'} placeholder="LAU-0001" /></div></div>
            </div>
            {rendimento && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
                <span className="text-xs text-emerald-700">Rendimento calculado:</span>
                <span className="font-bold text-emerald-700 text-sm tabular-nums">{rendimento}%</span>
                <span className="text-[10px] text-emerald-500 ml-auto">{Number(pesoSaida).toLocaleString('pt-BR')} / {lote.pesoEntrada.toLocaleString('pt-BR')} kg</span>
              </div>
            )}
            <div><label className={LC}>Observações finais</label><textarea className={FC+' resize-none'} rows={2} placeholder="Condições do produto, armazenamento..." value={obs} onChange={e=>setObs(e.target.value)} /></div>
            <button onClick={handleConcluir} disabled={saving} className="flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 px-4 py-2.5 text-sm font-bold text-white transition-all">
              {saving ? <><div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Salvando...</> : <><Check className="h-4 w-4" />Dar Baixa → Concluído</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LoteConcluido({ lote }: { lote: Lote }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 overflow-hidden animate-fade-in">
      <div className="flex items-center gap-3 px-4 py-3">
        <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="font-mono text-xs font-bold text-emerald-700">{lote.lotId}</span>
          <span className="text-xs text-emerald-600 ml-2">{lote.produto}</span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {lote.rendimento && <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">{lote.rendimento}% rend.</span>}
          <StatusBadge status="concluido" size="sm" />
          <button onClick={() => setExpanded(v => !v)} className="text-emerald-400 hover:text-emerald-700 transition-colors p-1">{expanded ? '▲' : '▼'}</button>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-emerald-100 px-4 py-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 animate-fade-in">
          {[['Fornecedor',lote.fornecedor],['Peso Entrada',lote.pesoEntrada?lote.pesoEntrada.toLocaleString('pt-BR')+' kg':'—'],['Peso Saída',lote.pesoSaida?lote.pesoSaida.toLocaleString('pt-BR')+' kg':'—'],['Rendimento',lote.rendimento?lote.rendimento+'%':'—']].map(([l,v]) => (
            <div key={l as string}><p className="text-[10px] text-emerald-400 uppercase tracking-wider">{l}</p><p className="text-xs text-emerald-800 font-medium mt-0.5">{v}</p></div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Module ──────────────────────────────────────────────────────────────────

export function EstoqueModule({ lotes, tanquePulmao, onRefresh }: Props) {
  const [search, setSearch] = useState('');
  const [tanqueResumo, setTanqueResumo] = useState<TanqueResumo | null>(null);

  const loadResumo = useCallback(async () => {
    try {
      const resumo = await fetchTanqueResumo();
      setTanqueResumo(resumo);
    } catch {}
  }, []);

  useEffect(() => { loadResumo(); }, [loadResumo, tanquePulmao]);

  const volumeTotal = tanqueResumo?.volumeTotal || 0;
  const agtMedio = tanqueResumo?.agtMedioPonderado || 0;
  const oleoDisponivel = tanqueResumo?.oleoDisponivel || 0;
  const totalEntradas = tanqueResumo?.totalEntradas || 0;
  const pct = Math.min(100, (volumeTotal / MAX_CAPACITY) * 100);

  const noEstoque = lotes.filter(l => l.status === 'estoque');
  const concluidos = lotes.filter(l => l.status === 'concluido');
  const filtered = noEstoque.filter(l => {
    const q = search.toLowerCase();
    return !q || l.lotId.toLowerCase().includes(q) || l.placa.toLowerCase().includes(q) || l.motorista.toLowerCase().includes(q) || l.produto.toLowerCase().includes(q);
  });
  const totalPeso = noEstoque.reduce((acc, l) => acc + (l.pesoEntrada || 0), 0);

  // Active entries in the tank (for traceability)
  const activeEntries = tanquePulmao.filter(tp => tp.status === 'no_tanque' || tp.status === 'em_processo');

  return (
    <div className="space-y-5">
      {/* ── TANQUE PULMÃO — Command Center ── */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden shadow-sm">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-[#e8ece8] bg-gradient-to-r from-[#ecfeff] via-[#f0fdf4] to-[#ecfeff]">
          <Droplets className="h-5 w-5 text-[#0e7490]" />
          <span className="text-base font-bold text-[#1a2e1a]">Tanque Pulmão — Centro de Estoque</span>
          <span className="ml-auto text-[10px] font-semibold rounded-full bg-[#0e7490]/10 text-[#0e7490] px-2.5 py-0.5">
            {totalEntradas} entrada{totalEntradas !== 1 ? 's' : ''} ativa{totalEntradas !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-8">
            {/* Left: Large SVG Tank */}
            <div className="flex-shrink-0 w-[200px] lg:w-[240px]">
              <CylindricalTank level={pct} agtMedio={agtMedio} />
            </div>

            {/* Right: Metrics cards */}
            <div className="flex-1 space-y-4 min-w-0">
              {/* Volume Total */}
              <div className="rounded-xl border border-[#0e7490]/20 bg-[#ecfeff] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Droplets className="h-4 w-4 text-[#0e7490]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0e7490]">Volume Total em Estoque</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums text-[#1a2e1a]">{volumeTotal.toLocaleString('pt-BR')}</span>
                  <span className="text-sm text-[#6b8a6b]">kg</span>
                </div>
                <p className="text-[10px] text-[#9ab09a] mt-1">{pct.toFixed(0)}% da capacidade ({MAX_CAPACITY.toLocaleString('pt-BR')} kg)</p>
                <div className="w-full h-2 bg-[#d0e8e8] rounded-full overflow-hidden mt-2">
                  <div className="h-full bg-[#0e7490] rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {/* AGT Médio + Óleo */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#2d5a27]/20 bg-[#f0fdf4] p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Gauge className="h-4 w-4 text-[#2d5a27]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2d5a27]">AGT Médio Ponderado</span>
                  </div>
                  <span className="text-2xl font-bold tabular-nums text-[#2d5a27]">{agtMedio.toFixed(1)}%</span>
                  <p className="text-[9px] text-[#6b8a6b] mt-1">Média ponderada por volume</p>
                </div>
                <div className="rounded-xl border border-[#0e7490]/20 bg-[#ecfeff] p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <TrendingUp className="h-4 w-4 text-[#0e7490]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0e7490]">Ácido Graxo Total Disponível</span>
                  </div>
                  <span className="text-2xl font-bold tabular-nums text-[#0e7490]">{oleoDisponivel.toLocaleString('pt-BR')}</span>
                  <span className="text-xs text-[#6b8a6b] ml-0.5">kg</span>
                  <p className="text-[9px] text-[#6b8a6b] mt-1">Vol &times; AGT / 100</p>
                </div>
              </div>

              {/* Formula */}
              <div className="rounded-lg border border-[#e8ece8] bg-[#f8faf8] px-3 py-2 flex items-start gap-2">
                <Info className="h-3.5 w-3.5 text-[#9ab09a] mt-0.5 flex-shrink-0" />
                <p className="text-[10px] text-[#6b8a6b] leading-relaxed">
                  Cálculo: Óleo Disponível = Volume Total &times; AGT Médio / 100<br />
                  {volumeTotal.toLocaleString('pt-BR')} kg &times; {agtMedio.toFixed(1)}% / 100 = <strong className="text-[#0e7490]">{oleoDisponivel.toLocaleString('pt-BR')} kg de óleo disponível</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Traceability Table */}
          {activeEntries.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <ArrowUpFromLine className="h-4 w-4 text-[#0e7490]" />
                <span className="text-xs font-bold text-[#1a2e1a]">Composição do Tanque — Rastreabilidade</span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#e8ece8]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#f4f6f4] border-b border-[#e8ece8]">
                      <th className="py-2.5 px-3 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Reator</th>
                      <th className="py-2.5 px-3 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Lote Origem</th>
                      <th className="py-2.5 px-3 text-right font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Volume (kg)</th>
                      <th className="py-2.5 px-3 text-right font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">AGT (%)</th>
                      <th className="py-2.5 px-3 text-right font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Óleo (kg)</th>
                      <th className="py-2.5 px-3 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Temp (°C)</th>
                      <th className="py-2.5 px-3 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">pH Saída</th>
                      <th className="py-2.5 px-3 text-left font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Entrada</th>
                      <th className="py-2.5 px-3 text-center font-semibold text-[#6b8a6b] uppercase tracking-wider text-[10px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4f6f4]">
                    {activeEntries.map(tp => {
                      const oleo = tp.volume * (tp.agtEntrada / 100);
                      const statusColor = tp.status === 'no_tanque' ? 'text-[#2d5a27] bg-[#e8f2e8]' : 'text-[#0e7490] bg-[#ecfeff]';
                      return (
                        <tr key={tp.nodeId} className="hover:bg-[#f8faf8] transition-colors">
                          <td className="py-2 px-3 font-mono font-bold text-[#1a2e1a]">R{tp.reatorNum.replace('r', '')}</td>
                          <td className="py-2 px-3 font-mono text-[#6b8a6b]">{tp.lotId}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-medium text-[#1a2e1a]">{tp.volume.toLocaleString('pt-BR')}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-medium text-[#2d5a27]">{tp.agtEntrada.toFixed(1)}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-medium text-[#0e7490]">{oleo.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</td>
                          <td className="py-2 px-3 tabular-nums text-[#6b8a6b]">{tp.temperatura.toFixed(0)}</td>
                          <td className="py-2 px-3 tabular-nums text-[#6b8a6b]">{tp.phSaida.toFixed(1)}</td>
                          <td className="py-2 px-3 text-[#9ab09a]">{tp.dataEntrada ? new Date(tp.dataEntrada).toLocaleDateString('pt-BR') : '—'}</td>
                          <td className="py-2 px-3 text-center"><span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${statusColor}`}>{tp.status === 'no_tanque' ? 'No Tanque' : 'Em Processo'}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#f4f6f4] border-t-2 border-[#d4dbd4]">
                      <td className="py-2.5 px-3 font-bold text-[#1a2e1a]" colSpan={2}>TOTAL</td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[#1a2e1a]">{activeEntries.reduce((s, tp) => s + tp.volume, 0).toLocaleString('pt-BR')}</td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[#2d5a27]">{agtMedio.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[#0e7490]">{activeEntries.reduce((s, tp) => s + tp.volume * (tp.agtEntrada / 100), 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</td>
                      <td colSpan={4} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {activeEntries.length === 0 && (
            <div className="mt-6 text-center py-8 bg-[#f8faf8] rounded-xl border border-dashed border-[#d4dbd4]">
              <Droplets className="h-8 w-8 text-[#d4dbd4] mx-auto mb-2" />
              <p className="text-sm text-[#9ab09a] font-medium">Tanque Pulmão vazio</p>
              <p className="text-[11px] text-[#9ab09a] mt-0.5">Aguardando transferência dos reatores</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Stats bar ── */}
      <div className="grid grid-cols-3 gap-3">
        <StatsCard label="No estoque" value={noEstoque.length} color="#059669" bg="#ecfdf5" border="#6ee7b744" />
        <StatsCard label="Kg em estoque" value={totalPeso > 0 ? (totalPeso / 1000).toFixed(1) + 't' : '0'} color="#065f46" bg="#d1fae5" border="#34d39944" />
        <StatsCard label="Concluídos" value={concluidos.length} color="#14532d" bg="#bbf7d0" border="#22c55e44" />
      </div>

      {/* ── Lotes no Estoque ── */}
      <SectionCard icon={<Package className="h-4 w-4 text-emerald-700" />} title="Lotes no Estoque" badge={`${noEstoque.length} lote(s)`} action={<SearchBar value={search} onChange={setSearch} placeholder="Buscar lote, placa..." />}>
        {filtered.length === 0 ? (
          <EmptyState icon={<Package className="h-8 w-8" />} message={search ? 'Nenhum resultado encontrado' : 'Estoque vazio no momento'} />
        ) : (
          <div className="space-y-2">{filtered.map(lote => <LoteEstoqueCard key={lote.nodeId} lote={lote} onAdvance={onRefresh} />)}</div>
        )}
      </SectionCard>

      {/* ── Histórico ── */}
      {concluidos.length > 0 && (
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2 mb-3"><Check className="h-4 w-4 text-emerald-600" />Histórico — Lotes Concluídos<span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{concluidos.length}</span></h3>
          <div className="space-y-2">{concluidos.map(lote => <LoteConcluido key={lote.nodeId} lote={lote} />)}</div>
        </div>
      )}

      <FlowNote text="Fluxo: <strong>Portaria → Balança → Laboratório → Comercial → Produção → Tridecanter → Estoque → Concluído</strong>" />
    </div>
  );
}