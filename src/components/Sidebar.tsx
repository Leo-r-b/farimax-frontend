import * as React from 'react';
import {
  LayoutDashboard, Truck, Scale, FlaskConical, ShoppingBag,
  Cog, Timer, RefreshCw, Package, Menu, X, LogOut, Bell, Database
} from 'lucide-react';
import type { AppModule } from '../types';
import type { RoleConfig } from '../types/roles';

const NAV: { id: AppModule; label: string; icon: React.ElementType }[] = [
  { id: 'control-tower', label: 'Torre de Controle', icon: LayoutDashboard },
  { id: 'portaria',      label: 'Portaria',           icon: Truck },
  { id: 'balanca',       label: 'Balança',            icon: Scale },
  { id: 'laboratorio',   label: 'Laboratório',        icon: FlaskConical },
  { id: 'comercial',     label: 'Comercial',          icon: ShoppingBag },
  { id: 'producao',      label: 'Produção',           icon: Cog },
  { id: 'descanso',      label: 'Descanso',           icon: Timer },
  { id: 'tridecanter',   label: 'Tridecanter',        icon: RefreshCw },
  { id: 'estoque',       label: 'Estoque',            icon: Package },
  { id: 'admin-database', label: 'Banco de Dados',     icon: Database },
  { id: 'alertas',       label: 'Alertas',             icon: Bell },
];

interface Props { active: AppModule; onChange: (m: AppModule) => void; alertCount: number; role: RoleConfig; onLogout: () => void; }

export function Sidebar({ active, onChange, alertCount, role, onLogout }: Props) {
  const [open, setOpen] = React.useState(false);
  const items = NAV.filter(i => role.allowedModules.includes(i.id));

  const NavContent = () => (
    <nav className="flex flex-col gap-0.5 p-3 flex-1">
      {items.map(item => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button key={item.id} onClick={() => { onChange(item.id); setOpen(false); }}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all w-full"
            style={{
              background: isActive ? 'rgba(107,184,98,0.18)' : 'transparent',
              color: isActive ? '#6bb862' : 'rgba(255,255,255,0.55)',
              borderLeft: isActive ? '2px solid #6bb862' : '2px solid transparent',
            }}>
            <Icon className="h-4 w-4 flex-shrink-0" />
            <span className="text-sm font-medium">{item.label}</span>
            {item.id === 'control-tower' && alertCount > 0 && (
              <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{alertCount}</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const Footer = () => (
    <div className="px-3 pb-3 pt-2 border-t border-white/10 space-y-1">
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5">
        <span className="text-base">{role.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold truncate text-[#6bb862]">{role.label}</p>
          <p className="text-[10px] text-white/30">Perfil ativo</p>
        </div>
      </div>
      <button onClick={onLogout} className="flex items-center gap-2 w-full px-3 py-2 rounded-xl text-white/35 hover:text-white/70 hover:bg-white/5 transition-all text-xs">
        <LogOut className="h-3.5 w-3.5" /> Trocar perfil
      </button>
    </div>
  );

  const Brand = () => (
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-xl bg-[#6bb862] flex items-center justify-center shadow-lg flex-shrink-0">
        <span className="text-sm font-black text-white">F</span>
      </div>
      <div>
        <p className="text-sm font-black text-white leading-none tracking-tight">Farimax</p>
        <p className="text-[9px] text-white/35 leading-tight mt-0.5">Ind. e Com. de Farinha LTDA</p>
      </div>
    </div>
  );

  return (
    <>
      <button className="fixed top-4 left-4 z-50 lg:hidden flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a2e1a] border border-white/10 shadow"
        onClick={() => setOpen(!open)}>
        {open ? <X className="h-4 w-4 text-white/60" /> : <Menu className="h-4 w-4 text-white/60" />}
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className="fixed left-0 top-0 z-40 h-full w-60 border-r border-white/10 bg-[#1a2e1a] flex flex-col shadow-2xl lg:relative transition-transform"
        style={{ transform: open ? 'translateX(0)' : undefined }}>
        <div className="px-4 pt-5 pb-3 lg:block hidden"><Brand /></div>
        <div className="px-4 pt-16 pb-3 lg:hidden"><Brand /></div>
        <NavContent />
        <Footer />
      </aside>
      {/* Desktop sidebar — always visible */}
      <style>{`
        @media (min-width: 1024px) {
          aside { position: relative; transform: none !important; }
        }
        @media (max-width: 1023px) {
          aside { transform: translateX(-100%); }
          aside[style*="translateX(0)"], aside[style*="transform: translateX(0)"] { transform: translateX(0) !important; }
        }
      `}</style>
    </>
  );
}