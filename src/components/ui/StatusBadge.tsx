import * as React from 'react';
import type { LotStatus } from '../../types';

const STATUS_CONFIG: Record<LotStatus, { label: string; color: string; bg: string; border: string }> = {
  portaria:    { label: 'Portaria',    color: '#2d5a27', bg: '#e8f2e8', border: '#4a8a4244' },
  balanca:     { label: 'Balança',     color: '#065f46', bg: '#d1fae5', border: '#34d39944' },
  laboratorio: { label: 'Laboratório', color: '#7a4f00', bg: '#fff8e6', border: '#d9970044' },
  comercial:   { label: 'Comercial',   color: '#1a4a7a', bg: '#e6f0ff', border: '#2563eb44' },
  pesagem_final: { label: 'Pesagem Final', color: '#0e7490', bg: '#ecfeff', border: '#06b6d444' },
  producao:    { label: 'Produção',    color: '#7c2d00', bg: '#fff3e8', border: '#f9731644' },
  descanso:    { label: 'Descanso',    color: '#0e7490', bg: '#ecfeff', border: '#06b6d444' },
  tridecanter: { label: 'Tridecanter', color: '#4c1d95', bg: '#f3e8ff', border: '#7c3aed44' },
  decantacao:  { label: 'Decantação',  color: '#0e7490', bg: '#ecfeff', border: '#06b6d444' },
  centrifuga:  { label: 'Centrífuga',  color: '#4c1d95', bg: '#f3e8ff', border: '#7c3aed44' },
  expedicao:   { label: 'Expedição',   color: '#14532d', bg: '#dcfce7', border: '#22c55e44' },
  estoque:     { label: 'Estoque',     color: '#14532d', bg: '#dcfce7', border: '#22c55e44' },
  concluido:   { label: 'Concluído',   color: '#14532d', bg: '#bbf7d0', border: '#16a34a44' },
  reprovado:   { label: 'Reprovado',   color: '#7f1d1d', bg: '#fee2e2', border: '#ef444444' },
};

interface Props {
  status: LotStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: Props) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.portaria;
  const px = size === 'sm' ? 'px-2 py-0.5 text-[10px] leading-tight' : 'px-2.5 py-1 text-xs leading-tight';
  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold whitespace-nowrap ${px}`}
      style={{ color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      {cfg.label}
    </span>
  );
}
