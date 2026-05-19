import * as React from 'react';
import { Volume2, VolumeX, Play, ChevronLeft } from 'lucide-react';
import { useNotificationStore } from '../lib/notificationStore';
import { previewSound, type SoundType } from '../lib/sounds';
import { STATION_LABELS } from '../lib/theme';
import { SECTOR_ICONS, type SectorId } from '../lib/authStore';

const SOUND_TYPES: { type: SoundType; label: string; icon: string }[] = [
  { type: 'truck_arrived', label: 'Caminhão Chegou', icon: '🚛' },
  { type: 'truck_called', label: 'Caminhão Chamado', icon: '⚖️' },
  { type: 'analysis_ready', label: 'Análise Pronta', icon: '🧪' },
  { type: 'status_changed', label: 'Status Alterado', icon: '🔄' },
  { type: 'weight_complete', label: 'Pesagem Completa', icon: '⚖️' },
  { type: 'ticket_generated', label: 'Ticket Gerado', icon: '🎫' },
  { type: 'return_to_scale', label: 'Retorno à Balança', icon: '⚖️' },
  { type: 'timer_expired', label: 'Timer Expirado', icon: '⏱️' },
  { type: 'temp_in_range', label: 'Temperatura OK', icon: '🌡️' },
  { type: 'ph_alert', label: 'Alerta de pH', icon: '🧪' },
];

const SECTORS: SectorId[] = ['portaria', 'balanca', 'laboratorio', 'comercial', 'producao', 'pesagem_final', 'descanso', 'tridecanter', 'estoque', 'gerencia'];

// ─── Shared Toggle Switch ────────────────────────────────────────
function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative inline-flex h-[24px] w-[44px] flex-shrink-0 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-[#4a8a42]' : 'bg-[#d4dbd4]'}`}
    >
      <span
        className={`pointer-events-none inline-block h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-[22px]' : 'translate-x-[3px]'}`}
      />
    </button>
  );
}

export function SoundSettings({ onBack }: { onBack: () => void }) {
  const { soundEnabled, volume, sectorSounds, setSoundEnabled, setVolume, toggleSectorSound } = useNotificationStore();

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#e8f2e8] transition-all shadow-sm">
          <ChevronLeft className="h-4 w-4 text-[#3d5c3d]" />
        </button>
        <div>
          <h2 className="text-lg font-bold text-[#1a2e1a] leading-tight">Configurações de Alerta</h2>
          <p className="text-xs text-[#6b8a6b] mt-0.5">Personalize sons e notificações por setor</p>
        </div>
      </div>

      {/* ─── Master toggle card ─────────────────────────────── */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${soundEnabled ? 'bg-[#e8f2e8]' : 'bg-red-50'}`}>
              {soundEnabled ? (
                <Volume2 className="h-[18px] w-[18px] text-[#4a8a42]" />
              ) : (
                <VolumeX className="h-[18px] w-[18px] text-red-400" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1a2e1a] leading-tight">Sons de Notificação</p>
              <p className="text-[11px] text-[#6b8a6b] mt-0.5">
                {soundEnabled ? 'Ativados — sons sintetizados via AudioContext' : 'Silencioso — sem alertas sonoros'}
              </p>
            </div>
          </div>
          <Toggle checked={soundEnabled} onChange={() => setSoundEnabled(!soundEnabled)} />
        </div>

        {/* Volume slider */}
        {soundEnabled && (
          <div className="mt-5 pt-4 border-t border-[#e8ece8]">
            <div className="flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-[#9ab09a] flex-shrink-0" />
              <div className="flex-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume * 100}
                  onChange={(e) => setVolume(Number(e.target.value) / 100)}
                  className="w-full h-2 rounded-full appearance-none bg-[#e8ece8] accent-[#4a8a42] cursor-pointer"
                />
              </div>
              <span className="text-sm font-mono text-[#3d5c3d] w-12 text-right tabular-nums">{Math.round(volume * 100)}%</span>
            </div>
          </div>
        )}
      </div>

      {/* ─── Sound preview card ──────────────────────────────── */}
      {soundEnabled && (
        <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5">
          <h3 className="text-sm font-bold text-[#1a2e1a] mb-1">Pré-visualização de Sons</h3>
          <p className="text-[11px] text-[#6b8a6b] mb-4">Clique para ouvir cada tipo de notificação</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SOUND_TYPES.map(({ type, label, icon }) => (
              <button
                key={type}
                onClick={() => previewSound(type, volume)}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#d4dbd4] px-4 py-3 text-xs font-medium text-[#3d5c3d] hover:bg-[#e8f2e8] hover:border-[#4a8a42]/40 transition-all active:scale-[0.97]"
              >
                <span className="text-base leading-none">{icon}</span>
                <Play className="h-3 w-3 text-[#4a8a42] flex-shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ─── Per-sector toggles card ─────────────────────────── */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5">
        <h3 className="text-sm font-bold text-[#1a2e1a] mb-1">Alertas por Setor</h3>
        <p className="text-[11px] text-[#6b8a6b] mb-3">Ative/desative sons para cada setor</p>
        <div className="divide-y divide-[#f0f2f0]">
          {SECTORS.map((sector) => {
            const enabled = sectorSounds[sector] !== false;
            return (
              <div key={sector} className="flex items-center justify-between h-[44px] first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-base leading-none flex-shrink-0 w-6 text-center">{SECTOR_ICONS[sector]}</span>
                  <span className="text-sm text-[#1a2e1a] truncate leading-tight">{STATION_LABELS[sector]}</span>
                </div>
                <Toggle checked={enabled} onChange={() => toggleSectorSound(sector)} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}