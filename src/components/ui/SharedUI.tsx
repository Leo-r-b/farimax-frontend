import * as React from 'react';

interface SectionCardProps {
  icon?: React.ReactNode;
  title: string;
  badge?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ icon, title, badge, action, children, className = '' }: SectionCardProps) {
  return (
    <div className={`rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm ${className}`}>
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h3 className="text-sm font-bold text-[#1a2e1a] flex items-center gap-2">
          {icon}
          {title}
          {badge && (
            <span className="inline-flex items-center justify-center rounded-full bg-[#e8f2e8] border border-[#4a8a42]/30 min-w-[22px] h-[22px] px-1.5 text-[10px] font-bold text-[#2d5a27] leading-none">
              {badge}
            </span>
          )}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}

interface StatsCardProps {
  label: string;
  value: string | number;
  color: string;
  bg: string;
  border: string;
}

export function StatsCard({ label, value, color, bg, border }: StatsCardProps) {
  return (
    <div className="rounded-2xl border px-4 py-3 text-center transition-all" style={{ background: bg, borderColor: border }}>
      <p className="text-2xl font-bold tabular-nums" style={{ color }}>{value}</p>
      <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color }}>{label}</p>
    </div>
  );
}

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChange, placeholder = 'Buscar...' }: SearchBarProps) {
  return (
    <div className="relative">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9ab09a]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
      </svg>
      <input
        className="rounded-xl border border-[#d0dcd0] bg-[#f8faf8] pl-8 pr-3 py-1.5 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] w-48 transition-all"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  message: string;
}

export function EmptyState({ icon, message }: EmptyStateProps) {
  return (
    <div className="py-10 text-center text-[#9ab09a]">
      {icon && <div className="flex justify-center mb-3 opacity-30">{icon}</div>}
      <p className="text-sm">{message}</p>
    </div>
  );
}

interface AdvanceBannerProps {
  icon?: React.ReactNode;
  label: string;
  items: { id: string; lotId: string; detail: string }[];
  actionLabel: string;
  onAction: (id: string) => void;
  color?: string;
}

export function AdvanceBanner({ icon, label, items, actionLabel, onAction, color = '#ea580c' }: AdvanceBannerProps) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 space-y-2">
      <p className="text-xs font-bold text-orange-700 flex items-center gap-2">
        {icon} {label} ({items.length})
      </p>
      {items.map((item) => (
        <div key={item.id} className="flex items-center justify-between gap-3 bg-white rounded-xl border border-orange-100 px-4 py-2.5">
          <div className="flex-1 min-w-0">
            <span className="font-mono text-xs font-bold text-orange-700">{item.lotId}</span>
            <span className="text-xs text-[#6b8a6b] ml-2">{item.detail}</span>
          </div>
          <button
            onClick={() => onAction(item.id)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-all whitespace-nowrap"
            style={{ background: color }}
          >
            {actionLabel} →
          </button>
        </div>
      ))}
    </div>
  );
}

interface FlowNoteProps {
  text: string;
}

export function FlowNote({ text }: FlowNoteProps) {
  return (
    <div className="rounded-xl border border-[#e4eae4] bg-[#f8faf8] px-4 py-3 flex items-center gap-2 text-xs text-[#9ab09a]">
      <svg className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
      </svg>
      <span dangerouslySetInnerHTML={{ __html: text }} />
    </div>
  );
}