import * as React from 'react';
import { motion } from 'framer-motion';

interface Props {
  label: string;
  value: string | number;
  unit?: string;
  icon?: React.ReactNode;
  status?: 'ok' | 'warn' | 'crit' | 'neutral';
  trend?: 'up' | 'down' | 'flat';
  subtitle?: string;
}

const STATUS_COLOR: Record<string, string> = {
  ok:      'text-[#2d5a27]',
  warn:    'text-[#a35a00]',
  crit:    'text-red-600',
  neutral: 'text-[#3d5c3d]',
};
const STATUS_BG: Record<string, string> = {
  ok:      '#e8f2e8',
  warn:    '#fff7ed',
  crit:    '#fee2e2',
  neutral: '#f4f6f4',
};
const STATUS_BORDER: Record<string, string> = {
  ok:      '#4a8a42',
  warn:    '#f97316',
  crit:    '#ef4444',
  neutral: '#d4dbd4',
};

export function MetricCard({ label, value, unit, icon, status = 'neutral', subtitle }: Props) {
  const color = STATUS_COLOR[status];
  const bg = STATUS_BG[status];
  const border = STATUS_BORDER[status];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm"
      style={{ borderColor: border + '55' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#6b8a6b] truncate">{label}</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className={`text-2xl font-bold tabular-nums ${color}`}>{value}</span>
            {unit && <span className="text-xs text-[#9ab09a]">{unit}</span>}
          </div>
          {subtitle && <p className="mt-1 text-[11px] text-[#9ab09a] truncate">{subtitle}</p>}
        </div>
        {icon && (
          <div className={`rounded-xl p-2 ${color}`} style={{ background: bg }}>
            {icon}
          </div>
        )}
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-[3px] rounded-b-2xl"
        style={{ background: `linear-gradient(90deg, transparent, ${border}88, transparent)` }} />
    </motion.div>
  );
}
