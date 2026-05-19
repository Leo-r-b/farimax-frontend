import * as React from 'react';
import { motion } from 'framer-motion';
import { ROLES, type UserRole, type RoleConfig } from '../types/roles';

interface Props {
  onSelect: (role: UserRole) => void;
}

export function RoleSelector({ onSelect }: Props) {
  const [hovered, setHovered] = React.useState<UserRole | null>(null);

  return (
    <div className="min-h-screen bg-[#060810] flex flex-col items-center justify-center p-6">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-64 w-64 rounded-full bg-indigo-600/8 blur-3xl" />
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center mb-10"
      >
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-violet-900/40 mb-4">
          <span className="text-xl font-black text-white">RI</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-100 tracking-tight">RastroInd</h1>
        <p className="text-sm text-slate-500 mt-1">Sistema de Rastreabilidade Industrial</p>
      </motion.div>

      {/* Role prompt */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-xs font-semibold uppercase tracking-widest text-slate-600 mb-6"
      >
        Selecione seu perfil de acesso
      </motion.p>

      {/* Role cards */}
      <div className="grid grid-cols-1 gap-3 w-full max-w-lg sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((role, idx) => (
          <RoleCard
            key={role.id}
            role={role}
            idx={idx}
            isHovered={hovered === role.id}
            onHover={setHovered}
            onSelect={onSelect}
          />
        ))}
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-8 text-[11px] text-slate-700"
      >
        Cada perfil tem acesso restrito ao seu módulo operacional
      </motion.p>
    </div>
  );
}

function RoleCard({
  role, idx, isHovered, onHover, onSelect,
}: {
  role: RoleConfig;
  idx: number;
  isHovered: boolean;
  onHover: (r: UserRole | null) => void;
  onSelect: (r: UserRole) => void;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + idx * 0.07, type: 'spring', damping: 20 }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(role.id)}
      onMouseEnter={() => onHover(role.id)}
      onMouseLeave={() => onHover(null)}
      className="relative overflow-hidden rounded-xl border text-left p-4 transition-all duration-200 w-full"
      style={{
        borderColor: isHovered ? `${role.color}55` : '#ffffff0d',
        background: isHovered
          ? `linear-gradient(135deg, ${role.color}0f, ${role.accent}08)`
          : '#0f1117',
        boxShadow: isHovered ? `0 0 24px ${role.color}18` : 'none',
      }}
    >
      {/* Glow top-right */}
      {isHovered && (
        <div
          className="pointer-events-none absolute -top-4 -right-4 h-16 w-16 rounded-full blur-xl"
          style={{ background: `${role.color}33` }}
        />
      )}

      <div className="flex items-start gap-3">
        <span className="text-2xl flex-shrink-0 mt-0.5">{role.icon}</span>
        <div className="flex-1 min-w-0">
          <p
            className="font-semibold text-sm leading-tight"
            style={{ color: isHovered ? role.color : '#cbd5e1' }}
          >
            {role.label}
          </p>
          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{role.description}</p>

          {/* Modules chips */}
          <div className="flex flex-wrap gap-1 mt-2.5">
            {role.allowedModules.slice(0, 3).map((m) => (
              <span
                key={m}
                className="rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide"
                style={{
                  color: isHovered ? role.color : '#475569',
                  background: isHovered ? `${role.color}15` : '#ffffff08',
                }}
              >
                {m === 'control-tower' ? 'Tower' : m}
              </span>
            ))}
            {role.allowedModules.length > 3 && (
              <span className="rounded px-1.5 py-0.5 text-[9px] text-slate-700 bg-white/5">
                +{role.allowedModules.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Enter indicator */}
      {isHovered && (
        <motion.div
          initial={{ opacity: 0, x: 4 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute bottom-3 right-3 text-[10px] font-semibold flex items-center gap-1"
          style={{ color: role.color }}
        >
          Acessar →
        </motion.div>
      )}
    </motion.button>
  );
}
