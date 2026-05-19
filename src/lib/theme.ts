// Design tokens — single source of truth for colors, labels, and shared constants

export const C = {
  bg:         '#f0f2f0',
  surface:    '#ffffff',
  surfaceAlt: '#f8faf8',
  surfaceDim: '#f4f6f4',
  border:     '#d4dbd4',
  borderLight:'#e8ece8',
  borderInput:'#d0dcd0',

  textDark:   '#1a2e1a',
  text:       '#3d5c3d',
  textMuted:  '#6b8a6b',
  textFaint:  '#9ab09a',

  green:      '#2d5a27',
  greenHover: '#3a7231',
  greenLight: '#e8f2e8',
  greenBg:    '#4a8a42',

  orange:     '#ea580c',
  orangeBg:   '#fff7ed',

  red:        '#ef4444',
  redLight:   '#fee2e2',

  amber:      '#d97706',
  amberBg:    '#fff8e6',

  indigo:     '#4f46e5',
  indigoBg:   '#eef2ff',

  sidebarBg:  '#1a2e1a',
  sidebarAccent:'#6bb862',
} as const;

export const MODULE_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  portaria:    { color: '#2d5a27', bg: '#e8f2e8', border: '#4a8a4244' },
  balanca:     { color: '#065f46', bg: '#d1fae5', border: '#34d39944' },
  laboratorio: { color: '#7a4f00', bg: '#fff8e6', border: '#d9970044' },
  comercial:   { color: '#1a4a7a', bg: '#e6f0ff', border: '#2563eb44' },
  pesagem_final: { color: '#0e7490', bg: '#ecfeff', border: '#06b6d444' },
  producao:    { color: '#7c2d00', bg: '#fff3e8', border: '#f9731644' },
  descanso:    { color: '#0e7490', bg: '#ecfeff', border: '#06b6d444' },
  tridecanter: { color: '#4c1d95', bg: '#f3e8ff', border: '#7c3aed44' },
  estoque:     { color: '#14532d', bg: '#dcfce7', border: '#22c55e44' },
  'control-tower': { color: '#2d5a27', bg: '#e8f2e8', border: '#4a8a4244' },
  'admin-database': { color: '#1a2e1a', bg: '#f0f2f0', border: '#3d5c3d44' },
  alertas: { color: '#b45309', bg: '#fff7ed', border: '#ea580c44' },
};

export const STATIONS = ['portaria','balanca','laboratorio','comercial','pesagem_final','producao','descanso','tridecanter','estoque'] as const;

export const STATION_LABELS: Record<string, string> = {
  portaria: 'Portaria', balanca: 'Balança', laboratorio: 'Laboratório',
  comercial: 'Comercial', pesagem_final: 'Pesagem Final', producao: 'Produção', descanso: 'Descanso', tridecanter: 'Tridecanter', estoque: 'Estoque',
  'control-tower': 'Torre de Controle', 'admin-database': 'Banco de Dados', alertas: 'Alertas',
};

export const STATION_ICONS: Record<string, string> = {
  portaria: '🚛', balanca: '⚖️', laboratorio: '🧪',
  comercial: '📊', pesagem_final: '⚖️', producao: '⚙️', descanso: '🫙', tridecanter: '🔄', estoque: '📦',
  'control-tower': '🏭', 'admin-database': '🗄️', alertas: '🔔',
};

// Shared CSS class strings
export const FC = 'w-full rounded-xl border border-[#d0dcd0] bg-white px-3 py-2.5 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/10 transition-all';
export const LC = 'block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1';

// Reactor phase labels and colors
export const REAT_FASES: Record<string, { label: string; short: string; color: string; bg: string; border: string; dot: string }> = {
  inicio:        { label: 'Início',        short: 'INI',  color: '#6b8a6b', bg: '#f8faf8', border: '#d4dbd4', dot: '#d4dbd4' },
  autorizacao:   { label: 'Autorização',   short: 'AUT',  color: '#7a4f00', bg: '#fff8e6', border: '#d9970044', dot: '#d97706' },
  aquecimento:  { label: 'Aquecimento',   short: 'AQ',   color: '#ea580c', bg: '#fff7ed', border: '#f9731640', dot: '#f97316' },
  acidificacao:  { label: 'Acidificação',  short: 'ACID', color: '#c2410c', bg: '#fef3e8', border: '#ea580c60', dot: '#ea580c' },
  ph_check:      { label: 'Verif. pH',     short: 'pH',   color: '#0e7490', bg: '#ecfeff', border: '#06b6d460', dot: '#06b6d4' },
  cozimento:     { label: 'Cozimento',     short: 'COZ', color: '#7c2d00', bg: '#fff3e8', border: '#f9731660', dot: '#f97316' },
  transferencia: { label: 'Transferência', short: 'TRF', color: '#2d5a27', bg: '#e8f2e8', border: '#4a8a4260', dot: '#4a8a42' },
};