import * as React from 'react';
import { Droplets, Gauge, TrendingUp, Info } from 'lucide-react';
import type { TanquePulmao, TanqueResumo } from '../../types';

interface Props {
  tanquePulmao: TanquePulmao[];
  resumo: TanqueResumo | null;
}

const MAX_CAPACITY = 25000; // 25,000 kg

function CylindricalTank({ level, agtMedio }: { level: number; agtMedio: number }) {
  const pct = Math.min(100, Math.max(0, level));
  const liquidHeight = (pct / 100) * 180;
  const liquidY = 210 - liquidHeight;

  // Determine liquid color based on AGT quality
  const liquidBaseColor = agtMedio >= 95 ? '#b87333' : agtMedio >= 85 ? '#c68642' : '#d4a458';
  const liquidHighlight = agtMedio >= 95 ? '#d4944a' : agtMedio >= 85 ? '#daa060' : '#e0b870';
  const liquidDeep = agtMedio >= 95 ? '#8b5a2b' : agtMedio >= 85 ? '#a06830' : '#b88040';

  return (
    <svg viewBox="0 0 140 280" className="w-full max-w-[160px] mx-auto drop-shadow-lg">
      <defs>
        {/* Tank body gradient — metallic */}
        <linearGradient id="tankBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a8b0a8" />
          <stop offset="15%" stopColor="#c8d0c8" />
          <stop offset="50%" stopColor="#d8e0d8" />
          <stop offset="85%" stopColor="#c8d0c8" />
          <stop offset="100%" stopColor="#a0a8a0" />
        </linearGradient>

        {/* Liquid gradient — amber borra */}
        <linearGradient id="liquidFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={liquidDeep} stopOpacity="0.9" />
          <stop offset="30%" stopColor={liquidBaseColor} stopOpacity="0.85" />
          <stop offset="50%" stopColor={liquidHighlight} stopOpacity="0.8" />
          <stop offset="70%" stopColor={liquidBaseColor} stopOpacity="0.85" />
          <stop offset="100%" stopColor={liquidDeep} stopOpacity="0.9" />
        </linearGradient>

        {/* Meniscus highlight */}
        <linearGradient id="meniscus" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={liquidHighlight} stopOpacity="0.6" />
          <stop offset="100%" stopColor={liquidBaseColor} stopOpacity="0" />
        </linearGradient>

        {/* Glass reflection */}
        <linearGradient id="glassReflect" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="white" stopOpacity="0.15" />
          <stop offset="30%" stopColor="white" stopOpacity="0.05" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>

        {/* Clip path for liquid inside tank */}
        <clipPath id="tankClip">
          <path d="M25,30 L25,210 Q25,220 35,220 L105,220 Q115,220 115,210 L115,30 Q115,20 105,20 L35,20 Q25,20 25,30 Z" />
        </clipPath>

        {/* Wave pattern filter */}
        <filter id="liquidWave">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.08" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* Tank shadow */}
      <ellipse cx="70" cy="245" rx="48" ry="6" fill="#00000015" />

      {/* Tank body — outer shell */}
      <path d="M25,30 Q25,20 35,20 L105,20 Q115,20 115,30 L115,210 Q115,220 105,220 L35,220 Q25,220 25,210 Z"
        fill="url(#tankBody)" stroke="#8a928a" strokeWidth="1.5" />

      {/* Tank bottom rim */}
      <ellipse cx="70" cy="220" rx="45" ry="5" fill="#9aa29a" stroke="#8a928a" strokeWidth="0.5" />

      {/* Tank top rim */}
      <ellipse cx="70" cy="20" rx="45" ry="5" fill="#b0b8b0" stroke="#8a928a" strokeWidth="0.5" />

      {/* Tank top cap */}
      <ellipse cx="70" cy="17" rx="40" ry="4" fill="#c8d0c8" stroke="#8a928a" strokeWidth="0.5" />

      {/* Pipe on top */}
      <rect x="62" y="4" width="16" height="13" rx="2" fill="#a8b0a8" stroke="#8a928a" strokeWidth="0.5" />
      <rect x="66" y="0" width="8" height="6" rx="1" fill="#c0c8c0" stroke="#8a928a" strokeWidth="0.5" />

      {/* Liquid fill — clipped to tank */}
      <g clipPath="url(#tankClip)">
        {pct > 0 && (
          <>
            {/* Main liquid body */}
            <rect x="26" y={liquidY} width="88" height={liquidHeight + 2}
              fill="url(#liquidFill)" />

            {/* Meniscus curve at top of liquid */}
            <ellipse cx="70" cy={liquidY} rx="44" ry="4"
              fill="url(#meniscus)" />

            {/* Liquid depth shading — bottom darker */}
            <rect x="26" y={Math.max(liquidY, 190)} width="88" height="30"
              fill={liquidDeep} opacity="0.3" />

            {/* Internal wave effect */}
            <path d={`M26,${liquidY + 2} Q50,${liquidY - 1} 70,${liquidY + 2} Q90,${liquidY + 5} 114,${liquidY + 2}`}
              fill="none" stroke={liquidHighlight} strokeWidth="0.8" opacity="0.4" />
          </>
        )}
      </g>

      {/* Glass reflection overlay */}
      <path d="M25,30 Q25,20 35,20 L105,20 Q115,20 115,30 L115,210 Q115,220 105,220 L35,220 Q25,220 25,210 Z"
        fill="url(#glassReflect)" />

      {/* Level ruler — right side */}
      <g transform="translate(120, 20)">
        {[0, 25, 50, 75, 100].map((mark) => {
          const y = 200 - (mark / 100) * 180;
          return (
            <g key={mark}>
              <line x1="0" y1={y} x2="8" y2={y} stroke="#6b8a6b" strokeWidth="0.8" />
              <text x="11" y={y + 3} fontSize="7" fill="#6b8a6b" fontFamily="monospace">{mark}%</text>
            </g>
          );
        })}
        {/* Minor ticks */}
        {Array.from({ length: 11 }, (_, i) => {
          const mark = i * 10;
          if (mark % 25 === 0) return null;
          const y = 200 - (mark / 100) * 180;
          return <line key={mark} x1="0" y1={y} x2="4" y2={y} stroke="#9ab09a" strokeWidth="0.5" />;
        })}
      </g>

      {/* Level indicator arrow */}
      {pct > 0 && (
        <g transform={`translate(120, ${200 - (pct / 100) * 180})`}>
          <polygon points="-4,-4 -4,4 2,0" fill="#ea580c" />
        </g>
      )}

      {/* Bottom drain valve */}
      <rect x="64" y="222" width="12" height="10" rx="2" fill="#8a928a" stroke="#6b7a6b" strokeWidth="0.5" />
      <circle cx="70" cy="235" r="3" fill="#6b7a6b" stroke="#5a6a5a" strokeWidth="0.5" />
    </svg>
  );
}

export function TanquePulmaoVisual({ tanquePulmao, resumo }: Props) {
  const volumeTotal = resumo?.volumeTotal || 0;
  const agtMedio = resumo?.agtMedioPonderado || 0;
  const oleoDisponivel = resumo?.oleoDisponivel || 0;
  const totalEntradas = resumo?.totalEntradas || 0;
  const pct = Math.min(100, (volumeTotal / MAX_CAPACITY) * 100);

  return (
    <div className="rounded-2xl border border-[#d4dbd4] bg-white overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e8ece8] bg-gradient-to-r from-[#ecfeff] to-[#f0fdf4]">
        <Droplets className="h-4 w-4 text-[#0e7490]" />
        <span className="text-sm font-bold text-[#1a2e1a]">Tanque Pulmão</span>
        <span className="ml-auto text-[10px] font-semibold rounded-full bg-[#0e7490]/10 text-[#0e7490] px-2 py-0.5">
          {totalEntradas} entrada{totalEntradas !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="p-4">
        {/* Tank SVG + Metrics side by side */}
        <div className="flex items-center gap-4">
          {/* SVG Tank */}
          <div className="flex-shrink-0 w-[140px]">
            <CylindricalTank level={pct} agtMedio={agtMedio} />
          </div>

          {/* Metrics */}
          <div className="flex-1 space-y-3 min-w-0">
            {/* Volume Total */}
            <div className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Droplets className="h-3 w-3 text-[#0e7490]" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6b8a6b]">Volume Total</span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold tabular-nums text-[#1a2e1a]">{volumeTotal.toLocaleString('pt-BR')}</span>
                <span className="text-xs text-[#6b8a6b]">kg</span>
              </div>
              <p className="text-[10px] text-[#9ab09a] mt-0.5">{pct.toFixed(0)}% da capacidade ({MAX_CAPACITY.toLocaleString('pt-BR')} kg)</p>
            </div>

            {/* AGT + Óleo */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-2.5">
                <div className="flex items-center gap-1 mb-0.5">
                  <Gauge className="h-3 w-3 text-[#2d5a27]" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#6b8a6b]">AGT Médio</span>
                </div>
                <span className="text-lg font-bold tabular-nums text-[#2d5a27]">{agtMedio.toFixed(1)}%</span>
              </div>
              <div className="rounded-xl border border-[#e8ece8] bg-[#f8faf8] p-2.5">
                <div className="flex items-center gap-1 mb-0.5">
                  <TrendingUp className="h-3 w-3 text-[#0e7490]" />
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-[#6b8a6b]">Óleo Disp.</span>
                </div>
                <span className="text-lg font-bold tabular-nums text-[#0e7490]">{oleoDisponivel.toLocaleString('pt-BR')}</span>
                <span className="text-[9px] text-[#6b8a6b] ml-0.5">kg</span>
              </div>
            </div>

            {/* AGT formula */}
            <div className="rounded-lg border border-[#e8ece8] bg-[#f8faf8] px-2.5 py-1.5 flex items-start gap-1.5">
              <Info className="h-3 w-3 text-[#9ab09a] mt-0.5 flex-shrink-0" />
              <p className="text-[9px] text-[#6b8a6b] leading-relaxed">
                Óleo = Vol &times; AGT&thinsp;/&thinsp;100<br />
                {volumeTotal.toLocaleString('pt-BR')} &times; {agtMedio.toFixed(1)}% = <strong className="text-[#0e7490]">{oleoDisponivel.toLocaleString('pt-BR')} kg</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Recent entries */}
        {tanquePulmao.length > 0 && (
          <div className="mt-3 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9ab09a] mb-1">Entradas recentes</p>
            {tanquePulmao.slice(0, 4).map(tp => (
              <div key={tp.nodeId} className="flex items-center justify-between text-[11px] py-1 border-b border-[#f4f6f4]">
                <span className="font-mono text-[#6b8a6b]">R{tp.reatorNum.replace('r', '')} &middot; {tp.lotId}</span>
                <span className="tabular-nums font-medium text-[#1a2e1a]">{tp.volume.toLocaleString('pt-BR')} kg &middot; AGT {tp.agtEntrada.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        )}

        {volumeTotal === 0 && (
          <div className="mt-3 text-center py-4">
            <p className="text-xs text-[#9ab09a]">Tanque vazio</p>
            <p className="text-[10px] text-[#9ab09a] mt-0.5">Aguardando transferência dos reatores</p>
          </div>
        )}
      </div>
    </div>
  );
}