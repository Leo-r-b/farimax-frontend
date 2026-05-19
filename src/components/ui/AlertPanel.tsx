import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import type { SystemAlert } from '../../types';

interface Props {
  alerts: SystemAlert[];
  onAcknowledge: (id: string) => void;
}

const SEV_CONFIG = {
  critical: { icon: AlertCircle, color: 'text-red-600',    bg: 'bg-red-50 border-red-200',    pulse: true  },
  warning:  { icon: AlertTriangle, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200', pulse: false },
  info:     { icon: Info, color: 'text-blue-600',          bg: 'bg-blue-50 border-blue-200',   pulse: false },
};

export function AlertPanel({ alerts, onAcknowledge }: Props) {
  const active = alerts.filter((a) => !a.acknowledged);
  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence>
        {active.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-400"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Sistema operando normalmente — sem alertas ativos
          </motion.div>
        ) : (
          active.map((alert) => {
            const cfg = SEV_CONFIG[alert.severity];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${cfg.bg}`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 flex-shrink-0 ${cfg.color} ${cfg.pulse ? 'animate-pulse' : ''}`}
                />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${cfg.color}`}>{alert.title}</p>
                  <p className="text-xs text-[#6b8a6b] mt-0.5">{alert.message}</p>
                  <p className="text-[10px] text-slate-600 mt-1">
                    {alert.timestamp.toLocaleTimeString('pt-BR')}
                    {alert.lotId && ` · ${alert.lotId}`}
                  </p>
                </div>
                <button
                  onClick={() => onAcknowledge(alert.id)}
                  className="text-slate-600 hover:text-slate-300 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })
        )}
      </AnimatePresence>
    </div>
  );
}
